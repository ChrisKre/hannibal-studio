/**
 * The operation layer (#297): one set of named, small changes to scene files, shared by the editor and the agent.
 * The editor's mouse makes operations, the agent's studio tools make the same ones, so both always edit the same truth.
 *
 * Pure TypeScript, no Node APIs: an operation is a function from the scene files it touches to new ones, with the
 * list of what changed (path, old value, new value). The same operations on the same files give the same files, byte
 * for byte. Writing, the journal, undo and discard are in journal.ts.
 *
 * A target is a path into a scene file, segments joined by "/": "groups/hanno/keys/2", "camera/0", "places/crossing",
 * "texts/3". In a list, a segment matches an element's `id`, else it is an index from 0.
 *
 * Locks: an object marked `"locked": true` is the owner's hand. An agent's operation that would change it, anything
 * inside it, or remove it, is refused. Lock and unlock are the owner's alone.
 */

import type { Battle, BattleStep, BattleUnit } from "../scene/battle.ts";
import { place, resolve, type RouteFile, type SceneFile, type Script, timeOf, whoAndWhat, type BeatTime, beatTimes, type Pair, type Pos } from "../scene/model.ts";
import { KITS } from "../kits/index.ts";

export type Who = "owner" | "agent";
export const WHO: readonly Who[] = ["owner", "agent"];

/** One key or index on the way into a file. */
export type Seg = string | number;
/** One change to one file: the value at `path` was `old` and is `new` (left out: there was none, or is none). */
export interface Change {
  scene: string;
  path: Seg[];
  old?: unknown;
  new?: unknown;
}

interface Base {
  /** The scene file the operation works on: its id in content/scenes/. */
  scene: string;
}
/** Puts a thing somewhere else: `to` a place, or `by` metres east and north. */
export interface MoveOp extends Base {
  op: "move";
  target: string;
  to?: Pos;
  by?: Pair;
}
/** Changes when a thing starts, ends or how long it takes; `by` shifts all its times (and a group's keys) by seconds. */
export interface RetimeOp extends Base {
  op: "retime";
  target: string;
  at?: string;
  from?: string;
  to?: string;
  /** For a change or a sound cue that lasts until a time of the script. */
  until?: string;
  /** When two units of a battle first touch (battles/N/meet/I). */
  contact?: string;
  seconds?: number;
  by?: number;
}
/** Draws a group as another element of the catalogue, keeping where, when, whose and its evidence. */
export interface ReplaceOp extends Base {
  op: "replace";
  target: string;
  element: string;
  side?: string;
}
/** Sets a key in a keyed list ("camera", "groups/G/keys", "time", ...): merged into the key with the same `at`, else put in time order. */
export interface KeyOp extends Base {
  op: "key";
  target: string;
  key: Record<string, unknown> & { at: string };
}
/** Adds a contact fight (model.ts `Fight`). */
export interface FightOp extends Base {
  op: "fight";
  fight: Record<string, unknown>;
}
/** Adds a volley of arrows (model.ts `Volley`). */
export interface VolleyOp extends Base {
  op: "volley";
  volley: Record<string, unknown>;
}
/**
 * Puts this scene on screen from `from` to `to` (an `on_screen` span, with `why`), and takes that time away from the
 * other scenes of the same script that have spans: a cut to this scene's stage and back.
 */
export interface CutOp extends Base {
  op: "cut-to-stage";
  from: string;
  to: string;
  why: string;
}
export interface LockOp extends Base {
  op: "lock" | "unlock";
  target: string;
}
/** Adds a value to a list ("texts", "groups", "fights", ...), at the end or at `index`. */
export interface AddOp extends Base {
  op: "add";
  target: string;
  value: unknown;
  index?: number;
}
/** Removes the thing at the target from its list or object. */
export interface RemoveOp extends Base {
  op: "remove";
  target: string;
}
/** Sets one field: `target` is the object, `field` the key, `value` the new value (null removes the field). */
export interface SetOp extends Base {
  op: "set";
  target: string;
  field: string;
  value: unknown;
}
/** A new scene file (#300): the agent's first pass from a brief. Refused if the scene exists. */
export interface NewOp extends Base {
  op: "new";
  value: SceneFile;
}
export type Op = NewOp | MoveOp | RetimeOp | ReplaceOp | KeyOp | FightOp | VolleyOp | CutOp | LockOp | AddOp | RemoveOp | SetOp;
export const OPS = ["new", "move", "retime", "replace", "key", "fight", "volley", "cut-to-stage", "lock", "unlock", "add", "remove", "set"] as const;

