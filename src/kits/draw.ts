/** How each effect of the collection is drawn, by its list (src/kits/index.ts). For the page only. */
import { drawArrow } from "./arrow/draw.ts";
import { drawHighlight } from "./highlight/draw.ts";
import { KITS } from "./index.ts";
import type { Draw, Pen } from "./kit.ts";
import { drawStrike } from "./strike/draw.ts";

const DRAW: Record<string, Draw<any>> = {
  flashes: drawStrike,
  arrows: drawArrow,
  highlights: drawHighlight,
};

/** Every effect that shows, in the collection's order; each starts with a canvas as the engine left it. */
export function drawKits(ctx: CanvasRenderingContext2D, effects: Record<string, unknown[]>, pen: Pen): void {
  for (const { list } of KITS)
    for (const now of effects[list] ?? []) {
      ctx.save();
      DRAW[list]!(ctx, now, pen);
      ctx.restore();
    }
}
