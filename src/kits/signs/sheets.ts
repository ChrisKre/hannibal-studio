/**
 * Signs made of a material (#616): the carved stone and the page of a medieval book, and the other looks of the
 * workshop of 29 December 2026. A sheet is painted once into a canvas of its own, without its words, and then only moved, so
 * grain and cracks hold still while the sign comes in. It follows from its box, its pointer and a seed alone.
 * Lengths here are layout units with the box's top left corner at 0,0; the light comes from the upper left.
 */
type Ctx = CanvasRenderingContext2D;
type Point = readonly [number, number];
type RGB = [number, number, number];

export interface Sheet {
  w: number;
  h: number;
  /** `speech` and `thought` point at a head, `label` is slim, `card` a plate, `large` one with an ornament. */
  shape: "speech" | "thought" | "label" | "card" | "large";
  /** The colour of the side whose sign it is. */
  side?: string;
  /** Where the pointer leaves the box and where it ends. */
  root?: Point;
  tip?: Point;
  seed: number;
}
/** The colours of a material: `material` of a style in data/block-style.json. */
export interface Material {
  grain: string;
  base: string;
  lit: string;
  cut: string;
  [more: string]: string | string[];
}
export interface Painter {
  /** How far the picture may reach past the box, beside the pointer. */
  reach: number;
  paint(x: Ctx, q: Sheet, m: Material, u: number): void;
  /** The first letter of a text in its own square, `z` wide. */
  letter?(x: Ctx, sign: string, a: number, b: number, z: number, m: Material, side: string | undefined, font: string): void;
}

// ---- Grain ---------------------------------------------------------------------------------------------------------

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const hash = (x: number, y: number) => {
  let n = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const noise = (x: number, y: number) => {
  const [a, b] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - a, y - b];
  const [p, q] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
  return mix(mix(hash(a, b), hash(a + 1, b), p), mix(hash(a, b + 1), hash(a + 1, b + 1), p), q);
};
const fbm = (x: number, y: number) => 0.5 * noise(x, y) + 0.27 * noise(x * 2.1, y * 2.1) + 0.15 * noise(x * 4.3, y * 4.3) + 0.08 * noise(x * 9, y * 9);
const tone = (a: RGB, b: RGB, k: number): RGB => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const GRAINS: Record<string, (x: number, y: number) => RGB> = {
  /** Grey volcanic tuff with pits and pale flecks. */
  tuff(x, y) {
    const p = tone([172, 161, 138], [214, 204, 181], clamp(fbm(x / 110, y / 110) * 1.5 - 0.25));
    const s = (hash(x, y) - 0.5) * 11 + (fbm(x / 14 + 7, y / 14) - 0.5) * 22 + (noise(x / 6, y / 6) > 0.9 ? -26 : 0) + (noise(x / 3 + 50, y / 3) > 0.9 ? 13 : 0);
    return [p[0] + s, p[1] + s, p[2] + s];
  },
  /** The same stone, dark. */
  lava(x, y) {
    const p = tone([44, 44, 48], [76, 74, 76], clamp(fbm(x / 100, y / 100) * 1.6 - 0.3));
    const s = (hash(x, y) - 0.5) * 11 + (fbm(x / 12 + 7, y / 12) - 0.5) * 20 + (noise(x / 5, y / 5) > 0.86 ? -16 : 0);
    return [p[0] + s, p[1] + s, p[2] + s];
  },
  /** Cast bronze with traces of green. */
  bronze(x, y) {
    let p = tone([62, 43, 24], [112, 78, 38], clamp(fbm(x / 120, y / 70) * 1.6 - 0.3));
    p = tone(p, [58, 96, 78], clamp((fbm(x / 46 + 40, y / 46) - 0.56) * 5) * 0.55);
    const s = (noise(x / 40, y / 1.3) - 0.5) * 13;
    return [p[0] + s, p[1] + s, p[2] + s];
  },
  /** Crossed strips of reed. */
  papyrus(x, y) {
    const p = tone([186, 150, 90], [226, 198, 140], clamp(fbm(x / 130, y / 130) * 1.5 - 0.2));
    const s = (noise(x / 2.4, y / 160) - 0.5) * 24 + (noise(x / 190, y / 2.6) - 0.5) * 30 + (noise(x / 34, y / 7) > 0.85 ? -12 : 0);
    return [p[0] + s, p[1] + s, p[2] + s * 0.8];
  },
  wood(x, y) {
    const p = tone([92, 56, 28], [150, 98, 52], noise(x / 70, y / 3.2 + 5 * noise(x / 160, y / 40)));
    const s = (hash(x, y) - 0.5) * 10;
    return [p[0] + s, p[1] + s, p[2] + s];
  },
  wax(x, y) {
    const p = tone([28, 20, 17], [58, 42, 34], clamp(fbm(x / 60, y / 34) * 1.6 - 0.3));
    const s = (noise(x / 9, y / 3) - 0.5) * 9;
    return [p[0] + s, p[1] + s, p[2] + s];
  },
  /** Red concrete with crushed tiles in it. */
  floor(x, y) {
    let p = tone([112, 48, 36], [146, 70, 52], clamp(fbm(x / 80, y / 80) * 1.5 - 0.25));
    const g = noise(x / 3.4, y / 3.4);
    if (g > 0.83) p = tone(p, [186, 116, 88], 0.7);
    else if (g < 0.13) p = tone(p, [70, 32, 26], 0.6);
    const s = (hash(x, y) - 0.5) * 12;
    return [p[0] + s, p[1] + s, p[2] + s];
  },
  /** Parchment dyed nearly black. */
  night(x, y) {
    const p = tone([22, 21, 30], [46, 43, 56], clamp(fbm(x / 150, y / 150) * 1.6 - 0.25));
    const s = (hash(x, y) - 0.5) * 6 + (noise(x / 3, y / 3) - 0.5) * 6;
    return [p[0] + s, p[1] + s, p[2] + s];
  },
  /** Parchment with a few hairs. */
  vellum(x, y) {
    const p = tone([221, 201, 158], [246, 234, 203], clamp(fbm(x / 170, y / 170) * 1.6 - 0.2));
    const s = (hash(x, y) - 0.5) * 6 + (noise(x / 26 + 5 * noise(x / 60, y / 60), y / 90) - 0.5) * 9 + (hash(x, y) > 0.994 ? -26 : 0);
    return [p[0] + s, p[1] + s, p[2] + s * 0.9];
  },
  /** Parchment. */
  skin(x, y) {
    const p = tone([214, 191, 145], [243, 228, 192], clamp(fbm(x / 150, y / 150) * 1.6 - 0.2));
    const s = (hash(x, y) - 0.5) * 7 + (noise(x / 2, y / 2) - 0.5) * 8;
    return [p[0] + s, p[1] + s, p[2] + s];
  },
};
const [GW, GH] = [900, 640];
const grains = new Map<string, HTMLCanvasElement>();
/** One sheet of each grain; a sign cuts its piece out of it. */
export function grain(name: string): HTMLCanvasElement {
  let c = grains.get(name);
  if (c) return c;
  const f = GRAINS[name];
  if (!f) throw new Error(`signs: no grain "${name}" (${Object.keys(GRAINS).join(", ")})`);
  c = document.createElement("canvas");
  [c.width, c.height] = [GW, GH];
  const x = c.getContext("2d")!;
  const d = x.createImageData(GW, GH);
  for (let v = 0, i = 0; v < GH; v++) for (let q = 0; q < GW; q++, i += 4) d.data.set([...f(q, v), 255], i);
  x.putImageData(d, 0, 0);
  grains.set(name, c);
  return c;
}
/** Lays a piece of the grain over the box; the clip is set. */
function lay(x: Ctx, name: string, q: Sheet): void {
  const o = Math.floor(rnd(q.seed % 997) * 60);
  const [w, h] = [q.w + 120, q.h + 160];
  x.drawImage(grain(name), o, o, Math.min(GW - o, w * 1.25), Math.min(GH - o, h * 1.25), -60, -80, w, h);
}

