/**
 * The painted look's upper layers (docs/style.md): troops as painted wood counters, standards, and words on sheets
 * and in Cinzel. House style: the signs and shapes here are the same in every campaign; colours, the counter style
 * and the typefaces come from the theme (theme.ts).
 *
 * Sizes are in layout units (720 on the short side); `u` is pixels per unit. Nothing reads a clock or chance: wood
 * grain and worn paint follow from a seed.
 *
 * Not here, because they are open: the rank 3 standard, portraits and the sides' emblems (#143), evidence tags in the
 * film (#145). The portrait place of rank 1 stays empty.
 */
import { hash } from "./ground-shapes.ts";
import type { CounterStyle, Side, Theme } from "./theme.ts";

type Ctx = CanvasRenderingContext2D;
type Pair = [number, number];

/** The sign on a counter. Crossed diagonals: foot. One diagonal: horse, also the marching column. Bow: archers. */
/** Boat and elephant: proposals of the Rhône pilot's storyboard (content/briefs/rhone-uebergang.json), not yet in docs/style.md. */
export type Sign = "foot" | "horse" | "bow" | "boat" | "elephant";
export const SIGNS: readonly Sign[] = ["foot", "horse", "bow", "boat", "elephant"];

const R = (seed: number, k: number) => hash(seed, 77, k * 7919 + 13);
const TAU = 2 * Math.PI;

/** Loads the theme's typefaces from the studio's own files, so that every machine draws the same letters. */
export async function loadFonts(theme: Theme): Promise<void> {
  for (const f of theme.fonts.files) {
    const face = new FontFace(f.family, `url(/web/fonts/${f.file})`, { weight: f.weight });
    await face.load();
    document.fonts.add(face);
  }
}

// ---------- counters ----------

function sign(ctx: Ctx, s: number, kind: Sign, colour: string, lw: number): void {
  const h = s / 2;
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (kind === "foot") {
    ctx.moveTo(-h, -h);
    ctx.lineTo(h, h);
    ctx.moveTo(h, -h);
    ctx.lineTo(-h, h);
    ctx.stroke();
  } else if (kind === "horse") {
    ctx.moveTo(-h, h);
    ctx.lineTo(h, -h);
    ctx.stroke();
  } else if (kind === "boat") {
    // A hull and a mast: a craft on the water, of any size.
    ctx.moveTo(-0.9 * h, 0.15 * h);
    ctx.quadraticCurveTo(0, 0.95 * h, 0.9 * h, 0.15 * h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0.2 * h);
    ctx.lineTo(0, -0.85 * h);
    ctx.lineTo(0.55 * h, -0.2 * h);
    ctx.stroke();
  } else if (kind === "elephant") {
    // A back, legs and a trunk, in outline, facing right.
    ctx.moveTo(-0.85 * h, 0.7 * h);
    ctx.lineTo(-0.85 * h, -0.1 * h);
    ctx.quadraticCurveTo(-0.6 * h, -0.75 * h, 0.2 * h, -0.6 * h);
    ctx.quadraticCurveTo(0.75 * h, -0.55 * h, 0.75 * h, 0);
    ctx.quadraticCurveTo(0.8 * h, 0.55 * h, 0.95 * h, 0.75 * h);
    ctx.moveTo(0.35 * h, 0.1 * h);
    ctx.lineTo(0.35 * h, 0.7 * h);
    ctx.moveTo(-0.85 * h, 0.1 * h);
    ctx.lineTo(0.35 * h, 0.1 * h);
    ctx.stroke();
  } else {
    ctx.moveTo(-0.2 * h, -0.72 * h);
    ctx.quadraticCurveTo(0.75 * h, 0, -0.2 * h, 0.72 * h);
    ctx.stroke();
    ctx.lineWidth = lw * 0.5;
    ctx.beginPath();
    ctx.moveTo(-0.2 * h, -0.72 * h);
    ctx.lineTo(-0.2 * h, 0.72 * h);
    ctx.stroke();
    ctx.lineWidth = lw * 0.7;
    ctx.beginPath();
    ctx.moveTo(-0.62 * h, 0);
    ctx.lineTo(0.62 * h, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.8 * h, 0);
    ctx.lineTo(0.5 * h, -0.17 * h);
    ctx.lineTo(0.5 * h, 0.17 * h);
    ctx.closePath();
    ctx.fill();
  }
}

