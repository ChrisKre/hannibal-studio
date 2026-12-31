/**
 * Which armies of a scene could make a camp where they halt (`npm run scene -- camps SCENE`), read from the script's list of
 * stops (stops.ts: `doing: "camp"`). It proposes entries for the scene list `halts` as a batch for `npm run studio -- op`;
 * whether a camp is shown, and for how long, stays the choice of whoever builds the scene.
 */
import type { Halt } from "../kits/halt/index.ts";
import { haltsOf, waysOf } from "./army-hand.ts";
import { type BeatTime, type Scene, timeOf } from "./model.ts";
import type { Stop, Stops } from "./stops.ts";

/** Seconds a camp needs on the wide map: to come in and build it, and to make ready; one that stands already only the second. */
const [BUILD, READY] = [13, 9];
export interface Proposed {
  group: string;
  from: number;
  to: number;
  stop: Stop | null;
  entry: Halt | null;
  /** Why there is none, in words. */
  why?: string;
}
const stamp = (t: number, beats: BeatTime[]): string => {
  const b = beats.findLast((q) => q.start <= t + 0.01) ?? beats[0]!;
  // An offset stretches with its beat when a real voice is longer than planned.
  const d = Math.round(((t - b.start) / (b.end - b.start || 1)) * b.planned * 100) / 100;
  return Math.abs(d) < 0.02 ? b.id : `${b.id} ${d < 0 ? "-" : "+"}${Math.abs(d)}`;
};

/** `fenced`: whether a fact speaks of a ditch, a bank or a palisade. */
export function campsOf(id: string, s: Scene, f: Stops | null, fenced: (fact: string) => boolean): Proposed[] {
  return s.file.groups.filter((g) => g.men).flatMap((g): Proposed[] =>
    haltsOf(s, g.id).flatMap((h): Proposed[] => {
      const leaves = waysOf(s, g.id).some((w) => Math.abs(w.from - h.to) < 0.05);
      const [from, to] = [h.from, Math.min(h.to, s.seconds)];
      if (to - from < 1) return [];
      const stop = f?.stops.find((q) => {
        if (q.army !== g.for) return false;
        if ("scene" in q.on) return q.on.scene === id && q.on.group === g.id && ((t) => t >= from - 0.1 && t <= to + 0.1)(timeOf(q.on.at, s.beats));
        const { card } = q.on;
        const b = s.beats.find((b) => b.id === card);
        return !!b && Math.min(b.end, to) - Math.max(b.start, from) > 0.5;
      }) ?? null;
      const base = { group: g.id, from, to, stop };
      if (!stop) return [{ ...base, entry: null, why: "no stop in the list says what it does here" }];
      if (stop.doing !== "camp") return [{ ...base, entry: null, why: `the list says "${stop.doing}", no camp` }];
      if ((s.file.halts ?? []).some((q) => q.groups.includes(g.id) && timeOf(q.from, s.beats) < to && timeOf(q.to, s.beats) > from)) return [{ ...base, entry: null, why: "it has a camp already" }];
      const came = waysOf(s, g.id).some((w) => Math.abs(w.to - h.from) < 0.05);
      // Who marches off stands ready before his unit forms its column; who stays is still at home when the scene ends.
      const end = leaves ? to - 2.5 : to + READY + 1;
      if (end - from < (came ? BUILD : 0) + READY) return [{ ...base, entry: null, why: `${(to - from).toFixed(0)} s are too short for a camp` }];
      const entry: Halt = { groups: [g.id], from: stamp(came ? from - 1 : from - 30, s.beats), to: stamp(end, s.beats), ...(came ? {} : { built: true }), palisade: (stop.facts ?? []).some(fenced), facts: stop.facts ?? [], assume: `${stop.assume ? `${stop.assume} ` : ""}The camp's shape, its tents and who does which work are guesses.` };
      return [{ ...base, entry }];
    }));
}
