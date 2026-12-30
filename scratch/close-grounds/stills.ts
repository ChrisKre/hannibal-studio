/**
 * Test pictures of the close grounds of "Die Auswanderer" with troops and wagons on them, drawn by the studio itself.
 *
 *   HANNIBAL_ROOT=/tmp/close node scratch/close-grounds/stills.ts OUT [NAME…]
 *
 * Needs the four stages built (`npm run map -- build STAGE --series caesar`). Where anyone stands is invented, to show that
 * the ground holds the storyboard's pictures; nothing here is a scene of the episode.
 */
import { copyFileSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = process.env.HANNIBAL_ROOT!;
const SERIES = resolve(import.meta.dirname, "..", "..", "series", "caesar", "data");
for (const d of ["content/scenes", "content/scripts", "data/cache"]) mkdirSync(join(ROOT, d), { recursive: true });
copyFileSync(join(SERIES, "series.json"), join(ROOT, "data", "series.json"));
for (const [from, to] of [["cache/map", "cache/map"], ["map", "map"]] as const) if (!existsSync(join(ROOT, "data", to))) symlinkSync(join(SERIES, from), join(ROOT, "data", to));

type P = [number, number];
const group = (id: string, element: string, side: string, line: [P, P], more: object = {}, facing?: number) => ({ id, element, side, count: 1, basis: "invented", keys: [{ at: "a", line, alpha: 1, ...(facing === undefined ? {} : { facing }) }], ...more });
const foot = (id: string, side: string, a: P, b: P, count: number, facing: number) => group(id, "counter.foot", side, [a, b], { count }, facing);
/** A train that has walked for ten seconds, so that its wagons lie on the way behind its head. */
const trek = (id: string, element: string, from: P, to: P, size: number) => ({ ...group(id, element, "helvetii", [from, from], { size }, 265), keys: [{ at: "a", line: [from, from], alpha: 1, facing: 265 }, { at: "a", seconds: 10, line: [to, to], ease: "linear" }] });
const view = (stage: string, look: P, width_km: number, groups: object[], more: object = {}) => ({ stage, troops: [{ at: "a", look: "men" }], camera: [{ at: "a", look, width_km }], groups, ...more });

const SCENES: Record<string, object> = {
  "rhone-bei-genf": view("rhone-geneva", [5000, 3300], 12, [
    trek("t0", "trek", [7600, 6300], [5200, 6000], 1), trek("t1", "people", [4600, 5400], [2900, 5000], 1), trek("t2", "trek", [3600, 6400], [1200, 5700], 1),
    foot("rom", "rome", [5200, 1200], [7600, 1500], 2, 0),
  ]),
  "enger-weg": view("rhone-geneva", [-9500, -3500], 13, [trek("t0", "trek", [-6000, -1400], [-7500, -3700], 0.8), trek("t1", "people", [-5600, 700], [-6000, -800], 0.8), foot("wache", "helvetii", [-10300, -2600], [-10300, -2600], 1, 110)]),
  saone: view("saone", [900, -1200], 7, [
    trek("t0", "trek", [2300, 500], [700, 100], 1), trek("t1", "people", [400, 700], [-900, 300], 1),
    trek("t2", "trek", [200, -2300], [-1500, -2500], 1), trek("t3", "people", [1200, -2000], [0, -1900], 1),
    foot("rom", "rome", [3000, -400], [3300, 500], 2, 280),
  ]),
  schlachtfeld: view("battlefield", [0, 0], 5.6, [
    foot("linie", "rome", [-1000, 750], [-1000, -650], 4, 90), foot("kamm", "rome", [-1500, 350], [-1500, -250], 2, 90),
    foot("helvetier", "helvetii", [250, 700], [250, -200], 3, 270), group("burg", "wagon-ring", "helvetii", [[1650, -350], [1650, -350]], {}, 270),
  ]),
  "der-berg": view("lost-hill", [300, 0], 7.6, [
    group("lager", "camp", "helvetii", [[-450, 1250], [-450, 1250]], {}, 0),
    foot("labienus", "rome", [1350, 1300], [1350, 850], 2, 270), foot("caesar", "rome", [100, -1350], [1000, -1350], 4, 0),
  ]),
};

writeFileSync(join(ROOT, "content", "scripts", "test.json"), JSON.stringify({ title: "Test", language: "de", beats: [{ id: "a", text: `${Array(40).fill("wort").join(" ")}.`, see: "…", without_fact: "label" }] }));
const BASE = { format: 1, script: "test", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" }, moods: [], texts: [], falls: [], flashes: [], arrows: [] };
const [out, ...only] = process.argv.slice(2);
const { sceneStills } = await import("../../src/scene/command.ts");
await Promise.all(Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k)).map(async ([name, file]) => {
  writeFileSync(join(ROOT, "content", "scenes", `${name}.json`), JSON.stringify({ ...BASE, title: name, ...file }));
  console.log(name, await sceneStills(ROOT, name, [10], { w: 1920, h: 1080 }, join(out!, name)));
}));
