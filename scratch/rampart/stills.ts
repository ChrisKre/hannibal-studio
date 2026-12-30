/**
 * Test pictures of Caesar's rampart on the Rhône, drawn by the studio itself.
 *
 *   HANNIBAL_ROOT=/tmp/rampart node scratch/rampart/stills.ts OUT [NAME…]
 *
 * Needs the stage built (`npm run map -- build rhone-geneva --series caesar`). Where the bank runs, its gaps, its forts and
 * where anyone stands are guesses, to show that the studio can draw storyboard cards 9 to 13; nothing here is a scene of the episode.
 */
import { copyFileSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = process.env.HANNIBAL_ROOT!;
const SERIES = resolve(import.meta.dirname, "..", "..", "series", "caesar", "data");
for (const d of ["content/scenes", "content/scripts", "data/cache"]) mkdirSync(join(ROOT, d), { recursive: true });
copyFileSync(join(SERIES, "series.json"), join(ROOT, "data", "series.json"));
for (const [from, to] of [["cache/map", "cache/map"], ["map", "map"]] as const) if (!existsSync(join(ROOT, "data", to))) symlinkSync(join(SERIES, from), join(ROOT, "data", to));

type P = [number, number];
/** From the lake to the Jura on the southern bank, some 500 m from the water. */
export const LINE: P[] = [[9500, 3150], [8300, 2650], [7000, 2900], [6300, 2950], [5750, 2250], [4900, 1900], [4000, 2150], [3300, 2550], [2400, 2050], [1200, 2100], [500, 1900], [250, 1250], [-500, 800], [-1500, 150], [-2800, -250], [-3300, -700], [-3700, -1700], [-4300, -2700], [-4750, -3700], [-5300, -4650], [-6900, -5250], [-8900, -5800], [-10000, -6200]];
/** The bank stands only where the river is easy to cross: which places those are is a guess. */
const GAPS: P[] = [[0.13, 0.26], [0.4, 0.5], [0.71, 0.85]];
const bank = (more: object = {}) => ({ side: "rome", points: LINE, from: "a", to: "c.end", gaps: GAPS.map(([from, to]) => ({ from, to, trace: true })), forts: [0.09, 0.31, 0.56, 0.66, 0.91], facts: ["wall-from-the-lake-to-the-jura", "landmark-wall-not-continuous"], assume: "which places were fortified is not known", ...more });
const group = (id: string, element: string, side: string, line: [P, P], more: object = {}, facing = 0) => ({ id, element, side, count: 1, basis: "invented", keys: [{ at: "a", line, alpha: 1, facing }], ...more });
const walk = (id: string, element: string, side: string, from: [P, P], to: [P, P], seconds: number, more: object = {}, facing = 0) => ({ ...group(id, element, side, from, more, facing), keys: [{ at: "a", line: from, alpha: 1, facing }, { at: "a", seconds, line: to, ease: "linear" }] });
const one = (p: P): [P, P] => [p, p];
const PEOPLE = ([["trek", 6900, 6900, 5300, 6400], ["people", 3300, 6900, 1700, 6300], ["trek", 800, 5300, -900, 4600], ["people", -2300, 3300, -3700, 2500]] as const).map(([what, a, b, c, d], i) => walk(`t${i}`, what, "helvetii", one([a, b]), one([c, d]), 20, {}, 250));
const view = (look: P, width_km: number, light: string, groups: object[], more: object = {}) => ({ stage: "rhone-geneva", time: [{ at: "a", light, hour: light, assume: "test" }], troops: [{ at: "a", look: "men" }], camera: [{ at: "a", look, width_km }], groups, ramparts: [bank()], ...more });
/** Where the men of the night stand: on the bank between the forts, coming from behind it. */
const NIGHT = [[-1550, 170, -900, -900], [-3030, -460, -1900, -1700], [-3520, -1260, -2900, -2600]] as const;

const SCENES: Record<string, { file: object; at: number[] }> = {
  // Card 9: it grows from the lake to the Jura; then stretches of it fade to a thin line.
  waechst: { at: [6, 13, 21, 30], file: view([-300, 900], 26, "day", PEOPLE, { ramparts: [bank({ grow: 18, gaps: GAPS.map(([from, to], i) => ({ from, to, trace: true, at: `b +${3 + i}`, seconds: 3 })) })] }) },
  // Card 10: new soldiers come from the south and spread out on it.
  kommen: { at: [2, 9, 13, 20], file: view([-1200, -300], 9, "evening", NIGHT.map(([x, y, a, b], i) => walk(`r${i}`, "counter.foot", "rome", one([a, b - 900]), one([x, y]), 14, {}, 0))) },
  // Card 12: the night on the river. The javelins of the storyboard are not drawn.
  nacht: {
    at: [4, 12], file: view([-2000, 200], 8, "night", [
      ...NIGHT.map(([x, y], i) => group(`r${i}`, "counter.foot", "rome", one([x, y]))),
      ...([[-1000, 1180], [-1250, 840], [-1500, 760], [-2000, 600], [-2250, 640], [-2750, 780]] as const).map(([a, b], i) => group(`f${i}`, "boat", "helvetii", one([a, b]), { afloat: [{ from: "a", to: "c.end", why: "boat" }] }, 180)),
      group("h0", "people", "helvetii", one([-1450, 1300]), { size: 0.8 }, 170), group("h1", "people", "helvetii", one([-400, 2000]), { size: 0.8 }, 170),
      ...([[-1130, 370], [-2150, -30], [-3260, -760]] as const).map((p, i) => group(`l${i}`, "fire", "neutral", one([...p] as P))),
    ]),
  },
  // From near, to look at how it is made; as blocks and as men.
  nah: { at: [10, 25], file: view([-1300, 200], 4.2, "day", NIGHT.slice(0, 2).map(([x, y], i) => group(`r${i}`, "counter.foot", "rome", one([x, y]))), { troops: [{ at: "a", look: "men" }, { at: "b", look: "blocks" }] }) },
  // Card 13: the narrow way under the Jura, where it ends.
  schmal: { at: [10], file: view([-9500, -3500], 13, "day", [walk("t0", "trek", "helvetii", one([-6000, -1400]), one([-7500, -3700]), 20, { size: 0.8 }, 240)]) },
};

writeFileSync(join(ROOT, "content", "scripts", "test.json"), JSON.stringify({ title: "Test", language: "de", beats: ["a", "b", "c"].map((id) => ({ id, text: `${Array(40).fill("wort").join(" ")}.`, see: "…", without_fact: "label" })) }));
const BASE = { format: 1, script: "test", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" }, moods: [], texts: [], falls: [], flashes: [], arrows: [] };
const [out, ...only] = process.argv.slice(2);
const { sceneStills } = await import("../../src/scene/command.ts");
await Promise.all(Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k)).map(async ([name, { file, at }]) => {
  writeFileSync(join(ROOT, "content", "scenes", `${name}.json`), JSON.stringify({ ...BASE, title: name, ...file }));
  console.log(name, await sceneStills(ROOT, name, at, { w: 1920, h: 1080 }, join(out!, name)));
}));