// ---- Shapes both share ---------------------------------------------------------------------------------------------

/** A polygon, always turned the same way, so that two that overlap make one shape and no hole. */
function poly(x: Ctx, p: readonly Point[]): void {
  const area = p.reduce((k, a, i) => k + a[0] * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * a[1], 0);
  (area < 0 ? [...p].reverse() : p).forEach((a, i) => (i ? x.lineTo(...(a as [number, number])) : x.moveTo(...(a as [number, number]))));
  x.closePath();
}
const between = (q: Sheet, f: number): [number, number] => [mix(q.root![0], q.tip![0], f), mix(q.root![1], q.tip![1], f)];
/** A lit edge at the upper left inside a shape, a dark one at the lower right. */
function bevel(x: Ctx, path: () => void, d: number, lit: string, dark: string): void {
  x.save();
  path();
  x.clip();
  x.lineWidth = d * 1.6;
  x.lineJoin = "round";
  for (const [s, c] of [[d * 0.5, lit], [-d * 0.5, dark]] as const) {
    x.save();
    x.translate(s, s);
    path();
    x.strokeStyle = c;
    x.stroke();
    x.restore();
  }
  x.restore();
}
/** The shadow of whatever is filled next; `still` ends it. */
function cast(x: Ctx, u: number): void {
  x.shadowColor = "rgba(0, 0, 0, 0.7)";
  x.shadowBlur = 16 * u;
  x.shadowOffsetX = 3 * u;
  x.shadowOffsetY = 5 * u;
}
const still = (x: Ctx) => (x.shadowColor = "transparent");
const text = (m: Material, key: string) => m[key] as string;
const list = (m: Material, key: string) => m[key] as string[];

/** A flat piece of a material: its shadow, its grain, `more` on the grain, and lit edges `d` wide. */
function plate(x: Ctx, q: Sheet, m: Material, u: number, path: () => void, d: number, more?: () => void): void {
  cast(x, u);
  path();
  x.fillStyle = m.base;
  x.fill();
  still(x);
  x.save();
  path();
  x.clip();
  lay(x, m.grain, q);
  more?.();
  x.restore();
  bevel(x, path, d, m.lit, m.cut);
}
/** Darkens the piece towards both ends: how much, at which share of the width. */
function ends(x: Ctx, q: Sheet, m: Material, stops: readonly (readonly [number, number])[]): void {
  const g = x.createLinearGradient(0, 0, q.w, 0);
  for (const [f, a] of stops) g.addColorStop(f, `rgba(${text(m, "age")}, ${a})`);
  x.fillStyle = g;
  x.fillRect(-10, -10, q.w + 20, q.h + 20);
}
/** The bar in the side's colour on a large card, `e` inside the edge. */
function bar(x: Ctx, q: Sheet, e: number): void {
  if (q.shape !== "large" || !q.side) return;
  x.save();
  x.globalAlpha = 0.88;
  x.fillStyle = q.side;
  x.fillRect(e, e, 9, q.h - 2 * e);
  x.restore();
}
/** A box with corners of radius `r`; a thought is round. */
function box(x: Ctx, q: Sheet, r: number, e = 0): void {
  if (q.shape === "thought" && !e) return slab(x, q);
  const c = q.shape === "thought" ? Math.min(q.h / 2.1, 60) : r;
  x.beginPath();
  x.roundRect(e, e, q.w - 2 * e, q.h - 2 * e, Math.max(0, c - e));
}

// ---- Stone ---------------------------------------------------------------------------------------------------------

