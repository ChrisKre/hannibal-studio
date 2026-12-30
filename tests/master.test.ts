/**
 * The finished film in one command (#327): cards as gaps in the script's clock, so that picture, sound, subtitles and
 * chapters stay together; what keeps a film from the upload; and a whole review cut of an invented episode. Invented
 * data, temporary folders, free ports.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { heard, master } from "../src/film/master.ts";
import { chapterProblems, chaptersOf, description, later, masterJobs, type PartStart, placeCards, srt, stamp, SUBTITLE, subtitles } from "../src/film/timeline.ts";
import { chromePath } from "../src/map/stills.ts";
import { cardsOf } from "../src/scene/cards.ts";
import type { Sentence } from "../src/sound/mix.ts";
import { withGaps } from "../src/sound/mix.ts";
import type { SoundPlan } from "../src/sound/plan.ts";
import { inventedStage } from "./invented-stage.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const has = (f: () => unknown) => {
  try {
    f();
    return true;
  } catch {
    return false;
  }
};
const hasTools = has(chromePath) && has(() => execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }));

const parts: PartStart[] = [
  { id: "kalt", title: "Kalter Anfang", block: "cold-open", at: 0 },
  { id: "vorspann", title: "Vorspann", block: "title", at: 20 },
  { id: "eins", title: "Der Fluss", at: 23.01 },
  { id: "zwei", title: "Die Berge", at: 60 },
  { id: "drei", title: "Nicht erzählt", at: null },
];
const cards = cardsOf({ number: 4, title: "Erfunden", parts }, null);

test("Cards: the intro after the cold open, a chapter card per told part, the end last; no title card where a beat says the title", () => {
  const placed = placeCards(cards, parts, 90);
  assert.deepEqual(placed.map((p) => [p.card.id, p.at]), [["intro", 20], ["chapter-eins", 23.01], ["chapter-zwei", 60], ["end", 90]]);
  const untitled = parts.filter((p) => p.block !== "title");
  assert.deepEqual(placeCards(cards, untitled, 90).slice(0, 3).map((p) => [p.card.id, p.at]), [["intro", 23.01], ["title", 23.01], ["chapter-eins", 23.01]]);
  // The clock: at a card's own second its part begins with the card; what is spoken there comes after it.
  assert.equal(later(placed, 20), 0);
  assert.equal(later(placed, 20, true), 6);
  assert.equal(later(placed, 60, true), 12);
});

test("Frames: every frame of the script once and in order, the cards between them, no frame of the part before after a card", () => {
  const placed = placeCards(cards, parts, 90);
  const jobs = masterJobs([{ scene: "a", from: 0, to: 23.01 }, { scene: "b", from: 23.01, to: 90 }], placed, 30, 300);
  assert.deepEqual(jobs.map((j) => j.index), jobs.map((_, i) => i));
  const scenes = jobs.flatMap((j) => ("scene" in j ? Array.from({ length: j.count }, (_, k) => j.first + k) : []));
  assert.deepEqual(scenes, Array.from({ length: 2700 }, (_, i) => i));
  assert.equal(jobs.reduce((n, j) => n + j.count, 0), (90 + 6 + 3 + 3 + 20) * 30);
  const after = jobs[jobs.findIndex((j) => "card" in j && j.card.id === "chapter-eins") + 1]!;
  assert.ok("scene" in after && after.scene === "b" && after.first === 691, "the first frame at or after 23.01 s");
});

test("Sound: music plays on under a card, voice and single sounds wait, ambience runs through", () => {
  const clip = (track: "voice" | "sound" | "music", id: string, start: number, end: number) => ({ track, id, start, end, gain: 0, source: { file: "x", sha: "" }, ...(track === "voice" ? {} : { cue: { sound: id, ids: [id], fade: 0, from: "hand" as const, cause: "" } }) });
  const plan = { seconds: 90, clips: [clip("voice", "v", 60, 65), clip("sound", "ruf", 59.6, 61), clip("sound", "fluss", 50, 80), clip("sound", "frueher", 57, 58), clip("music", "m1", 0, 61), clip("music", "m2", 59, 90)] } as unknown as SoundPlan;
  const p = withGaps(plan, [{ at: 60, seconds: 3 }, { at: 90, seconds: 20 }], new Set(["fluss"]));
  assert.equal(p.seconds, 113);
  const at = Object.fromEntries(p.clips.map((c) => [c.id, [c.start, Math.round(c.end * 10) / 10]]));
  // The change of music was moved 0.3 s out of a word: it still belongs to the part, and to the intro before it.
  const moved = { ...plan, clips: plan.clips.map((c) => (c.id === "m2" ? { ...c, start: 59.3 } : c)) };
  assert.equal(withGaps(moved, [{ at: 60, seconds: 6 }], new Set()).clips.find((c) => c.id === "m2")!.start, 59.3);
  const carried = withGaps(plan, [{ at: 60, seconds: 3, carries: true }], new Set()).clips.filter((c) => c.track === "music");
  assert.deepEqual(carried.map((c) => [c.start, c.end]), [[0, 64], [62, 93]], "a chapter card keeps the last part's music");
  assert.deepEqual(at, { v: [63, 68], ruf: [62.6, 64], fluss: [50, 83], frueher: [57, 58], m1: [0, 61], m2: [59, 113] });
});

test("Chapters: from 00:00, on the film's clock, YouTube's rules named when they are broken", () => {
  const gaps = placeCards(cards, parts, 90);
  const c = chaptersOf(parts, gaps);
  assert.deepEqual(c, [{ at: 0, title: "Kalter Anfang" }, { at: 29, title: "Der Fluss" }, { at: 69, title: "Die Berge" }]);
  assert.deepEqual(chapterProblems(c, 122), []);
  assert.match(chapterProblems(c.slice(0, 2), 32).join(" "), /2 chapters.*"Der Fluss" lasts 3 s/);
  assert.equal(stamp(3725), "1:02:05");
  const text = description({ question: "Wie?", sources: "Quellen: https://example.org", chapters: c, credits: ["\"Lied\" von X, CC BY 4.0"] });
  assert.match(text, /^Wie\?\n\nQuellen: .*\n\nKapitel\n00:00 Kalter Anfang\n00:29 Der Fluss\n/);
});

test("Subtitles: at most two lines of 42 letters, in order, never over one another, no word lost", () => {
  const long = "Mit rund hunderttausend Mann überschreitet Hannibal den Ebro und unterwirft unter schweren Verlusten das Land bis zu den Pyrenäen, einen Teil des Heeres lässt er dort zurück.";
  const cues = subtitles([{ from: 1, to: 11, text: long }, { from: 11.2, to: 12, text: "Kurz." }]);
  assert.equal(cues.map((c) => c.text.replace(/\n/g, " ")).join(" "), `${long} Kurz.`);
  for (const [i, c] of cues.entries()) {
    const lines = c.text.split("\n");
    assert.ok(lines.length <= SUBTITLE.lines && lines.every((l) => l.length <= SUBTITLE.line), c.text);
    assert.ok(c.to > c.from && (i === 0 || c.from >= cues[i - 1]!.to));
  }
  assert.match(srt(cues), /^1\n00:00:01,000 --> 00:00:\d\d,\d{3}\nMit rund/);
  // A pause that cannot be heard: the beat's words are spread over its speech instead of being lost.
  const s = heard([{ beat: "a", index: 1, from: 0, to: 4 } as Sentence], () => "Eins zwei. Drei vier.");
  assert.deepEqual(s.map((x) => x.text), ["Eins zwei.", "Drei vier."]);
  assert.equal(s[1]!.to, 4);
});

/** An invented episode of two short scenes on an invented stage; the cards' stage is the same invented ground. */
function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "master-"));
  made.push(dir);
  inventedStage(dir, "test");
  inventedStage(dir, "campaign", 125);
  mkdirSync(join(dir, "data", "map", "realms"), { recursive: true });
  writeFileSync(join(dir, "data", "map", "borders.json"), JSON.stringify({ lines: [] }));
  writeFileSync(join(dir, "data", "map", "realms", "hannibal.json"), JSON.stringify({ campaign: "hannibal", sides: {}, areas: [] }));
  for (const sub of ["scenes", "scripts", "episodes", "music", "facts"]) mkdirSync(join(dir, "content", sub), { recursive: true });
  const put = (path: string, v: unknown) => writeFileSync(join(dir, "content", path), JSON.stringify(v));
  put("scripts/s.json", { title: "Erfunden", beats: [{ id: "a", text: "Ein Heer steht am Fluss.", see: "marks", without_fact: "guess" }, { id: "b", text: "Folge eins.", see: "title", without_fact: "label" }, { id: "c", text: "Dann zieht es weiter.", see: "marks", without_fact: "guess" }] });
  put("scenes/s.json", { format: 1, title: "Erfunden", script: "s", stage: "test", status: "draft", timing: { words_per_minute: 200, pause: 0.1, tail: 0, how: "test" }, camera: [{ at: "a", look: [0, 0], width_km: 8 }], groups: [], texts: [] });
  put("episodes/e.json", { number: 1, title: "Erfunden", status: "draft", span: { from: "218" }, question: "Wohin zieht das Heer?", script: "s", parts: [{ id: "kalt", title: "Am Fluss", block: "cold-open" }, { id: "titel", title: "Titel", block: "title" }, { id: "weg", title: "Der Weg" }, { id: "spaet", title: "Später" }] });
  put("music/s.json", { format: 1, script: "s", episode: "e", why: "test", sections: [["kalt", "a"], ["titel", "b"], ["weg", "c"]].map(([part, from]) => ({ part, from, mood: "test", takes: ["x", "y"] })) });
  return dir;
}

