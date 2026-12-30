/**
 * The studio's own blocks with weight (src/scene/block-moves.ts) on the real ground at the Rhône, for looking at them: writes
 * invented scenes into a project folder of its own, which the film command then draws.
 *   node scratch/blocks/moves/studio.ts DIR && HANNIBAL_ROOT=DIR node src/cli/studio.ts film weight-fight --size 1920x1080
 * The stage must be built (npm run map -- build rhone-crossing). No fight here is one of history.
 */
import { cpSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { LENGTH } from "../../../src/scene/battle.ts";
import { checkGround } from "../../../src/scene/stand-check.ts";
const REPO = resolve(import.meta.dirname, "../../..");
const dir = resolve(process.argv[2]!);
for (const d of ["content/scenes", "content/scripts", "data/cache"]) mkdirSync(join(dir, d), { recursive: true });
cpSync(join(REPO, "data/series.json"), join(dir, "data/series.json"));
for (const d of ["cache/map", "map"]) if (!existsSync(join(dir, "data", d))) symlinkSync(join(REPO, "data", d), join(dir, "data", d));
/** The most level dry place of the stage that is so wide. */
const { on } = checkGround(dir, "rhone-crossing");
let [best, spot] = [Infinity, [0, 0]];
for (let x = -40000; x <= 40000; x += 1000)
  for (let y = -22000; y <= 22000; y += 1000) {
    if (on.shore(x, y) < 2900) continue;
    const h = Array.from({ length: 49 }, (_, i) => on.height(x + ((i % 7) - 3) * 600, y + (Math.floor(i / 7) - 3) * 400));
    const steep = Math.max(...h) - Math.min(...h);
    if (steep < best) [best, spot] = [steep, [x, y]];
  }
console.log("level ground", spot, `${best.toFixed(0)} m up and down`);
/** Blocks and files of each kind, as the large pieces of data/block-style.json have them. */
const SIZES: Record<string, [number, number]> = { foot: [9, 3], gauls: [9, 3], legion: [9, 3], horse: [6, 3], numidians: [6, 3], elephants: [4, 2] };
const unit = (id: string, group: string, kind: string, across: number, ahead: number, facing: number) => ({ id, group, piece: `block.${kind}`, blocks: SIZES[kind]![0], files: SIZES[kind]![1], at: [Math.round(across * LENGTH), Math.round(ahead * LENGTH)], facing });
const scene = (id: string, seconds: number, battle: object, width = 4, look = [0, 0]) => {
  const at = [spot[0]! + look[0]!, spot[1]! + look[1]!];
  const group = (g: string, side: string) => ({ id: g, kind: g, element: "counter.foot", side, count: 1, basis: "invented", keys: [{ at: "k", points: [spot], alpha: 1 }] });
  writeFileSync(join(dir, "content/scripts", `${id}.json`), JSON.stringify({ title: id, beats: [{ id: "k", text: "Erfunden.", see: "An invented fight", pace: { seconds, sentences: [0] } }] }));
  writeFileSync(join(dir, "content/scenes", `${id}.json`), JSON.stringify({
    format: 1, title: id, script: id, stage: "rhone-crossing", status: "draft", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "a trial" }, camera: [{ at: "k", look: at, width_km: width }], texts: [], troops: [{ at: 0, look: "blocks" }],
    groups: [group("green", "carthage"), group("red", "rome"), group("gaul", "gauls")].filter((g) => JSON.stringify(battle).includes(`"group":"${g.id}"`)), battles: [{ id: "b", from: "k", at: spot, ahead: 90, version: 3, assume: "a trial, invented", steps: [], ...battle }],
  }, null, 1));
};
scene("weight-fight", 40, {
  units: [-6.6, 0, 6.6].flatMap((x, i) => [unit(`c${i}`, "green", "foot", x, -8, 0), unit(`r${i}`, "red", "foot", x, 3.5, 180)]).concat(unit("h", "green", "horse", 14, -12, 0)),
  meet: [{ units: ["c0", "c1", "c2"], on: ["r0", "r1", "r2"], contact: "k +12.5" }, { units: ["h"], on: ["r2"], from: "left", contact: "k +21" }],
  ends: [{ units: ["r2"], at: "k +25.5", how: "flee" }, { units: ["r1"], at: "k +30", how: "flee" }, { units: ["r0"], at: "k +33.5", how: "flee", follow: true }],
});
scene("weight-ring", 32, {
  units: [unit("r", "red", "legion", 0, 3, 180), unit("f", "gaul", "gauls", 0, -9, 0), unit("l", "green", "foot", -14, 6, 90), unit("s", "green", "foot", 14, 6, 270), unit("b", "green", "horse", 13, 20, 180)],
  meet: [{ units: ["f"], on: ["r"], contact: "k +11" }, { units: ["l"], on: ["r"], from: "right", contact: "k +13" }, { units: ["s"], on: ["r"], from: "left", contact: "k +13.5" }, { units: ["b"], on: ["r"], from: "rear", contact: "k +18", stays: true }],
  losses: { r: 4 },
}, 4, [150, 0]);
scene("weight-elephants", 26, { units: [unit("a", "green", "elephants", 0, -8, 0), unit("r", "red", "legion", 0, 2, 180)], steps: [{ at: "k +1", units: ["a"], do: "march", to: [[0, Math.round(20 * LENGTH)]] }] });
scene("weight-numidians", 22, { units: [unit("a", "green", "numidians", 0, -13, 0), unit("r", "red", "legion", 0, 2, 180)], meet: [{ units: ["a"], on: ["r"], contact: "k +9", stays: true }] });
