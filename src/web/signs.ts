/**
 * Draws the signs of the campaign map (#616): what each kind is made of and where it stands. Colours, letters, edges
 * and pointers come from the style (sign-look.ts). Lengths are layout units, 720 on the picture's short side. A sign
 * keeps the side of its place it came on, so nothing jumps while its army walks.
 */
import type { SignKind, SignNow } from "../scene/signs.ts";
import { type Box, type Ctx, letters, look, type Look, type Role, type Surface, surface } from "./sign-look.ts";

type Side = "left" | "right" | "above" | "below";
type Point = [number, number];
/** A sign in the picture, for a click: its box, and the point it hangs on. */
export interface SignShown {
  id: string;
  box: Box;
  at?: Point;
}
/** What stands at a sign's place: the box to keep clear of, such as a commander's banner. */
export type Stands = (sign: SignNow) => Box | null;

const LEAVE = 0.35;
/** Sizes of the letters, and how wide a line may run. */
const SIZE = { region: 44, word: 21, note: 18, name: 21, line: 20, number: 150, counts: 32, says: 22, small: 17, bubble: 21, question: 46 };
const WIDE: Partial<Record<SignKind, number>> = { word: 300, intro: 380, source: 376, speech: 290, thought: 290, question: 1000 };
/** Seconds between the lines of a card. */
const STEP = 0.8;
const MARGIN = 18;
const ease = (v: number) => ((v = Math.min(1, Math.max(0, v))), v * v * (3 - 2 * v));
const seed = (id: string) => [...id].reduce((k, c) => (k * 31 + c.charCodeAt(0)) >>> 0, 7);

interface Line {
  role: Role;
  text: string;
  size: number;
  /** Room above it. */
  gap: number;
  /** Seconds after the sign when it comes. */
  after?: number;
}
const LEAD = 1.28;

/** The words of a text in lines no wider than `wide` units. */
function wrap(ctx: Ctx, l: Look, role: Role, text: string, size: number, wide: number, u: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of letters(ctx, l, role, text, size, u).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > wide * u) out.push(line), (line = word);
    else line = next;
  }
  return line ? [...out, line] : out;
}

function linesOf(ctx: Ctx, l: Look, n: SignNow, u: number): Line[] {
  const x = n.sign;
  const wide = WIDE[x.sign] ?? 400;
  const say = (role: Role, text: string | undefined, size: number, gap: number, after?: number): Line[] =>
    text ? wrap(ctx, l, role, text, size, wide, u).map((t, i) => ({ role, text: t, size, gap: i ? 0 : gap, ...(after === undefined ? {} : { after }) })) : [];
  if (x.sign === "word") return [...say("title", x.words, SIZE.word, 0), ...say("text", x.note, SIZE.note, 2)];
  if (x.sign === "intro") return [...say("title", x.words, SIZE.name, 0), ...x.lines!.flatMap((q, i) => say("text", q.words, SIZE.line, i ? 4 : 10, 0.5 + i * STEP))];
  if (x.sign === "source") return [...say("text", x.words, SIZE.says, 0), ...say("small", x.source, SIZE.small, 12)];
  return [...say("text", x.words, SIZE.bubble, 0), ...say("small", x.source, SIZE.small, 6)];
}

/** Where a box stands beside its place: the wanted side, else the first with room, and always inside the picture. */
export function boxBeside(size: { w: number; h: number }, stand: Box, order: readonly Side[], gap: number, W: number, H: number, margin: number): Box & { side: Side } {
  const at = (side: Side): Box => {
    const [mx, my] = [stand.x + stand.w / 2, stand.y + stand.h / 2];
    if (side === "left") return { ...size, x: stand.x - gap - size.w, y: my - size.h / 2 };
    if (side === "right") return { ...size, x: stand.x + stand.w + gap, y: my - size.h / 2 };
    if (side === "above") return { ...size, x: mx - size.w / 2, y: stand.y - gap - size.h };
    return { ...size, x: mx - size.w / 2, y: stand.y + stand.h + gap };
  };
  /** Across the way it stands off it may slide, so only the other way needs room. */
  const room = (side: Side, b: Box) => (side === "left" ? b.x >= margin : side === "right" ? b.x + b.w <= W - margin : side === "above" ? b.y >= margin : b.y + b.h <= H - margin);
  const side = order.find((q) => room(q, at(q))) ?? order[0]!;
  const b = at(side);
  return { ...b, side, x: Math.max(margin, Math.min(W - margin - b.w, b.x)), y: Math.max(margin, Math.min(H - margin - b.h, b.y)) };
}

const ORDER: Partial<Record<SignKind, Side[]>> = { word: ["above", "below", "right", "left"], speech: ["above", "right", "left", "below"], thought: ["above", "right", "left", "below"] };
const BESIDE: Side[] = ["right", "left", "below", "above"];

/** Draws the signs of a moment; `px` puts a place of the ground into the picture; `dark`: how far a
 * spotlight darkens the map already, 0 to 1. Returns where they stand. */
