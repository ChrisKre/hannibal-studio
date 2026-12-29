/**
 * The owner's pulls and choices on an army of the campaign map as operations (#246). Each function gives the batch that
 * one pull or one choice makes, so that undo takes it back whole. The agent writes the same operations. Pure, no DOM.
 */
import { armyOf, type Halt, haltAfter, haltBefore, roomFor, type Way } from "../scene/army-hand.ts";
import { type LeaderKey, NORMAL, type OrderKey } from "../scene/host.ts";
import type { Intent } from "../scene/intents.ts";
import { beatTimeOf } from "../scene/keys.ts";
import { type GroupKey, type Pair, type Scene, timeOf } from "../scene/model.ts";
import { getThing } from "./inspect.ts";
import type { Op } from "./ops.ts";

const whole = ([x, y]: Pair): Pair => [Math.round(x), Math.round(y)];
const shift = (scene: string, refs: { target: string }[], by: Pair): Op[] => (whole(by).some((v) => v) ? refs.map(({ target }) => ({ op: "move", scene, target, by: whole(by) })) : []);
const less = (a: Pair, b: Pair): Pair => [a[0] - b[0], a[1] - b[1]];

/** Moves a halt: the end of the way that led there, and everything after it that sets off from there. */
export const haltOps = (scene: string, h: Halt, by: Pair): Op[] => shift(scene, h.refs, by);

/** Moves one place of a way; its last one is where the army halts next. */
export function placeOps(s: Scene, scene: string, id: string, w: Way, i: number, to: Pair): Op[] {
  const by = less(to, w.points[i]!);
  const halt = i === w.points.length - 1 ? haltAfter(s, id, w) : undefined;
  return halt ? haltOps(scene, halt, by) : w.refs[i] ? shift(scene, [{ target: w.refs[i]! }], by) : [];
}

/** The group's hand key a way is written in, or null. */
const keyOf = (s: Scene, w: Way): GroupKey | null => (w.target.startsWith("groups/") ? (armyOf(s, w.target.split("/")[1]!)!.keys.filter((k) => !k.intent)[Number(w.target.split("/")[3])] ?? null) : null);
const freeId = (s: Scene) => {
  for (let n = 1; ; n++) if (!s.file.intents.some((x) => x.id === `marsch-${n}`)) return `marsch-${n}`;
};
/** A march in the words of the file. It is seen from its first second: whoever is sent off already stands there. */
const march = (s: Scene, group: string, from: string, to: string, points: Pair[], assume: string): Intent => ({ id: freeId(s), do: "march", group, from, to, start: whole(points[0]!), via: points.slice(1).map(whole), fade: 0, assume });

/** Puts a new place into a way, before the place `i`. A key has no room for one: it becomes a march, and `assume` says why. */
export function bendOps(s: Scene, scene: string, w: Way, i: number, at: Pair, assume: string): Op[] {
  const k = keyOf(s, w);
  if (k) {
    const group = w.target.split("/")[1]!;
    const points = [...w.points.slice(0, i), at, ...w.points.slice(i)];
    // What else the key says (that the army fades, say) stays where it is.
    const { at: _at, seconds: _seconds, until: _until, ease: _ease, line: _line, points: _points, locked: _locked, ...rest } = k as GroupKey & { locked?: boolean };
    const gone: Op[] = Object.keys(rest).length ? (["line", "points"] as const).filter((f) => k[f]).map((field) => ({ op: "set", scene, target: w.target, field, value: null })) : [{ op: "remove", scene, target: w.target }];
    return [...gone, { op: "add", scene, target: "intents", value: march(s, group, k.at, beatTimeOf(w.to, s.beats), points, assume) }];
  }
  const via = [...(getThing(s.file, w.target)!.via as unknown[])];
  via.splice(i - (w.points.length - via.length), 0, whole(at));
  return [{ op: "set", scene, target: w.target, field: "via", value: via }];
}
/** Takes a place out of a way, never its end. */
export function straightOps(s: Scene, scene: string, w: Way, i: number): Op[] {
  if (!w.target.startsWith("intents/") || i < 1 || i >= w.points.length - 1) return [];
  const via = [...(getThing(s.file, w.target)!.via as unknown[])];
  via.splice(i - (w.points.length - via.length), 1);
  return [{ op: "set", scene, target: w.target, field: "via", value: via }];
}

