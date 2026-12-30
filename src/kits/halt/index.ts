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
  /** The middle of the camp. */
  on: Pos;
  /** The men leave their ranks, and all stand in them again. */
  from: string;
  to: string;
  /** The camp stands; the men go to sleep; they get up. */
  done: string;
  sleep: string;
  wake: string;
  /** Where wood is fetched. */
  wood: Pos[];
  /** Compass directions of its gates. */
  gates: number[];
  /** With ditch and palisade, or only tents and fires. */
  palisade: boolean;
  /** How far the palisade stands from the middle, in heights of a man. */
  reach?: number;
  facts?: string[];
  assume?: string;
}
export interface HaltNow {
  groups: string[];
  patrol: string[];
  on: Pair;
  wood: Pair[];
  gates: number[];
  palisade: boolean;
  reach: number;
  from: number;
  done: number;
  sleep: number;
  wake: number;
  to: number;
}
/** The least seconds for each part: shorter, and men would have to run. */
const LEAST = { work: 18, evening: 3, night: 3, morning: 14 };

export const halt: Kit<Halt, HaltNow> = {
  list: "halts",
  name: "Lagerbau",
  names: "Lagerbau",
  element: { id: "halt", family: "sign", what: "The men of the groups named leave their ranks and make a camp: ditch, palisade, wood, tents, fires, guards; in the morning they strike the tents and stand in their ranks again. Ditch and palisade stay", stands_for: "A camp the sources name. Who does what, the camp's shape and the number of tents and fires are invented", count_means: "nothing", sides: mayOwn("halt"), params: [{ name: "reach", range: [14, 34], what: "How far the palisade stands from the middle, in heights of a man" }], verbs: ["work", "rest", "guard", "muster"], layer: "troops", scale: "goes with the size of the men; never true to scale", status: "draft", version: 1, look: "docs/style.md, the block style" },
  times: ["from", "to"],
  places: (x) => [x.on, ...x.wood],
  held: false,
  groups: (x) => [...x.groups, ...(x.patrol ?? [])],
  title: (x, who) => `Lagerbau: ${x.groups.map(who).join(", ")}`,
  check(x, told) {
    if (!x.groups?.length) throw new Error("name in `groups` whose men make the camp");
    if (!x.facts?.length && !x.assume?.trim()) throw new Error("name the facts that have a camp there, or say in `assume` why it is shown");
    if (!x.wood?.length) throw new Error("say in `wood` where wood is fetched");
    if (!x.gates?.length) throw new Error("say in `gates` the compass direction of at least one gate");
    const [a, b, c, d, e] = [x.from, x.done, x.sleep, x.wake, x.to].map((w) => told.at(w)) as [number, number, number, number, number];
    for (const [what, has, least] of [["to `done`: the work", b - a, LEAST.work], ["from `done` to `sleep`: the evening", c - b, LEAST.evening], ["from `sleep` to `wake`: the night", d - c, LEAST.night], ["from `wake` to `to`: the morning", e - d, LEAST.morning]] as const)
      if (has < least - 1e-6) throw new Error(`${what} has ${has.toFixed(1)} s, it needs at least ${least}`);
  },
  now(x, t, told) {
    // Ditch and palisade stay when the army has gone.
    if (t < told.at(x.from)) return null;
    return {
      groups: x.groups, patrol: x.patrol ?? [], on: told.place(x.on), wood: x.wood.map(told.place), gates: x.gates, palisade: x.palisade, reach: x.reach ?? 24,
      from: told.at(x.from), done: told.at(x.done), sleep: told.at(x.sleep), wake: told.at(x.wake), to: told.at(x.to),
    };
  },
  without_facts: "assumed",
};
