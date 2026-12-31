/**
 * The trial scenes of #977: `node scratch/four-views/make.ts [SKETCH]` writes them into content/scenes/trial-*.json, where the
 * studio's commands find them. They are test scenes and never committed (delete them afterwards). SKETCH: the trial scene of #975
 * (content/sketches/rhone-probestueck.json); places, light and camps are taken from it. The units and why they stand there: README.md.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const probe = JSON.parse(readFileSync(process.argv[2] ?? join(root, "content", "sketches", "rhone-probestueck.json"), "utf8"));
export type P = [number, number];
interface Unit { id: string; el: "foot" | "horse" | "column"; men?: number; blocks?: number; ranks?: number; size?: number; at: P; face: number }
/** Two closed fronts on both banks. The lines place their units; `at` only counts where a scene has no line. */
export const HANNIBAL: Unit[] = [
  { id: "h-reiter-nord", el: "horse", men: 4000, ranks: 2, at: [-6500, -10500], face: 110 },
  { id: "h-front-nord", el: "foot", men: 9000, at: [-6900, -11500], face: 115 },
  { id: "h-front-mitte", el: "foot", men: 9000, at: [-7200, -12400], face: 125 },
  { id: "h-front-sued", el: "foot", men: 9000, at: [-7900, -13400], face: 129 },
  { id: "h-reiter-sued", el: "horse", men: 4000, ranks: 2, at: [-8300, -14200], face: 129 },
];
export const VOLCAE: Unit[] = [
  { id: "v-front-sued", el: "foot", blocks: 8, ranks: 2, at: [-6500, -14000], face: 309 },
  { id: "v-front-mitte", el: "foot", blocks: 8, ranks: 2, at: [-5700, -13000], face: 309 },
  { id: "v-front-nord", el: "foot", blocks: 8, ranks: 2, at: [-5100, -11900], face: 295 },
  { id: "v-reiter", el: "horse", blocks: 4, ranks: 2, at: [-4900, -11000], face: 280 },
];
const guess = "Round 1 of the reference piece: where the unit stands and why is the studio's guess (#977).";
const group = (u: Unit, side: string) => ({
  id: u.id, element: `counter.${u.el}`, side, count: 1, basis: "invented", for: side === "gauls" ? "volcae" : "carthaginian-army", note: guess,
  facts: [side === "gauls" ? "volcae-hold-the-far-bank" : "army-at-the-rhone"],
  banks: [{ at: "eins", river: "rhone", bank: side === "gauls" ? "left" : "right", facts: [side === "gauls" ? "volcae-hold-the-far-bank" : "hanno-sent-on-the-third-night"] }],
  ...(u.blocks ? { blocks: u.blocks } : {}), ...(u.ranks ? { ranks: u.ranks } : {}), ...(u.size ? { size: u.size } : {}),
  ...(u.men ? { men: [{ at: "eins", [u.el === "horse" ? "horse" : "foot"]: u.men, facts: ["army-at-the-rhone"] }] } : {}),
  keys: [{ at: "eins", seconds: 0, points: [u.at], facing: u.face, alpha: 1 }],
});
export const units = [...HANNIBAL.map((u) => group(u, "carthage")), ...VOLCAE.map((u) => group(u, "gauls"))];
Object.assign(units[2]!, { leader: { person: "hannibal" } });
const assume = "Round 1 of the reference piece: two closed fronts are the studio's guess (#977).";
/** Each front follows its own bank. From left to right, as each side looks. */
export const lines = [
  { groups: HANNIBAL.map((u) => u.id), front: [[-5850, -9500], [-5900, -10500], [-6100, -11500], [-6480, -12500], [-7180, -13500], [-7750, -14700], [-7900, -15600]], middle: [-6530, -12600], faces: [-4700, -12700], assume },
  { groups: VOLCAE.map((u) => u.id), front: [[-7550, -15300], [-7440, -14500], [-6800, -13500], [-5950, -12500], [-5460, -11500], [-5300, -10000]], middle: [-6200, -12830], faces: [-8000, -11900], assume },
];
// While horse turn from blocks into men, the check reckons a horse as wide as it is long.
for (const u of units) if (u.element === "counter.horse") Object.assign(u, { stands: [{ from: "eins", to: "eins +12", in: "others", why: "It stands side by side with the next unit, a closed front." }] });
/** Three small bodies of the Volcae between the tents: on the paths to the gates and beside the middle, where no tent stands. */
export const inside = ([[-0.4, 0.34], [-0.27, -0.53], [0.33, -0.5]] as P[]).map((at, i) => ({ ...group({ id: `v-lager-${i + 1}`, el: "foot", blocks: 1, at: [-4700, -12700], face: 309 }, "gauls"), inside: { camp: "lager-volcae", at } }));
/** The last of Hannibal's foot come in by the western track. */
export const chain = { ...group({ id: "h-nachzug", el: "column", men: 11000, at: [-16600, -14850], face: 60 }, "carthage"), chain: { track: 0, wagon_after: 4 }, keys: [{ at: "eins", seconds: 0, points: [[-14900, -13900]], facing: 60, alpha: 1 }, { at: "eins", seconds: 12, points: [[-13600, -12500]], ease: "linear" }] };
const camp = (id: string, side: string, at: string) => ({ id, element: "camp", side, count: 1, basis: "invented", note: guess, facts: [], banks: [{ at: "eins", river: "rhone", bank: side === "gauls" ? "left" : "right", facts: [side === "gauls" ? "volcae-hold-the-far-bank" : "hanno-sent-on-the-third-night"] }], keys: [{ at: "eins", seconds: 0, points: [probe.places[at].at], alpha: 1 }] });

