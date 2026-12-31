/**
 * What lies on a page of the war book, painted once: letters, spears, thorns, shields (#773, the owner's pick of 30 Dec 2026).
 * Every shape goes on three sheets: its colour, its height with how much of it is metal, and the second it arrives. The page's
 * shader (shader.ts) lights them. Spears, thorns and shields are ornament and claim nothing about real weapons.
 */
import type { Side } from "../../scene/settings.ts";
import { CARDS, COLOURS, lookOfSide } from "../../scene/settings.ts";
import { signShapes } from "../banner/draw.ts";

type Ctx = CanvasRenderingContext2D;
type At = [number, number];
type Paint = string | ((x: Ctx) => CanvasGradient);
/** When a shape arrives: at `t0`, or running from `a` to `b` between `t0` and `t1`. */
interface Way { t0: number; t1?: number; a?: At; b?: At }
/** The width and height of the layout every page is made in. */
export const PAGE_SIZE = [1280, 720] as const;
const rnd = (i: number, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const poly = (p: At[]) => (x: Ctx) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); x.fill(); };
/** Along a line from a to b: `s` units on, `o` to its side. */
function along(a: At, b: At): { n: number; at: (s: number, o?: number) => At } {
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]), [ex, ey] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
  return { n, at: (s, o = 0) => [a[0] + ex * s - ey * o, a[1] + ey * s + ex * o] };
}
const blend = (hex: string, k: number) => `rgb(${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).join()})`;

/** Words broken into lines: the size of the letters, and from foot to foot. */
export interface Block { lines: string[]; size: number; hand: Hand; lead: number }
/** How letters look: large ones, names in capitals, and what stands beside them. */
export type Hand = "title" | "name" | "small";
const FACES: Record<Hand, (size: number) => string> = { title: (s) => `700 ${s}px Almendra`, name: (s) => `800 ${s}px Cinzel`, small: (s) => `400 ${s}px Fondamento` };

export class Relief {
  readonly sheets: HTMLCanvasElement[];
  private readonly x: Ctx[];
  readonly black: boolean;
  /** `z`: pixels a unit. */
  constructor(black: boolean, z: number) {
    this.black = black;
    this.sheets = [0, 1, 2].map(() => Object.assign(document.createElement("canvas"), { width: Math.ceil(PAGE_SIZE[0] * z), height: Math.ceil(PAGE_SIZE[1] * z) }));
    this.x = this.sheets.map((c) => c.getContext("2d")!);
    for (const x of this.x) x.scale(z, z);
    for (const [i, colour] of [[1, "#000"], [2, "#fff"]] as const) { this.x[i]!.fillStyle = colour; this.x[i]!.fillRect(0, 0, ...PAGE_SIZE); }
  }
  put(draw: (x: Ctx) => void, colour: Paint, high: number, metal: number, w: Way): void {
    const second = (t: number) => { const g = Math.round((Math.min(t, 8) / 8) * 255); return `rgb(${g},${g},${g})`; };
    const [paint, relief, arrival] = this.x as [Ctx, Ctx, Ctx];
    paint.fillStyle = paint.strokeStyle = typeof colour === "string" ? colour : colour(paint);
    relief.fillStyle = relief.strokeStyle = `rgb(${Math.round(255 * high)},${Math.round(255 * metal)},0)`;
    if (w.a && w.b) {
      const g = arrival.createLinearGradient(...w.a, ...w.b);
      g.addColorStop(0, second(w.t0)); g.addColorStop(1, second(w.t1 ?? w.t0));
      arrival.fillStyle = arrival.strokeStyle = g;
    } else arrival.fillStyle = arrival.strokeStyle = second(w.t0);
    for (const x of this.x) draw(x);
  }

