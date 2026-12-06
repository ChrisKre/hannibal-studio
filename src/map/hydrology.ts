/**
 * Water from measured heights alone. Pure functions on a grid, single-threaded, in a fixed order, so the same heights
 * always give the same rivers.
 *
 * 1. Priority-flood (Barnes, Lehman & Mulla 2014, with the plain queue for pits): from the edge inwards, lowest first.
 *    Every cell gets a receiver, and depressions and flats drain the way the flood reached them.
 * 2. Where the filled surface falls, the receiver becomes the steepest of the eight neighbours (D8).
 * 3. Upstream area, summed in the reverse of the flood's order, which is always downstream first.
 */

/** Neighbours in a fixed order: E, SE, S, SW, W, NW, N, NE. */
const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];
const DIST = [1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2];

export interface Flow {
  /** Downstream cell, or -1 where water leaves the grid. */
  receiver: Int32Array;
  /** Cells in the order the flood took them: every receiver comes before its donors. */
  order: Int32Array;
  /** Heights with depressions filled to their spill level. */
  filled: Float32Array;
  /** Number of cells that drain through each cell, itself included. */
  cells: Float64Array;
}

/** A binary heap of cell indices, lowest value first, ties by the lower index. */
class Heap {
  private a: Int32Array;
  size = 0;
  private readonly v: Float32Array;
  constructor(capacity: number, v: Float32Array) {
    this.v = v;
    this.a = new Int32Array(Math.max(16, capacity));
  }
  private less(i: number, j: number): boolean {
    const p = this.v[i]!;
    const q = this.v[j]!;
    return p < q || (p === q && i < j);
  }
  push(c: number): void {
    if (this.size === this.a.length) {
      const b = new Int32Array(this.a.length * 2);
      b.set(this.a);
      this.a = b;
    }
    let k = this.size++;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (!this.less(c, this.a[up]!)) break;
      this.a[k] = this.a[up]!;
      k = up;
    }
    this.a[k] = c;
  }
  pop(): number {
    const top = this.a[0]!;
    const last = this.a[--this.size]!;
    let k = 0;
    for (;;) {
      let child = 2 * k + 1;
      if (child >= this.size) break;
      if (child + 1 < this.size && this.less(this.a[child + 1]!, this.a[child]!)) child++;
      if (!this.less(this.a[child]!, last)) break;
      this.a[k] = this.a[child]!;
      k = child;
    }
    this.a[k] = last;
    return top;
  }
}

export function flow(z: Float32Array, w: number, h: number, cellArea = 1): Flow {
  const n = w * h;
  const filled = new Float32Array(z);
  const receiver = new Int32Array(n).fill(-2);
  const order = new Int32Array(n);
  let taken = 0;
  const heap = new Heap(2 * (w + h), filled);
  for (let x = 0; x < w; x++) {
    for (const y of h > 1 ? [0, h - 1] : [0]) {
      const c = y * w + x;
      receiver[c] = -1;
      heap.push(c);
    }
  }
  for (let y = 1; y < h - 1; y++) {
    for (const x of w > 1 ? [0, w - 1] : [0]) {
      const c = y * w + x;
      receiver[c] = -1;
      heap.push(c);
    }
  }
  // Cells at or below the level of the cell that reached them: a pit or a flat, taken first come, first served.
  const pit = new Int32Array(n);
  let head = 0;
  let tail = 0;
  while (heap.size || head < tail) {
    const c = head < tail ? pit[head++]! : heap.pop();
    order[taken++] = c;
    const x = c % w;
    const y = (c - x) / w;
    for (let k = 0; k < 8; k++) {
      const nx = x + DX[k]!;
      const ny = y + DY[k]!;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const m = ny * w + nx;
      if (receiver[m] !== -2) continue;
      receiver[m] = c;
      if (filled[m]! <= filled[c]!) {
        filled[m] = filled[c]!;
        pit[tail++] = m;
      } else heap.push(m);
    }
    if (head === tail) head = tail = 0;
  }
  // Downhill on the filled surface: the steepest neighbour. It is strictly lower, so the flood took it earlier.
  for (let c = 0; c < n; c++) {
    if (receiver[c] === -1) continue;
    const x = c % w;
    const y = (c - x) / w;
    let best = -1;
    let drop = 0;
    for (let k = 0; k < 8; k++) {
      const nx = x + DX[k]!;
      const ny = y + DY[k]!;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const m = ny * w + nx;
      const s = (filled[c]! - filled[m]!) / DIST[k]!;
      if (s > drop) {
        drop = s;
        best = m;
      }
    }
    if (best >= 0) receiver[c] = best;
  }
  const cells = new Float64Array(n).fill(cellArea);
  for (let i = n - 1; i >= 0; i--) {
    const c = order[i]!;
    const r = receiver[c]!;
    if (r >= 0) cells[r] += cells[c]!;
  }
  return { receiver, order, filled, cells };
}

/**
 * Highest minus lowest height within `r` cells of each cell (a square window), by running minima and maxima along rows,
 * then columns. Exact, and the same for any order of evaluation.
 */
