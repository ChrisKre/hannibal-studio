/**
 * Music per part (#325): sections cut at the episode's parts and at marked beats, takes A/B/C side by side, the owner's
 * pick recorded on the episode, tracks crossing at the boundaries and ducked under the voice. An invented episode,
 * script and catalogue of tones in temporary folders.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { beatTimes, type Script } from "../src/scene/model.ts";
import type { Sound } from "../src/sound/catalogue.ts";
import { recordMusicPick } from "../src/sound/command.ts";
import { type MusicFile, musicClips, musicPicks, musicProblems, recordPick, sectionsPlayed, takesOf } from "../src/sound/music.ts";
import { musicTakes, soundPlan } from "../src/sound/plan.ts";
import { renderStems, wav } from "../src/sound/render.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

// Four beats of 10 words at 60 a minute with a 2 s pause: 12 s each.
const script = { title: "Erfunden", beats: ["eins", "zwei", "drei", "vier"].map((id) => ({ id, text: "a b c d e f g h i j.", see: "Something moves" })) } as Script;
const timing = { words_per_minute: 60, pause: 2, tail: 0, how: "test" };
const beats = beatTimes(script, timing);
const parts = ["anfang", "mitte", "ende"];
const music = (): MusicFile => ({
  format: 1, script: "s", episode: "ep", why: "test moods",
  sections: [
    { part: "anfang", from: "eins", mood: "tense", takes: ["m-hoch", "m-tief", "m-mittel"] },
    { part: "mitte", from: "zwei", mood: "calm", takes: ["m-tief", "m-mittel"] },
    { part: "mitte", from: "drei", mark: "the attack begins", mood: "action", takes: ["m-tief", "m-hoch"] },
    { part: "ende", from: "vier", mood: "sad", takes: ["m-mittel", "m-hoch"] },
  ],
});
const track = (id: string): Sound => ({ id, kind: "music", what: id, stands_for: id, status: "proposal", version: 1, mood: "x", tempo: 0, file: `${id}.wav`, licence: "cc-by-4.0", credit: id, sha256: "cd".repeat(32), seconds: 5 }) as Sound;
const catalogue = ["m-hoch", "m-tief", "m-mittel"].map(track);

function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "music-"));
  made.push(dir);
  for (const sub of ["content/scenes", "content/scripts", "content/briefs", "content/episodes", "content/music", "content/sounds/files"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify({ format: 1, title: "E", script: "s", stage: "test", timing, camera: [{ at: "eins", look: [0, 0], width_km: 2 }], groups: [], texts: [] }));
  writeFileSync(join(dir, "content", "briefs", "b.json"), JSON.stringify({ format: 1, script: "s", episode: "ep", version: 1, fidelity: "board", scene: "s", changes: [], header: {}, beats: [] }));
  writeFileSync(join(dir, "content", "episodes", "ep.json"), JSON.stringify({ number: 1, title: "Erfunden", parts: parts.map((id) => ({ id, title: id })) }, null, 2) + "\n");
  writeFileSync(join(dir, "content", "music", "s.json"), JSON.stringify(music()));
  // Three tones, 5 s each, so every section loops its track.
  const rate = 8000;
  for (const [id, hz] of [["m-hoch", 880], ["m-tief", 220], ["m-mittel", 440]] as const) {
    writeFileSync(join(dir, "content", "sounds", "files", `${id}.wav`), wav(new Float32Array(rate * 5).map((_, i) => 0.5 * Math.sin((i / rate) * 2 * Math.PI * hz)), rate));
    writeFileSync(join(dir, "content", "sounds", `${id}.json`), JSON.stringify(track(id)));
  }
  return dir;
}

test("Music: take A plays each section's first track, B the second, C the third or the last there is; the pick wins without a take", () => {
  const m = music();
  assert.deepEqual(takesOf(m).map((t) => t.id), ["a", "b", "c"]);
  const of = (take?: string, picks?: Map<string, never>) => sectionsPlayed(m, beats, 48, take, picks).map((p) => p.sound);
  assert.deepEqual(of("a"), ["m-hoch", "m-tief", "m-tief", "m-mittel"]);
  assert.deepEqual(of("b"), ["m-tief", "m-mittel", "m-hoch", "m-hoch"]);
  assert.deepEqual(of("c"), ["m-mittel", "m-mittel", "m-hoch", "m-hoch"]);
  assert.deepEqual(sectionsPlayed(m, beats, 48).map((p) => [p.section, p.start, p.end]), [["anfang", 0, 12], ["mitte", 12, 24], ["mitte@drei", 24, 36], ["ende", 36, 48]]);
  const picks = new Map([["ende", { section: "ende", sound: "m-hoch", at: "2026-12-16" }]]);
  assert.deepEqual(sectionsPlayed(m, beats, 48, undefined, picks).map((p) => `${p.sound} ${p.from}`), ["m-hoch first", "m-tief first", "m-tief first", "m-hoch picked"]);
  assert.throws(() => sectionsPlayed(m, beats, 48, "d"), /no music take "d"/);
});

test("Music: the same track in neighbouring sections does not restart; different tracks cross over two seconds at the boundary", () => {
  const clips = musicClips(sectionsPlayed(music(), beats, 48, "a"), 48);
  assert.deepEqual(clips.map((c) => [c.sound, c.sections.join("+"), ...c.play]), [["m-hoch", "anfang", 0, 13], ["m-tief", "mitte+mitte@drei", 11, 37], ["m-mittel", "ende", 35, 48]]);
});

test("Music: the check refuses sections off the beats or the parts, a change inside a part without a mark, takes not music", () => {
  assert.deepEqual(musicProblems(music(), beats, parts, catalogue), []);
  const bad = music();
  bad.sections[2]!.mark = undefined;
  bad.sections[3]!.takes = ["m-mittel"];
  bad.sections.push({ part: "anfang", from: "eins", mood: "", takes: ["m-hoch", "geraeusch"] });
  const p = musicProblems(bad, beats, parts, [...catalogue, { ...track("geraeusch"), kind: "effect" }], new Map([["nirgends", { section: "nirgends", sound: "m-hoch", at: "x" }]])).join("\n");
  assert.match(p, /mitte@drei|section mitte: the music may change inside part mitte only on a marked beat/);
  assert.match(p, /section ende: two or three takes/);
  assert.match(p, /starts at or before the section above it/);
  assert.match(p, /the part comes before the part above it/);
  assert.match(p, /needs a "mood"/);
  assert.match(p, /"geraeusch" is effect, not music/);
  assert.match(p, /pick for "nirgends" names no section/);
  const late = music();
  late.sections[0]!.from = "zwei";
  assert.match(musicProblems(late, beats, parts, catalogue).join("\n"), /first section starts at the script's first beat/);
  const gap = music();
  gap.sections.splice(1, 2);
  assert.match(musicProblems(gap, beats, parts, catalogue).join("\n"), /a part between anfang and ende has no section/);
});

test("Music: the owner's pick is recorded on the episode, per part or for all; the plan plays it and offers it as a take", () => {
  const dir = project();
  assert.deepEqual(musicTakes(dir, "s").map((t) => t.id), ["a", "b", "c"]);
  const made1 = recordPick(dir, music(), "b", ["ende"], "sadder", "2026-12-16T10:00:00Z");
  assert.deepEqual(made1, [{ section: "ende", sound: "m-hoch", at: "2026-12-16T10:00:00Z", why: "sadder" }]);
  assert.deepEqual(recordPick(dir, music(), "b", ["ende"], undefined, "2026-12-16T11:00:00Z"), [], "the same pick twice is kept once");
  assert.throws(() => recordPick(dir, music(), "b", ["nirgends"]), /no section "nirgends"/);
  // The review's "Use this music" for a whole scene: every section that take's track, by way of the brief.
  recordMusicPick(dir, "b", "s", "c", undefined, "2026-12-16T12:00:00Z", ["anfang"]);
  const ep = JSON.parse(readFileSync(join(dir, "content", "episodes", "ep.json"), "utf8"));
  assert.deepEqual(ep.music.picks.map((p: { section: string; sound: string }) => `${p.section}=${p.sound}`), ["ende=m-hoch", "anfang=m-mittel"]);
  assert.equal(ep.parts.length, 3, "the rest of the episode is kept");
  assert.equal(musicPicks(dir, "ep").get("anfang")!.sound, "m-mittel");
  assert.deepEqual(musicTakes(dir, "s").map((t) => t.id), ["picked", "a", "b", "c"]);
  const plan = soundPlan(dir, "s");
  assert.equal(plan.take, "picked");
  assert.equal(plan.take_from, "picked on the episode");
  assert.deepEqual(plan.clips.filter((c) => c.track === "music").map((c) => c.cue!.sound), ["m-mittel", "m-tief", "m-hoch"]);
  assert.equal(plan.placeholders.includes("music"), false);
  assert.throws(() => soundPlan(dir, "s", "ruhig"), /no music take "ruhig"/);
});

test("Music: ducked under every sentence of the voice, up in the pauses; the same bytes every time", () => {
  const dir = project();
  const plan = soundPlan(dir, "s", "a");
  const a = renderStems(dir, plan), b = renderStems(dir, plan);
  assert.deepEqual(Buffer.from(a.music.buffer), Buffer.from(b.music.buffer));
  const rms = (t0: number, t1: number) => {
    const x = a.music.slice(Math.round(t0 * plan.rate), Math.round(t1 * plan.rate));
    return Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
  };
  // Beat zwei speaks 12–22 s and pauses 22–24 s: the music is 12 dB lower under the words.
  const under = rms(15, 20), pause = rms(22.5, 23.5);
  assert.ok(pause > under * 3, `pause ${pause.toFixed(4)} vs under the voice ${under.toFixed(4)}`);
  // It keeps sounding past the 5 s file: looped, no gap.
  assert.ok(rms(6, 7) > 0.001 && rms(8, 9) > 0.001);
});
