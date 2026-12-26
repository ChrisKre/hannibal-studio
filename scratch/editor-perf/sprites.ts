/** Counters, labels and captions drawn once and kept as pictures (the prototype's overlay). Throw-away. */
import * as signs from "../web/signs.ts";
export { counterSize, scroll } from "../web/signs.ts";
type Ctx = CanvasRenderingContext2D;
const kept = new Map<string, { c: OffscreenCanvas; r: [number, number] }>();
export const made = { n: 0 };
function sprite(key: string, w: number, h: number, draw: (g: Ctx) => void) {
  let s = kept.get(key);
  if (!s) {
    const c = new OffscreenCanvas(Math.ceil(w), Math.ceil(h));
    const g = c.getContext("2d") as unknown as Ctx;
    g.translate(Math.ceil(w) / 2, Math.ceil(h) / 2);
    draw(g);
    kept.set(key, (s = { c, r: [Math.ceil(w) / 2, Math.ceil(h) / 2] }));
    made.n++;
    if (kept.size > 600) kept.delete(kept.keys().next().value!);
  }
  return s;
}
export const counter: typeof signs.counter = (ctx, x, y, s, side, kind, style, o = {}) => {
  if ((o.alpha ?? 1) <= 0.003) return;
  const size = Math.max(4, Math.round(s));
  const crack = Math.round((o.crack ?? 0) * 40) / 40;
  const p = sprite(`${size} ${side.fill} ${kind} ${style} ${o.seed} ${crack}`, size * 2, size * 2, (g) => signs.counter(g, 0, 0, size, side, kind, style, { ...o, alpha: 1, turn: 0, crack }));
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  if (o.turn) ctx.rotate(o.turn);
  ctx.scale(s / size, s / size);
  ctx.drawImage(p.c, -p.r[0], -p.r[1]);
  ctx.restore();
};
export const label: typeof signs.label = (ctx, th, text, x, y, u, ...more) => {
  const p = sprite(`l ${text} ${u} ${more}`, text.length * 14 * u + 60 * u, 60 * u, (g) => signs.label(g, th, text, 0, 0, u, ...more));
  ctx.drawImage(p.c, x - p.r[0], y - p.r[1]);
};
export const caption: typeof signs.caption = (ctx, th, text, x, y, u) => {
  const p = sprite(`c ${text} ${u}`, text.length * 12 * u + 120 * u, 100 * u, (g) => signs.caption(g, th, text, 0, 0, u));
  ctx.drawImage(p.c, x - p.r[0], y - p.r[1]);
};
