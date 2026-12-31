/**
 * Dive D (#975, #978; a trial): a scene opens on its own spot in the picture of the scene before it, with a soft, ragged edge, and
 * grows until it fills the picture, while the map below blurs. Both pictures are drawn as they are, then the close one is
 * moved and scaled so that its land lies on the same land of the far one. The numbers are those of the lab's trial (docs/lab/dive.md).
 */
import type { Opening } from "../film/cut.ts";
import { forward, inverse, type Projection } from "../geo/projection.ts";
import { momentOf, type Pair, type Scene } from "../scene/model.ts";
import { type Assets, drawFrame } from "./frame.ts";
import { credit } from "./ground.ts";

type Drawn = { scene: Scene; assets: Assets };
type Ctx = CanvasRenderingContext2D;

const smooth = (v: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const spot = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j];
  const [u, v] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)];
  return (spot(i, j) * (1 - u) + spot(i + 1, j) * u) * (1 - v) + (spot(i, j + 1) * (1 - u) + spot(i + 1, j + 1) * u) * v;
}
const cloud = (x: number, y: number) => 0.5 * noise(x, y) + 0.27 * noise(x * 2.1, y * 2.1) + 0.15 * noise(x * 4.3, y * 4.3) + 0.08 * noise(x * 9, y * 9);

/** How far the opening has come at a share `k` of its time: the blur below, the spot's half size (1: the ellipse that touches the close picture's edges), and how far the close picture has slid to where it stays. */
export function openingAt(k: number): { blur: number; dim: number; size: number; slide: number; seam: number } {
  return {
    blur: smooth(k, 0, 0.53),
    dim: 0.18 * smooth(k, 0, 0.68),
    // First over its own land, then over the whole picture.
    size: smooth(k, -0.03, 0.37) + 1.5 * smooth(k, 0.58, 1),
    slide: smooth(k, 0.16, 0.84),
    seam: 1 - smooth(k, 0.58, 1),
  };
}

let sheets: { near: Ctx; mask: Ctx } | null = null;
/** Two canvases, kept: the close picture in the film's size, its mask in layout units. */
function sheetsOf(w: number, h: number, u: number): { near: Ctx; mask: Ctx } {
  const of = (cw: number, ch: number, was?: Ctx): Ctx => {
    if (was?.canvas.width === cw && was.canvas.height === ch) return was;
    const c = document.createElement("canvas");
    [c.width, c.height] = [cw, ch];
    return c.getContext("2d", { willReadFrequently: true })!;
  };
  return (sheets = { near: of(w, h, sheets?.near), mask: of(Math.round(w / u), Math.round(h / u), sheets?.mask) });
}

/** Second `t` of the opening `o`, drawn from both scenes. `u`: pixels a layout unit. */
export function drawSpot(ctx: Ctx, far: Drawn, near: Drawn, o: Opening, t: number, u: number): void {
  const [w, h] = [ctx.canvas.width, ctx.canvas.height];
  const now = openingAt((t - o.at) / o.seconds);
  const { near: sheet, mask } = sheetsOf(w, h, u);
  const from = (near.assets.stage as unknown as { projection: Projection }).projection, to = (far.assets.stage as unknown as { projection: Projection }).projection;
  const across = (p: Pair): Pair => forward(to, ...inverse(from, p[0], p[1]));

  const [a, b] = [far.assets.blocks, near.assets.blocks];
  [a.credited, b.credited] = [false, false];
  // The far picture first, plain; then itself again, blurred.
  drawFrame(ctx, far.assets, far.scene, momentOf(far.scene, t), u);
  sheet.globalCompositeOperation = "copy";
  sheet.filter = `blur(${12 * now.blur * u}px) brightness(${1 - now.dim})`;
  sheet.drawImage(ctx.canvas, 0, 0);
  sheet.filter = "none";
  ctx.globalCompositeOperation = "copy";
  ctx.drawImage(sheet.canvas, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  sheet.globalCompositeOperation = "source-over";
  sheet.clearRect(0, 0, w, h);
  drawFrame(sheet, near.assets, near.scene, momentOf(near.scene, t), u);
  b.credited = true;

  // Where the close picture lies in the far one: its scale from ten kilometres of land, its place from the spot.
  const [x0, y0] = b.px(o.on), [x1] = b.px([o.on[0] + 10000, o.on[1]]);
  const [p0, p1] = [a.px(across(o.on)), a.px(across([o.on[0] + 10000, o.on[1]]))];
  const over = o.over ? a.px(o.over) : p0;
  // It begins where the far map draws the spot, and ends as the picture the film goes on with.
  const s = Math.exp(Math.log((p1[0] - p0[0]) / (x1 - x0)) * (1 - smooth(now.slide, 0.5, 1)));
  const [cx, cy] = [over[0] + (x0 - over[0]) * now.slide, over[1] + (y0 - over[1]) * now.slide];
  const [x, y] = [cx - x0 * s, cy - y0 * s];

  // The mask, in layout units. The raggedness belongs to the land and grows with it.
  const [mw, mh] = [mask.canvas.width, mask.canvas.height];
  const [hx, hy] = [(mw / 2) * s, (mh / 2) * s];
  const k = Math.min(1, now.size), soft = 0.36 * Math.max(0.05, k);
  const [mx, my] = [cx / u + (x / u + hx - cx / u) * k, cy / u + (y / u + hy - cy / u) * k];
  const d = mask.createImageData(mw, mh);
  for (let j = 0, q = 3; j < mh; j++)
    for (let i = 0; i < mw; i++, q += 4) {
      const [ax, ay] = [(i - mx) / hx, (j - my) / hy];
      if (Math.abs(ax) > now.size + 0.35 || Math.abs(ay) > now.size + 0.35) continue;
      const [px, py] = [(i - x / u) / s, (j - y / u) / s];
      const rag = (cloud(px / 99, py / 99) - 0.5) * 0.42 + (cloud(px / 20 + 50, py / 20) - 0.5) * 0.2;
      const e = Math.hypot(ax, ay) + rag * Math.min(1, now.size * 1.6);
      d.data[q] = 255 * smooth(now.size - e, 0, soft);
    }
  mask.putImageData(d, 0, 0);
  // The close picture, cut out by the mask with its soft edge, over the far one, with a soft dark seam that lifts it off the blurred land.
  sheet.globalCompositeOperation = "copy";
  sheet.setTransform(s, 0, 0, s, x, y);
  sheet.drawImage(sheet.canvas, 0, 0);
  sheet.setTransform(1, 0, 0, 1, 0, 0);
  sheet.globalCompositeOperation = "destination-in";
  sheet.drawImage(mask.canvas, 0, 0, w, h);
  sheet.globalCompositeOperation = "source-over";
  ctx.save();
  ctx.shadowColor = `rgba(12, 14, 8, ${0.4 * now.seam})`;
  ctx.shadowBlur = 24 * u * now.seam;
  ctx.drawImage(sheet.canvas, 0, 0);
  ctx.restore();
  credit(ctx, u);
}