/** A carved line: a dark stroke with a light one beside it, as the low sun gives them. */
function groove(x: Ctx, m: Material, line: () => void): void {
  x.save();
  x.lineCap = "round";
  for (const [d, c] of [[0.9, m.lit], [0, m.cut]] as const) {
    x.save();
    x.translate(d, d);
    x.strokeStyle = c;
    x.beginPath();
    line();
    x.stroke();
    x.restore();
  }
  x.restore();
}
/** The band on the coffin of Scipio Barbatus: three grooves, a flower, three grooves. */
function frieze(x: Ctx, q: Sheet, y: number, m: Material): void {
  const n = Math.max(3, Math.round((q.w - 40) / 46));
  const s = (q.w - 40) / n;
  x.save();
  x.lineWidth = 1.5;
  for (const a of [y, y + 25]) groove(x, m, () => (x.moveTo(14, a), x.lineTo(q.w - 14, a)));
  for (let i = 0; i <= n; i++) {
    const a = 20 + i * s;
    x.lineWidth = 2.6;
    for (const d of [-5, 0, 5]) groove(x, m, () => (x.moveTo(a + d, y + 5), x.lineTo(a + d, y + 20)));
    if (i === n) break;
    const [b, v, kind] = [a + s / 2, y + 12.5, i % 3];
    x.lineWidth = 1.2;
    for (let k = 0; k < 8; k++) {
      const t = (k * Math.PI) / 4;
      groove(x, m, () => {
        if (kind === 1) x.moveTo(b, v), x.lineTo(b + Math.cos(t) * 8, v + Math.sin(t) * 8);
        else x.ellipse(b + Math.cos(t) * 5.2, v + Math.sin(t) * 5.2, 3.6, kind ? 1.7 : 2.4, t, 0, 7);
      });
    }
    x.fillStyle = text(m, "accent");
    x.beginPath();
    x.arc(b, v, 2.1, 0, 7);
    x.fill();
  }
  x.restore();
}
function crack(x: Ctx, a: number, b: number, dir: number, n: number, m: Material, seed: number): void {
  const p: Point[] = [[a, b]];
  for (let i = 0, t = dir; i < n; i++) {
    t += (rnd(i + (seed % 997)) - 0.5) * 1.5;
    p.push([p[i]![0] + Math.cos(t) * 7, p[i]![1] + Math.sin(t) * 7]);
  }
  x.lineWidth = 1.1;
  groove(x, m, () => p.forEach((q, i) => (i ? x.lineTo(...(q as [number, number])) : x.moveTo(...(q as [number, number])))));
}
/** The outline of a slab: chipped edges, one corner broken off; a thought is round. */
function slab(x: Ctx, q: Sheet): void {
  const { w, h } = q;
  x.beginPath();
  if (q.shape === "thought") {
    x.roundRect(0, 0, w, h, Math.min(h / 2.1, 60));
    if (q.tip) for (const [f, r] of [[0.35, 10], [0.74, 6]] as const) {
      const [a, b] = between(q, f);
      x.moveTo(a + r, b);
      x.arc(a, b, r, 0, 7);
    }
    return;
  }
  const p: Point[] = [];
  const run = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9));
    for (let k = 0; k < n; k++) {
      const z = (rnd(p.length * 3 + 11 + (q.seed % 997)) - 0.5) * 1.6;
      p.push(x1 === x0 ? [x0 + z, mix(y0, y1, k / n)] : [mix(x0, x1, k / n), y0 + z]);
    }
  };
  run(0, 0, w, 0);
  p.push([w - 7, 1], [w - 2, 6]);
  run(w, 6, w, h);
  run(w, h, 12, h);
  p.push([10, h - 1], [5, h - 8], [0, h - 11]);
  run(0, h - 12, 0, 0);
  poly(x, p);
}
/** A handle of a Roman name plate, on the left (-1) or right (1). */
function handle(x: Ctx, { w, h }: Sheet, d: number): void {
  const a = d < 0 ? 9 : w - 9;
  x.beginPath();
  poly(x, [[a, h * 0.4], [a + d * 28, h * 0.15], [a + d * 28, h * 0.85], [a, h * 0.6]]);
}
/** The stone's pointer: a wedge under the slab, painted before it. */
function wedge(x: Ctx, q: Sheet): void {
  const { w, h } = q;
  const level = q.root![0] <= 2 || q.root![0] >= w - 2;
  const [dx, dy] = level ? [0, Math.min(15, h * 0.3)] : [17, 0];
  // Its foot goes a little into the slab.
  const [a, b] = [clamp(q.root![0], 3, w - 3), clamp(q.root![1], 3, h - 3)];
  x.beginPath();
  poly(x, [[a - dx, b - dy], q.tip!, [a + dx, b + dy]]);
}
const stone: Painter = {
  reach: 30,
  paint(x, q, m, u) {
    const { w, h } = q;
    const thick = q.shape === "speech" || q.shape === "thought" ? 5 : 7;
    const piece = (path: () => void) => {
      cast(x, u);
      for (let i = thick; i > 0; i--) {
        x.save();
        x.translate(i * 0.45, i);
        path();
        x.fillStyle = text(m, i > thick - 2 ? "foot" : "flank");
        x.fill();
        x.restore();
        still(x);
      }
      x.save();
      path();
      x.fillStyle = m.base;
      x.fill();
      x.clip();
      lay(x, m.grain, q);
      const g = x.createLinearGradient(0, 0, w * 0.8, h);
      g.addColorStop(0, text(m, "sun"));
      g.addColorStop(0.5, "rgba(0, 0, 0, 0)");
      g.addColorStop(1, "rgba(0, 0, 0, 0.16)");
      x.fillStyle = g;
      x.fillRect(-90, -90, w + 200, h + 200);
      x.restore();
      bevel(x, path, 3.4, m.lit, m.cut);
    };
    if (q.shape === "speech" && q.tip) piece(() => wedge(x, q));
    if (q.shape === "label") for (const d of [-1, 1]) piece(() => handle(x, q, d));
    piece(() => slab(x, q));
    if (q.shape === "thought") return;
    const e = q.shape === "label" ? 8 : 10;
    x.lineWidth = 1.6;
    groove(x, m, () => x.rect(e, e, w - 2 * e, h - 2 * e));
    if (q.shape === "label") {
      for (const a of [-10, w + 10]) {
        x.fillStyle = m.cut;
        x.beginPath();
        x.arc(a, h / 2, 2.6, 0, 7);
        x.fill();
      }
      return;
    }
    if (q.shape === "large") frieze(x, q, 18, m);
    if (h > 80) {
      crack(x, w - 1, h * 0.72, 2.6, 5, m, q.seed);
      crack(x, w * 0.3, h - 1, -1.2, 3, m, q.seed + 5);
    }
    // The side's colour is old paint: it has gaps where the stone shows.
    if (q.shape === "large" && q.side) {
      const [y0, long] = [54, h - 72];
      const c = document.createElement("canvas");
      [c.width, c.height] = [Math.ceil(10 * u), Math.ceil(long * u)];
      const p = c.getContext("2d")!;
      p.scale(u, u);
      p.fillStyle = q.side;
      p.fillRect(0, 0, 10, long);
      p.globalCompositeOperation = "destination-out";
      for (let i = 0; i < long * 1.3; i++) {
        p.globalAlpha = 0.75 * rnd(i + 4);
        p.beginPath();
        p.arc(rnd(i) < 0.6 ? (rnd(i + 1) < 0.5 ? 0 : 10) : rnd(i + 2) * 10, rnd(i + 3) * long, 0.5 + rnd(i + 8) * 1.7, 0, 7);
        p.fill();
      }
      x.save();
      x.globalAlpha = 0.92;
      x.drawImage(c, 18, y0, 10, long);
      x.restore();
    }
  },
};

