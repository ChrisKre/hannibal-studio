/**
 * Signs that are no plates (#773): words on a parchment ribbon, words alone, or words on the cloth of a side. Each comes
 * out of its speaker, moves in the wind while it stays, and is carried off. `told` of a style in data/block-style.json
 * picks one. Everything follows from the sign, its seconds and its place.
 */
import type { SignKind, SignNow } from "./index.ts";
import { type Box, type Ctx, letters, type Look, type Role } from "./look.ts";
import { grain } from "./sheets.ts";
import { blank, blown, clamp, drape, ease, type Hang, hang, light, once, type Wave } from "./strip.ts";

type Point = [number, number];
type Side = "left" | "right" | "above" | "below";
export interface Tell {
  ctx: Ctx;
  l: Look;
  n: SignNow;
  /** Pixels to a unit. */
  u: number;
  seed: number;
  /** The colour of its side. */
  side?: string;
  /** Finds the box of a size in units (in pixels): beside its place, or on its spot of the picture. */
  put(size: { w: number; h: number }, order: readonly Side[], gap: number, aside: number): Box & { on: Side; tip: Point | null };
}

// ---- Words -----------------------------------------------------------------------------------------------------------

interface Row {
  text: string;
  role: Role;
  size: number;
  /** Seconds after the sign when it comes; else when the one before is out. */
  after?: number;
}
const SMALL = 16;
const WIDE: Partial<Record<SignKind, number>> = { source: 430, question: 900, intro: 560 };
/** The rows of a sign. A long text breaks into rows of about the same length. */
function rowsOf(q: Tell, speak: number): Row[] {
  const x = q.n.sign;
  const out: Row[] = [];
  const say = (role: Role, text: string | undefined, size: number, wide = 400, after?: number) => {
    if (!text) return;
    letters(q.ctx, q.l, role, text, size, q.u);
    const words = text.split(/\s+/);
    const width = (s: string) => q.ctx.measureText(q.l.lettering[role].capitals ? s.toUpperCase() : s).width / q.u;
    const n = Math.ceil(width(text) / wide);
    let line = "";
    let left = n;
    const aim = width(text) / n;
    for (const [i, w] of words.entries()) {
      const next = line ? `${line} ${w}` : w;
      if (line && left > 1 && width(next) - aim > aim - width(line)) out.push({ role, text: line, size, ...(after === undefined ? {} : { after }) }), (line = w), left--;
      else line = next;
      if (i === words.length - 1) out.push({ role, text: line, size, ...(after === undefined ? {} : { after }) });
    }
  };
  const count = x.number?.toLocaleString("de-DE");
  if (x.sign === "speech" || x.sign === "thought") say("text", x.words, speak), say("small", x.source, SMALL);
  else if (x.sign === "source") say("text", x.words, speak - 3, WIDE.source), say("small", x.source, SMALL);
  else if (x.sign === "intro") say("title", x.words, 27, WIDE.intro), x.lines!.forEach((p, i) => say("text", p.words, 20, 400, 0.9 + i * 0.9));
  else if (x.sign === "question") say("title", x.words, 44, WIDE.question);
  else if (x.sign === "number") say("title", x.words, 26, 520);
  else say("title", count === undefined ? x.words : `${count} ${x.words}`, 22), say("text", x.note, 18, 300);
  return out;
}
const lineWidth = (q: Tell, r: Row) => q.ctx.measureText(letters(q.ctx, q.l, r.role, r.text, r.size, q.u)).width / q.u;
const TALK: readonly SignKind[] = ["speech", "thought"];
const SMALL_ONES: readonly SignKind[] = ["word", "letter", "plan", "race"];
const ORDER = (k: SignKind): Side[] => (TALK.includes(k) ? ["right", "left", "above", "below"] : k === "word" || k === "letter" ? ["above", "below", "right", "left"] : ["right", "left", "above", "below"]);
/** Seconds a sign needs to go. */
const GOING = 0.7;
const gone = (n: SignNow) => ease(1 - n.left / GOING);