export function drawSigns(ctx: Ctx, signs: readonly SignNow[], u: number, px: (p: readonly [number, number]) => Point, stands: Stands = () => null, dark = 0, lookOf: (of?: string) => Look = look): SignShown[] {
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const out: SignShown[] = [];
  const there = (n: SignNow) => Math.min(ease(n.age / LEAVE), ease(n.left / LEAVE));
  // One shade under all of them: two signs do not make the map twice as dark.
  const shades = signs.map((n) => (1 - dark) * there(n) * (lookOf(n.of).shade[n.sign.sign as "intro"] ?? 0));
  const shade = Math.max(0, ...shades);
  if (shade > 0.003) {
    ctx.save();
    ctx.globalAlpha *= shade;
    ctx.fillStyle = `rgb(${lookOf(signs[shades.indexOf(shade)]!.of).shade.colour})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  for (const n of signs) {
    const alpha = there(n);
    if (alpha < 0.004) continue;
    const l = lookOf(n.of);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.textBaseline = "alphabetic";
    const at = n.at ? px(n.at) : undefined;
    const spot: Point | undefined = n.sign.screen ? [n.sign.screen[0] * W, n.sign.screen[1] * H] : undefined;
    const bare = ["region", "number", "question"].includes(n.sign.sign);
    const box = bare ? free(ctx, l, n, u, at ?? spot ?? [W / 2, 0.47 * H], W) : card(ctx, l, n, u, at, spot, stands(n), px, W, H);
    ctx.restore();
    out.push({ id: n.sign.id, box, ...(at ? { at } : {}) });
  }
  return out;
}

/** Words that stand on the map without a plate: a land's name, a large number, the question. */
function free(ctx: Ctx, l: Look, n: SignNow, u: number, [x, y]: Point, W: number): Box {
  const s = l.surfaces.bare;
  const kind = n.sign.sign;
  const rows: { role: Role; text: string; size: number; more: number; colour: string }[] = [];
  if (kind === "region") rows.push({ role: "title", text: n.sign.words, size: SIZE.region, more: 0.38, colour: s.text });
  else if (kind === "number") rows.push({ role: "title", text: n.sign.number!.toLocaleString("de-DE"), size: SIZE.number, more: 0, colour: s.title }, { role: "title", text: n.sign.words, size: SIZE.counts, more: 0.04, colour: s.text });
  else for (const text of wrap(ctx, l, "title", n.sign.words, SIZE.question, Math.min(WIDE.question!, W / u - 120), u)) rows.push({ role: "title", text, size: SIZE.question, more: 0, colour: s.text });
  const tall = (r: (typeof rows)[number]) => r.size * (kind === "number" ? 1.05 : LEAD) * l.lettering[r.role].size * u;
  const h = rows.reduce((k, r) => k + tall(r), 0);
  ctx.textAlign = "center";
  if (kind === "region") ctx.globalAlpha *= 0.85;
  const grow = kind === "number" ? come(l, n) : 1;
  ctx.translate(x, y);
  ctx.scale(grow, grow);
  let w = 0;
  let down = -h / 2;
  if (kind === "question") {
    ctx.fillStyle = s.edge.colour;
    ctx.fillRect(-45 * u, down - 26 * u, 90 * u, s.edge.width * u);
  }
  for (const r of rows) {
    const text = letters(ctx, l, r.role, r.text, r.size, u, r.more);
    w = Math.max(w, ctx.measureText(text).width);
    down += tall(r);
    ctx.fillStyle = r.colour;
    ctx.shadowColor = s.shadow.colour;
    ctx.shadowBlur = s.shadow.blur * u * (r.size / 44) ** 0.5;
    // Twice, so the shadow carries the letters over bright snow.
    for (let i = 0; i < 2; i++) ctx.fillText(text, 0, down - 0.3 * tall(r));
  }
  return { x: x - w / 2, y: y - h / 2, w, h };
}

/** How large a sign is while it comes in. */
function come(l: Look, n: SignNow): number {
  if (l.enter.how !== "pop") return 1;
  const v = Math.min(1, n.age / l.enter.seconds) - 1;
  return 1 + 2.2 * v ** 3 + 1.2 * v ** 2;
}

/** Words on a surface with a pointer to their place: labels, cards, bubbles. */
function card(ctx: Ctx, l: Look, n: SignNow, u: number, at: Point | undefined, spot: Point | undefined, stand: Box | null, px: (p: readonly [number, number]) => Point, W: number, H: number): Box {
  const kind = n.sign.sign;
  const bubble = kind === "speech" || kind === "thought";
  const s: Surface = l.surfaces[bubble ? "bubble" : kind === "source" ? "paper" : "panel"];
  const rows = linesOf(ctx, l, n, u);
  const tall = (r: Line) => r.size * LEAD * l.lettering[r.role].size * u;
  const wide = Math.max(...rows.map((r) => ctx.measureText(letters(ctx, l, r.role, r.text, r.size, u)).width));
  const [px0, py0] = [s.pad[0]! * u * (kind === "thought" ? 1.35 : 1), s.pad[1]! * u];
  const size = { w: wide + 2 * px0, h: rows.reduce((k, r) => k + tall(r) + r.gap * u, 0) + 2 * py0 };
  const gap = (bubble ? 30 : kind === "word" ? 44 : 26) * u;
  let b: Box;
  let side: Side = "above";
  if (at) {
    // Its side and place follow from where it came; from then on it goes with its army.
    const first = px(n.first ?? n.at!);
    const by = stand ?? { x: at[0], y: at[1], w: 0, h: 0 };
    const start = { ...by, x: by.x + first[0] - at[0], y: by.y + first[1] - at[1] };
    const order = ORDER[kind] ?? BESIDE;
    const q = boxBeside(size, start, n.sign.beside ? [n.sign.beside] : order, gap, W, H, MARGIN * u);
    side = q.side;
    b = { ...size, x: q.x + at[0] - first[0], y: q.y + at[1] - first[1] };
  } else b = { ...size, x: Math.max(MARGIN * u, Math.min(W - MARGIN * u - size.w, spot![0] - size.w / 2)), y: Math.max(MARGIN * u, Math.min(H - MARGIN * u - size.h, spot![1] - size.h / 2)) };

  // Where the pointer ends: at the banner's edge, or on the place itself.
  const tip: Point | null = at ? (stand ? edge(stand, b, side) : at) : null;
  const grow = come(l, n);
  if (tip) {
    ctx.translate(...tip);
    ctx.scale(grow, grow);
    ctx.translate(-tip[0], -tip[1]);
  }
  let tail: ((c: Ctx) => void) | undefined;
  const how = bubble ? l.pointer[kind as "speech" | "thought"] : l.pointer.label;
  if (tip && (kind !== "intro" || !stand)) {
    const root = foot(b, tip, side);
    if (how === "line") lead(ctx, s, root, tip, u);
    else if (how === "tail") tail = (c) => {
      const [dx, dy] = side === "left" || side === "right" ? [0, 13 * u] : [13 * u, 0];
      c.moveTo(root[0] - dx, root[1] - dy);
      c.lineTo(...tip);
      c.lineTo(root[0] + dx, root[1] + dy);
    };
    else if (how === "dots") dots(ctx, s, root, tip, u);
    else throw new Error(`signs: no pointer "${how}" (line, tail, dots)`);
  }
  surface(ctx, s, b, u, seed(n.sign.id), tail, kind === "thought" ? b.h / u / 2.2 : s.edge.radius);
  const middle = bubble || kind === "word";
  ctx.textAlign = middle ? "center" : "left";
  let y = b.y + py0;
  const alpha = ctx.globalAlpha;
  for (const r of rows) {
    y += r.gap * u + tall(r);
    ctx.globalAlpha = alpha * (r.after === undefined ? 1 : ease((n.age - r.after) / 0.4));
    ctx.fillStyle = s[r.role];
    ctx.fillText(letters(ctx, l, r.role, r.text, r.size, u), middle ? b.x + b.w / 2 : b.x + px0, y - 0.3 * tall(r));
  }
  return b;
}

/** The point of a stand's edge that faces the box. */
function edge(stand: Box, b: Box, side: Side): Point {
  const x = Math.max(stand.x + 0.2 * stand.w, Math.min(stand.x + 0.8 * stand.w, b.x + b.w / 2));
  const y = Math.max(stand.y + 0.1 * stand.h, Math.min(stand.y + 0.6 * stand.h, b.y + b.h / 2));
  return side === "left" ? [stand.x, y] : side === "right" ? [stand.x + stand.w, y] : side === "above" ? [x, stand.y] : [x, stand.y + stand.h];
}
/** Where a pointer leaves the box: on the edge towards its place, away from the corners. */
function foot(b: Box, tip: Point, side: Side): Point {
  const x = Math.max(b.x + 0.18 * b.w, Math.min(b.x + 0.82 * b.w, tip[0]));
  const y = Math.max(b.y + 0.25 * b.h, Math.min(b.y + 0.75 * b.h, tip[1]));
  return side === "left" ? [b.x + b.w - 1, y] : side === "right" ? [b.x + 1, y] : side === "above" ? [x, b.y + b.h - 1] : [x, b.y + 1];
}
/** A thin line to a dot on the place. */
function lead(ctx: Ctx, s: Surface, from: Point, to: Point, u: number): void {
  for (const [colour, w] of [["rgba(8, 8, 13, 0.6)", 5], [s.edge.colour, 2]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w * u;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(...to, (w / 2 + 3) * u, 0, 7);
    ctx.fill();
  }
}
/** The small clouds between a head and what it thinks. */
function dots(ctx: Ctx, s: Surface, from: Point, to: Point, u: number): void {
  for (const [k, r] of [[0.82, 4], [0.42, 7.5]] as const) {
    ctx.fillStyle = s.fill;
    ctx.strokeStyle = s.edge.colour;
    ctx.lineWidth = s.edge.width * u;
    ctx.beginPath();
    ctx.arc(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, r * u, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
}