// ---- Book ----------------------------------------------------------------------------------------------------------

/** A page that has lain long: its upper and lower edges are waves. A thought is round. */
function skin(x: Ctx, q: Sheet): void {
  const { w, h } = q;
  if (q.shape === "thought") return slab(x, q);
  const p: Point[] = [];
  for (let k = 0; k <= 24; k++) p.push([(w * k) / 24, Math.sin((k / 24) * 5.5) * 4]);
  for (let k = 1; k < 6; k++) p.push([w + Math.sin(k) * 1.5, (h * k) / 6]);
  for (let k = 24; k >= 0; k--) p.push([(w * k) / 24, h + Math.sin((k / 24) * 5 + 1) * 4]);
  x.beginPath();
  poly(x, p);
}
/** What is said runs to its speaker: a strip that leaves the page at `root` and ends in a point. */
function strip(x: Ctx, q: Sheet): void {
  const { w, h } = q;
  // `n` is the way out of the page, `s` the way along its edge.
  const n: Point = q.root![0] <= 2 ? [-1, 0] : q.root![0] >= w - 2 ? [1, 0] : q.root![1] <= 2 ? [0, -1] : [0, 1];
  const s: Point = [n[1], -n[0]];
  const [dx, dy] = [q.tip![0] - q.root![0], q.tip![1] - q.root![1]];
  const [out, off] = [dx * n[0] + dy * n[1], dx * s[0] + dy * s[1]];
  const half = n[0] ? Math.min(20, h * 0.3) : 20;
  const at = (a: number, o: number): [number, number] => [q.root![0] + s[0] * a + n[0] * o, q.root![1] + s[1] * a + n[1] * o];
  x.beginPath();
  x.moveTo(...at(half + 2, -7));
  x.bezierCurveTo(...at(half - 10, out * 0.6), ...at(off + 42, out * 0.45), ...at(off, out));
  x.bezierCurveTo(...at(off + 22, out * 0.5), ...at(-half - 14, out * 0.5), ...at(-half, -7));
  x.closePath();
}
const book: Painter = {
  reach: 14,
  paint(x, q, m, u) {
    const { w, h } = q;
    const age: [number, number][] = q.shape === "speech" ? [[0, 0.75], [0.02, 0.1], [0.045, 0.5], [0.06, 0], [0.94, 0], [0.955, 0.5], [0.98, 0.1], [1, 0.75]] : [[0, 0.35], [0.08, 0], [0.92, 0], [1, 0.35]];
    if (q.shape === "speech" && q.tip) plate(x, q, m, u, () => strip(x, q), 1.6);
    // Darker towards both ends; a page that speaks has its ends rolled.
    plate(x, q, m, u, () => skin(x, q), 1.6, () => ends(x, q, m, age));
    if (q.shape === "speech" || q.shape === "thought") return;
    const slim = q.shape === "label";
    const [a, b] = slim ? [8, 10.6] : [12, 15.5];
    x.strokeStyle = text(m, "rule");
    x.lineWidth = slim ? 1.2 : 1.6;
    x.strokeRect(a, a, w - 2 * a, h - 2 * a);
    x.strokeStyle = text(m, "gold");
    x.lineWidth = slim ? 2 : 3;
    x.strokeRect(b, b, w - 2 * b, h - 2 * b);
    bar(x, q, 22);
  },
  /** A gold letter on the side's colour, in a gold frame. */
  letter(x, sign, a, b, z, m, side, font) {
    x.save();
    const g = x.createLinearGradient(a, b, a + z, b + z);
    list(m, "gilt").forEach((c, i, all) => g.addColorStop(i / (all.length - 1), c));
    x.fillStyle = g;
    x.fillRect(a, b, z, z);
    x.fillStyle = side ?? text(m, "accent");
    x.fillRect(a + 4, b + 4, z - 8, z - 8);
    x.strokeStyle = "rgba(240, 210, 120, 0.75)";
    x.lineWidth = 1.3;
    for (let k = 0; k < 4; k++) {
      x.save();
      x.translate(a + z / 2, b + z / 2);
      x.rotate((k * Math.PI) / 2);
      x.beginPath();
      x.arc(z * 0.3, z * 0.3, z * 0.1, 0, 5.2);
      x.stroke();
      x.restore();
    }
    x.font = font;
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    x.fillStyle = text(m, "letter");
    x.fillText(sign, a + z / 2, b + z * 0.77);
    x.restore();
  },
};

// ---- Bronze, papyrus, wax ------------------------------------------------------------------------------------------

