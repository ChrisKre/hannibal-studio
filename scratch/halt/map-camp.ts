/**
 * The trial of living camps on the campaign map (src/kits/halt/): Hannibal's army lives in its camp by the Rhône, strikes it, marches up
 * the river and makes the next one.
 *
 *   node scratch/halt/map-camp.ts ROOT OUT [SECOND…]      stills; without seconds it only writes the scene and measures the men
 *
 * Needs the stage `campaign` built. A trial, no scene of an episode: the second camp's place is chosen.
 */
import { copyFileSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const REPO = resolve(import.meta.dirname, "..", "..");
const [ROOT, out, ...at] = process.argv.slice(2) as [string, string, ...string[]];
for (const d of ["content/scenes", "content/scripts", "data"]) mkdirSync(join(ROOT, d), { recursive: true });
copyFileSync(join(REPO, "data", "series.json"), join(ROOT, "data", "series.json"));
for (const k of ["cache", "map"]) if (!existsSync(join(ROOT, "data", k))) symlinkSync(join(REPO, "data", k), join(ROOT, "data", k));

const s = (t: number) => (t < 0 ? `a -${-t}` : `a +${t}`);
const END = 50;
const [A, B] = [[77000, 298500], [79000, 351000]];
const file = {
  format: 1, script: "karte", title: "Lager auf der Karte", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" },
  moods: [], texts: [], falls: [], flashes: [], arrows: [], fights: [], stage: "campaign",
  time: [{ at: "a", light: "day", hour: "Tag", assume: "Trial" }, { at: s(36), seconds: 6, light: "evening", hour: "Abend", assume: "Trial" }, { at: s(42.5), seconds: 4, light: "night", hour: "Nacht", assume: "Trial" }],
  troops: [{ at: "a", look: "men" }],
  camera: [{ at: "a", look: [80000, 325000], width_km: 205 }],
  rivers: [{ id: "rhone", name: "Rhône", through: [55000, 312000] }, { id: "durance", name: "Durance", through: [77875, 316125], either: "Trial" }, { id: "isere", name: "Isère", through: [90875, 448875], either: "Trial" }],
  groups: [{
    id: "heer", element: "counter.column", side: "carthage", count: 1, basis: "invented", for: "carthaginian-army",
    leader: { person: "hannibal", number: false, keys: [{ at: "a", seconds: 0, show: "small" }] },
    men: [{ at: "a", foot: 38000, horse: 8000, assume: "Trial" }], banks: [{ at: "a", river: "rhone", bank: "left", assume: "Trial" }], keys: [],
  }],
  intents: [
    { id: "steht", do: "hold", group: "heer", from: "a", at: A, fade: 0 },
    { id: "zieht", do: "march", group: "heer", from: s(12.5), to: s(32.5), start: A, via: [[74500, 326000], B], assume: "Trial" },
  ],
  halts: process.env.BARE ? [] : [
    { groups: ["heer"], from: s(-40), to: s(10), built: true, palisade: true, assume: "Trial" },
    { groups: ["heer"], from: s(27), sleep: s(46), wake: s(75), to: s(90), palisade: true, assume: "Trial" },
  ],
};
if (process.env.SCALE) for (const h of file.halts) Object.assign(h, { scale: Number(process.env.SCALE) });
writeFileSync(join(ROOT, "content", "scenes", "karte.json"), JSON.stringify(file));
writeFileSync(join(ROOT, "content", "scripts", "karte.json"), JSON.stringify({ title: "Test", language: "de", beats: [{ id: "a", text: `${Array(END * 2).fill("wort").join(" ")}.`, see: "…", without_fact: "label" }] }));

const { loadScene, sceneStills } = await import("../../src/scene/command.ts");
if (at.length) console.log(await sceneStills(ROOT, "karte", at.map(Number), { w: 1280, h: 720 }, out));
else {
  const { menProblems, menSpans } = await import("../../src/scene/men-check.ts");
  const { checkGround } = await import("../../src/scene/stand-check.ts");
  const scene = loadScene(ROOT, "karte");
  const found = menProblems(scene, menSpans(scene, checkGround(ROOT, "campaign").on));
  console.log(found.length ? found.join("\n") : `every man goes soundly for ${scene.seconds} s`);
}
