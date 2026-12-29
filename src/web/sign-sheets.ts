/**
 * Signs made of a material (#616): the carved stone and the page of a medieval book, from the looks workshop of
 * 29 December 2026. A sheet is painted once into a canvas of its own, without its words, and then only moved, so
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
function grain(name: string): HTMLCanvasElement {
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
    const age = q.shape === "speech" ? [[0, 0.75], [0.02, 0.1], [0.045, 0.5], [0.06, 0], [0.94, 0], [0.955, 0.5], [0.98, 0.1], [1, 0.75]] : [[0, 0.35], [0.08, 0], [0.92, 0], [1, 0.35]];
    const piece = (path: () => void, aged: boolean) => {
      cast(x, u);
      path();
      x.fillStyle = m.base;
      x.fill();
      still(x);
      x.save();
      path();
      x.clip();
      lay(x, m.grain, q);
      if (aged) {
        // Darker towards both ends; a page that speaks has its ends rolled.
        const g = x.createLinearGradient(0, 0, w, 0);
        for (const [f, a] of age as [number, number][]) g.addColorStop(f, `rgba(${text(m, "age")}, ${a})`);
        x.fillStyle = g;
        x.fillRect(-10, -10, w + 20, h + 20);
      }
      x.restore();
      bevel(x, path, 1.6, m.lit, m.cut);
    };
    if (q.shape === "speech" && q.tip) piece(() => strip(x, q), false);
    piece(() => skin(x, q), true);
    if (q.shape === "speech" || q.shape === "thought") return;
    const slim = q.shape === "label";
    const [a, b] = slim ? [8, 10.6] : [12, 15.5];
    x.strokeStyle = text(m, "rule");
    x.lineWidth = slim ? 1.2 : 1.6;
    x.strokeRect(a, a, w - 2 * a, h - 2 * a);
    x.strokeStyle = text(m, "gold");
    x.lineWidth = slim ? 2 : 3;
    x.strokeRect(b, b, w - 2 * b, h - 2 * b);
    if (q.shape === "large" && q.side) {
      x.save();
      x.globalAlpha = 0.88;
      x.fillStyle = q.side;
      x.fillRect(22, 22, 9, h - 44);
      x.restore();
    }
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

export const PAINTERS: Record<string, Painter> = { stone, book };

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
