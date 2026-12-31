/**
 * White water round a boat under way on close ground (#976, a trial: only scenes with `views: "trial"`): a trail at its stern that
 * widens and fades, and a little at its bow. Like the wake of a ship it comes by itself, and it is no `Kit`.
 *
 * The foam lies on the water, and the water flows: a boat held across the current goes down the river sideways, but its trail still
 * leaves it straight from the stern. So the way it came is turned until it begins behind the boat. All of it follows from the boat's way and the second alone.
 */
import style from "../../../data/block-style.json" with { type: "json" };
import type { Puff } from "../kit.ts";

type Pair = [number, number];
const F = style.close.foam;
const clamp = (u: number) => Math.max(0, Math.min(1, u));
/** Seconds from one point of the way to the next, and how far back it is looked for: a boat slower than that has no foam left there. */
const [STEP, BACK] = [0.25, 40];

export interface Boat {
  x: number;
  y: number;
  /** Where its bow points, clockwise from east in radians, and how long it is, in metres. */
  h: number;
  s: number;
  id: number;
  alpha: number;
}
/**
 * `was` gives the boat's place at a second, `gone` how far it had come by then, both in metres; `z` is the height of the water,
 * `wet` how far a place lies on it, 0 to 1. `H` gives the same number for the same puff.
 */
export function foamOf(b: Boat, t: number, was: (t: number) => Pair, gone: (t: number) => number, wet: (x: number, y: number) => number, z: number, H: (i: number, j?: number) => number): Puff[] {
  const { s } = b;
  const all = gone(t);
  // Its pace over the last second and a half: foam comes and goes gently, and there is none round a boat that stands.
  const go = clamp((all - gone(Math.max(0, t - 1.5))) / 1.5 / (F.pace * s));
  const out: Puff[] = [];
  if (go < 0.02) return out;
  const put = (x: number, y: number, r: number, id: number, alpha: number) => {
    const a = alpha * go * b.alpha * wet(x, y);
    if (a > 0.02) out.push({ x, y, z, s: r * s, id, alpha: a });
  };
  const [ox, oy] = was(Math.max(0, t - 1.5));
  const turn = Math.atan2(-Math.sin(b.h), Math.cos(b.h)) - Math.atan2(b.y - oy, b.x - ox);
  const [c, q] = [Math.cos(turn), Math.sin(turn)];
  const past = (T: number): Pair => {
    const [x, y] = was(T);
    return [b.x + (x - b.x) * c - (y - b.y) * q, b.y + (x - b.x) * q + (y - b.y) * c];
  };
  // The trail: places along the way, counted from where the boat set off, so that none slides with it.
  const [each, long, stern] = [F.each * s, F.long * s, 0.44 * s];
  let [t1, d1, p1] = [t, all, [b.x, b.y] as Pair];
  let k = Math.floor((all - stern) / each);
  for (let i = 1; i * STEP <= Math.min(t, BACK) && k >= 0; i++) {
    const t0 = t - i * STEP;
    const [d0, p0] = [gone(t0), past(t0)];
    for (; k >= 0 && k * each >= d0; k--) {
      const behind = (all - stern - k * each) / long;
      if (behind >= 1) return bow();
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (len < 1e-6 || d1 <= d0) continue;
      const u = (k * each - d0) / (d1 - d0);
      const [x, y] = [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u];
      const [ex, ey] = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len];
      // It starts at the stern and is strongest there.
      const fades = (1 - behind) ** 1.7 * clamp(behind * 14);
      const id = 700 * b.id + 3 * k;
      for (const side of [-1, 1]) {
        const off = side * s * (F.wide[0]! + (F.wide[1]! - F.wide[0]!) * behind + 0.03 * (H(id + side, 21) - 0.5));
        put(x - ey * off, y + ex * off, F.puff[0]! + (F.puff[1]! - F.puff[0]!) * behind, id + side, F.strength * fades);
      }
      // Between the two arms the water the oars and the stern have stirred, soon gone.
      put(x, y, F.puff[0]! * 1.4, id, 0.7 * F.strength * fades * (1 - behind) ** 2);
    }
    [t1, d1, p1] = [t0, d0, p0];
    if (t1 <= 0) break;
  }
  return bow();

  /** A small curl on each side of the bow, which goes with the boat. */
  function bow(): Puff[] {
    const [cx, cy] = [Math.cos(b.h), -Math.sin(b.h)];
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const ahead = s * (0.47 - 0.055 * i);
      const off = side * s * (0.05 + 0.04 * i);
      const beat = 0.85 + 0.15 * Math.sin(5 * t + b.id + 2 * i);
      put(b.x + ahead * cx - off * cy, b.y + ahead * cy + off * cx, F.puff[0]! * (0.6 + 0.08 * i), 700 * b.id + 650 + 5 * side + i, F.strength * F.bow * beat * (1 - i / 6));
    }
    return out;
  }
}