/** A new march from a halt, from this second on. What sets off from there later sets off from its end. */
export function sendOps(s: Scene, scene: string, id: string, h: Halt, t: number, end: number, to: Pair, assume: string): Op[] {
  const later = h.refs.filter((r) => r.t > t + 0.01);
  return [...shift(scene, later, less(to, h.at)), { op: "add", scene, target: "intents", value: march(s, id, beatTimeOf(t, s.beats), beatTimeOf(end, s.beats), [h.at, to], assume) }];
}
/** Can a way be taken out? Not when it is the only line that puts the army where it sets off. */
export const canDrop = (s: Scene, id: string, w: Way): boolean => !!haltBefore(s, id, w)?.refs.some((r) => !r.target.startsWith(`${w.target}/`) && r.t <= w.from);
/** Takes a way out: the army stays where it was, and what sets off from the way's end sets off from there. */
export function dropOps(s: Scene, scene: string, id: string, w: Way): Op[] {
  const [before, after] = [haltBefore(s, id, w)!, haltAfter(s, id, w)];
  return [...shift(scene, (after?.refs ?? []).filter((r) => r.target !== w.refs.at(-1)), less(before.at, w.points.at(-1)!)), { op: "remove", scene, target: w.target }];
}

/** When a way begins and ends, kept between what comes before and after it; nothing when that leaves it as it is. */
export function whenOps(s: Scene, scene: string, id: string, w: Way, from: number, to: number): Op[] {
  const [first, last] = roomFor(s, id, w);
  const a = Math.min(Math.max(from, first), last - 0.5);
  const b = Math.max(Math.min(to, last), a + 0.5);
  if (Math.abs(a - w.from) < 0.02 && Math.abs(b - w.to) < 0.02) return [];
  const at = (t: number) => beatTimeOf(t, s.beats);
  const target = w.target;
  if (keyOf(s, w)) return [{ op: "retime", scene, target, at: at(a), seconds: Math.round((b - a) * 100) / 100 }, ...afloatOps(s, scene, id, w, a, b)];
  // One batch may not pass through a march that ends before it begins.
  const both: Op = { op: "retime", scene, target, from: at(a), to: at(b) };
  return [both, ...afloatOps(s, scene, id, w, a, b)];
}
const RIVER = "On the march the middle of the army passes over a river or a lake; at this scale they are no obstacle.";
const spans = (s: Scene, id: string) => (armyOf(s, id)!.afloat ?? []).map((x) => [timeOf(x.from, s.beats), timeOf(x.to, s.beats)] as const);
/** Says that the army passes over a river on its way, where the file does not say so yet. */
export const riverOps = (s: Scene, scene: string, id: string, from: number, to: number): Op[] =>
  spans(s, id).some(([a, b]) => a <= from + 0.02 && b >= to - 0.02) ? [] : [{ op: "add", scene, target: `groups/${id}/afloat`, value: { from: beatTimeOf(from, s.beats), to: beatTimeOf(to, s.beats), why: RIVER } }];
/** A way at another time takes along that it passes over rivers. */
const afloatOps = (s: Scene, scene: string, id: string, w: Way, from: number, to: number): Op[] => (spans(s, id).some(([a, b]) => a < w.to && b > w.from) ? riverOps(s, scene, id, from, to) : []);

// ---- Its order, and how large its commander stands -------------------------------------------------------------------

export interface Turn<T> {
  second: number;
  value: T;
  target: string;
}
const turns = <K extends { at: string }, T>(s: Scene, target: string, list: readonly K[] | undefined, value: (k: K) => T): Turn<T>[] => (list ?? []).map((k, i) => ({ second: timeOf(k.at, s.beats), value: value(k), target: `${target}/${i}` }));
export const ordersOf = (s: Scene, id: string) => turns(s, `groups/${id}/orders`, armyOf(s, id)?.orders, (k: OrderKey) => k.order);
export const showsOf = (s: Scene, id: string) => turns(s, `groups/${id}/leader/keys`, armyOf(s, id)?.leader?.keys, (k: LeaderKey) => k.show);

/** From this second on another one; `first` holds before any is written. Choosing what holds already takes the change at this second away. */
function turnOps<T>(s: Scene, scene: string, list: string, all: Turn<T>[], t: number, field: string, value: T, first: T): Op[] {
  const here = all.findLast((x) => Math.abs(x.second - t) < 0.1);
  const before = all.findLast((x) => x.second < t && x !== here)?.value ?? first;
  if (value === before) return here ? [{ op: "remove", scene, target: here.target }] : [];
  if (here) return [{ op: "set", scene, target: here.target, field, value }];
  return [{ op: "key", scene, target: list, key: { at: beatTimeOf(t, s.beats), [field]: value } }];
}
export const orderOps = (s: Scene, scene: string, id: string, t: number, order: OrderKey["order"]): Op[] => turnOps(s, scene, `groups/${id}/orders`, ordersOf(s, id), t, "order", order, NORMAL);
export const showOps = (s: Scene, scene: string, id: string, t: number, show: LeaderKey["show"]): Op[] => turnOps(s, scene, `groups/${id}/leader/keys`, showsOf(s, id), t, "show", show, "large");