function grain(ctx: Ctx, s: number, seed: number, lines: number, gap: number, dark: number): void {
  const h = s / 2;
  for (let i = 0; i < lines; i++) {
    ctx.strokeStyle = `rgba(60, 34, 12, ${(dark + dark * R(seed, i)).toFixed(3)})`;
    ctx.lineWidth = s * 0.015;
    const y = -h - s * 0.07 + (i + 0.3 + 0.6 * R(seed, i + 30)) * s * gap;
    ctx.beginPath();
    ctx.moveTo(-s, y);
    ctx.bezierCurveTo(-h * 0.3, y + s * 0.035, h * 0.3, y - s * 0.035, s, y + s * 0.02);
    ctx.stroke();
  }
}

export interface CounterOpts {
  alpha?: number;
  /** Radians; a counter going over the edge turns. */
  turn?: number;
  /** Which block of wood: changes grain and wear, nothing else. */
  seed?: number;
  /** Cracks, 0 none to 1 broken through (a fight's loser, storyboard v5). */
  crack?: number;
}

/**
 * Cracks in a counter's face, drawn in its own frame (centre 0,0, `s` across): split lines run in from a blow at one
 * edge and branch as `amount` grows; past half, corners chip off and the paint darkens. The same seed cracks the same.
 */
export function cracks(ctx: Ctx, s: number, seed: number, amount: number): void {
  if (amount <= 0.001) return;
  const h = s / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-h, -h, s, s);
  ctx.clip();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = `rgba(80, 70, 60, ${(0.45 * amount).toFixed(3)})`;
  ctx.fillRect(-h, -h, s, s);
  ctx.globalCompositeOperation = "source-over";
  // Where the blow landed: a point on one edge.
  const edge = Math.floor(R(seed, 200) * 4);
  const along = (R(seed, 201) - 0.5) * s * 0.7;
  const hit: Pair = edge === 0 ? [along, -h] : edge === 1 ? [h, along] : edge === 2 ? [along, h] : [-h, along];
  const into = Math.atan2(-hit[1], -hit[0]);
  const lines = 4;
  for (let c = 0; c < lines; c++) {
    // Each crack starts later than the one before and grows across the face.
    const grow = Math.max(0, Math.min(1, (amount - c * 0.16) / 0.5));
    if (grow <= 0) continue;
    const ang = into + (R(seed, 210 + c) - 0.5) * 1.6;
    const len = s * (0.55 + 0.6 * R(seed, 220 + c)) * grow;
    const pts: Pair[] = [hit];
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const [px, py] = pts[i - 1]!;
      const a = ang + (R(seed, 230 + c * 10 + i) - 0.5) * 0.9;
      pts.push([px + (Math.cos(a) * len) / steps, py + (Math.sin(a) * len) / steps]);
    }
    const path = () => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    };
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // A pale lip beside the dark split, so it reads as cut into the wood.
    ctx.save();
    ctx.translate(s * 0.012, s * 0.012);
    ctx.strokeStyle = "rgba(255, 238, 205, 0.5)";
    ctx.lineWidth = s * (0.02 + 0.02 * amount);
    path();
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "rgba(14, 9, 4, 0.92)";
    ctx.lineWidth = s * (0.025 + 0.035 * amount);
    path();
    ctx.stroke();
    // A branch off the middle once the crack is long.
    if (grow > 0.6) {
      const [bx, by] = pts[3]!;
      const a = ang + (R(seed, 250 + c) > 0.5 ? 1 : -1) * (0.6 + 0.5 * R(seed, 260 + c));
      const l = len * 0.35 * (grow - 0.6) / 0.4;
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a) * l, by + Math.sin(a) * l);
      ctx.stroke();
    }
  }
  // Chips: corners broken off, showing the raw wood underneath.
  if (amount > 0.5) {
    const k = (amount - 0.5) / 0.5;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], i) => {
      if (R(seed, 270 + i) < 0.45) return;
      const c = s * (0.1 + 0.14 * R(seed, 280 + i)) * k;
      const [cx, cy] = [sx! * h, sy! * h];
      ctx.fillStyle = "rgba(120, 86, 52, 0.95)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - sx! * c, cy);
      ctx.lineTo(cx - sx! * c * 0.4, cy - sy! * c * 0.5);
      ctx.lineTo(cx, cy - sy! * c);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(20, 10, 4, 0.7)";
      ctx.lineWidth = s * 0.015;
      ctx.stroke();
    });
  }
  ctx.restore();
}

