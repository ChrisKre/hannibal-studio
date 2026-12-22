/**
 * The editor's painted stage, kept from edit to edit (#369), painted by workers (#370) and saved on disk (#371).
 *
 * The page never waits for a land tile: a missing one is asked for here, a rough stand-in shows meanwhile (land.ts),
 * and `changed` says when a tile is in. Stills and films do not use this file: their frames wait for everything.
 */
import { load } from "./ground.ts";
import { landIn, type LandTile, levelsFor, tileKey, type TilePainter, tilesIn } from "./land.ts";
import type { PaintDone, PaintJob, SheetSet } from "./paint-worker.ts";
import { assemble, type LitSheets, type Painted, type SharedSheets, type Sheet } from "./painted.ts";
import type { CounterStyle, Rung, Theme } from "./theme.ts";

type StageFiles = Awaited<ReturnType<typeof load>>;
type Pictures = { meta: SheetSet; pictures: Record<string, ImageBitmap> };

/** Workers for tiles: one core stays free for the page, and more than four would hold too much of the stage in memory. */
const WORKERS = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));

/** Tiles painted ahead at most: each holds 3 MB. What the page shows is painted beyond that. */
const AHEAD = 150;

const work = () => new Worker("/web/paint-worker.ts", { type: "module" });
/** One job for a worker: its pictures as soon as they are painted, and when they are saved. */
function give(w: Worker, job: PaintJob): { painted: Promise<Pictures>; saved: Promise<void> } {
  let [done, end, no, noEnd]: [(p: Pictures) => void, () => void, (e: Error) => void, (e: Error) => void] = [() => {}, () => {}, () => {}, () => {}];
  const painted = new Promise<Pictures>((a, b) => ([done, no] = [a, b]));
  const saved = new Promise<void>((a, b) => ([end, noEnd] = [a, b]));
  saved.catch(() => {});
  w.onmessage = (e: MessageEvent<PaintDone>) => (e.data.what === "done" ? done(e.data) : end());
  w.onerror = (e) => {
    const x = new Error(`painting ${job.name}: ${e.message || "the worker did not start"}`);
    no(x);
    noEnd(x);
  };
  w.postMessage(job);
  return { painted, saved };
}

const sheetsOf = (p: Pictures): Record<string, Sheet> => Object.fromEntries(Object.entries(p.meta.sheets).map(([k, s]) => [k, { ...s, canvas: p.pictures[k]! }]));

export class PaintStore {
  /** Called when a tile came in: the page draws again. */
  changed: () => void = () => {};
  private readonly say: (text: string) => void;
  private readonly stages = new Map<string, Promise<StageFiles>>();
  private readonly slots = new Map<string, { key: string; value: unknown }>();
  private saved: Promise<{ at: string; files: Set<string> }> | null = null;
  private tiles: TileStore | null = null;

  constructor(say: (text: string) => void = () => {}) {
    this.say = say;
  }

  /** A stage's built files, fetched once for the page. */
  stage(id: string): Promise<StageFiles> {
    if (!this.stages.has(id)) this.stages.set(id, load(`/stages/${id}`));
    return this.stages.get(id)!;
  }

  /** The value of a slot, made again only when its key changes; the old one is let go. */
  once<T>(slot: string, key: string, make: () => T): T {
    const old = this.slots.get(slot);
    if (old?.key === key) return old.value as T;
    const value = make();
    this.slots.set(slot, { key, value });
    return value;
  }

  /** The stage painted for each rung, all from the same tiles: kept, else loaded from disk, else painted by workers. */
  async paintings(stage: string, map: StageFiles, near: [number, number][], theme: Theme, rungs: Rung[], counters: CounterStyle = theme.counters): Promise<Painted[]> {
    const { at, files } = await (this.saved ??= this.lookUp(stage));
    this.tiles ??= new TileStore(stage, at, files, () => this.changed());
    const tiles = this.tiles;
    // Fewer than two places paint no finer sheets (paintLit), whatever they are.
    const round = near.length > 1 ? near : [];
    const nearName = round.length ? `-near-${await short(JSON.stringify(round))}` : "";
    const shared = this.once("shared", stage, () => this.sheets(files, { what: "shared", stage, name: "shared", save: at }).then((p): SharedSheets => {
      const s = sheetsOf(p);
      return { land: s.land!, banks: s.water ? { water: s.water, bank: s.bank!, banked: p.meta.banked! } : null };
    }));
    return Promise.all(rungs.map((rung) => this.once(`lit ${rung}`, `${stage} ${nearName} ${counters}`, async () => {
      const lit = sheetsOf(await this.sheets(files, { what: "lit", stage, name: `lit-${rung}${nearName}`, save: at, rung, near: round }));
      const p = assemble(map.stage, map.relief, theme, rung, counters, await shared, { nearGround: null, nearWoods: null, ...lit } as LitSheets);
      p.landTiles = tiles.done;
      p.tilePainter = tiles;
      return p;
    })));
  }

  /** Paints the tiles of these views while nothing the page shows is missing. */
  ahead(views: { x: number; y: number; mpu: number }[], W: number, H: number, scale: number): void {
    const p = [...this.slots].find(([k]) => k.startsWith("lit "))?.[1].value as Promise<Painted> | undefined;
    void p?.then(({ theme }) => {
      if (theme.land) this.tiles!.ahead(views.filter((v) => landIn(theme.land!, v.mpu).land > 0.003), W, H, scale);
    });
  }

