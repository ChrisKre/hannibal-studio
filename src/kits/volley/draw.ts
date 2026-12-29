import type { Draw } from "../kit.ts";
import { type Shot, VOLLEY } from "./index.ts";

export const drawVolley: Draw<Shot[]> = (ctx, shots, { px, u }) => {
  for (const s of shots) drawShot(ctx, ...px(s.from), ...px(s.to), s.u, s.stuck, s.seed, u);
};

/** One arrow of a volley: in flight, lifted off its ground shadow by a high arc; then stuck slanting in the ground. */
function drawShot(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, f: number, stuck: number, seed: number, u: number): void {
  const len = 11 * u;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const arc = Math.min(160 * u, dist * 0.45);
  const at = (q: number): [number, number, number] => [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 4 * arc * q * (1 - q)];
  ctx.save();
  ctx.lineCap = "round";
  if (f < 1) {
    const [gx, gy, lift] = at(f);
    const [hx, hy, hl] = at(Math.min(1, f + 0.02));
    const ang = Math.atan2(hy - hl - (gy - lift), hx - gx);
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
    const g = Math.atan2(y1 - y0, x1 - x0);
    // The shadow on the ground, faint and blurred by height.
    ctx.strokeStyle = `rgba(20, 14, 6, ${(0.3 * (1 - lift / (arc + 1) * 0.6)).toFixed(3)})`;
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(gx - Math.cos(g) * len, gy - Math.sin(g) * len);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    const [x, y] = [gx, gy - lift];
    ctx.strokeStyle = "rgba(28, 20, 10, 0.95)";
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.moveTo(x - dx * len, y - dy * len);
    ctx.lineTo(x, y);
    ctx.stroke();
    // Fletching, pale.
    ctx.strokeStyle = "rgba(250, 244, 226, 0.85)";
    ctx.lineWidth = 1.1 * u;
    const [ex, ey] = [x - dx * len, y - dy * len];
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - dx * 3 * u - dy * s * 2.2 * u, ey - dy * 3 * u + dx * s * 2.2 * u);
      ctx.stroke();
    }
  } else {
    const alpha = Math.max(0, 1 - stuck / VOLLEY.stuck);
    if (alpha > 0.01) {
      // Stuck: a short shaft slanting back the way it came, its shadow on the ground.
      const g = Math.atan2(y1 - y0, x1 - x0) + Math.PI + (((seed * 0.618) % 1) - 0.5) * 0.5;
      const l = 6 * u;
      ctx.strokeStyle = `rgba(20, 14, 6, ${(0.3 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(g) * l * 1.3 + 2 * u, y1 + Math.sin(g) * l * 0.6 + 1.5 * u);
      ctx.stroke();
      ctx.strokeStyle = `rgba(28, 20, 10, ${(0.95 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(g) * l, y1 + Math.sin(g) * l - l * 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();
}