test("The upload is refused with what is missing; the review cut without a picture works all the same", async () => {
  const dir = project();
  const said: string[] = [];
  const log = console.log;
  console.log = (...x) => said.push(x.join(" "));
  try {
    assert.equal(await master(dir, ["e", "--no-picture"]), 0);
    const out = join(dir, "renders", "master", "e-draft");
    assert.ok(!existsSync(join(out, "e-draft.mp4")));
    assert.match(readFileSync(join(out, "check.md"), "utf8"), /Not for YouTube yet[\s\S]*scenes that are still drafts: s[\s\S]*parts without a chapter.*spaet/);
    // The third beat is spoken after the intro (6 s) and its chapter card (3 s).
    const third = /3\n00:00:(\d\d),(\d+) -->.*\nDann zieht es weiter\./.exec(readFileSync(join(out, "untertitel.de.srt"), "utf8"));
    assert.ok(third && Number(third[1]) >= 11, "the subtitles follow the film's clock");
    // The upload refuses before anything is drawn: these stages could be, so the list is what stops it.
    assert.equal(await master(dir, ["e", "--upload"]), 1);
    assert.match(said.join("\n"), /No upload file[\s\S]*yes to the Release[\s\S]*final voice/);
    assert.ok(!existsSync(join(dir, "renders", "master", "e")));
  } finally {
    console.log = log;
  }
});

test("The review cut: scenes, cards and sound in one file, as long as the clock says", { skip: !hasTools && "Chrome or ffmpeg not found" }, async () => {
  const dir = project();
  assert.equal(await master(dir, ["e", "--size", "160x90"], 2), 0);
  const film = join(dir, "renders", "master", "e-draft", "e-draft.mp4");
  const { streams } = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=codec_name,nb_read_frames,duration", "-of", "json", film], { encoding: "utf8" })) as { streams: { codec_name: string; nb_read_frames: string; duration: string }[] };
  assert.deepEqual(streams.map((s) => s.codec_name), ["h264", "aac"]);
  // 11 words at 200 a minute with three pauses of 0.1 s, the intro, one chapter card, the end screen.
  const seconds = 3.6 + 6 + 3 + 20;
  assert.ok(Math.abs(Number(streams[1]!.duration) - seconds) < 0.1, `sound ${streams[1]!.duration} s`);
  // Two frames a second. ffmpeg's -shortest may drop the last three when the picture ends after the sound.
  const missing = Math.ceil(seconds * 2) - Number(streams[0]!.nb_read_frames);
  assert.ok(missing >= -1 && missing <= 3, `${streams[0]!.nb_read_frames} frames`);
});
