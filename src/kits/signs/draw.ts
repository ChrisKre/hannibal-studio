/**
 * Draws the signs of the campaign map (#616): what each kind is made of and where it stands. Colours, letters, edges
 * and pointers come from the style (look.ts). Lengths are layout units, 720 on the picture's short side. A sign
 * keeps the side of its place it came on, so nothing jumps while its army walks.
 */
import style from "../../../data/block-style.json" with { type: "json" };
import { COLOURS } from "../../scene/settings.ts";
import { partOf, type SignKind, type SignNow } from "./index.ts";
import { type Box, type Ctx, letters, look, type Look, painterOf, type Role, type Surface, surface } from "./look.ts";
import { tells } from "./told.ts";
import { dust, mosaic, patches, sheet, type Sheet } from "./sheets.ts";

type Side = "left" | "right" | "above" | "below";
type Point = [number, number];
/** A sign in the picture, for a click: its box, and the point it hangs on. */
export interface SignShown {
  id: string;
  box: Box;
  at?: Point;
}
/** A commander's banner in the picture, and whose it is: "group/…". */
export type Banner = Box & { of: string; top?: Point };
/** The whole map for a small one: how much ink lies where (alpha), and the corners of what the picture shows, in shares of it. */
export interface Chart {
  ink: CanvasImageSource & { width: number; height: number };
  shows: readonly Point[];
}
/** What stands at a sign's place: the box to keep clear of, such as a commander's banner. */
export type Stands = (sign: SignNow) => Box | null;

const LEAVE = 0.35;
/** Sizes of the letters, and how wide a line may run. */
const SIZE = { region: 44, word: 21, note: 18, name: 21, line: 20, number: 150, counts: 32, says: 22, small: 17, bubble: 21, question: 46 };
const WIDE: Partial<Record<SignKind, number>> = { word: 300, letter: 300, plan: 300, race: 300, intro: 380, source: 376, speech: 290, thought: 290, question: 1000, inset: 200 };
/** Seconds between the lines of a card. */
const STEP = 0.8;
const MARGIN = 18;
const ease = (v: number) => ((v = Math.min(1, Math.max(0, v))), v * v * (3 - 2 * v));
const seed = (id: string) => [...id].reduce((k, c) => (k * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Signs whose words are a small label. */
const LABEL: readonly SignKind[] = ["word", "letter", "plan", "race"];
const SCRIBED = style.signs.ways;

interface Line {
  role: Role;
  text: string;
  size: number;
  /** Room above it. */
  gap: number;
  /** Room before it, for the large first letter. */
  left: number;
  /** Seconds after the sign when it comes. */
  after?: number;
}
const LEAD = 1.28;

/** The words of a text in lines no wider than `wide` units and of about the same length, so that no word stands alone. */
function wrap(ctx: Ctx, l: Look, role: Role, text: string, size: number, wide: number, u: number): string[] {
  const words = letters(ctx, l, role, text, size, u).split(/\s+/);
  const fill = (w: number) => {
    const out: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > w * u) out.push(line), (line = word);
      else line = next;
    }
    return line ? [...out, line] : out;
  };
  let out = fill(wide);
  const n = out.length;
  for (let w = wide - 6; n > 1 && w > wide * 0.5; w -= 6) {
    const next = fill(w);
    if (next.length > n) break;
    out = next;
  }
  return out;
}

