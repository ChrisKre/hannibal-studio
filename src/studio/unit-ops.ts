/**
 * The owner's pulls and choices on the units of a battle as operations (#456, #457). Each function gives the batch that
 * one pull or one choice makes, so that undo takes it back whole. The agent writes the same operations. Pure, no DOM.
 */
import type { Battle, BattleStep } from "../scene/battle.ts";
import type { End, Meet } from "../scene/encounter.ts";
import type { Bends } from "../scene/lead.ts";
import { beatTimeOf } from "../scene/keys.ts";
import { type Pair, type Scene, timeOf } from "../scene/model.ts";
import { frameOf, type March, type Ref, type Source, type Standing } from "../scene/unit-hand.ts";
import type { Op } from "./ops.ts";

const whole = ([x, y]: Pair): Pair => [Math.round(x), Math.round(y)];
const path = (battle: number, ...rest: (string | number)[]) => ["battles", battle, ...rest].join("/");

/** Moves a unit by metres east and north; where a march led it there, everybody who marched with it. */
export const moveOps = (scene: string, battle: number, id: string, on: Standing, by: Pair): Op[] =>
  !on.anchor ? [] : [{ op: "move", scene, target: on.anchor.kind === "march" ? path(battle, "steps", on.anchor.step) : path(battle, "units", id), by: whole(by) }];

/** Turns a unit by so many radians, clockwise. Units that land or march together look the same way. */
export function turnOps(s: Scene, scene: string, battle: number, id: string, on: Standing, by: number): Op[] {
  if (!on.anchor) return [];
  const b = s.file.battles[battle]!;
  const now = on.anchor.kind === "start" ? (b.units.find((u) => u.id === id)!.facing ?? 0) : on.anchor.kind === "land" ? ((b.steps[on.anchor.step] as { facing?: number }).facing ?? 0) : (on.h * 180) / Math.PI + 90 - b.ahead;
  const value = Math.round((((now + (by * 180) / Math.PI) % 360) + 360) % 360);
  return [{ op: "set", scene, target: on.anchor.kind === "start" ? path(battle, "units", id) : path(battle, "steps", on.anchor.step), field: "facing", value }];
}

export const unitField = (scene: string, battle: number, id: string, field: "files" | "piece", value: unknown): Op[] => [{ op: "set", scene, target: path(battle, "units", id), field, value }];

/** A new march along places of the stage, from this second on. */
export function marchOps(s: Scene, scene: string, battle: number, units: string[], t: number, points: Pair[], bends?: Bends): Op[] {
  const { local } = frameOf(s, s.file.battles[battle]!);
  return [{ op: "add", scene, target: path(battle, "steps"), value: { at: beatTimeOf(t, s.beats), units, do: "march", to: points.map((p) => whole(local(p))), ...(bends && bends !== "wheel" ? { bends } : {}) } }];
}
/** The places of a march anew, without the one it sets off from. */
export const wayOps = (s: Scene, scene: string, battle: number, step: number, points: Pair[]): Op[] => [{ op: "set", scene, target: path(battle, "steps", step), field: "to", value: points.map((p) => whole(frameOf(s, s.file.battles[battle]!).local(p))) }];

/** From the place of that number on they take the bends in another way: the march becomes two that follow each other without a halt. */
export function splitWay(s: Scene, scene: string, battle: number, m: March, point: number, t: number, bends: Bends): Op[] {
  const q = s.file.battles[battle]!.steps[m.step] as BattleStep & { do: "march"; to: Pair[] };
  const { locked: _, facing, ...rest } = q;
  const target = path(battle, "steps", m.step);
  return [
    { op: "set", scene, target, field: "to", value: q.to.slice(0, point) },
    ...(facing === undefined ? [] : [{ op: "set", scene, target, field: "facing", value: null } as Op]),
    { op: "add", scene, target: path(battle, "steps"), value: { ...rest, at: beatTimeOf(t, s.beats), to: q.to.slice(point), bends, ...(facing === undefined ? {} : { facing }) } },
  ];
}

/** Sets a time a deed hangs on. */
export const timeOps = (s: Scene, scene: string, ref: Ref, second: number): Op[] => [{ op: "retime", scene, target: ref.target, [ref.field]: beatTimeOf(second, s.beats) } as Op];
/** Moves a whole deed: what it hangs on, and where it has an end of its own, that too. */
export const shiftOps = (scene: string, from: Source, by: number): Op[] => (from.target ? [{ op: "retime", scene, target: from.target, by: Math.round(by * 100) / 100 }] : []);

