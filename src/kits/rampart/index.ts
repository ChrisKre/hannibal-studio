/**
 * A rampart (#526; scene list `ramparts`): a bank of earth with a ditch before it and stakes on it, along a line of places. It
 * is raised ground: troops walk up, spread along it, stand and fight there with the movements that exist (`ground.ts` raises
 * the ground, src/scene/blocks.ts asks it). It can grow from its first place to its last, stretches of it can be open from the
 * start (a gate) or fade to a thin line, and small forts stand on it.
 *
 * Nothing of it is true to scale. Its section, its stakes and the look of its forts are invented (docs/features/encounters/formats.md).
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { mayOwn, SIDES } from "../../scene/settings.ts";
import { ease, type Kit } from "../kit.ts";

/** A stretch without a bank, as shares of the line's length. */
export interface Gap {
  from: number;
  to: number;
  /** When the bank there sinks away, over `seconds` (2 unless said); without it the stretch is open from the start. */
  at?: string;
  seconds?: number;
  /** A thin dashed line stays where the bank was: the source has it there, the picture doubts it. */
  trace?: boolean;
}
export interface Rampart extends Lockable {
  /** Whose it is: the roofs of its forts have the side's colour. */
  side: string;
  /** The line of its crest. The ditch lies to the right of whoever goes along it. */
  points: Pos[];
  from: string;
  to: string;
  /** Seconds it takes to grow from the first place to the last; without it, it stands there at once. */
  grow?: number;
  gaps?: Gap[];
  /** Where small forts stand on it, as shares of its length. */
  forts?: number[];
  /** How large its section is drawn, 1 unless said. */
  size?: number;
  facts?: string[];
  assume?: string;
}
/** Its line, one point every `step` metres. The same object for the same entry: what is worked out from it is kept. */
export interface Course {
  at: Pair[];
  step: number;
  length: number;
}
export interface RampartNow {
  course: Course;
  side: string;
  size: number;
  /** How much of it stands, 0 to 1. */
  built: number;
  /** Its gaps in metres along the line, and how far each is open, 0 to 1. */
  gaps: { from: number; to: number; open: number; trace: boolean }[];
  /** Metres along the line. */
  forts: number[];
}

/** Metres from slice to slice, and the most slices a line is cut into. */
const [STEP, MOST] = [40, 600];
const courses = new Map<string, Course>();
/** The line through the places with its corners rounded, in even steps. */
export function courseOf(points: readonly Pair[]): Course {
  const key = points.join(" ");
  const known = courses.get(key);
  if (known) return known;
  let p = [...points];
  for (let k = 0; k < 3 && p.length > 2; k++)
    p = [p[0]!, ...p.slice(1).flatMap((b, i): Pair[] => {
      const a = p[i]!;
      const on = (u: number): Pair => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      return [...(i ? [on(0.25)] : []), ...(i < p.length - 2 ? [on(0.75)] : [])];
    }), p.at(-1)!];
  const far = [0];
  for (let i = 1; i < p.length; i++) far.push(far[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  const length = far.at(-1)!;
  const n = Math.max(2, Math.min(MOST, Math.ceil(length / STEP)));
  const at: Pair[] = [];
  for (let i = 0, j = 1; i <= n; i++) {
    const s = (length * i) / n;
    while (j < p.length - 1 && far[j]! < s) j++;
    const u = (s - far[j - 1]!) / (far[j]! - far[j - 1]! || 1);
    at.push([p[j - 1]![0] + (p[j]![0] - p[j - 1]![0]) * u, p[j - 1]![1] + (p[j]![1] - p[j - 1]![1]) * u]);
  }
  const c = { at, step: length / n, length };
  courses.set(key, c);
  return c;
}

const share = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;

export const rampart: Kit<Rampart, RampartNow> = {
  list: "ramparts",
  name: "Wall",
  names: "Wälle",
  element: { id: "rampart", family: "sign", what: "A bank of earth with a ditch before it and stakes on it, along a line of places; it can grow along its line, have gates and gaps, and carry small forts. A unit that comes up to it spreads along it in two ranks", stands_for: "A rampart, a siege line or a fortified bank the sources name. Its section, its stakes and the look of its forts are invented", count_means: "none", sides: mayOwn("rampart"), params: [{ name: "grow", range: [1, 40], what: "Seconds it takes to grow along its line" }, { name: "size", range: [0.5, 1.5], what: "How large its section is, 1 as usual" }], verbs: ["grow", "hold", "open", "fade"], layer: "troops", scale: "follows its line on the ground; its section keeps its size on the picture, as troops do; never true to scale", status: "draft", version: 1, look: "docs/style.md, the block style" },
  times: ["from", "to"],
  places: (x) => x.points,
  held: false,
  check(x, told) {
    const say = (what: string) => new Error(`rampart "${x.from}": ${what}`);
    if (!x.points || x.points.length < 2) throw say("a line of at least two places");
    if (!x.side?.trim()) throw say('say in "side" whose it is');
    if (!x.facts?.length && !x.assume?.trim()) throw say('name the facts that have a rampart there, or say in "assume" why it is shown');
    if (!(courseOf(x.points.map(told.place)).length > 0)) throw say("its places are all the same");
    for (const g of x.gaps ?? []) if (!share(g.from) || !share(g.to) || g.from >= g.to) throw say("a gap goes from one share of the length to a larger one, 0 to 1");
    for (const g of x.gaps ?? []) if (g.at !== undefined) told.at(g.at);
    if (x.forts?.some((f) => !share(f))) throw say("forts stand at shares of its length, 0 to 1");
    if ((x.grow ?? 0) > told.at(x.to) - told.at(x.from)) throw say("it needs longer to grow than it stands");
  },
  now(x, t, told) {
    const [a, b] = [told.at(x.from), told.at(x.to)];
    if (t < a || t >= b) return null;
    const course = courseOf(x.points.map(told.place));
    return {
      course,
      side: x.side,
      size: x.size ?? 1,
      built: x.grow ? Math.min(1, (t - a) / x.grow) : 1,
      gaps: (x.gaps ?? []).map((g) => ({ from: g.from * course.length, to: g.to * course.length, open: g.at === undefined ? 1 : ease((t - told.at(g.at)) / (g.seconds ?? 2)), trace: !!g.trace })),
      forts: (x.forts ?? []).map((f) => f * course.length),
    };
  },
  without_facts: "assumed",
  line: true,
  canvas: (cuts, on) => cuts.map((z) => ({ side: SIDES[0]!, points: [on(0.36, 0.04, z.km), on(0.1, 0.1, z.km), on(-0.12, 0.02, z.km), on(-0.36, 0.06, z.km)], from: z.id, to: `${z.id}.end`, gaps: [{ from: 0.46, to: 0.54 }], forts: [0.25, 0.75], assume: "canvas" })),
};