/**
 * A counter: a painted wood block, `s` across its face. `wood-worn` has a grained rim and paint worn at the edges;
 * `wood-clean` a clean face and the block's side showing below and right. The sign is cream on the side's colour.
 */
export function counter(ctx: Ctx, x: number, y: number, s: number, side: Side, kind: Sign, style: CounterStyle, o: CounterOpts = {}): void {
  const alpha = o.alpha ?? 1;
  if (alpha <= 0.003) return;
  const seed = o.seed ?? 1;
  const [h, e] = [s / 2, s * 0.07];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(o.turn ?? 0);
  if (style === "wood-face") {
    // No wood rim (#220): the block is the side's colour all over, the wood's grain showing through the paint. A thin
    // cream border round the block (storyboard v7) keeps it apart from busy land; the face keeps its empire's colour.
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = s * 0.15;
    ctx.fillStyle = "#efe2bf";
    ctx.fillRect(-h - s * 0.09, -h - s * 0.09, s * 1.18, s * 1.18);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = "rgba(30, 16, 10, 0.55)";
    ctx.shadowBlur = s * 0.22;
    ctx.shadowOffsetX = s * 0.12;
    ctx.shadowOffsetY = s * 0.17;
    ctx.fillStyle = side.fill;
    ctx.fillRect(-h, -h, s, s);
    ctx.restore();
    const g = ctx.createLinearGradient(-h, -h, h, h);
    g.addColorStop(0, side.light);
    g.addColorStop(0.55, side.fill);
    g.addColorStop(1, side.fill);
    ctx.fillStyle = g;
    ctx.fillRect(-h, -h, s, s);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-h, -h, s, s);
    ctx.clip();
    grain(ctx, s, seed, 8, 0.15, 0.22);
    sign(ctx, s, kind, "#f1e3c0", s * 0.085);
    // A bevel: light on the upper and left edges, shade on the lower and right.
    ctx.fillStyle = "rgba(255, 245, 220, 0.22)";
    ctx.fillRect(-h, -h, s, s * 0.06);
    ctx.fillRect(-h, -h, s * 0.06, s);
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fillRect(-h, h - s * 0.06, s, s * 0.06);
    ctx.fillRect(h - s * 0.06, -h, s * 0.06, s);
    ctx.restore();
    ctx.strokeStyle = "rgba(20, 10, 4, 0.75)";
    ctx.lineWidth = s * 0.025;
    ctx.strokeRect(-h, -h, s, s);
    cracks(ctx, s, seed, o.crack ?? 0);
    ctx.restore();
    return;
  }
  // The shadow on the ground, to the south-east.
  ctx.save();
  ctx.shadowColor = "rgba(30, 16, 10, 0.55)";
  ctx.shadowBlur = s * 0.22;
  ctx.shadowOffsetX = s * 0.12;
  ctx.shadowOffsetY = s * 0.17;
  ctx.fillStyle = "#3a2412";
  ctx.fillRect(-h - e, -h - e, s + 2 * e, s + 2 * e);
  ctx.restore();
  if (style === "wood-clean") {
    ctx.fillStyle = "#5a3a1c";
    ctx.fillRect(-h - e + s * 0.05, -h - e + s * 0.07, s + 2 * e, s + 2 * e);
  }
  ctx.fillStyle = style === "wood-clean" ? "#b08a58" : "#7a5632";
  ctx.fillRect(-h - e, -h - e, s + 2 * e, s + 2 * e);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-h - e, -h - e, s + 2 * e, s + 2 * e);
  ctx.clip();
  grain(ctx, s, seed, style === "wood-clean" ? 7 : 9, style === "wood-clean" ? 0.17 : 0.13, style === "wood-clean" ? 0.14 : 0.19);
  ctx.restore();
  // The painted face.
  const f = 0.92;
  if (style === "wood-clean") ctx.fillStyle = side.fill;
  else {
    const g = ctx.createLinearGradient(-h, -h, h, h);
    g.addColorStop(0, side.light);
    g.addColorStop(0.6, side.fill);
    g.addColorStop(1, side.fill);
    ctx.fillStyle = g;
  }
  ctx.fillRect(-h * f, -h * f, s * f, s * f);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-h * f, -h * f, s * f, s * f);
  ctx.clip();
  sign(ctx, s * f, kind, "#f1e3c0", s * 0.085);
  ctx.fillStyle = "rgba(255, 245, 220, 0.10)";
  ctx.fillRect(-h, -h, s, s * 0.2);
  if (style === "wood-worn") {
    ctx.fillStyle = "rgba(122, 86, 50, 0.55)";
    for (let i = 0; i < 14; i++) {
      const a = R(seed, 50 + i) * TAU;
      const r = h * (0.95 + 0.1 * R(seed, 70 + i));
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, s * 0.06, s * 0.03, a, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.10)";
    ctx.fillRect(-h, h * 0.55, s, h * 0.45);
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(30, 16, 6, 0.8)";
  ctx.lineWidth = s * 0.025;
  ctx.strokeRect(-h - e, -h - e, s + 2 * e, s + 2 * e);
  cracks(ctx, s, seed, o.crack ?? 0);
  ctx.restore();
}

