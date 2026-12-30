/**
 * Where an army can stand on the campaign map (#631, decided 29 Dec 2026), one rule for scenes, trials and the map over
 * time. Nobody stands in the water or in a river, camps in high mountains, stands on a city or in another army, and a camp lies on one bank. Where its own place does
 * not work, an army moves to the nearest that does, at most as far as its camp is wide; on tight land its men stand closer
 * first, and then each stands for more soldiers. If that is not enough nobody guesses: the caller says that there is no
 * room, and the check refuses the picture. All lengths are shares of the picture's width, because the men are too.
 */
import { type Footing, MAP_FAR } from "./block-ground.ts";
import type { Pair } from "./model.ts";

/** What can keep an army from a place. */
export const HINDERS = ["water", "river", "mountains", "city", "others"] as const;
export type Hinder = (typeof HINDERS)[number];
/** Whether a man can stand at a place, in shares of the picture's width from the army's spot. */
export type Room = (x: number, y: number) => boolean;
/** One picture an army must fit into: its width, the cities on it and the other armies there, in stage metres. */
export interface Sight {
  wide: number;
  cities?: readonly { x: number; y: number; reach: number }[];
  others?: readonly Pair[];
}

/** How far from the water a man stands at least, in metres; the ground knows no distances beyond MAP_FAR. */
export const ashore = (wide: number) => Math.min(0.006 * wide, 0.5 * MAP_FAR);
/** How far an army's middle is out on the water, 0 to 1: a river or an inlet is not yet the sea it can be carried over. */
export const atSea = (on: Footing, [x, y]: Pair, wide: number) => Math.min(1, Math.max(0, -on.shore(x, y) / ashore(wide)));
/** Metres between men of two armies at least, as a share of the picture's width: two men's widths. */
const APART = 0.0085;

/** The room round a spot in all of these pictures at once, but for what the scene allows. */
export function roomAt(on: Footing, at: Pair, sights: readonly Sight[], allowed: ReadonlySet<Hinder> = new Set()): Room {
  const each = sights.map((s) => {
    const d = APART * s.wide;
    const near = new Set<string>();
    if (!allowed.has("others")) for (const [x, y] of s.others ?? []) near.add(`${Math.floor(x / d)},${Math.floor(y / d)}`);
    return { ...s, d, near, cities: allowed.has("city") ? [] : (s.cities ?? []) };
  });
  return (px, py) =>
    each.every(({ wide, d, near, cities }) => {
      const [x, y] = [at[0] + px * wide, at[1] + py * wide];
      if (!allowed.has("water") && on.shore(x, y) < ashore(wide)) return false;
      if (!allowed.has("water") && !allowed.has("river") && (on.river?.(x, y, wide) ?? Infinity) < 0.004 * wide) return false;
      if (!allowed.has("mountains") && on.high?.(x, y)) return false;
      if (cities.some((c) => Math.hypot(x - c.x, y - c.y) < c.reach + 0.003 * wide)) return false;
      if (near.size) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (near.has(`${Math.floor(x / d) + i},${Math.floor(y / d) + j}`)) return false;
      return true;
    });
}
/** Whether dry land lies all the way between two places. */
export function landBetween(on: Footing, at: Pair, sights: readonly Sight[], a: Pair, b: Pair): boolean {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.008));
  return sights.every(({ wide }) => {
    for (let i = 0; i <= n; i++) if (on.shore(at[0] + (a[0] + ((b[0] - a[0]) * i) / n) * wide, at[1] + (a[1] + ((b[1] - a[1]) * i) / n) * wide) <= 0) return false;
    return true;
  });
}

/** Whether two places, in stage metres, lie on the same bank: no river this picture draws runs between them, and none of them lies in one. */
export function sameBank(on: Footing, wide: number, a: Pair, b: Pair): boolean {
  if (!on.river) return true;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  // As far as the next river is away nothing can lie between. Where none is near the ground knows no distance.
  for (let d = 0; ; ) {
    const u = long ? Math.min(1, d / long) : 1;
    const free = on.river(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, wide);
    if (free <= 0) return false;
    if (u >= 1) return true;
    d += free === Infinity ? 250 : Math.max(100, 0.7 * free);
  }
}

/** How close men may stand, as a share of their usual distance: closed ranks touch at the last. */
const CLOSER = [1, 0.88, 0.76];
/** How many times more soldiers one man stands for where the land is too tight. */
export const FEWER = [1, 2, 4, 8];
export interface Try {
  dx: number;
  dy: number;
  /** What it costs to go there; standing closer costs as much as going the same share of a camp's width. */
  cost: number;
}
/** Places to try round a spot, the nearest first, none farther than `reach`. */
export function around(reach: number): Try[] {
  const out: Try[] = [{ dx: 0, dy: 0, cost: 0 }];
  for (let k = 1; k <= 8; k++)
    for (let i = 0; i < 6 * k; i++) {
      const [r, a] = [(k * reach) / 8, (i / (6 * k)) * 2 * Math.PI - Math.PI / 2];
      out.push({ dx: r * Math.cos(a), dy: r * Math.sin(a), cost: k / 8 });
    }
  return out;
}
export interface Fit<T> {
  slots: T[];
  dx: number;
  dy: number;
  /** How close they stand: 1 as usual. */
  close: number;
}
/**
 * The cheapest place where everyone fits, or null. `make` arranges the men round their own middle, so close, and says null
 * where one of them has no room.
 */
export function fit<T extends { x: number; y: number }>(make: (close: number, room: Room, middle: Pair) => T[] | null, room: Room, tries: readonly Try[]): Fit<T> | null {
  let best: Fit<T> | null = null;
  let least = Infinity;
  for (const close of CLOSER)
    for (const { dx, dy, cost } of tries) {
      const all = cost + (1 - close);
      if (all >= least) break;
      const slots = make(close, (x, y) => room(x + dx, y + dy), [dx, dy]);
      if (!slots) continue;
      least = all;
      best = { slots: slots.map((q) => ({ ...q, x: q.x + dx, y: q.y + dy })), dx, dy, close };
    }
  return best;
}
