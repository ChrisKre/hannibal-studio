import { COLOURS } from "../../scene/settings.ts";
import { fbm } from "../../web/ground-shapes.ts";
import type { Draw } from "../kit.ts";
import type { PlanNow } from "./index.ts";

/** Skin, burnt edge and ink as on the pages of the book (src/kits/book/shader.ts SKIN); widths in layout units. */
const [SKIN, BURNT, SHADE] = ["226,196,140", "42,22,11", "12,8,5"];
const [BODY, HEAD, LONG] = [17, 44, 38];
type P = [number, number];

/** It lies on the land, so its torn edge stays where it is while it grows and while the camera moves. */
export const drawPlan: Draw<PlanNow> = (ctx, now, { px, u, night = 0 }) => {
  if (now.line.length < 2) return;
  // Hills shake a line that follows every one of them: it takes the middle of its neighbours.
  const raw = now.line.map(px);
  const p = raw.map((_, i): P => {
    const r = Math.min(6, i, raw.length - 1 - i);
    const w = raw.slice(i - r, i + r + 1);
    return [w.reduce((s, q) => s + q[0], 0) / w.length, w.reduce((s, q) => s + q[1], 0) / w.length];
  });
  const far = [0];
  for (let i = 1; i < p.length; i++) far.push(far[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  const all = far.at(-1)!;
  // A short strip has a small head, so that it grows out of nothing.
  const k = Math.min(1, all / (2.2 * LONG * u));
  const neck = all - LONG * u * k;
  const at = (s: number): P => {
    let i = 1;
    while (i < p.length - 1 && far[i]! < s) i++;
    const f = Math.min(1, Math.max(0, (s - far[i - 1]!) / (far[i]! - far[i - 1]! || 1)));
    return [p[i - 1]![0] + (p[i]![0] - p[i - 1]![0]) * f, p[i - 1]![1] + (p[i]![1] - p[i - 1]![1]) * f];
  };
  const [tip, base] = [p.at(-1)!, at(neck)];
  const l = Math.hypot(tip[0] - base[0], tip[1] - base[1]) || 1;
  const [dx, dy] = [(tip[0] - base[0]) / l, (tip[1] - base[1]) / l];
  const body = p.map((q, i) => ({ q, s: far[i]!, on: now.line[i]! })).filter((x) => x.s <= neck);
  const shape = (more: number): void => {
    const side = (d: 1 | -1): P[] => body.map(({ q, s, on }, i) => {
      const [a, b] = [p[Math.max(0, i - 2)]!, p[Math.min(p.length - 1, i + 2)]!];
      const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const torn = 3.4 * (fbm(on[0], on[1], 420, 500 + d) - 0.5) + 2.2 * (fbm(on[0], on[1], 130, 510 + d) - 0.5);
      const half = (0.5 * BODY * k * Math.min(1, 0.45 + s / (70 * u)) + torn * k + more) * u;
      return [q[0] - ((b[1] - a[1]) / m) * half * d, q[1] + ((b[0] - a[0]) / m) * half * d];
    });
    const wing = (d: 1 | -1): P => {
      const [h, back] = [(0.5 * HEAD * k + 1.3 * more) * u * d, (5 * k + 0.8 * more) * u];
      return [base[0] - dy * h - dx * back, base[1] + dx * h - dy * back];
    };
    ctx.beginPath();
    for (const q of [...side(1), wing(1), [tip[0] + dx * 1.8 * more * u, tip[1] + dy * 1.8 * more * u] as P, wing(-1), ...side(-1).reverse()]) ctx.lineTo(...q);
    ctx.closePath();
  };
  ctx.globalAlpha = now.alpha;
  ctx.lineJoin = "round";
  const dim = 1 - 0.3 * night;
  const tone = (c: string, a: number) => `rgba(${c.split(",").map((v) => Math.round(+v * dim)).join()},${a})`;
  for (const [more, colour] of [[5, tone(SHADE, 0.22)], [2.6, tone(SHADE, 0.35)], [1.5, tone(BURNT, 0.95)], [0, tone("150,104,58", 1)], [-1.2, tone(SKIN, 1)]] as const) {
    ctx.fillStyle = colour;
    shape(more);
    ctx.fill();
  }
  // The dashes of a plan, counted from the start, so that they stand still while the strip grows.
  ctx.strokeStyle = COLOURS[now.side]!.top;
  ctx.lineWidth = 5.5 * u * k;
  ctx.setLineDash([17 * u, 10 * u]);
  ctx.beginPath();
  for (const { q } of body) ctx.lineTo(...q);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLOURS[now.side]!.top;
  ctx.beginPath();
  for (const [a, b] of [[0.82, 0], [0.12, 0.27], [0.12, -0.27]] as const) ctx.lineTo(base[0] + dx * a * l - dy * b * HEAD * u * k, base[1] + dy * a * l + dx * b * HEAD * u * k);
  ctx.closePath();
  ctx.fill();
};