/** What the operations need besides the files: the script a scene's times count from, the stage's named places, its route. */
export interface Context {
  script(id: string): Script;
  stage?(id: string): Record<string, Pair>;
  route?(stage: string, id: string): RouteFile | null;
}

/** The scene files an operation may read and change, by id. */
export type Files = Record<string, SceneFile>;

export class Refused extends Error {}
/** Refused because the owner locked what the operation would change: the agent's pass skips it and goes on. */
export class Locked extends Refused {}

// ---- Paths ---------------------------------------------------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A target in words to the keys and indexes of the file. */
export function pathOf(file: unknown, target: string): Seg[] {
  const out: Seg[] = [];
  let at: unknown = file;
  for (const seg of target.split("/").filter(Boolean)) {
    if (Array.isArray(at)) {
      let i = at.findIndex((x) => isObj(x) && x.id === seg);
      if (i < 0 && /^\d+$/.test(seg)) i = Number(seg);
      if (i < 0 || i >= at.length) throw new Refused(`"${target}": no "${seg}" in ${out.join("/") || "the file"} (${at.length} entries)`);
      out.push(i);
      at = at[i];
    } else if (isObj(at)) {
      if (!(seg in at)) throw new Refused(`"${target}": no "${seg}" in ${out.join("/") || "the file"}`);
      out.push(seg);
      at = at[seg];
    } else throw new Refused(`"${target}": ${out.join("/")} holds no "${seg}"`);
  }
  return out;
}

export function getAt(file: unknown, path: Seg[]): unknown {
  let at: unknown = file;
  for (const s of path) at = (at as Record<Seg, unknown>)?.[s];
  return at;
}

/** Writes `value` at `path` (undefined: removes it), in place. The path must lead to an existing parent. */
export function setAt(file: unknown, path: Seg[], value: unknown): void {
  if (!path.length) {
    // The file itself, in place: its fields as they were, in their order.
    const f = file as Record<string, unknown>;
    for (const k of Object.keys(f)) delete f[k];
    Object.assign(f, value);
    return;
  }
  const parent = getAt(file, path.slice(0, -1)) as Record<Seg, unknown>;
  const last = path[path.length - 1]!;
  if (value === undefined) {
    if (Array.isArray(parent)) parent.splice(last as number, 1);
    else delete parent[last];
  } else parent[last] = value;
}

const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * What differs from `a` to `b`, as few changes as keep the files' bytes exact: objects with the same keys in the same
 * order and lists of the same length are looked into; anything else changes whole, so that undo gives back the order.
 */
export function diff(scene: string, a: unknown, b: unknown, path: Seg[] = []): Change[] {
  if (same(a, b)) return [];
  if (isObj(a) && isObj(b) && same(Object.keys(a), Object.keys(b))) return Object.keys(a).flatMap((k) => diff(scene, a[k], b[k], [...path, k]));
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.flatMap((x, i) => diff(scene, x, b[i], [...path, i]));
  return [{ scene, path, ...(a === undefined ? {} : { old: clone(a) }), ...(b === undefined ? {} : { new: clone(b) }) }];
}

/** Puts the changes into the files, forwards (`new`) or backwards (`old`, in reverse order). */
export function replay(files: Files, changes: Change[], back = false): void {
  const list = back ? [...changes].reverse() : changes;
  for (const c of list) {
    const v = clone(back ? c.old : c.new);
    // A whole file: made, taken away, or written anew.
    if (!c.path.length) {
      if (v === undefined) delete files[c.scene];
      else files[c.scene] = v as SceneFile;
      continue;
    }
    const f = files[c.scene];
    if (!f) throw new Error(`no scene ${c.scene} to change`);
    setAt(f, c.path, v);
  }
}

/** A scene file as the studio writes it: two spaces, a newline at the end. */
export const fileText = (f: SceneFile) => JSON.stringify(f, null, 2) + "\n";

// ---- Locks ---------------------------------------------------------------------------------------------------------

const lockedInside = (v: unknown): boolean =>
  Array.isArray(v) ? v.some(lockedInside) : isObj(v) ? v.locked === true || Object.values(v).some(lockedInside) : false;

/** The first locked object a change passes through, touches or removes, as a path; undefined if none. */
export function lockedBy(file: unknown, path: Seg[], old: unknown): string | undefined {
  let at: unknown = file;
  for (let i = 0; i <= path.length; i++) {
    if (isObj(at) && at.locked === true) return path.slice(0, i).join("/") || "the file";
    if (i < path.length) at = (at as Record<Seg, unknown>)?.[path[i]!];
  }
  if (lockedInside(old)) return `${path.join("/")} (something inside it)`;
  return undefined;
}

// ---- Times ---------------------------------------------------------------------------------------------------------

