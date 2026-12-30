/**
 * The place names film as one run on the spoken text of script version 2, in parts that can be rendered side by side.
 *   node film-prep.ts VOICE.json && SET=film node render.ts        every part; `node render.ts 2` only the second
 * A shot starts at a second of the film and lasts until the next one starts. Each file of shots hands over a list of [start, draw(g, t)], t in seconds of the film.
 * The opening stands before the first part; it is a clip of its own.
 */
import { H, seg, W } from "./kit.ts";
import type { Clip, Ctx } from "./kit.ts";
import { on } from "./spoken.ts";
import { lens } from "./opening.ts";
import { MAPS } from "./film-maps.ts";
import { LETTER } from "./film-letter.ts";
import { NAMES } from "./film-names.ts";
import { COUNCIL } from "./film-council.ts";
import { AFTER } from "./film-after.ts";
import { ENDING } from "./film-end.ts";
declare const DATA: any;

export type Shot = [number, (g: Ctx, t: number) => void];
const RUN = [...LETTER, ...NAMES, ...COUNCIL, ...MAPS, ...AFTER, ...ENDING].sort((a, b) => a[0] - b[0]);
/** Where a part begins: just before its first sentence. The first follows the title of the opening. */
const STARTS: [string, number][] = [["1-brief", 95], ["2-spur", on("spur-karte") - 1.2], ["3-schild", on("schild-umdrehen") - 1.0], ["4-angriff", on("angriff-zurueck") - 1.0], ["5-werkstatt", on("werkstatt-druck") - 0.6], ["6-nein", on("nein-thueringen") - 1.0], ["7-danach", on("danach-stuertz") - 0.6], ["8-zaun", on("zaun-grenze") - 1.2], ["9-blatt", on("blatt-raum") - 1.0], ["10-ende", on("ende-65") - 1.0]];
const whole = (s: number) => Math.round(s * 30) / 30, ends = [...STARTS.slice(1).map(([, s]) => whole(s)), whole(DATA.voice.seconds + 4)];
export const FILM: Clip[] = STARTS.map(([id, s], i) => ({ id, seconds: ends[i] - whole(s) + 0.001, make: () => (g: Ctx, k: number) => {
  const t = whole(s) + k, n = RUN.findLastIndex(([a]) => t >= a); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); if (n < 0) return; g.save(); RUN[n][1](g, t); g.restore(); void lens;
  if (i === 0) { const v = 1 - seg(t, 95, 95.5); if (v) { g.fillStyle = `rgba(0,0,0,${v})`; g.fillRect(0, 0, W, H); } }
} }));
