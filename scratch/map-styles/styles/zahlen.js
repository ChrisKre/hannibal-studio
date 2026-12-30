/** The map is its own table: every number is the mean age of 13 x 13 km, as large and heavy as the number of people there. */
import { W, H, WORDS as T, clamp, MAP, squares } from "../common.js";
export const name = "Zahlenkarte";

export function draw(ctx, d) {
  ctx.fillStyle = "#ffd60a"; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const all = squares(d, 13).filter((q) => q.share > 0.2).sort((a, b) => b.pop - a.pop), taken = [];
  for (const q of all) {
    const t = clamp((Math.log10(q.pop) - 3) / 2.9), size = 10 + 34 * t ** 2.4, old = q.age >= 48;
    // The number with more people wins the place; a small one it would cover is left out.
    ctx.font = `${t > 0.75 ? 900 : t > 0.5 ? 700 : 500} ${size}px Inter Tight`;
    const x = MAP.x + q.x * MAP.k, y = MAP.y + q.y * MAP.k, s = String(Math.round(q.age));
    const hw = size * 0.6, hh = size * 0.4;
    if (taken.some((b) => Math.abs(b[0] - x) < b[2] + hw && Math.abs(b[1] - y) < b[3] + hh)) continue;
    taken.push([x, y, hw, hh]);
    ctx.fillStyle = old ? "#e0102f" : "#111"; ctx.fillText(s, x, y);
  }
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#111";
  ctx.font = "700 24px Inter Tight"; ctx.fillText(T.small, 88, 150);
  ctx.font = "900 122px Inter Tight"; ctx.letterSpacing = "-7px"; T.title.forEach((t, i) => ctx.fillText(t, 80, 322 + i * 112)); ctx.letterSpacing = "0px";
  ctx.fillRect(88, 500, 780, 6);
  ctx.font = "500 31px Inter Tight"; T.sub.forEach((t, i) => ctx.fillText(t, 88, 560 + i * 40));
  ctx.font = "900 76px Inter Tight"; ctx.fillText("44", 84, 770); ctx.fillStyle = "#e0102f"; ctx.fillText("48", 84, 860);
  ctx.fillStyle = "#111"; ctx.font = "500 23px Inter Tight"; ctx.fillText("Durchschnittsalter auf 13 mal 13 km", 200, 760); ctx.fillText("Rot: 48 Jahre und älter", 200, 850); ctx.fillText("Je größer die Zahl, desto mehr Menschen. Verdeckte Zahlen fehlen.", 88, 916);
  ctx.font = "400 16px Inter Tight"; ctx.fillText(T.source, 88, 1020);
}
