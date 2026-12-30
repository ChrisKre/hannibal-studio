/**
 * Speaks one scene of the place names script for a moving test, sentence by sentence, with the studio's own voice.
 *   node voice.ts licht-alle-orte licht-haken                    first and last beat; writes .cache/voice.wav and .cache/voice.json (when each sentence starts)
 *   SPEED=0.7 node voice.ts werkstatt-auswahl werkstatt-haken scene8    slower, and under a name of its own
 * A test only: the film's voice is made by `npm run voice`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { SETTINGS, voiceById } from "../../src/voice/voices.ts";
import { speak, speaker, wav } from "../../src/voice/speak.ts";
import { sentencesOf } from "../../src/sound/measure.ts";

const ROOT = new URL("../../", import.meta.url).pathname, CACHE = new URL(".cache/", import.meta.url).pathname;
const [from, to, name = "voice"] = process.argv.slice(2), HOW = { ...SETTINGS, speed: Number(process.env.SPEED ?? SETTINGS.speed) }, LEAD = 1.2, SENTENCE = 0.35, BEAT = 0.85, TAIL = 3;
// Where the picture needs a moment of its own: seconds of silence after a sentence.
const HOLD: Record<string, number> = { "licht-nichts 1": 1.2, "licht-an 1": 2.4, "licht-an 2": 1.6, "licht-kante 2": 1.6, "probe-alle 2": 1.4, "probe-leuchtende 2": 3, "probe-leuchtende 3": 1.6, "licht-viel-aelter 2": 1.6,
  "werkstatt-auswahl 2": 0.8, "werkstatt-unauffaellig 2": 1, "werkstatt-freienhufen 1": 0.6, "werkstatt-freienhufen 2": 1.2, "werkstatt-bluno 2": 1.2, "werkstatt-luppa 4": 1.4, "werkstatt-wiesa 2": 1, "werkstatt-gero 3": 1, "werkstatt-nowawes 3": 1.6, "werkstatt-biber 1": 1.6, "werkstatt-da-ist-er 1": 2, "werkstatt-sturtzimil 2": 1, "werkstatt-eine-quelle 2": 1 };
// How the voice should say what it cannot read.
const SAY: [RegExp, string][] = [[/-ow\b/g, "O W"], [/-itz\b/g, "itz"]];
// "1. April" would end a sentence and be read with a gap.
const DATES: [RegExp, string][] = [[/\b1\. (?=April)/g, "ersten "], [/\b8\. (?=November)/g, "achten "], [/\b10\. (?=Mai)/g, "zehnten "], [/\b14\. (?=Juni)/g, "vierzehnten "]];
const beats = JSON.parse(readFileSync(`${ROOT}series/explainer/content/scripts/place-names-a.json`, "utf8")).beats as { id: string; text: string }[];
const a = beats.findIndex((b) => b.id === from), z = beats.findIndex((b) => b.id === to);
if (a < 0 || z < a) throw new Error("no such beats");
const v = voiceById("thorsten-high"), tts = await speaker(ROOT, v, SETTINGS);
const parts: { at: number; s: Float32Array }[] = [], out: { beat: string; n: number; text: string; at: number; end: number }[] = [];
let t = LEAD, rate = 22050;
for (const b of beats.slice(a, z + 1)) {
  for (const [i, text] of sentencesOf(DATES.reduce((x, [r, by]) => x.replace(r, by), b.text)).entries()) {
    const w = speak(ROOT, tts, v, HOW, SAY.reduce((s, [r, by]) => s.replace(r, by), text)); rate = w.readUInt32LE(24);
    const s = new Float32Array((w.length - 44) / 2); for (let k = 0; k < s.length; k++) s[k] = w.readInt16LE(44 + k * 2) / 32767;
    parts.push({ at: t, s }); out.push({ beat: b.id, n: i + 1, text, at: +t.toFixed(3), end: +(t + s.length / rate).toFixed(3) }); t += s.length / rate + SENTENCE + (HOLD[`${b.id} ${i + 1}`] ?? 0);
  }
  t += BEAT - SENTENCE;
}
t += TAIL; const all = new Float32Array(Math.ceil(t * rate)); for (const p of parts) all.set(p.s, Math.round(p.at * rate));
writeFileSync(`${CACHE}${name}.wav`, wav(all, rate)); writeFileSync(`${CACHE}${name}.json`, JSON.stringify({ seconds: +t.toFixed(3), sentences: out }));
for (const o of out) console.log(o.at.toFixed(1).padStart(6), o.end.toFixed(1).padStart(6), o.beat, o.n, o.text); console.log(t.toFixed(1), "s");
