/** A strike: a burst of light and a ring that widens, at one place (scene list `flashes`). */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import type { Kit } from "../kit.ts";

export interface Flash extends Lockable {
  at: string;
  on: Pos;
  /** How long it lasts; 1.1 unless said. */
  seconds?: number;
  facts?: string[];
}
export interface FlashNow {
  at: Pair;
  /** 0 to 1. */
  age: number;
}

export const strike: Kit<Flash, FlashNow> = {
  list: "flashes",
  name: "Blitz",
  names: "Blitze",
  element: { id: "flash", family: "effect", what: "A burst of light with short rays, then a ring with a dark edge that widens and fades: a strike", stands_for: "A blow the sources name, at a place they give or a place marked invented", count_means: "none", sides: "any", params: [{ name: "seconds", range: [0.5, 2], what: "How long it lasts" }], verbs: ["strike"], layer: "effects", scale: "fixed in units", status: "draft", version: 2, look: "Burst and dark-edged ring since element v2 (#220)" },
  times: ["at"],
  places: (x) => [x.on],
  held: true,
  now(x, t, told) {
    const age = (t - told.at(x.at)) / (x.seconds ?? 1.1);
    return age >= 0 && age < 1 ? { at: told.place(x.on), age } : null;
  },
  without_facts: "invented",
  // Struck just before the picture is taken.
  canvas: (cuts, on) => cuts.map((z) => ({ at: `${z.id} +${(z.held - 0.15).toFixed(2)}`, on: on(0, 0.05, z.km), seconds: 1 })),
};
