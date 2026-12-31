/**
 * `npm run film -- SCRIPT [--from S] [--to S] [--size 3840x2160] [--fps 30] [--workers N] [--chunk FRAMES] [--out FILE]`
 *      the film of a script: its scenes cut by their `on_screen` spans (src/film/cut.ts), every frame drawn in headless
 *      Chrome (GPU off) and sent out as a Blob of raw pixels, encoded chunk by chunk with fixed encoder threads, joined
 *      into one mp4 in renders/films/. Silent: `npm run master` (src/film/master.ts) adds the cards, the voice and the music.
 *      `--card` draws with the machine's graphics card, many times faster (docs/decisions.md, 28 Dec 2026). Now and then
 *      a pixel then differs by one step of 255, so the same film may get another checksum.
 * `npm run film -- cards EPISODE [CARD…] [same options]`
 *      the episode's cards (#333, src/scene/cards.ts), each its own mp4 in renders/films/cards-EPISODE/.
 *
 * **The same bytes every time** (#15, #332). A frame follows from its scene and second alone; a chunk's borders follow
 * from the cut and the frame rate, never from the number of workers; each chunk is encoded by x264 with one thread and
 * fixed settings, starting on a key frame; the chunks are joined as they are, without encoding again. So one worker and
 * eight give the same file on the same setup, and a chunk border cannot show: the frames on both sides are the frames
 * a single run would encode, and no frame is dropped or doubled.
 *
 * Every render writes `report.json` beside the film: frames, seconds, workers, size, wall time, time per minute of film,
 * the machine, and the film's sha256.
 */
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { cpus, tmpdir, totalmem } from "node:os";
import { basename, join } from "node:path";
import { once } from "node:events";
import { readWorld } from "../check/world.ts";
import { cardsOf, type Card, type EpisodeLike, nextEpisode } from "../scene/cards.ts";
import { lightArg, lightQuery, loadScene, needsRoom, needsThree, sceneSite } from "../scene/command.ts";
import { shownSpans } from "../scene/shown.ts";
import { type SceneFile, timeOf } from "../scene/model.ts";
import { body, CARD_FLAGS, CHROME_FLAGS, chromePath, serveSite } from "../map/stills.ts";
import { type Chunk, chunksOf, cutOf, frameCount, type Opening, type Shot, withSpots } from "./cut.ts";

/** The encoder's settings: fixed, so that the same frames give the same bytes. One thread per chunk; workers run in parallel. */
export function encoderArgs(w: number, h: number, fps: number, chunk: number, out: string): string[] {
  return [
    "-hide_banner", "-loglevel", "error", "-y",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-framerate", String(fps), "-i", "pipe:0",
    "-filter_threads", "1", "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p",
    "-c:v", "libx264", "-threads", "1", "-preset", "medium", "-crf", "18", "-profile:v", "high",
    "-g", String(chunk), "-x264-params", "scenecut=0:open-gop=0:rc-lookahead=20",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-video_track_timescale", String(fps * 1000), "-f", "mp4", out,
  ];
}

/** Joins encoded chunks (a concat list) into one mp4 without encoding again; their times run on from chunk to chunk. */
export function joinArgs(list: string, fps: number, out: string): string[] {
  return ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-movflags", "+faststart", "-video_track_timescale", String(fps * 1000), out];
}

export interface FilmOptions {
  w: number;
  h: number;
  fps: number;
  workers: number;
  /** Frames per chunk at most; 10 s at 30 fps unless said. */
  chunk: number;
  /** One rung of the light ladder all through, whatever the time track says. */
  light?: string;
  /** Draw with the graphics card: fast, but now and then a pixel differs by one step of 255. */
  card?: boolean;
  /** Burned into every frame: DRAFT while a scene is a draft (#15). */
  mark?: string;
  /** Milliseconds without a frame before the render gives up. */
  stall?: number;
}
/** A unit of work for a page: frames of a scene, or of a card. */
export type Job = { scene: string; first: number; count: number; index: number; opens?: Opening } | { card: Card; first: number; count: number; index: number };

