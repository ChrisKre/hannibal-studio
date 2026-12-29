import type { Draw } from "../kit.ts";
import type { ArrowNow } from "./index.ts";

/** An arrow that arcs over the ground, so that it does not read as a way marched. It grows from its start. */
export const drawArrow: Draw<ArrowNow> = (ctx, now, { px, u, halo, ink }) => {
  const [[x0, y0], [xe, ye]] = [px(now.from), px(now.to)];
  const len = Math.hypot(xe - x0, ye - y0);
  // The control point lifts the middle by a fifth of the length, on the upper side of the picture.
  let [nx, ny] = [-(ye - y0) / len, (xe - x0) / len];
  if (ny > 0) [nx, ny] = [-nx, -ny];
  const [cx, cy] = [(x0 + xe) / 2 + nx * len * 0.2, (y0 + ye) / 2 + ny * len * 0.2];
  // The first part of the curve, up to `grow` (de Casteljau).
  const g = now.grow;
  const [qx, qy] = [x0 + (cx - x0) * g, y0 + (cy - y0) * g];
  const [x1, y1] = [(1 - g) ** 2 * x0 + 2 * (1 - g) * g * cx + g * g * xe, (1 - g) ** 2 * y0 + 2 * (1 - g) * g * cy + g * g * ye];
  const ang = Math.atan2(y1 - qy, x1 - qx);
  const head = 12 * u;
  for (const [style, width] of [[halo, 6.5], [ink, 3]] as const) {
    ctx.strokeStyle = style;
    ctx.fillStyle = style;
    ctx.lineWidth = width * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(qx, qy, x1 - Math.cos(ang) * head * 0.6, y1 - Math.sin(ang) * head * 0.6);
    ctx.stroke();
    const grow = width > 4 ? 1.5 * u : 0;
    ctx.beginPath();
    ctx.moveTo(x1 + Math.cos(ang) * grow, y1 + Math.sin(ang) * grow);
    ctx.lineTo(x1 - Math.cos(ang - 0.42) * (head + grow), y1 - Math.sin(ang - 0.42) * (head + grow));
    ctx.lineTo(x1 - Math.cos(ang + 0.42) * (head + grow), y1 - Math.sin(ang + 0.42) * (head + grow));
    ctx.closePath();
    ctx.fill();
  }
};