/** Takes a deed away, for all who do it together. */
export function removeOps(b: Battle, scene: string, battle: number, from: Source): Op[] {
  if (!from.target) return [];
  const ops: Op[] = [{ op: "remove", scene, target: from.target }];
  // Without a meeting there is nothing to end and nobody to fall.
  if (from.list === "meet" && b.meet!.length === 1) return [...(["ends", "losses"] as const).filter((k) => b[k]).map((field): Op => ({ op: "set", scene, target: path(battle), field, value: null })), ...ops];
  return ops;
}

/** Takes one unit out of what several do together: from now on it has a step or an end of its own. */
export function aloneOps(b: Battle, scene: string, battle: number, from: Source, id: string): Op[] {
  if (!from.target || (from.list !== "steps" && from.list !== "ends") || from.units.length < 2) return [];
  const { locked: _, ...x } = b[from.list]![from.index]! as (BattleStep | End) & { locked?: boolean };
  const i = x.units.indexOf(id);
  const land = "do" in x && x.do === "land";
  // Boats are not shared out: who lands together lands together.
  if (land || ("do" in x && !["march", "flee", "give"].includes(x.do))) return [];
  return [
    { op: "set", scene, target: from.target, field: "units", value: x.units.filter((_u, k) => k !== i) },
    { op: "add", scene, target: path(battle, from.list), value: { ...x, units: [id] }, index: from.index + 1 },
  ];
}

/** It breaks, or goes back in order, from this second on; `why` is the owner's reason. */
export function endOps(s: Scene, scene: string, battle: number, units: string[], t: number, how: End["how"], why: string): Op[] {
  const b = s.file.battles[battle]!;
  const at = beatTimeOf(t, s.beats);
  // A unit breaks once: an earlier word on it goes.
  const ops: Op[] = [];
  (b.ends ?? []).map((e, i) => ({ e, i })).reverse().forEach(({ e, i }) => {
    const rest = e.units.filter((u) => !units.includes(u));
    if (rest.length === e.units.length) return;
    ops.push(rest.length ? { op: "set", scene, target: path(battle, "ends", i), field: "units", value: rest } : { op: "remove", scene, target: path(battle, "ends", i) });
  });
  return [...ops, { op: "add", scene, target: path(battle, "ends"), value: { units, at, how, why } }];
}
/**
 * They go at a foe. `way` is what is left of the march that led to him, or null for one that goes with it: its last stretch
 * is the attack. A battle of the old kind gets its first version, because only those know who meets whom.
 */
export function meetOps(s: Scene, scene: string, battle: number, m: Pick<Meet, "units" | "on" | "from">, contact: number, why: string, way?: { step: number; points: Pair[] }): Op[] {
  const b = s.file.battles[battle]!;
  const march: Op[] = !way ? [] : way.points.length ? wayOps(s, scene, battle, way.step, way.points) : [{ op: "remove", scene, target: path(battle, "steps", way.step) }];
  return [
    ...(b.version === undefined ? [{ op: "set", scene, target: path(battle), field: "version", value: 1 } as Op] : []),
    ...march,
    { op: "add", scene, target: path(battle, "meet"), value: { units: m.units, on: m.on, ...(m.from ? { from: m.from } : {}), contact: beatTimeOf(contact, s.beats), why } },
  ];
}
export const versionOps = (scene: string, battle: number, version: number): Op[] => [{ op: "set", scene, target: path(battle), field: "version", value: version }];

/** It gives ground (or gains it, below 0) by so many block lengths. */
export const giveOps = (s: Scene, scene: string, battle: number, units: string[], t: number, lengths: number, why: string): Op[] => [{ op: "add", scene, target: path(battle, "steps"), value: { at: beatTimeOf(t, s.beats), units, do: "give", lengths, until: beatTimeOf(Math.min(t + 8, endOf(s, battle)), s.beats), why } }];
const endOf = (s: Scene, battle: number) => (s.file.battles[battle]!.until === undefined ? s.seconds : timeOf(s.file.battles[battle]!.until!, s.beats));
