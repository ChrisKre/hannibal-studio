/**
 * The film (#15, #332) and the cards (#333): the cut from on_screen spans, chunks that do not depend on the number of
 * workers, a render in headless Chrome that gives the same bytes with one worker and three and loses no frame at a
 * chunk border, and the cards of an invented episode. Invented data, temporary folders, free ports.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, test } from "node:test";
import { chunksOf, cutOf, frameCount, sceneAt } from "../src/film/cut.ts";
import { renderJobs, scriptCut } from "../src/film/film.ts";
import { buildFrom, type StageConfig } from "../src/map/build.ts";
import { chromePath } from "../src/map/stills.ts";
import { cardScene, cardsOf, CARD_SECONDS, END_FREE, END_WORDS, nextEpisode, overlaps, wordsIn } from "../src/scene/cards.ts";
import { sceneSite } from "../src/scene/command.ts";
import { momentOf, resolve as resolveScene, type SceneFile, type Script } from "../src/scene/model.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const temp = () => {
  const d = mkdtempSync(join(tmpdir(), "studio-film-"));
  made.push(d);
  return d;
};
const has = (f: () => unknown) => {
  try {
    f();
    return true;
  } catch {
    return false;
  }
};
const hasTools = has(chromePath) && has(() => execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }));

test("Cut: spans in order, a filler for the rest; overlaps, gaps and two fillers are refused", () => {
  const { shots, seconds } = cutOf([
    { id: "wide", spans: null, seconds: 10 },
    { id: "near", spans: [[2, 4], [4, 5], [8, 12]], seconds: 10 },
  ]);
  assert.equal(seconds, 10);
  assert.deepEqual(shots, [
    { scene: "wide", from: 0, to: 2 },
    { scene: "near", from: 2, to: 5 },
    { scene: "wide", from: 5, to: 8 },
    { scene: "near", from: 8, to: 10 },
  ]);
  assert.equal(sceneAt(shots, 59, 30), "wide");
  assert.equal(sceneAt(shots, 60, 30), "near", "a shot holds its first frame");
  assert.throws(() => cutOf([{ id: "a", spans: [[0, 5]], seconds: 10 }, { id: "b", spans: [[4, 10]], seconds: 10 }]), /overlaps/);
  assert.throws(() => cutOf([{ id: "a", spans: [[0, 5]], seconds: 10 }, { id: "b", spans: [[6, 10]], seconds: 10 }]), /no scene is on screen from 5\.00/);
  assert.throws(() => cutOf([{ id: "a", spans: null, seconds: 10 }, { id: "b", spans: null, seconds: 10 }]), /only one scene/);
});

test("Chunks: cut at each change of scene and on the film's own grid; a part of the film has the whole's borders", () => {
  const { shots } = cutOf([{ id: "wide", spans: null, seconds: 10 }, { id: "near", spans: [[2.5, 4]], seconds: 10 }]);
  assert.equal(frameCount(10, 30), 300);
  const all = chunksOf(shots, 30, 60);
  assert.deepEqual(all.map((c) => [c.scene, c.first, c.count]), [["wide", 0, 60], ["wide", 60, 15], ["near", 75, 45], ["wide", 120, 60], ["wide", 180, 60], ["wide", 240, 60]]);
  assert.equal(all.reduce((s, c) => s + c.count, 0), 300);
  const part = chunksOf(shots, 30, 60, 70, 130);
  assert.deepEqual(part.map((c) => [c.scene, c.first, c.count]), [["wide", 70, 5], ["near", 75, 45], ["wide", 120, 10]]);
  assert.throws(() => chunksOf(shots, 30, 0), /whole number/);
});

const episode = {
  number: 4,
  title: "Über Rhône und Alpen",
  parts: [
    { id: "kalt", title: "Kalter Anfang", block: "cold-open" },
    { id: "vorspann", title: "Vorspann", block: "title" },
    { id: "eins", title: "Der Fluss" },
    { id: "zwei", title: "Die Berge" },
  ],
};

test("Cards: the owner's intro (take C, the others on demand), the title, a chapter per told part, a 20 s end screen naming the next episode, its words clear of YouTube's boxes", () => {
  const next = nextEpisode(episode, [episode, { number: 6, title: "Später", parts: [] }, { number: 5, title: "Ticinus", parts: [] }]);
  assert.equal(next?.title, "Ticinus");
  const cards = cardsOf(episode, next);
  assert.deepEqual(cards.map((c) => c.id), ["intro", "title", "chapter-eins", "chapter-zwei", "end"]);
  assert.equal(cards[0]!.take, "c", "the owner picked take C for every episode (16 Dec)");
  assert.deepEqual(cardsOf(episode, next, { takes: true }).slice(0, 4).map((c) => c.id), ["intro", "intro-a", "intro-b", "intro-c"]);
  const end = cards.find((c) => c.id === "end")!;
  assert.equal(end.seconds, 20);
  assert.equal(CARD_SECONDS.end, 20);
  assert.equal(end.main, "Ticinus");
  assert.equal(end.under, "Folge 5");
  assert.equal(cards.find((c) => c.id === "title")!.over, "Folge 4");
  assert.equal(cards.find((c) => c.id === "chapter-zwei")!.over, "Kapitel 2");
  for (const box of END_FREE) assert.ok(!overlaps(END_WORDS, box), `the end screen's words cover ${box}`);
  for (const box of [...END_FREE, END_WORDS]) assert.ok(box[0] >= 0 && box[1] >= 0 && box[0] + box[2] <= 1280 && box[1] + box[3] <= 720);
  assert.equal(cardsOf(episode, null).at(-1)!.main, "Ende der Serie");
  // A card is a scene: its clock starts at 0, it is as long as the card, and the camera moves from `from` to `to`.
  for (const c of cards) {
    const { file, script, seconds } = cardScene(c);
    const s = resolveScene(file, script, null, seconds);
    assert.equal(s.seconds, c.seconds);
    const [a, b] = [momentOf(s, 0).view, momentOf(s, c.seconds).view];
    assert.ok(Math.abs(a.x - c.from.look[0]) < 1e-6 && Math.abs(b.x - c.to.look[0]) < 1e-6, c.id);
    assert.equal(wordsIn(c, 0), 0);
    // The campaign stage is 2,400 × 1,350 km round 0, 0: no card looks past its edge.
    for (const v of [c.from, c.to]) {
      const [hw, hh] = [(v.width_km * 1000) / 2, (v.width_km * 1000 * 9) / 32];
      assert.ok(Math.abs(v.look[0]) + hw <= 1200000 && Math.abs(v.look[1]) + hh <= 675000, `${c.id} looks past the stage`);
    }
  }
  assert.equal(wordsIn(end, 19.99), 1, "the end screen's words stay to the last frame");
});

/** An invented stage, built as the real ones are, with two scenes of one script cut between them. */
function inventedFilm(): string {
  const dir = temp();
  const [width, height] = [360, 240];
  const z = new Float32Array(width * height).map((_, c) => 800 + 600 * Math.sin((c % width) / 30) * Math.cos(Math.floor(c / width) / 25));
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -6000, east: 6000, south: -3375, north: 3375, cell: 50 },
    water: { west: -9000, east: 9000, south: -6000, north: 6000, cell: 100, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  const built = buildFrom(cfg, { width, height, west: 6.9, north: 45.1, step: 1 / 1200, z, water: new Uint8Array(width * height) }, { lon: 7.05, lat: 45.0 });
  const mapDir = join(dir, "data", "cache", "map", "test");
  mkdirSync(mapDir, { recursive: true });
  for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(mapDir, k), v);
  for (const sub of ["content/scenes", "content/scripts", "data/map"]) mkdirSync(join(dir, sub), { recursive: true });
  const script: Script = { title: "Invented", beats: [{ id: "eins", text: "Ein zwei drei vier", see: "marks" }, { id: "zwei", text: "fünf sechs", see: "closer" }] };
  const timing = { words_per_minute: 240, pause: 0, tail: 0, how: "test" };
  const base = { format: 1 as const, title: "Invented", script: "s", stage: "test", timing, groups: [], status: "draft" as const };
  const wide: SceneFile = { ...base, camera: [{ at: "eins", look: [0, 0], width_km: 10 }, { at: "eins", seconds: 1.5, look: [1000, 0], width_km: 8 }], texts: [], groups: [{ id: "g", kind: "romans", element: "counter.foot", side: "rome", count: 3, basis: "invented", keys: [{ at: "eins", line: [[-2000, 0], [2000, 0]] }, { at: "eins", seconds: 1.5, line: [[-1000, 500], [3000, 500]] }] }] };
  const near: SceneFile = { ...base, camera: [{ at: "eins", look: [0, 0], width_km: 3 }], texts: [], on_screen: [{ from: "zwei", to: "zwei.end", why: "test: the cut" }] };
  writeFileSync(join(dir, "content", "scenes", "wide.json"), JSON.stringify(wide));
  writeFileSync(join(dir, "content", "scenes", "near.json"), JSON.stringify(near));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  return dir;
}