  private async lookUp(stage: string): Promise<{ at: string; files: Set<string> }> {
    const r = await fetch(`/painted?stage=${encodeURIComponent(stage)}`);
    if (!r.ok) throw new Error(`/painted: ${r.status} ${await r.text()}`);
    const { key, files } = (await r.json()) as { key: string; files: string[] };
    return { at: `/painted/${stage}/${key}`, files: new Set(files) };
  }

  private async sheets(files: Set<string>, job: PaintJob): Promise<Pictures> {
    const old = await read(files, job.save, job.name);
    if (old) return old;
    this.say("Die Karte wird zum ersten Mal gemalt und dann gespeichert; das nächste Öffnen geht schnell …");
    // A worker of its own, let go afterwards: painting a stage takes hundreds of megabytes.
    const w = work();
    const { painted, saved } = give(w, job);
    void saved.catch(() => {}).then(() => w.terminate());
    return painted;
  }
}

/** A saved set of pictures, or null when it is not there whole or cannot be read. */
async function read(files: Set<string>, at: string, name: string): Promise<Pictures | null> {
  if (!files.has(`${name}.json`)) return null;
  const get = async (f: string) => {
    const r = await fetch(`${at}/${f}`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r;
  };
  try {
    const meta = (await (await get(`${name}.json`)).json()) as SheetSet;
    const pictures = await Promise.all(Object.keys(meta.sheets).map(async (k) => [k, await createImageBitmap(await (await get(`${name}_${k}.png`)).blob())] as const));
    return { meta, pictures: Object.fromEntries(pictures) };
  } catch (e) {
    console.warn(`saved ${name} not used: ${(e as Error).message}`);
    return null;
  }
}

const short = async (text: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");

/** The land tiles: what the page shows now first, the latest asked first, then what the scene's camera will need. */
class TileStore implements TilePainter {
  readonly done = new Map<string, LandTile>();
  readonly rough: TilePainter["rough"] = new Map();
  private readonly wanted = new Map<string, { tx: number; ty: number; mpp: number; rank: number }>();
  private readonly busy = new Set<string>();
  private readonly free: Worker[] = [];
  private workers = 0;
  private reading = 0;
  private clock = 0;
  private broken = false;
  private readonly stage: string;
  private readonly at: string;
  private readonly files: Set<string>;
  private readonly changed: () => void;

  constructor(stage: string, at: string, files: Set<string>, changed: () => void) {
    [this.stage, this.at, this.files, this.changed] = [stage, at, files, changed];
  }

  ask(key: string, tx: number, ty: number, mpp: number): boolean {
    if (this.broken) return false;
    if (!this.busy.has(key)) this.wanted.set(key, { tx, ty, mpp, rank: ++this.clock });
    this.next();
    return true;
  }

  ahead(views: { x: number; y: number; mpu: number }[], W: number, H: number, scale: number): void {
    // An earlier camera's tiles are no longer needed ahead.
    for (const [k, w] of this.wanted) if (w.rank < 0) this.wanted.delete(k);
    let rank = -1;
    for (const v of views) {
      const lv = levelsFor(v.mpu, scale);
      for (const mpp of lv.f > 0.003 ? [lv.fine, lv.coarse] : [lv.fine])
        for (const [tx, ty] of tilesIn(v, W, H, scale, mpp)) {
          const key = tileKey(tx, ty, mpp);
          if (this.done.size + this.wanted.size < AHEAD && !this.done.has(key) && !this.busy.has(key) && !this.wanted.has(key)) this.wanted.set(key, { tx, ty, mpp, rank: rank-- });
        }
    }
    this.next();
  }

  private next(): void {
    while (!this.broken && this.wanted.size) {
      const worker = this.free.length > 0 || this.workers < WORKERS;
      let best: string | null = null;
      for (const [k, w] of this.wanted) if ((worker || (this.reading < 8 && this.isSaved(w))) && (best === null || w.rank > this.wanted.get(best)!.rank)) best = k;
      if (best === null) return;
      const w = this.wanted.get(best)!;
      if (this.isSaved(w) && this.reading >= 8) return;
      this.wanted.delete(best);
      this.busy.add(best);
      void this.make(best, w);
    }
  }

  private name = (w: { tx: number; ty: number; mpp: number }) => `tile_${w.mpp}_${w.tx}_${w.ty}`;
  private isSaved = (w: { tx: number; ty: number; mpp: number }) => this.files.has(`${this.name(w)}.json`);

  private async make(key: string, w: { tx: number; ty: number; mpp: number; rank: number }): Promise<void> {
    const name = this.name(w);
    if (this.isSaved(w)) {
      this.reading++;
      const old = await read(this.files, this.at, name);
      this.reading--;
      if (old) this.put(key, old);
      else {
        // Unreadable: painted again.
        this.files.delete(`${name}.json`);
        this.wanted.set(key, w);
        this.busy.delete(key);
      }
      return this.next();
    }
    const worker = this.free.pop() ?? (this.workers++, work());
    try {
      const { painted, saved } = give(worker, { what: "tile", stage: this.stage, name, save: this.at, tx: w.tx, ty: w.ty, mpp: w.mpp });
      this.put(key, await painted);
      await saved;
      this.free.push(worker);
    } catch (e) {
      // Without workers the page paints its tiles itself, as stills do: slow, but never a map with holes.
      console.warn((e as Error).message);
      this.broken = true;
      this.wanted.clear();
      this.busy.clear();
      this.changed();
    }
    this.next();
  }

  private put(key: string, p: Pictures): void {
    const { west, north, mpp } = p.meta.sheets.land!;
    this.done.set(key, { west, north, mpp, land: p.pictures.land!, hatch: p.pictures.hatch!, woods: p.pictures.woods! });
    this.rough.delete(key);
    this.busy.delete(key);
    this.changed();
  }
}
