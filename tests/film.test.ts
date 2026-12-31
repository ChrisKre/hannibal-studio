/**
 * The film (#15, #332) and the cards (#333): the cut from on_screen spans, chunks that do not depend on the number of
 * workers, a render in headless Chrome that gives the same bytes with one worker and three and loses no frame at a
 * chunk border, and the cards of an invented episode. Invented data, temporary folders, free ports.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, test } from "node:test";
import { chunksOf, cutOf, frameCount, sceneAt, withSpots } from "../src/film/cut.ts";
import { renderJobs, scriptCut } from "../src/film/film.ts";
import { pageAt } from "../src/kits/book/pages.ts";
import { chromePath } from "../src/map/stills.ts";
import { type Card, cardScene, cardsOf, END_FREE, nextEpisode, standsOf } from "../src/scene/cards.ts";
import { sceneSite } from "../src/scene/command.ts";
import { inventedStage } from "./invented-stage.ts";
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
  // The clock's rounding leaves no gap.
  assert.deepEqual(cutOf([{ id: "a", spans: [[0, 5]], seconds: 10.001 }, { id: "b", spans: [[5, 10]], seconds: 10.001 }]).shots.map((x) => x.to), [5, 10.001]);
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

test("Spot: a scene that opens on its own spot has chunks of its own for that time, and never opens over nothing", () => {
  const cut = () => cutOf([{ id: "wide", spans: null, seconds: 10 }, { id: "near", spans: [[2, 6]], seconds: 10 }]).shots;
  const spot = { seconds: 1.8, on: [0, 0] as [number, number] };
  const all = chunksOf(withSpots(cut(), [{ scene: "near", at: 2, spot }]), 30, 60);
  assert.deepEqual(all.slice(1, 4).map((c) => [c.scene, c.first, c.count, c.opens?.under]), [["near", 60, 54, "wide"], ["near", 114, 6, undefined], ["near", 120, 60, undefined]]);
  assert.deepEqual(chunksOf(cut(), 30, 60).filter((c) => "opens" in c), [], "without the entry nothing changes");
  assert.throws(() => withSpots(cut(), [{ scene: "wide", at: 0, spot }]), /no other scene/);
  assert.throws(() => withSpots(cut(), [{ scene: "near", at: 2, spot: { ...spot, seconds: 5 } }]), /not on screen long enough/);
});

const episode = {
  number: 4,
  title: "Über Rhône und Alpen",
  parts: [
    { id: "kalt", title: "Kalter Anfang", block: "cold-open" },
    { id: "vorspann", title: "Vorspann", block: "title" },
    { id: "eins", title: "Der Fluss" },
    { id: "zwei", title: "Die Berge", page: "black" as const },
  ],
};

test("Cards: one title card, a chapter per told part, a 20 s end screen that names the next episode", () => {
  const next = nextEpisode(episode, [episode, { number: 6, title: "Später", parts: [] }, { number: 5, title: "Ticinus", parts: [] }]);
  assert.equal(next?.title, "Ticinus");
  const cards = cardsOf(episode, next);
  assert.deepEqual(cards.map((c) => c.id), ["title", "chapter-eins", "chapter-zwei", "end"]);
  const [title, one, two, end] = cards as [Card, Card, Card, Card];
  assert.deepEqual([title.over, title.main], ["Folge 4", episode.title]);
  assert.deepEqual([one.over, two.over, two.main], ["Kapitel 1", "Kapitel 2", "Die Berge"]);
  assert.deepEqual([one.page, two.page], ["parchment", "black"], "a dark moment asks for the black page");
  assert.deepEqual([end.seconds, end.over, end.main, end.free], [20, "Nächste Folge", "Ticinus", END_FREE]);
  assert.equal(cardsOf(episode, null).at(-1)!.main, "Ende der Serie");
  assert.throws(() => cardsOf(episode, null, [], null as never), /has no cards/);
  for (const box of END_FREE) assert.ok(box[0] >= 0 && box[1] >= 0 && box[0] + box[2] <= 1280 && box[1] + box[3] <= 720);
});

test("Cards: the title opens the map where the episode says, a chapter shows its own land; no card looks past the stage", () => {
  const opens = { look: [-364000, -137000], width_km: 430 }, own = { look: [100000, 200000], width_km: 500 };
  const cards = cardsOf({ ...episode, opens, parts: episode.parts.map((p) => (p.id === "zwei" ? { ...p, opens: own } : p)) }, null);
  const seen = cards.map((c) => {
    const { file, script, seconds } = cardScene(c);
    const s = resolveScene(file, script, null, seconds);
    assert.equal(s.seconds, c.seconds);
    // The campaign stage is 2,400 × 1,350 km round 0, 0.
    for (const { look, width_km } of c.camera) assert.ok(Math.abs(look[0]!) + width_km * 500 <= 1200000 && Math.abs(look[1]!) + (width_km * 500 * 9) / 16 <= 675000, `${c.id} looks past the stage`);
    return [momentOf(s, 0).view, momentOf(s, c.seconds).view];
  });
  const near = (v: { x: number; y: number; mpu: number }, w: typeof own) => Math.hypot(v.x - w.look[0]!, v.y - w.look[1]!) < 1 && Math.abs(v.mpu * 1280 - w.width_km * 1000) < 1;
  assert.ok(!near(seen[0]![0]!, opens) && near(seen[0]![1]!, opens), "the title ends where the story begins");
  assert.ok(near(seen[1]![0]!, opens) && near(seen[2]![0]!, own));
  // The page: the whole picture is map at first, then the window, and at the end the fire has burnt all of it.
  const title = cards[0]!, at = (t: number) => pageAt(title, t, [0.5, 0.5]);
  assert.deepEqual(at(0).windows[0]!.map, [640, 360, 1280]);
  assert.ok(at(0).windows[0]!.wider! > 800 && at(2).windows[0]!.wider! < 1 && at(2).windows[0]!.map[2] < 1100);
  assert.deepEqual([at(5).burn!.k, at(7.9).burn!.k, at(7.9).windows[0]!.map[2]], [0, 1, 1280]);
});

test("Cards: the map shows how things stood when the episode's story begins, the end screen how they stand after it", () => {
  const on = (id: string, from?: string, to?: string) => ({ id, ...(from ? { date: { from, sure: "guessed", ...(to ? { to } : {}) } } : {}) });
  const steps = [on("old", "230"), on("landing", "218-09"), on("undated"), on("siege", "210"), on("deal", "209", "208"), on("fall", "207"), on("peace", "201")];
  const of = (span: { from: string; to?: string }, ...events: string[]) => standsOf({ number: 1, title: "Erfunden", span, events }, steps, 218);
  // "old" and "peace" are only looked back and ahead to.
  assert.deepEqual(of({ from: "210", to: "207" }, "old", "siege", "fall", "peace"), { begins: { after: "undated" }, ends: { after: "fall" } });
  assert.deepEqual(of({ from: "218-11" }, "landing"), { begins: { year: 219 }, ends: { year: 219 } }, "September lies before a span from November");
  assert.deepEqual(of({ from: "208" }, "deal"), { begins: { after: "siege" }, ends: { after: "deal" } }, "dated 209 to 208, and nothing else is of 208");
  assert.deepEqual(of({ from: "230" }, "old"), { begins: { year: 231 }, ends: { after: "old" } }, "nothing comes before the first event");
  assert.deepEqual(standsOf({ number: 1, title: "Erfunden" }, steps, 218), { begins: { year: 218 }, ends: { year: 218 } });
  const cards = cardsOf({ ...episode, span: { from: "210", to: "207" }, events: ["siege", "fall"] }, null, steps);
  assert.deepEqual(cards.map((c) => cardScene(c).file.realms![0]!.after), ["undated", "undated", "undated", "fall"]);
});

/** An invented stage (tests/invented-stage.ts) with two scenes of one script cut between them. */
function inventedFilm(): string {
  const dir = temp();
  inventedStage(dir, "test");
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

test("Film: one worker and three give the same bytes; every frame is there, across chunk borders and the cut", { skip: !hasTools && "Chrome or ffmpeg not found" }, async () => {
  const dir = inventedFilm();
  const { shots, seconds } = scriptCut(dir, "s");
  assert.deepEqual(shots.map((s) => s.scene), ["wide", "near"]);
  assert.equal(seconds, 1.5);
  const chunks = chunksOf(shots, 30, 10);
  assert.ok(chunks.length >= 5);
  const site = sceneSite(dir, "/web/film.ts", ROOT);
  const o = { w: 320, h: 180, fps: 30, chunk: 10, mark: "DRAFT", stall: 120000 };
  const jobs = chunks.map((c) => ({ scene: c.scene, first: c.first, count: c.count, index: c.index }));
  const one = await renderJobs(dir, site, jobs, join(dir, "one.mp4"), { ...o, workers: 1 });
  const three = await renderJobs(dir, site, jobs, join(dir, "three.mp4"), { ...o, workers: 3 });
  assert.equal(one.sha256, three.sha256, "the number of workers changed the film");
  assert.equal(one.frames, 45);
  assert.match(one.drawnBy, /SwiftShader/, "a film is drawn without the graphics card");
  const probe = execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=nb_read_frames,width,height,r_frame_rate", "-of", "json", one.file], { encoding: "utf8" });
  const s = (JSON.parse(probe) as { streams: { nb_read_frames: string; width: number; height: number; r_frame_rate: string }[] }).streams[0]!;
  assert.deepEqual([Number(s.nb_read_frames), s.width, s.height, s.r_frame_rate], [45, 320, 180, "30/1"]);
});

test("Spot: two stages in one picture, the same bytes with one worker and two, then the close scene alone", { skip: !hasTools && "Chrome or ffmpeg not found" }, async () => {
  const dir = inventedFilm();
  inventedStage(dir, "close");
  const file = join(dir, "content", "scenes", "near.json");
  const near = JSON.parse(readFileSync(file, "utf8")) as SceneFile;
  const write = (opens: object) => writeFileSync(file, JSON.stringify({ ...near, stage: "close", on_screen: [{ ...near.on_screen![0]!, opens }] }));
  const o = { w: 320, h: 180, fps: 30, chunk: 10, stall: 120000 };
  const site = sceneSite(dir, "/web/film.ts", ROOT);
  const chunks = () => chunksOf(scriptCut(dir, "s").shots, 30, 10, 28, 40);
  const draw = (name: string, workers: number, jobs = chunks()) => renderJobs(dir, site, jobs, join(dir, `${name}.mp4`), { ...o, workers });
  const frames = (f: string) => execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "framemd5", "-"], { encoding: "utf8" }).split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop()!.trim());
  write({ seconds: 0.2, on: [0, 0] });
  // The plain cut, in the same chunks: the encoder starts afresh at each.
  const cut = await draw("cut", 1, chunks().map(({ opens: _, ...c }) => c));
  const [one, two] = [await draw("one", 1), await draw("two", 2)];
  assert.equal(one.sha256, two.sha256, "the number of workers changed the film");
  const [was, now] = [frames(cut.file), frames(one.file)];
  assert.equal(now.length, 12);
  // The cut lies at frame 30. The opening takes six frames, and nothing outside of them changes.
  assert.deepEqual([now.slice(0, 2), now.slice(8)], [was.slice(0, 2), was.slice(8)]);
  for (let i = 2; i < 7; i++) assert.notEqual(now[i], was[i], `frame ${i} shows only one scene`);
});
