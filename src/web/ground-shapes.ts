/**
 * What a drawing works out about a stage's ground from its built files, whatever its look: smooth noise, the river's
 * cells, its lines smoothed, where invented woods stand. Pure; no canvas. The painted look and the block style share it.
 */
import type { Rivers, Stage } from "./ground.ts";

export const hash = (x: number, y: number, k: number) => {
  let h = Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca77) ^ Math.imul(k, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};
export function noise(x: number, y: number, cell: number, k: number): number {
  const [u, v] = [x / cell, y / cell];
  const [c, r] = [Math.floor(u), Math.floor(v)];
  const e = (t: number) => t * t * (3 - 2 * t);
  const [a, b] = [e(u - c), e(v - r)];
  return (hash(c, r, k) * (1 - a) + hash(c + 1, r, k) * a) * (1 - b) + (hash(c, r + 1, k) * (1 - a) + hash(c + 1, r + 1, k) * a) * b;
}
export const fbm = (x: number, y: number, cell: number, k: number) => 0.55 * noise(x, y, cell, k) + 0.3 * noise(x, y, cell / 2.7, k + 1) + 0.15 * noise(x, y, cell / 7, k + 2);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (t: number) => {
  const v = clamp(t);
  return v * v * (3 - 2 * v);
};

export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))]!;
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / (2 * r + 1);
      acc += src[row + Math.min(w - 1, x + r + 1)]! - src[row + Math.max(0, x - r)]!;
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]!;
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / (2 * r + 1);
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x]! - tmp[Math.max(0, y - r) * w + x]!;
    }
  }
  return out;
}

/** What `forestAt` needs to know of the ground: heights in metres, slope as rise over run, open water. */
export interface Woodland {
  w: number;
  h: number;
  cell: number;
  west: number;
  north: number;
  z: Float32Array;
  slope: Float32Array;
  lake: Uint8Array;
  sea: Uint8Array;
}

/** 0 to 1: whether invented forest stands at a place. Below about 1,950 m, not on steep ground, in clumps by noise. */
export function forestAt(T: Woodland, x: number, y: number): number {
  const ix = Math.round((x - T.west) / T.cell);
  const iy = Math.round((T.north - y) / T.cell);
  if (ix < 1 || iy < 1 || ix >= T.w - 1 || iy >= T.h - 1) return 0;
  const i = iy * T.w + ix;
  if (T.lake[i] || T.sea[i]) return 0;
  const z = T.z[i]!;
  const band = smooth((1950 - z) / 250) * smooth((1.0 - T.slope[i]!) / 0.35) * (z < 450 ? 0.5 : 1);
  const n = fbm(x / 20, y / 20, 90, 71) - 0.22 * noise(x / 20, y / 20, 22, 75) + (fbm(x / 20, y / 20, 6, 77) - 0.5) * 0.25;
  return clamp((n * band - 0.33) / 0.06);
}

/** The stage's river cells joined to a drawn line, as 0 or 1, and for each line whether it runs on them. */
export function riverCells(stage: Stage, relief: Uint8Array, rivers: Rivers): { mask: Uint8Array; banked: boolean[] } {
  const [w, h, cell] = [stage.width, stage.height, stage.box.cell];
  const mask = new Uint8Array(w * h);
  const at = (q: [number, number]) => [Math.round((q[0] - stage.box.west) / cell - 0.5), Math.round((stage.box.north - q[1]) / cell - 0.5)] as const;
  const isRiver = (i: number) => (relief[4 * i + 2]! & 2) !== 0;
  // A line lies within about a water cell of the river; seed within twice that.
  const r = Math.max(1, Math.ceil((2 * waterCell(rivers)) / cell));
  const stack: number[] = [];
  const near = (cx: number, cy: number, f: (i: number) => void) => {
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const [x, y] = [cx + dx, cy + dy];
        if (x >= 0 && x < w && y >= 0 && y < h) f(y * w + x);
      }
  };
  for (const l of rivers.lines)
    for (const q of l.points) {
      const [cx, cy] = at(q);
      near(cx, cy, (i) => {
        if (isRiver(i) && !mask[i]) {
          mask[i] = 1;
          stack.push(i);
        }
      });
    }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
      if (j >= 0 && j < w * h && !mask[j] && isRiver(j)) {
        mask[j] = 1;
        stack.push(j);
      }
  }
  const banked = rivers.lines.map((l) => {
    let on = 0;
    for (const q of l.points) {
      const [cx, cy] = at(q);
      let hit = false;
      near(cx, cy, (i) => (hit ||= mask[i] === 1));
      if (hit) on++;
    }
    return l.points.length > 0 && on / l.points.length >= 0.6;
  });
  return { mask, banked };
}

/** The water grid's cell, from the lines themselves: the median step between their points. */
export function waterCell(rivers: Rivers): number {
  const d: number[] = [];
  for (const l of rivers.lines) for (let i = 0; i + 1 < l.points.length; i++) d.push(Math.hypot(l.points[i + 1]![0] - l.points[i]![0], l.points[i + 1]![1] - l.points[i]![1]));
  d.sort((a, b) => a - b);
  return d.length ? d[d.length >> 1]! : 0;
}

/** A point of a river's line: x, y, and the land above it in km². */
export type Pt = [number, number, number];

/** Douglas–Peucker on x and y; the third value (land above) rides along. */
function simplify(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3 || tol <= 0) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const todo: [number, number][] = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    const [[ax, ay], [bx, by]] = [pts[a]!, pts[b]!];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let [far, at] = [-1, -1];
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - pts[i]![1]) - (ax - pts[i]![0]) * (by - ay)) / len;
      if (d > far) [far, at] = [d, i];
    }
    if (far > tol) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Chaikin's corner cutting, n times; the ends stay. */
function chaikin(pts: Pt[], n: number): Pt[] {
  for (let k = 0; k < n && pts.length > 2; k++) {
    const out: Pt[] = [pts[0]!];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i]!, pts[i + 1]!];
      out.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1], 0.75 * p[2] + 0.25 * q[2]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1], 0.25 * p[2] + 0.75 * q[2]]);
    }
    out.push(pts[pts.length - 1]!);
    pts = out;
  }
  return pts;
}

/** The rivers' lines, smoothed once per stage. */
const smoothed = new WeakMap<Rivers, Pt[][]>();
export function smoothLines(rivers: Rivers): Pt[][] {
  let s = smoothed.get(rivers);
  if (!s) {
    const tol = 0.6 * waterCell(rivers);
    s = rivers.lines.map((l) => chaikin(simplify(l.points.map((p, i) => [p[0], p[1], l.km2[i]!] as Pt), tol), 4));
    smoothed.set(rivers, s);
  }
  return s;
}

