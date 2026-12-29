import type { Draw } from "../kit.ts";
import type { Bank } from "./index.ts";

/** Fog in picture units: a dark body of soft banks, and on it the paler tops of some of them, lit from the north-west like the map. */
export const drawFog: Draw<Bank[]> = (ctx, banks, { px, u }) => {
  /** A soft spot, `flat` times as high as wide: fog lies in long banks. */
  const spot = (x: number, y: number, r: number, flat: number, ink: string, alpha: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, flat);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [at, k] of [[0, 1], [0.45, 0.82], [0.75, 0.3], [1, 0]] as const) g.addColorStop(at, `rgba(${ink}, ${(alpha * k).toFixed(4)})`);
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  };
  const seen = banks.map((b) => {
    const [x, y] = px(b.at);
    return { ...b, x, y, R: Math.max(u, px([b.at[0] + b.r, b.at[1]])[0] - x) };
  });
  for (const b of seen) spot(b.x, b.y, b.R, 1, "24, 26, 37", 0.9 * b.thick);
  for (const b of seen) {
    // A pale crest and the shade under it, a little longer than high.
    spot(b.x - 0.2 * b.R, b.y - 0.2 * b.R, 0.95 * b.R, 0.6, "100, 104, 124", 0.26 * b.light * b.thick);
    spot(b.x + 0.2 * b.R, b.y + 0.26 * b.R, 0.9 * b.R, 0.55, "8, 9, 15", 0.4 * (1 - b.light) * b.thick);
  }
};
