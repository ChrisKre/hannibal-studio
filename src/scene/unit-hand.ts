/**
 * What the owner's hand can take hold of in a battle (#456, #457): where a unit stands and what puts it there, the shape
 * its blocks have, the marches written for it, and for each of its deeds the line of the scene file it follows from. The
 * editor makes operations of it (src/studio/unit-ops.ts); nothing here changes a scene. No DOM.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type Battle, battleFilms, type BattleStep, type BattleUnit, type Film, fighters, LENGTH, spacing, tempoOf } from "./battle.ts";
import { madeFor, pieceOf } from "./pieces.ts";
import type { Deed } from "./deeds.ts";
import { type Pair, place, type Scene, showsAlive, timeOf } from "./model.ts";

/** Turns places of the stage into a battle's own (metres right and ahead of its middle), and back. */
export function frameOf(s: Scene, b: Battle) {
  const o = place(s.route, b.at, s.named);
  const a = (b.ahead * Math.PI) / 180;
  const [e, n] = [Math.sin(a), Math.cos(a)];
  return {
    here: ([x, y]: Pair): Pair => [o[0] + x * n + y * e, o[1] - x * e + y * n],
    local: ([x, y]: Pair): Pair => [(x - o[0]) * n - (y - o[1]) * e, (x - o[0]) * e + (y - o[1]) * n],
    /** A facing in degrees from ahead as a heading, clockwise from east in radians. */
    heading: (deg: number) => ((b.ahead + deg - 90) * Math.PI) / 180,
  };
}

/** The file's unit; for one that split off, the unit it came from. */
export function unitOf(b: Battle, id: string): BattleUnit | undefined {
  for (let k = 0; k <= b.steps.length; k++) {
    const u = b.units.find((q) => q.id === id);
    if (u) return u;
    const split = b.steps.find((q) => q.do === "split" && q.as.includes(id));
    if (split?.do !== "split") return undefined;
    id = split.units[split.as.indexOf(id)]!;
  }
  return undefined;
}
export function pieceOfUnit(s: Scene, b: Battle, id: string): string {
  const u = unitOf(b, id)!;
  const g = s.file.groups.find((q) => q.id === u.group)!;
  return madeFor(u.piece ?? pieceOf(g.element!, g.side!), showsAlive(s.file.troops));
}

/** A unit in its place: the middle of its front, which way it looks, and its shape. */
export interface Pose {
  at: Pair;
  /** Clockwise from east, in radians. */
  h: number;
  files: number;
  blocks: number;
  piece: string;
  free: boolean;
}
export const ahead = (h: number): Pair => [Math.cos(h), -Math.sin(h)];
export const beside = (h: number): Pair => [-Math.sin(h), -Math.cos(h)];
export const sizeOf = (p: Pose) => {
  const { gap, L } = spacing(p.piece, p.free);
  return { wide: p.files * gap[1], deep: Math.ceil(p.blocks / p.files) * gap[0], L };
};
/** The corners of each block as the unit forms up: what is drawn while the owner still pulls. */
export function blocksOf(p: Pose): Pair[][] {
  const { gap, block, L } = spacing(p.piece, p.free);
  const [f, r] = [ahead(p.h), beside(p.h)];
  return Array.from({ length: p.blocks }, (_, i) => {
    const [back, side] = [Math.floor(i / p.files) * gap[0] + 0.56 * L, ((i % p.files) - (p.files - 1) / 2) * gap[1]];
    return ([[-1, -1], [-1, 1], [1, 1], [1, -1]] as Pair[]).map(([a, c]): Pair => {
      const [d, w] = [-back + (a * block[0]) / 2, side + (c * block[1]) / 2];
      return [p.at[0] + f[0] * d + r[0] * w, p.at[1] + f[1] * d + r[1] * w];
    });
  });
}

/** A step of the file by its number in the list, for a step of the film; null for one that follows from a meeting. */
function written(b: Battle, q: BattleStep): number | null {
  const text = JSON.stringify(q);
  const i = b.steps.findIndex((x) => x === q || JSON.stringify(x) === text);
  return i < 0 ? null : i;
}

