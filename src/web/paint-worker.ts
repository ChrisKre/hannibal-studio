/**
 * Paints for the editor in the background (#370): the sheets of a stage, or land tiles, with the same code as the page
 * and the film (painted.ts, land.ts). Each picture goes to the page first and is then saved on disk (#371).
 */
import { load, type Stage } from "./ground.ts";
import { type LandSource, paintTile } from "./land.ts";
import { type LitSheets, paintLit, paintShared, type SharedSheets, type Sheet } from "./painted.ts";
import { type Rung, THEMES, themeFor } from "./theme.ts";

/** What a worker is asked for. `save` is the address the pictures are saved under. */
export type PaintJob =
  | { what: "shared"; stage: string; name: string; save: string }
  | { what: "lit"; stage: string; name: string; save: string; rung: Rung; near: [number, number][] }
  | { what: "tile"; stage: string; name: string; save: string; tx: number; ty: number; mpp: number };
/** A set of sheets without its pictures: where each lies, and what else belongs to it. */
export interface SheetSet {
  sheets: Record<string, Omit<Sheet, "canvas">>;
  banked?: boolean[];
}
export type PaintDone = { what: "done"; meta: SheetSet; pictures: Record<string, ImageBitmap> } | { what: "saved" };

// The painting code makes its canvases through the document, which a worker does not have.
(globalThis as unknown as { document: unknown }).document ??= { createElement: () => new OffscreenCanvas(1, 1) };

const say = (m: PaintDone, move: Transferable[] = []) => (globalThis as unknown as { postMessage(m: unknown, move: Transferable[]): void }).postMessage(m, move);
let from: { id: string; files: ReturnType<typeof load> } | null = null;

async function paint(job: PaintJob): Promise<void> {
  if (from?.id !== job.stage) from = { id: job.stage, files: load(`/stages/${job.stage}`) };
  const { stage, relief, rivers } = await from.files;
  const theme = themeFor(THEMES.hannibal!, job.stage);
  const meta: SheetSet = { sheets: {} };
  const canvases: Record<string, OffscreenCanvas> = {};
  const add = (name: string, sh: Sheet | null) => {
    if (!sh) return;
    meta.sheets[name] = { west: sh.west, north: sh.north, mpp: sh.mpp };
    canvases[name] = sh.canvas as unknown as OffscreenCanvas;
  };
  if (job.what === "tile") {
    const source: LandSource = { stage: stage as Stage, relief };
    const t = paintTile(source, theme, job.tx, job.ty, job.mpp);
    for (const k of ["land", "hatch", "woods"] as const) add(k, { canvas: t[k], west: t.west, north: t.north, mpp: t.mpp });
  } else if (job.what === "shared") {
    const s: SharedSheets = paintShared(stage, relief, theme, rivers);
    add("land", s.land);
    add("water", s.banks?.water ?? null);
    add("bank", s.banks?.bank ?? null);
    if (s.banks) meta.banked = s.banks.banked;
  } else {
    const s: LitSheets = paintLit(stage, relief, job.near, theme, job.rung);
    for (const k of ["wideGround", "wideWoods", "nearGround", "nearWoods", "shade"] as const) add(k, s[k]);
  }
  const pictures: Record<string, ImageBitmap> = {};
  for (const [k, c] of Object.entries(canvases)) pictures[k] = await createImageBitmap(c);
  say({ what: "done", meta, pictures }, Object.values(pictures));
  // The description goes last: a set without one was not saved whole. Not saving is no error, only slower next time.
  try {
    for (const [k, c] of Object.entries(canvases)) await put(`${job.save}/${job.name}_${k}.png`, await c.convertToBlob({ type: "image/png" }));
    await put(`${job.save}/${job.name}.json`, JSON.stringify(meta));
  } catch (e) {
    console.warn(`${job.name} not saved: ${(e as Error).message}`);
  }
  say({ what: "saved" });
}

async function put(url: string, data: Blob | string): Promise<void> {
  const r = await fetch(url, { method: "POST", body: data });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
}

addEventListener("message", (e: MessageEvent<PaintJob>) => {
  // An error thrown outside the promise reaches the page as the worker's error event.
  paint(e.data).catch((x: Error) => setTimeout(() => { throw x; }));
});