/** One beat of so many words at a word a second: the scene lasts as long. */
const words = (n: number) => Array.from({ length: n }, () => "Wort").join(" ");
writeFileSync(join(root, "content", "scripts", "trial.json"), JSON.stringify({ title: "Trial", language: "de", status: "draft", beats: [{ id: "eins", text: words(12), see: "a trial", without_fact: "label" }] }, null, 1));
const light = [{ at: "eins", light: "golden", hour: "Stunde unbekannt", assume: "A trial; low sun as in #975." }];
const scene = (name: string, more: object) => writeFileSync(join(root, "content", "scenes", `trial-${name}.json`), JSON.stringify({
  format: 1, title: `Trial ${name} (#977)`, script: "trial", stage: "rhone-crossing", status: "draft",
  timing: { words_per_minute: 60, pause: 0, tail: 0, how: "a trial" }, places: probe.places, rivers: probe.rivers, land: probe.land, texts: [], time: light, views: "trial", troops: [{ at: 0, look: "blocks" }], ...more,
}, null, 1));
const view = (look: P, width_km: number, at = "eins", seconds = 0) => ({ at, seconds, look, width_km });
export const camps = [camp("lager-hannibal", "carthage", "near-camp"), camp("lager-volcae", "gauls", "volcae-camp")];
const CLOSE = view([-4600, -12000], 24);
const standoff = { lines, groups: [...units, ...inside, chain, ...camps], camera: [CLOSE] };

