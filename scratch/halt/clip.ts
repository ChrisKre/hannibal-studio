/**
 * The trial clip of a halted army (src/kits/halt/): Hannibal's army comes to its camp by the Rhône, makes it, rests, and marches out.
 *
 *   node scratch/halt/clip.ts ROOT OUT [SECOND…]      stills; without seconds it only writes the scene and measures the men
 *   HANNIBAL_ROOT=ROOT node src/cli/studio.ts film test --size 1920x1080 --out OUT.mp4
 *
 * Needs the stage built (`npm run map -- build rhone-crossing`). Polybius 3.44 has the army camp by the river that night, 3.45 has the
 * foot leave its palisade (χάραξ) at first light, with the horse towards the sea. All else is a guess; nothing here is a scene of the episode.
 */
import { copyFileSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const REPO = resolve(import.meta.dirname, "..", "..");
const [ROOT, out, ...at] = process.argv.slice(2) as [string, string, ...string[]];
for (const d of ["content/scenes", "content/scripts", "data"]) mkdirSync(join(ROOT, d), { recursive: true });
copyFileSync(join(REPO, "data", "series.json"), join(ROOT, "data", "series.json"));
for (const k of ["cache", "map"]) if (!existsSync(join(ROOT, "data", k))) symlinkSync(join(REPO, "data", k), join(ROOT, "data", k));

type P = [number, number];
/** WIDE=1: the same halt in a wide view of a battlefield, 9 km across, with men as much bigger as such a picture draws them. */
const wide = !!process.env.WIDE;
const Z = wide ? 3 : 1;
const C: P = wide ? [-3600, -12600] : [-5780, -13100];
const on = ([x, y]: P): P => [C[0] + Z * x, C[1] + Z * y];
const line = (p: P) => [on(p), on(p)];
/** The phases, in seconds. The film begins at second 2, when the columns are on their way. */
const T = { halt: 19, done: 44, sleep: 49, wake: 55, to: 69.5, end: 112 };
const s = (t: number) => `a +${Math.round(t * 100) / 100}`;
const PACE = 40;
const GATE: P = [330, 262];
/** A column of foot: from the crossing in the south-west to its place, and out again to the north-east, away from the sea. */
const foot = (id: string, stand: P, first: number) => {
  const way = Math.hypot(stand[0] - GATE[0], stand[1] - GATE[1]) / PACE;
  return {
    id, element: "counter.column", side: "carthage", count: 1, size: 1.3, basis: "invented",
    keys: [
      { at: "a", line: line([stand[0] - 416, stand[1] - 312]), alpha: 1 },
      { at: "a", seconds: 13, line: line(stand), ease: "linear" },
      { at: s(first), line: line(stand) },
      { at: s(first), seconds: way, line: line(GATE), ease: "linear" },
      { at: s(first + way), seconds: 40, line: line([GATE[0] + 0.72 * 40 * PACE, GATE[1] + 0.69 * 40 * PACE]), ease: "linear" },
    ],
  };
};
const file = {
  format: 1, script: "test", title: "Ein Heer macht Halt", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" },
  moods: [], texts: [], falls: [], flashes: [], arrows: [], stage: "rhone-crossing",
  time: [
    { at: "a", light: "day", hour: "Tag", assume: "Trial" },
    { at: s(30), seconds: 14, light: "evening", hour: "Abend", assume: "Trial" },
    { at: s(45), seconds: 5, light: "night", hour: "Nacht", facts: ["army-across-and-camped"] },
    { at: s(53), seconds: 6, light: "golden", hour: "Morgen", assume: "Polybius 3.45: at first light" },
  ],
  troops: [{ at: "a", look: "men" }],
  camera: [{ at: "a", look: on([0, 0]), width_km: wide ? 9 : 1.75 }],
  groups: [
    foot("fuss-1", [140, 125], T.to), foot("fuss-2", [-130, 125], T.to + 0.6),
    foot("fuss-3", [140, -125], T.to + 8.8), foot("fuss-4", [-130, -125], T.to + 11.4),
    // The horse stays outside, towards the sea.
    { id: "reiter", element: "counter.horse", side: "carthage", count: 1, size: 1.3, basis: "invented", keys: [{ at: "a", line: line([-330, -700]), alpha: 1 }, { at: "a", seconds: 11, line: line([30, -455]), ease: "linear" }] },
  ],
  halts: [{ groups: ["fuss-1", "fuss-2", "fuss-3", "fuss-4"], patrol: ["reiter"], on: on([0, 0]), from: s(T.halt), done: s(T.done), sleep: s(T.sleep), wake: s(T.wake), to: s(T.to), ...(wide ? { reach: 13, wood: [on([-420, 260]), on([420, -200])] } : { wood: [on([-640, 40]), on([-660, -70])] }), gates: [50, 232], palisade: true, assume: "Trial" }],
};
writeFileSync(join(ROOT, "content", "scenes", "halt.json"), JSON.stringify(file));
const words = Math.round(T.end * 2);
writeFileSync(join(ROOT, "content", "scripts", "test.json"), JSON.stringify({ title: "Test", language: "de", beats: [{ id: "a", text: `${Array(words).fill("wort").join(" ")}.`, see: "…", without_fact: "label" }] }));

const { loadScene, sceneStills } = await import("../../src/scene/command.ts");
if (at.length) console.log(await sceneStills(ROOT, "halt", at.map(Number), { w: 1920, h: 1080 }, out));
else {
  const { menProblems, menSpans } = await import("../../src/scene/men-check.ts");
  const { checkGround } = await import("../../src/scene/stand-check.ts");
  const { paceProblems, paceSpans } = await import("../../src/scene/pace-check.ts");
  const scene = loadScene(ROOT, "halt");
  const found = [...menProblems(scene, menSpans(scene, checkGround(ROOT, "rhone-crossing").on)), ...paceProblems(scene, paceSpans(scene))];
  console.log(found.length ? found.join("\n") : `every man goes soundly for ${scene.seconds} s`);
}