export function localRelief(z: Float32Array, w: number, h: number, r: number): Float32Array {
  const run = (src: Float32Array, max: boolean, along: "row" | "col"): Float32Array => {
    const out = new Float32Array(w * h);
    const [lines, len] = along === "row" ? [h, w] : [w, h];
    const idx = (line: number, k: number) => (along === "row" ? line * w + k : k * w + line);
    const q = new Int32Array(len);
    for (let line = 0; line < lines; line++) {
      let head = 0;
      let tail = 0;
      const better = (a: number, b: number) => (max ? a >= b : a <= b);
      // Window of k: [k - r, k + r]. Push k + r as k advances.
      for (let k = -r; k < len; k++) {
        const add = k + r;
        if (add < len) {
          const v = src[idx(line, add)]!;
          while (tail > head && better(v, src[idx(line, q[tail - 1]!)]!)) tail--;
          q[tail++] = add;
        }
        if (k < 0) continue;
        while (q[head]! < k - r) head++;
        out[idx(line, k)] = src[idx(line, q[head]!)]!;
      }
    }
    return out;
  };
  const hi = run(run(z, true, "row"), true, "col");
  const lo = run(run(z, false, "row"), false, "col");
  for (let i = 0; i < hi.length; i++) hi[i] = hi[i]! - lo[i]!;
  return hi;
}

/** Douglas–Peucker: drops points closer than `tol` to the line kept, keeping the first and last. Values ride along. */
export function simplify(points: number[][], tol: number): number[][] {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = points[a]!;
    const [bx, by] = points[b]!;
    const len = Math.hypot(bx! - ax!, by! - ay!);
    let far = -1;
    let dist = tol;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i]!;
      const d = len ? Math.abs((bx! - ax!) * (ay! - py!) - (ax! - px!) * (by! - ay!)) / len : Math.hypot(px! - ax!, py! - ay!);
      if (d > dist) {
        dist = d;
        far = i;
      }
    }
    if (far > 0) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

export interface River {
  /** Cell indices from the source downstream. The last is where it joins a larger river, or leaves the region. */
  cells: number[];
  /** Whether it ends in another river, rather than where the region or the drawn rivers end. */
  joins: boolean;
}

/**
 * River lines: every cell with at least `min` upstream, kept where `keep` says. A line runs from a source down to where
 * it meets a river with more water above it; the larger one carries on. Ties go to the lower cell index.
 */
export function rivers(f: Flow, min: number, keep: (c: number) => boolean = () => true): River[] {
  const n = f.receiver.length;
  const isRiver = (c: number) => c >= 0 && f.cells[c]! >= min && keep(c);
  // The donor that continues each river cell upstream: the one with most water.
  const main = new Int32Array(n).fill(-1);
  const hasDonor = new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    if (!isRiver(c)) continue;
    const r = f.receiver[c]!;
    if (!isRiver(r)) continue;
    hasDonor[r] = 1;
    const m = main[r]!;
    if (m < 0 || f.cells[c]! > f.cells[m]! || (f.cells[c] === f.cells[m] && c < m)) main[r] = c;
  }
  const out: River[] = [];
  for (let c = 0; c < n; c++) {
    if (!isRiver(c) || hasDonor[c]) continue;
    const line = [c];
    let at = c;
    let joins = false;
    for (;;) {
      const r = f.receiver[at]!;
      if (!isRiver(r)) break;
      line.push(r);
      if (main[r] !== at) {
        joins = true;
        break;
      }
      at = r;
    }
    out.push({ cells: line, joins });
  }
  return out;
}

export interface Saddle {
  cell: number;
  height: number;
  /** How far each side falls below the saddle within the search area, the smaller first. */
  depths: [number, number];
}

/**
 * Saddles within `cells` (a search area, e.g. a disk): the cells where two separate basins of the area first touch as
 * water rises through it, and how deep each basin is below that point. Only saddles where both basins are at least
 * `minDepth` deep are returned, most pronounced first (by the shallower side). Deterministic: heights, then index.
 */
export function saddles(z: Float32Array, w: number, cells: number[], minDepth: number): Saddle[] {
  const inside = new Map<number, number>();
  const sorted = [...cells].sort((a, b) => z[a]! - z[b]! || a - b);
  const parent: number[] = [];
  const low: number[] = [];
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  };
  const found: Saddle[] = [];
  for (const c of sorted) {
    const id = parent.length;
    parent.push(id);
    low.push(z[c]!);
    inside.set(c, id);
    const x = c % w;
    const roots = new Set<number>();
    for (let k = 0; k < 8; k++) {
      const nx = x + DX[k]!;
      if (nx < 0 || nx >= w) continue;
      const m = c + DY[k]! * w + DX[k]!;
      const j = inside.get(m);
      if (j !== undefined) roots.add(find(j));
    }
    const deep = [...roots].map((r) => z[c]! - low[r]!).sort((a, b) => b - a);
    if (deep.length >= 2 && deep[1]! >= minDepth) found.push({ cell: c, height: z[c]!, depths: [deep[1]!, deep[0]!] });
    for (const r of roots) {
      parent[r] = id;
      low[id] = Math.min(low[id]!, low[r]!);
    }
  }
  return found.sort((a, b) => b.depths[0] - a.depths[0] || a.cell - b.cell);
}
