/**
 * The film's mix and its measures (#326): the loudness meter against the EBU test signals, true peak between samples,
 * the voice split into sentences, silences, sounds that start mid-word, the limiter, and a whole mix of an invented
 * script on two stages: the same bytes twice, at −14 LUFS, the music under every sentence, what is left found.
 * Invented scenes in temporary folders.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import {
  clippedRuns, loudness, midWord, sentencesOf, silences, speaking, splitSentences, TARGETS, truePeak,
} from "../src/sound/measure.ts";
import { limit, measureEncoded, mix, MIX_RATE, muxArgs, reportText } from "../src/sound/mix.ts";
import { voiceFile } from "../src/sound/plan.ts";
import { resample, wav } from "../src/sound/render.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const R = 48000;
const sine = (seconds: number, dbfs: number, hz = 1000, rate = R) => {
  const a = Math.pow(10, dbfs / 20);
  return new Float32Array(Math.round(seconds * rate)).map((_, i) => a * Math.sin((2 * Math.PI * hz * i) / rate));
};
const join32 = (...xs: Float32Array[]) => {
  const out = new Float32Array(xs.reduce((n, x) => n + x.length, 0));
  let at = 0;
  for (const x of xs) out.set(x, (at += x.length) - x.length);
  return out;
};

test("Loudness: the EBU R128 test signals (1 kHz, both channels) read as they should, gates included", () => {
  // EBU Tech 3341 case 1: 1 kHz at −23 dBFS on both channels is −23 LUFS. A mono mix plays on both.
  assert.ok(Math.abs(loudness(sine(20, -23), R).integrated + 23) < 0.1);
  // Case 3: −36, −23, −36 dBFS for 10, 60, 10 s: the relative gate leaves the quiet parts out.
  assert.ok(Math.abs(loudness(join32(sine(10, -36), sine(60, -23), sine(10, -36)), R).integrated + 23) < 0.1);
  // Silence is below the absolute gate and changes nothing.
  assert.ok(Math.abs(loudness(join32(new Float32Array(10 * R), sine(20, -23)), R).integrated + 23) < 0.1);
  // Played on one loudspeaker it is 3 dB quieter; at 44.1 kHz the filter is the same.
  assert.ok(Math.abs(loudness(sine(20, -23), R, 1).integrated + 26.01) < 0.1);
  assert.ok(Math.abs(loudness(sine(20, -23, 1000, 44100), 44100).integrated + 23) < 0.1);
  assert.equal(loudness(new Float32Array(R), R).integrated, -Infinity);
});

test("True peak: a peak between samples is found; sample peaks alone would miss 3 dB", () => {
  // A quarter of the sample rate, 45° off: every sample is at 0.707, the wave between them reaches 1.
  const x = new Float32Array(R).map((_, i) => Math.sin((Math.PI / 2) * i + Math.PI / 4));
  assert.ok(Math.abs(Math.max(...x.slice(100, 200)) - Math.SQRT1_2) < 1e-6);
  assert.ok(Math.abs(truePeak(x, R).dbtp) < 0.3, `true peak ${truePeak(x, R).dbtp}`);
  assert.ok(Math.abs(truePeak(sine(1, -6), R).dbtp + 6) < 0.05);
});

test("Resampling: a 22.05 kHz voice comes to 48 kHz at its own level, without steps", () => {
  const x = sine(1, -6, 1000, 22050);
  const y = resample(x, 22050, R);
  assert.equal(y.length, R);
  const ideal = sine(1, -6, 1000, R);
  let err = 0;
  for (let i = 2000; i < R - 2000; i++) err = Math.max(err, Math.abs(y[i]! - ideal[i]!));
  assert.ok(err < 0.002, `largest error ${err}`);
  assert.equal(resample(x, 22050, 22050), x);
});

/** Speech-like bursts: words of 0.3 s with 0.06 s between, sentences 0.4 s apart. */
function speech(sentences: number[], rate = R, level = -12): { x: Float32Array; ends: number[] } {
  const parts: Float32Array[] = [];
  const ends: number[] = [];
  let t = 0.2;
  parts.push(new Float32Array(Math.round(0.2 * rate)));
  for (const words of sentences) {
    for (let w = 0; w < words; w++) {
      parts.push(sine(0.3, level, 180 + 40 * w, rate), new Float32Array(Math.round(0.06 * rate)));
      t += 0.36;
    }
    ends.push(t - 0.06);
    parts.push(new Float32Array(Math.round(0.34 * rate)));
    t += 0.34;
  }
  return { x: join32(...parts), ends };
}

