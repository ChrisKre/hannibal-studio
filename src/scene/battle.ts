/**
 * Battles, block by block (#510). A scene says which units stand where and what they do, step by step ("land", "attack",
 * "lose", "flee"); here every block walks to its own place as a heavy body, strikes, gives way, falls and is replaced by
 * the one behind it. A battle is worked out once from its first second, in fixed steps of 1/30 s, so a second always gives
 * the same picture (docs/decisions.md, 27 December: the one exception to "a frame follows from its second alone").
 *
 * All speeds are in data/battle-tempo.json, counted in block lengths. No number of blocks is a number of men, and a fallen
 * block is not a counted loss. While a battle lasts, its blocks stand in for the marks of the groups that fight in it.
 * docs/features/scenes/formats.md describes the file.
 */
import style from "../../data/block-style.json" with { type: "json" };
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type Block, H, type MarkSign, pieceOf, sideOf } from "./blocks.ts";
import type { Footing } from "./block-ground.ts";
import { inRow, level } from "./block-rows.ts";
import { along, type BeatTime, type Group, groupAt, type Lockable, type Pair, place, type Pos, type Scene, timeOf } from "./model.ts";

// ---- The file --------------------------------------------------------------------------------------------------------

/** A unit: whose it is (a group of the scene), how many blocks in how many files, and where it stands when the battle begins. */
export interface BattleUnit {
  id: string;
  group: string;
  /** The kind of unit in data/block-style.json, when it is not the usual one of its side: "block.numidians". */
  piece?: string;
  blocks: number;
  files: number;
  /** The middle of its front rank: a place of the scene, or metres [across to the right, ahead] of the battle's own middle. Not for a unit that lands. */
  at?: Pair | { place: Pos };
  /** Degrees from the battle's `ahead`, clockwise: 0 looks ahead, 180 back. */
  facing?: number;
  /** It begins as a column: the places it came by, from its front back; or true, along the scene's route when it stands on it, else straight behind it. */
  column?: true | Pair[];
}
interface StepOf {
  at: string;
  /** Which units do it. */
  units: string[];
}
export type BattleStep = StepOf &
  (
    | {
        /** Goes from place to place (`to`), or along the scene's route to this fraction of it (`route`), and stays there. */
        do: "march";
        to?: Pair[];
        route?: number;
        pace?: "walk" | "charge";
        facing?: number;
        /** Two files, one block behind the other, each on the way the front came: through a valley, round a bend (#525). */
        column?: true;
      }
    | { /** Goes at its foes and stays on them: the first unit at the first of `on`, and so on; one foe may have several. */ do: "attack"; on: string[]; pace?: "walk" | "charge" }
    | { /** The last ranks turn round and become a unit of their own, to fight behind the first. */ do: "split"; ranks: number; as: string[] }
    | { /** Gives ground (or gains it, below 0) by this many blocks until then; whoever fights it follows. */ do: "give"; lengths: number; until: string }
    | { /** So many blocks of these units fall, one here, one there, until then. */ do: "lose"; blocks: number; until: string }
    | { /** Breaks: each block runs for itself, along the way whose first place is nearest. */ do: "flee"; ways: Pair[][] }
    | { /** Steps ashore from the marks of these groups, one block after the other from each, and forms up at `form`. */ do: "land"; from: string[]; form: Pair[]; facing?: number }
  );
export interface Battle extends Lockable {
  id: string;
  from: string;
  /** The survivors and the fallen stay until then; the end of the scene unless said. */
  until?: string;
  /** The battle's middle, and which way is ahead (degrees from north towards east). */
  at: Pos;
  ahead: number;
  units: BattleUnit[];
  steps: BattleStep[];
  facts?: string[];
  /** What the picture shows that no fact says: how many units, where they stand, who falls. */
  assume: string;
}
export const STEPS = ["march", "attack", "split", "give", "lose", "flee", "land"] as const;

