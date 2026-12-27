/**
 * Draws the evidence picture of the mix: how far music and sounds lie under the voice, sentence by sentence.
 *   node docs/features/voice-and-sound/evidence/draw.ts renders/mix/SCRIPT/report.json
 * writes under-the-voice.svg beside this file, from the report alone.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { MixReport } from "../../../../src/sound/mix.ts";

const report = JSON.parse(readFileSync(process.argv[2], "utf8")) as MixReport;
const { sentences, targets, seconds } = report;
const W = 960, L = 56, R = 16, H = 190, MAX = 40;
const x = (s: number) => +(L + (s / seconds) * (W - L - R)).toFixed(1);

function panel(top: number, title: string, colour: string, least: number, gap: (s: (typeof sentences)[number]) => number): string {
  const y = (lu: number) => +(top + 30 + (1 - Math.min(lu, MAX) / MAX) * (H - 40)).toFixed(1);
  const grid = [0, 10, 20, 30, 40].map((v) => `<path d="M${L} ${y(v)}H${W - R}" stroke="#e3e0d8"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v === MAX ? "40+" : v}</text>`).join("");
  const dots = sentences.map((s) => `<circle cx="${x((s.from + s.to) / 2)}" cy="${y(gap(s))}" r="3.5"/>`).join("");
  return `<text x="${L}" y="${top + 14}" font-weight="600" fill="#22201c">${title}</text>${grid}<path d="M${L} ${y(least)}H${W - R}" stroke="#b3261e" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W - R}" y="${y(least) + 14}" text-anchor="end" fill="#b3261e">at least ${least}</text><g fill="${colour}" fill-opacity=".75">${dots}</g>`;
}

const minutes = Array.from({ length: Math.floor(seconds / 60) + 1 }, (_, m) => `<text x="${x(m * 60)}" y="${2 * H + 62}" text-anchor="middle">${m} min</text>`).join("");
writeFileSync(
  join(import.meta.dirname, "under-the-voice.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${2 * H + 74}" font-family="system-ui, sans-serif" font-size="12" fill="#5d594f"><rect width="100%" height="100%" fill="#fff"/>
${panel(10, "Music under the voice, in LU, one dot per sentence", "#2a5876", targets.music_under_voice, (s) => s.music_gap)}
${panel(H + 30, "Music and sounds together under the voice", "#8a5a10", targets.bed_under_voice, (s) => s.bed_gap)}
${minutes}</svg>\n`,
);
console.log(`${sentences.length} sentences`);