export interface Rendered {
  file: string;
  sha256: string;
  frames: number;
  chunks: number;
  wall: number;
  /** Seconds of rendering per minute of film. */
  perMinute: number;
  /** Seconds all workers together spent before each chunk's first frame: loading and painting stages. */
  setup: number;
  /** What drew the block style, as the browser names it; empty for the older looks. */
  drawnBy: string;
  /** Seconds one worker spends on a frame after the first of its chunk: drawing, reading the pixels, encoding. */
  perFrame: number;
}

const sha = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");

/**
 * Renders the jobs with `workers` pages of headless Chrome, each chunk through its own encoder, then joins the chunks
 * in film order into `out`. `site` serves the pages (sceneSite with /web/film.ts).
 */
export async function renderJobs(root: string, site: ReturnType<typeof sceneSite>, jobs: Job[], out: string, o: FilmOptions): Promise<Rendered> {
  const start = Date.now();
  const work = join(out.replace(/\.mp4$/, ""), "chunks");
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  // Workers take the chunks of one scene in a row, so a page paints a stage as seldom as it can.
  const key = (j: Job) => ("scene" in j ? j.scene : `card:${j.card.id}`);
  const queue = [...jobs].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : a.index - b.index));
  const running = new Map<number, { proc: ReturnType<typeof spawn>; done: Promise<number>; file: string; got: number; job: Job; err: string[]; served: number; first?: number }>();
  // Per chunk: from being handed out to its first frame (loading and painting a stage, the first frame), and the frames after it.
  const times: { setup: number; frames: number; count: number }[] = [];
  const drawers = new Set<string>();
  let finished = 0;
  let lastFrame = Date.now();
  let failed: Error | null = null;
  let allDone!: () => void;
  let fail!: (e: Error) => void;
  const over = new Promise<void>((ok, no) => {
    allDone = ok;
    fail = (e) => {
      failed = e;
      no(e);
    };
  });
  const name = (i: number) => join(work, `${String(i).padStart(5, "0")}.mp4`);
  const server = createServer(async (req: IncomingMessage, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const n = Number(url.searchParams.get("job"));
      if (req.method === "GET" && url.pathname === "/job") {
        const job = failed ? undefined : queue.shift();
        if (!job) return res.end(JSON.stringify({ done: true }));
        const file = `${name(job.index)}.part`;
        const proc = spawn("ffmpeg", encoderArgs(o.w, o.h, o.fps, o.chunk, file), { stdio: ["pipe", "ignore", "pipe"] });
        const err: string[] = [];
        proc.stderr!.on("data", (d: Buffer) => err.push(String(d)));
        const done = new Promise<number>((ok) => proc.once("exit", (c) => ok(c ?? 1)));
        running.set(job.index, { proc, done, file, got: 0, job, err, served: Date.now() });
        res.setHeader("Content-Type", "application/json");
        return res.end(JSON.stringify({ id: job.index, ..."scene" in job ? { scene: job.scene, opens: job.opens } : { card: job.card }, first: job.first, count: job.count }));
      }
      if (req.method === "POST" && url.pathname === "/frame") {
        const r = running.get(n);
        const data = await body(req);
        if (!r) throw new Error(`no chunk ${n}`);
        if (data.length !== o.w * o.h * 4) throw new Error(`frame of ${data.length} bytes, not ${o.w * o.h * 4}`);
        if (!r.proc.stdin!.write(data)) await once(r.proc.stdin!, "drain");
        r.got++;
        lastFrame = Date.now();
        r.first ??= lastFrame;
        return res.end();
      }
      if (req.method === "POST" && url.pathname === "/drawer") {
        drawers.add(String(await body(req)));
        return res.end();
      }
      if (req.method === "POST" && url.pathname === "/end") {
        const r = running.get(n);
        if (!r) throw new Error(`no chunk ${n}`);
        r.proc.stdin!.end();
        const code = await r.done;
        if (code !== 0) throw new Error(`the encoder failed on chunk ${n}: ${r.err.join("")}`);
        if (r.got !== r.job.count) throw new Error(`chunk ${n} got ${r.got} frames, not ${r.job.count}`);
        times.push({ setup: (r.first! - r.served) / 1000, frames: (Date.now() - r.first!) / 1000, count: r.job.count - 1 });
        renameSync(r.file, name(n));
        running.delete(n);
        if (++finished === jobs.length) allDone();
        return res.end();
      }
      if (req.method === "POST" && url.pathname === "/fail") {
        fail(new Error(`a film page failed: ${String(await body(req))}`));
        return res.end();
      }
      serveSite(site, req, res);
    } catch (e) {
      res.statusCode = 500;
      res.end(String((e as Error).message ?? e));
      fail(e as Error);
    }
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const port = (server.address() as AddressInfo).port;
  const query = `w=${o.w}&h=${o.h}&fps=${o.fps}${o.mark ? `&mark=${encodeURIComponent(o.mark)}` : ""}${lightQuery(o.light)}`;
  const pages = Array.from({ length: Math.max(1, Math.min(o.workers, jobs.length)) }, (_, i) => {
    const profile = mkdtempSync(join(tmpdir(), "studio-film-"));
    const proc = spawn(chromePath(), [...(o.card ? CARD_FLAGS : CHROME_FLAGS), `--user-data-dir=${profile}`, "--window-size=800,600", `http://127.0.0.1:${port}/?worker=${i}&${query}`], { stdio: "ignore" });
    return { proc, profile };
  });
  const stall = o.stall ?? 600000;
  const watch = setInterval(() => {
    if (Date.now() - lastFrame > stall) fail(new Error(`no frame for ${stall / 1000} s`));
  }, 5000);
  try {
    await over;
  } finally {
    clearInterval(watch);
    for (const p of pages) p.proc.kill();
    for (const r of running.values()) r.proc.kill();
    await Promise.all(pages.map((p) => new Promise((ok) => (p.proc.exitCode !== null ? ok(0) : p.proc.once("exit", ok)))));
    server.close();
    for (const p of pages) {
      try {
        rmSync(p.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch {
        // Chrome may still hold a file for a moment; the folder is in the system's temp.
      }
    }
  }
  // Join in film order, as they are.
  const list = join(work, "chunks.txt");
  writeFileSync(list, [...jobs].sort((a, b) => a.index - b.index).map((j) => `file '${name(j.index).replace(/'/g, "'\\''")}'`).join("\n") + "\n");
  execFileSync("ffmpeg", joinArgs(list, o.fps, out));
  rmSync(work, { recursive: true, force: true });
  const frames = jobs.reduce((s, j) => s + j.count, 0);
  const wall = (Date.now() - start) / 1000;
  const later = times.reduce((a, t) => a + t.count, 0);
  return {
    file: out,
    sha256: sha(out),
    frames,
    chunks: jobs.length,
    wall,
    perMinute: (wall / (frames / o.fps)) * 60,
    drawnBy: [...drawers].sort().join("; "),
    setup: times.reduce((a, t) => a + t.setup, 0),
    perFrame: later ? times.reduce((a, t) => a + t.frames, 0) / later : 0,
  };
}

/** The scenes of a script and their cut. */
export function scriptCut(root: string, script: string): { ids: string[]; scenes: SceneFile[]; shots: Shot[]; seconds: number } {
  const dir = join(root, "content", "scenes");
  const ids = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => basename(f, ".json"));
  const mine = ids.map((id) => ({ id, s: loadScene(root, id) })).filter((x) => x.s.file.script === script);
  if (!mine.length) throw new Error(`no scene tells the script "${script}" (content/scenes/*.json "script")`);
  const spots = mine.flatMap(({ id, s }) => (s.file.on_screen ?? []).flatMap((x) => (x.opens ? [{ scene: id, at: timeOf(x.from, s.beats), spot: x.opens }] : [])));
  const { shots, seconds } = cutOf(mine.map(({ id, s }) => ({ id, spans: s.file.on_screen?.length ? shownSpans(s) : null, seconds: s.seconds })));
  return { ids: mine.map((x) => x.id), scenes: mine.map((x) => x.s.file), shots: withSpots(shots, spots), seconds };
}

/** Refuses frames that cannot be drawn: a stage that is not built, somebody standing where nobody can. */
export function canDraw(root: string, ids: string[], scenes: SceneFile[], chunks: Chunk[], fps: number): void {
  // While a scene opens on its spot, the one before it is drawn too.
  chunks = chunks.flatMap((c) => (c.opens ? [c, { ...c, scene: c.opens.under }] : [c]));
  const stage = (id: string) => scenes[ids.indexOf(id)]!.stage;
  for (const c of chunks) if (c.opens && c.scene !== c.opens.under && stage(c.scene) === stage(c.opens.under)) throw new Error(`${c.scene} opens over ${c.opens.under} on the same stage: move the camera instead`);
  const used = new Set(chunks.map((c) => c.scene));
  for (const s of new Set(scenes.filter((_, i) => used.has(ids[i]!)).map((x) => x.stage))) needsStage(root, s);
  for (const id of used) {
    const spans = chunks.filter((c) => c.scene === id).map((c) => [c.first / fps, (c.first + c.count) / fps] as const);
    needsRoom(root, id, loadScene(root, id), spans.flatMap(([a, b]) => Array.from({ length: Math.max(1, Math.ceil(b - a)) }, (_, i) => a + i)));
  }
}
export function needsStage(root: string, s: string): void {
  if (!existsSync(join(root, "data", "cache", "map", s, "stage.json"))) throw new Error(`stage ${s} is not built. Run: npm run map -- build ${s}`);
}

/** The machine a render ran on, for the report. */
export function machine(): Record<string, string | number> {
  let chrome = "";
  let ffmpeg = "";
  try {
    chrome = execFileSync(chromePath(), ["--version"], { encoding: "utf8" }).trim();
  } catch {
    chrome = "unknown";
  }
  try {
    ffmpeg = execFileSync("ffmpeg", ["-version"], { encoding: "utf8" }).split("\n")[0]!;
  } catch {
    ffmpeg = "not found";
  }
  return { cpu: cpus()[0]?.model ?? "unknown", cores: cpus().length, memory_gb: Math.round(totalmem() / 2 ** 30), chrome, ffmpeg, node: process.version, platform: process.platform };
}

/** Takes `--name VALUE` out of the arguments. */
export const option = (rest: string[], name: string): string | undefined => {
  const i = rest.indexOf(name);
  if (i < 0) return undefined;
  const v = rest[i + 1];
  rest.splice(i, 2);
  if (v === undefined) throw new Error(`${name} takes a value`);
  return v;
};

export async function film(root: string, args: string[]): Promise<number> {
  try {
    const { light, rest } = lightArg(args);
    const card = rest.includes("--card");
    if (card) rest.splice(rest.indexOf("--card"), 1);
    const size = option(rest, "--size") ?? "3840x2160";
    const m = /^(\d+)x(\d+)$/.exec(size);
    if (!m) throw new Error("--size takes WIDTHxHEIGHT, e.g. 3840x2160");
    const fps = Number(option(rest, "--fps") ?? 30);
    const workers = Number(option(rest, "--workers") ?? Math.max(1, Math.min(4, cpus().length)));
    const chunk = Number(option(rest, "--chunk") ?? fps * 10);
    const from = option(rest, "--from");
    const to = option(rest, "--to");
    const outArg = option(rest, "--out");
    const o: FilmOptions = { w: Number(m[1]), h: Number(m[2]), fps, workers, chunk, light, card };
    if (!(fps > 0 && Number.isInteger(fps))) throw new Error("--fps takes a whole number");
    if (!(workers >= 1)) throw new Error("--workers takes a number from 1");
    const [sub, ...names] = rest;
    if (!sub) throw new Error("Usage: film SCRIPT [--from S] [--to S] [--size WxH] [--fps N] [--workers N] [--chunk FRAMES] [--out FILE] [--card] | film cards EPISODE [CARD…]");
    const outDir = join(root, "renders", "films");
    mkdirSync(outDir, { recursive: true });
    const report = (r: Rendered, extra: Record<string, unknown>) => {
      const rep = { ...extra, file: r.file.slice(root.length + 1), sha256: r.sha256, frames: r.frames, seconds: r.frames / fps, fps, size: `${o.w}x${o.h}`, workers, chunk, chunks: r.chunks, wall_seconds: Math.round(r.wall * 10) / 10, seconds_per_minute: Math.round(r.perMinute), setup_seconds: Math.round(r.setup), seconds_per_frame: Math.round(r.perFrame * 100) / 100, drawn_by: r.drawnBy, machine: machine() };
      writeFileSync(r.file.replace(/\.mp4$/, ".report.json"), JSON.stringify(rep, null, 2) + "\n");
      console.log(`${rep.file}  ${r.frames} frames in ${r.chunks} chunks, ${workers} workers, ${rep.wall_seconds} s (${rep.seconds_per_minute} s a minute of film; setup ${rep.setup_seconds} s, ${rep.seconds_per_frame} s a frame per worker)  sha256 ${r.sha256}`);
    };
    const site = sceneSite(root, "/web/film.ts");
    needsThree(site);
    if (sub === "cards") {
      const [episode, ...only] = names;
      if (!episode) throw new Error("film cards EPISODE [CARD…]");
      const read = (id: string) => JSON.parse(readFileSync(join(root, "content", "episodes", `${id}.json`), "utf8")) as EpisodeLike;
      const all = readdirSync(join(root, "content", "episodes")).filter((f) => f.endsWith(".json")).map((f) => read(basename(f, ".json")));
      const ep = read(episode);
      const cards = cardsOf(ep, nextEpisode(ep, all), readWorld(root).steps).filter((c) => !only.length || only.includes(c.id));
      if (!cards.length) throw new Error(`no card ${only.join(", ")}; the cards are: ${cardsOf(ep, null).map((c) => c.id).join(", ")}`);
      needsStage(root, cards[0]!.stage);
      for (const c of cards) {
        const n = frameCount(c.seconds, fps);
        const jobs: Job[] = [];
        for (let first = 0, index = 0; first < n; first += chunk, index++) jobs.push({ card: c, first, count: Math.min(chunk, n - first), index });
        const out = join(outDir, `cards-${episode}`, `${c.id}.mp4`);
        mkdirSync(join(outDir, `cards-${episode}`), { recursive: true });
        report(await renderJobs(root, site, jobs, out, o), { episode, card: c.id });
      }
      return 0;
    }
    const { ids, scenes, shots, seconds } = scriptCut(root, sub);
    const first = from === undefined ? 0 : Math.round(Number(from) * fps);
    const last = to === undefined ? frameCount(seconds, fps) : Math.min(frameCount(seconds, fps), Math.round(Number(to) * fps));
    const chunks: Chunk[] = chunksOf(shots, fps, chunk, first, last);
    canDraw(root, ids, scenes, chunks, fps);
    // A film made of draft scenes says so on every frame (#15); `npm run master -- EPISODE --upload` checks the rest.
    o.mark = scenes.some((s) => s.status === "draft") ? "DRAFT" : undefined;
    const tag = from !== undefined || to !== undefined ? `-${(first / fps).toFixed(1)}-${(last / fps).toFixed(1)}` : "";
    const out = outArg ? join(root, outArg) : join(outDir, `${sub}${tag}-${o.h}p.mp4`);
    report(await renderJobs(root, site, chunks, out, o), {
      script: sub,
      from: first / fps,
      to: last / fps,
      mark: o.mark ?? null,
      shots: shots.filter((s) => s.to * fps > first && s.from * fps < last).map((s) => `${s.scene} ${s.from.toFixed(2)}–${s.to.toFixed(2)}`),
    });
    return 0;
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
}
