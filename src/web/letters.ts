/**
 * Words on a card, letter by letter, so that the space between letters is the same in every build of Chrome.
 */
type Ctx = CanvasRenderingContext2D;

export interface WriteOpts {
  align?: "left" | "center";
  /** Extra space between letters, pixels. */
  spacing?: number;
  /** A dark soft shadow, for light words on the map. */
  shadow?: boolean;
}

/** Writes a line, its middle at y. Returns its width. */
export function write(ctx: Ctx, s: string, x: number, y: number, font: string, colour: string | CanvasGradient, o: WriteOpts = {}): number {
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
