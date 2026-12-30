/**
 * How signs look (#616): one named style of `signs` in data/block-style.json gives the letters, the surfaces, the
 * pointers and how a sign comes in. A new look is a new entry there, and here a new way to fill a surface (`PAINTS`)
 * or to run round it (`EDGES`) when colours and letters are not enough, or a painter of its own for the whole sign
 * (sheets.ts: stone, book). Every paint follows from its box, the unit
 * and a seed alone, so the same film comes out the same.
 */
import { DIR } from "../../web/target.ts";
import style from "../../../data/block-style.json" with { type: "json" };
import { type Material, type Painter, PAINTERS } from "./sheets.ts";

export type Ctx = CanvasRenderingContext2D;
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Lettering {
  font: string;
  weight: number;
  /** Of the size the sign asks for. */
  size: number;
  /** Between letters, in shares of the size. */
  spacing: number;
  capitals?: boolean;
}
export type Role = "title" | "text" | "small";
export interface Surface {
  /** How the box is filled (`PAINTS`), and the colour it starts from. With a painter for the whole sign neither counts. */
  paint: string;
  fill: string;
  edge: { kind: string; colour: string; width: number; radius: number };
  shadow: { colour: string; blur: number };
  /** Room between the edge and the words: across and down, or left, top, right, bottom. */
  pad: number[];
  /** The colours of the letters on it. */
  title: string;
  text: string;
  small: string;
}
export interface Look {
  what: string;
  /** Its name in the studio's picker. */
  name: string;
  /** Paints the whole sign (sheets.ts), with these colours. */
  painter?: string;
  material?: Material;
  /** How letters lie on the surface (`FINISHES` in draw.ts); without one, flat. */
  finish?: string;
  /** Other colours for the sides, where the usual ones are too dark on this surface. */
  sides?: Record<string, string>;
  /** Points between the words of a short title, as in Roman inscriptions. */
  points?: boolean;
  /** A large first letter in a square of its own on large cards. */
  initial?: boolean;
  /** Extra room on large cards and round what is said (left, top, right, bottom), and how much of the room a label keeps. */
  room?: { large: number[]; talk: number[]; label: number };
  /** Signs that stand on a card of their own, not free on the map. */
  plates?: string[];
  /** The name of a land: its colour and the room between its letters. */
  land?: { colour: string; spacing: number };
  /** How large a number is, as a share. */
  number?: number;
  /** How far a bubble stands from its speaker, and how far aside (a share of its width). */
  talk?: { gap: number; aside: number };
  lettering: Record<Role, Lettering>;
  surfaces: Record<"panel" | "paper" | "bubble" | "bare", Surface>;
  /** How a sign points at its place: a line with a dot, a tail, dots that grow. */
  pointer: Record<"label" | "speech" | "thought", string>;
  /** How dark the map goes behind a sign that wants it. */
  shade: { colour: string; intro: number; number: number; question: number };
  enter: { how: "pop" | "fade" | "drop" | "unroll" | "gleam" | "hinge" | "tiles"; seconds: number };
}

/**
 * One look for every sign, or a mix: `by` names the style of a side, `by_sign` that of a kind of sign, `none` that of
 * all others. A mix may name another mix.
 */
type Style = Look | { what: string; name: string; by: Record<string, string> } | { what: string; name: string; by_sign: Record<string, string> };
if (DIR) {
  const b = (style.signs.styles as any).book;
  b.lettering.title = { font: "Almendra", weight: 700, size: 1.2, spacing: 0.01 };
  for (const k of ["panel", "paper", "bubble"]) b.surfaces[k].title = "#2a180d";
}
const signs = style.signs as unknown as { style: string; fonts: Record<string, { file: string; weight: string }>; styles: Record<string, Style> };
/** The styles by id, for a picker. */
export const SIGN_STYLES: Record<string, string> = Object.fromEntries(Object.entries(signs.styles).map(([id, l]) => [id, l.name]));
/** The style in use where a scene names none. */
export const SIGN_STYLE = signs.style;
export const SIGN_FONTS = signs.fonts;
/** The style a sign is drawn in: `signs.style` in data/block-style.json. */
export function look(of?: string, name = signs.style, styles = signs.styles, kind?: string): Look {
  const l = styles[name];
  if (l && "by" in l) return look(of, l.by[of ?? "none"] ?? l.by.none, styles, kind);
  if (l && "by_sign" in l) return look(of, l.by_sign[kind ?? "none"] ?? l.by_sign.none, styles, kind);
  if (!l) throw new Error(`no style "${name}" for signs in data/block-style.json (${Object.keys(styles).join(", ")})`);
  return l;
}
export function painterOf(l: Look): Painter | null {
  if (!l.painter) return null;
  const p = PAINTERS[l.painter];
  if (!p) throw new Error(`signs: no painter "${l.painter}" (${Object.keys(PAINTERS).join(", ")})`);
  return p;
}