for (const look of ["blocks", "painted"]) test(`Film in ${look}: one worker and three give the same bytes; every frame is there, across chunk borders and the cut`, { skip: !hasTools && "Chrome or ffmpeg not found" }, async () => {
  const dir = inventedFilm();
  const { shots, seconds } = scriptCut(dir, "s");
  assert.deepEqual(shots.map((s) => s.scene), ["wide", "near"]);
  assert.equal(seconds, 1.5);
  const chunks = chunksOf(shots, 30, 10);
  assert.ok(chunks.length >= 5);
  const site = sceneSite(dir, "test", "/web/film.ts", ROOT);
  const o = { w: 320, h: 180, fps: 30, chunk: 10, look: { look }, mark: "DRAFT", stall: 120000 };
  const jobs = chunks.map((c) => ({ scene: c.scene, first: c.first, count: c.count, index: c.index }));
  const one = await renderJobs(dir, site, jobs, join(dir, "one.mp4"), { ...o, workers: 1 });
  const three = await renderJobs(dir, site, jobs, join(dir, "three.mp4"), { ...o, workers: 3 });
  assert.equal(one.sha256, three.sha256, "the number of workers changed the film");
  assert.equal(one.frames, 45);
  assert.match(one.drawnBy, look === "blocks" ? /SwiftShader/ : /^$/, "a film is drawn without the graphics card");
  const probe = execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=nb_read_frames,width,height,r_frame_rate", "-of", "json", one.file], { encoding: "utf8" });
  const s = (JSON.parse(probe) as { streams: { nb_read_frames: string; width: number; height: number; r_frame_rate: string }[] }).streams[0]!;
  assert.deepEqual([Number(s.nb_read_frames), s.width, s.height, s.r_frame_rate], [45, 320, 180, "30/1"]);
});
