/**
 * Keys the owner sets in the editor (#256, #257, #258): pure functions over the scene file, so the editor page, the
 * operations layer and the tests all use the same ones. A key's time is written as its beat and an offset ("rauch
 * +2.4"), so it stretches with the beat when a real voice makes the beat longer.
 */
import { drivenBy } from "./intents.ts";
import { type BeatTime, type CameraKey, type Ease, EASES, type Scene, timeOf } from "./model.ts";

const round = (v: number, n = 100) => Math.round(v * n) / n;

/** A second of the film as its beat and an offset at the scene's pace: "beat +s", or just "beat" at its start. */
export function beatTimeOf(t: number, beats: BeatTime[]): string {
  if (!beats.length) throw new Error("a scene without beats has no times");
  const b = beats.find((x) => t < x.end) ?? beats[beats.length - 1]!;
  const stretch = b.planned > 0 ? (b.end - b.start) / b.planned : 1;
  const s = round(Math.max(0, t - b.start) / stretch);
  return s > 0 ? `${b.id} +${s}` : b.id;
}

/**
 * The camera key the editor writes when the owner presses "key here" (#256): the picture as it stands now (its centre
 * in stage metres and its width in kilometres), reached over `seconds` (a cut with 0) with an ease (#258).
 */
export function keyHere(t: number, beats: BeatTime[], view: { x: number; y: number; width_km: number }, ease?: Ease, seconds = 0): CameraKey {
  if (ease !== undefined && !EASES.includes(ease)) throw new Error(`no ease "${ease}" (${EASES.join(", ")})`);
  if (!(view.width_km > 0)) throw new Error("a picture is wider than nothing");
  return { at: beatTimeOf(t, beats), ...(seconds > 0 ? { seconds: round(seconds) } : {}), look: [Math.round(view.x), Math.round(view.y)], width_km: round(view.width_km), ...(ease ? { ease } : {}) };
}

/**
 * When the camera sets off so that a picture is reached at second `t` (what the owner sees when he sets it is what the
 * film shows there): `seconds` earlier, but not before the move before it has arrived. At a key's own second, or where its
 * move arrives, that key is meant, with its own time.
 */
export function arriving(camera: readonly CameraKey[], beats: BeatTime[], t: number, seconds: number): { at: number; seconds: number } {
  const end = (k: CameraKey) => (k.until !== undefined ? timeOf(k.until, beats) : timeOf(k.at, beats) + (k.seconds ?? 0));
  const same = camera.find((k) => Math.abs(timeOf(k.at, beats) - t) < 0.02) ?? camera.find((k) => Math.abs(end(k) - t) < 0.06);
  if (same) return { at: timeOf(same.at, beats), seconds: end(same) - timeOf(same.at, beats) };
  const before = camera.findLast((k) => timeOf(k.at, beats) < t);
  const free = before ? Math.max(end(before), timeOf(before.at, beats) + 0.1) : t;
  const at = Math.min(t, Math.max(free, t - seconds));
  return t - at < 0.1 ? { at: t, seconds: 0 } : { at, seconds: t - at };
}

/**
 * A list of keys with one more, in time order; a key at the same time as one already there replaces it. The lists
 * of a scene must come in order (the model refuses them otherwise), so the editor never appends at the end.
 */
export function withKey<K extends { at: string }>(keys: K[], key: K, beats: BeatTime[]): K[] {
  const t = timeOf(key.at, beats);
  const rest = keys.filter((k) => Math.abs(timeOf(k.at, beats) - t) > 1e-6);
  const i = rest.findIndex((k) => timeOf(k.at, beats) > t);
  return i < 0 ? [...rest, key] : [...rest.slice(0, i), key, ...rest.slice(i)];
}

/**
 * What the inspector says about a group at a second (#257): "intent X" while compiled motion moves it, "key at Y"
 * where a hand key overrides it ("locked" when it is the owner's), nothing before it stands anywhere.
 */
export function whatMoves(scene: Scene, group: string, t: number): string | null {
  const g = scene.file.groups.find((x) => x.id === group);
  if (!g) throw new Error(`no group "${group}"`);
  const d = drivenBy(g.keys, t, (w) => timeOf(w, scene.beats));
  if (!d) return null;
  return d.by === "intent" ? `intent ${d.intent} (from ${d.at})` : `key at ${d.at}${d.locked ? ", locked" : ""}`;
}