/** The outline of a box, to be filled or drawn. */
export type Outline = (ctx: Ctx, b: Box) => void;
const cornered = (r: number): Outline => (ctx, b) => ctx.roundRect(b.x, b.y, b.w, b.h, Math.min(r, b.h / 2, b.w / 2));

/** Ways to fill a box; the outline is already the clip. */
const PAINTS: Record<string, (ctx: Ctx, b: Box, s: Surface, u: number, seed: number) => void> = {
  plain(ctx, b, s) {
    ctx.fillStyle = s.fill;
    ctx.fillRect(b.x, b.y, b.w, b.h);
  },
};
/** Ways to run round it. */
const EDGES: Record<string, (ctx: Ctx, b: Box, s: Surface, u: number, shape: Outline) => void> = {
  none() {},
  /** A line along the upper edge only. */
  top(ctx, b, s, u) {
    ctx.fillStyle = s.edge.colour;
    ctx.fillRect(b.x, b.y, b.w, s.edge.width * u);
  },
  full(ctx, b, s, u, shape) {
    ctx.strokeStyle = s.edge.colour;
    ctx.lineWidth = s.edge.width * u;
    ctx.beginPath();
    shape(ctx, b);
    ctx.stroke();
  },
};
const pick = <T>(of: Record<string, T>, name: string, what: string): T => {
  if (!Object.hasOwn(of, name)) throw new Error(`signs: no ${what} "${name}" (${Object.keys(of).join(", ")})`);
  return of[name]!;
};

/** A surface with its shadow, its filling and its edge. `extra` adds to the outline: the tail of a bubble. */
export function surface(ctx: Ctx, s: Surface, b: Box, u: number, seed = 0, extra?: (ctx: Ctx) => void, radius = s.edge.radius): void {
  const shape = cornered(radius * u);
  const whole = () => {
    ctx.beginPath();
    shape(ctx, b);
  };
  const tail = () => (ctx.beginPath(), extra!(ctx));
  ctx.save();
  // The shadow lies round the shape, never under a filling one can see through.
  if (s.shadow.blur) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-1e5, -1e5, 2e5, 2e5);
    shape(ctx, b);
    ctx.clip("evenodd");
    ctx.shadowColor = s.shadow.colour;
    ctx.shadowBlur = s.shadow.blur * u;
    ctx.fillStyle = "#000";
    whole();
    ctx.fill();
    ctx.restore();
  }
  // The tail comes first: its open end goes under the box.
  if (extra) {
    ctx.strokeStyle = s.edge.colour;
    ctx.lineWidth = 2 * s.edge.width * u;
    ctx.lineJoin = "round";
    tail();
    ctx.stroke();
  }
  pick(EDGES, s.edge.kind, "edge");
  ctx.save();
  whole();
  ctx.clip();
  pick(PAINTS, s.paint, "paint")(ctx, b, s, u, seed);
  ctx.restore();
  EDGES[s.edge.kind]!(ctx, b, s, u, shape);
  if (extra) {
    ctx.fillStyle = s.fill;
    tail();
    ctx.fill();
  }
  ctx.restore();
}

type Spaced = Ctx & { letterSpacing: string };
/** Sets the letters of a role; `size` in units. Returns the text as the style writes it. */
export function letters(ctx: Ctx, l: Look, role: Role, text: string, size: number, u: number, more = 0): string {
  const t = l.lettering[role];
  const px = size * t.size * u;
  ctx.font = `${t.weight} ${px}px "${t.font}"`;
  (ctx as Spaced).letterSpacing = `${(t.spacing + more) * px}px`;
  return t.capitals ? text.toUpperCase() : text;
}
