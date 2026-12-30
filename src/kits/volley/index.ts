/**
 * A volley (scene list `volleys`): javelins or arrows leave the men of one group, fly in an arc over the ground onto the men of
 * another or onto a place, and stay stuck in shields and ground a while. Whoever throws lifts his javelin first. Nobody falls by
 * it: who falls says the battle. A javelin can nail a shield to the next man's (`pins`): both shake it, throw it away and go on without. `ground.ts` puts it on the ground, from the men as they stand in that second.
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import type { Kit } from "../kit.ts";

/** What flies. A `pilum` is the Romans' javelin: its long iron bends when it strikes, so that its shaft hangs down. */
export const WEAPONS = ["javelin", "pilum", "arrow"] as const;
export type Weapon = (typeof WEAPONS)[number];
export interface Volley extends Lockable {
  at: string;
  /** The group that throws or shoots. */
  shooters: string;
  /** The group it is meant for, or `on` a place. */
  target?: string;
  on?: Pos;
  weapon?: Weapon;
  /** Seconds in the air, and seconds over which they leave. */
  seconds?: number;
  over?: number;
  /** How many are drawn; claims no number. */
  count?: number;
  /** Seconds they stay stuck. */
  stuck?: number;
  /** Of the javelins that strike a shield, the share (up to 1) that nails it to the next man's; the men shake it for `holds` seconds, then they throw it away. */
  pins?: number;
  holds?: number;
  facts?: string[];
  assume?: string;
}
/** One javelin or arrow: its number, when it leaves and when it strikes. */
export interface Shot {
  k: number;
  leaves: number;
  strikes: number;
}
export interface VolleyNow {
  /** Its place in the scene's list: chance hangs on it. */
  i: number;
  shooters: string;
  target?: string;
  on?: Pair;
  weapon: Weapon;
  stuck: number;
  pins: number;
  holds: number;
  /** How many there are in all. */
  count: number;
  /** Those that are lifted, fly or are stuck now; where shields are pinned also those from before, for these stay without their shields. */
  shots: Shot[];
}
/** Unless said: seconds a javelin is lifted, over which they leave, in the air and stuck, seconds it takes to go, seconds a pinned shield is held, and how many. */
export const VOLLEY = { lift: { javelin: 0.8, pilum: 0.8, arrow: 0 }, over: 1.2, flight: 1.7, stuck: 6, goes: 0.8, holds: 3, count: { javelin: 50, pilum: 50, arrow: 40 }, most: 150 };
/** Men are asked for every fifth of a second only: at these seconds a javelin leaves its man or strikes one. */
const BEAT = 0.2;
export const beat = (t: number) => Math.round(Math.ceil(t / BEAT - 1e-6) * BEAT * 1000) / 1000;
const frac = (x: number) => x - Math.floor(x);

export const volley: Kit<Volley, VolleyNow> = {
  list: "volleys",
  name: "Salve",
  names: "Salven",
  title: (x, who) => `${x.weapon === "javelin" || x.weapon === "pilum" ? "Speere" : "Pfeile"}: ${who(x.shooters)}`,
  element: { id: "volley", family: "effect", what: "Javelins or arrows that leave the men of one body, fly in an arc onto another and stay stuck in shields and ground a while; whoever throws lifts his javelin first", stands_for: "Throwing or shooting the sources name; some drawn for many, never a count. Who falls says the battle, not the volley", count_means: "nothing", sides: "any", params: [{ name: "seconds", range: [0.8, 3], what: "Seconds in the air" }, { name: "over", range: [0.2, 40], what: "Seconds over which they leave" }, { name: "count", range: [4, VOLLEY.most], what: "How many are drawn" }, { name: "stuck", range: [1, 30], what: "Seconds they stay stuck" }, { name: "pins", range: [0, 1], what: "Share of the shields struck that are nailed to the next man's and thrown away" }, { name: "holds", range: [0.5, 20], what: "Seconds the men shake a pinned shield before they throw it away" }], verbs: ["lift", "fly", "stick", "pin", "fade"], layer: "effects", scale: "as long as the men who throw are tall; the arc lifts with the distance", status: "draft", version: 3, look: "docs/style.md, the block style" },
  times: ["at"],
  places: (x) => (x.on ? [x.on] : []),
  groups: (x) => (x.target ? [x.shooters, x.target] : [x.shooters]),
  held: false,
  of_a_fight: true,
  check(x) {
    const say = (what: string) => new Error(`volley "${x.at}": ${what}`);
    if (!x.target === !x.on) throw say("at a group (target) or a place (on), one of them");
    if (x.target === x.shooters) throw say("nobody throws at his own group");
    if (!x.facts?.length && !x.assume?.trim()) throw say('name the facts for the volley, or say in "assume" why it is shown');
    if (x.weapon !== undefined && !WEAPONS.includes(x.weapon)) throw say(`a weapon is one of ${WEAPONS.join(", ")}`);
    if (x.count !== undefined && !(Number.isInteger(x.count) && x.count > 0 && x.count <= VOLLEY.most)) throw say(`"count" is a whole number, at most ${VOLLEY.most}`);
    if (x.pins !== undefined && !(x.pins >= 0 && x.pins <= 1)) throw say('"pins" is a share from 0 to 1');
    if (x.pins && (x.weapon ?? "arrow") === "arrow") throw say("an arrow pins no shields: take a javelin or a pilum");
    if (x.pins && !x.target) throw say('"pins" needs a group (target) whose shields it strikes');
    for (const k of ["seconds", "over", "stuck", "holds"] as const) if (x[k] !== undefined && !(x[k]! > 0)) throw say(`"${k}" is a number of seconds above 0`);
  },
  now(x, t, told, i) {
    const weapon = x.weapon ?? "arrow";
    const [t0, lift, flight, stuck, count] = [told.at(x.at), VOLLEY.lift[weapon], x.seconds ?? VOLLEY.flight, x.stuck ?? VOLLEY.stuck, x.count ?? VOLLEY.count[weapon]];
    if (t <= t0) return null;
    const shots: Shot[] = [];
    for (let k = 0; k < count; k++) {
      // Evenly over the time, each a little early or late: a long volley never stops.
      const r = frac(Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453);
      const leaves = beat(t0 + lift + ((k + r) / count) * (x.over ?? VOLLEY.over));
      const strikes = beat(leaves + flight * (0.92 + 0.16 * frac(r * 7919)));
      if (t > leaves - lift && (x.pins || t < strikes + stuck + VOLLEY.goes)) shots.push({ k, leaves, strikes });
    }
    return shots.length ? { i, shooters: x.shooters, ...(x.target ? { target: x.target } : { on: told.place(x.on!) }), weapon, stuck, pins: x.pins ?? 0, holds: x.holds ?? VOLLEY.holds, count, shots } : null;
  },
  without_facts: "assumed",
};