test("Speech: a beat splits into its sentences at its longest pauses; mid-word starts are found, pauses are not", () => {
  assert.deepEqual(sentencesOf("Ein Strom voller Boote. Die Ruderer schreien! Und drüben? Krieger singen."), ["Ein Strom voller Boote.", "Die Ruderer schreien!", "Und drüben?", "Krieger singen."]);
  assert.deepEqual(sentencesOf("Folge vier: Über Rhône und Alpen."), ["Folge vier: Über Rhône und Alpen."]);
  const { x, ends } = speech([4, 2, 3]);
  const active = speaking(x, R);
  const parts = splitSentences(active, 0, x.length / R, 3);
  assert.equal(parts.length, 3);
  for (const [i, [, z]] of parts.entries()) assert.ok(Math.abs(z - ends[i]!) < 0.02, `sentence ${i} ends at ${z}, not ${ends[i]}`);
  assert.ok(Math.abs(parts[0]![0] - 0.2) < 0.02);
  assert.equal(midWord(active, 0.35), true, "inside the first word");
  assert.equal(midWord(active, 0.53), false, "in the gap between two words");
  assert.equal(midWord(active, ends[0]! + 0.15), false, "between two sentences");
  // A pause at a comma longer than the one at the full stop: the letters say which of the two ends the sentence.
  const comma = join32(sine(1, -12, 200), new Float32Array(R * 0.3), sine(3, -12, 200), new Float32Array(R * 0.2), sine(4, -12, 200));
  assert.ok(Math.abs(splitSentences(speaking(comma, R), 0, 8.5, 2)[0]![1] - 1) < 0.03, "the longest pause alone");
  assert.ok(Math.abs(splitSentences(speaking(comma, R), 0, 8.5, 2, [40, 40])[0]![1] - 4.3) < 0.03, "with the letters");
  // Asked for more sentences than there are pauses: as many as the pauses allow.
  assert.equal(splitSentences(speaking(sine(1, -12, 200), R), 0, 1, 3).length, 1);
});

test("Silences: quiet stretches longer than a second are found, short ones not", () => {
  const x = join32(sine(3, -20), new Float32Array(R * 2), sine(2, -20), new Float32Array(R / 2), sine(2, -20));
  const q = silences(loudness(x, R).momentary);
  assert.equal(q.length, 1);
  assert.ok(Math.abs(q[0]![0] - 3.2) < 0.25 && Math.abs(q[0]![1] - 4.85) < 0.25, JSON.stringify(q));
});

test("Limiter: peaks come under the ceiling, quiet parts keep their level", () => {
  const x = join32(sine(1, -20), sine(0.2, 0), sine(1, -20));
  const { y, seconds, deepest } = limit(x, R, Math.pow(10, -3 / 20));
  assert.ok(truePeak(y, R).dbtp <= -2.9, `peak ${truePeak(y, R).dbtp}`);
  assert.ok(seconds > 0.15 && seconds < 1, `more than 1 dB off for ${seconds} s`);
  assert.ok(Math.abs(deepest - 3) < 0.2);
  assert.ok(Math.abs(y[R / 2]! - x[R / 2]!) < 1e-6, "far from the peak nothing changes");
  assert.equal(clippedRuns(new Float32Array([0, 1, 1, 1, 0.5, -1, -1, 0])), 1);
});

const script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein Heer steht am Fluss. Die Boote warten.", see: "Marks appear" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf dreizehn.", see: "Marks clash" },
    { id: "drei", text: "Am Ende ziehen sie weiter. Niemand hält sie auf.", see: "Marks leave" },
  ],
};
const scene = (onScreen?: { from: string; to: string; why: string }[]) => ({
  format: 1,
  title: "Erfunden",
  script: "s",
  stage: "test",
  timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 4 }],
  groups: [
    { id: "a", element: "counter.foot", side: "carthage", count: 1, basis: "invented", keys: [{ at: "eins", points: [[0, 0]], alpha: 1 }] },
    { id: "b", element: "counter.foot", side: "rome", count: 1, basis: "invented", keys: [{ at: "eins", points: [[100, 0]], alpha: 1 }] },
  ],
  texts: [],
  // The clash starts 1.5 s into the second beat: in the middle of its words.
  fights: [{ a: "a", b: "b", from: "zwei +1.5", to: "zwei +3", loser: "b", assume: "test" }],
  ...(onScreen ? { on_screen: onScreen } : {}),
});

function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "mix-"));
  made.push(dir);
  for (const sub of ["content/scenes", "content/scripts", "renders/voice/s"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(scene()));
  writeFileSync(join(dir, "content", "scenes", "s-nah.json"), JSON.stringify(scene([{ from: "zwei", to: "drei", why: "test" }])));
  // The studio's voice, as #116 writes it: 22.05 kHz, 16-bit; words and pauses, one long pause between sentences.
  const words = { eins: [5, 3], zwei: [7], drei: [4, 3] } as Record<string, number[]>;
  for (const [id, w] of Object.entries(words)) writeFileSync(voiceFile(dir, "s", id), wav(speech(w, 22050).x, 22050));
  return dir;
}