/** What puts a unit where it stands: its start, its landing, or the march that led it there. */
export type Anchor = { kind: "start" } | { kind: "land" | "march"; step: number };
export interface Standing extends Pose {
  /** Null while the fight itself says where it is, or it is on its way. */
  anchor: Anchor | null;
  /** The last second it still stood where the hand put it; then the hand can move it. */
  last: number | null;
}

/** The unit as it stands at `t`, and what can be taken hold of; null while it is not there. */
export function standing(s: Scene, battle: number, id: string, t: number): Standing | null {
  const b = s.file.battles[battle]!;
  const film = battleFilms(s)[battle]!;
  const u = unitOf(b, id);
  const men = fighters(s, t).filter((q) => q.battle === battle && q.unit.id === id && q.fallen < 0.5);
  if (!u || !men.length) return null;
  const free = b.version !== undefined;
  const piece = pieceOfUnit(s, b, id);
  const h = Math.atan2(men.reduce((a, q) => a + Math.sin(q.h), 0), men.reduce((a, q) => a + Math.cos(q.h), 0));
  const files = Math.min(u.files, men.length);
  const f = ahead(h);
  const { gap, L } = spacing(piece, free);
  const half = ((Math.ceil(men.length / files) - 1) / 2) * gap[0] + 0.56 * L;
  const middle = [men.reduce((a, q) => a + q.x, 0) / men.length, men.reduce((a, q) => a + q.y, 0) / men.length];
  const pose: Pose = { at: [middle[0]! + f[0] * half, middle[1]! + f[1] * half], h, files, blocks: men.length, piece, free };
  const time = (w: string) => timeOf(w, s.beats);
  let anchor: Anchor | null = b.units.some((q) => q.id === id) ? { kind: "start" } : null;
  let last: number | null = null;
  for (const q of film.steps) {
    const at = time(q.at);
    if (at > t || !q.units.includes(id) || q.do === "give" || q.do === "lose" || q.do === "split") continue;
    const step = q.do === "land" || (q.do === "march" && q.to) ? written(b, q) : null;
    if (anchor && step === null) last = at - 0.1;
    anchor = step === null ? null : { kind: q.do as "land" | "march", step };
  }
  // On the way it stands nowhere; while it lands it is taken where it will stand.
  const way = anchor?.kind === "march" ? marchOf(s, battle, anchor.step) : null;
  if (way && t < way.to) return { ...pose, anchor: null, last: way.to + 0.05 };
  if (anchor?.kind === "land") {
    const q = b.steps[anchor.step]!;
    const frame = frameOf(s, b);
    if (q.do === "land" && men.length < u.blocks && t < (film.touched.find((x) => x.unit === id || x.foe === id)?.t ?? Infinity)) return { ...pose, at: frame.here(q.form[q.units.indexOf(id)]!), h: frame.heading(q.facing ?? 0), files: u.files, blocks: u.blocks, anchor, last };
  }
  return { ...pose, anchor, last };
}

