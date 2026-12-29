/** An arrow that grows from one place to another: where a body goes (scene list `arrows`). */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { ease, type Kit } from "../kit.ts";

export interface Arrow extends Lockable {
  from: Pos;
  to: Pos;
  at: string;
  /** Seconds to grow. */
  grow: number;
  facts?: string[];
}
export interface ArrowNow {
  from: Pair;
  to: Pair;
  grow: number;
}

export const arrow: Kit<Arrow, ArrowNow> = {
  list: "arrows",
  name: "Pfeil",
  names: "Pfeile",
  element: { id: "arrow.move", family: "line", what: "An arched arrow that grows from a start to an end: where a body goes", stands_for: "A movement the sources give; the path drawn is a gesture, not a road", count_means: "none", sides: "any", params: [{ name: "grow", range: [0.5, 5], what: "Seconds to grow" }], verbs: ["grow"], layer: "effects", scale: "fixed width in units", status: "draft", version: 1, look: "docs/style.md" },
  times: ["at"],
  places: (x) => [x.from, x.to],
  held: true,
  now(x, t, told) {
    const grow = ease((t - told.at(x.at)) / x.grow);
    return grow > 0 ? { from: told.place(x.from), to: told.place(x.to), grow } : null;
  },
  without_facts: "assumed",
  line: true,
  // It stays once grown, so there is one, sized for the middle cut: small far off, cut by the edges close up.
  canvas: (cuts, on) => [{ at: `${cuts[0]!.id} +0.2`, from: on(-0.25, 0, cuts[1]!.km), to: on(0.25, 0.08, cuts[1]!.km), grow: 2 }],
};