  private font(hand: Hand, size: number): void {
    for (const x of this.x) { x.font = FACES[hand](size); x.letterSpacing = hand === "name" ? "1.6px" : "0px"; x.textAlign = "left"; x.textBaseline = "alphabetic"; }
  }
  /** One line of letters, written from left to right between `t0` and `t1`; y is its foot, x its left end or its `middle`. Gold on black pages, ink on parchment. */
  say(s: string, x: number, y: number, hand: Hand, size: number, t0: number, t1: number, middle = false): void {
    this.font(hand, size);
    const w = this.x[0]!.measureText(s).width, x0 = middle ? x - w / 2 : x;
    const gold = (x: Ctx) => {
      const g = x.createLinearGradient(0, y - size * 0.72, 0, y + size * 0.2);
      for (const [o, c] of [[0, "#fff3c4"], [0.45, "#f0c45a"], [0.8, "#b57a24"], [1, "#7d4c12"]] as const) g.addColorStop(o, c);
      return g;
    };
    const colour: Paint = this.black ? { title: gold, name: "#dfe2e8", small: "#e8cf96" }[hand] : hand === "small" ? "#3b2110" : "#1d0f06";
    this.put((x) => x.fillText(s, x0, y), colour, this.black ? (hand === "title" ? 0.9 : 0.7) : 0.16, this.black ? (hand === "title" ? 1 : 0.55) : 0, { t0, t1, a: [x0, 0], b: [x0 + w, 0] });
  }
  /** Words in lines no wider than `w` and no taller than `tall` together: its letters get smaller until they fit. */
  fit(s: string, size: number, w: number, tall: number, hand: Hand = "title"): Block {
    const lead = hand === "small" ? 1.2 : LEAD;
    for (; ; size -= 2) {
      this.font(hand, size);
      const lines: string[] = [];
      for (const word of s.split(" ")) {
        const last = lines[lines.length - 1];
        if (last !== undefined && this.x[0]!.measureText(`${last} ${word}`).width <= w) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
      }
      if (size <= 24 || (lines.length * size * lead <= tall && lines.every((l) => this.x[0]!.measureText(l).width <= w))) return { lines, size, hand, lead: size * lead };
    }
  }
  /** Lines under each other from the first one's foot on, written between `t0` and `t1`. */
  lines(f: Block, x: number, y: number, t0: number, t1: number, middle = false): void {
    const all = f.lines.join("").length;
    let n = 0;
    f.lines.forEach((l, i) => { const at = (k: number) => t0 + ((t1 - t0) * k) / all; this.say(l, x, y + i * f.lead, f.hand, f.size, at(n), at(n + l.length), middle); n += l.length; });
  }

