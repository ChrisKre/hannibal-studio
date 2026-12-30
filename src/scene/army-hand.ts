/**
 * What the owner's hand can take hold of in an army on the campaign map (#246): where it halts and which lines of the
 * scene file put it there, the ways between the halts with their places and times, and where its men and its commander
 * are in the picture. The editor makes operations of it (src/studio/army-ops.ts); nothing here changes a scene. No DOM.
 */
import type { Footing } from "./block-ground.ts";
import { marching, movedArmy } from "./blocks.ts";
import { menAt } from "./counts.ts";
import type { LeaderStand } from "../kits/banner/index.ts";
import { leaderAt, type Moved, outline, type Walker } from "./host.ts";
import type { Intent, Spot } from "./intents.ts";
import { type Group, type GroupKey, type Moment, momentOf, type Pair, place, type Pos, type Scene, timeOf } from "./model.ts";
import { PACE, STEP_IN } from "./pace.ts";

/** One way of an army: a march of the file, or a hand key that takes its time. */
export interface Way {
  /** The line of the file it is written in: `intents/ID` or `groups/ID/keys/N`. */
  target: string;
  from: number;
  to: number;
  /** Where it sets off, then the places it passes, on the stage. */
  points: Pair[];
  /** The line each of these places is written in; null where the army just goes on from where it stood. */
  refs: (string | null)[];
}
/** Where an army stands between two ways, and every line of the file that puts it there: they move together. */
export interface Halt {
  at: Pair;
  from: number;
  /** When it is next sent or put somewhere else; the scene's end if never. */
  to: number;
  refs: { target: string; t: number }[];
}

export const armyOf = (s: Scene, id: string): Group | undefined => s.file.groups.find((g) => g.id === id && g.men);
/** Two places this near are the same halt: on this map it is less than a man. */
const SAME = 2000;
const far = (a: Pair, b: Pair) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const keyEnd = (s: Scene, k: GroupKey) => (k.until !== undefined ? timeOf(k.until, s.beats) : timeOf(k.at, s.beats) + (k.seconds ?? 0));

