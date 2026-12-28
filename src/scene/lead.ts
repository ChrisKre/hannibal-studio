/**
 * How a unit, or several side by side, go along a way (docs/features/encounters/formats.md): they follow one point that
 * always goes where it looks. So a line turns as one, its ranks tread where the first one trod, and nobody slides sideways
 * into place. All lengths are metres of the stage, all headings clockwise from east in radians.
 */
import type { Pair } from "./model.ts";

/** How several units take the bends of a way. */
export const BENDS = ["wheel", "file", "front", "each"] as const;
export type Bends = (typeof BENDS)[number];

export interface Lead {
  x: number;
  y: number;
  h: number;
  /** How sharply it turns just now (radians a metre) and how fast it goes (block lengths a second). */
  bow: number;
  v: number;
  /** Where it came, the newest place first; and where it still has to go. */
  trail: Pair[];
  way: Pair[];
  goal: Pair;
  /** The heading it ends with. */
  end: number | null;
  pace: number;
  /** Half the width of all who follow it, and the tightest bend they can take. */
  half: number;
  radius: number;
  /** The line it comes in on: where to, and which way it looks there. */
  onto?: { to: Pair; h: number } | undefined;
  /** It keeps its distance behind this one. */
  after?: Lead | undefined;
  /** It has turned to the heading it ends with. */
  square?: boolean;
  /** Several units that attack as one line. */
  joint?: boolean;
  stopped: number;
  samples?: { t: number; at: { at: Pair; h: number }[] };
}

export const dir = (h: number): Pair => [Math.cos(h), -Math.sin(h)];
export const right = (h: number): Pair => [-Math.sin(h), -Math.cos(h)];
export const headingTo = (dx: number, dy: number) => Math.atan2(-dy, dx);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const gentle = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};
const clamp = (v: number, most: number) => Math.max(-most, Math.min(most, v));

/** The place `s` metres back along a trail and the heading there; past its end it goes straight on. */
export function alongTrail(trail: Pair[], s: number, h: number): { at: Pair; h: number } {
  let from: [Pair, Pair] | null = null;
  for (let i = 0; i + 1 < trail.length; i++) {
    const a = trail[i]!;
    const b = trail[i + 1]!;
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d < 1e-6) continue;
    if (s <= d) return { at: [a[0] + ((b[0] - a[0]) * s) / d, a[1] + ((b[1] - a[1]) * s) / d], h: headingTo(a[0] - b[0], a[1] - b[1]) };
    s -= d;
    from = [a, b];
  }
  if (from) h = headingTo(from[0][0] - from[1][0], from[0][1] - from[1][1]);
  const [end, f] = [trail[trail.length - 1]!, dir(h)];
  return { at: [end[0] - f[0] * s, end[1] - f[1] * s], h };
}

/** `L` is a block's length: the tightest bend is half the line and two and a half lengths more, so its inner end never walks back. */
export function setOut(at: Pair, h: number, way: Pair[], end: number | null, pace: number, half: number, L: number): Lead {
  const f = dir(h);
  return { x: at[0], y: at[1], h, bow: 0, v: 0, trail: [at, [at[0] - f[0] * 60 * L, at[1] - f[1] * 60 * L]], way: [...way], goal: way[way.length - 1]!, end, pace, half, radius: half + 2.5 * L, stopped: Infinity };
}

/** The place `d` metres behind the lead, and the heading there, evened out over a block and more each way. */
export function behind(l: Lead, d: number, L: number): { at: Pair; h: number } {
  const [a, b] = [alongTrail(l.trail, Math.max(0, d - 1.2 * L), l.h), alongTrail(l.trail, Math.max(0.01, d) + 1.2 * L, l.h)];
  return { at: alongTrail(l.trail, d, l.h).at, h: headingTo(a.at[0] - b.at[0], a.at[1] - b.at[1]) };
}

/** The place `d` metres back on the way of a file `side` metres to the right: beside the middle's way, shorter on the inner side of a bend. */
export function beside(l: Lead, side: number, d: number, t: number, L: number): { at: Pair; h: number } {
  const n = 48;
  if (l.samples?.t !== t) l.samples = { t, at: Array.from({ length: n }, (_, i) => behind(l, i * 0.4 * L, L)) };
  const all = l.samples.at;
  const at = (i: number): Pair => {
    const [c, q] = [all[i]!, right(all[i]!.h)];
    return [c.at[0] + q[0] * side, c.at[1] + q[1] * side];
  };
  let [a, left] = [at(0), d];
  if (d <= 0) return { at: [a[0] - dir(l.h)[0] * d, a[1] - dir(l.h)[1] * d], h: l.h };
  for (let i = 1; i < n; i++) {
    const [b, g] = [at(i), dir(all[i]!.h)];
    // Only way made good counts: a file that stands on the inner end of a bend does not run back.
    const e = Math.max(0, (a[0] - b[0]) * g[0] + (a[1] - b[1]) * g[1]);
    if (e >= left) return { at: [a[0] + ((b[0] - a[0]) * left) / e, a[1] + ((b[1] - a[1]) * left) / e], h: all[i]!.h };
    left -= e;
    a = b;
  }
  return { at: a, h: l.h };
}

