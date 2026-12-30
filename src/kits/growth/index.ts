/**
 * Built-up land that grows (scene list `growth`): one block for so many hectares of buildings, each rising in the year its data
 * give it (data/growth.json, written by `npm run map -- growth STAGE`). A year runs to the next over seconds, forwards or
 * backwards. What belongs to the city in that year has its colour, what does not yet is pale.
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { GROWTH } from "../../scene/settings.ts";
import { ease, type Kit } from "../kit.ts";

export interface Growing extends Lockable {
  /** From when it stands on the map, and until when. */
  from: string;
  to: string;
  /** Whose growth, by its name in data/growth.json. */
  data: string;
  /** The middle of it, for the lens and the editor. */
  on: Pos;
  /** The year it shows; from each `at` on it runs to `year` over `seconds`. The first holds from the start. */
  years: { at: string; seconds?: number; year: number }[];
  /** From then on, what was built after a year stands out in a colour of its own. */
  lit?: { at: string; after: number }[];
  facts?: string[];
  assume?: string;
}
export interface GrowingNow {
  data: string;
  on: Pair;
  /** The year now, and at even steps back through the time a block takes to rise. */
  years: number[];
  /** What stands out: built after this year, this strongly. */
  after: number;
  lit: number;
}
/** Seconds in which a block rises or sinks, or changes its colour, and the steps in which it is looked at. */
const RISE = 0.7;
const STEPS = 14;

function yearAt(x: Growing, t: number, at: (when: string) => number): number {
  let year = x.years[0]!.year;
  for (const [i, k] of x.years.entries()) {
    const u = t - at(k.at);
    if (i && u >= 0) year += (k.year - year) * (k.seconds ? ease(u / k.seconds) : 1);
  }
  return year;
}

export const growth: Kit<Growing, GrowingNow> = {
  list: "growth",
  name: "Wachstum",
  names: "Wachstum",
  element: { id: "growth", family: "effect", what: "Blocks that rise over the land year by year, one for so many hectares of buildings", stands_for: "The built-up land of a city and its neighbours in a year, from a data set; what the data do not say is said in `assume`", count_means: "none", sides: ["neutral"], params: [{ name: "year", range: [0, 2020], what: "The year it shows" }], verbs: ["rise", "sink", "light up"], layer: "effects", scale: "true to the data: each block stands where the land is built on, higher than life", status: "draft", version: 1, look: "docs/style.md, Ink plus depth" },
  times: ["from", "to"],
  places: (x) => [x.on],
  held: false,
  check(x, told) {
    if (!GROWTH[x.data]) throw new Error(`no growth called "${x.data}" in data/growth.json. Run: npm run map -- growth ${x.data}`);
    if (!x.years?.length) throw new Error("needs `years`, the year it shows");
    if (!x.facts?.length && !x.assume) throw new Error("needs `facts` or `assume`");
    const times = x.years.map((k) => told.at(k.at));
    if (times.some((t, i) => i > 0 && t < times[i - 1]!)) throw new Error("its `years` must be in time order");
  },
  now(x, t, told) {
    if (t < told.at(x.from) || t >= told.at(x.to)) return null;
    const lit = (x.lit ?? []).filter((k) => told.at(k.at) <= t).at(-1);
    return {
      data: x.data,
      on: told.place(x.on),
      years: Array.from({ length: STEPS }, (_, i) => yearAt(x, Math.max(told.at(x.from), t - (i * RISE) / (STEPS - 1)), told.at)),
      after: lit?.after ?? 0,
      lit: lit ? ease((t - told.at(lit.at)) / RISE) : 0,
    };
  },
  without_facts: "assumed",
};