const fmt = (v: number) => String(Math.round(v * 1000) / 1000);

/** A time moved by seconds, written the way it was: "beat +1.5" stays a beat with an offset, a number stays a number. */
export function shiftTime(when: string, by: number): string {
  if (/^\s*-?\d+(\.\d+)?\s*$/.test(when)) return fmt(Number(when) + by);
  const m = /^\s*([\w-]+?)(\.end)?\s*(?:([+-])\s*(\d+(?:\.\d+)?))?\s*$/.exec(when);
  if (!m) throw new Refused(`cannot read the time "${when}"`);
  const off = Math.round(((m[3] === "-" ? -1 : 1) * Number(m[4] ?? 0) + by) * 1000) / 1000;
  return `${m[1]}${m[2] ?? ""}${off === 0 ? "" : ` ${off > 0 ? "+" : "-"}${fmt(Math.abs(off))}`}`;
}

/** The lists whose entries are keys in time order, by path in words (`*` any group). */
const KEYED = [/^camera$/, /^time$/, /^realms$/, /^cities$/, /^troops$/, /^moods$/, /^route\/keys$/, /^snow\/keys$/, /^groups\/\d+\/(keys|orders|banks|leader\/keys)$/];
/** The lists a group may leave out until it needs them: an army's marching order, how large its leader stands, when it is over water, on which bank of a river it stands. */
const GROUP_LISTS = /^(groups\/[\w-]+)\/(?:(leader)\/)?(orders|keys|afloat|banks)$/;
function madeForGroup(f: SceneFile, target: string): void {
  const m = GROUP_LISTS.exec(target);
  if (!m || (m[3] === "keys") !== !!m[2]) return;
  const at = getAt(f, pathOf(f, m[2] ? `${m[1]}/${m[2]}` : m[1]!));
  if (isObj(at)) at[m[3]!] ??= [];
}
const isKeyed = (path: Seg[]) => KEYED.some((r) => r.test(path.join("/")));
/** Lists in time order: the keyed ones, and a battle's steps, of which several may begin at once. */
const isTimed = (path: Seg[]) => isKeyed(path) || /^battles\/\d+\/steps$/.test(path.join("/"));

/** Sorts a keyed list by time, stably: keys at the same time keep their order. */
function sortKeys(list: { at: string }[], beats: BeatTime[]): void {
  const timed = list.map((k, i) => ({ k, i, t: timeOf(k.at, beats) }));
  timed.sort((a, b) => a.t - b.t || a.i - b.i);
  list.splice(0, list.length, ...timed.map((x) => x.k));
}

// ---- Places --------------------------------------------------------------------------------------------------------

interface Where {
  route: RouteFile | null;
  named: Record<string, Pair>;
}
function whereOf(f: SceneFile, ctx: Context): Where {
  const named = { ...(ctx.stage?.(f.stage) ?? {}), ...Object.fromEntries(Object.entries(f.places ?? {}).map(([k, v]) => [k, v.at])) };
  return { route: f.route ? (ctx.route?.(f.stage, f.route.id) ?? null) : null, named };
}

/** A place moved by metres, written the way it was where it can be: a named place keeps its name and gets a shift. */
function shiftPos(p: Pos, by: Pair, w: Where): Pos {
  if (Array.isArray(p)) return [p[0] + by[0], p[1] + by[1]];
  if (typeof p === "string") return { place: p, shift: by };
  if ("place" in p) {
    const s = p.shift ?? [0, 0];
    return { place: p.place, shift: [s[0] + by[0], s[1] + by[1]] };
  }
  const q = place(w.route, p, w.named);
  return [q[0] + by[0], q[1] + by[1]];
}
const centre = (ps: Pair[]): Pair => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];

/** Where an intention puts a group (#299): one place, a line of two, or each mark's place. */
type Spot = Pos | { line: [Pos, Pos] } | { points: Pos[] };
function shiftSpot(s: Spot, by: Pair, w: Where): Spot {
  if (isObj(s) && "line" in s) return { ...s, line: s.line.map((p) => shiftPos(p, by, w)) as [Pos, Pos] };
  if (isObj(s) && "points" in s) return { ...s, points: s.points.map((p) => shiftPos(p, by, w)) };
  return shiftPos(s as Pos, by, w);
}
/** The intentions (#299) that drive a group, as plain objects of the file. */
const intentsOf = (f: SceneFile, group: string): Record<string, unknown>[] =>
  (((f as unknown as { intents?: unknown[] }).intents ?? []) as unknown[]).filter((x): x is Record<string, unknown> => isObj(x) && x.group === group);

/**
 * A battle as a whole, a unit where it starts (or lands), or where a march leads: written in metres right and ahead of the
 * battle's middle, so the way over the map is turned into those.
 */
