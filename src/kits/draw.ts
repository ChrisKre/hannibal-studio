/** How the effects drawn over the map are drawn, by their list (src/kits/index.ts); the others stand on the ground (ground.ts). For the page only. */
import { drawArrow } from "./arrow/draw.ts";
import { drawFog } from "./fog/draw.ts";
import { drawHighlight } from "./highlight/draw.ts";
import { KITS } from "./index.ts";
import type { Draw, Pen } from "./kit.ts";
import { drawStrike } from "./strike/draw.ts";
import { drawVolley } from "./volley/draw.ts";

const DRAW: Record<string, Draw<any>> = {
  fog: drawFog,
  flashes: drawStrike,
  arrows: drawArrow,
  highlights: drawHighlight,
  volleys: drawVolley,
};

/** Every effect that shows, in the collection's order; each starts with a canvas as the engine left it. */
export function drawKits(ctx: CanvasRenderingContext2D, effects: Record<string, unknown[]>, pen: Pen): void {
  for (const { list } of KITS) {
    const draw = DRAW[list];
    if (draw) for (const now of effects[list] ?? []) {
      ctx.save();
      draw(ctx, now, pen);
      ctx.restore();
    }
  }
}