/** A march of the file: who goes, from where along which places, when it begins and when they have arrived. */
export interface March {
  step: number;
  units: string[];
  from: number;
  to: number;
  /** Where the middle of their fronts sets off, then the places it goes to, on the stage. */
  points: Pair[];
}
/** How fast a unit's blocks go, in lengths a second, below which it has arrived (as src/scene/deeds.ts). */
const STANDS = 0.12;
const middleOf = (film: Film, ids: readonly string[], t: number): { at: Pair; v: number } | null => {
  const f = film.frames[Math.max(0, Math.min(film.frames.length - 1, Math.round((t - film.from) * 30)))];
  if (!f) return null;
  const n = 9;
  const mine = film.men.filter((m) => ids.includes(m.u.id) && (m.id + 1) * n <= f.length && f[m.id * n + 5]! > 0.02 && f[m.id * n + 6]! === 0);
  if (!mine.length) return null;
  const sum = (k: number) => mine.reduce((a, m) => a + f[m.id * n + k]!, 0) / mine.length;
  return { at: [sum(0), sum(1)], v: sum(7) };
};
export function marchOf(s: Scene, battle: number, step: number): March | null {
  const b = s.file.battles[battle]!;
  const q = b.steps[step];
  if (q?.do !== "march" || !q.to) return null;
  const film = battleFilms(s)[battle]!;
  const from = timeOf(q.at, s.beats);
  const end = film.from + (film.frames.length - 1) / 30;
  // Its next order ends it, or it stands.
  const next = Math.min(end, ...film.steps.filter((x) => ["march", "attack", "flee"].includes(x.do) && x.units.some((u) => q.units.includes(u))).map((x) => timeOf(x.at, s.beats)).filter((x) => x > from + 0.01));
  let to = Math.min(from + 1, next);
  while (to < next && (middleOf(film, q.units, to)?.v ?? 0) > STANDS) to = Math.min(next, to + 0.25);
  const { here } = frameOf(s, b);
  const goal = here(q.to[q.to.length - 1]!);
  // `to` counts from the middle of the fronts; the film knows the middle of the blocks: the way between stays about the same.
  const [p, r] = [middleOf(film, q.units, from), middleOf(film, q.units, to)];
  const start: Pair = p ? p.at : goal;
  const off = p && r && to < next ? Math.hypot(r.at[0] - goal[0], r.at[1] - goal[1]) : 0;
  const first = here(q.to[0]!);
  const d = Math.hypot(first[0] - start[0], first[1] - start[1]) || 1;
  return { step, units: q.units, from, to, points: [[start[0] + ((first[0] - start[0]) / d) * Math.min(off, d / 2), start[1] + ((first[1] - start[1]) / d) * Math.min(off, d / 2)], ...q.to.map(here)] };
}
/** The marches written for a unit, in time order. */
export const marchesOf = (s: Scene, battle: number, id: string): March[] => s.file.battles[battle]!.steps.flatMap((q, i) => (q.do === "march" && q.units.includes(id) ? (marchOf(s, battle, i) ?? []) : []));

/** When the ones on a march come nearest to one of its places, a little before it, so that they go on without slowing down. */
export function passes(s: Scene, battle: number, m: March, point: Pair): number {
  const film = battleFilms(s)[battle]!;
  let best = { d: Infinity, t: m.from };
  for (let t = m.from; t <= m.to; t += 0.1) {
    const p = middleOf(film, m.units, t);
    const d = p ? Math.hypot(p.at[0] - point[0], p.at[1] - point[1]) : Infinity;
    if (d < best.d) best = { d, t };
  }
  return Math.max(m.from + 0.5, best.t - 2.5 / tempo.walk);
}

/** How long a way takes, before it is worked out: its length at the unit's pace, and a second to gather way. */
export function secondsFor(points: readonly Pair[], piece: string, pace: "walk" | "charge" = "walk"): number {
  const metres = points.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0);
  return metres / LENGTH / tempoOf({ piece })[pace] + 1.5;
}