const bronze: Painter = {
  reach: 12,
  paint(x, q, m, u) {
    const { w, h } = q;
    const shine = () => {
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "rgba(255, 214, 140, 0.26)");
      g.addColorStop(0.35, "rgba(255, 214, 140, 0)");
      g.addColorStop(1, "rgba(0, 0, 0, 0.3)");
      x.fillStyle = g;
      x.fillRect(-90, -90, w + 200, h + 200);
    };
    if (q.shape === "speech" && q.tip) plate(x, q, m, u, () => wedge(x, q), 4, shine);
    plate(x, q, m, u, () => box(x, q, 3), 4, shine);
    if (q.shape === "thought") return;
    const e = q.shape === "label" ? 8 : 12;
    for (const a of [e, w - e]) for (const b of [e, h - e]) {
      const g = x.createRadialGradient(a - 1.5, b - 1.5, 0, a, b, 5);
      list(m, "rivet").forEach((c, i) => g.addColorStop([0, 0.6, 1][i]!, c));
      x.fillStyle = g;
      x.beginPath();
      x.arc(a, b, q.shape === "label" ? 3 : 4.6, 0, 7);
      x.fill();
    }
    bar(x, q, 22);
  },
};
/** Papyrus is frayed where the strips end, at the left and the right. */
function frayed(x: Ctx, q: Sheet): void {
  if (q.shape === "thought") return slab(x, q);
  const { w, h } = q;
  const p: Point[] = [];
  const run = (x0: number, y0: number, x1: number, y1: number, a: number, step: number) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) {
      const z = (rnd(p.length * 3 + 11 + (q.seed % 997)) - 0.5) * a + (a > 4 ? Math.sin(k * 0.7) * a * 0.25 : 0);
      p.push(x1 === x0 ? [x0 + z, mix(y0, y1, k / n)] : [mix(x0, x1, k / n), y0 + z]);
    }
  };
  run(0, 0, w, 0, 1.4, 12);
  run(w, 0, w, h, 8, 5);
  run(w, h, 0, h, 2.2, 8);
  run(0, h, 0, 0, 8, 5);
  x.beginPath();
  poly(x, p);
}
const papyrus: Painter = {
  reach: 14,
  paint(x, q, m, u) {
    if (q.shape === "speech" && q.tip) plate(x, q, m, u, () => wedge(x, q), 1.6);
    plate(x, q, m, u, () => frayed(x, q), 1.6, () => ends(x, q, m, [[0, 0.5], [0.09, 0], [0.91, 0], [1, 0.5]]));
    bar(x, q, 16);
  },
};
/** A wooden frame with dark wax in it. What is said hangs on a cord with a seal in the side's colour. */
const wax: Painter = {
  reach: 16,
  paint(x, q, m, u) {
    const speaks = q.shape === "speech" && q.tip && q.root;
    if (speaks) {
      const [a, b] = q.root!;
      const [c, d] = q.tip!;
      const cord = () => {
        x.beginPath();
        x.moveTo(clamp(a, 6, q.w - 6), clamp(b, 6, q.h - 6));
        x.quadraticCurveTo((a + c) / 2 - (d - b) * 0.4, (b + d) / 2 + (c - a) * 0.4, c, d);
        x.stroke();
      };
      x.save();
      x.lineCap = "round";
      x.strokeStyle = text(m, "cord");
      x.lineWidth = 4;
      cord();
      x.setLineDash([3, 4]);
      x.strokeStyle = text(m, "twist");
      x.lineWidth = 2;
      cord();
      x.restore();
    }
    const e = q.shape === "label" ? 9 : 15;
    plate(x, q, m, u, () => box(x, q, 7), 3);
    const inside = () => box(x, q, 7, e);
    x.save();
    inside();
    x.clip();
    lay(x, text(m, "inner"), { ...q, seed: q.seed + 3 });
    x.restore();
    bevel(x, inside, 4, "rgba(0, 0, 0, 0.75)", "rgba(255, 220, 170, 0.28)");
    bar(x, q, 20);
    if (!speaks) return;
    const [a, b] = [clamp(q.root![0], 7, q.w - 7), clamp(q.root![1], 7, q.h - 7)];
    cast(x, u * 0.4);
    x.fillStyle = q.side ?? text(m, "seal");
    x.beginPath();
    for (let k = 0; k <= 30; k++) {
      const [t, z] = [(k / 30) * 2 * Math.PI, 14 * (1 + 0.09 * Math.sin(k * 1.9) + 0.05 * Math.sin(k * 3.1))];
      x.lineTo(a + Math.cos(t) * z, b + Math.sin(t) * z);
    }
    x.fill();
    still(x);
    x.lineWidth = 1.5;
    for (const [c, from, to] of [["rgba(255, 220, 200, 0.35)", 2.6, 5.2], ["rgba(0, 0, 0, 0.4)", -0.6, 2]] as const) {
      x.strokeStyle = c;
      x.beginPath();
      x.arc(a, b, 9.2, from, to);
      x.stroke();
    }
  },
};

// ---- Floor ---------------------------------------------------------------------------------------------------------

/** One small stone of a floor. */
export function tile(x: Ctx, a: number, b: number, c: number, colour: string, n: number): void {
  x.save();
  x.translate(a, b);
  x.rotate((rnd(n) - 0.5) * 0.22);
  x.fillStyle = colour;
  x.fillRect(-c * 0.44, -c * 0.44, c * 0.88, c * 0.88);
  const v = rnd(n + 5) - 0.5;
  x.fillStyle = v > 0 ? `rgba(255, 255, 255, ${v * 0.26})` : `rgba(0, 0, 0, ${-v * 0.26})`;
  x.fillRect(-c * 0.44, -c * 0.44, c * 0.88, c * 0.88);
  x.restore();
}
function tiles(x: Ctx, a: number, b: number, a1: number, b1: number, c: number, colour: string, n = 0): void {
  const many = Math.round(Math.hypot(a1 - a, b1 - b) / c);
  for (let k = 0; k <= many; k++) tile(x, mix(a, a1, k / many), mix(b, b1, k / many), c, colour, n + k * 7 + a * 3 + b);
}
/** Points along the edge of a round box, `e` inside it. */
function along(w: number, h: number, r: number, e: number, n: number): Point[] {
  const [R, l, v] = [r - e, w - 2 * r, h - 2 * r];
  const Q = (Math.PI * R) / 2;
  const parts: [number, (d: number) => Point][] = [];
  const arc = (a: number, b: number, s: number) => parts.push([Q, (d) => [a + Math.cos(s + d / R) * R, b + Math.sin(s + d / R) * R]]);
  parts.push([l, (d) => [r + d, e]]);
  arc(w - r, r, -Math.PI / 2);
  parts.push([v, (d) => [w - e, r + d]]);
  arc(w - r, h - r, 0);
  parts.push([l, (d) => [w - r - d, h - e]]);
  arc(r, h - r, Math.PI / 2);
  parts.push([v, (d) => [e, h - r - d]]);
  arc(r, r, Math.PI);
  const whole = parts.reduce((k, p) => k + p[0], 0);
  return Array.from({ length: n }, (_, k) => {
    let d = (k / n) * whole;
    let i = 0;
    while (i < parts.length - 1 && d >= parts[i]![0]) d -= parts[i++]![0];
    return parts[i]![1](d);
  });
}
const floor: Painter = {
  reach: 10,
  paint(x, q, m, u) {
    const { w, h } = q;
    const white = text(m, "stone");
    if (q.shape === "speech" && q.tip) plate(x, q, m, u, () => wedge(x, q), 3);
    plate(x, q, m, u, () => box(x, q, 0), 3);
    if (q.shape === "thought") {
      const r = Math.min(h / 2.1, 60);
      const ring = along(w, h, r, 11, Math.round((2 * (w + h) - 1.7 * r - 80) / 6));
      return ring.forEach(([a, b], k) => tile(x, a, b, 5, white, k));
    }
    for (const [e, c] of q.shape === "label" ? [[7, 5]] as const : [[9, 6], [16, 4]] as const) {
      tiles(x, e, e, w - e, e, c, white);
      tiles(x, e, h - e, w - e, h - e, c, white, 90);
      tiles(x, e, e, e, h - e, c, white, 40);
      tiles(x, w - e, e, w - e, h - e, c, white, 70);
    }
    if (q.shape === "large" && q.side) for (const d of [0, 6]) tiles(x, 26 + d, 26, 26 + d, h - 26, 6, q.side, d);
  },
};

