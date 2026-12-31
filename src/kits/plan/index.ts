/**
 * A way that somebody means to go (scene list `plans`), a trial (#976): a strip of scorched parchment with a dashed line in his
 * side's colour grows over the land to an arrowhead. Nobody marches on it. It may leave the picture and come back into it.
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { SIDES } from "../../scene/settings.ts";
import { ease, type Kit } from "../kit.ts";
import { upTo } from "../pages/index.ts";
import { courseOf } from "../rampart/index.ts";

export interface Plan extends Lockable {
  /** When it begins to grow, and when it is gone. */
  at: string;
  until: string;
  /** The places it goes through, from its start to its head. */
  points: Pos[];
  /** Seconds to grow, and to fade before `until`; 1.5 unless said. */
  grow: number;
  closes?: number;
  /** Whose plan it is: the colour of its dashes. */
  side: string;
  why: string;
  facts?: string[];
  /** What of it is a guess; the exact line nearly always is. */
  assume?: string;
}
export interface PlanNow {
  line: Pair[];
  /** Metres from its start to its head when it is all there. */
  length: number;
  alpha: number;
  side: string;
}

const CLOSES = 1.5;

export const plan: Kit<Plan, PlanNow> = {
  list: "plans",
  name: "Geplanter Weg",
  names: "Geplante Wege",
  element: { id: "arrow.plan", family: "line", what: "A strip of scorched parchment with dashes in a side's colour grows over the land to an arrowhead", stands_for: "A way somebody means to go; nobody is on it, and the exact line is a guess", count_means: "none", sides: "any", params: [{ name: "grow", range: [1, 15], what: "Seconds to grow" }], verbs: ["grow", "fade"], layer: "effects", scale: "fixed width in units", status: "draft", version: 1, look: "docs/style.md, What is not really happening" },
  times: ["at", "until"],
  places: (x) => x.points ?? [],
  held: false,
  check(x, told) {
    const it = `plan "${x.at}"`;
    if (!(x.points?.length > 1)) throw new Error(`${it}: "points" are at least two places, from its start to its head`);
    if (!(x.grow > 0)) throw new Error(`${it}: "grow" is a number of seconds`);
    if (!SIDES.includes(x.side)) throw new Error(`${it}: "side" says whose plan it is: ${SIDES.join(", ")}`);
    if (!x.why?.trim()) throw new Error(`${it}: say in "why" what is planned`);
    if (x.grow + (x.closes ?? CLOSES) > told.at(x.until) - told.at(x.at)) throw new Error(`${it}: it needs longer to grow and fade than it lasts`);
  },
  now(x, t, told) {
    const [t0, t1] = [told.at(x.at), told.at(x.until)];
    if (t <= t0 || t >= t1) return null;
    const { at, length } = courseOf(x.points.map(told.place));
    return { line: upTo(at, ease((t - t0) / x.grow)), length, side: x.side, alpha: ease((t1 - t) / Math.max(0.01, x.closes ?? CLOSES)) };
  },
  without_facts: "assumed",
  line: true,
  canvas: (cuts, on) => cuts.map((c) => ({ at: `${c.id} +0.2`, until: `${c.id}.end`, points: [on(-0.3, -0.1, c.km), on(-0.05, 0.12, c.km), on(0.28, 0.02, c.km)], grow: 1, closes: 0.2, side: SIDES[0]!, why: "canvas" })),
};