/** The hero state: the same counter 1.3 times as large, a rim in the side's light colour, its name on a sheet below. */
export function heroCounter(ctx: Ctx, th: Theme, x: number, y: number, s: number, side: Side, kind: Sign, style: CounterStyle, name: string, u: number, o: CounterOpts = {}): void {
  const S = s * 1.3;
  const r = S * 0.66;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = S * 0.3;
  ctx.shadowOffsetY = S * 0.12;
  ctx.fillStyle = side.light;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
  ctx.strokeStyle = "rgba(20, 10, 4, 0.8)";
  ctx.lineWidth = S * 0.02;
  ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
  counter(ctx, x, y, S, side, kind, style, { seed: o.seed });
  nameSheet(ctx, th, name, x, y + r + 4 * u + 11 * u, 13, u, 17);
  ctx.restore();
}

// ---------- sheets and words ----------

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** The one sheet material: between parchment and papyrus, faint woven fibres, a slightly rough edge, a soft shadow. */
export function sheet(ctx: Ctx, th: Theme, x: number, y: number, w: number, h: number, u: number, seed = 1): void {
  const k = th.sheet.blend;
  const [a, b] = [hex(th.sheet.from), hex(th.sheet.to)];
  const rag = 2.4 * u * Math.max(0, k * 1.4 - 0.4);
  const pts: [number, number][] = [];
  const n = 26;
  for (let i = 0; i <= n; i++) pts.push([x + (i / n) * w, y + (R(seed, i) - 0.5) * rag]);
  for (let i = 0; i <= 6; i++) pts.push([x + w + (R(seed, 40 + i) - 0.5) * rag, y + (i / 6) * h]);
  for (let i = n; i >= 0; i--) pts.push([x + (i / n) * w, y + h + (R(seed, 80 + i) - 0.5) * rag]);
  for (let i = 6; i >= 0; i--) pts.push([x + (R(seed, 120 + i) - 0.5) * rag, y + (i / 6) * h]);
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 9 * u;
  ctx.shadowOffsetX = 2 * u;
  ctx.shadowOffsetY = 4 * u;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.fillStyle = `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * k)).join(",")})`;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  const base = ctx.globalAlpha;
  ctx.globalAlpha = base * k;
  for (let i = 0; i < h / (1.6 * u); i++) {
    ctx.fillStyle = i % 2 ? "rgba(255, 240, 200, 0.16)" : "rgba(110, 80, 30, 0.13)";
    ctx.fillRect(x, y + i * 1.6 * u + R(seed, 200 + i) * u, w, 0.8 * u);
  }
  for (let i = 0; i < w / (2.2 * u); i++) {
    ctx.fillStyle = i % 3 ? "rgba(120, 90, 40, 0.10)" : "rgba(255, 240, 200, 0.12)";
    ctx.fillRect(x + i * 2.2 * u + R(seed, 300 + i) * u, y, 0.8 * u, h);
  }
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "rgba(90, 50, 10, 0.35)");
  g.addColorStop(0.08, "rgba(90, 50, 10, 0)");
  g.addColorStop(0.92, "rgba(90, 50, 10, 0)");
  g.addColorStop(1, "rgba(90, 50, 10, 0.35)");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export interface WriteOpts {
  align?: "left" | "center";
  /** Extra space between letters, pixels. */
  spacing?: number;
  /** A dark soft shadow, for cream words on the map. */
  shadow?: boolean;
}