/** A time of the file that a deed hangs on. */
export interface Ref {
  /** The operation layer's path. */
  target: string;
  field: "at" | "until" | "contact";
  second: number;
}
/** Where a deed comes from: what moving its bar changes, and what its two ends do. */
export interface Source {
  /** The step, meeting or end in the file; null when only the fight's version makes it. */
  target: string | null;
  list: "steps" | "meet" | "ends" | null;
  index: number;
  /** Who does it together. */
  units: string[];
  start: Ref | null;
  end: Ref | null;
}
const NEAR = 2;
export function sourceOf(s: Scene, battle: number, id: string, d: Deed): Source {
  const b = s.file.battles[battle]!;
  const path = `battles/${battle}`;
  const time = (w: string) => timeOf(w, s.beats);
  const none: Source = { target: null, list: null, index: -1, units: [id], start: null, end: null };
  const near = (w: string, t: number) => Math.abs(time(w) - t) < NEAR;
  const step = (kinds: BattleStep["do"][], t = d.from): Source | null => {
    const i = b.steps.findIndex((q) => kinds.includes(q.do) && (q.units.includes(id) || (q.do === "split" && q.as.includes(id))) && near(q.at, t));
    if (i < 0) return null;
    const q = b.steps[i]!;
    const start: Ref = { target: `${path}/steps/${i}`, field: "at", second: time(q.at) };
    return { target: start.target, list: "steps", index: i, units: q.units, start, end: q.do === "give" ? { target: start.target, field: "until", second: time(q.until) } : null };
  };
  const breaking = (ids: string[], t: number): Source | null => {
    const i = (b.ends ?? []).findIndex((q) => q.units.some((u) => ids.includes(u)) && near(q.at, t));
    if (i < 0) return null;
    const start: Ref = { target: `${path}/ends/${i}`, field: "at", second: time(b.ends![i]!.at) };
    return { target: start.target, list: "ends", index: i, units: b.ends![i]!.units, start, end: null };
  };
  if (d.do === "march" || d.do === "land") return step([d.do]) ?? breaking([id], d.from) ?? none;
  if (d.do === "give" || d.do === "push") return step(["give"]) ?? none;
  if (d.do === "flee") return step(["flee"]) ?? breaking([id], d.from) ?? none;
  if (d.do === "attack" || d.do === "fight") {
    const own = step(["attack"]);
    const mine = (b.meet ?? []).map((m, i) => ({ m, i, t: time(m.contact) })).filter(({ m, t }) => (m.units.includes(id) || m.on.includes(id)) && t > d.from - NEAR && t < d.to + NEAR).sort((p, q) => p.t - q.t)[0];
    const foes = (b.meet ?? []).flatMap((m) => (m.units.includes(id) ? m.on : m.on.includes(id) ? m.units : []));
    const end = d.do === "fight" ? (breaking([id], d.to) ?? breaking(foes, d.to))?.start ?? null : null;
    if (own) return { ...own, end };
    if (!mine) return { ...none, end };
    const start: Ref = { target: `${path}/meet/${mine.i}`, field: "contact", second: mine.t };
    // A second foe that comes in later does not begin this fight.
    return { target: start.target, list: "meet", index: mine.i, units: mine.m.units, start: d.do === "attack" || Math.abs(mine.t - d.from) < NEAR ? start : null, end };
  }
  return none;
}

/** Units that would stand in one another where the file puts them, as sentences. */
export function crowded(s: Scene): string[] {
  return s.file.battles.flatMap((b) => {
    const frame = frameOf(s, b);
    const poses = b.units.flatMap((u) => {
      const land = b.steps.find((q) => q.do === "land" && q.units.includes(u.id));
      if (u.column || (!u.at && land?.do !== "land")) return [];
      const at = !u.at ? frame.here((land as BattleStep & { do: "land" }).form[land!.units.indexOf(u.id)]!) : Array.isArray(u.at) ? frame.here(u.at) : place(s.route, u.at.place, s.named);
      const facing = u.at ? u.facing : (land as BattleStep & { do: "land" }).facing;
      return [{ id: u.id, when: u.at ? 0 : timeOf(land!.at, s.beats), pose: { at, h: frame.heading(facing ?? 0), files: u.files, blocks: u.blocks, piece: pieceOfUnit(s, b, u.id), free: b.version !== undefined } satisfies Pose }];
    });
    return poses.flatMap((p, i) => poses.slice(i + 1).filter((q) => q.when === p.when && meets(p.pose, q.pose)).map((q) => `battle ${b.id}: ${p.id} and ${q.id} stand in one another: move one of them aside`));
  });
}
/** Do two units' areas cover each other by more than half a block's length? */
function meets(p: Pose, q: Pose): boolean {
  const [a, b] = [sizeOf(p), sizeOf(q)];
  const middle = (x: Pose, z: { deep: number }): Pair => [x.at[0] - (ahead(x.h)[0] * z.deep) / 2, x.at[1] - (ahead(x.h)[1] * z.deep) / 2];
  const [m, n] = [middle(p, a), middle(q, b)];
  return [ahead(p.h), beside(p.h), ahead(q.h), beside(q.h)].every(([x, y]) => {
    const reach = (o: Pose, z: { wide: number; deep: number }) => (z.deep / 2) * Math.abs(ahead(o.h)[0] * x + ahead(o.h)[1] * y) + (z.wide / 2) * Math.abs(beside(o.h)[0] * x + beside(o.h)[1] * y);
    return reach(p, a) + reach(q, b) - Math.abs((n[0] - m[0]) * x + (n[1] - m[1]) * y) > 0.5 * a.L;
  });
}
