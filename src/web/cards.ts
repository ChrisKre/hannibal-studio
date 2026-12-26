/**
 * Draws the cards of an episode (#333, src/scene/cards.ts): the campaign map under the card, drawn by the scenes'
 * renderer (drawFrame), and the card's words on top in the theme's letters: Cinzel in the realms' gold for the names,
 * a caption plate for chapters (a sheet in the painted look). Everything follows from the card and its second; the layout is 1280 × 720 units.
 */
import { type Card, cardScene, END_WORDS, wordsIn } from "../scene/cards.ts";
import { momentOf, type Scene } from "../scene/model.ts";
import { type Assets, drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";
import { loadSceneFile } from "./scene-load.ts";
import { sheet, widthOf, write } from "./signs.ts";
import { HANNIBAL, type Look, type Theme } from "./theme.ts";

type Ctx = CanvasRenderingContext2D;
export interface LoadedCard {
  card: Card;
  scene: Scene;
  assets: Assets;
  theme: Theme;
}

/** The card's map: its scene on the campaign stage, painted. */
export async function loadCard(card: Card, look: Look): Promise<LoadedCard> {
  const { file, script, seconds } = cardScene(card);
  const { scene, assets } = await loadSceneFile(file, script, null, look.look === "fresco" ? { ...look, look: "painted" } : look, seconds);
  return { card, scene, assets, theme: assets.painted?.theme ?? HANNIBAL };
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const v = clamp(x);
  return v * v * (3 - 2 * v);
};

/** Gold letters: the realms' metal from light to dark down the letters, a dark soft shadow under them. */
function gold(ctx: Ctx, th: Theme, text: string, x: number, y: number, size: number, spacing: number, alpha: number, align: "left" | "center" = "center"): number {
  const [light, mid, dark] = th.realms?.names ?? ["#fbe7a6", "#d6a740", "#8f6418"];
  const font = `700 ${size}px ${th.fonts.names}`;
  ctx.save();
  ctx.globalAlpha = alpha;
  // The shadow first, in a dark ink, then the metal over it.
  const w = write(ctx, text, x, y, font, "rgba(20, 12, 4, 0.9)", { align, spacing, shadow: true });
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  g.addColorStop(0, light);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, dark);
  write(ctx, text, x, y, font, g as unknown as string, { align, spacing });
  ctx.restore();
  return w;
}

/** What words stand on: the block style's dark plate with its bronze line, the painted look's sheet. */
function board(ctx: Ctx, c: LoadedCard, x: number, y: number, w: number, h: number, u: number, seed: number): void {
  if (c.assets.blocks) c.assets.blocks.plate(ctx, x, y, w, h, u);
  else sheet(ctx, c.theme, x, y, w, h, u, seed);
}
const inkOf = (c: LoadedCard) => (c.assets.blocks ? c.assets.blocks.ink : c.theme.sheet.ink);

/** Cream words with a dark shadow: the small lines over and under the gold. */
function cream(ctx: Ctx, th: Theme, text: string, x: number, y: number, size: number, alpha: number, align: "left" | "center" = "center", face = th.fonts.captions, weight = 500): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  write(ctx, text, x, y, `${weight} ${size}px ${face}`, th.fonts.cream, { align, shadow: true, spacing: size * 0.06 });
  ctx.restore();
}

