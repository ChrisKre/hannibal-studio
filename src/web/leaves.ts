/**
 * Draws the pages of the war book inside a scene (scene list `leaves`; src/kits/book/): the map turns into the page and the page
 * into the map again. A page is laid out for 16:9 and stands in the middle of any other picture. It follows from the scene and its
 * second; what is kept here only saves drawing the same thing again.
 */
import { COMMANDERS } from "../kits/banner/index.ts";
import { Page, type Passage } from "../kits/book/draw.ts";
import { type Leaf, type LeafNow, wayOf } from "../kits/book/index.ts";
import { clockOf, leafAt, leafLook } from "../kits/book/leaves.ts";
import type { Moment, Scene } from "../scene/model.ts";
import { COLOURS } from "../scene/settings.ts";
import type { BlockView } from "./block-view.ts";

interface Kept {
  key: string;
  page: Page;
  before?: HTMLCanvasElement;
}
/** What each stage's view has ready: the last pages shown, at most two. */
const kept = new WeakMap<BlockView, Kept[]>();
const faces = new Map<string, HTMLCanvasElement>();
const sheet = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** Loads the portraits of a scene's pages. Who has none is shown by the shield of their side. */
export async function loadFaces(pages: readonly Leaf[]): Promise<void> {
  await Promise.all(pages.flatMap((x) => x.who ?? []).filter((who) => COMMANDERS[who]?.from && !faces.has(who)).map(async (who) => {
    const i = new Image();
    i.src = `/portraits/${who}-face.webp`;
    await i.decode().catch(() => { throw new Error(`the face data/portraits/${who}-face.webp does not load`); });
    // Before the dark cloth of their side, lit from the upper left.
    const c = sheet(720, 720), x = c.getContext("2d")!, { top, side } = COLOURS[COMMANDERS[who]!.side]!;
    const g = x.createRadialGradient(240, 200, 40, 360, 380, 560);
    for (const [k, v] of [[0, top], [0.45, side], [1, "#0d0a0c"]] as const) g.addColorStop(k, v);
    x.fillStyle = g;
    x.fillRect(0, 0, 720, 720);
    const k = Math.max(720 / i.naturalWidth, 700 / i.naturalHeight);
    x.drawImage(i, 360 - (i.naturalWidth * k) / 2, 720 - i.naturalHeight * k, i.naturalWidth * k, i.naturalHeight * k);
    faces.set(who, c);
  }));
}

const show = (scene: Scene, x: Leaf, W: number, H: number) => `${scene.file.stage} ${W}x${H} ${JSON.stringify(x)}`;
function take(blocks: BlockView, key: string, make: () => Kept): Kept {
  const list = kept.get(blocks) ?? [];
  let k = list.find((q) => q.key === key);
  if (!k) list.push((k = make()));
  while (list.length > 2) list.shift()!.page.drop();
  kept.set(blocks, list);
  return k;
}
/** The page of a moment, the last of its list. */
export const leafNow = (m: Moment): LeafNow | null => (m.effects.leaves?.at(-1) as LeafNow | undefined) ?? null;

/** For a turn: draws the picture that stood before it, once, before the picture of the moment is drawn. */
export function before(blocks: BlockView, scene: Scene, n: LeafNow, W: number, H: number, more: string, draw: (ctx: CanvasRenderingContext2D) => void): void {
  const key = show(scene, n.leaf, W, H) + more;
  if (kept.get(blocks)?.some((q) => q.key === key)) return;
  const c = sheet(W, H);
  draw(c.getContext("2d")!);
  take(blocks, key, () => ({ key, page: new Page(null, W, H), before: c }));
}

export function drawLeaf(ctx: CanvasRenderingContext2D, blocks: BlockView, scene: Scene, n: LeafNow, more: string): void {
  const { width: W, height: H } = ctx.canvas, { leaf: x } = n;
  const way = (end: "in" | "out", k: number): Passage => ({ way: wayOf(x, end), k: wayOf(x, end) === "fire" ? k ** 1.25 : k, at: [640, 380] });
  ctx.save();
  ctx.resetTransform();
  if (x.page === "turn") {
    const k = kept.get(blocks)!.find((q) => q.key === show(scene, x, W, H) + more)!, now = sheet(W, H);
    now.getContext("2d")!.drawImage(ctx.canvas, 0, 0);
    k.page.turn(ctx, k.before!, now, way("in", n.came), n.age);
    ctx.restore();
    return;
  }
  // The largest 16:9 in the middle; round it the picture is dark.
  const w = Math.round(Math.min(W, (H * 16) / 9)), h = Math.round((w * 9) / 16), [left, top] = [Math.round((W - w) / 2), Math.round((H - h) / 2)];
  const map = sheet(w, h);
  map.getContext("2d")!.drawImage(ctx.canvas, -left, -top);
  const who = x.who ?? [], has = who.map((q) => faces.has(q));
  const px = (p: readonly [number, number]): [number, number] => { const [a, b] = blocks.px([p[0], p[1]]); return [((a - left) * 1280) / w, ((b - top) * 1280) / w]; };
  const { page } = take(blocks, show(scene, x, w, h) + more, () => ({ key: show(scene, x, w, h) + more, page: new Page(leafLook(x, n, px, has, 3 + (scene.file.leaves ?? []).findIndex((q) => q.id === x.id)), w, h, who.flatMap((q) => faces.get(q) ?? [])) }));
  const t = clockOf(n), passage = n.goes > 0 ? { ...way("out", n.goes), leaves: true } : n.came < 1 ? { ...way("in", n.came), leaves: false } : undefined;
  if (w < W || h < H) {
    ctx.globalAlpha = Math.min(n.came, 1 - n.goes);
    ctx.fillStyle = "#0b0807";
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  ctx.translate(left, top);
  page.draw(ctx, map, leafAt(x, t, has), t, passage);
  ctx.restore();
}
