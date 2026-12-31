/**
 * An army that has halted and makes its camp (scene list `halts`). The men of the groups it names leave their ranks one by one,
 * lay down their arms, dig, fetch wood, set stakes and raise tents; at night they sit by the fires, sleep and stand guard; in the
 * morning they strike the tents, take up their arms and stand in their ranks again, ready for whatever the scene orders next.
 *
 * It only says who does what, where and when (`plan.ts`). How a group marches and how a man walks stays the engine's: the
 * men are the same ones before, during and after. Who does which work, how many tents and fires there are and the shape of the
 * camp are invented; whether there was a camp, and whether it had a palisade, is the scene's claim.
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { mayOwn } from "../../scene/settings.ts";
import type { Kit } from "../kit.ts";

export interface Halt extends Lockable {
  /** Whose men they are. They stand still in their ranks from `from` to `to`, on the camp's own ground. */
  groups: string[];
  /** Horse who ride to and fro before the camp meanwhile. */
  patrol?: string[];
  /** The middle of the camp. An army of the campaign map (`men`) needs none: its camp lies where the army stands. */
  on?: Pos;
  /** The men leave their ranks, and all stand in them again. On the campaign map each comes and goes with his own unit. */
  from: string;
  to: string;
  /** The camp stands; the men go to sleep; they get up. Without `sleep` and `wake` they live in it by day. */
  done?: string;
  sleep?: string;
  wake?: string;
  /** The camp stands already, from the scene's beginning: the army only lives in it. */
  built?: boolean;
  /** Where wood is fetched; outside the camp, unless said. */
  wood?: Pos[];
  /** Compass directions of its gates; where the army comes from and goes to, unless said. */
  gates?: number[];
  /** With ditch and palisade, or only tents and fires. */
  palisade: boolean;
  /** How far the palisade stands from the middle, in heights of a man. */
  reach?: number;
  /** On the campaign map: how large the camp and the men in it are against the men on the march; 0.6 unless said. */
  scale?: number;
  facts?: string[];
  assume?: string;
}
export interface HaltNow {
  groups: string[];
  patrol: string[];
  on: Pair | null;
  wood: Pair[];
  built: boolean;
  night: boolean;
  gates: number[];
  palisade: boolean;
  /** 0: as many men as there are need it. */
  reach: number;
  scale: number;
  from: number;
  /** On the campaign map 0 where the scene does not say it: it follows from when the men have come. */
  done: number;
  sleep: number;
  wake: number;
  to: number;
}
/** The least seconds for each part: shorter, and men would have to run. A small camp, as on the campaign map, has short ways. */
const LEAST = { large: { work: 18, evening: 3, night: 3, morning: 14 }, small: { work: 9, evening: 2, night: 2.5, morning: 9 } };
/** A camp up to so many heights from its middle to its line is a small one. */
export const SMALL = 14;
const leastOf = (x: Halt) => LEAST[x.reach === undefined ? (x.on ? "large" : "small") : x.reach <= SMALL ? "small" : "large"];
/** The seconds of a halt; what the entry leaves out follows from the rest. */
function secondsOf(x: Halt, at: (when: string) => number) {
  const least = leastOf(x);
  const [from, to] = [at(x.from), at(x.to)];
  const done = x.built ? from : x.done ? at(x.done) : from + least.work * 1.15;
  const wake = x.wake ? at(x.wake) : to - least.morning;
  return { from, done, sleep: x.sleep ? at(x.sleep) : wake, wake, to, least };
}

export const halt: Kit<Halt, HaltNow> = {
  list: "halts",
  name: "Lagerbau",
  names: "Lagerbau",
  element: { id: "halt", family: "sign", what: "The men of the groups named leave their ranks and make a camp: ditch, palisade, wood, tents, fires, guards; in the morning they strike the tents and stand in their ranks again. Ditch and palisade stay", stands_for: "A camp the sources name. Who does what, the camp's shape and the number of tents and fires are invented", count_means: "nothing", sides: mayOwn("halt"), params: [{ name: "reach", range: [6, 34], what: "How far the palisade stands from the middle, in heights of a man" }, { name: "scale", range: [0.3, 1], what: "On the campaign map: how large the camp and its men are against the men on the march" }], verbs: ["work", "rest", "guard", "muster"], layer: "troops", scale: "goes with the size of the men; never true to scale", status: "draft", version: 1, look: "docs/style.md, the block style" },
  times: ["from", "to"],
  places: (x) => [...(x.on ? [x.on] : []), ...(x.wood ?? [])],
  held: false,
  groups: (x) => [...x.groups, ...(x.patrol ?? [])],
  title: (x, who) => `Lagerbau: ${x.groups.map(who).join(", ")}`,
  check(x, told) {
    if (!x.groups?.length) throw new Error("name in `groups` whose men make the camp");
    if (!x.facts?.length && !x.assume?.trim()) throw new Error("name the facts that have a camp there, or say in `assume` why it is shown");
    if (x.on && !x.wood?.length) throw new Error("say in `wood` where wood is fetched");
    if (x.on && !x.gates?.length) throw new Error("say in `gates` the compass direction of at least one gate");
    if (x.scale !== undefined && !(x.scale >= 0.3 && x.scale <= 1)) throw new Error("`scale` lies between 0.3 and 1");
    if (!x.sleep !== !x.wake) throw new Error("a night has both `sleep` and `wake`; without them the men live in the camp by day");
    if (x.built && x.done) throw new Error("a camp that is `built` has no `done`");
    const q = secondsOf(x, (w) => told.at(w));
    const parts = [...(x.built ? [] : [["to `done`: the work", q.done - q.from, q.least.work] as const]), ...(x.sleep ? [["from `done` to `sleep`: the evening", q.sleep - q.done, q.least.evening] as const, ["from `sleep` to `wake`: the night", q.wake - q.sleep, q.least.night] as const] : [["from `done` until they get ready to march", q.wake - q.done, 0] as const]), ["from `wake` to `to`: the morning", q.to - q.wake, q.least.morning] as const];
    for (const [what, has, least] of parts) if (has < least - 1e-6) throw new Error(`${what} has ${has.toFixed(1)} s, it needs at least ${least}`);
  },
  now(x, t, told) {
    const { least: _, ...q } = secondsOf(x, (w) => told.at(w));
    // Ditch and palisade stay when the army has gone.
    if (t < q.from && !x.built) return null;
    return { groups: x.groups, patrol: x.patrol ?? [], on: x.on ? told.place(x.on) : null, wood: (x.wood ?? []).map(told.place), gates: x.gates ?? [], palisade: x.palisade, reach: x.reach ?? (x.on ? 24 : 0), scale: x.scale ?? 0.6, built: !!x.built, night: !!x.sleep, ...q, ...(x.on || x.done || x.built ? {} : { done: 0 }) };
  },
  without_facts: "assumed",
};
