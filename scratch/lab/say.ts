/**
 * Speaks lines for a lab clip with the studio's own voice (Thorsten, inside our machine; nothing is sent out).
 *   node scratch/lab/say.ts OUT.wav SECONDS "1.5|Erster Satz." "9|Zweiter Satz."
 */
import { writeFileSync } from "node:fs";
import { SETTINGS, voiceById } from "../../src/voice/voices.ts";
import { speak, speaker, wav } from "../../src/voice/speak.ts";
const ROOT = new URL("../../", import.meta.url).pathname, [out, seconds, ...lines] = process.argv.slice(2);
const v = voiceById("thorsten-high"), tts = await speaker(ROOT, v, SETTINGS), RATE = 22050, all = new Float32Array(Number(seconds) * RATE);
for (const l of lines) {
  const [at, text] = l.split("|") as [string, string], w = speak(ROOT, tts, v, { ...SETTINGS, speed: 0.82 }, text), n = (w.length - 44) / 2;
  for (let k = 0; k < n; k++) all[Math.round(Number(at) * RATE) + k] = w.readInt16LE(44 + k * 2) / 32767;
  console.log(at, (Number(at) + n / RATE).toFixed(2), text);
}
writeFileSync(out!, wav(all, RATE));
