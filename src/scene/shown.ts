/** When the film shows a scene (`on_screen`). */
import { type Scene, timeOf } from "./model.ts";

/** The spans of seconds in which the scene is shown, in order, or all of it. */
export function shownSpans(s: Scene): [number, number][] {
  const list = s.file.on_screen ?? [];
  return list.length ? list.map((x): [number, number] => [timeOf(x.from, s.beats), timeOf(x.to, s.beats)]).sort((a, b) => a[0] - b[0]) : [[0, s.seconds]];
}
/** The second itself while the scene is shown, else the next one at which it is; null after the last. */
export function shownFrom(spans: readonly (readonly [number, number])[], t: number): number | null {
  for (const [a, b] of spans) if (t < b) return Math.max(a, t);
  return null;
}
