/**
 * Speaks one scene of the place names script for a moving test, sentence by sentence, with the studio's own voice.
 *   node voice.ts licht-alle-orte licht-haken                    first and last beat; writes .cache/voice.wav and .cache/voice.json (when each sentence starts)
 *   SCRIPT=place-names-opening-a SPEED=0.7 node voice.ts tor-elf schild-frage opening-a    another script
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
  "tor-elf 2": 1, "raum-genug 1": 0.6, "raum-offizier 2": 1, "raum-morgen 1": 2.4, "schild-spaeter 2": 0.8, "schild-1938 3": 1, "schild-tausende 3": 1.2,
  "mann-doerfer 3": 0.8, "mann-stuertz 1": 0.6, "mann-immer 1": 2, "mann-vormals 2": 1.4, "mann-spur 2": 1, "du-namen 4": 1, "du-zeitung 2": 0.8, "du-schild 1": 2.2, "du-antwort 3": 1.4, "du-tausende 2": 1,
  "meldung-1937 2": 0.8, "meldung-merken 1": 1.6, "meldung-verschwinden 2": 0.8, "meldung-listen 2": 1.2, "meldung-antwort 3": 1.2, "falsche-im-westen 2": 1.4, "falsche-geirrt 2": 1, "falsche-ihlow-offen 2": 0.6, "falsche-au 3": 0.8, "falsche-spur 2": 1.6,
  "sinn-umdrehen 1": 1.6, "sinn-boehlitz 3": 1.2, "sinn-bula-rund 2": 1, "sinn-bobritz 4": 1, "sinn-biber-merken 1": 1.6, "sinn-farben 2": 1.6, "saum-linie 2": 1, "saum-antwort 2": 1.2, "saum-nachbarn 1": 1, "saum-verstummt 2": 1.6,
  "schichten-ingen 3": 1, "schichten-ing 2": 2, "schichten-ing 3": 0.8, "schichten-lesen 1": 1.4, "schichten-falle 3": 1.2, "krieg-boden 2": 0.8, "krieg-antwort 4": 1.2, "krieg-osten 1": 1.6, "krieg-osten 3": 1.6, "krieg-146 4": 1,
  "bremser-thueringen 3": 1, "bremser-guentersmark 4": 1, "bremser-saultitz 1": 1, "bremser-haken 1": 1, "zurueck-quote 2": 1, "zurueck-wem 4": 1, "zurueck-karl-marx 3": 1.4, "rueterberg-name 3": 0.8, "rueterberg-zaun 2": 1.2, "rueterberg-republik 2": 1.4, "rueterberg-chemnitz 2": 1.4,
  "dein-ort-65 2": 1.2, "dein-ort-strasse 1": 1, "dein-ort-antwort 3": 1.4, "dein-ort-offen 2": 1.4, "dein-ort-du 2": 2.4, "dein-ort-schluss 1": 3, "werkstatt-auswahl 2": 0.8, "werkstatt-unauffaellig 2": 1, "werkstatt-freienhufen 1": 0.6, "werkstatt-freienhufen 2": 1.2, "werkstatt-bluno 2": 1.2, "werkstatt-luppa 4": 1.4, "werkstatt-wiesa 2": 1, "werkstatt-gero 3": 1, "werkstatt-nowawes 3": 1.6, "werkstatt-biber 1": 1.6, "werkstatt-da-ist-er 1": 2, "werkstatt-sturtzimil 2": 1, "werkstatt-eine-quelle 2": 1 };
// The same after the last sentence of a beat of version 2, by beat.
const AFTER: Record<string, number> = { "brief-stuertz": 0.6, "brief-antwort": 2, "brief-frage": 1.4, "spur-karte": 1, "spur-licht": 3, "spur-hinsehen": 1.6, "spur-nur-namen": 1, "spur-probe": 2, "spur-haken": 1.4, "schild-umdrehen": 1.4, "schild-boehlitz": 1, "schild-bula-rund": 2, "schild-biber": 2, "schild-kante": 1.4, "schild-wehningen": 1.4, "schild-verstummt": 1.4, "schild-uebrig": 1, "schild-haken": 1.4,
  "angriff-zurueck": 1.2, "angriff-sorben": 1.6, "angriff-lichter": 4, "angriff-osten": 1.6, "angriff-wie": 1, "werkstatt-freienhufen": 1.2, "werkstatt-nachbarn": 1, "werkstatt-luppa": 1.4, "werkstatt-gero": 1, "werkstatt-biber": 1.6, "werkstatt-da-ist-er": 2.4, "werkstatt-sturtzimil": 1.4, "werkstatt-eine-quelle": 1, "werkstatt-rueterberg": 4, "werkstatt-haken": 1.4,
  "nein-thueringen": 1, "nein-karte": 1, "nein-guentersmark": 1, "nein-saultitz": 1.2, "nein-schulterzucken": 1.4, "danach-stuertz": 2, "danach-frage": 1.2, "danach-fuenfzehn": 0.8, "danach-wem": 1.2, "danach-karl-marx": 1.4, "danach-krockow": 1.6, "danach-haken": 2, "zaun-1952": 1.2, "zaun-1967": 6, "zaun-1988": 1, "zaun-antrag": 1.6,
  "blatt-raum": 1, "blatt-schweiz": 1.4, "blatt-warten": 4, "blatt-ja": 1.6, "blatt-republik": 2.4, "blatt-mauer": 6, "blatt-noch-zu": 1, "blatt-wachen": 2, "blatt-titel": 2, "blatt-chemnitz": 1.6, "ende-rueterberg": 1.4, "ende-stand": 1, "ende-liste": 1, "ende-antwort": 3, "ende-bula": 1.6, "ende-du": 2.4, "ende-schluss": 4 };
// How the voice should say what it cannot read.
const SAY: [RegExp, string][] = [[/-ow\b/g, "O W"], [/-itz\b/g, "itz"], [/-ov\b/g, "O V"], [/(^|\s)-(?=[a-z])/g, "$1"]];
// "1. April" would end a sentence and be read with a gap.
const DATES: [RegExp, string][] = [[/\b1\. (?=April)/g, "ersten "], [/\b8\. (?=November)/g, "achten "], [/\b10\. (?=Mai)/g, "zehnten "], [/\b14\. (?=Juni)/g, "vierzehnten "], [/\b9\. (?=September)/g, "neunten "]];
const beats = JSON.parse(readFileSync(`${ROOT}series/explainer/content/scripts/${process.env.SCRIPT ?? "place-names-a"}.json`, "utf8")).beats as { id: string; text: string }[];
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
  t += BEAT - SENTENCE + (AFTER[b.id] ?? 0);
}
t += TAIL; const all = new Float32Array(Math.ceil(t * rate)); for (const p of parts) all.set(p.s, Math.round(p.at * rate));
writeFileSync(`${CACHE}${name}.wav`, wav(all, rate)); writeFileSync(`${CACHE}${name}.json`, JSON.stringify({ seconds: +t.toFixed(3), sentences: out }));
for (const o of out) console.log(o.at.toFixed(1).padStart(6), o.end.toFixed(1).padStart(6), o.beat, o.n, o.text); console.log(t.toFixed(1), "s");