// ---- The rich book -------------------------------------------------------------------------------------------------

function ball(x: Ctx, a: number, b: number, r: number): void {
  const g = x.createRadialGradient(a - r * 0.4, b - r * 0.4, 0, a, b, r);
  for (const [f, c] of [[0, "#fff3bd"], [0.6, "#d8a437"], [1, "#94651a"]] as const) g.addColorStop(f, c);
  x.fillStyle = g;
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fill();
}
function leaf(x: Ctx, a: number, b: number, turn: number, s: number, colour: string, ink: string): void {
  x.save();
  x.translate(a, b);
  x.rotate(turn);
  x.scale(s, s);
  x.fillStyle = colour;
  x.strokeStyle = ink;
  x.lineWidth = 0.16;
  x.beginPath();
  x.moveTo(0, 0);
  x.bezierCurveTo(0.2, -1.1, 1, -1.3, 1.1, -0.55);
  x.bezierCurveTo(1.5, -0.75, 2, -0.4, 2.4, 0);
  x.bezierCurveTo(2, 0.4, 1.5, 0.75, 1.1, 0.55);
  x.bezierCurveTo(1, 1.3, 0.2, 1.1, 0, 0);
  x.fill();
  x.stroke();
  x.restore();
}
/** A stem with ivy leaves and gold balls, as in the margins of French books. */
function ivy(x: Ctx, a: number, b: number, a1: number, b1: number, m: Material, first: number): void {
  const n = Math.max(2, Math.round(Math.hypot(a1 - a, b1 - b) / 17));
  const t = Math.atan2(b1 - b, a1 - a);
  const [ink, leaves] = [text(m, "ink"), list(m, "leaves")];
  const at = (f: number): [number, number] => {
    const s = Math.sin((f * n * Math.PI) / 2 + first) * 4.2;
    return [mix(a, a1, f) - Math.sin(t) * s, mix(b, b1, f) + Math.cos(t) * s];
  };
  x.save();
  x.strokeStyle = ink;
  x.lineWidth = 1;
  x.beginPath();
  for (let i = 0; i <= n * 6; i++) x.lineTo(...at(i / n / 6));
  x.stroke();
  for (let i = 1; i <= n; i++) {
    const p = at((i - 0.3) / n);
    const d = i % 2 ? 1 : -1;
    const q = t + d * 1.05;
    const e: [number, number] = [p[0] + Math.cos(q) * 5, p[1] + Math.sin(q) * 5];
    x.beginPath();
    x.moveTo(...p);
    x.lineTo(...e);
    x.stroke();
    if ((i + first) % 3 === 2) ball(x, e[0] + Math.cos(q) * 2, e[1] + Math.sin(q) * 2, 2.7);
    else leaf(x, ...e, q - d * 0.4, 3.5, leaves[(i + first) % leaves.length]!, ink);
  }
  leaf(x, ...at(1), t, 3.6, leaves[0]!, ink);
  x.restore();
}
/** The clipped grain of the page inside a path, darker towards both ends. */
function page(x: Ctx, q: Sheet, m: Material, path: () => void, age: readonly (readonly [number, number])[]): void {
  x.save();
  path();
  x.clip();
  lay(x, m.grain, q);
  ends(x, q, m, age);
  x.restore();
}
/** The speech scroll: a strip of parchment that starts at the speaker and ends in a curl. */
function scroll(x: Ctx, given: Sheet, m: Material, u: number): void {
  // Painted with the speaker at the lower left, then turned over to where he stands.
  const [fx, fy] = given.tip ? [given.tip[0] > given.w / 2, given.tip[1] < 0] : [false, false];
  const { w, h } = given;
  x.save();
  if (fx) x.transform(-1, 0, 0, 1, w, 0);
  if (fy) x.transform(1, 0, 0, -1, 0, h);
  const tip: Point | null = given.tip ? [fx ? w - given.tip[0] : given.tip[0], fy ? h - given.tip[1] : given.tip[1]] : null;
  const wave = (f: number) => Math.sin(f * 6.1 + 0.6) * 4.5;
  const body = () => {
    x.beginPath();
    for (let i = 0; i <= 30; i++) x.lineTo((w * i) / 30, 4 + wave(i / 30));
    for (let i = 30; i >= 0; i--) x.lineTo((w * i) / 30, h - 4 + wave(i / 30));
    x.closePath();
  };
  const strip = () => {
    const [a, b] = tip!;
    x.beginPath();
    if (b < h) {
      x.moveTo(5, h * 0.22);
      x.bezierCurveTo(-26, h * 0.16, a + 16, b - 20, a, b);
      x.bezierCurveTo(a + 24, b + 6, -20, h * 0.86, 5, h * 0.8);
    } else {
      const d = b - h;
      x.moveTo(4, h * 0.42);
      x.bezierCurveTo(-34, h * 0.62, Math.min(40, a), h + d * 0.35, a, b);
      x.bezierCurveTo(a + 60, h + d * 0.5, 34, h * 1.02, 34, h - 2);
    }
    x.closePath();
  };
  const end = () => {
    x.beginPath();
    x.moveTo(w - 26, 20);
    x.lineTo(w + 27, 26);
    x.lineTo(w + 27, h + 13);
    x.lineTo(w - 26, h + 5);
    x.closePath();
  };
  const back = (path: () => void, a: number, b: number) => {
    path();
    const g = x.createLinearGradient(a, 0, b, 0);
    g.addColorStop(0, text(m, "back_dark"));
    g.addColorStop(1, text(m, "back"));
    x.fillStyle = g;
    x.fill();
  };
  if (tip) back(strip, 30, tip[0]);
  back(end, w - 10, w + 27);
  still(x);
  if (tip) bevel(x, strip, 1.3, m.lit, m.cut);
  bevel(x, end, 1.3, m.lit, m.cut);
  const g = x.createLinearGradient(w + 19, 0, w + 35, 0);
  [text(m, "back_dark"), m.base, text(m, "back_dark")].forEach((c, i) => g.addColorStop(i / 2, c));
  x.fillStyle = g;
  x.beginPath();
  x.roundRect(w + 19, 23, 15, h - 7, 6);
  x.fill();
  x.strokeStyle = m.cut;
  x.lineWidth = 1;
  x.stroke();
  x.beginPath();
  x.ellipse(w + 26.5, 25, 5, 2.2, 0, 0, 7);
  x.stroke();
  x.save();
  x.shadowColor = "rgba(0, 0, 0, 0.55)";
  x.shadowBlur = 9 * u;
  x.shadowOffsetY = 3 * u;
  body();
  x.fillStyle = m.base;
  x.fill();
  x.restore();
  page(x, given, m, body, [[0, 0.6], [0.06, 0], [0.4, 0.1], [0.55, 0], [0.94, 0], [1, 0.6]]);
  bevel(x, body, 1.5, m.lit, m.cut);
  x.strokeStyle = text(m, "rule");
  x.lineWidth = 1;
  for (const d of [9, h - 9]) {
    x.beginPath();
    for (let i = 1; i < 30; i++) x.lineTo((w * i) / 30, d + wave(i / 30));
    x.stroke();
  }
  x.restore();
}
/** A thought stands in a cloud as painters of books drew the sky: rings of blue waves. */
function cloud(x: Ctx, q: Sheet, m: Material): void {
  const { w, h } = q;
  const r = Math.min(h / 2.1, 56);
  const edge = along(w, h, r, 3, Math.max(8, Math.round((2 * (w + h) - 1.7 * r) / 21)));
  const sky = list(m, "sky");
  sky.forEach((c, i) => {
    const wide = 14.5 - i * 3.6;
    x.fillStyle = c;
    x.beginPath();
    for (const [a, b] of edge) x.moveTo(a + wide, b), x.arc(a, b, wide, 0, 7);
    x.roundRect(3, 3, w - 6, h - 6, r - 3);
    if (q.tip) for (const [f, z] of [[0.55, 9.5], [0.86, 6]] as const) {
      const [a, b] = between(q, f);
      const k = z * (1 - i * 0.24);
      x.moveTo(a + k, b);
      x.arc(a, b, k, 0, 7);
    }
    x.fill();
    still(x);
  });
  const inside = () => {
    x.beginPath();
    x.roundRect(9, 9, w - 18, h - 18, r - 9);
  };
  page(x, q, m, inside, [[0, 0], [1, 0]]);
  x.strokeStyle = sky[0]!;
  x.lineWidth = 1.4;
  inside();
  x.stroke();
}
const codex: Painter = {
  reach: 38,
  paint(x, q, m, u) {
    const { w, h } = q;
    cast(x, u);
    if (q.shape === "speech") return scroll(x, q, m, u);
    if (q.shape === "thought") return cloud(x, q, m);
    const path = () => skin(x, q);
    // Under a large page lie two more.
    for (const [d, c] of q.shape === "large" ? [[5, text(m, "under_dark")], [2.5, text(m, "under")], [0, m.base]] as const : [[0, m.base]] as const) {
      x.save();
      x.translate(d, d);
      path();
      x.fillStyle = c;
      x.fill();
      x.restore();
      still(x);
    }
    page(x, q, m, path, [[0, 0.34], [0.07, 0], [0.93, 0], [1, 0.34]]);
    bevel(x, path, 1.5, m.lit, m.cut);
    const gold = text(m, "gold");
    if (q.shape === "large") {
      ivy(x, 23, h - 26, 23, 26, m, 1);
      ivy(x, 44, h - 21, w - 24, h - 21, m, 2);
      const [a, b, wide, long] = [37, 20, 7, h - 50];
      x.fillStyle = gold;
      x.fillRect(a - 1.8, b - 1.8, wide + 3.6, long + 3.6);
      x.fillStyle = q.side ?? text(m, "accent");
      x.fillRect(a, b, wide, long);
      x.fillStyle = "rgba(255, 240, 190, 0.55)";
      for (let k = 6; k < long; k += 12) x.fillRect(a + wide / 2 - 0.8, b + k, 1.6, 1.6);
      return;
    }
    x.strokeStyle = text(m, "rule");
    x.lineWidth = 1.3;
    x.strokeRect(9, 9, w - 18, h - 18);
    x.strokeStyle = gold;
    x.lineWidth = 2.6;
    x.strokeRect(12.4, 12.4, w - 24.8, h - 24.8);
    for (const a of [12.4, w - 12.4]) for (const b of [12.4, h - 12.4]) ball(x, a, b, 4.4);
  },
  /** A gold letter on the side's colour, in a gold frame. */
  letter(x, sign, a, b, z, m, side, font) {
    x.save();
    const g = x.createLinearGradient(a, b, a + z, b + z);
    ["#fbe79c", "#b98628", "#f3d677", "#9c6d1c"].forEach((c, i) => g.addColorStop(i / 3, c));
    x.fillStyle = text(m, "ink");
    x.fillRect(a - 1, b - 1, z + 2, z + 2);
    x.fillStyle = g;
    x.fillRect(a, b, z, z);
    const e = z * 0.075;
    x.fillStyle = side ?? text(m, "accent");
    x.fillRect(a + e, b + e, z - 2 * e, z - 2 * e);
    x.beginPath();
    x.rect(a + e, b + e, z - 2 * e, z - 2 * e);
    x.clip();
    x.strokeStyle = "rgba(255, 226, 140, 0.34)";
    x.lineWidth = 0.8;
    for (let k = -z; k < z * 2; k += z / 9) {
      x.beginPath();
      x.moveTo(a + k, b);
      x.lineTo(a + k + z, b + z);
      x.moveTo(a + k, b);
      x.lineTo(a + k - z, b + z);
      x.stroke();
    }
    x.font = font;
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    x.lineJoin = "round";
    x.lineWidth = z * 0.09;
    x.strokeStyle = "rgba(30, 12, 4, 0.8)";
    x.strokeText(sign, a + z / 2, b + z * 0.79);
    x.fillStyle = g;
    x.fillText(sign, a + z / 2, b + z * 0.79);
    x.restore();
  },
};

