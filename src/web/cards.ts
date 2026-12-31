/**
 * Draws the cards of an episode (#333, #773; src/scene/cards.ts): the campaign map, drawn by the scenes' renderer
 * (drawFrame), and over it the card's page of the war book (src/kits/book/). Everything follows from the card and its second.
 */
import { Page } from "../kits/book/draw.ts";
import { pageAt, pageLook } from "../kits/book/pages.ts";
import { type Card, cardScene } from "../scene/cards.ts";
import { TILT } from "../scene/block-ground.ts";
import { momentOf, type Scene } from "../scene/model.ts";
import { type Assets, drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";
import { loadSceneFile, type Look } from "./scene-load.ts";

export interface LoadedCard {
  card: Card;
  scene: Scene;
  assets: Assets;
  /** The page and the map's picture, made at the first frame; `at`: the second the picture shows. */
  drawn?: { page: Page; map: HTMLCanvasElement; at: number | null };
}

/** The card's map: its scene on the campaign stage. */
export async function loadCard(card: Card, look: Look): Promise<LoadedCard> {
  const { file, script, seconds } = cardScene(card);
  const { scene, assets } = await loadSceneFile(file, script, null, look, seconds);
  return { card, scene, assets };
}

export function drawCard(ctx: CanvasRenderingContext2D, c: LoadedCard, t: number, W: number, H: number): void {
  if (Math.abs(W / H - 16 / 9) > 0.01) throw new Error(`a card is laid out for 16:9, not for ${W} × ${H}`);
  c.drawn ??= { page: new Page(pageLook(c.card), W, H), map: Object.assign(document.createElement("canvas"), { width: W, height: H }), at: null };
  const { card, drawn } = c;
  // A camera that stands still needs its map only once.
  const moving = card.camera.length > 1, second = moving ? t : 0;
  if (drawn.at !== second) {
    const { blocks } = c.assets;
    blocks.named = false;
    drawFrame(drawn.map.getContext("2d")!, c.assets, c.scene, momentOf(c.scene, second), Math.min(W, H) / UNITS);
    blocks.named = true;
    drawn.at = second;
  }
  // Where the camera goes to, in the picture as it is now.
  const { view } = momentOf(c.scene, second), to = card.camera[card.camera.length - 1]!.look, wide = view.mpu * 1280;
  const story = [0.5 + (to[0]! - view.x) / wide, 0.5 - ((to[1]! - view.y) * Math.sin(TILT)) / ((wide * 9) / 16)] as const;
  const { windows, burn } = pageAt(card, t, story);
  drawn.page.draw(ctx, drawn.map, windows, t, burn && burn.k > 0 ? { ...burn, leaves: true } : undefined);
}
/** Frees the page's memory on the graphics card. */
export const dropCard = (c: LoadedCard): void => c.drawn?.page.drop();
