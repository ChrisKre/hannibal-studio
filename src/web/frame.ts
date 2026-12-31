/**
 * One frame of a scene, drawn from its moment alone (src/scene/model.ts). The editor, the preview page, the stills and
 * the film all call `drawFrame`. Nothing here reads a clock or keeps state between frames, except caches of things that
 * follow from the stage and the scene file.
 *
 * Layout is 720 units on the short side; `scale` is pixels per unit.
 */
import { type Moment, momentOf, type Scene, type Troops, type View } from "../scene/model.ts";
import type { BlockView } from "./block-view.ts";
import type { Stage } from "./ground.ts";
import { before, drawLeaf, leafNow } from "./leaves.ts";

export interface Assets {
  stage: Stage;
  /** The stage's picture in the block style (block-view.ts). */
  blocks: BlockView;
  /** This rung all through, whatever the time track says. */
  light?: Moment["light"]["rung"];
  /** Troops in this look all through, whatever the scene says. A campaign map has blocks and men, no mass. */
  troops?: Troops;
}

/** Draws the moment. `view` is the scene's camera unless the preview's or the editor's free camera replaces it. */
export function drawFrame(ctx: CanvasRenderingContext2D, a: Assets, scene: Scene, m: Moment, scale: number, view: View = m.view): void {
  const light = a.light ? { ...m.light, rung: a.light, next: a.light, mix: 0 } : m.light;
  const troops = a.troops && !(a.blocks.map && a.troops === "mass") ? a.troops : m.troops;
  const leaf = leafNow(m);
  const more = ` ${a.light ?? ""} ${a.troops ?? ""}`;
  if (leaf?.leaf.page === "turn") before(a.blocks, scene, leaf, ctx.canvas.width, ctx.canvas.height, more, (c) => drawFrame(c, a, scene, momentOf(scene, leaf.from - 0.001), scale));
  a.blocks.draw(ctx, scene, { ...m, light, troops }, scale, view);
  if (leaf) drawLeaf(ctx, a.blocks, scene, leaf, more);
}
