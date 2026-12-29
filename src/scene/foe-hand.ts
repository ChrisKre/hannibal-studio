/**
 * What a way that ends on the enemy means (#539): which foe is under the hand, who takes on whom when several go, from
 * which side they come, and when they touch. The editor makes a meeting of it (src/studio/unit-ops.ts); nothing here
 * changes a scene. No DOM.
 */
import { type Battle, LENGTH, rides, tempoOf } from "./battle.ts";
import type { Side } from "./battle.ts";
import type { Meet } from "./encounter.ts";
import { type Pair, type Scene, timeOf } from "./model.ts";
import { ahead, beside, type Pose, sizeOf, standing, unitOf } from "./unit-hand.ts";

/** A unit of the other side, as it stands. */
export interface Foe {
  id: string;
  on: Pose;
}
const sideOfUnit = (s: Scene, b: Battle, id: string) => s.file.groups.find((g) => g.id === unitOf(b, id)?.group)?.side;
/** A place seen from a unit: metres ahead of its front and to its right. */
const seenFrom = (p: Pose, [x, y]: Pair): Pair => {
  const [f, r, d] = [ahead(p.h), beside(p.h), [x - p.at[0], y - p.at[1]]];
  return [d[0]! * f[0] + d[1]! * f[1], d[0]! * r[0] + d[1]! * r[1]];
};

/** Everybody of another side who stands or fights at `t`, and has not broken. */
export function foesOf(s: Scene, battle: number, units: readonly string[], t: number): Foe[] {
  const b = s.file.battles[battle]!;
  const mine = new Set(units.map((id) => sideOfUnit(s, b, id)));
  return b.units.filter((u) => !mine.has(sideOfUnit(s, b, u.id)) && breaksAt(s, b, u.id) > t).flatMap((u) => {
    const on = standing(s, battle, u.id, t);
    return on ? [{ id: u.id, on }] : [];
  });
}
/** The foe a place lies on, or near by a block's length: the nearest of them. */
export function foeAt(foes: readonly Foe[], at: Pair): Foe | null {
  const far = (q: Foe) => {
    const { wide, deep, L } = sizeOf(q.on);
    const [a, r] = seenFrom(q.on, at);
    const out = Math.hypot(Math.max(0, a, -a - deep), Math.max(0, Math.abs(r) - wide / 2));
    return out > L ? Infinity : Math.hypot(a + deep / 2, r);
  };
  const best = foes.map((q) => ({ q, d: far(q) })).sort((p, q) => p.d - q.d)[0];
  return best && best.d < Infinity ? best.q : null;
}

/** From which side of the foe somebody comes who sets off there for him, seen from the foe; undefined is his front. */
export function sideFrom(foe: Pose, from: Pair): Side | undefined {
  const { deep } = sizeOf(foe);
  const [a, r] = seenFrom(foe, from);
  const deg = (Math.atan2(r, a + deep / 2) * 180) / Math.PI;
  return Math.abs(deg) <= 50 ? undefined : Math.abs(deg) >= 130 ? "rear" : deg > 0 ? "right" : "left";
}

/**
 * Who takes on whom: one goes at the foe under the hand. Several take the foes who stand beside him in his line too, as
 * many as they are, in the order they stand in; so nobody crosses his neighbour's way.
 */
export function pairsOf(units: readonly { id: string; on: Pose }[], foe: Foe, foes: readonly Foe[], from: Side | undefined): { units: string[]; on: string[] } {
  const along = (x: { on: Pose }, by: Pose) => seenFrom(by, x.on.at)[1];
  const { wide, L } = sizeOf(foe.on);
  // From the side only the first of a line can be reached.
  const beside = from === "left" || from === "right" ? [foe] : foes.filter((q) => q === foe || (Math.cos(q.on.h - foe.on.h) > 0.8 && Math.abs(seenFrom(foe.on, q.on.at)[0]) < 0.5 * wide + 3 * L)).sort((p, q) => along(p, foe.on) - along(q, foe.on));
  // His neighbours to the left and right, as far as the line goes on without a gap wider than a unit.
  let [lo, hi] = [beside.indexOf(foe), beside.indexOf(foe)];
  const joined = (i: number, k: number) => Math.abs(along(beside[i]!, foe.on) - along(beside[k]!, foe.on)) < 2.2 * wide;
  while (hi - lo + 1 < units.length) {
    const [left, right] = [lo > 0 && joined(lo - 1, lo), hi + 1 < beside.length && joined(hi, hi + 1)];
    if (!left && !right) break;
    // The nearer of the two first.
    if (left && (!right || Math.abs(along(beside[lo - 1]!, foe.on)) <= Math.abs(along(beside[hi + 1]!, foe.on)))) lo--;
    else hi++;
  }
  return { units: [...units].sort((p, q) => along(p, foe.on) - along(q, foe.on)).map((u) => u.id), on: beside.slice(lo, hi + 1).map((q) => q.id) };
}

