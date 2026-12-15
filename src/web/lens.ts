/**
 * The evidence lens on a page (#307): over a drawn frame, the picture greys and each thing the lens knows
 * (src/scene/lens.ts) is outlined in the colour of how sure it is. A click finds the thing under the pointer. Pages
 * only: the film's frame (frame.ts, render.ts) never draws it.
 */
import type { View } from "../scene/model.ts";
import { type LensItem, SURE, SURE_COLOUR, SURE_WORD } from "../scene/lens.ts";
import { projector } from "./frame.ts";

type Ctx = CanvasRenderingContext2D;

/** Screen points of an item, in canvas pixels. */
function pointsOf(it: LensItem, view: View, W: number, H: number, scale: number): [number, number][] {
  if (!it.shape) return [];
  if ("screen" in it.shape) return [[it.shape.screen[0] * W, it.shape.screen[1] * H]];
  const P = projector(view, W, H, scale);
  return it.shape.ground.map(([x, y]) => [P.x(x), P.y(y)]);
}

/** Greys the frame and outlines every item in its colour; the selected one is drawn thicker. */
export function drawLens(ctx: Ctx, items: LensItem[], view: View, scale: number, selected?: string): void {
  const { width: W, height: H } = ctx.canvas;
  ctx.save();
  ctx.globalCompositeOperation = "saturation";
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "rgba(20,14,10,0.35)";
  ctx.fillRect(0, 0, W, H);
  const u = scale;
  for (const it of items) {
    const pts = pointsOf(it, view, W, H, scale);
    if (!pts.length) continue;
    const on = it.id === selected;
    ctx.strokeStyle = ctx.fillStyle = SURE_COLOUR[it.sure];
    ctx.lineWidth = (on ? 5 : 2.5) * u;
    ctx.globalAlpha = on ? 1 : 0.9;
    if (it.shape && "line" in it.shape && it.shape.line) {
      ctx.lineJoin = ctx.lineCap = "round";
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    } else {
      for (const [x, y] of pts) {
        ctx.beginPath();
        ctx.arc(x, y, (on ? 13 : 10) * u, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  // The key, bottom left.
  ctx.globalAlpha = 1;
  ctx.font = `${13 * u}px system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  let x = 14 * u;
  const y = H - 18 * u;
  SURE.forEach((s) => {
    ctx.fillStyle = SURE_COLOUR[s];
    ctx.beginPath();
    ctx.arc(x + 6 * u, y, 6 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4ead8";
    ctx.fillText(SURE_WORD[s], x + 16 * u, y);
    x += 16 * u + ctx.measureText(SURE_WORD[s]).width + 18 * u;
  });
  ctx.restore();
}

/** The item nearest to a point of the canvas (pixels), within `reach` pixels; lines count by their nearest segment. */
export function hitLens(items: LensItem[], view: View, W: number, H: number, scale: number, x: number, y: number, reach = 22 * scale): LensItem | undefined {
  let best: { it: LensItem; d: number } | undefined;
  const seg = (ax: number, ay: number, bx: number, by: number) => {
    const [dx, dy] = [bx - ax, by - ay];
    const k = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
    return Math.hypot(x - ax - k * dx, y - ay - k * dy);
  };
  for (const it of items) {
    const pts = pointsOf(it, view, W, H, scale);
    let d = Infinity;
    if (it.shape && "line" in it.shape && it.shape.line) for (let i = 1; i < pts.length; i++) d = Math.min(d, seg(...pts[i - 1]!, ...pts[i]!));
    else for (const [px, py] of pts) d = Math.min(d, Math.hypot(x - px, y - py));
    // Marks win over lines under them: a line must be clearly nearer.
    if (it.shape && "line" in it.shape && it.shape.line) d += 4 * scale;
    if (d <= reach && (!best || d < best.d)) best = { it, d };
  }
  return best?.it;
}