const LARGE: readonly SignKind[] = ["intro", "question"];
/** The words of a sign on a card, and the width of its large first letter (0 without one). */
function linesOf(ctx: Ctx, l: Look, n: SignNow, u: number): { rows: Line[]; first: number } {
  const x = n.sign;
  const wide = x.sign === "question" ? 600 : (WIDE[x.sign] ?? 400);
  const first = l.initial && LARGE.includes(x.sign) ? 2.5 * (x.sign === "question" ? SIZE.question * 0.8 : SIZE.name + 4) : 0;
  const rows: Line[] = [];
  let down = 0;
  const say = (role: Role, given: string | undefined, size: number, gap: number, after?: number) => {
    if (!given) return;
    let text = given;
    if (l.points && role === "title" && !/\d/.test(text) && text.split(/\s+/).length < 4) text = text.split(/\s+/).join(" · ");
    const start = !rows.length && first > 0;
    if (start) text = text.slice(1).trimStart();
    const left = down < first ? first + 12 : 0;
    for (const [i, t] of wrap(ctx, l, role, text, size, wide - left, u).entries()) {
      const q: Line = { role, text: t, size, gap: i ? 0 : gap, left: down < first ? first + 12 : 0, ...(after === undefined ? {} : { after }) };
      down += q.gap + size * LEAD * l.lettering[role].size;
      rows.push(q);
    }
  };
  if (LABEL.includes(x.sign)) say("title", x.number === undefined ? x.words : `${x.number.toLocaleString("de-DE")} ${x.words}`, SIZE.word, 0), say("text", x.note, SIZE.note, 2);
  else if (x.sign === "intro") say("title", x.words, SIZE.name, 0), x.lines!.forEach((q, i) => say("text", q.words, SIZE.line, i ? 4 : 10, 0.5 + i * STEP));
  else if (x.sign === "source") say("text", x.words, SIZE.says, 0), say("small", x.source, SIZE.small, 12);
  else if (x.sign === "number") say("title", x.number!.toLocaleString("de-DE"), SIZE.number * (l.number ?? 1), 0), say("title", x.words, SIZE.counts, l.plates?.includes("number") ? -14 : 4);
  else if (x.sign === "inset") say("text", x.words, SIZE.note, 0);
  else if (x.sign === "question") say("title", x.words, SIZE.question * 0.8, 0);
  else say("text", x.words, SIZE.bubble, 0), say("small", x.source, SIZE.small, 6);
  return { rows, first };
}
type Lay = { ctx: Ctx; text: string; x: number; y: number; size: number; role: Role; colour: string; u: number };
const at = ({ ctx, text, x, y }: Lay, colour: string, d: number) => ((ctx.fillStyle = colour), ctx.fillText(text, x + d, y + d));
/** The depth of a cut, in pixels: deeper in larger letters. */
const deep = (q: Lay) => Math.max(0.7, Math.min(2.2, q.size * 0.035)) * q.u;
const bold = ({ ctx, text, x, y, size, colour, u }: Lay, share: number) => {
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.min(1.6, size * share) * u;
  ctx.strokeStyle = colour;
  ctx.strokeText(text, x, y);
};
/** Ways letters lie on their surface. One that gives back true has drawn the letters itself. */
const FINISHES: Record<string, (q: Lay) => boolean | void> = {
  flat() {},
  /** Cut into light stone: light on the lower right edges. */
  carved(q) {
    at(q, "rgba(255, 250, 232, 0.75)", 1.1 * deep(q));
    at(q, "rgba(30, 16, 8, 0.55)", -0.65 * deep(q));
    bold(q, 0.022);
  },
  /** Cut into something dark. */
  cut(q) {
    at(q, "rgba(12, 6, 0, 0.9)", -0.95 * deep(q));
    at(q, "rgba(255, 220, 150, 0.25)", deep(q));
    bold(q, 0.012);
  },
  scratched: (q) => at(q, "rgba(0, 0, 0, 0.9)", -deep(q)),
  /** Titles in gold leaf. */
  gold(q) {
    if (q.role !== "title") return;
    const z = q.size * q.u;
    const g = q.ctx.createLinearGradient(0, q.y - z * 0.8, 0, q.y + z * 0.1);
    for (const [f, c] of [[0, "#fff0b0"], [0.45, "#e0ad3e"], [0.55, "#b87f20"], [1, "#f4d67a"]] as const) g.addColorStop(f, c);
    q.ctx.lineJoin = "round";
    q.ctx.lineWidth = z * 0.07;
    q.ctx.strokeStyle = "rgba(20, 10, 4, 0.9)";
    q.ctx.strokeText(q.text, q.x, q.y);
    q.ctx.fillStyle = g;
    q.ctx.fillText(q.text, q.x, q.y);
    return true;
  },
  /** Large titles are laid in small stones, everything smaller is painted. */
  stones(q) {
    if (q.role === "title" && q.size > 40) return mosaic(q.ctx, q.text, q.x, q.y, q.size, q.colour, q.u), true;
    at(q, "rgba(40, 10, 4, 0.7)", 1.1 * q.u);
  },
};
function write(l: Look, q: Lay): void {
  const f = FINISHES[l.finish ?? "flat"];
  if (!f) throw new Error(`signs: no finish "${l.finish}" (${Object.keys(FINISHES).join(", ")})`);
  if (!f(q)) at(q, q.colour, 0);
}