/** One step of the lead. `alone`: one unit follows it. `fighting`: it goes at a foe, so it does not slow down before its goal. */
export function advance(l: Lead, t: number, dt: number, L: number, alone: boolean, fighting: boolean): void {
  const goal = l.way[0];
  if (!goal) return;
  const d = Math.hypot(goal[0] - l.x, goal[1] - l.y);
  const last = l.way.length === 1;
  // It looks some way ahead, so that a corner becomes a bend.
  let aim = goal;
  const look = Math.min(l.radius, 6 * L);
  if (!last) {
    const n = l.way[1]!;
    const k = Math.min(1, Math.max(0, look - d) / (Math.hypot(n[0] - goal[0], n[1] - goal[1]) || 1));
    aim = [goal[0] + (n[0] - goal[0]) * k, goal[1] + (n[1] - goal[1]) * k];
    // A place it has almost passed is behind it: turning back for it would make it circle.
    const passed = alone && (goal[0] - l.x) * dir(l.h)[0] + (goal[1] - l.y) * dir(l.h)[1] < 0.35 * d;
    if (k > 0.75 || d < 1.2 * L || passed) l.way.shift();
  }
  let want = d < 0.6 * L && last ? 0 : wrap(headingTo(aim[0] - l.x, aim[1] - l.y) - l.h);
  if (last && l.end !== null && d < Math.max(4 * L, 1.1 * l.half)) want = wrap(l.end - l.h) * 0.8 + 0.2 * want;
  // A wide line that looks the right way goes straight on: aiming at its goal it would turn too far.
  if (last && l.end !== null && !alone && !fighting && (l.square ||= Math.abs(wrap(l.end - l.h)) < 0.1)) want = wrap(l.end - l.h);
  if (last && l.end !== null && alone && !fighting) l.onto = { to: goal, h: l.end };
  if (l.onto) {
    // Onto the line first, then along it: it stands square before it arrives.
    const [g, q] = [dir(l.onto.h), right(l.onto.h)];
    const [dx, dy] = [l.x - l.onto.to[0], l.y - l.onto.to[1]];
    const [far, off] = [-(dx * g[0] + dy * g[1]), dx * q[0] + dy * q[1]];
    want = wrap(l.onto.h - clamp(Math.atan(off / Math.max(7 * L, 0.6 * far)), 0.6) - l.h);
  }
  const bow = clamp((2 * Math.sin(clamp(want, 1.5))) / Math.max(look, 2 * L), 1 / l.radius);
  l.bow += (bow - l.bow) * (1 - Math.exp(-dt * 2.2));
  // The outer end may not run, so the middle goes slower the sharper it turns; and it comes to rest softly.
  const v = Math.min(l.pace / (1 + 0.55 * Math.abs(l.bow) * l.half), fighting ? Infinity : Math.max(0.12, (d / L) * 0.8 + 0.1));
  const free = l.after && !last ? Math.min(1, Math.max(0, (Math.hypot(l.after.x - l.x, l.after.y - l.y) / L - 6.1) / 1.2)) : 1;
  l.v += (v * free - l.v) * (1 - Math.exp(-dt * 1.6));
  l.h += l.bow * l.v * L * dt;
  const f = dir(l.h);
  [l.x, l.y] = [l.x + f[0] * l.v * L * dt, l.y + f[1] * l.v * L * dt];
  const [a, b] = [l.trail[0]!, l.trail[1]!];
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.15 * L) l.trail[0] = [l.x, l.y];
  else l.trail.unshift([l.x, l.y]);
  if (last && !fighting && (d < 0.15 * L || (d < (alone ? 1.5 * L : l.radius) && (goal[0] - l.x) * f[0] + (goal[1] - l.y) * f[1] < 0))) (l.way = []), (l.stopped = t);
}

/** A way whose corners are cut four times over, for who shifts without turning. Without its first place. */
export function softened(way: Pair[]): Pair[] {
  let w = way;
  for (let n = 0; n < 4; n++)
    w = [w[0]!, ...w.slice(1).flatMap((c, i): Pair[] => {
      const a = w[i]!;
      return [[a[0] * 0.75 + c[0] * 0.25, a[1] * 0.75 + c[1] * 0.25], [a[0] * 0.25 + c[0] * 0.75, a[1] * 0.25 + c[1] * 0.75]];
    }), way[way.length - 1]!];
  return w.slice(1);
}

/** One behind the other: the way of the unit whose place in the line, at the end, is `off` metres to the right of its middle. */
export function wayInFile(way: Pair[], end: number, off: number, L: number): Pair[] {
  const [q, run] = [right(end), dir(end)];
  const last = way[way.length - 1]!;
  const place: Pair = [last[0] + q[0] * off, last[1] + q[1] * off];
  // Before the last bends each one swings out towards its own place.
  const via = way.slice(0, -1).map(([x, y], i, all): Pair => {
    const k = i === all.length - 1 ? 1 : i === all.length - 2 ? 0.6 : 0;
    return [x + q[0] * off * k, y + q[1] * off * k];
  });
  return [...via, [place[0] - run[0] * 7 * L, place[1] - run[1] * 7 * L], place];
}
