/**
 * A volley of arrows (scene list `volleys`): from the marks of one group, arcs through the air onto another group's marks
 * or a place, and the arrows stay stuck in the ground a moment. For fighting at a distance with bows.
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import type { Kit } from "../kit.ts";

export interface Volley extends Lockable {
  at: string;
  /** The group that shoots. */
  shooters: string;
  /** The group shot at, or `on` a place. */
  target?: string;
  on?: Pos;
  /** Seconds in the air; 1.8 unless said. */
  seconds?: number;
  /** How many arrows are drawn; 14 unless said. Claims no number. */
  arrows?: number;
  facts?: string[];
  assume?: string;
}
/** An arrow: from where, to where, how far through the flight (0 to 1), and after it how many seconds stuck. */
export interface Shot {
  from: Pair;
  to: Pair;
  u: number;
  stuck: number;
  seed: number;
}
/** Seconds: over how many the arrows leave, how long they fly and stay stuck; and how many there are. */
export const VOLLEY = { launch: 0.7, flight: 1.8, stuck: 2.5, arrows: 14 };
const frac = (x: number) => x - Math.floor(x);

export const volley: Kit<Volley, Shot[]> = {
  list: "volleys",
  name: "Salve",
  names: "Salven",
  title: (x, who) => `Salve: ${who(x.shooters)}`,
  element: { id: "volley", family: "effect", what: "Arrows that arc high from one body onto another, their shadows on the ground below, and stay stuck a moment", stands_for: "Shooting with bows the sources name; a few arrows drawn for many, never a count", count_means: "nothing", sides: "any", params: [{ name: "seconds", range: [1, 3], what: "Seconds in the air" }, { name: "arrows", range: [4, 30], what: "How many are drawn" }], verbs: ["shoot", "stick", "fade"], layer: "effects", scale: "fixed in units; the arc lifts with the distance", status: "draft", version: 1, look: "The owner's fight look (8 Dec): arrows for fighting at a distance; not drawn yet (#435)" },
  times: ["at"],
  places: (x) => (x.on ? [x.on] : []),
  groups: (x) => (x.target ? [x.shooters, x.target] : [x.shooters]),
  held: false,
  of_a_fight: true,
  undrawn: "#435",
  check(x) {
    if (!x.target === !x.on) throw new Error(`volley "${x.at}": shoot at a group (target) or a place (on), one of them`);
    if (!x.facts?.length && !x.assume) throw new Error(`volley "${x.at}": name the facts for the volley, or say in "assume" why it is shown`);
  },
  now(x, t, told, i) {
    const t0 = told.at(x.at);
    const flight = x.seconds ?? VOLLEY.flight;
    if (t < t0 || t > t0 + VOLLEY.launch + flight + VOLLEY.stuck) return null;
    const out: Shot[] = [];
    for (let k = 0; k < (x.arrows ?? VOLLEY.arrows); k++) {
      const r = (j: number) => frac(Math.sin((i + 1) * 12.9898 + k * 78.233 + j * 37.719) * 43758.5453);
      const start = t0 + VOLLEY.launch * r(1);
      if (t < start) continue;
      const from = told.marks(x.shooters, start);
      const to = x.target ? told.marks(x.target, start + flight) : [told.place(x.on!)];
      if (!from.length || !to.length) continue;
      const f = from[k % from.length]!;
      const g = to[Math.floor(r(2) * to.length) % to.length]!;
      // Arrows fall round their mark, not on one point: a scatter of a tenth of the distance.
      const d = Math.hypot(g[0] - f[0], g[1] - f[1]) * 0.1;
      const aim: Pair = [g[0] + (r(3) - 0.5) * 2 * d, g[1] + (r(4) - 0.5) * 2 * d];
      out.push({ from: f, to: aim, u: Math.min(1, (t - start) / flight), stuck: Math.max(0, t - start - flight), seed: i * 100 + k });
    }
    return out;
  },
  without_facts: "assumed",
};
