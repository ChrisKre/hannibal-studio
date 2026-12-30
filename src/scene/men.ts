/**
 * How single men move within the block they belong to (#539). A fight is worked out by blocks; here each man of a block gets
 * a place, a heading and a gait of his own. Everything follows from the block's own way and the second, so the same second
 * always gives the same picture, and where a unit stands, who breaks and how many fall stay the fight's.
 */
import { type Block, H, MEN_TALL } from "./blocks.ts";

/** Where a block was some seconds ago. */
export type Then = (ago: number) => { x: number; y: number; h: number; /** Metres gone until then. */ walked?: number };
/** What the fight knows of a block of men. */
export interface Drill {
  /** Seconds since it fell and since it broke; below 0 while it stands. */
  dead: number;
  fled: number;
  /** How much it is in the fight (0 to 1), and how much it is its unit's front row. */
  war: number;
  front: number;
  /** One block's length in metres, and the room of one man. */
  L: number;
  step: number;
}
export interface Man {
  x: number;
  y: number;
  /** Where he looks. */
  h: number;
  /** How far he has fallen, 0 to 1. */
  low: number;
  /** 1 ahead, -1 a step back, still facing the foe. */
  gait: 1 | -1;
  /** How fast he goes, in block lengths a second, how much his legs go for it (0 to 1), and the metres he has gone. */
  pace: number;
  go: number;
  walked: number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
/** Smooth chance over time or place, -1 to 1. */
export const noise = (v: number, k: number) => {
  const i = Math.floor(v);
  const f = smooth(v - i);
  return 2 * (H(i, k) * (1 - f) + H(i + 1, k) * f) - 1;
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Over so many seconds a man's pace and his way are taken: a push from beside turns nobody. */
const PACE = 1;
/** So long the men of one block take to fall, one after the other. */
const FALL = 1.5;

/** Man `k`, who stands `u` ahead of and `v` beside the middle of his block. `first`: he stands in its first row. */
export function manAt(then: Then, d: Drill, k: number, u: number, v: number, first: boolean, t: number): Man {
  // Who flees sets off when he sees the others run: he follows the way of his block, some a little later than others.
  const late = H(k, 3) * 0.5 * (1 - 0.6 * d.war) + H(k, 16) * 2.2 * smooth(d.fled / 5);
  const [now, then0, was] = [then(0), then(late), then(late + PACE)];
  // In rank nobody falls so far behind that he stands in the next one.
  const [bx, by] = [then0.x - now.x, then0.y - now.y];
  const most = d.step * (0.3 + 3 * smooth((d.fled - 0.5) / 3));
  const held = most * Math.tanh(Math.hypot(bx, by) / most) / (Math.hypot(bx, by) || 1);
  const q = { ...then0, x: now.x + bx * held, y: now.y + by * held };
  const [gx, gy] = [(then0.x - was.x) / PACE, (then0.y - was.y) / PACE];
  const pace = Math.hypot(gx, gy) / d.L;
  // Where he goes, seen from where his block looks.
  const turn = pace > 0.12 ? wrap(Math.atan2(-gy, gx) - q.h) : 0;
  const back = Math.abs(turn) > 1.9;
  const calm = 1 - d.war;
  // To the side he turns towards his way; backwards he keeps his eyes on the foe.
  // While his block turns on its place he only follows it.
  const still = 1 - smooth(Math.abs(wrap(q.h - was.h)) / 0.7);
  const look = (1 - smooth(d.fled / 0.8)) * still * turn * 0.8 * smooth((pace - 0.12) * 3) * smooth((1.9 - Math.abs(turn)) / 0.6) * (0.1 + 0.9 * calm);
  const low = d.dead > 0 ? smooth((d.dead - FALL * H(k, 4)) / 0.7) : 0;
  // In front one man is ahead now, then the next; whoever is behind him closes up.
  const reach = d.war * (1 - low) * (1 - smooth(pace * 2)) * d.front * (first ? 0.5 + 0.6 * noise(t * 0.45 + 7 * H(k, 15), k) : 0.25);
  // Who runs no longer keeps to his square.
  const wide = d.fled > 0 ? 1.5 * smooth(d.fled / 6) * (H(k, 17) - 0.5) * 2 : 0;
  const [a, b] = [u + reach * d.step, v + wide * d.step];
  const [c, s] = [Math.cos(q.h), Math.sin(q.h)];
  return { x: q.x + a * c - b * s, y: q.y - a * s - b * c, h: q.h + look, low, gait: back && d.fled <= 0 ? -1 : 1, pace, go: low < 1 ? smooth((pace - 0.05) / 0.2) : 0, walked: q.walked ?? 0 };
}

/** One man of a block: which one he is, how tall, where he stands and looks, and how far he has fallen. */
export interface OfBlock {
  k: number;
  /** He stands in his block's first row. */
  first: boolean;
  /** Where he stands and looks when he moves for himself; null when he only goes with his block. */
  own: Man | null;
  x: number;
  y: number;
  h: number;
  low: number;
}
/** How tall the men of a block stand and how much room each has, in metres of the ground; a block of foot has two by two. */
export function sizeOfMen(q: Block): { n: number; step: number; tall: number } {
  const act = q.act!;
  const [boat, rides] = [act.kind === "crew", act.kind === "rider" || act.kind === "horse"];
  const n = rides || boat || act.tall ? 1 : 2;
  const step = (rides ? q.L * 1.05 : q.L * 1.17) / n;
  return { n, step, tall: act.tall ?? (boat ? q.L * 1.35 : rides ? q.L * 0.72 : step * MEN_TALL) };
}
/** The men of a block that says what they do: what the look `men` draws, and whom a volley leaves and meets. */
export function menOf(q: Block, t: number): OfBlock[] {
  const act = q.act!;
  const { n, step } = sizeOfMen(q);
  const out: OfBlock[] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const k = act.id * 4 + a * 2 + b;
    const u = (a - (n - 1) / 2 + (H(k, 5) - 0.5) * (n > 1 ? 0.36 : 0)) * step, v = (b - (n - 1) / 2 + (H(k, 6) - 0.5) * (n > 1 ? 0.36 : 0)) * step;
    const first = a === n - 1;
    // In a battle each man goes, falls and flees for himself; a man on a map stands where his block does.
    const own = n > 1 && act.then ? manAt(act.then, { dead: act.dead ?? -1, fled: act.fled ?? -1, war: act.war, front: q.front ?? 1, L: q.L, step }, k, u, v, first, t) : null;
    const [ch, sh] = [Math.cos(q.h), Math.sin(q.h)];
    const [x, y] = own ? [own.x, own.y] : [q.x + u * ch - v * sh, q.y - u * sh - v * ch];
    out.push({ k, first, own, x, y, h: own?.h ?? q.h, low: own?.low ?? smooth((q.fallen ?? 0) * 1.8 - H(k, 4) * 0.8) });
  }
  return out;
}