/** Words, letter by letter so that spacing is the same in every browser build. Returns their width. */
export function write(ctx: Ctx, s: string, x: number, y: number, font: string, colour: string, o: WriteOpts = {}): number {
  ctx.save();
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const chars = [...s];
  const sp = o.spacing ?? 0;
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((p, q) => p + q, 0) + sp * (chars.length - 1);
  if (o.shadow) {
    const size = parseFloat(font.replace(/^\D+\d+\s+/, ""));
    ctx.shadowColor = "rgba(20, 12, 4, 0.9)";
    ctx.shadowBlur = size * 0.2;
    ctx.shadowOffsetX = size * 0.04;
    ctx.shadowOffsetY = size * 0.06;
  }
  let cx = o.align === "left" ? x : x - total / 2;
  ctx.fillStyle = colour;
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i]! + sp;
  });
  ctx.restore();
  return total;
}
export const widthOf = (ctx: Ctx, s: string, font: string, sp = 0) => {
  ctx.save();
  ctx.font = font;
  const w = [...s].reduce((p, c) => p + ctx.measureText(c).width + sp, 0) - sp;
  ctx.restore();
  return w;
};
const names = (th: Theme, size: number) => `700 ${size}px ${th.fonts.names}`;

/** A name on the map: capitals in the theme's name face, cream with a dark soft shadow. Size 14 unless given. */
export function label(ctx: Ctx, th: Theme, text: string, x: number, y: number, u: number, size = 14): void {
  write(ctx, text.toUpperCase(), x, y, names(th, size * u), th.fonts.cream, { shadow: true, spacing: 0.8 * u });
}

/** A name on a small sheet, centred at x, y: under a hero counter, over a standard. */
export function nameSheet(ctx: Ctx, th: Theme, text: string, x: number, y: number, size: number, u: number, seed: number): void {
  const t = text.toUpperCase();
  const font = names(th, size * u);
  const w = widthOf(ctx, t, font, 0.9 * u) + 1.5 * size * u;
  const h = 1.6 * size * u;
  sheet(ctx, th, x - w / 2, y - h / 2, w, h, u, seed);
  write(ctx, t, x, y + 0.04 * size * u, font, th.sheet.ink, { spacing: 0.9 * u });
}

/** The date scroll: a sheet 34 high with a rolled end at each side. Its top left corner is at x, y (18, 16 by the guide). */
export function scroll(ctx: Ctx, th: Theme, text: string, u: number, x = 18 * u, y = 16 * u): void {
  const t = text.toUpperCase();
  const font = names(th, 17 * u);
  const w = Math.max(130 * u, widthOf(ctx, t, font) + 44 * u);
  const h = 34 * u;
  sheet(ctx, th, x, y, w, h, u, 3);
  for (const ex of [x, x + w]) {
    const g = ctx.createLinearGradient(ex - 5 * u, 0, ex + 5 * u, 0);
    g.addColorStop(0, "#9c8250");
    g.addColorStop(0.5, "#f1e2b8");
    g.addColorStop(1, "#8a6f40");
    ctx.fillStyle = g;
    ctx.fillRect(ex - 5 * u, y - 3 * u, 10 * u, h + 6 * u);
  }
  write(ctx, t, x + w / 2, y + h / 2 + 1 * u, font, th.sheet.ink);
}

/** A caption: a sheet 42 high, centred at x, y, the words in the theme's caption face at 19. */
export function caption(ctx: Ctx, th: Theme, text: string, x: number, y: number, u: number): void {
  const font = `500 ${19 * u}px ${th.fonts.captions}`;
  const w = widthOf(ctx, text, font) + 48 * u;
  const h = 42 * u;
  sheet(ctx, th, x - w / 2, y - h / 2, w, h, u, 11);
  write(ctx, text, x, y + 1 * u, font, th.sheet.ink);
}

// ---------- standards ----------

/**
 * A standard on its wooden pole, the foot of the pole at x, y. Rank 1 is the commander's: pole 132, cloth 60 × 72,
 * gilt border and fringe, a finial (crescent over a disc), tassels, an empty round place for the portrait, the name
 * on a sheet above. Rank 2 is an officer's: pole 92, cloth 40 × 44, the name on a smaller sheet. No emblem on either
 * yet (#143).
 */