scene("blocks", standoff);
scene("men", { ...standoff, troops: [{ at: 0, look: "men" }] });
scene("50km", { ...standoff, camera: [view([1500, -1200], 50)] });
scene("battle", { ...standoff, camera: [view([-6500, -12500], 5)], troops: [{ at: 0, look: "men" }] });
// The dive: the blocks stand, the camera sinks from 24 to 5 km, and at about 12 km they turn into their men.
scene("dive", { ...standoff, camera: [CLOSE, { ...view([-6500, -12500], 4.5, "eins +1", 6) }], troops: [{ at: 0, look: "blocks" }, { at: "eins +2.6", look: "men", seconds: 2.4 }] });
// The commander named: from second 1 on he grows for 2.5 seconds. The same at 24 and at 5 km.
const named = units.map((u) => (u.id === "h-front-mitte" ? { ...u, leader: { person: "hannibal", keys: [{ at: "eins +1", show: "large", seconds: 2.5 }] } } : u));
scene("named", { ...standoff, groups: [...named, ...inside, chain, ...camps] });
scene("named-5km", { ...standoff, groups: [...named, ...inside, chain, ...camps], camera: [view([-6500, -12500], 5)], troops: [{ at: 0, look: "men" }] });
// The same with Hanno's planned way (#976): it starts at the northern horsemen. The land as in docs/features/map-and-terrain/evidence/hanno-way.json.
const way = { side: "carthage", until: "eins.end", closes: 0.2, facts: ["hanno-sent-on-the-third-night", "livy-hanno-orders", "hanno-crosses-at-an-island"], assume: "The exact line is a guess of the studio (#976)." };
scene("plan", { ...standoff, groups: [...named, ...inside, chain, ...camps], plans: [
  { ...way, at: "eins +4", grow: 2, points: [[-6750, -9750], [-6880, -8700], [-7450, -7000], [-8000, -4400], [-8100, -1800]], why: "Hannibal's plan: Hanno goes up the river at night and crosses far above." },
  { ...way, at: "eins +6", grow: 2, points: [[2600, -1000], [-300, -5600], [-1300, -9500], [-1500, -12600], [-2600, -14100], [-4700, -13950]], why: "Hannibal's plan: Hanno comes back on the far bank, behind the Volcae." },
], texts: [{ text: "Hanno", kind: "label", from: "eins +4.5", to: "eins.end", on: [-9000, -5950], facts: ["hanno-sent-on-the-third-night"] }] });
// Hanno behind the Volcae: his three units on the places of the fight in #975, his name over the middle one.
const hanno = ([[-4833, -13185], [-4760, -13476], [-4686, -13767]] as P[]).map((at, i) => ({ ...group({ id: `hanno-${i + 1}`, el: "foot", at, face: 256 }, "carthage"), for: "hanno", facts: ["gauls-caught-from-behind"], banks: [{ at: "eins", river: "rhone", bank: "left", facts: ["gauls-caught-from-behind"] }], ...(i === 1 ? { leader: { person: "hanno" } } : {}) }));
scene("hanno", { ...standoff, groups: [...units, ...inside, chain, ...hanno, ...camps], camera: [view([-6500, -12500], 5)], troops: [{ at: 0, look: "men" }] });
// The chain closer by, on its track.
scene("march", { lines, groups: [...units, ...inside, chain, ...camps], camera: [view([-13800, -12700], 15)] });
scene("camp", { lines, groups: [...units, ...inside, chain, ...camps], camera: [view([-5200, -12900], 9)] });

// Close to the river's edge, and on the steepest ground there is east of the river (11 degrees over 800 m, drawn three times as high).
const slope = [group({ id: "hang-oben", el: "foot", at: [2000, -16450], face: 309 }, "gauls"), group({ id: "hang-unten", el: "foot", at: [500, -15400], face: 309 }, "gauls"), group({ id: "hang-reiter", el: "horse", at: [500, -13750], face: 280 }, "gauls")];
scene("slope", { groups: slope, camera: [view([800, -15000], 15)] });
const bank = [group({ id: "ufer", el: "foot", men: 9000, at: [-6950, -12150], face: 129 }, "carthage"), group({ id: "wache", el: "foot", men: 1000, at: [-7600, -13150], face: 129 }, "carthage"), group({ id: "gegenueber", el: "foot", at: [-5600, -13350], face: 309 }, "gauls")];
scene("bank", { groups: bank, camera: [view([-6500, -12500], 15)] });

// The far view on the campaign stage, with the same word on it and without: the ground under the army is all that differs.
const far = (side: string, id: string, at: P, men: object, more: object = {}) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", note: guess, facts: [], banks: [{ at: "eins", river: "rhone", bank: side === "gauls" ? "left" : "right", facts: ["volcae-hold-the-far-bank"] }], men: [{ at: "eins", ...men }], keys: [{ at: "eins", seconds: 0, points: [at], alpha: 1 }], ...more });
const farScene = {
  stage: "campaign", places: {}, land: undefined, rivers: [
    { id: "rhone", name: "Rhône", through: [63438, 460375] },
    { id: "durance", name: "Durance", through: [114875, 297125], either: "Nobody crosses it here." },
  ], camera: [view([54439, 313185], 400)],
  groups: [
    far("carthage", "heer", [24000, 312000], { foot: 38000, horse: 8000, facts: ["army-at-the-rhone"] }, { leader: { person: "hannibal", number: false } }),
    far("gauls", "volcae", [82000, 325000], { unknown: true, facts: ["volcae-hold-the-far-bank"] }),
  ],
};
scene("far", farScene);
scene("far-today", { ...farScene, views: undefined });
