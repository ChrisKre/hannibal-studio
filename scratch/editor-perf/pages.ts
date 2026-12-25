/** The pages of the throw-away bench: `layers` (today's drawing, layer by layer), `gl` (the prototype), `env`. */
import { momentOf, type View } from "../scene/model.ts";
import { drawFrame, PROPS } from "../web/frame.ts";
import { PaintStore } from "../web/paint-store.ts";
import { drawPainted, LAYERS } from "../web/painted.ts";
import { loadScene, lookOf } from "../web/scene-load.ts";

const q = new URLSearchParams(location.search);
const [W, H, software] = [Number(q.get("w")), Number(q.get("h")), q.has("software")];
const say = (s: string) => fetch("/say", { method: "POST", body: s });
const post = (v: unknown) => fetch("/result", { method: "POST", body: JSON.stringify(v) });
const r1 = (x: number) => Math.round(x * 10) / 10;
export const stats = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return { median: r1(s[s.length >> 1] ?? 0), p95: r1(s[Math.min(s.length - 1, Math.floor(0.95 * s.length))] ?? 0) };
};
const next = () => new Promise<number>((r) => requestAnimationFrame(r));

/** Waits until all drawing asked of a canvas is done, without turning its acceleration off (Chrome moves a 2D canvas
 * that is read back twice to the processor, which would falsify everything after it). */
const probe = document.createElement("canvas");
[probe.width, probe.height] = [4, 4];
const pg = software ? null : probe.getContext("webgl2")!;
const px = new Uint8Array(4);
export function finish(c: HTMLCanvasElement): void {
  if (!pg) {
    c.getContext("2d")!.getImageData(0, 0, 1, 1);
    return;
  }
  const t = pg.createTexture();
  pg.bindTexture(pg.TEXTURE_2D, t);
  pg.texImage2D(pg.TEXTURE_2D, 0, pg.RGBA, pg.RGBA, pg.UNSIGNED_BYTE, c);
  const f = pg.createFramebuffer();
  pg.bindFramebuffer(pg.FRAMEBUFFER, f);
  pg.framebufferTexture2D(pg.FRAMEBUFFER, pg.COLOR_ATTACHMENT0, pg.TEXTURE_2D, t, 0);
  pg.readPixels(0, 0, 1, 1, pg.RGBA, pg.UNSIGNED_BYTE, px);
  pg.deleteFramebuffer(f);
  pg.deleteTexture(t);
}

export async function open() {
  const store = new PaintStore((s) => void say(s));
  const t0 = performance.now();
  const x = await loadScene(q.get("scene")!, lookOf(q), store);
  const loaded = performance.now() - t0;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [W, H];
  canvas.style.cssText = "width:100vw;display:block";
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  return { ...x, store, canvas, ctx, loaded, scale: Math.min(W, H) / 720 };
}
type Open = Awaited<ReturnType<typeof open>>;

/** Asks for every tile of these moments and waits until they are in. */
export async function settle(x: Open, times: number[], views?: View[]) {
  const p = x.assets.painted!.tilePainter as unknown as { busy: Set<string>; wanted: Map<string, unknown> };
  const c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  const g = c.getContext("2d")!;
  const t0 = performance.now();
  times.forEach((t, i) => drawFrame(g, x.assets, x.scene, momentOf(x.scene, t), x.scale, views?.[i]));
  let said = 0;
  while (p.busy.size || p.wanted.size) {
    if (performance.now() - said > 15000) await say(`tiles still to come: ${p.busy.size + p.wanted.size}`), (said = performance.now());
    await new Promise((r) => setTimeout(r, 100));
  }
  return performance.now() - t0;
}

/** The moments measured: the middle of every camera key's shot, so every width and light the scene uses is in. */
export const moments = (x: Open, n = 12) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * x.scene.seconds);