function moveInBattle(f: SceneFile, op: MoveOp, path: Seg[], t: Record<string, unknown>, w: Where): void {
  const b = f.battles![path[1] as number]!;
  if (!op.by) throw new Refused(`move ${op.target}: things of a battle move "by" metres`);
  const by = op.by;
  if (path.length === 2) return void (b.at = shiftPos(b.at, by, w));
  const [e, n] = [Math.sin((b.ahead * Math.PI) / 180), Math.cos((b.ahead * Math.PI) / 180)];
  const over = ([x, y]: Pair): Pair => [Math.round(x + by[0] * n - by[1] * e), Math.round(y + by[0] * e + by[1] * n)];
  if (path[2] === "units" && path.length === 4) {
    const u = t as unknown as BattleUnit;
    if (Array.isArray(u.at)) return void (u.at = over(u.at));
    if (u.at) return void (u.at = { place: shiftPos(u.at.place, by, w) });
    for (const q of b.steps) if (q.do === "land" && q.units.includes(u.id)) q.form[q.units.indexOf(u.id)] = over(q.form[q.units.indexOf(u.id)]!);
    return;
  }
  const q = t as unknown as BattleStep;
  if (path[2] === "steps" && path.length === 4 && q.do === "march" && q.to) return void (q.to[q.to.length - 1] = over(q.to[q.to.length - 1]!));
  throw new Refused(`move ${op.target}: this is not a thing that stands somewhere`);
}

function move(f: SceneFile, op: MoveOp, ctx: Context): void {
  if (!op.to === !op.by) throw new Refused(`move ${op.target}: give "to" (a place) or "by" (metres east and north), one of them`);
  const path = pathOf(f, op.target);
  const t = getAt(f, path) as Record<string, unknown>;
  const w = whereOf(f, ctx);
  // One place of an intention: where it sets off, or one it passes.
  if (path[0] === "intents" && ((path.length === 3 && (path[2] === "start" || path[2] === "at")) || (path.length === 4 && path[2] === "via"))) return void setAt(f, path, op.to ?? shiftSpot(t as unknown as Spot, op.by!, w));
  // One point of the way of a letter or a plan (src/kits/signs/).
  if (path[0] === "signs" && path.length === 4 && path[2] === "way") return void setAt(f, path, op.to ?? shiftPos(t as unknown as Pos, op.by!, w));
  if (!isObj(t)) throw new Refused(`move ${op.target}: not a thing that stands somewhere`);
  const at = (p: Pos) => place(w.route, p, w.named);
  const delta = (from: Pair): Pair => (op.by ? op.by : (() => {
    const to = at(op.to!);
    return [to[0] - from[0], to[1] - from[1]];
  })());
  const top = path[0];
  if (top === "battles") return moveInBattle(f, op, path, t, w);
  if (top === "places") {
    const to = op.by ? [(t.at as Pair)[0] + op.by[0], (t.at as Pair)[1] + op.by[1]] : at(op.to!);
    t.at = [Math.round(to[0]!), Math.round(to[1]!)];
    return;
  }
  // Things with one place.
  for (const k of ["look", "on"] as const) {
    if (k in t) {
      t[k] = op.to && !op.by ? op.to : shiftPos(t[k] as Pos, op.by!, w);
      return;
    }
  }
  if ("screen" in t && op.to) {
    if (!Array.isArray(op.to)) throw new Refused(`move ${op.target}: a caption on the picture moves to a spot 0,0 to 1,1`);
    t.screen = op.to;
    return;
  }
  // An arrow: both ends.
  if ("from" in t && "to" in t && "grow" in t) {
    const d = delta(at(t.from as Pos));
    t.from = shiftPos(t.from as Pos, d, w);
    t.to = shiftPos(t.to as Pos, d, w);
    return;
  }
  // A group's key: its line or points as a whole, or its shift along the route.
  if (top === "groups" && path[2] === "keys" && path.length === 4) {
    if (t.line || t.points) {
      const pts = ((t.points ?? t.line) as Pos[]).map(at);
      const d = delta(centre(pts));
      if (t.line) t.line = (t.line as Pos[]).map((p) => shiftPos(p, d, w));
      if (t.points) t.points = (t.points as Pos[]).map((p) => shiftPos(p, d, w));
      return;
    }
    if (!op.by) throw new Refused(`move ${op.target}: a key along the route moves "by" metres (it becomes its shift)`);
    const s = (t.shift as Pair | undefined) ?? [0, 0];
    t.shift = [s[0] + op.by[0], s[1] + op.by[1]];
    return;
  }
  if (top === "groups" && path.length === 2) {
    // A whole group: every key that places it.
    const g = t as unknown as SceneFile["groups"][number];
    const first = g.keys.find((k) => k.line || k.points);
    if (!first && !op.by) throw new Refused(`move ${op.target}: a group on the route moves "by" metres`);
    const d = first ? delta(centre(((first.points ?? first.line) as Pos[]).map(at))) : op.by!;
    for (const k of g.keys) {
      if (k.line) k.line = k.line.map((p) => shiftPos(p, d, w)) as [Pos, Pos];
      if (k.points) k.points = k.points.map((p) => shiftPos(p, d, w));
      if (k.along && !k.line && !k.points) k.shift = [(k.shift?.[0] ?? 0) + d[0], (k.shift?.[1] ?? 0) + d[1]];
    }
    // Its intentions (#299): every place they name moves with it.
    for (const x of intentsOf(f, g.id)) for (const k of ["start", "at"] as const) if (x[k] !== undefined) x[k] = shiftSpot(x[k] as Spot, d, w);
    for (const x of intentsOf(f, g.id)) if (Array.isArray(x.via)) x.via = (x.via as Spot[]).map((s) => shiftSpot(s, d, w));
    return;
  }
  throw new Refused(`move ${op.target}: this is not a thing that stands somewhere`);
}

