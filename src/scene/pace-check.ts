/**
 * Troops move at a pace the eye can follow (the owner's feedback on film cut 1, 9 Dec 2026, #271: "the troops move way
 * too fast"). Every mark of a scene is followed ten times a second, and its move over the ground is measured in layout
 * units on screen (720 on the short side): how fast it crosses the picture, whatever the camera does. A mark that can
 * be seen (inside the picture, while the scene is on screen, not faded out, not falling) may move at most `PACE.max`
 * units a second. A march too long for its sentence is not raced: the mark fades out, the camera or a cut carries the
 * time, and it fades in where it arrives (docs/style.md "Pace").
 */
import { battleProblems } from "./battle.ts";
import { crowded } from "./unit-hand.ts";
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type Moment, momentOf, type Scene, timeOf } from "./model.ts";
import { STEP } from "./ground-check.ts";
import { shownSpans } from "./shown.ts";

/** Layout units a second: about one and a half counters (19 to 26 units wide), or a fortieth of the picture's width. */
export const PACE = { max: 32 };
const [UW, UH] = [1280, 720];
const inPicture = (m: Moment, x: number, y: number) =>
  Math.abs((x - m.view.x) / m.view.mpu) <= UW / 2 && Math.abs((m.view.y - y) / m.view.mpu) <= UH / 2;

export interface PaceSpan {
  group: string;
  from: number;
  to: number;
  /** The fastest it went in the span, layout units a second. */
  top: number;
}

/** Every span in which a visible mark of a group moves faster than `PACE.max`, one per group and span. */
export function paceSpans(s: Scene, step = STEP, max = PACE.max): PaceSpan[] {
  const out: PaceSpan[] = [];
  const open = new Map<string, PaceSpan>();
  for (const [a, b] of shownSpans(s)) {
    let prev = momentOf(s, a);
    for (let i = 1; a + i * step <= b + 1e-9; i++) {
      const t = Math.round((a + i * step) * 1000) / 1000;
      const m = momentOf(s, t);
      const fast = new Map<string, number>();
      const was = new Map(prev.marks.map((k) => [`${k.group}#${k.index}`, k]));
      for (const k of m.marks) {
        const p = was.get(`${k.group}#${k.index}`);
        if (!p || Math.min(p.alpha, k.alpha) < 0.05 || k.falling > 0 || p.falling > 0) continue;
        if (!inPicture(m, k.x, k.y) && !inPicture(prev, p.x, p.y)) continue;
        // The mark's own move over the ground, at the camera of the moment: what the eye sees go across the land.
        const v = Math.hypot(k.x - p.x, k.y - p.y) / m.view.mpu / step;
        if (v > max) fast.set(k.group, Math.max(fast.get(k.group) ?? 0, v));
      }
      for (const [g, v] of fast) {
        const sp = open.get(g);
        if (sp) {
          sp.to = t;
          sp.top = Math.max(sp.top, v);
        } else open.set(g, { group: g, from: t - step, to: t, top: v });
      }
      for (const g of [...open.keys()]) if (!fast.has(g)) {
        out.push(open.get(g)!);
        open.delete(g);
      }
      prev = m;
    }
    for (const sp of open.values()) out.push(sp);
    open.clear();
  }
  return out.sort((p, q) => p.from - q.from || p.group.localeCompare(q.group));
}

/**
 * Battles seen from nearer than allowed (`nearest_km` in data/battle-tempo.json), as sentences: from how near, and when.
 * A shot in real men may be nearer if its camera key says who allowed it (`nearer`).
 */
export function nearFights(s: Scene, step = 0.5): string[] {
  const keys = s.file.camera.map((k) => ({ from: timeOf(k.at, s.beats), allowed: Boolean(k.nearer) }));
  return s.file.battles.flatMap((b) => {
    const [from, until] = [timeOf(b.from, s.beats), b.until === undefined ? s.seconds : timeOf(b.until, s.beats)];
    let near = { km: Infinity, t: from };
    for (const [a, e] of shownSpans(s))
      for (let t = Math.max(a, from); t < Math.min(e, until); t += step) {
        const m = momentOf(s, t);
        if (m.troops === "men" && keys.filter((k) => k.from <= t).at(-1)?.allowed) continue;
        const km = (m.view.mpu * UW) / 1000;
        if (km < near.km - 1e-6) near = { km, t };
      }
    return near.km < tempo.nearest_km - 0.01 ? [`battle ${b.id} is seen from too near: the picture is ${near.km.toFixed(1)} km wide at ${near.t.toFixed(1)} s, at least ${tempo.nearest_km} km (docs/style.md)`] : [];
  });
}

/** The spans as sentences: which group, when, how fast, and in which beat; and what a battle promises but does not do in its time. */
export function paceProblems(s: Scene, spans: PaceSpan[], max = PACE.max): string[] {
  const beatAt = (t: number) => s.beats.find((b) => t >= b.start && t < b.end)?.id ?? s.beats.at(-1)?.id;
  return [...battleProblems(s), ...crowded(s), ...spans.map((sp) =>
    `group ${sp.group} moves too fast to follow, ${sp.from.toFixed(1)}–${sp.to.toFixed(1)} s (${beatAt(sp.from)}): up to ${Math.round(sp.top)} units a second on screen, at most ${max}. Give the move more seconds, or fade the group out and in where it arrives`)];
}
