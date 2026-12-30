/**
 * Which army stood in which formation. One sheet for each series; the simulation knows only the building blocks (`Form` in ../arms/world.ts).
 * A line without a passage is refused. `read` says how far the passage was read; `guess` names what no source gives.
 */
import { type Form } from "../arms/world.ts";
export interface Entry extends Form { series: string; army: string; name: string; years: [number, number]; passage: string; says: string; guess: string }
export const SHEET: Entry[] = [
  { series: "caesar", army: "helvetii", name: "phalanx", years: [-58, -58], passage: "Caesar, Gallic War 1.24-25", says: "in very close order, as a phalanx; javelins pin several shields at one blow, many let the shield go", room: [0.66, 0.9], shields: "wall", breaks: 0.5, guess: "0.66 m a man, and that it comes apart when half of the front has no shield" },
  { series: "caesar", army: "germans", name: "phalanx", years: [-58, -58], passage: "Caesar, Gallic War 1.52", says: "quickly, by their custom, a phalanx; some Romans leap onto it, tear shields away and strike from above", room: [0.66, 0.9], shields: "wall", breaks: 0.5, guess: "0.66 m a man; the short sword in their hands" },
  { series: "caesar", army: "romans", name: "tortoise", years: [-57, -52], passage: "Caesar, Gallic War 5.9", says: "the Seventh Legion makes a tortoise and takes the place in the wood with few wounds", room: [0.7, 0.98], shields: "roof", guess: "six abreast and eight deep; who holds the shield where follows Cassius Dio 49.30, written far later" },
  { series: "caesar", army: "romans", name: "ring", years: [-57, -53], passage: "Caesar, Gallic War 4.37 and 5.33-35", says: "300 men in a ring hold for more than four hours; in the other ring each cohort that runs out bares the flank of the rest", room: [1.18, 0.98], shields: "ring", guess: "three deep, and how wide" },
];
export function formation(series: string, army: string, name: string, year: number, sheet = SHEET): Entry {
  const e = sheet.find((f) => f.series === series && f.army === army && f.name === name && year >= f.years[0] && year <= f.years[1]);
  if (!e) throw new Error(`No ${name} for ${army} in ${Math.abs(year)} ${year < 0 ? "BC" : "AD"}: the sheet of ${series} names no such formation.`);
  if (!e.passage.trim()) throw new Error(`The ${name} of ${army} has no passage.`);
  return e;
}