// ---- The operations ------------------------------------------------------------------------------------------------

/** An intention's times moved by seconds: its contact and fade, and with `all` its start and end too. */
function shiftIntent(x: Record<string, unknown>, by: number, all: boolean): void {
  for (const k of all ? ["from", "to", "contact"] : ["contact"]) if (typeof x[k] === "string") x[k] = shiftTime(x[k] as string, by);
  const v = x.vanish as { at?: string } | undefined;
  if (isObj(v) && typeof v.at === "string") v.at = shiftTime(v.at, by);
}

function retime(f: SceneFile, op: RetimeOp): void {
  const path = pathOf(f, op.target);
  const t = getAt(f, path) as Record<string, unknown>;
  if (!isObj(t)) throw new Refused(`retime ${op.target}: not a thing with times`);
  // In a meeting "from" is a side, and in a march "to" is a way.
  const fields = path[0] === "battles" && path.length === 4 ? (["at", "until", "contact"] as const) : (["at", "from", "to", "until"] as const);
  let did = false;
  for (const k of fields) {
    if (op[k] !== undefined) {
      if (!(k in t) && !(k === "until" && "at" in t)) throw new Refused(`retime ${op.target}: it has no "${k}"`);
      if (k === "until") delete t.seconds;
      t[k] = op[k];
      did = true;
    }
  }
  if (op.seconds !== undefined) {
    if (!(op.seconds >= 0)) throw new Refused(`retime ${op.target}: seconds are 0 or more`);
    t.seconds = op.seconds;
    delete t.until;
    did = true;
  }
  if (op.by !== undefined) {
    for (const k of fields) if (typeof t[k] === "string" && op[k] === undefined) t[k] = shiftTime(t[k] as string, op.by);
    // An intention (#299): when it meets and when it fades move with it.
    if (path[0] === "intents" && path.length === 2) shiftIntent(t, op.by, false);
    // A battle: everything that happens in it.
    if (path[0] === "battles" && path.length === 2) {
      const b = t as unknown as Battle;
      for (const x of [...b.steps, ...(b.meet ?? []), ...(b.ends ?? [])] as unknown as Record<string, unknown>[]) for (const k of ["at", "until", "contact"]) if (typeof x[k] === "string") x[k] = shiftTime(x[k] as string, op.by);
    }
    // A group: every key and every span afloat moves with it.
    if (path[0] === "groups" && path.length === 2) {
      for (const k of t.keys as { at: string }[]) k.at = shiftTime(k.at, op.by);
      // And its intentions (#299): when they begin, end, meet and fade.
      for (const x of intentsOf(f, t.id as string)) shiftIntent(x, op.by, true);
      for (const a of (t.afloat ?? []) as { from: string; to: string }[]) [a.from, a.to] = [shiftTime(a.from, op.by), shiftTime(a.to, op.by)];
    }
    did = true;
  }
  if (!did) throw new Refused(`retime ${op.target}: give at, from, to, until, contact, seconds or by`);
}