/** A thin gold rule that draws itself out from its middle (f 0 to 1). */
function rule(ctx: Ctx, th: Theme, cx: number, y: number, half: number, f: number, u: number, alpha: number): void {
  if (f <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = th.realms?.edge ?? "#f0c95e";
  ctx.lineWidth = 1.6 * u;
  ctx.shadowColor = "rgba(20, 12, 4, 0.8)";
  ctx.shadowBlur = 4 * u;
  ctx.beginPath();
  ctx.moveTo(cx - half * f, y);
  ctx.lineTo(cx + half * f, y);
  ctx.stroke();
  ctx.restore();
}

/** A soft dark veil over the map behind the words, so gold reads on any ground. */
function veil(ctx: Ctx, W: number, H: number, cx: number, cy: number, r: number, alpha: number): void {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(12, 8, 4, ${0.55 * alpha})`);
  g.addColorStop(1, "rgba(12, 8, 4, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export function drawCard(ctx: Ctx, c: LoadedCard, t: number, W: number, H: number): void {
  const u = Math.min(W, H) / UNITS;
  const blocks = c.assets.blocks;
  // Large letters over the whole map need it quiet; a chapter's plate covers only its corner.
  if (blocks) blocks.named = c.card.kind === "chapter";
  drawFrame(ctx, c.assets, c.scene, momentOf(c.scene, t), u);
  if (blocks) blocks.named = true;
  const { card, theme: th } = c;
  const f = wordsIn(card, t);
  const [cx, cy] = [W / 2, H / 2];
  if (card.kind === "intro") {
    veil(ctx, W, H, cx, cy, 520 * u, f);
    if (card.take === "a") {
      // The letters close up as they arrive; the rule draws under them.
      gold(ctx, th, card.main, cx, cy - 10 * u, 92 * u, (6 + 40 * (1 - f)) * u, f);
      rule(ctx, th, cx, cy + 52 * u, 230, ease((t - 1.6) / 1.4), u, 1);
      cream(ctx, th, card.under ?? "", cx, cy + 84 * u, 24 * u, ease((t - 2.4) / 1));
    } else if (card.take === "b") {
      // A sheet unrolls from the middle; the name stands on it in ink-dark gold.
      const open = ease((t - 0.6) / 1.2);
      const [w, h] = [560 * u * open, 190 * u];
      if (open > 0.02) board(ctx, c, cx - w / 2, cy - h / 2, w, h, u, 21);
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - w / 2, 0, w, H);
      ctx.clip();
      write(ctx, card.main, cx, cy - 18 * u, `700 ${80 * u}px ${th.fonts.names}`, inkOf(c), { spacing: 8 * u });
      write(ctx, card.under ?? "", cx, cy + 50 * u, `500 ${22 * u}px ${th.fonts.captions}`, inkOf(c), { spacing: 1.2 * u });
      ctx.restore();
    } else {
      // The rule draws first, then the name rises letter by letter above it in the golden light.
      rule(ctx, th, cx, cy + 40 * u, 300, ease((t - 0.3) / 1.2), u, 1);
      const letters = [...card.main];
      const font = `700 ${96 * u}px ${th.fonts.names}`;
      const sp = 10 * u;
      let x = cx - widthOf(ctx, card.main, font, sp) / 2;
      letters.forEach((ch, i) => {
        const a = ease((t - 1.1 - i * 0.12) / 0.6);
        gold(ctx, th, ch, x, cy - 20 * u + 18 * u * (1 - a), 96 * u, 0, a, "left");
        x += widthOf(ctx, ch, font) + sp;
      });
      cream(ctx, th, card.under ?? "", cx, cy + 78 * u, 24 * u, ease((t - 2.6) / 1));
    }
    return;
  }
  if (card.kind === "title") {
    veil(ctx, W, H, cx, cy, 560 * u, f);
    cream(ctx, th, (card.over ?? "").toUpperCase(), cx, cy - 64 * u, 26 * u, f, "center", th.fonts.names, 700);
    rule(ctx, th, cx, cy - 36 * u, 120, f, u, f);
    gold(ctx, th, card.main.toUpperCase(), cx, cy + 14 * u, 64 * u, 3 * u, f);
    return;
  }
  if (card.kind === "chapter") {
    // A sheet in the lower left third, the chapter's number over its title.
    const font = `700 ${34 * u}px ${th.fonts.names}`;
    const w = Math.max(300 * u, widthOf(ctx, card.main.toUpperCase(), font, 2 * u) + 70 * u);
    const [x, y, h] = [80 * u - 30 * u * (1 - f), 470 * u, 120 * u];
    ctx.save();
    ctx.globalAlpha = f;
    board(ctx, c, x, y, w, h, u, 31);
    write(ctx, (card.over ?? "").toUpperCase(), x + 35 * u, y + 36 * u, `500 ${20 * u}px ${th.fonts.captions}`, inkOf(c), { align: "left", spacing: 2 * u });
    write(ctx, card.main.toUpperCase(), x + 35 * u, y + 78 * u, font, inkOf(c), { align: "left", spacing: 2 * u });
    ctx.restore();
    return;
  }
  // The end screen: the words in the upper left (END_WORDS), nothing in the boxes YouTube's elements take.
  const [bx, by, bw] = END_WORDS.map((v) => v * u) as [number, number, number, number];
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, bx + bw, 0);
  g.addColorStop(0, `rgba(12, 8, 4, ${0.5 * f})`);
  g.addColorStop(1, "rgba(12, 8, 4, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, bx + bw, H);
  ctx.restore();
  cream(ctx, th, (card.over ?? "").toUpperCase(), bx, by + 30 * u, 24 * u, f, "left", th.fonts.names, 700);
  // A long title gets smaller letters rather than reach into the video boxes.
  const title = card.main.toUpperCase();
  const size = Math.min(52 * u, (52 * u * bw) / widthOf(ctx, title, `700 ${52 * u}px ${th.fonts.names}`, 2 * u));
  gold(ctx, th, title, bx, by + 100 * u, size, 2 * u, f, "left");
  if (card.under) cream(ctx, th, card.under, bx, by + 160 * u, 26 * u, f, "left");
  rule(ctx, th, bx + 160 * u, by + 196 * u, 160, ease((t - 1.5) / 1.5), u, f);
}