export function standard(ctx: Ctx, th: Theme, x: number, y: number, u: number, rank: 1 | 2, side: Side, name: string): void {
  const [wood, gold, cream] = ["#4a3523", "#d9b45a", "#f3e7c4"];
  const shadow = () => {
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 6 * u;
    ctx.shadowOffsetX = 8 * u;
    ctx.shadowOffsetY = 5 * u;
  };
  const cloth = (x0: number, y0: number, w: number, h: number, notch: number) => {
    ctx.save();
    shadow();
    const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    for (const [at, c] of [[0, side.fill], [0.3, side.light], [0.55, side.fill], [0.8, side.light], [1, side.fill]] as const) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + w, y0);
    ctx.lineTo(x0 + w, y0 + h);
    ctx.lineTo(x0 + w / 2, y0 + h - notch);
    ctx.lineTo(x0, y0 + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  ctx.save();
  if (rank === 2) {
    const [top, w] = [y - 92 * u, 40 * u];
    ctx.save();
    shadow();
    ctx.fillStyle = wood;
    ctx.fillRect(x - 1.4 * u, top, 2.8 * u, 92 * u);
    ctx.fillRect(x - w / 2 - 3 * u, top + 12 * u, w + 6 * u, 2.6 * u);
    ctx.restore();
    cloth(x - w / 2, top + 14.6 * u, w, 44 * u, 7 * u);
    nameSheet(ctx, th, name, x, top, 10.5, u, 31);
  } else {
    const [top, w, ch] = [y - 132 * u, 60 * u, 72 * u];
    ctx.save();
    shadow();
    ctx.fillStyle = wood;
    ctx.fillRect(x - 1.8 * u, top, 3.6 * u, 132 * u);
    ctx.fillRect(x - w / 2 - 5 * u, top + 16 * u, w + 10 * u, 3.4 * u);
    ctx.restore();
    ctx.fillStyle = gold;
    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.arc(x, top - 3 * u, 4.2 * u, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.arc(x, top - 11 * u, 6 * u, 0.25, Math.PI - 0.25);
    ctx.stroke();
    for (const sx of [-1, 1]) {
      const tx = x + sx * (w / 2 + 4 * u);
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(tx, top + 19 * u);
      ctx.lineTo(tx, top + 34 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tx, top + 36 * u, 2.4 * u, 0, TAU);
      ctx.fill();
    }
    const y0 = top + 19.4 * u;
    cloth(x - w / 2, y0, w, ch, 10 * u);
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 3.5 * u, top + 23 * u);
    ctx.lineTo(x + w / 2 - 3.5 * u, top + 23 * u);
    ctx.lineTo(x + w / 2 - 3.5 * u, y0 + ch - 5 * u);
    ctx.lineTo(x, y0 + ch - 14 * u);
    ctx.lineTo(x - w / 2 + 3.5 * u, y0 + ch - 5 * u);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 1 * u;
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      const [fx, fy] = [x - w / 2 + k * w, y0 + ch - 10 * u * (1 - Math.abs(k - 0.5) * 2)];
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy + 5 * u);
      ctx.stroke();
    }
    // The place for the portrait, 34 across, empty until #143 says whose face and from where.
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.arc(x, top + 46 * u, 17 * u, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 2 * u;
    ctx.stroke();
    nameSheet(ctx, th, name, x, top - 27 * u, 14, u, 33);
  }
  ctx.restore();
}

// ---------- sizes ----------

/** A counter's size in units for a camera: 15 (column) and 19 (others) wider than 12 m a unit, growing to 20 and 26 at 6.5. */
export function counterSize(mpu: number, column: boolean): number {
  const k = Math.min(1, Math.max(0, (12 - mpu) / 5.5));
  return (column ? 15 : 19) * (1 + 0.35 * k);
}

/** A sheet of every sign, over whatever is drawn: for looking at the signs and for the test. */
export function signSheet(ctx: Ctx, th: Theme, u: number): void {
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const sides = Object.values(th.sides);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  scroll(ctx, th, "218 v. Chr.", u);
  (["wood-worn", "wood-clean"] as const).forEach((style, row) => {
    const y = (110 + row * 120) * u;
    label(ctx, th, style, 150 * u, y - 44 * u, u, 12);
    SIGNS.forEach((k, i) => sides.forEach((side, j) => counter(ctx, (90 + (i * sides.length + j) * 46) * u, y, 26 * u, side, k, style, { seed: 1 + i * 7 + j })));
    heroCounter(ctx, th, (90 + SIGNS.length * sides.length * 46 + 40) * u, y, 26 * u, sides[0]!, "foot", style, "Numider", u, { seed: 5 });
  });
  standard(ctx, th, W - 250 * u, H - 150 * u, u, 1, sides[0]!, "Hannibal");
  standard(ctx, th, W - 120 * u, H - 150 * u, u, 2, sides[0]!, "Hanno");
  label(ctx, th, "Rhodanus", 200 * u, H - 230 * u, u);
  caption(ctx, th, "Ein Muster aller Zeichen", W / 2, H - 76 * u, u);
  ctx.restore();
}
