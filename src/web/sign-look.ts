/**
 * How signs look (#616): one named style of `signs` in data/block-style.json gives the letters, the surfaces, the
 * pointers and how a sign comes in. A new look is a new entry there, and here a new way to fill a surface (`PAINTS`)
 * or to run round it (`EDGES`) when colours and letters are not enough. Every paint follows from its box, the unit
 * and a seed alone, so the same film comes out the same.
 */
import style from "../../data/block-style.json" with { type: "json" };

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
  /** How the box is filled (`PAINTS`), and the colour it starts from. */
  paint: string;
  fill: string;
  edge: { kind: string; colour: string; width: number; radius: number };
  shadow: { colour: string; blur: number };
  /** Room between the edge and the words, across and down. */
  pad: number[];
  /** The colours of the letters on it. */
  title: string;
  text: string;
  small: string;
}
export interface Look {
  what: string;
  lettering: Record<Role, Lettering>;
  surfaces: Record<"panel" | "paper" | "bubble" | "bare", Surface>;
  /** How a sign points at its place: a line with a dot, a tail, dots that grow. */
  pointer: Record<"label" | "speech" | "thought", string>;
  /** How dark the map goes behind a sign that wants it. */
  shade: { colour: string; intro: number; number: number; question: number };
  enter: { how: string; seconds: number };
}

/** One look for every sign, or one for each side: `by` names the style of a side, `none` that of everyone else. */
type Style = Look | { what: string; by: Record<string, string> };
const signs = style.signs as { style: string; styles: Record<string, Style> };
/** The style a sign is drawn in: `signs.style` in data/block-style.json. */
export function look(of?: string, name = signs.style, styles = signs.styles): Look {
  const l = styles[name];
  if (l && "by" in l) return look(undefined, l.by[of ?? "none"] ?? l.by.none, styles);
  if (!l) throw new Error(`no style "${name}" for signs in data/block-style.json (${Object.keys(styles).join(", ")})`);
  return l;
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