export const PAINTERS: Record<string, Painter> = { stone, book, bronze, papyrus, wax, floor, codex };

// ---- Painted once --------------------------------------------------------------------------------------------------

export interface Painted {
  canvas: HTMLCanvasElement;
  /** Where the canvas begins, left of and above the box, in units. */
  left: number;
  top: number;
}
const made = new Map<string, Painted>();
/** The sheet of a sign, painted the first time it is asked for. `extra` paints on top of it. */
export function sheet(name: string, given: Sheet, m: Material, u: number, extra?: { key: string; paint(x: Ctx): void }): Painted {
  const whole = (p?: Point): Point | undefined => p && [Math.round(p[0]), Math.round(p[1])];
  const q: Sheet = { ...given, ...(given.tip ? { root: whole(given.root)!, tip: whole(given.tip)! } : {}) };
  const key = JSON.stringify([name, q, m.base, u, extra?.key]);
  let p = made.get(key);
  if (p) return p;
  const painter = PAINTERS[name]!;
  const past = painter.reach + 34;
  const [tx, ty] = q.tip ?? [0, 0];
  const [left, top] = [past + Math.max(0, -tx), past + Math.max(0, -ty)];
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((left + Math.max(q.w, tx) + past) * u);
  canvas.height = Math.ceil((top + Math.max(q.h, ty) + past) * u);
  const x = canvas.getContext("2d")!;
  x.scale(u, u);
  x.translate(left, top);
  x.save();
  painter.paint(x, q, m, u);
  x.restore();
  extra?.paint(x);
  if (made.size > 80) made.clear();
  made.set(key, (p = { canvas, left, top }));
  return p;
}

