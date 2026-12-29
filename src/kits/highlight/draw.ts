import type { Draw } from "../kit.ts";
import type { HighlightNow } from "./index.ts";

/** A highlight along a line in picture units: drawn up to `grow` of its length, a soft wide glow under a bright core. */
export const drawHighlight: Draw<HighlightNow> = (ctx, { points, grow, alpha }, { px, u, t }) => {
  const pts = points.map(px);
  if (pts.length < 2 || grow <= 0 || alpha <= 0) return;
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const end = lens[lens.length - 1]! * Math.min(1, grow);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0]![0], pts[0]![1]);
    for (let i = 1; i < pts.length; i++) {
      if (lens[i]! <= end) { ctx.lineTo(pts[i]![0], pts[i]![1]); continue; }
      const f = (end - lens[i - 1]!) / (lens[i]! - lens[i - 1]! || 1);
      ctx.lineTo(pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * f, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * f);
      break;
    }
  };
  // Once it has run its length it breathes slowly, about every two seconds.
  const breathe = grow >= 1 ? 0.8 + 0.2 * Math.sin(t * 3.1) : 1;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = "screen";
  for (const [w, a, blur] of [[20, 0.22, 16], [9, 0.3, 6], [3, 0.55, 2]] as const) {
    ctx.strokeStyle = `rgba(240, 190, 90, ${(a * alpha * breathe).toFixed(3)})`;
    ctx.lineWidth = w * u;
    ctx.shadowColor = `rgba(255, 210, 120, ${(0.8 * alpha).toFixed(3)})`;
    ctx.shadowBlur = blur * u;
    path();
    ctx.stroke();
  }
  ctx.restore();
};
