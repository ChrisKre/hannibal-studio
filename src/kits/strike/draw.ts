import type { Draw } from "../kit.ts";
import type { FlashNow } from "./index.ts";

/**
 * A strike (#220): a hot core that flares and dies in the first third, short rays, and a ring that
 * widens to 34 units with a dark edge so it reads on light ground. `age` runs 0 to 1. From the second alone.
 */
export const drawStrike: Draw<FlashNow> = (ctx, { at, age }, { px, u }) => {
  const [x, y] = px(at);
  ctx.save();
  const core = Math.max(0, 1 - age / 0.35);
  if (core > 0) {
    const r = (10 + 14 * (1 - core)) * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 252, 235, ${core.toFixed(3)})`);
    g.addColorStop(0.35, `rgba(255, 196, 90, ${(0.85 * core).toFixed(3)})`);
    g.addColorStop(1, "rgba(200, 80, 20, 0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.globalCompositeOperation = "source-over";
    // Eight short rays.
    ctx.strokeStyle = `rgba(255, 240, 200, ${core.toFixed(3)})`;
    ctx.lineWidth = 2 * u;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      const [r0, r1] = [(7 + 10 * (1 - core)) * u, (14 + 16 * (1 - core)) * u];
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.stroke();
    }
  }
  const ring = (8 + 26 * age) * u;
  ctx.globalAlpha = 1 - age;
  ctx.beginPath();
  ctx.arc(x, y, ring, 0, 2 * Math.PI);
  ctx.strokeStyle = "rgba(40, 18, 6, 0.8)";
  ctx.lineWidth = (5.5 - 3 * age) * u;
  ctx.stroke();
  ctx.strokeStyle = "#fff4d6";
  ctx.lineWidth = (3.2 - 1.8 * age) * u;
  ctx.stroke();
  ctx.restore();
};