/** The dust a slab throws up when it lands; `k` from 0 to 1. */
export function dust(x: Ctx, w: number, h: number, k: number, colour: string): void {
  if (k <= 0 || k >= 1) return;
  x.save();
  x.globalAlpha *= 1 - k;
  x.fillStyle = colour;
  for (let i = 0; i < 34; i++) {
    const edge = i % 3;
    const [a, b] = [edge === 1 ? 0 : edge === 2 ? w : rnd(i) * w, edge ? rnd(i) * h : h];
    const d = k * (14 + rnd(i + 9) * 26);
    x.beginPath();
    x.arc(a + (edge === 1 ? -d : edge === 2 ? d : (rnd(i + 3) - 0.5) * 20), b + (edge ? (rnd(i + 5) - 0.3) * 14 : d * 0.7), 2.5 + rnd(i + 7) * 4 * k, 0, 7);
    x.fill();
  }
  x.restore();
}

const laid = new Map<string, HTMLCanvasElement>();
/** Words laid in small stones: the letters are read on a grid, and every hit becomes one stone. `size` in units; the font is set. */
export function mosaic(ctx: Ctx, words: string, x: number, y: number, size: number, colour: string, u: number): void {
  const { font, textAlign } = ctx;
  const spacing = (ctx as Ctx & { letterSpacing: string }).letterSpacing;
  const wide = ctx.measureText(words).width / u;
  const key = JSON.stringify([words, size, colour, u, font, spacing]);
  let c = laid.get(key);
  if (!c) {
    const cell = Math.max(2.2, size / 24);
    const [n, m] = [Math.ceil((wide + size * 0.4) / cell), Math.ceil((size * 1.5) / cell)];
    const grid = document.createElement("canvas");
    [grid.width, grid.height] = [n, m];
    const g = grid.getContext("2d", { willReadFrequently: true })! as Ctx & { letterSpacing: string };
    g.scale(1 / cell / u, 1 / cell / u);
    g.font = font;
    g.letterSpacing = spacing;
    g.fillText(words, size * 0.2 * u, size * 1.1 * u);
    const d = g.getImageData(0, 0, n, m).data;
    c = document.createElement("canvas");
    [c.width, c.height] = [Math.ceil(n * cell * u), Math.ceil(m * cell * u)];
    const p = c.getContext("2d")!;
    p.scale(u, u);
    for (const bed of [true, false]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3]! > 118) {
      const [a, b] = [(i + 0.5) * cell, (j + 0.5) * cell];
      if (bed) p.fillStyle = "rgba(40, 12, 6, 0.75)", p.fillRect(a - cell * 0.66, b - cell * 0.66, cell * 1.4, cell * 1.4);
      else tile(p, a, b, cell * 1.04, colour, i * 31 + j * 57);
    }
    if (laid.size > 40) laid.clear();
    laid.set(key, c);
  }
  const left = textAlign === "center" ? wide / 2 : 0;
  ctx.drawImage(c, x - (left + size * 0.2) * u, y - size * 1.1 * u);
}

/** Clips to `share` of the squares of a grid over a box, in an order of its own: how a floor is laid. */
export function patches(x: Ctx, a: number, b: number, w: number, h: number, g: number, share: number): void {
  x.beginPath();
  for (let j = 0; j * g < h; j++) for (let i = 0; i * g < w; i++) if (rnd(i * 13 + j * 91) < share) x.rect(a + i * g, b + j * g, g + 0.5, g + 0.5);
  x.clip();
}