/** Refuses a battle that cannot be worked out, with a sentence that says why. */
export function checkBattles(list: readonly Battle[], groups: readonly Group[], beats: BeatTime[], at: (p: Pos) => Pair): void {
  const ids = new Set<string>();
  for (const b of list) {
    const where = `battle ${b.id}`;
    if (!b.id || ids.has(b.id)) throw new Error(b.id ? `two battles are called "${b.id}"` : "a battle needs an id");
    ids.add(b.id);
    const [from, until] = [timeOf(b.from, beats), b.until === undefined ? Infinity : timeOf(b.until, beats)];
    if (until <= from) throw new Error(`${where}: "until" comes before "from"`);
    if (!b.assume?.trim()) throw new Error(`${where}: say in "assume" what the picture shows that no fact says (how many units, where, who falls)`);
    at(b.at);
    const known = new Set<string>();
    const landed = new Set(b.steps.flatMap((s) => (s.do === "land" ? s.units : [])));
    for (const u of b.units) {
      if (known.has(u.id)) throw new Error(`${where}: two units are called "${u.id}"`);
      known.add(u.id);
      const g = groups.find((q) => q.id === u.group);
      if (!g) throw new Error(`${where}: unit ${u.id} names no group "${u.group}"`);
      if (g.element !== "counter.foot" && g.element !== "counter.horse") throw new Error(`${where}: unit ${u.id}: a ${g.element} does not fight in blocks`);
      if (!(Number.isInteger(u.blocks) && u.blocks > 0 && Number.isInteger(u.files) && u.files > 0)) throw new Error(`${where}: unit ${u.id}: blocks and files are whole numbers above 0`);
      if (u.piece !== undefined && !(u.piece in PIECES)) throw new Error(`${where}: unit ${u.id}: no kind of unit "${u.piece}" in data/block-style.json`);
      if (!u.at === !landed.has(u.id)) throw new Error(`${where}: unit ${u.id} says where it stands (at), or it lands, one of them`);
      if (u.at && !Array.isArray(u.at)) at(u.at.place);
      if (u.column && !u.at) throw new Error(`${where}: unit ${u.id}: a column says where its front stands (at)`);
    }
    let last = from;
    for (const s of b.steps) {
      const what = `${where}: ${s.do} at "${s.at}"`;
      if (!STEPS.includes(s.do)) throw new Error(`${where}: no step "${String(s.do)}" (${STEPS.join(", ")})`);
      const t = timeOf(s.at, beats);
      if (t < last) throw new Error(`${what} comes before the step above it`);
      if (t > until) throw new Error(`${what} comes after the battle's end`);
      last = t;
      if (!s.units?.length) throw new Error(`${what}: name its units`);
      for (const u of s.units) if (!known.has(u)) throw new Error(`${what}: no unit "${u}" yet`);
      if ((s.do === "give" || s.do === "lose") && timeOf(s.until, beats) <= t) throw new Error(`${what}: "until" comes before "at"`);
      if (s.do === "march" && !s.to?.length === (s.route === undefined)) throw new Error(`${what}: say where to (to), or how far along the scene's route (route), one of them`);
      if (s.do === "march" && s.route !== undefined) {
        at({ route: s.route });
        if (s.units.length > 1) throw new Error(`${what}: along the route one unit marches at a time; give each a step of its own`);
      }
      if (s.do === "flee" && !s.ways?.every((w) => w.length)) throw new Error(`${what}: say which ways lead out (ways)`);
      if (s.do === "attack") {
        if (!s.on?.length) throw new Error(`${what}: name its foes (on)`);
        for (const f of s.on) if (!known.has(f)) throw new Error(`${what}: no unit "${f}" yet`);
      }
      if (s.do === "split") {
        if (s.as?.length !== s.units.length) throw new Error(`${what}: name one new unit (as) for each unit`);
        for (const n of s.as) {
          if (known.has(n)) throw new Error(`${what}: two units are called "${n}"`);
          known.add(n);
        }
      }
      if (s.do === "land") {
        if (s.form?.length !== s.units.length) throw new Error(`${what}: say where each unit forms up (form)`);
        for (const g of s.from ?? []) if (!groups.some((q) => q.id === g)) throw new Error(`${what}: no group "${g}"`);
        if (!s.from?.length) throw new Error(`${what}: say which boats (from)`);
      }
    }
  }
}

/** Is a group fighting in a battle at `t`? Then its blocks stand in for its marks. */
export function inBattle(s: Scene, group: string, t: number): boolean {
  return s.file.battles.some((b) => t >= timeOf(b.from, s.beats) && (b.until === undefined || t < timeOf(b.until, s.beats)) && b.units.some((u) => u.group === group));
}

// ---- Working it out ----------------------------------------------------------------------------------------------------

const FPS = 30;
interface Piece {
  block: number[];
  gap: number[];
  mark: string;
  /** Open order: its blocks keep their own distance in a fight too. */
  loose?: number;
}
const PIECES = style.pieces as unknown as Record<string, Piece>;
/** The length everything is counted in: one block of foot, in metres. */
export const LENGTH = PIECES["block.foot"]!.block[0]! * tempo.unit_m;

/** Horse has a tempo of its own: faster, wider turns of the wheel, blows and falls in quicker order (#511). */
const rides = (piece: string) => piece === "block.horse" || piece === "block.numidians";
const tempoOf = (u: { piece: string }) => (rides(u.piece) ? { ...tempo, ...tempo.horse } : { ...tempo, mill: 0.1 });

interface Man {
  id: number;
  u: Unit;
  /** Its file, counted from the left, while it stands in its unit. */
  file: number;
  /** Which block of its group's unit it is. */
  of: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Heading, clockwise from east in radians. */
  h: number;
  born: number;
  died: number;
  /** When it breaks and runs, along which way and how far along it has come. */
  flees: number;
  way: Pair[] | null;
  leg: number;
  walked: number;
  next: number;
  hit: number;
}
interface Unit {
  id: string;
  group: string;
  side: string;
  piece: string;
  L: number;
  gap: Pair;
  files: Man[][];
  /** The middle of the front rank, stage metres, and its heading. */
  x: number;
  y: number;
  h: number;
  path: Pair[];
  pace: number;
  /** The heading it ends its march with. */
  end: number | null;
  /** The unit it goes at, where along that one's front, and since when it touches it. */
  on: { u: Unit; side: number; /** On a column: how far behind its front, and on which side of it. */ flank?: [number, 1 | -1] } | null;
  met: number;
  give: { a: number; b: number; m: number; done: number }[];
  broke: number;
  /** While it marches as a column: the way its front came, the newest place first. */
  trail: Pair[] | null;
  /** How many files it has when it is no column. */
  wide: number;
  /** On the scene's route: how many metres to its right. */
  across: number;
}
/** What a block is at one step: place, heading, way gone, lunge, how much of it is there, how far it has fallen, speed. */
const N = 8;
interface Film {
  from: number;
  men: Man[];
  frames: Float32Array[];
  /** From when to when lines are at each other; null if none ever met. */
  clash: Pair | null;
  /** What went wrong or was never reached, as sentences. */
  problems: string[];
}

