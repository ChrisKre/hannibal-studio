/**
 * A highlight (storyboard v7; scene list `highlights`): a glow that runs along a line of places (a river as drawn, a road)
 * from its first place to its last over `seconds`, breathes while the voice names it, and fades by `to`. A gesture that
 * points: it claims no more than the line it follows, which says `why` it runs where it does.
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { ease, type Kit } from "../kit.ts";

export interface Highlight extends Lockable {
  points: Pos[];
  from: string;
  to: string;
  /** Seconds to run its length; 3 unless said. */
  seconds?: number;
  why: string;
}
export interface HighlightNow {
  points: Pair[];
  /** How far it has run, 0 to 1. */
  grow: number;
  alpha: number;
}

export const highlight: Kit<Highlight, HighlightNow> = {
  list: "highlights",
  name: "Hervorhebung",
  names: "Hervorhebungen",
  times: ["from", "to"],
  places: (x) => x.points,
  held: false,
  check(x) {
    if (!x.points || x.points.length < 2) throw new Error(`highlight "${x.from}": a line of at least two places`);
    if (!x.why?.trim()) throw new Error(`highlight "${x.from}": say why the line runs where it does`);
  },
  now(x, t, told) {
    const [a, b] = [told.at(x.from), told.at(x.to)];
    const alpha = Math.min(ease((t - a) / 0.4), ease((b - t) / 0.8));
    return alpha > 0.001 ? { points: x.points.map(told.place), grow: ease((t - a) / (x.seconds ?? 3)), alpha } : null;
  },
  without_facts: "reckoned",
  line: true,
};
