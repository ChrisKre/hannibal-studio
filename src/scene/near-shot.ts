/**
 * Shots of a fight nearer than allowed (`nearest_km` in data/battle-tempo.json). Only a shot in real men may be nearer,
 * and only if its camera key says who allowed it (`nearer`); that holds until the next key.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type CameraKey, momentOf, type Scene, timeOf, type Troops } from "./model.ts";
import { shownSpans } from "./shown.ts";

export interface NearSpot {
  battle: string;
  t: number;
  /** How wide the picture is, in kilometres. */
  km: number;
  troops: Troops;
}
const tooNear = (km: number) => km < tempo.nearest_km - 0.01;

/** Every shown second between two at which a battle is seen from too near and nobody allowed it. */
export function nearSpots(s: Scene, step = 0.5, first = 0, last = s.seconds): NearSpot[] {
  const keys = s.file.camera.map((k) => ({ from: timeOf(k.at, s.beats), allowed: Boolean(k.nearer) }));
  return s.file.battles.flatMap((b) => {
    const [from, until] = [timeOf(b.from, s.beats), b.until === undefined ? s.seconds : timeOf(b.until, s.beats)];
    const out: NearSpot[] = [];
    for (const [a, e] of shownSpans(s))
      for (let t = Math.max(a, from, first); t < Math.min(e, until, last); t += step) {
        const m = momentOf(s, t);
        const km = (m.view.mpu * 1280) / 1000;
        if (tooNear(km) && !(m.troops === "men" && keys.filter((k) => k.from <= t + 1e-9).at(-1)?.allowed)) out.push({ battle: b.id, t, km, troops: m.troops });
      }
    return out;
  });
}

/**
 * What the owner has to be asked before camera key `i` is written: `ask` is the first second the shot is too near,
 * `other` the first one at which it is so while the troops are no men (then no yes helps). `cut`: the key after it leads
 * out slowly and would still be too near, so it has to become a cut.
 */
export function nearShot(s: Scene, i: number): { ask: NearSpot | null; other: NearSpot | null; cut: boolean } {
  const key = s.file.camera[i]!;
  const next = s.file.camera[i + 1];
  const end = next ? timeOf(next.at, s.beats) : s.seconds;
  const mine = nearSpots(s, 0.1, timeOf(key.at, s.beats), end);
  const swap = (k: CameraKey, j: number): Scene => ({ ...s, file: { ...s.file, camera: s.file.camera.map((x, n) => (n === j ? k : x)) } });
  const change = next && (next.until ? timeOf(next.until, s.beats) - end : (next.seconds ?? 0));
  const cut = Boolean(mine.length && next && change && !tooNear(next.width_km) && nearSpots(swap({ ...key, nearer: "asked" }, i), 0.1, end, end + change).length);
  return { ask: mine[0] ?? null, other: mine.find((x) => x.troops !== "men") ?? null, cut };
}