const dir = (h: number): Pair => [Math.cos(h), -Math.sin(h)];
const right = (h: number): Pair => [-Math.sin(h), -Math.cos(h)];
const headingTo = (dx: number, dy: number) => Math.atan2(-dy, dx);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** The place `s` metres back along a trail and the heading there; past its end it goes straight on. */
function alongTrail(trail: Pair[], s: number, h: number): { at: Pair; h: number } {
  for (let i = 0; i + 1 < trail.length; i++) {
    const [a, b] = [trail[i]!, trail[i + 1]!];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d < 1e-6) continue;
    h = headingTo(a[0] - b[0], a[1] - b[1]);
    if (s <= d) return { at: [a[0] + ((b[0] - a[0]) * s) / d, a[1] + ((b[1] - a[1]) * s) / d], h };
    s -= d;
  }
  const [end, f] = [trail[trail.length - 1]!, dir(h)];
  return { at: [end[0] - f[0] * s, end[1] - f[1] * s], h };
}
const COLUMN_FILES = 2;
const gentle = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};

function workOut(s: Scene, b: Battle): Film {
  const time = (w: string) => timeOf(w, s.beats);
  const [from, until] = [time(b.from), b.until === undefined ? s.seconds : time(b.until)];
  const o = place(s.route, b.at, s.named);
  const ahead = ((b.ahead - 90) * Math.PI) / 180;
  const [A, D] = [right(ahead), dir(ahead)];
  const here = ([a, d]: Pair): Pair => [o[0] + a * A[0] + d * D[0], o[1] + a * A[1] + d * D[1]];
  const facing = (deg: number | undefined) => ahead + ((deg ?? 0) * Math.PI) / 180;
  const L = LENGTH;
  const men: Man[] = [];
  const problems: string[] = [];
  /** Which side of the route is the higher one at a fraction of it: 1 the right, looking along it, -1 the left. */
  const higher = (f: number) => {
    const { high } = along(s.route!, f);
    const [p, q] = [along(s.route!, f - 0.005), along(s.route!, f + 0.005)];
    return (q.y - p.y) * high[0] - (q.x - p.x) * high[1] >= 0 ? 1 : -1;
  };
  /**
   * The scene's route from one fraction of it to another, a place every 10 m, without the first; `side` metres to its
   * right all the way, evened out over 60 m each way so that a column beside it does not zigzag with it.
   */
  const routeWay = (a: number, b: number, side: number): Pair[] => {
    const n = Math.max(1, Math.ceil((Math.abs(b - a) * s.route!.length) / 10));
    const e = 60 / s.route!.length;
    return Array.from({ length: n }, (_, i) => {
      const f = a + ((b - a) * (i + 1)) / n;
      const [o, p, q] = [along(s.route!, f), along(s.route!, f - e), along(s.route!, f + e)];
      const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      return [o.x + ((q.y - p.y) / l) * side, o.y - ((q.x - p.x) / l) * side];
    });
  };
  /** The fraction of the route nearest a place. */
  const onRoute = ([x, y]: Pair) => {
    const p = s.route!.points.reduce((a, q) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? q : a));
    return p[3] / s.route!.length;
  };
  /** Who has been at a foe. */
  const reached = new Set<string>();
  const units = new Map<string, Unit>();
  const each = (ids: string[]) => ids.map((id) => units.get(id)!);
  const add = (u: Unit, file: number, at: Pair, h: number, born: number): Man => {
    const m: Man = { id: men.length, u, file, of: `${u.group}/${[...units.values()].filter((q) => q.group === u.group).indexOf(u)}`, x: at[0], y: at[1], vx: 0, vy: 0, h, born, died: Infinity, flees: Infinity, way: null, leg: 0, walked: 0, next: 0, hit: -99 };
    men.push(m);
    return m;
  };
  /** The column's place and heading `s` metres behind its front; round a bend it turns over a block and a half each way. */
  const inColumn = (u: Unit, s: number) => {
    const [a, b] = [alongTrail(u.trail!, Math.max(0, s - 1.5 * u.L), u.h), alongTrail(u.trail!, s + 1.5 * u.L, u.h)];
    return { at: alongTrail(u.trail!, s, u.h).at, h: headingTo(a.at[0] - b.at[0], a.at[1] - b.at[1]) };
  };
  /** Deals a unit's blocks to so many files anew, rank by rank, the left ones to the left. */
  const refile = (u: Unit, n: number) => {
    if (u.files.length === n) return;
    const deep = Math.max(0, ...u.files.map((f) => f.length));
    const all = Array.from({ length: deep }, (_, r) => u.files.flatMap((f) => f[r] ?? [])).flat();
    u.files = Array.from({ length: n }, () => []);
    for (let i = 0; i < all.length; i += n)
      all.slice(i, i + n).sort((p, q) => p.file - q.file || p.id - q.id).forEach((m, f) => u.files[f]!.push(m));
    u.files.forEach((l, f) => l.forEach((m) => (m.file = f)));
  };
  const line = (u: Unit) => {
    u.trail = null;
    refile(u, u.wide);
  };
  /** Where the block at this rank and file of a unit belongs. */
  const slot = (u: Unit, rank: number, file: number): Pair => {
    if (u.trail) {
      const c = inColumn(u, rank * u.gap[0] + 0.56 * u.L);
      const [r, side] = [right(c.h), (file - (u.files.length - 1) / 2) * u.gap[1]];
      return [c.at[0] + r[0] * side, c.at[1] + r[1] * side];
    }
    const [f, r] = [dir(u.h), right(u.h)];
    const [back, side] = [rank * u.gap[0] + 0.56 * u.L, (file - (u.files.length - 1) / 2) * u.gap[1]];
    return [u.x - f[0] * back + r[0] * side, u.y - f[1] * back + r[1] * side];
  };
  for (const g of b.units) {
    const group = s.file.groups.find((q) => q.id === g.group)!;
    const piece = g.piece ?? pieceOf(group.element!, group.side!);
    // In a fight the lines close up to the foot's distance, whatever the unit's own is.
    const p = PIECES[piece]!;
    const size = p.block[0]! * tempo.unit_m;
    const at = !g.at ? o : Array.isArray(g.at) ? here(g.at) : place(s.route, g.at.place, s.named);
    const on = g.at && !Array.isArray(g.at) && typeof g.at.place === "object" && "route" in g.at.place ? g.at.place : null;
    const u: Unit = { id: g.id, group: g.group, side: group.side!, piece, L: size, gap: rides(piece) && p.loose ? [0.95 * p.gap[0]! * tempo.unit_m, 0.9 * p.gap[1]! * tempo.unit_m] : [1.12 * size, 1.12 * p.block[1]! * tempo.unit_m], files: Array.from({ length: g.files }, () => []), x: at[0], y: at[1], h: facing(g.facing), path: [], pace: tempoOf({ piece }).walk, end: null, on: null, met: Infinity, give: [], broke: Infinity, trail: null, wide: g.files, across: on?.across ? on.across * higher(on.route) : 0 };
    units.set(g.id, u);
    if (g.column) {
      u.trail = [at, ...(Array.isArray(g.column) ? g.column.map(here) : on ? routeWay(on.route, 0, u.across) : [])];
      u.h = alongTrail(u.trail, 0, u.h).h;
      u.files = Array.from({ length: COLUMN_FILES }, () => []);
    }
    const F = u.files.length;
    if (g.at)
      for (let i = 0; i < g.blocks; i++) {
        const rank = Math.floor(i / F);
        u.files[i % F]!.push(add(u, i % F, slot(u, rank, i % F), u.trail ? inColumn(u, rank * u.gap[0]).h : u.h, -Infinity));
      }
  }
  const steps = b.steps.map((q) => ({ q, t: time(q.at) }));
  /** Who falls when: [second, one of these units]. */
  const deaths: { t: number; units: Unit[] }[] = [];
  const landings: { t: number; group: string; mark: number; want: { u: Unit; rank: number; file: number }[] }[] = [];

  const begin = (q: BattleStep, t: number) => {
    const us = each(q.units);
    if (q.do === "march") {
      // Several units keep their places to each other: the way is their middle's.
      const mid = us.reduce((a, v) => [a[0] + v.x / us.length, a[1] + v.y / us.length] as Pair, [0, 0] as Pair);
      us.forEach((u) => {
        const off: Pair = us.length > 1 ? [u.x - mid[0], u.y - mid[1]] : [0, 0];
        u.path = q.to ? q.to.map(here).map(([x, y]) => [x + off[0], y + off[1]]) : routeWay(onRoute([u.x, u.y]), q.route!, u.across);
        if (!q.column) line(u);
        else if (!u.trail) {
          u.trail = [[u.x, u.y]];
          refile(u, COLUMN_FILES);
        }
        [u.pace, u.on, u.met, u.end] = [tempoOf(u)[q.pace ?? "walk"], null, Infinity, q.facing === undefined ? null : facing(q.facing)];
      });
    } else if (q.do === "attack") {
      const foes = each(q.on);
      us.forEach(line);
      us.forEach((u, i) => {
        const foe = foes[Math.min(foes.length - 1, us.length > foes.length ? Math.floor((i * foes.length) / us.length) : i)]!;
        // Several units on one foe stand side by side before it.
        const same = us.filter((_, k) => (us.length > foes.length ? Math.floor((k * foes.length) / us.length) : k) === foes.indexOf(foe));
        const k = same.indexOf(u);
        const wide = u.files.length * u.gap[1];
        // A column is struck where it is nearest, from the side the attacker comes from, each attacker at a stretch of its own.
        let flank: [number, 1 | -1] | undefined;
        if (foe.trail) {
          const long = Math.max(...foe.files.map((f) => f.length)) * foe.gap[0];
          const far = (d: number) => {
            const { at } = inColumn(foe, d);
            return Math.hypot(at[0] - u.x, at[1] - u.y);
          };
          const sideAt = (d: number): 1 | -1 => {
            const c = inColumn(foe, d);
            const r = right(c.h);
            return (u.x - c.at[0]) * r[0] + (u.y - c.at[1]) * r[1] >= 0 ? 1 : -1;
          };
          const taken = [...units.values()].filter((v) => v !== u && v.on?.u === foe && v.on.flank).map((v) => ({ at: v.on!.flank!, half: (v.files.length * v.gap[1]) / 2 }));
          const all = Array.from({ length: 41 }, (_, j) => (long * j) / 40);
          const free = all.filter((d) => taken.every((v) => v.at[1] !== sideAt(d) || Math.abs(v.at[0] - d) > v.half + wide / 2));
          const s = (free.length ? free : all).reduce((a, d) => (far(d) < far(a) ? d : a));
          flank = [s, sideAt(s)];
        }
        [u.on, u.met, u.path, u.pace] = [{ u: foe, side: !flank && same.length > 1 ? (k - (same.length - 1) / 2) * wide * 1.08 : 0, ...(flank ? { flank } : {}) }, Infinity, [], tempoOf(u)[q.pace ?? "walk"]];
      });
    } else if (q.do === "split") {
      us.forEach(line);
      us.forEach((u, i) => {
        const deep = Math.max(...u.files.map((f) => f.length));
        const keep = Math.max(1, deep - q.ranks);
        const back = dir(u.h);
        const v: Unit = { ...u, id: q.as[i]!, x: u.x - back[0] * deep * u.gap[0], y: u.y - back[1] * deep * u.gap[0], h: u.h + Math.PI, path: [], on: null, met: Infinity, give: [], files: u.files.map(() => []) };
        const F = u.files.length;
        u.files.forEach((file, f) => {
          for (const m of file.splice(keep).reverse()) {
            [m.u, m.file] = [v, F - 1 - f];
            v.files[F - 1 - f]!.push(m);
          }
        });
        units.set(v.id, v);
      });
    } else if (q.do === "give") for (const u of us) line(u), u.give.push({ a: t, b: time(q.until), m: q.lengths * L, done: 0 });
    else if (q.do === "lose") {
      const span = time(q.until) - t;
      // One here, one there, not at an even beat.
      for (let i = 0; i < q.blocks; i++) deaths.push({ t: t + (span * (i + 0.15 + 0.7 * H(i, q.units.length + 5))) / q.blocks, units: us });
      deaths.sort((p, r) => p.t - r.t);
    } else if (q.do === "flee") {
      for (const u of us) {
        [u.broke, u.on, u.path, u.give] = [t, null, [], []];
        for (const m of u.files.flat()) {
          if (m.died < Infinity) continue;
          const ways = q.ways.map((w) => w.map(here));
          m.way = ways.reduce((p, w) => (Math.hypot(w[0]![0] - m.x, w[0]![1] - m.y) < Math.hypot(p[0]![0] - m.x, p[0]![1] - m.y) ? w : p)).map(([x, y], k) => [x + (H(m.id, 11 + k) - 0.5) * 5 * L, y + (H(m.id, 31 + k) - 0.5) * 5 * L]);
          m.flees = t + (rides(u.piece) ? 1.2 : 2.6) * H(m.id, 8);
        }
      }
    } else if (q.do === "land") {
      const want = us.flatMap((u, i) => {
        [[u.x, u.y], u.h] = [here(q.form[i]!), facing(q.facing)];
        const F = u.files.length;
        return Array.from({ length: b.units.find((g) => g.id === u.id)!.blocks }, (_, k) => ({ u, rank: Math.floor(k / F), file: k % F }));
      });
      const boats = q.from.flatMap((id) => {
        const g = s.file.groups.find((x) => x.id === id)!;
        return Array.from({ length: g.count }, (_, mark) => {
          // It has landed once it lies still.
          let at = t;
          for (; at < until; at += 0.1) {
            const [p, r] = [groupAt(s, g, at)[mark], groupAt(s, g, at + 0.1)[mark]];
            if (p && r && Math.hypot(p.x - r.x, p.y - r.y) < 0.05 * L * 0.1) break;
          }
          return { group: id, mark, at };
        });
      });
      for (let k = 0; k * boats.length < want.length; k++) for (const v of boats) landings.push({ t: v.at + tempo.land.after + k * tempo.land.every, group: v.group, mark: v.mark, want });
      landings.sort((p, r) => p.t - r.t);
    }
  };

  let clash: Pair | null = null;
  const frames: Float32Array[] = [];
  const last = Math.ceil((until - from) * FPS);
  for (let k = 0; k <= last + 1; k++) {
    const t = from + k / FPS;
    const dt = 1 / FPS;
    while (steps.length && steps[0]!.t <= t + 1e-6) begin(steps.shift()!.q, t);
    // Whoever steps ashore takes the place nearest to him, the front ones first.
    while (landings.length && landings[0]!.t <= t) {
      const l = landings.shift()!;
      if (!l.want.length) continue;
      const p = groupAt(s, s.file.groups.find((g) => g.id === l.group)!, t)[l.mark];
      if (!p) continue;
      const far = (w: (typeof l.want)[number]) => {
        const at = slot(w.u, 0, w.file);
        return Math.hypot(at[0] - p.x, at[1] - p.y) + w.rank * 1.9 * L;
      };
      l.want.sort((a, c) => far(a) - far(c));
      const w = l.want.shift()!;
      const m = add(w.u, w.file, [p.x, p.y], w.u.h, t);
      w.u.files[w.file]!.push(m);
    }
    // The dead: whoever stands in front falls, not twice in a row at the same place.
    while (deaths.length && deaths[0]!.t <= t) {
      const { units: us } = deaths.shift()!;
      const later = () => us.some((u) => u.broke === Infinity) && (deaths.push({ t: t + 0.25, units: us }), deaths.sort((p, q) => p.t - q.t));
      // Whoever has a foe before him falls first: in a wide line the ends may have none.
      const faced = (m: Man) => men.some((q) => q.u.side !== m.u.side && q.died === Infinity && q.born <= t && Math.hypot(q.x - m.x, q.y - m.y) < (m.u.trail ? 1.7 : 2.4) * L);
      const front = us.flatMap((u) => (u.trail ? u.files.flatMap((f) => f.map((m) => [m])) : u.files).filter((f) => f.length && f[0]!.died === Infinity && f[0]!.born <= t && t - f[0]!.hit > 1.6).map((f) => ({ m: f[0]!, n: f.length + 1.4 * H(f[0]!.id, k) - (faced(f[0]!) ? 0 : 99) })));
      // (In a column every block is a front.) Everyone in front has just struck: it falls a moment later.
      if (!front.length) {
        later();
        continue;
      }
      const m = front.reduce((p, q) => (q.n > p.n ? q : p)).m;
      m.died = t;
      m.vx = m.vy = 0;
      // The blow that fells it.
      const foe = men.filter((q) => q.u.side !== m.u.side && q.died === Infinity && q.born <= t).reduce<Man | null>((p, q) => (!p || Math.hypot(q.x - m.x, q.y - m.y) < Math.hypot(p.x - m.x, p.y - m.y) ? q : p), null);
      if (foe && Math.hypot(foe.x - m.x, foe.y - m.y) < 2.4 * L) foe.hit = foe.next = t - tempo.strike.out;
      else problems.push(`a block of ${m.u.id} falls at ${t.toFixed(1)} s with no foe before it: the lines have not met yet; begin the losses later, or the attack earlier`);
    }
    for (const u of units.values()) {
      // The one behind steps up; a file that runs dry gets the last of the longest.
      for (const f of u.files) for (let i = f.length - 1; i >= 0; i--) if (t - f[i]!.died > tempoOf(u).fall.step_up_after) f.splice(i, 1);
      if (k % 15 === 0 && u.broke === Infinity) {
        const long = u.files.reduce((p, q) => (q.length > p.length ? q : p));
        const short = u.files.reduce((p, q) => (q.length < p.length ? q : p));
        if (long.length - short.length >= 2 && !landings.length) {
          const m = long.pop()!;
          m.file = u.files.indexOf(short);
          short.push(m);
        }
      }
      // The unit's own way: its front goes, and the blocks follow it.
      for (const g of u.give) {
        const now = g.m * gentle((t - g.a) / (g.b - g.a));
        const f = dir(u.h);
        [u.x, u.y, g.done] = [u.x - f[0] * (now - g.done), u.y - f[1] * (now - g.done), now];
      }
      const turn = (to: number, hold = false) => {
        // It wheels no faster than its outer file can walk.
        const most = ((hold ? tempoOf(u).walk : u.pace) * L) / Math.max(L, (u.files.length / 2) * u.gap[1]);
        const d = wrap(to - u.h);
        u.h += Math.sign(d) * Math.min(Math.abs(d), most * dt);
      };
      const go = (to: Pair, pace: number): number => {
        const [dx, dy] = [to[0] - u.x, to[1] - u.y];
        const d = Math.hypot(dx, dy);
        const step = Math.min(d, pace * L * dt);
        if (d > 1e-6) (u.x += (dx / d) * step), (u.y += (dy / d) * step);
        return d - step;
      };
      if (u.on) {
        const foe = u.on.u;
        // Its foe's front; on a column the flank it goes at.
        let [fx, fy, fh] = [foe.x, foe.y, foe.h];
        if (u.on.flank && foe.trail) {
          const c = inColumn(foe, u.on.flank[0]);
          const [q, out] = [right(c.h), u.on.flank[1] * (((foe.files.length - 1) / 2) * foe.gap[1] + 0.5 * foe.L)];
          [fx, fy, fh] = [c.at[0] + q[0] * out, c.at[1] + q[1] * out, c.h + (u.on.flank[1] * Math.PI) / 2];
        }
        const [f, r] = [dir(fh), right(fh)];
        const gap = tempoOf(u).gap * L;
        const to: Pair = [fx + f[0] * gap + r[0] * u.on.side, fy + f[1] * gap + r[1] * u.on.side];
        const d = Math.hypot(to[0] - u.x, to[1] - u.y);
        // From far off it looks where it goes; near its foe it squares up to him.
        turn(d > 7 * L ? headingTo(to[0] - u.x, to[1] - u.y) : fh + Math.PI);
        if (go(to, u.met < Infinity ? tempoOf(u).walk : u.pace) < 0.1 * L && u.met === Infinity) (u.met = t), reached.add(u.id);
        if (foe.broke < Infinity) u.on = null;
      } else if (u.trail) {
        // The front goes from place to place without a halt; whoever is behind treads where it trod.
        for (let left = u.pace * L * dt; left > 0 && u.path.length; ) {
          const to = u.path[0]!;
          const d = Math.hypot(to[0] - u.x, to[1] - u.y);
          if (d <= left) u.path.shift(), ([u.x, u.y] = to), (left -= d);
          else (u.x += ((to[0] - u.x) * left) / d), (u.y += ((to[1] - u.y) * left) / d), (left = 0);
          const [now, before] = [u.trail[0]!, u.trail[1]];
          if (before && Math.hypot(now[0] - before[0], now[1] - before[1]) < 0.2 * L) u.trail[0] = [u.x, u.y];
          else u.trail.unshift([u.x, u.y]);
        }
        u.h = inColumn(u, 0).h;
      } else if (u.path.length) {
        const to = u.path[0]!;
        const d = Math.hypot(to[0] - u.x, to[1] - u.y);
        if (d > 2 * L) turn(headingTo(to[0] - u.x, to[1] - u.y));
        else if (u.path.length === 1 && u.end !== null) turn(u.end, true);
        if (go(to, u.pace) < 1) u.path.shift();
      } else if (u.end !== null) turn(u.end, true);
    }
    const up: Man[] = [];
    for (const u of units.values())
      u.files.forEach((file, f) =>
        file.forEach((m, i) => {
          if (m.died < Infinity) return;
          up.push(m);
          // Nobody stands like a stone: he drifts a little about his place; the Gauls keep less in step.
          // While a unit waits it keeps its rows; the drift grows once it is in a fight.
          const calm = u.on || u.met < Infinity ? 1 : 0.35;
          const wild = (u.piece === "block.gauls" ? 1 : 0.3) * calm;
          const pace = tempoOf(u);
          let [tx, ty] = slot(u, i, f);
          // Horse at its foe never stands: it wheels in and out of the line.
          const [mill, beat] = rides(u.piece) && u.met < Infinity && u.on ? [pace.mill, 2.6] : [0.1 * calm, 1];
          tx += L * (mill * Math.sin(t * 0.55 * beat + 6 * H(m.id, 1)) + (H(m.id, 2) - 0.5) * 0.34 * wild);
          ty += L * (mill * Math.sin(t * 0.47 * beat + 6 * H(m.id, 6)) + (H(m.id, 3) - 0.5) * 0.34 * wild);
          let most = Math.max(pace.walk, u.on || u.path.length ? u.pace : 0) * 1.18;
          let hd = u.trail ? inColumn(u, i * u.gap[0]).h : u.h;
          // In a column whoever has a foe beside him turns to him.
          if (u.trail) {
            const foe = men.reduce<Man | null>((p, q) => (q.u.side !== u.side && q.died === Infinity && q.born <= t && Math.hypot(q.x - m.x, q.y - m.y) < Math.min(2.2 * L, p ? Math.hypot(p.x - m.x, p.y - m.y) : Infinity) ? q : p), null);
            if (foe) hd = headingTo(foe.x - m.x, foe.y - m.y);
          }
          if (t >= m.flees && m.way) {
            let to = m.way[m.leg]!;
            if (Math.hypot(to[0] - m.x, to[1] - m.y) < 1.5 * L && m.leg < m.way.length - 1) to = m.way[++m.leg]!;
            [tx, ty] = to;
            most = pace.flee * (0.85 + 0.3 * H(m.id, 13));
          }
          const [ex, ey] = [tx - m.x, ty - m.y];
          const e = Math.hypot(ex, ey);
          // A heavy body: it gathers way and comes to rest, never at once.
          const want = Math.min(most * L, e * pace.weight);
          const ease = 1 - Math.exp(-dt * 3.2);
          m.vx += ((e > 0.01 ? (ex / e) * want : 0) - m.vx) * ease;
          m.vy += ((e > 0.01 ? (ey / e) * want : 0) - m.vy) * ease;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          const v = Math.hypot(m.vx, m.vy);
          m.walked += v * dt;
          // He looks where he goes only on a longer way; a step back into line he takes facing the foe.
          if ((e > 1.2 * L && v > 0.3 * L && !(u.met < Infinity && u.on)) || t >= m.flees) hd = headingTo(m.vx, m.vy);
          const dh = wrap(hd - m.h);
          m.h += Math.sign(dh) * Math.min(Math.abs(dh) * 0.12, ((pace.turn * Math.PI) / 180) * dt);
        }),
      );
    // Room for each.
    up.sort((p, q) => p.x - q.x || p.id - q.id);
    const widest = Math.max(L, ...[...units.values()].map((u) => u.L));
    for (let round = 0; round < 3; round++)
      for (let i = 0; i < up.length; i++)
        for (let j = i + 1; j < up.length && up[j]!.x - up[i]!.x < 1.1 * widest; j++) {
          const [p, q] = [up[i]!, up[j]!];
          const [dx, dy] = [q.x - p.x, q.y - p.y];
          const r = Math.hypot(dx, dy);
          const want = (1.04 * (p.u.L + q.u.L)) / 2;
          // Horse of one unit ride closer beside each other than they are long.
          if (r >= (p.u === q.u ? Math.min(want, 0.95 * Math.min(p.u.gap[0], p.u.gap[1])) : want)) continue;
          const by = ((want - r) * 0.22) / (r + 0.2 * L);
          (p.x -= dx * by), (p.y -= dy * by), (q.x += dx * by), (q.y += dy * by);
        }
    // Blows: whoever has a foe before him strikes, each at his own slow beat; the one struck is shaken.
    for (const m of up) {
      if (t < m.next || t >= m.flees) continue;
      const foe = up.find((q) => q.u.side !== m.u.side && Math.hypot(q.x - m.x, q.y - m.y) < 0.75 * L + (m.u.L + q.u.L) / 2);
      if (foe) {
        m.hit = t;
        const [lo, hi] = tempoOf(m.u).strike.every as Pair;
        m.next = t + lo + (hi - lo) * H(m.id, k);
        foe.vx += ((foe.x - m.x) / L) * 5;
        foe.vy += ((foe.y - m.y) / L) * 5;
      } else m.next = t + 0.4 * H(m.id, k);
    }
    if ([...units.values()].some((u) => u.on && u.met <= t)) clash = [clash?.[0] ?? t, t];
    const x = new Float32Array(men.length * N);
    for (const m of men) {
      const a = t - m.hit;
      const { out, back } = tempo.strike;
      const lunge = a < 0 ? 0 : a < out ? Math.sin((a / out) * (Math.PI / 2)) ** 2 : a < out + back ? Math.cos(((a - out) / back) * (Math.PI / 2)) ** 2 : 0;
      const gone = Math.min(1, Math.max(0, (t - m.flees - tempo.gone.after) / tempo.gone.seconds));
      x.set([m.x, m.y, m.h, m.walked, lunge, Math.min(1, (t - m.born) / 0.5) * (1 - gone), Math.min(1, Math.max(0, (t - m.died) / tempoOf(m.u).fall.seconds)), Math.hypot(m.vx, m.vy) / L], m.id * N);
    }
    frames.push(x);
  }
  for (const q of b.steps) if (q.do === "attack") for (const id of q.units) if (!reached.has(id)) problems.push(`${id} never reaches its foe: begin its attack earlier, or let it start nearer`);
  return { from, men, frames, clash, problems };
}