/** Where a box stands beside its place: the wanted side, else the first with room, and always inside the
 * picture. `aside`: how far a box above or below stands to the right, as a share of its width. */
export function boxBeside(size: { w: number; h: number }, stand: Box, order: readonly Side[], gap: number, W: number, H: number, margin: number, aside = 0): Box & { side: Side } {
  const at = (side: Side): Box => {
    const [mx, my] = [stand.x + stand.w / 2, stand.y + stand.h / 2];
    if (side === "left") return { ...size, x: stand.x - gap - size.w, y: my - size.h / 2 };
    if (side === "right") return { ...size, x: stand.x + stand.w + gap, y: my - size.h / 2 };
    if (side === "above") return { ...size, x: mx - (0.5 - aside) * size.w, y: stand.y - gap - size.h };
    return { ...size, x: mx - (0.5 - aside) * size.w, y: stand.y + stand.h + gap };
  };
  /** Across the way it stands off it may slide, so only the other way needs room. */
  const room = (side: Side, b: Box) => (side === "left" ? b.x >= margin : side === "right" ? b.x + b.w <= W - margin : side === "above" ? b.y >= margin : b.y + b.h <= H - margin);
  const side = order.find((q) => room(q, at(q))) ?? order[0]!;
  const b = at(side);
  return { ...b, side, x: Math.max(margin, Math.min(W - margin - b.w, b.x)), y: Math.max(margin, Math.min(H - margin - b.h, b.y)) };
}

const ORDER: Partial<Record<SignKind, Side[]>> = { word: ["above", "below", "right", "left"], letter: ["above", "below", "right", "left"], plan: ["right", "above", "below", "left"], race: ["right", "left", "above", "below"], speech: ["above", "right", "left", "below"], thought: ["above", "right", "left", "below"] };
const BESIDE: Side[] = ["right", "left", "below", "above"];

/** Draws the signs of a moment; `px` puts a place of the ground into the picture; `dark`: how far a
 * spotlight darkens the map already, 0 to 1; `behind`: the banners a way runs behind. Returns where they stand. */