async function layers() {
  const x = await open();
  const times = moments(x);
  const tiles = await settle(x, times);
  await say(`loaded in ${r1(x.loaded)} ms, tiles in ${r1(tiles)} ms`);
  const { ctx, canvas, scale, assets, scene } = x;
  const time = async (f: () => void, reps: number) => {
    const [js, all]: [number[], number[]] = [[], []];
    for (let i = 0; i < reps; i++) {
      await next();
      finish(canvas);
      const a = performance.now();
      f();
      const b = performance.now();
      finish(canvas);
      js.push(b - a);
      all.push(performance.now() - a);
    }
    return { js: stats(js).median, all: stats(all).median, p95: stats(all).p95 };
  };
  const reps = software ? 2 : 12;
  const base = await time(() => ctx.fillRect(0, 0, 1, 1), 8);
  const rows = [];
  for (const t of times) {
    const m = momentOf(scene, t);
    const p = assets.paintings![m.light.rung] ?? assets.painted!;
    drawFrame(ctx, assets, scene, m, scale);
    const row: Record<string, unknown> = { t: r1(t), beat: m.beat.id, km: r1((m.view.mpu * 1280) / 1000), rung: m.light.rung, mix: r1(m.light.mix), moods: m.moods.map((k) => `${k.mood} ${r1(k.strength)}`), marks: m.marks.length };
    row.frame = await time(() => drawFrame(ctx, assets, scene, m, scale), reps);
    row.ground = await time(() => void drawPainted(ctx, p, assets, scene, m, scale), reps);
    const each: Record<string, number> = {};
    for (const l of LAYERS) each[l.id] = (await time(() => void drawPainted(ctx, p, assets, scene, m, scale, m.view, new Set([l.id])), Math.max(1, reps >> 1))).all;
    row.layers = each;
    rows.push(row);
    await say(JSON.stringify(row));
  }
  // How often a frame really comes when the scene is played, without waiting for the card in between.
  const pace = [];
  if (!software)
    for (const from of times) {
      const gaps: number[] = [];
      let last = await next();
      const start = last;
      while (last - start < 1500) {
        drawFrame(ctx, assets, scene, momentOf(scene, Math.min(scene.seconds, from + (last - start) / 1000)), scale);
        const now = await next();
        gaps.push(now - last);
        last = now;
      }
      pace.push({ from: r1(from), ...stats(gaps) });
    }
  // What a cached ground would leave to do: one picture, then the marks and words.
  const kept = document.createElement("canvas");
  [kept.width, kept.height] = [W, H];
  const { drawFrame: marks } = (await import(/* the overlay, see run.ts */ "/web/overlay.ts?plain=1" as string)) as { drawFrame: typeof drawFrame };
  const m = momentOf(scene, times[6]!);
  kept.getContext("2d")!.drawImage(canvas, 0, 0);
  const blit = await time(() => ctx.drawImage(kept, 0, 0), 12);
  const over = await time(() => marks(ctx, assets, scene, m, scale), 12);
  const { drawFrame: kept2 } = (await import("/web/overlay.ts" as string)) as { drawFrame: typeof drawFrame };
  kept2(ctx, assets, scene, m, scale);
  const sprites = await time(() => kept2(ctx, assets, scene, m, scale), 12);
  // Which effect the rest of the marks' time goes to: the same drawing with that effect switched off.
  const without: Record<string, unknown> = {};
  for (const [name, props] of [["no filter blur", ["filter"]], ["no shadow blur", ["shadowBlur", "shadowColor"]], ["neither", ["filter", "shadowBlur", "shadowColor"]]] as const) {
    for (const p of props) Object.defineProperty(ctx, p, { configurable: true, get: () => (p === "shadowBlur" ? 0 : "none"), set() {} });
    without[`${name}, drawn each frame`] = (await time(() => marks(ctx, assets, scene, m, scale), 6)).all;
    without[`${name}, kept pictures`] = (await time(() => kept2(ctx, assets, scene, m, scale), 6)).all;
    for (const p of props) delete (ctx as unknown as Record<string, unknown>)[p];
  }
  await post({ marks_without: without, marks_as_kept_pictures: sprites, loaded_ms: r1(x.loaded), tiles_ms: r1(tiles), finish_ms: base, rows, pace, blit, marks_and_words: over, heap_mb: Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1e6) });
}