function replace(f: SceneFile, op: ReplaceOp): string[] {
  const path = pathOf(f, op.target);
  if (path[0] !== "groups" || path.length !== 2) throw new Refused(`replace ${op.target}: only a group is drawn as an element (groups/ID)`);
  const g = getAt(f, path) as SceneFile["groups"][number];
  const was = whoAndWhat(g);
  const side = (op.side ?? was.side) as typeof was.side;
  let now;
  try {
    now = whoAndWhat({ ...g, element: op.element, side, ...(was.for ? { for: was.for } : {}) });
  } catch (e) {
    throw new Refused(`replace ${op.target}: ${(e as Error).message}`);
  }
  const dropped: string[] = [];
  // Size and afloat belong to props and to land elements at the water; a counter has no size.
  if (g.size !== undefined && op.element.startsWith("counter.")) dropped.push("size");
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(g)) {
    if (dropped.includes(k)) continue;
    if (k === "element") out.element = now.element;
    else if (k === "side") out.side = now.side;
    else out[k] = v;
  }
  if (!("element" in out)) out.element = now.element;
  if (!("side" in out)) out.side = now.side;
  setAt(f, path, out);
  return dropped;
}

function key(f: SceneFile, op: KeyOp, beats: BeatTime[]): void {
  if (OPTIONAL_LISTS.includes(op.target) && KEYED.some((r) => r.test(op.target)) && !(op.target in f)) (f as unknown as Record<string, unknown[]>)[op.target] = [];
  madeForGroup(f, op.target);
  const path = pathOf(f, op.target);
  const list = getAt(f, path) as { at: string }[];
  if (!Array.isArray(list) || !isKeyed(path)) throw new Refused(`key ${op.target}: not a list of keys (camera, time, realms, cities, troops, moods, route/keys, snow/keys, groups/ID/keys, groups/ID/orders, groups/ID/leader/keys)`);
  if (typeof op.key?.at !== "string") throw new Refused(`key ${op.target}: a key says when ("at")`);
  timeOf(op.key.at, beats);
  const there = list.find((k) => k.at === op.key.at);
  if (there) Object.assign(there, clone(op.key));
  else list.push(clone(op.key));
  sortKeys(list, beats);
}

/** Spans of time a scene is on screen, minus [a, b). */
function cutOut(spans: { from: string; to: string; why: string }[], a: string, b: string, beats: BeatTime[]): { from: string; to: string; why: string }[] {
  const [ta, tb] = [timeOf(a, beats), timeOf(b, beats)];
  return spans.flatMap((s) => {
    const [sf, st] = [timeOf(s.from, beats), timeOf(s.to, beats)];
    if (st <= ta || sf >= tb) return [s];
    const out = [];
    if (sf < ta) out.push({ ...s, to: a });
    if (st > tb) out.push({ ...s, from: b });
    return out;
  });
}

function cut(files: Files, op: CutOp, beats: BeatTime[]): void {
  const f = files[op.scene]!;
  if (!op.why?.trim()) throw new Refused(`cut-to-stage ${op.scene}: say why the picture goes to this stage then`);
  if (timeOf(op.to, beats) <= timeOf(op.from, beats)) throw new Refused(`cut-to-stage ${op.scene}: "to" comes before "from"`);
  const mine = cutOut(f.on_screen ?? [], op.from, op.to, beats);
  mine.push({ from: op.from, to: op.to, why: op.why });
  mine.sort((x, y) => timeOf(x.from, beats) - timeOf(y.from, beats));
  f.on_screen = mine;
  for (const [id, other] of Object.entries(files)) {
    if (id === op.scene || other.script !== f.script || !other.on_screen) continue;
    other.on_screen = cutOut(other.on_screen, op.from, op.to, beats);
  }
}

/** What one operation did: the changes, and anything it had to leave out. */
export interface Applied {
  changes: Change[];
  notes: string[];
}

/** The lists a scene file may leave out until it needs them. */
const OPTIONAL_LISTS = ["signs", "intents", "time", "moods", "falls", "fights", "battles", ...KITS.map((k) => k.list), "realms", "grows", "spotlights", "cities", "troops", "on_screen", "near", "sounds"];