export function drawSigns(ctx: Ctx, signs: readonly SignNow[], u: number, px: (p: readonly [number, number]) => Point, stands: Stands = () => null, dark = 0, lookOf: (of?: string, kind?: string) => Look = (of, kind) => look(of, undefined, undefined, kind), behind: readonly Banner[] = [], chart?: () => Chart): SignShown[] {
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const out: SignShown[] = [];
  const there = (n: SignNow) => Math.min(ease(n.age / LEAVE), ease(n.left / LEAVE));
  // One shade under all of them: two signs do not make the map twice as dark.
  const shades = signs.map((n) => (1 - dark) * there(n) * (lookOf(n.of, n.sign.sign).shade[n.sign.sign as "intro"] ?? 0));
  const shade = Math.max(0, ...shades);
  if (shade > 0.003) {
    ctx.save();
    ctx.globalAlpha *= shade;
    const n = signs[shades.indexOf(shade)]!;
    ctx.fillStyle = `rgb(${lookOf(n.of, n.sign.sign).shade.colour})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  for (const n of signs) {
    const alpha = there(n);
    if (alpha < 0.004) continue;
    // The label of a letter or a plan looks like every label.
    const l = lookOf(n.of, LABEL.includes(n.sign.sign) ? "word" : n.sign.sign);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.textBaseline = "alphabetic";
    const at = n.at ? px(n.at) : undefined;
    const spot: Point | undefined = n.sign.screen ? [n.sign.screen[0] * W, n.sign.screen[1] * H] : undefined;
    const tell = tells(l, n.sign.sign);
    if (tell) {
      // It comes and goes by its own way, not by fading.
      ctx.globalAlpha /= alpha;
      const stand = n.way ? goes(ctx, n, u, px, behind) : n.span ? measure(ctx, n, u, px, behind) : stands(n);
      const box = tell({
        ctx, l, n, u, seed: seed(n.sign.id),
        put(size, order, gap, aside) {
          const q = { w: size.w * u, h: size.h * u };
          const margin = (MARGIN + 6) * u;
          const p = spot ?? [W / 2, 0.47 * H];
          if (!at) return { ...q, x: Math.max(margin, Math.min(W - margin - q.w, p[0] - q.w / 2)), y: Math.max(margin, Math.min(H - margin - q.h, p[1] - q.h / 2)), on: "right", tip: null };
          const pole = n.sign.sign === "speech" ? (stand as Banner | null)?.top : undefined;
          const over = pole && offPole(n, q, at, pole, u, px, W, margin);
          if (over) return over;
          return beside(n, q, at, stand, n.sign.beside ? [n.sign.beside] : order, gap * u, px, W, H, margin, aside);
        },
      });
      ctx.restore();
      out.push({ id: n.sign.id, box: { x: box.x, y: box.y, w: box.w, h: box.h }, ...(at ? { at } : {}) });
      continue;
    }
    const bare = n.sign.sign === "region" || (["number", "question"].includes(n.sign.sign) && !l.plates?.includes(n.sign.sign));
    const box = bare ? free(ctx, l, n, u, at ?? spot ?? [W / 2, 0.47 * H], W) : card(ctx, l, n, u, at, spot ?? [W / 2, 0.47 * H], n.way ? goes(ctx, n, u, px, behind) : n.span ? measure(ctx, n, u, px, behind) : stands(n), px, W, H, n.sign.sign === "inset" ? chart?.() : undefined);
    ctx.restore();
    out.push({ id: n.sign.id, box, ...(at ? { at } : {}) });
  }
  return out;
}

/** The box of a sign beside its place, and the point it hangs on. Its side and place follow from where it came; from then on it goes with its army. */
function beside(n: SignNow, size: { w: number; h: number }, at: Point, stand: Box | null, order: readonly Side[], gap: number, px: (p: readonly [number, number]) => Point, W: number, H: number, margin: number, aside: number): Box & { on: Side; tip: Point } {
  const came = px(n.first ?? n.at!);
  const by = stand ?? { x: at[0], y: at[1], w: 0, h: 0 };
  const q = boxBeside(size, { ...by, x: by.x + came[0] - at[0], y: by.y + came[1] - at[1] }, order, gap, W, H, margin, aside);
  const b = { ...size, x: q.x + at[0] - came[0], y: q.y + at[1] - came[1] };
  return { ...b, on: q.side, tip: stand ? edge(stand, b, q.side) : at };
}

/**
 * What a commander says leaves the top of his pole and runs over his flag to the right, or to the left where nothing flies, if the scene
 * wants that side. Null where the picture has no room: then it stands beside the banner. Like every sign it keeps the side it came on.
 */
export function offPole(n: SignNow, size: { w: number; h: number }, at: Point, pole: Point, u: number, px: (p: readonly [number, number]) => Point, W: number, margin: number): (Box & { on: Side; tip: Point }) | null {
  const side = n.sign.beside ?? "right";
  if (side === "below") return null;
  const left = side === "left";
  const came = px(n.first ?? n.at!);
  const b = { ...size, x: left ? pole[0] - POLE.aside * u - size.w : pole[0] + POLE.aside * u, y: pole[1] - (left ? size.h / 2 : size.h + POLE.over * u) };
  const [x, y] = [b.x + came[0] - at[0], b.y + came[1] - at[1]];
  return x < margin || x + b.w > W - margin || y < margin ? null : { ...b, on: left ? "left" : "right", tip: pole };
}
/** Room between the pole and a ribbon that leaves it, and between the ribbon and the top of the pole. */
const POLE = { aside: 62, over: 6 };

/** The way of a letter or a plan, as far as it is gone, and what stands at its head. Returns that, for the words to keep clear of. */
function goes(ctx: Ctx, n: SignNow, u: number, px: (p: readonly [number, number]) => Point, behind: readonly Box[]): Box {
  const line = partOf(n.way!.map(px), n.gone!);
  const [x, y] = line.at(-1)!;
  const plan = n.sign.sign === "plan";
  const w = plan ? SCRIBED.plan : SCRIBED.letter;
  const back = line.findLast((p) => Math.hypot(p[0] - x, p[1] - y) > 8 * u) ?? line[0]!;
  const turn = Math.atan2(y - back[1], x - back[0]);
  ctx.save();
  aside(ctx, behind);
  ctx.lineJoin = "round";
  ctx.lineCap = plan ? "butt" : "round";
  // The head of an arrow covers the end of its line.
  if (plan) line[line.length - 1] = [x - Math.cos(turn) * SCRIBED.plan.head * 0.7 * u, y - Math.sin(turn) * SCRIBED.plan.head * 0.7 * u];
  for (const [colour, more] of [[SCRIBED.halo, SCRIBED.around], [w.colour, 0]] as const) {
    ctx.strokeStyle = ctx.fillStyle = colour;
    ctx.lineWidth = (w.width + more) * u;
    // The dashes stay where they are while the line grows; the halo reaches round each.
    ctx.setLineDash([(w.dash + (plan ? more : 0)) * u, (w.room - (plan ? more : 0)) * u]);
    ctx.lineDashOffset = plan ? (more / 2) * u : 0;
    ctx.beginPath();
    for (const [i, [a, b]] of line.entries()) i ? ctx.lineTo(a, b) : ctx.moveTo(a, b);
    ctx.stroke();
    if (!plan || n.gone! < 0.02) continue;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = "miter";
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.beginPath();
    const h = SCRIBED.plan.head * u;
    for (const [a, b] of [[0, 0], [-h, -0.62 * h], [-0.72 * h, 0], [-h, 0.62 * h]] as const) ctx.lineTo(a, b);
    ctx.closePath();
    if (more) (ctx.lineWidth = more * u), ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  if (plan) {
    const [ex, ey] = px(n.at!);
    const r = 0.8 * SCRIBED.plan.head * u;
    return { x: ex - r, y: ey - r, w: 2 * r, h: 2 * r };
  }
  letter(ctx, x, y, u, n.of ? COLOURS[n.of]?.top : undefined);
  const [w2, h2] = [SCRIBED.letter.size * u, 0.62 * SCRIBED.letter.size * u];
  return { x: x - w2 / 2, y: y - h2 / 2, w: w2, h: h2 };
}
/** The lead of one group over another: a measuring line from the one behind to the one ahead, with a stroke across each end. Returns its middle, for the words. */
function measure(ctx: Ctx, n: SignNow, u: number, px: (p: readonly [number, number]) => Point, behind: readonly Banner[]): Box {
  const q = SCRIBED.race;
  const [a, b] = n.span!.map(px) as [Point, Point];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  // Their banners would cover it: then it stands beside them, on the side of its words.
  const theirs = behind.filter((k) => n.sign.between!.some((g) => k.of.startsWith(`${g}/`)));
  if (theirs.length) {
    const side = n.sign.beside ?? "right";
    const [wx, wy] = { left: [-1, 0], right: [1, 0], above: [0, -1], below: [0, 1] }[side] as Point;
    const turn = -dy * wx + dx * wy < 0 ? -1 : 1;
    const [nx, ny] = [-dy * turn, dx * turn];
    const far = Math.max(...theirs.flatMap((k) => [[k.x, k.y], [k.x + k.w, k.y], [k.x, k.y + k.h], [k.x + k.w, k.y + k.h]]).map(([x, y]) => (x! - a[0]) * nx + (y! - a[1]) * ny));
    for (const p of [a, b]) (p[0] += nx * (far + q.beside * u)), (p[1] += ny * (far + q.beside * u));
  }
  // It keeps clear of both, and never more than a third of the way each.
  const off = theirs.length ? 0 : Math.min(q.clear * u, long / 3);
  const from: Point = [a[0] + dx * off, a[1] + dy * off];
  const reach = (long - 2 * off) * n.gone!;
  const to: Point = [from[0] + dx * reach, from[1] + dy * reach];
  const tick = q.tick * u;
  ctx.save();
  aside(ctx, behind);
  ctx.lineCap = "round";
  for (const [colour, more] of [[SCRIBED.halo, SCRIBED.around], [q.colour, 0]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = (q.width + more) * u;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    for (const [x, y] of [from, to]) ctx.moveTo(x - dy * tick, y + dx * tick), ctx.lineTo(x + dy * tick, y - dx * tick);
    ctx.stroke();
  }
  ctx.restore();
  return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, w: 0, h: 0 };
}
/** What follows is drawn behind these boxes. */
function aside(ctx: Ctx, boxes: readonly Box[]): void {
  for (const b of boxes) {
    ctx.beginPath();
    ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip("evenodd");
  }
}
/** A letter as it was sent: a sheet of papyrus rolled up and pressed flat, tied with a cord and closed with a seal in the colour of its side. */
function letter(ctx: Ctx, x: number, y: number, u: number, side = SCRIBED.letter.seal): void {
  const q = SCRIBED.letter;
  const [w, h] = [q.size, 0.46 * q.size];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  ctx.rotate(-0.13);
  const body = () => {
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 0.16 * h);
  };
  ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
  ctx.shadowBlur = 12 * u;
  ctx.shadowOffsetY = 5 * u;
  ctx.fillStyle = q.edge;
  body();
  ctx.fill();
  ctx.shadowColor = "transparent";
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  for (const [i, c] of q.papyrus.entries()) g.addColorStop(i / (q.papyrus.length - 1), c);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The layers of the roll, and the fibres of the sheet.
  ctx.strokeStyle = q.fibre;
  for (let i = 1; i < 9; i++) {
    ctx.lineWidth = i === 6 ? 1.4 : 0.5;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + (i * h) / 9);
    ctx.lineTo(w / 2, -h / 2 + (i * h) / 9 + (i % 3) * 0.5 - 0.5);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = q.edge;
  ctx.lineWidth = 1.4;
  body();
  ctx.stroke();
  ctx.strokeStyle = q.cord;
  ctx.lineWidth = 2;
  for (const v of [-2.2, 2.2]) {
    ctx.beginPath();
    ctx.moveTo(v, -h / 2 - 0.6);
    ctx.lineTo(-v * 0.4, h / 2 + 0.6);
    ctx.stroke();
  }
  const r = 0.17 * q.size;
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 3 * u;
  ctx.shadowOffsetY = 1.2 * u;
  ctx.fillStyle = side;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * 2 * Math.PI;
    const k = r * (1 + 0.06 * Math.sin(3 * a + 1) + 0.04 * Math.sin(5 * a));
    ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 1.2;
  for (const [colour, d] of [["rgba(0, 0, 0, 0.45)", -0.5], ["rgba(255, 255, 255, 0.4)", 0.5]] as const) {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(d, d, 0.62 * r, 0, 7);
    ctx.stroke();
  }
  ctx.restore();
}

/** Words that stand on the map without a plate: a land's name, a large number, the question. */
function free(ctx: Ctx, l: Look, n: SignNow, u: number, [x, y]: Point, W: number): Box {
  const s = l.surfaces.bare;
  const kind = n.sign.sign;
  const rows: { role: Role; text: string; size: number; more: number; colour: string }[] = [];
  if (kind === "region") rows.push({ role: "title", text: n.sign.words, size: SIZE.region, more: l.land?.spacing ?? 0.38, colour: l.land?.colour ?? s.text });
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
  if (l.enter.how === "drop") return 1 + 0.16 * (1 - ease((1.5 * n.age) / l.enter.seconds));
  if (l.enter.how !== "pop") return 1;
  const v = Math.min(1, n.age / l.enter.seconds) - 1;
  return 1 + 2.2 * v ** 3 + 1.2 * v ** 2;
}

/** Words on a surface with a pointer to their place: labels, cards, bubbles. */
function card(ctx: Ctx, l: Look, n: SignNow, u: number, at: Point | undefined, spot: Point, stand: Box | null, px: (p: readonly [number, number]) => Point, W: number, H: number, chart?: Chart): Box {
  const kind = n.sign.sign;
  const bubble = kind === "speech" || kind === "thought";
  const large = LARGE.includes(kind);
  const s: Surface = l.surfaces[bubble ? "bubble" : kind === "source" ? "paper" : "panel"];
  const painter = painterOf(l);
  const side = n.of && n.of !== "neutral" ? (l.sides ?? {})[n.of] ?? COLOURS[n.of]?.top : undefined;
  const { rows, first } = linesOf(ctx, l, n, u);
  const tall = (r: Line) => r.size * LEAD * l.lettering[r.role].size * u;
  /** The small map stands over its words. */
  const small = chart && { w: SCRIBED.inset.width * u, h: (SCRIBED.inset.width * u * chart.ink.height) / chart.ink.width };
  const wide = Math.max(small?.w ?? 0, ...rows.map((r) => r.left * u + ctx.measureText(letters(ctx, l, r.role, r.text, r.size, u)).width));
  const [p0, p1, p2 = p0, p3 = p1] = s.pad as [number, number, number?, number?];
  const more = (large ? l.room?.large : bubble ? l.room?.talk : undefined) ?? [0, 0, 0, 0];
  const less = LABEL.includes(kind) ? (l.room?.label ?? 1) : 1;
  const band = painter && large && side ? 10 : 0;
  const [left, top, right, bottom] = [p0 * less + more[0]! + band, p1 * less + more[1]!, p2 * less + more[2]!, p3 * less + more[3]!].map((v, i) => v * u * (kind === "thought" && !painter && i % 2 === 0 ? 1.35 : 1)) as [number, number, number, number];
  const words = rows.reduce((k, r) => k + tall(r) + r.gap * u, small ? small.h + 6 * u : 0);
  const size = { w: wide + left + right, h: Math.max(first * u, words) + top + bottom };
  const gap = (bubble ? (l.talk?.gap ?? 30) : kind === "word" ? 44 : LABEL.includes(kind) ? 24 : 26) * u;
  const margin = (MARGIN + (painter && bubble ? 18 : 0)) * u;
  let b: Box;
  let on: Side = "above";
  if (at) {
    // Its side and place follow from where it came; from then on it goes with its army.
    const came = px(n.first ?? n.at!);
    const by = stand ?? { x: at[0], y: at[1], w: 0, h: 0 };
    const start = { ...by, x: by.x + came[0] - at[0], y: by.y + came[1] - at[1] };
    const q = boxBeside(size, start, n.sign.beside ? [n.sign.beside] : (ORDER[kind] ?? BESIDE), gap, W, H, margin, bubble ? (l.talk?.aside ?? 0) : 0);
    on = q.side;
    b = { ...size, x: q.x + at[0] - came[0], y: q.y + at[1] - came[1] };
  } else b = { ...size, x: Math.max(margin, Math.min(W - margin - size.w, spot[0] - size.w / 2)), y: Math.max(margin, Math.min(H - margin - size.h, spot[1] - size.h / 2)) };

  // Where the pointer ends: at the banner's edge, or on the place itself.
  const tip: Point | null = at ? (stand ? edge(stand, b, on) : at) : null;
  const grow = come(l, n);
  if (grow !== 1) {
    const [x, y] = l.enter.how === "drop" || !tip ? [b.x + b.w / 2, b.y + b.h / 2] : tip;
    ctx.translate(x, y);
    ctx.scale(grow, grow);
    ctx.translate(-x, -y);
  }
  const root = tip && foot(b, tip, on);
  const how = bubble ? l.pointer[kind] : l.pointer.label;
  let tail: ((c: Ctx) => void) | undefined;
  if (tip && root && (kind !== "intro" || !stand) && !(painter && bubble)) {
    if (how === "line") lead(ctx, s, root, tip, u);
    else if (how === "tail") tail = (c) => {
      const [dx, dy] = on === "left" || on === "right" ? [0, 13 * u] : [13 * u, 0];
      c.moveTo(root[0] - dx, root[1] - dy);
      c.lineTo(...tip);
      c.lineTo(root[0] + dx, root[1] + dy);
    };
    else if (how === "dots") dots(ctx, s, root, tip, u);
    else throw new Error(`signs: no pointer "${how}" (line, tail, dots)`);
  }

  // A page unrolls from the end that is nearer to its speaker.
  const k = Math.min(1, n.age / l.enter.seconds);
  const rolls = l.enter.how === "unroll" && k < 1;
  const reach = (painter?.reach ?? 0) * u + 0.3 * b.h;
  const back = !!tip && tip[0] > b.x + b.w / 2;
  const open = (b.w + 2 * reach) * ease(k);
  // A tablet opens like a book cover; a floor is laid stone field by stone field.
  const turns = l.enter.how === "hinge" && k < 1;
  if (turns) {
    ctx.translate(b.x, 0);
    ctx.scale(Math.max(0.02, ease(k)), 1);
    ctx.translate(-b.x, 0);
  }
  if (l.enter.how === "tiles" && k < 1) patches(ctx, b.x - reach, b.y - reach, b.w + 2 * reach, b.h + 2 * reach, 26 * u, ease(k) * 1.15 - 0.1);
  if (rolls) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(back ? b.x + b.w + reach - open : b.x - reach, -H, open, 3 * H);
    ctx.clip();
  }
  if (painter) {
    const q: Sheet = {
      w: Math.round(b.w / u), h: Math.round(b.h / u), shape: bubble ? kind : LABEL.includes(kind) ? "label" : large ? "large" : "card", seed: seed(n.sign.id), ...(side ? { side } : {}),
      ...(bubble && tip && root ? { root: [(root[0] - b.x) / u, (root[1] - b.y) / u], tip: [(tip[0] - b.x) / u, (tip[1] - b.y) / u] } : {}),
    };
    const initial = first && painter.letter ? { key: n.sign.words[0]!, paint: (x: Ctx) => painter.letter!(x, n.sign.words[0]!, left / u, top / u, first, l.material!, side, `${l.lettering.title.weight} ${first * 0.98}px "${l.lettering.title.font}"`) } : undefined;
    const p = sheet(l.painter!, q, l.material!, u, initial);
    ctx.drawImage(p.canvas, b.x - p.left * u, b.y - p.top * u);
  } else surface(ctx, s, b, u, seed(n.sign.id), tail, kind === "thought" ? b.h / u / 2.2 : s.edge.radius);
  const middle = bubble || LABEL.includes(kind) || kind === "number" || kind === "inset" || (kind === "question" && !first);
  ctx.textAlign = middle ? "center" : "left";
  // A single line stands in the middle of its large first letter.
  let y = b.y + top + Math.max(0, first * u - words) / 2;
  const alpha = ctx.globalAlpha;
  if (small) {
    inset(ctx, chart!, { x: b.x + left + (wide - small.w) / 2, y, ...small }, s, u);
    y += small.h + 6 * u;
  }
  for (const r of rows) {
    y += r.gap * u + tall(r);
    ctx.globalAlpha = alpha * (r.after === undefined ? 1 : ease((n.age - r.after) / 0.4));
    const text = letters(ctx, l, r.role, r.text, r.size, u);
    write(l, { ctx, text, x: middle ? b.x + left + wide / 2 : b.x + left + r.left * u, y: y - 0.3 * tall(r), size: r.size * l.lettering[r.role].size, role: r.role, colour: s[r.role], u });
  }
  ctx.globalAlpha = alpha;
  if (rolls) {
    ctx.restore();
    // The part still rolled up.
    const x = back ? b.x + b.w + reach - open : b.x - reach + open;
    if (x > b.x && x < b.x + b.w) {
      const g = ctx.createLinearGradient(x - 13 * u, 0, x + 13 * u, 0);
      const roll = (l.material?.roll as string[] | undefined) ?? [s.edge.colour, s.fill, s.edge.colour];
      roll.forEach((c, i) => g.addColorStop(i / (roll.length - 1), c));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x - 13 * u, b.y - 5 * u, 26 * u, b.h + 10 * u, 6 * u);
      ctx.fill();
    }
  }
  // Light runs over the metal.
  if (l.enter.how === "gleam" && k > 0.25 && k < 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x + 2 * u, b.y + 2 * u, b.w - 4 * u, b.h - 4 * u);
    ctx.clip();
    ctx.globalCompositeOperation = "screen";
    const f = b.x - 160 * u + (b.w + 320 * u) * ((k - 0.25) / 0.75);
    const g = ctx.createLinearGradient(f - 70 * u, b.y, f + 70 * u, b.y + 40 * u);
    for (const [c, a] of [[0, 0], [0.5, 0.6], [1, 0]] as const) g.addColorStop(c, `rgba(255, 226, 160, ${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.restore();
  }
  if (l.enter.how === "drop" && l.material?.dust && k > 0.5) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(u, u);
    dust(ctx, b.w / u, b.h / u, (k - 0.5) * 2, l.material.dust as string);
    ctx.restore();
  }
  return b;
}

/** The whole map in the ink of the words, and on it a frame in the ink of the titles round what the picture shows. */
function inset(ctx: Ctx, { ink, shows }: Chart, b: Box, s: Surface, u: number): void {
  const c = document.createElement("canvas");
  [c.width, c.height] = [Math.ceil(b.w), Math.ceil(b.h)];
  const x = c.getContext("2d")!;
  x.drawImage(ink, 0, 0, c.width, c.height);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = s.text;
  x.fillRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.drawImage(c, b.x, b.y, b.w, b.h);
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.lineWidth = u;
  ctx.strokeStyle = s.text;
  ctx.stroke();
  ctx.clip();
  ctx.beginPath();
  for (const [p, q] of shows) ctx.lineTo(b.x + p * b.w, b.y + q * b.h);
  ctx.closePath();
  ctx.lineWidth = SCRIBED.inset.frame * u;
  ctx.strokeStyle = s.title;
  ctx.stroke();
  ctx.restore();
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