/** Worked out once for each battle as it stands: the editor resolves a scene again after every change, most of which leave its battles alone. */
const films = new Map<string, Film>();
const kept = new WeakMap<Scene, Film[]>();
export function battleFilms(s: Scene): Film[] {
  const known = kept.get(s);
  if (known) return known;
  const all = s.file.battles.map((b) => {
    const boats = new Set(b.steps.flatMap((q) => (q.do === "land" ? q.from : [])));
    const key = JSON.stringify([b, s.beats.map((x) => [x.id, x.start, x.end, x.planned]), s.seconds, s.named, s.file.groups.filter((g) => boats.has(g.id) || b.units.some((u) => u.group === g.id)).map((g) => [g.id, g.element, g.side, g.count, boats.has(g.id) ? g.keys : 0])]);
    let film = films.get(key);
    if (!film) {
      film = workOut(s, b);
      if (films.size > 7) films.delete(films.keys().next().value!);
      films.set(key, film);
    }
    return film;
  });
  kept.set(s, all);
  return all;
}

/** Every block of a scene's battles at `t`, before it is raised onto the ground. */
export interface Fighter {
  battle: number;
  of: string;
  id: number;
  unit: Man["u"];
  x: number;
  y: number;
  h: number;
  walked: number;
  lunge: number;
  shown: number;
  fallen: number;
  speed: number;
  /** Seconds since it stepped ashore; endless for one that was there from the start. */
  since: number;
}
export function fighters(s: Scene, t: number): Fighter[] {
  const out: Fighter[] = [];
  battleFilms(s).forEach((film, battle) => {
    const f = (t - film.from) * FPS;
    if (f < 0 || f > film.frames.length - 1) return;
    const i = Math.min(film.frames.length - 2, Math.floor(f));
    const [p, q, u] = [film.frames[i]!, film.frames[i + 1]!, f - i];
    for (const m of film.men) {
      if (m.id * N >= p.length) continue;
      const g = (j: number) => p[m.id * N + j]! + (q[m.id * N + j]! - p[m.id * N + j]!) * u;
      if (g(5) < 0.02) continue;
      out.push({ battle, of: m.of, id: m.id, unit: m.u, x: g(0), y: g(1), h: g(2), walked: g(3), lunge: g(4), shown: g(5), fallen: g(6), speed: g(7), since: t - m.born });
    }
  });
  const b = s.file.battles;
  return out.filter((q) => b[q.battle]!.until === undefined || t < timeOf(b[q.battle]!.until!, s.beats));
}