/** The operation itself, on working copies. */
function run(work: Files, g: SceneFile, op: Exclude<Op, NewOp>, who: Who, ctx: Context, beats: BeatTime[], notes: string[]): void {
  switch (op.op) {
    case "move":
      move(g, op, ctx);
      break;
    case "retime": {
      retime(g, op);
      const path = pathOf(g, op.target);
      const parent = path.slice(0, -1);
      if (isTimed(parent)) sortKeys(getAt(g, parent) as { at: string }[], beats);
      if (path[0] === "groups" && path.length === 2) sortKeys((getAt(g, path) as { keys: { at: string }[] }).keys, beats);
      break;
    }
    case "replace": {
      const dropped = replace(g, op);
      if (dropped.length) notes.push(`replace ${op.target}: left out ${dropped.join(", ")}, which ${op.element} does not have`);
      break;
    }
    case "key":
      key(g, op, beats);
      break;
    case "fight":
      (g.fights ??= []).push(clone(op.fight) as never);
      break;
    case "volley":
      (g.volleys ??= []).push(clone(op.volley) as never);
      break;
    case "cut-to-stage":
      cut(work, op, beats);
      break;
    case "lock":
    case "unlock": {
      if (who !== "owner") throw new Refused(`${op.op} ${op.target}: locks are the owner's hand; only the owner locks and unlocks`);
      const path = pathOf(g, op.target);
      const t = getAt(g, path);
      if (!isObj(t)) throw new Refused(`${op.op} ${op.target}: only an object can be locked`);
      if (op.op === "lock") t.locked = true;
      else delete t.locked;
      break;
    }
    case "add": {
      // A list the scene does not have yet is made on the first add.
      if (OPTIONAL_LISTS.includes(op.target) && !(op.target in g)) (g as unknown as Record<string, unknown[]>)[op.target] = [];
      madeForGroup(g, op.target);
      const inBattle = /^battles\/([\w-]+)\/(steps|meet|ends)$/.exec(op.target);
      if (inBattle) (getAt(g, pathOf(g, `battles/${inBattle[1]}`)) as Record<string, unknown>)[inBattle[2]!] ??= [];
      const path = pathOf(g, op.target);
      const list = getAt(g, path);
      if (!Array.isArray(list)) throw new Refused(`add ${op.target}: not a list`);
      if (op.index !== undefined && !(Number.isInteger(op.index) && op.index >= 0 && op.index <= list.length)) throw new Refused(`add ${op.target}: no place ${op.index} in a list of ${list.length}`);
      list.splice(op.index ?? list.length, 0, clone(op.value));
      if (isTimed(path)) sortKeys(list as { at: string }[], beats);
      break;
    }
    case "remove": {
      const path = pathOf(g, op.target);
      if (path.length === 0) throw new Refused("remove: name what to remove, not the file");
      if (path.length === 1 && ["format", "title", "script", "stage", "timing", "camera", "groups", "texts"].includes(String(path[0]))) throw new Refused(`remove ${op.target}: a scene file cannot do without it`);
      setAt(g, path, undefined);
      break;
    }
    case "set": {
      const path = pathOf(g, op.target);
      const t = getAt(g, path);
      if (!isObj(t)) throw new Refused(`set ${op.target}: not an object`);
      if (op.field === "locked") throw new Refused(`set ${op.target}: locks change through lock and unlock`);
      if (op.value === null) delete t[op.field];
      else t[op.field] = clone(op.value);
      break;
    }
  }
}

/** What is locked when something at a path is touched: a place of an intention or a line of a sign is no thing of its own. */
const thingOf = (path: Seg[]): Seg[] => (path[0] === "intents" || path[0] === "signs" ? path.slice(0, 2) : path);

/**
 * The owner's hand wins (#299, scene-editor principle 5): what the owner moves, retimes, replaces, keys, sets or adds
 * is locked, so the agent's next pass leaves it. Lock, unlock, remove and cuts lock nothing.
 */
function lockHand(g: SceneFile, op: Exclude<Op, NewOp>, touched: unknown): void {
  let t: unknown = touched;
  if (op.op === "replace") t = getAt(g, pathOf(g, op.target));
  if (op.op === "key") t = (getAt(g, pathOf(g, op.target)) as { at: string }[]).find((k) => k.at === op.key.at);
  if (op.op === "fight") t = g.fights?.[g.fights.length - 1];
  if (op.op === "volley") t = g.volleys?.[g.volleys.length - 1];
  if (op.op === "add") {
    const list = getAt(g, pathOf(g, op.target)) as unknown[];
    t = [...list].reverse().find((x) => same(x, op.value));
  }
  if (isObj(t)) t.locked = true;
}

/** Checks a scene as the renderer would read it: every time, place, group and reference must hold. */
export function validate(f: SceneFile, ctx: Context): void {
  const w = whereOf(f, ctx);
  if (f.route && !w.route) return void resolve({ ...f, route: undefined }, ctx.script(f.script), null, {}, w.named);
  resolve(f, ctx.script(f.script), w.route, {}, w.named);
}

/**
 * Applies one operation by `who` to the files it names, in place. Throws `Refused` (and changes nothing) if the
 * operation is not allowed or leaves a scene the renderer cannot read.
 */