/** The canvas a sign is put together on, in pixels, and the unit point that lies at its corner. */
function desk(b: Box, u: number, reach: number, also: readonly Point[]): { x: Ctx; left: number; top: number; lay(ctx: Ctx, shadow: readonly [string, number, number, number]): void } {
  const xs = [b.x / u, (b.x + b.w) / u, ...also.map((p) => p[0])];
  const ys = [b.y / u, (b.y + b.h) / u, ...also.map((p) => p[1])];
  const [left, top] = [Math.floor((Math.min(...xs) - reach) * u) / u, Math.floor((Math.min(...ys) - reach) * u) / u];
  const c = blank((Math.max(...xs) + reach - left) * u, (Math.max(...ys) + reach - top) * u);
  const x = c.getContext("2d")!;
  return {
    x, left, top,
    lay(ctx, [colour, blur, dx, dy]) {
      ctx.save();
      ctx.shadowColor = colour;
      ctx.shadowBlur = blur * u;
      ctx.shadowOffsetX = dx * u;
      ctx.shadowOffsetY = dy * u;
      ctx.drawImage(c, Math.round(left * u), Math.round(top * u));
      ctx.restore();
    },
  };
}
/** Words in the colour of their role, in the middle of a flat sheet. */
function ink(q: Tell, r: Row, w: number, h: number, colour: string, bold = 0): HTMLCanvasElement {
  const { u } = q;
  return once(JSON.stringify(["ink", r.text, r.role, r.size, w, h, colour, u, q.l.name, bold]), w * u, h * u, (x) => {
    const text = letters(x, q.l, r.role, r.text, r.size, u);
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    const m = x.measureText("xn");
    x.fillStyle = x.strokeStyle = colour;
    const y = (h * u) / 2 + 0.5 * m.actualBoundingBoxAscent;
    x.fillText(text, (w * u) / 2, y);
    x.lineJoin = "round";
    if (bold) (x.lineWidth = bold * u), x.strokeText(text, (w * u) / 2, y);
  });
}
/** Words as far as they are written: `k` from 0 to 1, with a soft edge. */
function written(sheet: HTMLCanvasElement, k: number): HTMLCanvasElement {
  if (k >= 1) return sheet;
  const c = blank(sheet.width, sheet.height);
  const x = c.getContext("2d")!;
  x.drawImage(sheet, 0, 0);
  const soft = 0.12 * sheet.width + 20;
  const at = -soft + (sheet.width + soft) * k;
  const g = x.createLinearGradient(at, 0, at + soft, 0);
  g.addColorStop(0, "rgba(0, 0, 0, 0)");
  g.addColorStop(1, "rgba(0, 0, 0, 1)");
  x.globalCompositeOperation = "destination-out";
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---- The ribbon ------------------------------------------------------------------------------------------------------

const WAVE: Wave = { held: 1.4, free: 3.6, long: 330, pass: 3.4, bend: 5 };
const LINE = "rgba(74, 44, 18, 0.8)";
const SHADOW = ["rgba(6, 4, 2, 0.6)", 11, 5, 10] as const;
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** The ends of a ribbon that are free. */
type Cut = "left" | "right" | "both" | null;
/** A piece of parchment, `w` by `h`, darker by `back` where it shows its back, its free ends cut like a swallow's tail. */
function parchment(q: Tell, w: number, h: number, back: number, cut: Cut): HTMLCanvasElement {
  const { u } = q;
  const seed = Math.round(w * 7 + h);
  return once(JSON.stringify(["ribbon", w, h, back, cut, u]), w * u, h * u, (x) => {
    x.scale(u, u);
    const e = (i: number) => 0.4 + 0.9 * hash(i + seed);
    const n = Math.ceil(w / 16);
    const d = Math.min(0.42 * h, 16);
    const shape = () => {
      x.beginPath();
      for (let i = 0; i <= n; i++) x.lineTo((w * i) / n, e(i));
      if (cut && cut !== "left") x.lineTo(w - d, h / 2);
      for (let i = n; i >= 0; i--) x.lineTo((w * i) / n, h - e(i + 99));
      if (cut && cut !== "right") x.lineTo(d, h / 2);
      x.closePath();
    };
    shape();
    x.save();
    x.clip();
    const g = grain("skin");
    x.drawImage(g, seed % 300, seed % 200, Math.min(600, w * 1.0), h, 0, 0, w, h);
    x.fillStyle = `rgba(110, 72, 32, ${back})`;
    x.fillRect(0, 0, w, h);
    // Worn along both edges, light where the sun catches the upper one.
    const v = x.createLinearGradient(0, 0, 0, h);
    for (const [k, c] of [[0, "rgba(96, 56, 18, 0.5)"], [0.16, "rgba(96, 56, 18, 0)"], [0.8, "rgba(96, 56, 18, 0)"], [1, "rgba(80, 44, 14, 0.62)"]] as const) v.addColorStop(k, c);
    x.fillStyle = v;
    x.fillRect(0, 0, w, h);
    x.restore();
    x.lineJoin = "round";
    x.lineWidth = 1.5;
    x.strokeStyle = LINE;
    // No line where it runs on into a fold.
    for (const [end, a] of [["left", 0], ["right", w - d - 2]] as const) {
      if (cut !== end && cut !== "both") continue;
      x.save();
      x.beginPath();
      x.rect(a, 0, d + 2, h);
      x.clip();
      shape();
      x.stroke();
      x.restore();
    }
    for (const low of [false, true]) {
      x.beginPath();
      for (let i = 0; i <= n; i++) x.lineTo((w * i) / n, low ? h - e(i + 99) : e(i));
      x.stroke();
    }
  });
}
/** How a ribbon runs from its place to its first row: a thin twist that widens. */
function twist(x: Ctx, tip: Point, joint: Point, h: number, dir: number, on: Side, k: number, left: number, top: number, u: number): void {
  const far = Math.max(24, Math.abs(joint[0] - tip[0]));
  const up = on === "above" ? -1 : on === "below" ? 1 : 0;
  const c1: Point = [joint[0] - dir * 0.62 * far, joint[1]];
  const c2: Point = up ? [tip[0] - dir * 10, tip[1] + up * 0.7 * Math.abs(joint[1] - tip[1])] : [tip[0] + dir * 0.42 * far, tip[1] + 0.34 * h];
  const at = (s: number): Point => {
    const r = 1 - s;
    return [0, 1].map((i) => r ** 3 * joint[i]! + 3 * r * r * s * c1[i]! + 3 * r * s * s * c2[i]! + s ** 3 * tip[i]!) as Point;
  };
  const n = 40;
  const a: Point[] = [];
  const b: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const s = 1 - (1 - i / n) * k;
    const [p, q] = [at(Math.max(0, s - 0.02)), at(Math.min(1, s + 0.02))];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [nx, ny] = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
    const half = 0.5 * h * (0.94 * (1 - s) ** 2.1 + 0.16 * Math.sin(Math.PI * clamp(s * 1.05)) + 0.05 * (1 - s));
    const m = at(s);
    const sq = -Math.sign(ny * dir || 1) * dir;
    a.push([m[0] + nx * half * sq, m[1] + ny * half * sq]);
    b.push([m[0] - nx * half * sq, m[1] - ny * half * sq]);
  }
  x.save();
  x.scale(u, u);
  x.translate(-left, -top);
  x.beginPath();
  for (const p of a) x.lineTo(...p);
  for (const p of b.reverse()) x.lineTo(...p);
  x.closePath();
  const g = x.createLinearGradient(joint[0], joint[1], tip[0], tip[1]);
  for (const [s, c] of [[0, "#dfca9a"], [0.2, "#b79a66"], [0.42, "#94754a"], [0.7, "#cbb282"], [1, "#e6d4a6"]] as const) g.addColorStop(s, c);
  x.fillStyle = g;
  x.fill();
  x.lineJoin = "round";
  x.lineWidth = 1.4;
  x.strokeStyle = LINE;
  x.stroke();
  x.restore();
}
/** Where the ribbon turns round behind itself, from the row at `y0` to the one that ends at `y1`; `s`: 1 at the right end, -1 at the left. */
function turn(x: Ctx, at: number, y0: number, y1: number, s: number, u: number, k: number): void {
  const b = 15 * s * k;
  x.save();
  x.scale(u, u);
  x.beginPath();
  x.moveTo(at - s, y0 + 0.8);
  x.bezierCurveTo(at + b * 1.25, y0 + 2, at + b * 1.25, y1 - 3, at - s, y1 - 0.8);
  x.closePath();
  const g = x.createLinearGradient(at, 0, at + b, 0);
  for (const [v, c] of [[0, "#cdb585"], [0.3, "#e2cfa0"], [0.7, "#a98a58"], [1, "#7a5a34"]] as const) g.addColorStop(v, c);
  x.fillStyle = g;
  x.fill();
  x.lineWidth = 1.4;
  x.strokeStyle = LINE;
  x.stroke();
  x.restore();
}
/** What is still rolled up. */
function roll(x: Ctx, at: number, y: number, h: number, r: number, u: number): void {
  if (r < 0.8) return;
  x.save();
  x.scale(u, u);
  const g = x.createLinearGradient(at - r, 0, at + r, 0);
  for (const [v, c] of [[0, "#7a5a30"], [0.3, "#fbedc6"], [0.6, "#d9c08c"], [1, "#684824"]] as const) g.addColorStop(v, c);
  x.fillStyle = g;
  x.strokeStyle = LINE;
  x.lineWidth = 1.3;
  x.beginPath();
  x.roundRect(at - r, y - 2.5, 2 * r, h + 5, Math.min(r, 4));
  x.fill();
  x.stroke();
  x.restore();
}
/** The room of a row on the ribbon: how high it is, and how much stands free at both ends. */
const tall = (r: Row) => (r.role === "small" ? r.size * 1.62 : r.role === "title" && r.size > 40 ? r.size * 1.75 : r.size * 1.72);
const free = (r: Row) => (r.role === "small" ? 17 : r.size > 40 ? 62 : r.size > 23 ? 30 : 26);

