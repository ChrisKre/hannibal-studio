/**
 * Sound cues (#324): the elements' default cues follow the picture, hand cues replace or silence them, every cue
 * stretches with the beats and is cut where the scene leaves the screen, the check knows the catalogue and gestures,
 * the studio operations add, retime and remove cues, and the plan plays the catalogue's files fitted to each cue.
 * Invented scenes in temporary folders, never the Rhône half.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import type { Sound } from "../src/sound/catalogue.ts";
import { cueProblems, defaultCues, sceneCues } from "../src/sound/cues.ts";
import { soundPlan } from "../src/sound/plan.ts";
import { fitCue, renderStems, wav } from "../src/sound/render.ts";
import { applyOp, type Context, type Files } from "../src/studio/ops.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

// Three beats of 10 words at 60 a minute: 10 s each, no pause.
const script: Script = {
  title: "Erfunden",
  beats: ["a", "b", "c"].map((id) => ({ id, text: "eins zwei drei vier fünf sechs sieben acht neun zehn.", see: "Something moves" })),
} as Script;
const still = (at: string, x: number, alpha = 1) => ({ at, points: [[x, 0], [x, 50]], alpha });
function sceneFile(extra: Partial<SceneFile> = {}): SceneFile {
  return {
    format: 1, title: "Erfunden", script: "s", stage: "test",
    timing: { words_per_minute: 60, pause: 0, tail: 0, how: "test" },
    camera: [{ at: "a", look: [0, 0], width_km: 2 }],
    groups: [
      // A boat that rows from 2 s to 6 s into beat a, and a second boat rowing at the same time.
      { id: "kahn", element: "boat", side: "carthage", count: 2, basis: "invented", keys: [still("a", 0), { at: "a +2", seconds: 4, points: [[400, 0], [400, 50]] }] },
      { id: "kahn2", element: "boat", side: "carthage", count: 2, basis: "invented", keys: [still("a", 100), { at: "a +3", seconds: 4, points: [[500, 0], [500, 50]] }] },
      // Elephants seen twice: they trumpet once.
      { id: "dickhaeuter", element: "elephant", side: "carthage", count: 2, basis: "invented", keys: [still("a +1", 900, 0), { at: "a +1", seconds: 0.5, alpha: 1 }, { at: "a +5", alpha: 0 }, { at: "c", alpha: 1 }] },
      // Horses swim while they are seen: beat b.
      { id: "pferde", element: "horse", side: "carthage", count: 2, basis: "invented", keys: [still("a", 700, 0), { at: "b", alpha: 1 }, { at: "b.end", alpha: 0 }] },
      { id: "rom", element: "counter.foot", side: "rome", count: 1, basis: "invented", keys: [{ at: "a", points: [[2000, 0]], alpha: 1 }] },
      { id: "karthago", element: "counter.foot", side: "carthage", count: 1, basis: "invented", keys: [{ at: "a", points: [[2100, 0]], alpha: 1 }] },
    ],
    texts: [],
    fights: [{ a: "rom", b: "karthago", from: "c +2", to: "c +6", loser: "rom", assume: "test" }],
    ...extra,
  } as SceneFile;
}
const scene = (f: SceneFile, seconds: Record<string, number> = {}) => resolve(f, script, null, seconds);

const sound = (id: string, more: Partial<Sound> = {}): Sound => ({ id, kind: "effect", what: id, stands_for: id, status: "proposal", version: 1, file: `${id}.wav`, licence: "cc0-1.0", seconds: 2, ...more }) as Sound;

test("Cues: elements bring their defaults; boats row while they move, horses swim while seen, an elephant trumpets once, a fight clashes", () => {
  const cues = sceneCues(scene(sceneFile()));
  const of = (s: string) => cues.filter((c) => c.sound === s);
  // Two boats rowing at once are one stretch of oars, from the first start to the last stop.
  assert.equal(of("oars-steady").length, 1);
  const oars = of("oars-steady")[0]!;
  assert.ok(Math.abs(oars.start - 2) <= 0.15 && Math.abs(oars.end - 7) <= 0.15, `${oars.start}–${oars.end}`);
  assert.deepEqual(oars.ids, ["auto:oars-steady:kahn", "auto:oars-steady:kahn2"]);
  const horses = of("horses-swimming");
  assert.equal(horses.length, 1);
  assert.ok(Math.abs(horses[0]!.start - 10) <= 0.15 && Math.abs(horses[0]!.end - 20) <= 0.15);
  // Seen twice, heard once, when first seen.
  assert.equal(of("elephant-trumpet").length, 1);
  assert.ok(Math.abs(of("elephant-trumpet")[0]!.start - 1) <= 0.15);
  assert.deepEqual(of("fight-clash").map((c) => [c.start, c.end, c.id]), [[22, 26, "auto:fight-clash:rom-karthago"]]);
  // Counters bring nothing: sound is sparse.
  assert.equal(cues.length, 4);
});

test("Cues: hand cues play from beat + offset until a beat; they stretch with the beats when the voice makes them longer", () => {
  const f = sceneFile({ sounds: [{ sound: "crowd-shout", at: "b +5", until: "b.end", gain: -18 }, { sound: "impact-low", at: "c" }] });
  const lengths = (s: string) => (s === "impact-low" ? 3 : undefined);
  const before = sceneCues(scene(f), lengths).filter((c) => c.from === "hand");
  assert.deepEqual(before.map((c) => [c.sound, c.start, c.end, c.gain]), [["crowd-shout", 15, 20, -18], ["impact-low", 20, 23, undefined]]);
  // Beat b read in 20 s instead of 10: the offset stretches with it, the end stays the beat's end.
  const after = sceneCues(scene(f, { b: 20 }), lengths).filter((c) => c.from === "hand");
  assert.deepEqual(after.map((c) => [c.start, c.end]), [[20, 30], [30, 33]]);
  // And the defaults move with the picture: the fight now starts 10 s later.
  assert.equal(sceneCues(scene(f, { b: 20 })).find((c) => c.sound === "fight-clash")!.start, 32);
});

test("Cues: a hand cue with a default's id replaces it, off takes it away; a scene is heard only while it is on screen", () => {
  const replaced = sceneCues(scene(sceneFile({ sounds: [{ id: "auto:oars-steady:kahn", sound: "paddles-splash", at: "a +2", until: "a +6" }, { id: "auto:elephant-trumpet", off: true }] })));
  assert.equal(replaced.some((c) => c.sound === "elephant-trumpet"), false);
  assert.deepEqual(replaced.filter((c) => c.sound === "paddles-splash").map((c) => [c.start, c.end, c.from]), [[2, 6, "hand"]]);
  // kahn2 still rows by default.
  assert.deepEqual(replaced.find((c) => c.sound === "oars-steady")!.ids, ["auto:oars-steady:kahn2"]);
  // On screen only in beat b and the first half of c: the horses play there, the fight is cut at 25 s, the oars are gone.
  const cut = sceneCues(scene(sceneFile({ on_screen: [{ from: "b", to: "c +5", why: "test" }] })));
  assert.deepEqual(cut.map((c) => c.sound).sort(), ["elephant-trumpet", "fight-clash", "horses-swimming"]);
  assert.deepEqual(cut.filter((c) => c.sound === "fight-clash").map((c) => [c.start, c.end]), [[22, 25]]);
  // The elephants are first seen on screen at 20 s (beat c), not at 1 s when the scene is off screen.
  assert.equal(cut.find((c) => c.sound === "elephant-trumpet")!.start, 20);
});

test("Cues: the scene refuses cues it cannot read; the check knows the catalogue and gestures", () => {
  assert.throws(() => scene(sceneFile({ sounds: [{ sound: "x", at: "b", until: "a" }] })), /"until" comes before "at"/);
  assert.throws(() => scene(sceneFile({ sounds: [{ sound: "x", at: "nirgends" }] })), /names no beat/);
  assert.throws(() => scene(sceneFile({ sounds: [{ id: "eigen", off: true }] })), /"off" takes away an element's default/);
  assert.throws(() => scene(sceneFile({ sounds: [{ sound: "x", at: "a", until: "b", seconds: 2 }] })), /seconds or until, not both/);
  const catalogue = [sound("oars-steady"), sound("horses-swimming"), sound("elephant-trumpet"), sound("fight-clash"), sound("horn-signal", { gesture: true }), sound("drum", { status: "wanted", file: undefined })];
  const s = scene(sceneFile({ sounds: [{ sound: "horn-signal", at: "c" }, { sound: "horn-signal", at: "c +4", why: "a signal to attack, which no source names: the picture's gesture" }, { sound: "drum", at: "a" }, { sound: "nichts", at: "a" }, { id: "auto:oars-steady:niemand", sound: "oars-steady", at: "a" }] }));
  const problems = cueProblems(s, catalogue);
  const errors = problems.filter((p) => p.level === "error").map((p) => p.text);
  assert.equal(errors.length, 4, errors.join("\n"));
  assert.match(errors.join("\n"), /horn-signal" is a gesture.*say in "why"/);
  assert.match(errors.join("\n"), /"drum" is wanted, not taken yet/);
  assert.match(errors.join("\n"), /no sound "nichts" in the catalogue/);
  assert.match(errors.join("\n"), /auto:oars-steady:niemand.*no element of the scene brings a default/);
  // Without the catalogue the defaults play placeholders: a warning each, not an error.
  assert.deepEqual(cueProblems(scene(sceneFile()), []).map((p) => p.level), ["warning", "warning", "warning", "warning"]);
  assert.equal(defaultCues(scene(sceneFile())).filter((c) => c.sound === "oars-steady").length, 2);
});

test("Cues: the studio operations add, retime and remove cues, and refuse a cue the owner locked", () => {
  const ctx: Context = { script: () => script };
  const files: Files = { s: sceneFile() };
  applyOp(files, { scene: "s", op: "add", target: "sounds", value: { sound: "crowd-shout", at: "b", seconds: 3 } }, "agent", ctx);
  applyOp(files, { scene: "s", op: "retime", target: "sounds/0", until: "b.end" }, "agent", ctx);
  assert.deepEqual(files.s!.sounds, [{ sound: "crowd-shout", at: "b", until: "b.end" }]);
  applyOp(files, { scene: "s", op: "add", target: "sounds", value: { id: "auto:elephant-trumpet", off: true } }, "agent", ctx);
  assert.equal(sceneCues(scene(files.s!)).some((c) => c.sound === "elephant-trumpet"), false);
  applyOp(files, { scene: "s", op: "remove", target: "sounds/1" }, "agent", ctx);
  assert.equal(sceneCues(scene(files.s!)).some((c) => c.sound === "elephant-trumpet"), true);
  files.s!.sounds![0]!.locked = true;
  assert.throws(() => applyOp(files, { scene: "s", op: "remove", target: "sounds/0" }, "agent", ctx), /locked/);
});

test("Cues in the plan: the catalogue's file fitted to the cue (looped, faded), the same bytes every time; a missing file plays a placeholder", () => {
  const dir = mkdtempSync(join(tmpdir(), "cues-"));
  made.push(dir);
  for (const sub of ["content/scenes", "content/scripts", "content/sounds/files"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(sceneFile({ sounds: [{ sound: "tone", at: "b", until: "b.end", gain: -6 }] })));
  // A 1 s tone of 440 Hz at 8 kHz: the plan loops it over the 10 s of beat b.
  const rate = 8000;
  const tone = new Float32Array(rate).map((_, i) => 0.5 * Math.sin((i / rate) * 2 * Math.PI * 440));
  writeFileSync(join(dir, "content", "sounds", "files", "tone.wav"), wav(tone, rate));
  writeFileSync(join(dir, "content", "sounds", "tone.json"), JSON.stringify(sound("tone", { seconds: 1, sha256: "ab".repeat(32) })));
  const plan = soundPlan(dir, "s");
  const cue = plan.clips.find((c) => c.track === "sound" && c.cue?.sound === "tone")!;
  // Beat b's voice starts at 10 s: the cue starts in the pause just before its first word.
  assert.deepEqual([cue.start, cue.end, cue.gain, "file" in cue.source && cue.source.file], [9.97, 20, -6, "content/sounds/files/tone.wav"]);
  assert.deepEqual(plan.moved?.filter((m) => m.startsWith("tone")), ["tone@0: 10 → 9.97 s"]);
  // The defaults have no files in this catalogue: they play placeholders, and the plan says so.
  assert.ok(plan.placeholders.includes("sound"));
  const a = renderStems(dir, plan), b = renderStems(dir, plan);
  assert.deepEqual(Buffer.from(a.sound.buffer), Buffer.from(b.sound.buffer));
  // The loop keeps sounding through the whole cue: no gap where the file ends.
  const r = plan.rate;
  for (const t of [11, 13.5, 16, 19]) {
    const part = a.sound.slice(Math.round(t * r), Math.round((t + 0.25) * r));
    assert.ok(Math.sqrt(part.reduce((s, v) => s + v * v, 0) / part.length) > 0.1, `silent at ${t} s`);
  }
  // fitCue alone: as long as asked, faded at both ends, peak at 0.9.
  const fitted = fitCue(tone, 3.3, 0.1, rate);
  assert.equal(fitted.length, Math.round(3.3 * rate));
  assert.equal(fitted[0], 0);
  assert.ok(Math.max(...fitted.map(Math.abs)) <= 0.9 + 1e-6);
});

test("Cues: a sound that would start inside a word moves to the nearest pause; one that comes in with a cut only later, never before its scene is on screen", async () => {
  const { outOfWord } = await import("../src/sound/words.ts");
  // 10 ms frames: speech 0–1 s, a pause 1.00–1.10 s, speech 1.10–2.00 s, a pause 2.00–2.20 s, speech after.
  const active = new Uint8Array(300).map((_, f) => (f < 100 || (f >= 110 && f < 200) || f >= 220 ? 1 : 0));
  assert.equal(outOfWord(active, 1.05), 1.05, "already in a pause");
  assert.equal(outOfWord(active, 1.2), 1.06, "back to the pause before");
  assert.equal(outOfWord(active, 1.9), 2.03, "on to the pause after, which is nearer");
  assert.equal(outOfWord(active, 1.2, true), 2.03, "a cut: only later");
  assert.equal(outOfWord(active, 0.5, false, 0.4), 1.03, "never before its scene comes on screen");
});
