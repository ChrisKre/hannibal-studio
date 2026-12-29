/**
 * The fixed views of a campaign map (docs/features/campaign-map/README.md, "The camera stands still"): the same picture
 * comes back whenever the story does, and the camera cuts between them at the start of a part. The scene file holds only
 * camera keys; which of them are one view is read here. No DOM.
 */
import { type BeatTime, type CameraKey, type Pair, place, type Scene, timeOf } from "./model.ts";

export interface StillView {
  look: Pair;
  width_km: number;
  /** The camera keys that show it, by their place in the list. */
  keys: number[];
  /** When the camera changes to it from something else, in seconds. */
  from: number[];
}
/** How many an episode has at most (the owner, 29 Dec 2026). */
export const VIEWS = 3;

const lookOf = (s: Scene, k: CameraKey): Pair => place(s.route, k.look, s.named);
/** Two pictures nobody can tell apart: a hundredth of their width. */
export const sameView = (a: Pick<StillView, "look" | "width_km">, b: Pick<StillView, "look" | "width_km">): boolean =>
  Math.abs(a.width_km - b.width_km) < 0.01 * a.width_km && Math.hypot(a.look[0] - b.look[0], a.look[1] - b.look[1]) < 10 * a.width_km;
const moves = (k: CameraKey) => k.until !== undefined || (k.seconds ?? 0) > 0;

/** The views a scene cuts to, in the order they first come; `dives`: the keys the camera travels to instead. */
export function viewsOf(s: Scene): { views: StillView[]; dives: number[] } {
  const all = s.file.camera.map((k, i) => ({ i, look: lookOf(s, k), width_km: k.width_km, moves: i > 0 && moves(k) }));
  const views: StillView[] = [];
  const find = (k: (typeof all)[number]) => views.find((v) => sameView(v, k));
  for (const k of all) if (!k.moves && !find(k)) views.push({ look: k.look, width_km: k.width_km, keys: [], from: [] });
  const dives: number[] = [];
  for (const k of all) {
    const v = find(k);
    if (!v) dives.push(k.i);
    else {
      v.keys.push(k.i);
      if (!k.i || !sameView(all[k.i - 1]!, k)) v.from.push(k.i ? timeOf(s.file.camera[k.i]!.at, s.beats) : 0);
    }
  }
  return { views, dives };
}
/** The part of the script a second lies in: a view begins with it. */
export const partAt = (beats: readonly BeatTime[], t: number): BeatTime => beats.findLast((b) => b.start <= t + 0.001) ?? beats[0]!;
/** Until when a view that begins at `from` stands: the next camera key. */
export const standsUntil = (s: Scene, from: number): number => Math.min(s.seconds, ...s.file.camera.map((k) => timeOf(k.at, s.beats)).filter((x) => x > from + 0.02));