async function env() {
  const g = document.createElement("canvas").getContext("webgl2");
  const e = g?.getExtension("WEBGL_debug_renderer_info");
  const gpu = (navigator as any).gpu;
  const ad = gpu ? await gpu.requestAdapter().catch(() => null) : null;
  let n = 0;
  const s = await next();
  while (performance.now() - s < 1000) await next(), n++;
  await post({ webgl2: g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : null, max_texture: g?.getParameter(g.MAX_TEXTURE_SIZE), webgpu: ad ? `${ad.info?.vendor} ${ad.info?.architecture} ${ad.info?.description}` : null, screen_hz: n, dpr: devicePixelRatio, screen: [screen.width, screen.height], cores: navigator.hardwareConcurrency, agent: navigator.userAgent });
}

/** The moments whose pictures are kept: three of the twelve, a light change, the danger mood. */
export function kept(x: Open): { n: string; t: number }[] {
  const times = moments(x);
  let light = -1;
  for (let t = 0; t < x.scene.seconds && light < 0; t += 0.1) { const m = momentOf(x.scene, t); if (m.light.mix > 0.45 && m.light.mix < 0.6 && m.light.next !== m.light.rung) light = t; }
  const danger = x.scene.beats.find((b) => b.id === "angst");
  return [...[2, 4, 6].map((i) => ({ n: String(i), t: times[i]! })), ...(light > 0 ? [{ n: "light", t: light }] : []), ...(danger ? [{ n: "danger", t: danger.end - 0.5 }] : [])];
}
async function shots() {
  const x = await open();
  const list = kept(x);
  await settle(x, list.map((k) => k.t));
  const { save } = await import("./gl.ts");
  for (const k of list) { drawFrame(x.ctx, x.assets, x.scene, momentOf(x.scene, k.t), x.scale); await save(x.canvas, `film-${q.get("scene")}-${W}x${H}-${k.n}.png`); }
  await post({ kept: list });
}
async function compare() {
  const { difference } = await import("./gl.ts");
  const get = async (name: string) => { const r = await fetch(`/shots/${name}`); if (!r.ok) return null; const b = await createImageBitmap(await r.blob()); const c = document.createElement("canvas"); [c.width, c.height] = [b.width, b.height]; c.getContext("2d")!.drawImage(b, 0, 0); return c; };
  const rows = [];
  for (const n of ["2", "4", "6", "light", "danger"]) {
    const [film, today, gl] = await Promise.all(["film", "canvas2d", "gl"].map((k) => get(`${k}-${q.get("scene")}-${W}x${H}-${n}.png`)));
    if (film && today) rows.push({ n, todays_editor: difference(film, today), ...(gl ? { prototype: difference(film, gl) } : {}) });
  }
  await post({ rows });
}

/** The cheapest cure for the slow marks: the same picture, with each prop's shadow clipped before it is blurred. */
async function clip() {
  const x = await open();
  const { drawFrame: clipped } = (await import("/web/clipped.ts" as string)) as { drawFrame: typeof drawFrame };
  const times = moments(x);
  await settle(x, times);
  const rows = [];
  for (const t of times) {
    const m = momentOf(x.scene, t);
    const one = async (f: typeof drawFrame) => {
      const ms: number[] = [];
      for (let i = 0; i < 3; i++) { await next(); const a = performance.now(); f(x.ctx, x.assets, x.scene, m, x.scale); finish(x.canvas); ms.push(performance.now() - a); }
      return { ms: stats(ms).median, bytes: x.ctx.getImageData(0, 0, W, H).data.slice() };
    };
    const [a, b] = [await one(drawFrame), await one(clipped)];
    let differ = 0;
    for (let i = 0; i < a.bytes.length; i++) if (a.bytes[i] !== b.bytes[i]) differ++;
    rows.push({ beat: m.beat.id, marks: m.marks.length, props: m.marks.filter((k) => PROPS.has(k.kind)).length, today_ms: a.ms, clipped_ms: b.ms, bytes_that_differ: differ });
    await say(JSON.stringify(rows.at(-1)));
  }
  await post({ rows });
}

const page = q.get("page");
const go = page === "layers" ? layers() : page === "clip" ? clip() : page === "shots" ? shots() : page === "compare" ? compare() : page === "gl" ? import("./gl.ts").then((m) => m.main()) : env();
go.catch((e) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