test("Mix: a script on two stages, rendered twice to the same bytes, at −14 LUFS with the music under every sentence", () => {
  const dir = project();
  const a = mix(dir, "s"), b = mix(dir, "s");
  assert.equal(a.report.wav_sha256, b.report.wav_sha256, "the same files give the same mix");
  const r = a.report;
  assert.deepEqual(r.scenes.map((s) => s.scene).sort(), ["s", "s-nah"], "both stages are heard, cut as the film cuts");
  assert.deepEqual(r.placeholders, ["sound", "music"]);
  assert.ok(Math.abs(r.loudness.integrated - TARGETS.lufs) <= 0.2, `${r.loudness.integrated} LUFS`);
  assert.ok(r.loudness.true_peak <= TARGETS.true_peak - TARGETS.encoder_margin + 0.05, `${r.loudness.true_peak} dBTP`);
  assert.equal(r.sentences.length, 5, "two, one and two sentences");
  assert.deepEqual(r.sentences.map((s) => s.text).slice(0, 2), ["Ein Heer steht am Fluss.", "Die Boote warten."]);
  for (const s of r.sentences) {
    assert.ok(s.music_gap >= TARGETS.music_under_voice - 0.05, `${s.beat} ${s.index}: music ${s.music_gap} LU under`);
    assert.ok(s.bed_gap >= TARGETS.bed_under_voice - 0.05, `${s.beat} ${s.index}: bed ${s.bed_gap} LU under`);
  }
  assert.equal(r.clipping.samples, 0);
  // The fight's clash would start inside a word: the sound plan moves it into the pause before (src/sound/words.ts, #324).
  assert.deepEqual(r.findings.filter((f) => f.kind === "mid-word"), [], JSON.stringify(r.findings));
  assert.ok(r.fixed.some((f) => f.startsWith("loudness")));
  const text = reportText(r);
  assert.match(text, /Still placeholders: sound, music/);
  // A part of the film is measured on its own.
  const part = mix(dir, "s", { from: 1, to: 6 });
  assert.equal(part.samples.length, 5 * MIX_RATE);
  assert.ok(Math.abs(part.report.loudness.integrated - TARGETS.lufs) <= 0.2);
});

test("Mix: music too close to the voice is lowered under the sentence, and says so", () => {
  const dir = project();
  // A beat spoken 14 dB quieter than the others: the music at its plan level comes too close.
  writeFileSync(voiceFile(dir, "s", "zwei"), wav(speech([7], 22050, -26).x, 22050));
  const r = mix(dir, "s").report;
  const lowered = r.sentences.filter((s) => s.music_gap_before < TARGETS.music_under_voice);
  assert.deepEqual(lowered.map((s) => s.beat), ["zwei"]);
  for (const s of r.sentences) assert.ok(s.music_gap >= TARGETS.music_under_voice - 0.05, `${s.beat}: ${s.music_gap}`);
  for (const s of lowered) assert.ok(r.fixed.some((f) => f.includes(`${s.beat} sentence ${s.index}: music`)));
});

test("Mix under a film: the same file twice, the mix on both channels at its level, measured as encoded", { skip: spawnSync("ffmpeg", ["-version"]).status !== 0 && "needs ffmpeg" }, () => {
  const dir = project();
  const m = mix(dir, "s");
  const film = join(dir, "film.mp4"), mixWav = join(dir, "mix.wav");
  execFileSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", `color=c=black:s=64x36:r=10:d=${m.report.seconds}`, "-c:v", "libx264", "-threads", "1", film]);
  writeFileSync(mixWav, wav(m.samples, MIX_RATE));
  const [one, two] = [join(dir, "a.mp4"), join(dir, "b.mp4")];
  execFileSync("ffmpeg", muxArgs(film, mixWav, one));
  execFileSync("ffmpeg", muxArgs(film, mixWav, two));
  assert.equal(execFileSync("sha256sum", [one]).toString().split(" ")[0], execFileSync("sha256sum", [two]).toString().split(" ")[0]);
  const r = measureEncoded(m.report, one, "a.mp4");
  assert.ok(Math.abs(r.encoded!.integrated - TARGETS.lufs) <= 0.3, `encoded ${r.encoded!.integrated} LUFS`);
  assert.ok(r.encoded!.true_peak <= TARGETS.true_peak, `encoded ${r.encoded!.true_peak} dBTP`);
  assert.match(reportText(r), /Encoded \(AAC, a\.mp4\)/);
});