type Step = { t: number; way: Way } | { t: number; put: Pair; ref: string };
function steps(s: Scene, id: string): Step[] {
  const g = armyOf(s, id);
  if (!g) return [];
  const at = (p: Pos) => place(s.route, p, s.named);
  const spot = (x: Spot): Pair => {
    if (typeof x === "object" && "line" in x) {
      const [a, b] = x.line.map(at) as [Pair, Pair];
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
    return at(typeof x === "object" && "points" in x ? x.points[0]! : (x as Pos));
  };
  const out: (Step & { hand: number })[] = [];
  for (const x of s.file.intents as Intent[]) {
    if (x.group !== id) continue;
    const [t, target] = [timeOf(x.from, s.beats), `intents/${x.id}`];
    const first = x.start !== undefined ? "start" : x.at !== undefined ? "at" : null;
    if (first) out.push({ hand: 0, t, put: spot(x[first]!), ref: `${target}/${first}` });
    // Only a march is an army's way; crossings and attacks belong to the close maps.
    if ((x.do === "march" || x.do === "retreat") && x.via?.length) out.push({ hand: 0, t, way: { target, from: t, to: timeOf(x.to!, s.beats), points: x.via.map(spot), refs: x.via.map((_, i) => `${target}/via/${i}`) } });
  }
  g.keys.filter((k) => !k.intent).forEach((k, i) => {
    if (!k.line && !k.points) return;
    const [t, to, target] = [timeOf(k.at, s.beats), keyEnd(s, k), `groups/${id}/keys/${i}`];
    const p = spot(k.points ? { points: k.points } : { line: k.line! });
    out.push(to > t + 0.05 ? { hand: 1, t, way: { target, from: t, to, points: [p], refs: [target] } } : { hand: 1, t, put: p, ref: target });
  });
  return out.sort((a, b) => a.t - b.t || a.hand - b.hand);
}

const known = new WeakMap<Scene, Map<string, { ways: Way[]; halts: Halt[] }>>();
function read(s: Scene, id: string): { ways: Way[]; halts: Halt[] } {
  const mine = known.get(s) ?? known.set(s, new Map()).get(s)!;
  let r = mine.get(id);
  if (r) return r;
  const [ways, halts]: [Way[], Halt[]] = [[], []];
  const next = (h: Halt) => {
    const last = halts.at(-1);
    if (last) last.to = Math.min(last.to, h.from);
    halts.push(h);
  };
  for (const q of steps(s, id)) {
    const now = halts.at(-1);
    if ("put" in q) {
      if (now && far(now.at, q.put) < SAME) now.refs.push({ target: q.ref, t: q.t });
      else next({ at: q.put, from: q.t, to: s.seconds, refs: [{ target: q.ref, t: q.t }] });
      continue;
    }
    // Without a place to set off from, a march begins at the first it names.
    const w: Way = now ? { ...q.way, points: [now.at, ...q.way.points], refs: [null, ...q.way.refs] } : q.way;
    if (now) now.to = q.t;
    if (w.points.length < 2) continue;
    ways.push(w);
    next({ at: w.points.at(-1)!, from: w.to, to: s.seconds, refs: [{ target: w.refs.at(-1)!, t: w.to }] });
  }
  mine.set(id, (r = { ways, halts }));
  return r;
}
export const waysOf = (s: Scene, id: string): Way[] => read(s, id).ways;
export const haltsOf = (s: Scene, id: string): Halt[] => read(s, id).halts;

/** An army at a second: the way it is on, or where it halts and whether the hand can move it there. */
export interface ArmyStand {
  at: Pair;
  way: Way | null;
  halt: Halt | null;
  /** The way whose places are shown: the one it is on or came by, else its next one. */
  shown: Way | null;
}
export function armyAt(s: Scene, id: string, t: number, m: Moment = momentOf(s, t)): ArmyStand | null {
  const mark = m.marks.find((k) => k.group === id && k.alpha > 0.05);
  if (!mark) return null;
  const { ways, halts } = read(s, id);
  const at: Pair = [mark.x, mark.y];
  const way = ways.find((w) => t > w.from + 0.05 && t < w.to - 0.02) ?? null;
  const halt = way ? null : (halts.findLast((h) => h.from <= t + 0.02) ?? null);
  const came = halt && ways.find((w) => Math.abs(w.to - halt.from) < 0.001);
  // Something else than these lines moves it: then it has no handle.
  const held = halt && far(halt.at, at) < SAME ? halt : null;
  return { at, way, halt: held, shown: way ?? came ?? ways.find((w) => w.from >= t - 0.05) ?? null };
}
/** The halt a way ends in. */
export const haltAfter = (s: Scene, id: string, w: Way): Halt | undefined => haltsOf(s, id).find((h) => h.refs[0]?.target === w.refs.at(-1));
/** The halt a way sets off from. */
export const haltBefore = (s: Scene, id: string, w: Way): Halt | undefined => haltsOf(s, id).findLast((h) => h.from <= w.from && h !== haltAfter(s, id, w));
/** Between which seconds a way can lie: after what puts the army where it sets off, before it is next put or sent somewhere. */
export function roomFor(s: Scene, id: string, w: Way): [number, number] {
  const [before, after] = [haltBefore(s, id, w), haltAfter(s, id, w)];
  return [Math.max(0, ...(before?.refs ?? []).map((r) => r.t).filter((t) => t < w.from)), nextAfter(s, id, w.to - 0.02, after)];
}
/** The next second at which the file puts or sends the army anywhere. */
function nextAfter(s: Scene, id: string, t: number, halt: Halt | undefined): number {
  // How it got into this halt is no next thing.
  const times = [...waysOf(s, id).map((w) => w.from), ...haltsOf(s, id).flatMap((h) => h.refs.slice(h === halt ? 1 : 0).map((r) => r.t))];
  return Math.min(s.seconds, ...times.filter((x) => x > t + 0.01));
}

export const lengthOf = (points: readonly Pair[]): number => points.slice(1).reduce((a, p, i) => a + far(p, points[i]!), 0);
/** The fastest an army goes on a way of so many seconds, in layout units a second: it is in step after a short stretch (intents.ts, `legs`). */
export function paceOf(points: readonly Pair[], seconds: number, mpu: number): number {
  const d = points.slice(1).map((p, i) => far(p, points[i]!));
  return ((1 + 2 * STEP_IN) * d.reduce((a, m) => a + m, 0)) / mpu / Math.max(0.01, seconds);
}
export const tooFast = (points: readonly Pair[], seconds: number, mpu: number) => paceOf(points, seconds, mpu) > PACE.army;
/** When an army sent off at `t` arrives: at a calm pace, or faster where the next thing waits; null when it cannot be there in time. */
export function arrival(s: Scene, id: string, t: number, points: readonly Pair[], mpu: number): number | null {
  const end = nextAfter(s, id, t, undefined);
  const calm = t + Math.max(2, (paceOf(points, 1, mpu) / PACE.army) * 1.4);
  if (calm <= end) return calm;
  return end - t > 0.5 && !tooFast(points, end - t, mpu) ? end : null;
}

// ---- Room to stand ---------------------------------------------------------------------------------------------------

/** What the one rule of placing.ts did for an army that has no room where the scene puts it, over the whole scene; empty where it stands as asked, or shows no men. `spans`: the seconds that are shown. */
export function helped(s: Scene, id: string, on: Footing, spans: readonly (readonly [number, number])[] = [[0, s.seconds]]): readonly Moved[] {
  const g = armyOf(s, id);
  if (!on.map || !g || g.men!.every((k) => k.unknown || k.few)) return [];
  // The army's own first second with men: what the rule did for it holds for the whole scene.
  for (const [a, b] of spans)
    for (let t = a; t <= b; t += 0.5) {
      const m = momentOf(s, t);
      const mark = m.marks.find((k) => k.group === id && k.alpha > 0.05);
      if (mark && m.troops === "men") return movedArmy(s, g, mark, 1280 * m.view.mpu, on);
    }
  return [];
}
/** What is new in it after a change. A halt that only comes at another second is not. */
export const newHelp = (now: readonly Moved[], then: readonly Moved[]): Moved[] => then.filter((q) => !now.some((p) => p.what === q.what && p.per === q.per && Math.abs(p.km - q.km) < 1));

// ---- What the picture shows of it ------------------------------------------------------------------------------------

/** An army as the picture shows it: its commander and the men who are with him, on the stage; `others` left it and stand elsewhere. */
export interface Body {
  men: Pair[];
  others: Pair[];
  leader: LeaderStand | null;
}
/** Two men no farther apart than this share of the picture's width belong together. */
const LINK = 0.06;
export function bodyOf(s: Scene, id: string, t: number, wide: number, on: Footing, m: Moment = momentOf(s, t)): Body | null {
  const [g, mark] = [armyOf(s, id), m.marks.find((k) => k.group === id && k.alpha > 0.05)];
  if (!g || !mark) return null;
  const leader = leaderAt(s, g, mark, t, wide, on);
  const men: Walker[] = m.troops === "men" && !menAt(s, id, t).k.unknown ? marching(s, g, mark, t, wide, on).filter((w) => w.shown > 0.3 && !w.low) : [];
  const rest = new Set(men.map((w): Pair => [w.x, w.y]));
  const mine: Pair[] = [];
  const open: Pair[] = [[mark.x, mark.y]];
  while (open.length) {
    const p = open.pop()!;
    for (const q of rest)
      if (far(p, q) < LINK * wide) {
        rest.delete(q);
        mine.push(q);
        open.push(q);
      }
  }
  return { men: mine, others: [...rest], leader };
}
/** Points on the commander's banner where he stands on the map: up its pole, and over the strip and the cloth that fly to the east of it. */
export function portrait(l: LeaderStand): Pair[] {
  const { x, y } = outline([], l)!;
  // As close to one another upwards as sideways, so that a click between two of them still means him.
  const step = 0.36 * l.side;
  const [up, along] = [Math.floor((0.95 * (y[1] - y[0])) / step), Math.floor((x[1] - l.x) / step)];
  return Array.from({ length: up + 1 }, (_, i) => i).flatMap((i) => Array.from({ length: i > 1 && i < 0.8 * up ? along : 1 }, (_, k): Pair => [l.x + k * step, y[0] + i * step]));
}
