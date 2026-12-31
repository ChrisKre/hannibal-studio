/** Smoke: a column that rises from a place and thins away (scene list `smoke`). It stands on the ground. */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import type { Kit } from "../kit.ts";

/** From `at` for `seconds`. A claim like any other: it names its facts. */
export interface Smoke extends Lockable {
  at: string;
  on: Pos;
  seconds: number;
  /** A sign meant to be seen from afar (a trial, #976): one tall pale column with a small glow at its foot. */
  signal?: true;
  facts?: string[];
}
export interface SmokeNow {
  at: Pair;
  /** Seconds since it began. */
  age: number;
  fade: number;
  signal?: true;
}
/** Over how many seconds it thins away after its own. */
const THINS = 2;

export const smoke: Kit<Smoke, SmokeNow> = {
  list: "smoke",
  name: "Rauch",
  names: "Rauch",
  element: { id: "smoke", family: "effect", what: "A column of smoke that rises and thins", stands_for: "Smoke the sources name (a signal, a fire)", count_means: "none", sides: ["neutral"], params: [{ name: "seconds", range: [1, 10], what: "How long it rises" }], verbs: ["rise", "fade"], layer: "effects", scale: "fixed in units", status: "draft", version: 2, look: "docs/style.md, Ink plus depth" },
  times: ["at"],
  places: (x) => [x.on],
  held: false,
  now(x, t, told) {
    const age = t - told.at(x.at);
    return age >= 0 && age < x.seconds + THINS ? { at: told.place(x.on), age, fade: age <= x.seconds ? 1 : 1 - (age - x.seconds) / THINS, ...(x.signal ? { signal: true as const } : {}) } : null;
  },
  without_facts: "invented",
  // The picture is taken three quarters into each cut; it rises from the start.
  canvas: (cuts, on) => cuts.map((z) => ({ at: `${z.id} +0.5`, on: on(0, 0.05, z.km), seconds: 6 })),
};