/** Where they stand at the first touch: in front of the side they strike, looking at it. */
export function struck(units: readonly { id: string; on: Pose }[], m: Pick<Meet, "units" | "on" | "from">, foes: readonly Foe[]): Pose[] {
  return m.units.map((id, i) => {
    const me = units.find((u) => u.id === id)!.on;
    const k = Math.min(m.on.length - 1, m.units.length > m.on.length ? Math.floor((i * m.on.length) / m.units.length) : i);
    const { on: foe } = foes.find((q) => q.id === m.on[k])!;
    const { wide, deep, L } = sizeOf(foe);
    const [f, r] = [ahead(foe.h), beside(foe.h)];
    const to = (a: number, b: number): Pair => [foe.at[0] + f[0] * a + r[0] * b, foe.at[1] + f[1] * a + r[1] * b];
    // Several at one stand side by side along his front.
    const same = m.units.length > m.on.length ? m.units.filter((_, j) => Math.floor((j * m.on.length) / m.units.length) === k) : [id];
    const off = (same.indexOf(id) - (same.length - 1) / 2) * sizeOf(me).wide;
    if (m.from === "rear") return { ...me, at: to(-deep - 0.3 * L, off), h: foe.h };
    if (m.from === "right") return { ...me, at: to(-deep / 2 - off, wide / 2 + 0.3 * L), h: foe.h - Math.PI / 2 };
    if (m.from === "left") return { ...me, at: to(-deep / 2 + off, -wide / 2 - 0.3 * L), h: foe.h + Math.PI / 2 };
    return { ...me, at: to(0.3 * L, off), h: foe.h + Math.PI };
  });
}

/** How long they need until the first touch along these places, about; src/scene/encounter.ts then finds when they set off. */
export function reaches(points: readonly Pair[], piece: string, foe: string): number {
  const metres = points.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0);
  const { walk, charge } = tempoOf({ piece });
  // Horse against horse meets half way.
  if (rides(piece)) return metres / LENGTH / (rides(foe) ? 2 : 1) / charge + 1;
  // Foot walks, and goes faster over the last lengths.
  const near = Math.min(metres / LENGTH, 4.5);
  return (metres / LENGTH - near) / walk + near / charge + 1;
}

/** When a unit breaks or runs; Infinity when it never does. */
export function breaksAt(s: Scene, b: Battle, id: string): number {
  const time = (w: string) => timeOf(w, s.beats);
  return Math.min(...(b.ends ?? []).filter((e) => e.units.includes(id)).map((e) => time(e.at)), ...b.steps.filter((q) => q.do === "flee" && q.units.includes(id)).map((q) => time(q.at)), Infinity);
}
/** Until when a first touch makes sense: the battle's end, or the first of them who breaks. */
export const latest = (s: Scene, battle: number, units: readonly string[]): number => {
  const b = s.file.battles[battle]!;
  return Math.min(b.until === undefined ? s.seconds : timeOf(b.until, s.beats), ...units.map((id) => breaksAt(s, b, id)));
};
/** The meetings a unit takes part in, with their number in the file. */
export const meetingsOf = (b: Battle, id: string): { m: Meet; i: number }[] => (b.meet ?? []).map((m, i) => ({ m, i })).filter(({ m }) => m.units.includes(id) || m.on.includes(id));
