/**
 * The film page (#15, #332): a worker in headless Chrome that asks the server for chunks of frames, draws each frame
 * from its scene and second alone, and sends its pixels out as a Blob (raw RGBA) to the encoder. It keeps the last
 * scene it loaded, so the chunks of one scene in a row prepare its stage once.
 *
 * Query: worker=N&w=3840&h=2160&fps=30, light as in render.ts, and mark=DRAFT for the mark burned into every frame.
 * A job is { id, scene, first, count } (frames of a scene) or { id, card, first, count } (frames of a card, src/scene/cards.ts,
 * counted from the card's start).
 */
import { momentOf } from "../scene/model.ts";
import type { Card } from "../scene/cards.ts";
import { type BlockView, dropBlocks } from "./block-view.ts";
import { drawCard, dropCard, loadCard } from "./cards.ts";
import { drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";
import { loadScene, lookOf } from "./scene-load.ts";
import { drawSpot } from "./spot.ts";
import type { Opening } from "../film/cut.ts";

type Job = { id: number; scene?: string; opens?: Opening; card?: Card; first: number; count: number } | { done: true };

/** The mark of a film that may not be published (DRAFT): top right, in the frame, never in the release master. */
export function drawMark(ctx: CanvasRenderingContext2D, text: string, W: number, H: number): void {
  const u = Math.min(W, H) / UNITS;
  ctx.save();
  ctx.font = `700 ${Math.round(18 * u)}px sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  const w = ctx.measureText(text).width;
  ctx.fillStyle = "rgba(160, 20, 20, 0.82)";
  ctx.fillRect(W - 18 * u - w - 16 * u, 14 * u, w + 16 * u, 30 * u);
  ctx.fillStyle = "#fff";
  ctx.fillText(text, W - 26 * u, 20 * u);
  ctx.restore();
}

async function main(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const worker = q.get("worker") ?? "0";
  const [W, H, fps] = [Number(q.get("w") ?? 1920), Number(q.get("h") ?? 1080), Number(q.get("fps") ?? 30)];
  const mark = q.get("mark");
  const look = lookOf(q);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [W, H];
  document.body.append(canvas);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const scale = Math.min(W, H) / UNITS;
  let shown: string | null = null;
  let held: { key: string; draw: (t: number) => void; drop?: () => void } | null = null;
  for (;;) {
    const job = (await (await fetch(`/job?worker=${worker}`)).json()) as Job;
    if ("done" in job) break;
    const key = job.opens ? `spot:${job.opens.at}:${job.scene}` : job.scene ? `scene:${job.scene}` : `card:${JSON.stringify(job.card)}`;
    if (held?.key !== key) {
      held?.drop?.();
      held = null;
      // Several scenes may share a stage: it is kept until a job needs another one.
      const stage = job.card?.stage ?? (await (await fetch(`/content/scenes/${job.scene}.json`)).json() as { stage: string }).stage;
      if (shown !== null && (job.opens || stage !== shown)) await dropBlocks();
      shown = stage;
      let blocks: BlockView;
      if (job.scene && job.opens) {
        // Two stages at once: the far one is loaded first and let go here, the page keeps the close one.
        const o = job.opens, far = await loadScene(o.under, look), near = await loadScene(job.scene, look);
        blocks = near.assets.blocks;
        held = { key, draw: (t) => drawSpot(ctx, far, near, o, t, scale), drop: () => far.assets.blocks.close() };
      } else if (job.scene) {
        const { scene, assets } = await loadScene(job.scene, look);
        blocks = assets.blocks;
        held = { key, draw: (t) => drawFrame(ctx, assets, scene, momentOf(scene, t), scale) };
      } else {
        const card = await loadCard(job.card!, look);
        blocks = card.assets.blocks;
        held = { key, draw: (t) => drawCard(ctx, card, t, W, H), drop: () => dropCard(card) };
      }
      await fetch("/drawer", { method: "POST", body: blocks.drawer });
    }
    for (let k = 0; k < job.count; k++) {
      // The film's own clock: frame i is second i / fps, whichever worker draws it.
      held.draw((job.first + k) / fps);
      if (mark) drawMark(ctx, mark, W, H);
      const pixels = ctx.getImageData(0, 0, W, H).data;
      const r = await fetch(`/frame?job=${job.id}&k=${k}`, { method: "POST", body: new Blob([pixels]) });
      if (!r.ok) throw new Error(`frame ${job.first + k}: ${await r.text()}`);
    }
    const r = await fetch(`/end?job=${job.id}`, { method: "POST" });
    if (!r.ok) throw new Error(`chunk ${job.id}: ${await r.text()}`);
  }
}

main().catch((e: Error) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