/** The middle of each group's standing blocks in one battle, for the evidence lens. */
export function middles(s: Scene, battle: number, t: number): Pair[] {
  const by = new Map<string, Fighter[]>();
  for (const q of fighters(s, t)) if (q.battle === battle && q.fallen === 0) (by.get(q.of) ?? by.set(q.of, []).get(q.of)!).push(q);
  return [...by.values()].map((l) => [l.reduce((a, q) => a + q.x, 0) / l.length, l.reduce((a, q) => a + q.y, 0) / l.length]);
}

/** The battles of a scene as the renderer's blocks. */
export function battleBlocks(s: Scene, on: Footing, t: number): Block[] {
  if (!s.file.battles.length) return [];
  const [K, L] = [tempo.unit_m, LENGTH];
  return fighters(s, t).map((q) => {
    const p = PIECES[q.unit.piece]!;
    const horse = rides(q.unit.piece);
    const reach = q.lunge * tempo.strike.reach * L;
    const x = q.x + Math.cos(q.h) * reach;
    const y = inRow(on, x, q.y - Math.sin(q.h) * reach, L);
    // It steps as far as it goes, one step a block's length; who stands, stands, and only shifts his weight.
    const step = (q.walked / q.unit.L + H(q.id, 4)) * Math.PI;
    const go = Math.min(1, q.speed / 0.35);
    // It falls: tips away from the blow, faster and faster, and lies flat and dark where it fell.
    const down = q.fallen * q.fallen;
    const size = K * q.shown * (1 + 0.12 * down);
    const tall = p.block[2]! * (q.unit.piece === "block.gauls" ? 0.85 + 0.4 * H(q.id, 21) : 1) * K * q.shown * (1 - 0.8 * down);
    const { up, foot: deep } = level(on, x, y, L);
    const foot = deep * (1 - down);
    return {
      of: q.of, x, y, h: q.h,
      z: on.height(x, y) + (tall - foot) / 2 + Math.abs(Math.sin(step)) * 2.6 * K * go * (1 - q.fallen),
      pitch: 0.05 * Math.sin(step) * go + 0.03 * Math.sin(t * 0.9 + 6 * H(q.id, 5)) * (1 - go) + 0.2 * q.lunge * (1 - q.fallen) - (horse ? 0 : 0.5) * Math.sin(Math.PI * Math.min(1, down * 1.05)),
      // Horse goes over on its side, to the left or the right.
      ...(horse && q.fallen > 0 ? { roll: (H(q.id, 7) < 0.5 ? -0.8 : 0.8) * Math.sin(Math.PI * Math.min(1, down * 1.05)) } : {}),
      up,
      L: p.block[0]! * size, W: p.block[1]! * size, H: tall + foot,
      side: sideOf(q.unit.side), mark: p.mark as MarkSign, part: [0, 0, 1, 1], fallen: down,
    };
  });
}

/** Where a battle's blocks pass, one place for every 60 m: trees keep clear of them. */
export function battlePlaces(s: Scene): Pair[] {
  const seen = new Set<string>();
  const out: Pair[] = [];
  for (const film of battleFilms(s))
    for (let i = 0; i < film.frames.length; i += FPS) {
      const f = film.frames[i]!;
      for (let k = 0; k < f.length; k += N) {
        const key = `${Math.round(f[k]! / 60)},${Math.round(f[k + 1]! / 60)}`;
        if (!seen.has(key)) seen.add(key), out.push([f[k]!, f[k + 1]!]);
      }
    }
  return out;
}

/** What a battle promises and does not do, as sentences: losses before the lines meet, an attack that never arrives. */
export const battleProblems = (s: Scene): string[] => battleFilms(s).flatMap((f, i) => [...new Set(f.problems)].slice(0, 4).map((p) => `battle ${s.file.battles[i]!.id}: ${p}`));