function ribbon(q: Tell): Box {
  const { ctx, l, n, u } = q;
  const kind = n.sign.sign;
  const s = l.surfaces.bubble;
  const rows = rowsOf(q, 27).map((r) => ({ ...r, h: Math.round(tall(r)), w: Math.round(lineWidth(q, r) + 2 * free(r)) }));
  const lap = (i: number) => (i ? 0.13 * Math.min(rows[i - 1]!.h, rows[i]!.h) : 0);
  // A number stands free over its ribbon.
  const big = above(n);
  const head = big ? NUMBER : 0;
  // Row after row, each from the end of the one before: first as if it began on the left.
  const x0: number[] = [0];
  for (let i = 1; i < rows.length; i++) x0.push(i % 2 ? x0[i - 1]! + rows[i - 1]!.w - rows[i]!.w : x0[i - 1]!);
  const west = Math.min(...x0);
  const size = { w: Math.max(...rows.map((r, i) => x0[i]! + r.w)) - west, h: head + rows.reduce((k, r, i) => k + r.h - lap(i), 0) };
  const slim = SMALL_ONES.includes(kind);
  const b = q.put(size, ORDER(kind), slim ? 34 : kind === "intro" ? 30 : 62, 0.42);
  const [bx, by] = [b.x / u, b.y / u];
  const tip: Point | null = b.tip && [b.tip[0] / u, b.tip[1] / u];
  /** 1: held at its left end, by a speaker on its left. */
  const dir = tip && tip[0] > bx + size.w / 2 ? -1 : 1;
  const X = (i: number) => (dir > 0 ? bx + x0[i]! - west : bx + size.w - (x0[i]! - west) - rows[i]!.w);
  const Y = rows.map((_, i) => by + head + rows.slice(0, i + 1).reduce((k, r, j) => k + (j < i ? r.h : 0) - lap(j), 0));
  const e = gone(n);
  const t = n.age;
  const d = desk(b, u, 46, tip ? [tip] : []);
  const [L, T] = [d.left, d.top];
  const more = 11 * Math.exp(-2.6 * t) + 9 * e;
  const wind: Wave = slim ? { ...WAVE, held: 0.8, free: 2, bend: 2 } : kind === "question" ? { ...WAVE, held: 3, free: 4.5, long: 520, bend: 7 } : WAVE;
  const hung = hang(wind, dir > 0 ? bx : bx + size.w, dir > 0 ? bx + size.w : bx, t, q.seed, more);
  const on: Hang = (x) => hung(x + L);
  const start = tip && !slim ? 0.24 : 0.05;
  // When each row runs out, and when it is written.
  const out: number[] = [];
  let then = start;
  for (const r of rows) {
    then = Math.max(then, r.after ?? 0);
    out.push(then);
    then += 0.26 + r.w / 900;
  }
  const share = (i: number) => ease((t - out[i]!) / (0.26 + rows[i]!.w / 900));

  if (big) numeral(q, big, bx + size.w / 2, by + head - 12, t, e);
  if (tip && slim) stem(ctx, tip, [clamp(tip[0], bx + 14, bx + size.w - 14), b.on === "below" ? by + 4 : by + size.h - 4], b, u, l.surfaces.bare.edge.colour, (1 - e) * ease(t / 0.3));
  if (tip && !slim && kind !== "intro") {
    const end = dir > 0 ? X(0) : X(0) + rows[0]!.w;
    const joint: Point = [end + dir * 3, Y[0]! + rows[0]!.h / 2 + hung(end)];
    twist(d.x, tip, joint, rows[0]!.h - 1.5, dir, b.on, ease(t / start), L, T, u);
  }
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i]!;
    const k = share(i);
    if (k <= 0.002) continue;
    const goes = i % 2 ? -dir : dir;
    const [xa, xb] = [X(i) - L, X(i) - L + r.w];
    const [a, z] = goes > 0 ? [xa, xa + r.w * k] : [xb - r.w * k, xb];
    const back = i % 2 === 0 ? 0 : r.role === "small" ? 0.26 : 0.16;
    const last = i === rows.length - 1;
    const layer = blank(d.x.canvas.width, d.x.canvas.height).getContext("2d")!;
    // The fold to the next row lies behind this one.
    if (!last && share(i + 1) > 0.002) {
      const at = goes > 0 ? xb : xa;
      turn(layer, at, Y[i]! - T + on(at), Y[i + 1]! - T + rows[i + 1]!.h + on(at), goes, u, ease(share(i + 1) * 4));
    }
    const y = Y[i]! - T;
    const begins = i === 0 && (!tip || slim || kind === "intro");
    const cut: Cut = last && begins && !slim ? "both" : last ? (goes > 0 ? "right" : "left") : begins ? (goes > 0 ? "left" : "right") : null;
    drape(layer, parchment(q, r.w, r.h, back, cut), xa, y, on, u, a, z);
    // The folds are lit before the words come on them, so that the words stay dark and easy to read.
    light(layer, on, a, z, u, slim ? 1.8 : 3);
    // What lies in front of the next row darkens it.
    if (i > 0) {
      layer.save();
      layer.globalCompositeOperation = "source-atop";
      const g = layer.createLinearGradient(0, (y - 2) * u, 0, (y + 0.34 * r.h) * u);
      g.addColorStop(0, `rgba(40, 20, 6, ${r.role === "small" ? 0.3 : 0.5})`);
      g.addColorStop(1, "rgba(40, 20, 6, 0)");
      layer.fillStyle = g;
      layer.fillRect(0, (y - 6) * u, layer.canvas.width, (0.34 * r.h + 6) * u);
      layer.restore();
    }
    // Written behind the roll where it runs with the words, else once it is out.
    const w = goes > 0 ? k * 1.35 - 0.35 * (1 - k) : (t - out[i]! - 0.18) / (0.3 + r.w / 700);
    if (w > 0) drape(layer, written(ink(q, r, r.w, r.h, s[r.role], r.role === "small" ? 0.22 : 0.35), clamp(w)), xa, y + lap(i) * 0.45, on, u, a, z);
    d.x.drawImage(layer.canvas, 0, 0);
    if (k < 0.995) roll(d.x, goes > 0 ? z : a, y + on(goes > 0 ? z : a), r.h, (3 + 8 * (1 - k)) * Math.min(1, (1 - k) * 8), u);
  }
  blown(d.x, bx - L - (tip ? 40 : 0), bx - L + size.w, u, e);
  ctx.save();
  ctx.translate(46 * e * e * u, -8 * e * e * u);
  d.lay(ctx, SHADOW);
  ctx.restore();
  return b;
}
/** The room a large number needs over its words, and the number. */
const NUMBER = 104;
const above = (n: SignNow) => (n.sign.sign === "number" ? { text: n.sign.number!.toLocaleString("de-DE"), size: 128 } : null);
/** A thin line from a small ribbon to its place. */
function stem(ctx: Ctx, tip: Point, foot: Point, b: Box & { on: Side }, u: number, colour: string, k: number): void {
  const from: Point = b.on === "left" ? [(b.x + b.w) / u - 4, clamp(tip[1], b.y / u + 8, (b.y + b.h) / u - 8)] : b.on === "right" ? [b.x / u + 4, clamp(tip[1], b.y / u + 8, (b.y + b.h) / u - 8)] : foot;
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.lineCap = "round";
  for (const [c, w] of [["rgba(8, 8, 13, 0.6)", 4.5], [colour, 1.8]] as const) {
    ctx.strokeStyle = ctx.fillStyle = c;
    ctx.lineWidth = w * u;
    ctx.beginPath();
    ctx.moveTo(tip[0] * u, tip[1] * u);
    ctx.lineTo(from[0] * u, from[1] * u);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tip[0] * u, tip[1] * u, (w / 2 + 2.6) * u, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
/** A large number in old gold over the map. */
function numeral(q: Tell, big: { text: string; size: number }, x: number, y: number, t: number, e: number): void {
  const { ctx, l, u } = q;
  const k = ease(t / 0.5);
  ctx.save();
  ctx.globalAlpha *= k * (1 - e);
  const text = letters(ctx, l, "title", big.text, big.size, u);
  ctx.textAlign = "center";
  ctx.translate(x * u, y * u);
  ctx.scale(1.08 - 0.08 * k, 1.08 - 0.08 * k);
  const g = ctx.createLinearGradient(0, -0.75 * big.size * u, 0, 0);
  for (const [v, c] of [[0, "#f9e6a6"], [0.45, "#dcae48"], [0.56, "#b07f26"], [1, "#ecc862"]] as const) g.addColorStop(v, c);
  ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ctx.shadowBlur = 20 * u;
  ctx.shadowOffsetY = 5 * u;
  ctx.lineJoin = "round";
  ctx.lineWidth = 5 * u;
  ctx.strokeStyle = "rgba(34, 18, 6, 0.92)";
  ctx.strokeText(text, 0, 0);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = g;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// ---- What is only thought: a veil of night -----------------------------------------------------------------------------

function veil(q: Tell): Box {
  const { ctx, n, u } = q;
  const rows = rowsOf(q, 27).map((r) => ({ ...r, h: Math.round(tall(r)), w: Math.round(lineWidth(q, r) + 2 * (r.role === "small" ? 30 : 62)) }));
  const size = { w: Math.max(...rows.map((r) => r.w)), h: rows.reduce((k, r) => k + r.h - 4, 12) };
  const b = q.put(size, ORDER(n.sign.sign), 54, 0.4);
  const [bx, by] = [b.x / u, b.y / u];
  const tip: Point | null = b.tip && [b.tip[0] / u, b.tip[1] / u];
  const e = gone(n);
  const t = n.age;
  const d = desk(b, u, 40, tip ? [tip] : []);
  const [L, T] = [d.left, d.top];
  const hung = hang({ held: 2.6, free: 4.2, long: 420, pass: 5.2, bend: 4 }, bx, bx + size.w, t, q.seed, 8 * Math.exp(-2 * t));
  const on: Hang = (x) => hung(x + L);
  const cloth = once(JSON.stringify(["veil", size.w, size.h, u]), size.w * u, size.h * u, (x) => {
    x.scale(u, u);
    // Night that thins out at its ends like smoke: some soft clouds over one another.
    x.filter = `blur(${8 * u}px)`;
    x.fillStyle = "rgba(15, 18, 36, 0.92)";
    x.beginPath();
    x.roundRect(30, 11, size.w - 60, size.h - 22, 0.45 * size.h);
    x.fill();
    x.fillStyle = "rgba(24, 28, 52, 0.6)";
    for (let i = 0; i < 9; i++) {
      const s = i / 8;
      x.beginPath();
      x.ellipse(24 + s * (size.w - 48), size.h * (0.5 + 0.2 * Math.sin(i * 2.4)), 24, size.h * (0.2 + 0.1 * Math.sin(Math.PI * s)), 0, 0, 7);
      x.fill();
    }
    x.filter = "none";
  });
  const k = ease(t / 0.9);
  d.x.globalAlpha = k;
  drape(d.x, cloth, bx - L, by - T, on, u);
  d.x.globalAlpha = 1;
  let y = by - T + 6;
  for (const [i, r] of rows.entries()) {
    const w = clamp((t - 0.45 - i * 0.55) / (0.5 + r.w / 700));
    if (w > 0) drape(d.x, written(ink(q, r, r.w, r.h, r.role === "small" ? "#a9b4d6" : "#e8ebfa", 0.2), w), bx - L + (size.w - r.w) / 2, y, on, u);
    y += r.h - 4;
  }
  // What rises from the head: three breaths of the same night.
  if (tip) {
    const near: Point = [clamp(tip[0], bx + 0.12 * size.w, bx + 0.88 * size.w), clamp(tip[1], by + 0.3 * size.h, by + 0.7 * size.h)];
    for (const [i, s] of [0.2, 0.48, 0.78].entries()) {
      const a = ease((t - 0.13 * i) / 0.35);
      const r = (3.4 + 2.6 * i) * a;
      const [x, z] = [tip[0] + (near[0] - tip[0]) * s - L, tip[1] + (near[1] - tip[1]) * s - T - 9 * Math.sin(Math.PI * s) + 1.6 * Math.sin(t * 1.5 + i)];
      const g = d.x.createRadialGradient(x * u, z * u, 0, x * u, z * u, Math.max(0.1, 1.5 * r * u));
      for (const [v, c] of [[0, "rgba(168, 180, 224, 0.95)"], [0.5, "rgba(60, 68, 108, 0.95)"], [1, "rgba(17, 20, 38, 0)"]] as const) g.addColorStop(v, c);
      d.x.fillStyle = g;
      d.x.beginPath();
      d.x.arc(x * u, z * u, 1.5 * r * u, 0, 7);
      d.x.fill();
    }
  }
  blown(d.x, bx - L - 30, bx - L + size.w, u, e);
  ctx.save();
  ctx.translate(30 * e * e * u, -10 * e * e * u);
  d.lay(ctx, ["rgba(0, 0, 0, 0.35)", 10, 2, 5]);
  ctx.restore();
  return b;
}

// ---- Words alone -----------------------------------------------------------------------------------------------------

function voice(q: Tell): Box {
  const { ctx, l, n, u } = q;
  const s = l.surfaces.bare;
  const rows = rowsOf(q, 34).map((r) => ({ ...r, h: Math.round(r.size * (r.role === "small" ? 1.5 : 1.28)), w: Math.round(lineWidth(q, r) + 16) }));
  const big = above(n);
  const head = big ? NUMBER : 0;
  const size = { w: Math.max(...rows.map((r) => r.w)), h: head + rows.reduce((k, r) => k + r.h, 0) + 8 };
  const b = q.put(size, ORDER(n.sign.sign), 44, 0.45);
  const [bx, by] = [b.x / u, b.y / u];
  const tip: Point | null = b.tip && [b.tip[0] / u, b.tip[1] / u];
  const [e, t] = [gone(n), n.age];
  const d = desk(b, u, 60, tip ? [tip] : []);
  const [L, T] = [d.left, d.top];
  // The map goes quiet under the words.
  const k = ease(t / 0.5) * (1 - e);
  ctx.save();
  ctx.globalAlpha *= 0.72 * k;
  ctx.filter = `blur(${22 * u}px)`;
  ctx.fillStyle = "#07080d";
  ctx.beginPath();
  ctx.roundRect(b.x - 8 * u, b.y - 2 * u, b.w + 16 * u, b.h + 4 * u, 0.5 * b.h);
  ctx.fill();
  ctx.restore();
  if (big) numeral(q, big, bx + size.w / 2, by + head - 12, t, e);
  let y = by - T + head;
  let start = 0.25;
  const west = !tip || tip[0] <= bx + size.w / 2;
  for (const r of rows) {
    const long = r.role === "small" ? 0.5 : 0.3 + r.text.length * 0.035;
    const w = clamp((t - start) / long);
    start += long * 0.9;
    const x = bx - L + (west ? 0 : size.w - r.w);
    if (w > 0) d.x.drawImage(written(ink(q, r, r.w, r.h, r.role === "small" ? "#d9c08a" : "#fff4d8", 0.3), w), x * u, (y + (1 - ease(w)) * 3) * u);
    y += r.h;
    // A stroke of the pen under what is said, from the speaker on.
    if (tip && r === rows.findLast((p) => p.role !== "small")) {
      const p = new Path2D();
      const [ax, ay] = [tip[0] - L, tip[1] - T];
      const [cx, cy] = [west ? bx - L : bx - L + size.w, y + 1];
      const far = west ? cx + r.w * 0.9 : cx - r.w * 0.9;
      p.moveTo(ax * u, ay * u);
      p.bezierCurveTo((ax + (cx - ax) * 0.5) * u, (ay + 14) * u, (ax + (cx - ax) * 0.4) * u, (cy + 6) * u, cx * u, cy * u);
      p.bezierCurveTo((cx + (far - cx) * 0.3) * u, (cy - 5) * u, (cx + (far - cx) * 0.7) * u, (cy + 4) * u, far * u, (cy - 1) * u);
      const all = (Math.hypot(cx - ax, cy - ay) * 1.15 + Math.abs(far - cx)) * u;
      d.x.save();
      d.x.lineCap = "round";
      d.x.setLineDash([all * ease(t / 1.3), 9 * all]);
      d.x.lineWidth = 2.2 * u;
      d.x.strokeStyle = n.sign.sign === "thought" ? "#9fb0dc" : s.edge.colour;
      d.x.stroke(p);
      d.x.restore();
      y += 7;
    }
  }
  blown(d.x, bx - L - 40, bx - L + size.w, u, e);
  d.lay(ctx, ["rgba(0, 0, 0, 0.95)", 9, 0, 2]);
  return b;
}

// ---- Words on the cloth of a side --------------------------------------------------------------------------------------

function cloth(q: Tell): Box {
  const { ctx, n, u } = q;
  const rows = rowsOf(q, 25).map((r) => ({ ...r, h: Math.round(r.size * 1.4), w: Math.round(lineWidth(q, r)) }));
  const big = above(n);
  const head = big ? NUMBER : 0;
  const size = { w: Math.max(...rows.map((r) => r.w)) + 74, h: rows.reduce((k, r) => k + r.h, 0) + 26 };
  const b = q.put({ w: size.w, h: head + size.h }, ORDER(n.sign.sign), 16, 0.45);
  const [bx, by] = [b.x / u, b.y / u + head];
  if (big) numeral(q, big, bx + size.w / 2, by - 14, n.age, gone(n));
  const tip = b.tip;
  const dir = tip && tip[0] > b.x + b.w / 2 ? -1 : 1;
  const [e, t] = [gone(n), n.age];
  const d = desk(b, u, 40, []);
  const [L, T] = [d.left, d.top];
  const hung = hang({ held: 0.6, free: 7.5, long: 250, pass: 2.6, bend: 0 }, dir > 0 ? bx : bx + size.w, dir > 0 ? bx + size.w : bx, t, q.seed, 16 * Math.exp(-2.4 * t) + 10 * e);
  const on: Hang = (x) => hung(x + L);
  const colour = n.sign.sign === "thought" ? "#232a44" : (q.side ?? "#4a3a28");
  const w = size.w;
  const h = size.h;
  const sheet = once(JSON.stringify(["cloth", w, h, colour, dir, u, rows.map((r) => r.text)]), w * u, h * u, (x) => {
    x.scale(u, u);
    const f = (v: number) => (dir > 0 ? v : w - v);
    x.beginPath();
    for (const [a, c] of [[0, 0], [w, 0], [w - 24, h / 2], [w, h], [0, h]] as const) x.lineTo(f(a), c);
    x.closePath();
    x.save();
    x.clip();
    x.fillStyle = colour;
    x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(10, 8, 6, 0.36)";
    x.fillRect(0, 0, w, h);
    // The weave.
    x.fillStyle = "rgba(255, 240, 210, 0.05)";
    for (let i = 0; i < w; i += 2.4) x.fillRect(i, 0, 1, h);
    x.fillStyle = "rgba(0, 0, 0, 0.09)";
    for (let i = 0; i < h; i += 2.4) x.fillRect(0, i, w, 1);
    x.lineWidth = 10;
    x.strokeStyle = "#c79a35";
    x.stroke();
    x.lineWidth = 6;
    x.strokeStyle = "rgba(20, 14, 8, 0.75)";
    x.stroke();
    x.restore();
  });
  const k = ease((t - 0.05) / 0.65);
  const [xa, xb] = [bx - L, bx - L + w];
  const [a, z] = dir > 0 ? [xa, xa + w * k] : [xb - w * k, xb];
  drape(d.x, sheet, xa, by - T, on, u, a, z);
  light(d.x, on, a, z, u, 2.6);
  let y = by - T + 13;
  for (const [i, r] of rows.entries()) {
    const v = clamp((t - 0.4 - 0.3 * i) / (0.4 + r.w / 800));
    if (v > 0) drape(d.x, written(ink(q, r, r.w + 20, r.h, r.role === "small" ? "#dcc48c" : "#fbf0d2", 0.3), v), xa + (dir > 0 ? 20 : 34), y, on, u, a, z);
    y += r.h;
  }
  // The rod it hangs on.
  const rod = dir > 0 ? xa : xb;
  const g = d.x.createLinearGradient((rod - 3.5) * u, 0, (rod + 3.5) * u, 0);
  for (const [v, c] of [[0, "#2a170b"], [0.4, "#8a5c30"], [1, "#24130a"]] as const) g.addColorStop(v, c);
  d.x.fillStyle = g;
  const up = ease(t / 0.25);
  d.x.beginPath();
  d.x.roundRect((rod - 3.2) * u, (by - T + h / 2 - (h / 2 + 7) * up) * u, 6.4 * u, (h + 14) * up * u, 3 * u);
  d.x.fill();
  blown(d.x, xa, xb, u, e);
  ctx.save();
  ctx.translate(36 * e * e * u, 0);
  d.lay(ctx, SHADOW);
  ctx.restore();
  return b;
}

// ---- Which draws what ------------------------------------------------------------------------------------------------

/** How each direction draws a kind of sign. A region stays free on the land, the small map keeps its page. */
export const TOLD: Record<string, (q: Tell) => Box> = {
  ribbon: (q) => (q.n.sign.sign === "thought" ? veil(q) : ribbon(q)),
  voice,
  cloth,
};
export const tells = (l: Look, kind: SignKind) => (l.told && kind !== "region" && kind !== "inset" ? TOLD[l.told] : undefined);