export function applyOp(files: Files, op: Op, who: Who, ctx: Context, opts: { lockOwner?: boolean } = {}): Applied {
  if (!WHO.includes(who)) throw new Refused(`who is "owner" or "agent", not "${who}"`);
  if (!OPS.includes(op?.op as (typeof OPS)[number])) throw new Refused(`no operation "${(op as { op?: string })?.op}" (${OPS.join(", ")})`);
  if (op.op === "new") {
    if (!/^[a-z0-9-]+$/.test(op.scene ?? "")) throw new Refused(`new: a scene id is lower-case letters, digits and dashes, not "${op.scene}"`);
    if (files[op.scene]) throw new Refused(`new: the scene ${op.scene} exists; change it with operations`);
    const value = clone(op.value);
    if (!isObj(value) || value.format !== 1) throw new Refused(`new ${op.scene}: a scene file has "format": 1`);
    if (lockedInside(value)) throw new Refused(`new ${op.scene}: a new scene holds nothing locked; locks are the owner's`);
    try {
      validate(value, ctx);
    } catch (e) {
      throw new Refused(`new ${op.scene}: the scene would not hold: ${(e as Error).message}`);
    }
    files[op.scene] = value;
    return { changes: [{ scene: op.scene, path: [], new: clone(value) }], notes: [] };
  }
  const f = files[op.scene];
  if (!f) throw new Refused(`${op.op}: no scene "${op.scene}"`);
  const before = clone(files);
  const work = clone(files);
  const g = work[op.scene]!;
  const beats = beatTimes(ctx.script(g.script), g.timing);
  const notes: string[] = [];
  // What the owner's hand touches, found before the operation moves it in its list.
  const touched: unknown = who === "owner" && opts.lockOwner !== false && ["move", "retime", "set"].includes(op.op) ? getAt(g, thingOf(pathOf(g, (op as MoveOp).target))) : undefined;
  // A field of the scene itself (its style of signs) locks nothing: a lock there would be one on everything.
  const whole = touched === g;
  try {
    run(work, g, op, who, ctx, beats, notes);
    if (who === "owner" && opts.lockOwner !== false) lockHand(g, op, whole ? undefined : touched);
  } catch (e) {
    throw e instanceof Refused ? e : new Refused(`${op.op}: ${(e as Error).message}`);
  }
  const changes = Object.keys(work).flatMap((id) => diff(id, before[id], work[id]));
  // `nearer` is the owner's yes to one shot; no agent gives it or words it anew.
  const allowed = (f: SceneFile) => (f.camera ?? []).flatMap((k) => (k.nearer ? [k.nearer] : [])).sort();
  if (who === "agent")
    for (const id of Object.keys(work)) {
      const had = allowed(before[id]!);
      for (const yes of allowed(work[id]!)) {
        const i = had.indexOf(yes);
        if (i < 0) throw new Refused(`${op.op} ${id}: only the owner allows a shot nearer than usual ("nearer")`);
        had.splice(i, 1);
      }
    }
  if (who === "agent")
    for (const c of changes) {
      const by = lockedBy(before[c.scene], c.path, c.old);
      if (by) throw new Locked(`${op.op} ${"target" in op ? op.target : op.scene}: ${c.scene}/${by} is locked by the owner`);
    }
  for (const id of new Set(changes.map((c) => c.scene))) {
    try {
      validate(work[id]!, ctx);
    } catch (e) {
      throw new Refused(`${op.op} ${"target" in op ? op.target : ""}: the scene ${id} would not hold: ${(e as Error).message}`.replace("  ", " "));
    }
  }
  replay(files, changes);
  return { changes, notes };
}

/** Applies operations one after another; if any is refused, none is applied. */
export function applyAll(files: Files, ops: Op[], who: Who, ctx: Context): Applied {
  const work = clone(files);
  const out: Applied = { changes: [], notes: [] };
  ops.forEach((op, i) => {
    try {
      const a = applyOp(work, op, who, ctx);
      out.changes.push(...a.changes);
      out.notes.push(...a.notes);
    } catch (e) {
      if (e instanceof Refused) throw new Refused(`operation ${i + 1} of ${ops.length}: ${e.message}`);
      throw e;
    }
  });
  replay(files, out.changes);
  return out;
}

/** One line for a change, for history and dry runs. */
export function describe(c: Change): string {
  const v = (x: unknown) => (x === undefined ? "(none)" : JSON.stringify(x).slice(0, 80));
  if (!c.path.length) {
    // A whole file: name the fields that came or went or changed, not its first characters.
    const [a, b] = [(c.old ?? {}) as Record<string, unknown>, (c.new ?? {}) as Record<string, unknown>];
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !same(a[k], b[k]));
    return `${c.scene}: ${c.old === undefined ? "a new scene" : c.new === undefined ? "taken away" : keys.join(", ")}`;
  }
  return `${c.scene}/${c.path.join("/")}: ${v(c.old)} → ${v(c.new)}`;
}