  /** A spear thrown into the page from a to b, with the point a side's men carry: the long iron of a javelin, or a broad leaf. */
  spear(a: At, b: At, t: number, javelin: boolean, seed: number, wide = 1.2): void {
    const { n, at } = along(a, b), w: Way = { t0: t, t1: t + 0.32, a, b }, iron = javelin ? 128 : 74, r = 4.3 * wide, wood = n - iron;
    this.put(poly([at(0, -r * 0.8), at(wood, -r), at(wood, r), at(0, r * 0.8)]), (x) => { const g = x.createLinearGradient(...at(0, -r), ...at(0, r)); g.addColorStop(0, "#c08a3c"); g.addColorStop(1, "#6e4315"); return g; }, 0.62, 0.75, w);
    // Bindings on the shaft, and notches of use.
    for (let i = 0; i < 9; i++) { const s = (0.08 + 0.84 * rnd(i, seed)) * wood; this.put(poly([at(s, -r * 1.35), at(s + 7, -r * 1.35), at(s + 7, r * 1.35), at(s, r * 1.35)]), i % 3 ? "#f0c964" : "#2a1a0c", 0.8, i % 3 ? 1 : 0, w); }
    const [back, front] = javelin ? [20, 4] : [14, 12];
    this.put(poly([at(wood - back, -r * 1.6), at(wood + front, -r * 1.3), at(wood + front, r * 1.3), at(wood - back, r * 1.6)]), "#e0b24c", 0.9, 1, w);
    if (javelin) {
      this.put(poly([at(wood, -r * 0.55), at(n - 18, -r * 0.42), at(n - 18, r * 0.42), at(wood, r * 0.55)]), "#c9ccd2", 0.7, 1, w);
      this.put(poly([at(n - 26, -r * 1.7), at(n), at(n - 26, r * 1.7), at(n - 20)]), "#eef0f4", 0.95, 1, w);
      return;
    }
    const leaf = (k: number): At[] => [-1, 1].flatMap((side) => { const p = Array.from({ length: 17 }, (_, i) => at(wood + 8 + ((iron - 8) * i) / 16, side * k * 11.5 * wide * Math.sin(Math.PI * (0.12 + (0.88 * i) / 16) ** 0.62))); return side < 0 ? p : p.reverse(); });
    this.put(poly(leaf(1)), "#aeb2ba", 0.62, 1, w);
    this.put(poly(leaf(0.45)), "#eef0f4", 1, 1, w);
    this.put(poly([at(wood + 8, -0.8), at(n - 5, -0.3), at(n - 5, 0.3), at(wood + 8, 0.8)]), "#4a4c52", 0.5, 1, w);
  }
  /** Thorns that wind from a to b, or a laurel branch in gold: the motif of the series. */
  thorn(a: At, b: At, t: number, seed: number, swing = 10): void {
    const { n, at } = along(a, b), w: Way = { t0: t, t1: t + 1.3, a, b }, colour = this.black ? "#8d6a2c" : "#2a170a";
    const laurel = CARDS?.motif === "laurel";
    const on = (s: number, o = 0) => at(s, (laurel ? 0.5 : 1) * swing * Math.sin(s / 27 + seed) * (0.7 + 0.5 * Math.sin(s / 71 + 2 * seed)) + o);
    if (laurel) {
      const stem = (wide: number) => (x: Ctx) => { x.lineWidth = wide; x.lineJoin = x.lineCap = "round"; x.beginPath(); x.moveTo(...on(0)); for (let s = 4; s <= n; s += 4) x.lineTo(...on(s)); x.stroke(); };
      this.put(stem(3), "#8a5f1e", 0.6, 1, w);
      for (let s = 10, i = 0; s < n - 22; s += 13, i++) {
        const [side, long, open] = [i % 2 ? 1 : -1, 21 + 6 * rnd(i, seed), 9 + 4 * rnd(i, seed + 3)];
        const leaf = (k: number): At[] => [on(s), on(s + 0.3 * long, side * (0.2 * open + 5.5 * k)), on(s + 0.7 * long, side * (0.75 * open + 5 * k)), on(s + long, side * (open + 2)), on(s + 0.75 * long, side * (0.6 * open - 3.5 * k)), on(s + 0.3 * long, side * (0.2 * open - 2.5 * k))];
        this.put(poly(leaf(1.35)), "#3d2208", 0.4, 0, w);
        this.put(poly(leaf(1)), i % 3 ? "#d9a93f" : "#f0cc6c", 0.85, 0.95, w);
      }
      return;
    }
    this.put((x) => { x.lineWidth = 3; x.lineJoin = x.lineCap = "round"; x.beginPath(); x.moveTo(...on(0)); for (let s = 4; s <= n; s += 4) x.lineTo(...on(s)); x.stroke(); }, colour, 0.7, 0.9, w);
    for (let s = 12, i = 0; s < n - 8; s += 15 + 9 * rnd(i, seed), i++) this.put(poly([on(s - 4), on(s + 5), on(s + 10, (i % 2 ? 1 : -1) * (9 + 8 * rnd(i, seed + 3)))]), colour, 0.7, 0.9, w);
  }
  /** Spears with thorns on the sides of a box, `l`eft, `b`elow, `t`op, `r`ight. They stand a little askew and reach past the corners. */
  frame([x0, y0, x1, y1]: readonly [number, number, number, number], javelin: boolean, t: number, sides = "lbtr"): void {
    const on = (s: string) => sides.includes(s);
    if (on("l")) this.thorn([x0, y1 + 24], [x0, y0 - 20], t + 0.05, 1);
    if (on("b")) this.thorn([x0 - 34, y1], [x1 + 16, y1], t + 0.2, 4);
    if (on("t")) this.thorn([x1 + 16, y0], [x0 - 34, y0], t + 0.3, 7);
    if (on("r")) this.thorn([x1, y0 - 20], [x1, y1 + 24], t + 0.4, 11, 7);
    if (on("l")) this.spear([x0 + 6, y1 + 66], [x0 - 1, y0 - 36], t, javelin, 1);
    if (on("b")) this.spear([x1 + 54, y1 - 12], [x0 - 48, y1 + 4], t + 0.15, javelin, 2);
    if (on("t")) this.spear([x0 - 58, y0 - 8], [x1 + 28, y0 + 2], t + 0.3, javelin, 3);
    if (on("r")) this.spear([x1 - 8, y0 - 74], [x1, y1 + 30], t + 0.45, javelin, 4);
  }
  /** A side's shield after a battle: its colour, its sign in gold, cuts in the rim. */
  shield(side: Side, cx: number, cy: number, r: number, t: number): void {
    const w: Way = { t0: t }, { men, sign } = lookOfSide(side), square = men === "legionary", [rx, ry] = square ? [r * 0.92, r * 1.08] : [r, r];
    const ring = (k: number, cut = true): At[] => Array.from({ length: 160 }, (_, i) => {
      const q = (i / 160) * 2 * Math.PI;
      const m = square ? (Math.abs(Math.cos(q)) ** 7 + Math.abs(Math.sin(q)) ** 7) ** (-1 / 7) : 1;
      const d = cut ? CUTS.reduce((s, [a, deep, wide]) => s - deep * Math.max(0, 1 - Math.abs(q - a) / wide), 1) : 1;
      return [cx + Math.cos(q) * m * rx * k * d, cy + Math.sin(q) * m * ry * k * d];
    });
    const { top, side: dark } = COLOURS[side]!;
    this.put(poly(ring(1)), "#2a1a0c", 0.35, 0, w);
    this.put(poly(ring(0.975)), "#e3b650", 0.85, 1, w);
    this.put(poly(ring(0.86)), dark, 0.45, 0.1, w);
    this.put(poly(ring(0.835)), blend(top, 1.08), 0.55, 0.25, w);
    const nails = square ? 20 : 18, rim = ring(0.917, false);
    for (let i = 0; i < nails; i++) this.put((x) => { x.beginPath(); x.arc(...rim[Math.floor(((i + 0.5) / nails) * 160)]!, 0.036 * r, 0, 7); x.fill(); }, "#fff0b4", 1, 1, w);
    const k = SIGN_SIZE[sign] * r, up = sign === "crescent" ? 0.03 / 0.55 : 0;
    const outline = (x: Ctx) => { x.beginPath(); for (const s of signShapes(side)) { s.getPoints(40).forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, cx + p.x * k, cy + up * r - p.y * k)); x.closePath(); } };
    this.put((x) => { outline(x); x.lineWidth = 5; x.lineJoin = "round"; x.stroke(); }, "#0c0906", 0.3, 0, w);
    this.put((x) => { outline(x); x.fill(); }, "#f6d273", 1, 1, w);
    for (const [a, b, c, d] of SCARS) this.put(poly([[cx + a * r, cy + b * r], [cx + ((a + c) / 2) * r + 2, cy + ((b + d) / 2) * r - 1.5], [cx + c * r, cy + d * r], [cx + ((a + c) / 2) * r - 1, cy + ((b + d) / 2) * r + 1.5]]), "#140b06", 0.2, 0, w);
  }
  /** Bare skin round letters that stand on a picture. */
  halo(s: string, x: number, y: number, hand: Hand, size: number, t: number): void {
    this.font(hand, size);
    const x0 = x - this.x[0]!.measureText(s).width / 2;
    this.put((c) => { c.lineWidth = 0.27 * size; c.lineJoin = "round"; c.strokeText(s, x0, y); }, this.black ? "#0b0808" : "#e9d3a2", 0.35, 0, { t0: t });
  }
  /** A way in short strokes, one after the other between `t0` and `t1`, with a point at its end. */
  strokes(p: readonly At[], t0: number, t1: number): void {
    const colour = this.black ? "#f6d273" : "#1d0f06", metal = this.black ? 1 : 0;
    const long = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i]![0], q[1] - p[i]![1])), all = long.reduce((a, b) => a + b, 0);
    const at = (s: number): At => { let i = 0; while (i < long.length - 1 && s > long[i]!) s -= long[i++]!; const k = s / (long[i]! || 1); return [p[i]![0] + (p[i + 1]![0] - p[i]![0]) * k, p[i]![1] + (p[i + 1]![1] - p[i]![1]) * k]; };
    for (let s = 6; s < all - 30; s += 34) this.put((c) => { c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(...at(s)); c.lineTo(...at(Math.min(all - 24, s + 18))); c.stroke(); }, colour, 0.6, metal, { t0: t0 + ((t1 - t0) * s) / all });
    const e = along(at(all - 26), at(all));
    this.put(poly([e.at(0, -13), e.at(e.n + 2), e.at(0, 13), e.at(6)]), colour, 0.6, metal, { t0: t1 });
  }
  /** A thin line from a label to what it names, with a knob at its end. */
  pointer(a: At, b: At, t: number): void {
    const colour = this.black ? "#c79a35" : "#3b2110";
    for (const [c, wide] of [[this.black ? "#0b0808" : "#e9d3a2", 7], [colour, 2.6]] as const) this.put((x) => { x.lineWidth = wide; x.lineCap = "round"; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.beginPath(); x.arc(...b, wide + 2, 0, 7); x.fill(); }, c, 0.3, 0.6, { t0: t, t1: t + 0.2, a, b });
  }
  /** A side's disc broken in two. */
  broken(side: Side, cx: number, cy: number, r: number, t: number): void {
    const { side: dark } = COLOURS[side]!;
    for (const d of [1, -1]) for (const [k, c, h, m] of [[1, "#e3b650", 0.85, 1], [0.84, dark, 0.5, 0.2]] as const) {
      const [x, y] = [cx + 0.24 * d * r, cy + 0.14 * d * r];
      const rim = Array.from({ length: 41 }, (_, i): At => { const q = -Math.PI / 2 + (d * i * Math.PI) / 40; return [x + Math.cos(q) * r * k, y + Math.sin(q) * r * k]; });
      this.put(poly([...rim, ...[0.75, 0.45, 0.2, -0.05, -0.3, -0.55, -0.8].map((v, i): At => [x + (i % 2 ? 0.15 : -0.12) * r, y + v * r * k])]), c, h, m, { t0: t });
    }
  }
  /** A mark on a line of years. */
  knob(x: number, y: number, r: number, t: number, bright: boolean): void {
    this.put((c) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, bright ? "#f6d273" : "#9a7430", 1, 1, { t0: t });
  }
  /** A thin gold line round a box, outside it. */
  line([x, y, w, h]: readonly [number, number, number, number], round: boolean, t: number): void {
    const b = 4;
    this.put((c) => { c.lineWidth = b; c.beginPath(); if (round) c.arc(x + w / 2, y + h / 2, w / 2 + b, 0, 2 * Math.PI); else c.rect(x - b, y - b, w + 2 * b, h + 2 * b); c.stroke(); }, "#e3b650", 0.8, 1, { t0: t });
  }
}
/** The height of a line, in sizes of its letters. */
export const LEAD = 0.96;
/** Cuts in a shield's rim (angle, depth, width) and scars across it (from, to), in its radius. */
const CUTS = [[0.7, 0.13, 0.05], [2.35, 0.09, 0.035], [3.7, 0.16, 0.045], [5.2, 0.07, 0.03]] as const;
const SCARS = [[-0.74, -0.3, -0.42, 0.02], [0.42, -0.62, 0.7, -0.3], [-0.5, 0.5, -0.24, 0.72]] as const;
/** How large each sign's outline is drawn on a shield. */
const SIGN_SIZE = { crescent: 2.1, eagle: 1.1, boar: 0.95 };
