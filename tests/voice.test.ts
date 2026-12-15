/**
 * The narration (#116): beat lengths from the speech, the pronunciation list, the WAV the players read, and a scene that
 * takes its beat times from the voice only when it asks to. Invented scripts in temporary folders; the speech engine is
 * not run here (it needs its models), only what the studio does with its output.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { loadScene } from "../src/scene/command.ts";
import { spokenText, staleBeats, type VoiceFile, voiceSeconds } from "../src/voice/lengths.ts";
import { wav, wavSeconds } from "../src/voice/speak.ts";
import { SETTINGS, VOICES } from "../src/voice/voices.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const script = { title: "Erfunden", beats: [
  { id: "eins", text: "Ein Boot legt ab.", see: "a boat leaves" },
  { id: "zwei", text: "Drüben warten Reiter.", see: "riders wait" },
] };

const voiceFile = (beats: VoiceFile["beats"]): VoiceFile => ({ script: "erfunden", voice: "thorsten-calm", stage: "draft", settings: SETTINGS, how: "test", beats });

test("a beat lasts its speech plus the pause, only while its text is the one spoken", () => {
  const v = voiceFile([
    { id: "eins", text: "Ein Boot legt ab.", spoken: "Ein Boot legt ab.", seconds: 1.234 },
    { id: "zwei", text: "Drüben warten drei Reiter.", spoken: "Drüben warten drei Reiter.", seconds: 2 },
  ]);
  assert.deepEqual(voiceSeconds(script, v, 0.6), { eins: 1.834 });
  assert.deepEqual(staleBeats(script, v), ["zwei"]);
  assert.deepEqual(voiceSeconds(script, null, 0.6), {});
});

test("the pronunciation list replaces whole words, longer entries first, and leaves the rest", () => {
  const list = { words: { Livius: "Liwius", "Publius Cornelius": "Publius Kornelius", Publius: "Pubblius" } };
  assert.equal(spokenText("Livius und Livius' Leser; Publius Cornelius Scipio, Publius.", list), "Liwius und Liwius' Leser; Publius Kornelius Scipio, Pubblius.");
  assert.equal(spokenText("Livianer", list), "Livianer");
  assert.equal(spokenText("Ohne Liste.", null), "Ohne Liste.");
});

test("speech is written as 16-bit mono PCM WAV, and its length read back", () => {
  const samples = new Float32Array(22050 + 11025).map((_, i) => Math.sin(i / 10) * 1.5);
  const b = wav(samples, 22050);
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  assert.equal(b.readUInt16LE(20), 1);
  assert.equal(b.readUInt16LE(22), 1);
  assert.equal(b.readUInt16LE(34), 16);
  assert.equal(wavSeconds(b), 1.5);
  // Clipped, never wrapped.
  assert.equal(Math.max(...Array.from({ length: 200 }, (_, i) => b.readInt16LE(44 + i * 2))), 32767);
});

test("every voice in the catalogue has a hashed download and a licence", () => {
  for (const v of VOICES) {
    assert.match(v.sha256, /^[0-9a-f]{64}$/, v.id);
    assert.match(v.url, /^https:\/\/github\.com\//, v.id);
    assert.ok(v.licence.length > 10, v.id);
    assert.ok(!/\bNC\b|non-commercial/i.test(v.licence), `${v.id}: the licence must allow videos that earn money`);
  }
});

test("a scene takes its beat times from the voice only when its timing says voice", () => {
  const root = mkdtempSync(join(tmpdir(), "studio-voice-"));
  made.push(root);
  for (const d of ["scenes", "scripts", "voice"]) mkdirSync(join(root, "content", d), { recursive: true });
  writeFileSync(join(root, "content", "scripts", "erfunden.json"), JSON.stringify(script));
  writeFileSync(join(root, "content", "voice", "erfunden.json"), JSON.stringify(voiceFile([
    { id: "eins", text: "Ein Boot legt ab.", spoken: "Ein Boot legt ab.", seconds: 3 },
    { id: "zwei", text: "Drüben warten Reiter.", spoken: "Drüben warten Reiter.", seconds: 5 },
  ])));
  const scene = (voice?: boolean) => ({ id: "s", stage: "rhone", script: "erfunden", timing: { words_per_minute: 60, pause: 0.5, tail: 1, how: "test", ...(voice ? { voice } : {}) }, groups: [], camera: [], texts: [] });
  writeFileSync(join(root, "content", "scenes", "s.json"), JSON.stringify(scene()));
  assert.deepEqual(loadScene(root, "s").beats.map((b) => [b.start, b.end]), [[0, 4.5], [4.5, 8]]);
  writeFileSync(join(root, "content", "scenes", "s.json"), JSON.stringify(scene(true)));
  assert.deepEqual(loadScene(root, "s").beats.map((b) => [b.start, b.end]), [[0, 3.5], [3.5, 9]]);
});
