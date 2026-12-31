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
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type Block, gaulish, H, manOf, type MarkSign, sideOf } from "./blocks.ts";
import { flees, kindOf, poseAt, ringed, shut, surge, weighty } from "./block-moves.ts";
import { kindOfPiece, madeFor, pieceOf, PIECES } from "./pieces.ts";
import { ringReach } from "../kits/wagon-ring/index.ts";
import type { Footing } from "./block-ground.ts";
import { inRow, level } from "./block-rows.ts";
import { checkMeetings, type End, type Meet, ordered } from "./encounter.ts";
import { advance, alongTrail, BENDS, type Bends, behind, beside, dir, gentle, headingTo, type Lead, right, setOut, softened, wayInFile, wrap } from "./lead.ts";
import { along, type BeatTime, type Group, groupAt, type Lockable, type Pair, place, type Pos, type Scene, showsAlive, timeOf, type Troops } from "./model.ts";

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
  /** Changed by the owner's hand. */
  locked?: boolean;
  /** It begins as a column: the places it came by, from its front back; or true, along the scene's route when it stands on it, else straight behind it. */
  column?: true | Pair[];
}
interface StepOf {
  at: string;
  /** Which units do it. */
  units: string[];
  /** Why the owner has it so, where he set it by hand. */
  why?: string;
  locked?: boolean;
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
        /** How several units take the bends: as one line (wheel, the usual), one behind the other (file), without turning (front), each for itself (each). */
        bends?: Bends;
        /** They run up without order, each for himself, and stand crowded there, the rear ranks pressing to the front, until their next step. */
        crowd?: true;
      }
    | { /** Goes at its foes and stays on them: the first unit at the first of `on`, and so on; one foe may have several. */ do: "attack"; on: string[]; pace?: "walk" | "charge"; /** From which side of its foe, seen from him; else his front. */ side?: Side }
    | { /** The last ranks turn round and become a unit of their own, to fight behind the first. */ do: "split"; ranks: number; as: string[] }
    | { /** Gives ground (or gains it, below 0) by this many blocks until then; whoever fights it follows. */ do: "give"; lengths: number; until: string }
    | { /** So many blocks of these units fall, one here, one there, until then. */ do: "lose"; blocks: number; until: string; /** Where along the front they fall most, -1 left end to 1 right end. */ spot?: number }
    | { /** Breaks: each block runs for itself, along the way whose first place is nearest. */ do: "flee"; ways: Pair[][]; /** The end that breaks first. */ spot?: number; /** How much faster than usual they run, 1 to 1.6. */ haste?: number }
    | { /** Steps ashore from the marks of these groups, one block after the other from each, and forms up at `form`. */ do: "land"; from: string[]; form: Pair[]; facing?: number }
  );
export type Side = "left" | "right" | "rear";
export interface Battle extends Lockable {
  id: string;
  from: string;
  /** The survivors and the fallen stay until then; the end of the scene unless said. */
  until?: string;
  /** The battle's middle, and which way is ahead (degrees from north towards east). */
  at: Pos;
  ahead: number;
  /**
   * The version (Fassung): the same number gives the same fight, another one bends the line, loses its blocks and flees
   * differently. With a number units also go as src/scene/lead.ts says; without one a battle stays as it was made.
   */
  version?: number;
  units: BattleUnit[];
  /**
   * Rings of wagons that are fought for: the group that shows one, and when it is stormed. Until then no foe of its side gets
   * past the wagons, and its own men in it stay behind them; without `until` it holds.
   */
  walls?: { group: string; until?: string }[];
  /** What happens, step by step. What stands here wins over what `meet` works out. */
  steps: BattleStep[];
  /** Who meets whom: the steps follow from it (src/scene/encounter.ts). */
  meet?: Meet[];
  ends?: End[];
  /** Blocks that fall in all, by unit; the usual share where a unit is not named. */
  losses?: Record<string, number>;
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
    if (b.version !== undefined && !(Number.isInteger(b.version) && b.version > 0)) throw new Error(`${where}: a version is a whole number above 0`);
    for (const w of b.walls ?? []) {
      const g = groups.find((q) => q.id === w.group);
      if (g?.element !== "wagon-ring" || g.count !== 1) throw new Error(`${where}: a wall is a group of one wagon-ring, not "${w.group}"`);
      if (b.version === undefined) throw new Error(`${where}: "walls" needs a battle with a version`);
      if (w.until !== undefined && (timeOf(w.until, beats) <= from || timeOf(w.until, beats) > until)) throw new Error(`${where}: the wall "${w.group}" is stormed while the battle lasts`);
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
      const chosen = ["side", "spot", "bends", "crowd", "haste"].find((k) => k in s);
      if (chosen && b.version === undefined) throw new Error(`${what}: "${chosen}" needs a battle with a version`);
      if (s.do === "march" && s.bends !== undefined && (!BENDS.includes(s.bends) || !s.to || s.column)) throw new Error(`${what}: units that march to places (to), not in a column, take the bends in one of these ways: ${BENDS.join(", ")}`);
      if (s.do === "attack" && s.side !== undefined && !["left", "right", "rear"].includes(s.side)) throw new Error(`${what}: a side is left, right or rear; without one it goes at the front`);
      if (s.do === "flee" && s.haste !== undefined && !(s.haste >= 1 && s.haste <= 1.6)) throw new Error(`${what}: "haste" goes from 1 to 1.6`);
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
    checkMeetings(b, known, (w) => timeOf(w, beats));
  }
}

/** Is a group fighting in a battle at `t`? Then its blocks stand in for its marks. */
export function inBattle(s: Scene, group: string, t: number): boolean {
  return s.file.battles.some((b) => t >= timeOf(b.from, s.beats) && (b.until === undefined || t < timeOf(b.until, s.beats)) && b.units.some((u) => u.group === group));
}

/** The battle a group is a wall of. */
export const wallOf = (s: Scene, group: string): Battle | undefined => s.file.battles.find((b) => b.walls?.some((w) => w.group === group));
/** How a wall fares: how near its foes are at it, 0 to 1, and seconds since it was stormed, below 0 before. */
export function siegeOf(s: Scene, group: string, t: number): { war: number; fell: number } | undefined {
  const b = wallOf(s, group);
  if (!b || t < timeOf(b.from, s.beats)) return undefined;
  const g = s.file.groups.find((q) => q.id === group)!;
  const w = b.walls!.find((q) => q.group === group)!;
  const [m, R] = [groupAt(s, g, timeOf(b.from, s.beats))[0], ringReach(g.size) * manOf(LENGTH)];
  if (!m) return undefined;
  const at = s.file.battles.indexOf(b);
  const far = Math.min(Infinity, ...fighters(s, t).filter((q) => q.battle === at && q.unit.side !== g.side && q.fallen === 0).map((q) => Math.abs(Math.hypot(q.x - m.x, q.y - m.y) - R)));
  return { war: Math.min(1, Math.max(0, (5 - far / LENGTH) / 2.5)), fell: w.until === undefined ? -1 : t - timeOf(w.until, s.beats) };
}

// ---- Working it out ----------------------------------------------------------------------------------------------------

const FPS = 30;
/** The length everything is counted in: one block of foot, in metres. */
export const LENGTH = PIECES["block.foot"]!.block[0]! * tempo.unit_m;

/** Horse has a tempo of its own: faster, wider turns of the wheel, blows and falls in quicker order (#511). */
export const rides = (piece: string) => ["block.horse", "block.numidians"].includes(kindOfPiece(piece));
export const tempoOf = (u: { piece: string }) => (rides(u.piece) ? { ...tempo, ...tempo.horse } : { ...tempo, mill: 0.1 });

/** How a unit's blocks stand: a block's length, the way from one to the next (behind, beside) and a block's own size, in metres. */
export function spacing(piece: string, free: boolean): { L: number; gap: Pair; block: Pair } {
  const p = PIECES[piece]!;
  const block: Pair = [p.block[0]! * tempo.unit_m, p.block[1]! * tempo.unit_m];
  /** From one block in line to the next, in blocks. */
  const room = free ? 1.17 : 1.12;
  // In a fight the lines close up to the foot's distance, whatever the unit's own is.
  return { L: block[0], gap: rides(piece) && p.loose ? [0.95 * p.gap[0]! * tempo.unit_m, 0.9 * p.gap[1]! * tempo.unit_m] : [room * block[0], room * block[1]], block };
}

export interface Man {
  id: number;
  u: Unit;
  /** Its file, counted from the left, while it stands in its unit. */
  file: number;
  /** The rank and file it began in. */
  row: number;
  col: number;
  /** Which block of its group's unit it is. */
  of: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where it was a frame ago, and its true pace in block lengths a second. */
  wasX: number;
  wasY: number;
  pace: number;
  lunge: number;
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
  /** 1 for who carries his unit's sign: the front row, in a column everyone; on the way there or back something between. */
  front: number;
}
interface Follow {
  l: Lead;
  off: number;
  back: number;
}
interface Unit {
  /** The point it follows, and its own place to the right of it and behind it. */
  lead?: Follow | undefined;
  /** Its ranks still lie on a bent way: from then on they straighten. */
  settle?: (Follow & { t: number }) | undefined;
  /** Since when it stands crowded, without rows. */
  crowd?: number | undefined;
  /** How much faster than usual it flees. */
  haste?: number;
  /** It keeps its front whatever way it goes. */
  keeps?: boolean;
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
  /** Which side of its foe it goes at, and whether it has come round to that side. */
  edge?: Side | undefined;
  /** It came past the front of its foe and goes round for him once more. */
  past?: boolean;
  round?: boolean;
  /** Since when a foe is at its own side or rear. */
  sided?: number;
  /** Where along its front most fall. */
  spot?: number | undefined;
  /** The unit it goes at, where along that one's front, and since when it touches it. */
  on: { u: Unit; side: number; /** On a column: how far behind its front, and on which side of it. */ flank?: [number, 1 | -1] } | null;
  met: number;
  give: { a: number; b: number; m: number; done: number; /** Ordered by the scene, in block lengths: with weight it goes in shoves. */ lengths?: number }[];
  broke: number;
  /** While it marches as a column: the way its front came, the newest place first. */
  trail: Pair[] | null;
  /** How many files it has when it is no column. */
  wide: number;
  /** On the scene's route: how many metres to its right. */
  across: number;
}
/** What a block is at one step: place, heading, way gone, lunge, how much of it is there, how far it has fallen, speed, how far it is in front. */
const N = 9;
export interface Film {
  from: number;
  men: Man[];
  frames: Float32Array[];
  /** From when to when lines are at each other; null if none ever met. */
  clash: Pair | null;
  /** Which unit touched which foe, and when. */
  touched: { unit: string; foe: string; t: number }[];
  /** The steps it was worked out from: the written ones, and those that follow from who meets whom. */
  steps: readonly BattleStep[];
  /** Units of blocks that should have fallen, but found no foe before them any more. */
  spared: string[];
  /** What went wrong or was never reached, as sentences. */
  problems: string[];
}

interface Spot {
  f: number;
  i: number;
  m: Man;
  at: Pair;
}
/** Exchanges the places of two blocks wherever that shortens their ways together. */
function swapPlaces(all: Spot[], files: Man[][]): void {
  const far = (m: Man, [x, y]: Pair) => (m.x - x) ** 2 + (m.y - y) ** 2;
  all.forEach((p, a) => {
    for (let b = a + 1; b < all.length; b++) {
      const q = all[b]!;
      if (far(p.m, p.at) + far(q.m, q.at) <= far(p.m, q.at) + far(q.m, p.at) + 0.3 * LENGTH * LENGTH) continue;
      [p.m, q.m] = [q.m, p.m];
      [files[p.f]![p.i], files[q.f]![q.i], p.m.file, q.m.file] = [p.m, q.m, p.f, q.f];
    }
  });
}
/** Room for each as a circle, in a battle without a version, which stays as it was made. */
function roomInCircles(up: Man[], widest: number, L: number): void {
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
}
/** Are two blocks nearer to each other than this? Most are far apart, which two differences tell. */
const closer = (p: Man, q: Man, than: number) => Math.abs(p.x - q.x) < than && Math.abs(p.y - q.y) < than && Math.hypot(p.x - q.x, p.y - q.y) < than;
/** Half a block's length and width, with a little room round it. */
const half = (m: Man): Pair => [0.525 * m.u.L, (0.525 * m.u.L * PIECES[m.u.piece]!.block[1]!) / PIECES[m.u.piece]!.block[0]!];
/** What `part` asks of each block again and again while the blocks of one frame make room: they do not turn meanwhile. */
interface Square {
  m: Man;
  /** Half its sides, and how far its corners reach. */
  a: Pair;
  r: number;
  /** Its two ways, along and across, and how much of itself lies on the second. */
  h2: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  self: number;
}
export const squareOf = (m: Man): Square => {
  const a = half(m);
  const h2 = m.h + Math.PI / 2;
  return { m, a, r: Math.hypot(a[0], a[1]), h2, x1: Math.cos(m.h), y1: -Math.sin(m.h), x2: Math.cos(h2), y2: -Math.sin(h2), self: a[0] * Math.abs(Math.cos(m.h - h2)) + a[1] * Math.abs(Math.sin(m.h - h2)) };
};
const across = (a: Pair, turned: number) => a[0] * Math.abs(Math.cos(turned)) + a[1] * Math.abs(Math.sin(turned));
/**
 * Moves two blocks apart when they stand in one another, corners and all: along the way on which they cross least. False
 * when they do not. It runs millions of times for one battle, so it reckons nothing twice; the order of its sums is part
 * of the film, which must stay the same to the last bit.
 */
export function part(s: Square, z: Square, heavy = false): boolean {
  const [p, q] = [s.m, z.m];
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const far = s.r + z.r + 1e-3;
  if (dx * dx + dy * dy > far * far) return false;
  const turned = p.h - q.h;
  let d = dx * s.x1 + dy * s.y1;
  let least = s.a[0] + across(z.a, turned) - Math.abs(d);
  if (least <= 0) return false;
  let nx = d < 0 ? -s.x1 : s.x1;
  let ny = d < 0 ? -s.y1 : s.y1;
  d = dx * s.x2 + dy * s.y2;
  let over = s.self + across(z.a, q.h - s.h2) - Math.abs(d);
  if (over <= 0) return false;
  if (over < least) (least = over), (nx = d < 0 ? -s.x2 : s.x2), (ny = d < 0 ? -s.y2 : s.y2);
  d = dx * z.x1 + dy * z.y1;
  over = across(s.a, turned) + z.a[0] - Math.abs(d);
  if (over <= 0) return false;
  if (over < least) (least = over), (nx = d < 0 ? -z.x1 : z.x1), (ny = d < 0 ? -z.y1 : z.y1);
  d = dx * z.x2 + dy * z.y2;
  over = across(s.a, p.h - z.h2) + z.self - Math.abs(d);
  if (over <= 0) return false;
  if (over < least) (least = over), (nx = d < 0 ? -z.x2 : z.x2), (ny = d < 0 ? -z.y2 : z.y2);
  const by = 0.3 * least;
  if (heavy && (kindOfPiece(p.u.piece) === "block.elephants") !== (kindOfPiece(q.u.piece) === "block.elephants")) {
    // An elephant gives way to nobody: who is before it goes aside, to the side he stands on.
    const [e, m] = kindOfPiece(p.u.piece) === "block.elephants" ? [p, q] : [q, p];
    const [d, r] = [dir(e.h), right(e.h)];
    const to = Math.sign((m.x - e.x) * r[0] + (m.y - e.y) * r[1]) || 1;
    m.x += (0.94 * to * r[0] + 0.35 * d[0]) * 2 * by;
    m.y += (0.94 * to * r[1] + 0.35 * d[1]) * 2 * by;
    return true;
  }
  p.x -= nx * by;
  p.y -= ny * by;
  q.x += nx * by;
  q.y += ny * by;
  return true;
}

/** How fast blocks part at most that stand in one another, in block lengths a second. */
const PUSHED = 1.6;
const COLUMN_FILES = 2;
/** Men who run up without order: the last starts so many seconds after the first; how far one stands ahead of his place and aside of it, in lengths; what share of the way from rank to rank the rear press forward. */
const CROWD = { late: 1.6, ahead: 0.8, aside: 1.7, press: 0.35 };
/** Everything a battle carries from one frame to the next. */
interface State {
  units: Map<string, Unit>;
  men: Man[];
  leads: Map<Lead, Unit[]>;
  reached: Set<string>;
  touched: Film["touched"];
  problems: string[];
  deaths: { t: number; units: Unit[] }[];
  spared: string[];
  landings: { t: number; group: string; mark: number; want: { u: Unit; rank: number; file: number }[] }[];
  clash: Pair | null;
}
/** A battle worked out before, with its state now and then on the way. */
interface Run {
  key: string;
  steps: { t: number; text: string }[];
  frames: Float32Array[];
  /** The state just before frame `k`; `done`: how many steps had begun by `t0`, the second of the frame before. Never changed: who goes on from it takes a copy. */
  states: { k: number; t0: number; done: number; state: State }[];
}
/**
 * Runs of battles to go on from. Until the first step that differs, two runs of the same units are the same to the last
 * bit, so only the rest is worked out. The caller keeps the list as long as he wants to use it.
 */
export type Runs = Run[];
const STATE_EVERY = 30;
const RUNS_KEPT = 12;
/** The run that is the same as this one for longest, and the state to go on from. */
function onward(runs: Runs, key: string, steps: Run["steps"]): { run: Run; at: Run["states"][number] } | null {
  let best: { run: Run; at: Run["states"][number] } | null = null;
  for (const run of runs) {
    if (run.key !== key) continue;
    let same = 0;
    while (same < steps.length && same < run.steps.length && steps[same]!.text === run.steps[same]!.text) same++;
    const at = run.states.findLast((x) => x.done <= same && (same >= steps.length || steps[same]!.t > x.t0) && (same >= run.steps.length || run.steps[same]!.t > x.t0));
    if (at && at.k > (best?.at.k ?? 0)) best = { run, at };
  }
  return best;
}

/** `stop`: no further than this second, to see when they touch. `runs`: earlier runs to go on from; this one is added. */
export function workOut(s: Scene, b: Battle, stop = Infinity, runs: Runs = []): Film {
  const V = b.version ?? 0;
  const free = b.version !== undefined;
  /** Blocks with weight (block-moves.ts): shoves, ragged flight, each kind of troops its own way. */
  const heavy = weighty(s.file);
  /** The tempo of a unit; with weight its kind may storm faster. */
  const paceOf = (u: { piece: string }) => (heavy && kindOf(u.piece).charge ? { ...tempoOf(u), charge: kindOf(u.piece).charge! } : tempoOf(u));
  /** Metres between the middles of two blocks that are `n` lengths apart; larger blocks are farther from middle to middle. */
  const apart = (p: Man, q: Man, n: number) => n * L + (heavy ? (p.u.L + q.u.L) / 2 - L : 0);
  /** Chance as this version has it; without a version, the one of every battle so far. */
  const R = (a: number, c: number) => H(a + 131 * V, c + 17 * V);
  /** The line between two fronts is never straight: it bends to and fro in long curves, so that neighbours stay in row, differently in each version. */
  const sway = (x: number, t: number) => 1.1 * Math.sin(x * (0.16 + 0.1 * R(1, 90)) + 6.28 * R(2, 90) + t * 0.16 * (R(3, 90) - 0.5) * 2);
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
  const touched: Film["touched"] = [];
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
  /** The rings of wagons, as they stand when the battle begins. */
  const walls = (b.walls ?? []).flatMap((w) => {
    const g = s.file.groups.find((q) => q.id === w.group)!;
    const m = groupAt(s, g, from)[0];
    return m ? [{ x: m.x, y: m.y, R: ringReach(g.size) * manOf(L), side: g.side!, until: w.until === undefined ? Infinity : time(w.until) }] : [];
  });
  type Wall = (typeof walls)[number];
  /** Its foes stop before a wall, its own men who are inside stay behind it: how far from its middle their blocks come. */
  const limit = (w: Wall, u: Unit) => (u.side !== w.side ? w.R + 0.98 * L : Math.hypot(u.x - w.x, u.y - w.y) < w.R + 2 * L ? w.R - 0.72 * L : null);
  /** How far back a whole file of a unit stands, because a wall is in the way of its first man. */
  const backed = (u: Unit, front: Pair): number => {
    let back = 0;
    for (const w of walls) {
      const most = now < w.until ? limit(w, u) : null;
      if (most === null) continue;
      const [px, py] = [front[0] - w.x, front[1] - w.y];
      const [out, far] = [u.side !== w.side, Math.hypot(px, py)];
      if (out ? far >= most : far <= most) continue;
      const d = dir(u.h);
      const along = px * d[0] + py * d[1];
      const root = along * along - far * far + most * most;
      if (root > 0) back = Math.max(back, out ? along + Math.sqrt(root) : along - Math.sqrt(root));
    }
    return back;
  };
  /** Nobody is pushed through the wagons either. */
  const keepOut = (up: Man[]) => {
    for (const w of walls)
      if (now < w.until)
        for (const m of up) {
          if (m.u.side === w.side) continue;
          const [dx, dy] = [m.x - w.x, m.y - w.y];
          const far = Math.hypot(dx, dy) || 1;
          const least = w.R + 0.9 * L;
          if (far < least) (m.x = w.x + (dx / far) * least), (m.y = w.y + (dy / far) * least);
        }
  };
  /** Who has been at a foe. */
  const reached = new Set<string>();
  const units = new Map<string, Unit>();
  const each = (ids: string[]) => ids.map((id) => units.get(id)!);
  const add = (u: Unit, file: number, at: Pair, h: number, born: number): Man => {
    const m: Man = { id: men.length, u, file, row: u.files[file]!.length, col: file, of: `${u.group}/${[...units.values()].filter((q) => q.group === u.group).indexOf(u)}`, x: at[0], y: at[1], vx: 0, vy: 0, wasX: at[0], wasY: at[1], pace: 0, lunge: 0, h, born, died: Infinity, flees: Infinity, way: null, leg: 0, walked: 0, next: 0, hit: -99, front: 0 };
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
  let now = from;
  /** Turns a unit about without wheeling: every block turns on its place, the last rank is the first. */
  const about = (u: Unit) => {
    const deep = Math.max(...u.files.map((x) => x.length));
    const d = dir(u.h);
    // The fronts are half a block before the first rank, so the new one lies before the last.
    [u.x, u.y] = [u.x - d[0] * ((deep - 1) * u.gap[0] + 1.12 * u.L), u.y - d[1] * ((deep - 1) * u.gap[0] + 1.12 * u.L)];
    u.h += Math.PI;
    u.files = u.files.map((x) => [...x].reverse()).reverse();
    u.files.forEach((x, i) => x.forEach((m) => (m.file = i)));
  };
  const leads = new Map<Lead, Unit[]>();
  /** Sets units off along a way behind one lead, side by side as they stand. */
  const setOff = (us: Unit[], way: Pair[], end: number | null, pace: number): Lead => {
    const middle = () => us.reduce((a, v) => [a[0] + v.x / us.length, a[1] + v.y / us.length] as Pair, [0, 0] as Pair);
    const old = us[0]!.lead?.l;
    // Already on their way together: they go on without a halt.
    if (old && leads.get(old)?.length === us.length && us.every((u) => u.lead?.l === old)) return Object.assign(old, { onto: undefined, square: false, way: [...way], goal: way[way.length - 1]!, end, pace, stopped: Infinity });
    let c = middle();
    // To somewhere behind them they turn about on the spot, and do not wheel.
    if (Math.abs(wrap(headingTo(way[0]![0] - c[0], way[0]![1] - c[1]) - us[0]!.h)) > 1.95) us.forEach(about), (c = middle());
    const h = us[0]!.h;
    const [f, q] = [dir(h), right(h)];
    const places = us.map((u) => ({ off: (u.x - c[0]) * q[0] + (u.y - c[1]) * q[1], back: -((u.x - c[0]) * f[0] + (u.y - c[1]) * f[1]) }));
    const l = setOut(c, h, way, end, pace, Math.max(...us.map((u, i) => Math.abs(places[i]!.off) + (u.files.length / 2) * u.gap[1])), L);
    us.forEach((u, i) => ([u.lead, u.settle] = [{ l, ...places[i]! }, undefined]));
    leads.set(l, us);
    return l;
  };
  const release = (u: Unit) => {
    if (u.lead) [u.settle, u.lead] = [{ t: now, ...u.lead }, undefined];
  };
  /** Several units on a way, in one of the four manners. */
  const goTogether = (us: Unit[], to: Pair[], end: number | null, bends: Bends, pace: "walk" | "charge") => {
    const mid = us.reduce((a, v) => [a[0] + v.x / us.length, a[1] + v.y / us.length] as Pair, [0, 0] as Pair);
    const from = (u: Unit): Pair => [u.x - mid[0], u.y - mid[1]];
    for (const u of us) {
      if (u.lead && !us.every((v) => v.lead?.l === u.lead!.l)) release(u);
      [u.path, u.on, u.met, u.end, u.keeps] = [[], null, Infinity, null, bends === "front"];
    }
    if (bends === "front") {
      const way = softened([mid, ...to]);
      for (const u of us) release(u), (u.path = way.map(([x, y]) => [x + from(u)[0], y + from(u)[1]])), (u.pace = paceOf(u)[pace]);
    } else if (bends === "wheel" || us.length === 1) setOff(us, to, end, paceOf(us[0]!)[pace]);
    else if (bends === "each") for (const u of us.map((v) => ({ v, d: from(v) }))) setOff([u.v], to.map(([x, y]) => [x + u.d[0], y + u.d[1]]), end, paceOf(u.v)[pace]);
    else {
      const [a, z] = [[mid, ...to][to.length - 1]!, to[to.length - 1]!];
      const h = end ?? headingTo(z[0] - a[0], z[1] - a[1]);
      const row = us.map((u) => ({ u, off: from(u)[0] * right(u.h)[0] + from(u)[1] * right(u.h)[1] }));
      // The one on the outer side of the first bend leads, so that no two ways cross.
      const turn = to.length > 1 ? Math.sign(wrap(headingTo(to[1]![0] - to[0]![0], to[1]![1] - to[0]![1]) - headingTo(to[0]![0] - mid[0], to[0]![1] - mid[1]))) || 1 : 1;
      let before: Lead | undefined;
      for (const { u, off } of row.sort((p, q) => turn * (p.off - q.off))) {
        const l = setOff([u], wayInFile(to, h, off, L), h, paceOf(u)[pace]);
        l.after = before;
        before = l;
      }
    }
  };
  /** The middle of what a unit goes at, and which way that looks: its foe's front, side or rear; on a column the flank. */
  const struck = (u: Unit): [number, number, number] => {
    const { u: foe, flank } = u.on!;
    if (flank && foe.trail) {
      const c = inColumn(foe, flank[0]);
      const [q, out] = [right(c.h), flank[1] * (((foe.files.length - 1) / 2) * foe.gap[1] + 0.5 * foe.L)];
      return [c.at[0] + q[0] * out, c.at[1] + q[1] * out, c.h + (flank[1] * Math.PI) / 2];
    }
    if (!u.edge || foe.trail) return [foe.x, foe.y, foe.h];
    const [q, front] = [right(foe.h), dir(foe.h)];
    const deep = Math.max(...foe.files.map((x) => x.length)) * foe.gap[0];
    const half = ((foe.files.length - 1) / 2) * foe.gap[1] + 0.5 * foe.L;
    const way = u.edge === "left" ? -1 : u.edge === "right" ? 1 : 0;
    const [out, back] = way ? [way * half, 0.5 * deep] : [0, deep];
    return [foe.x + q[0] * out - front[0] * back, foe.y + q[1] * out - front[1] * back, foe.h + (way ? (way * Math.PI) / 2 : Math.PI)];
  };
  /** The line that is struck gives half a length and comes back. */
  const shock = (u: Unit) => {
    const foe = u.on!.u;
    if (!u.edge && !rides(foe.piece) && !foe.trail && !foe.lead) foe.give.push({ a: now, b: now + 1.3, m: 0.6 * L, done: 0 }, { a: now + 1.6, b: now + 5, m: -0.55 * L, done: 0 });
  };
  /** Where the block at this rank and file of a unit belongs. */
  const slot = (u: Unit, rank: number, file: number): Pair => {
    if (u.trail) {
      const c = inColumn(u, rank * u.gap[0] + 0.56 * u.L);
      const [r, side] = [right(c.h), (file - (u.files.length - 1) / 2) * u.gap[1]];
      return [c.at[0] + r[0] * side, c.at[1] + r[1] * side];
    }
    const [f, r] = [dir(u.h), right(u.h)];
    let side = (file - (u.files.length - 1) / 2) * u.gap[1];
    let back = rank * u.gap[0] + 0.56 * u.L;
    if (heavy && kindOfPiece(u.piece) === "block.legion") {
      // Its groups stand like a chessboard; at the foe the gaps shut.
      const by = u.files.length > 3 ? 2 : 1;
      const [a, c] = [Math.floor(rank / by), Math.floor(file / by) - (Math.ceil(u.files.length / by) - 1) / 2];
      const open = 1 - shut(now - Math.min(u.met, ...[...units.values()].filter((v) => v.on?.u === u).map((v) => v.met)), a, c);
      side += open * u.L * (0.9 * c + (a % 2 ? 0.66 : -0.21));
      back += open * u.L * 0.62 * a;
    }
    if (heavy) {
      // Pressed from three sides and more, a unit is squeezed together: nobody inside can move.
      const press = [...units.values()].filter((v) => v.on?.u === u && v.met <= now).map((v) => v.met).sort((p, q) => p - q);
      const tight = press.length > 2 ? 1 - 0.08 * gentle((now - press[2]!) / 3) : 1;
      [side, back] = [side * tight, back * tight];
    }
    const following = (q: Follow) => beside(q.l, q.off + side, q.back + back, now, L).at;
    if (u.lead) return following(u.lead);
    const straight = back;
    if (free && !rides(u.piece)) {
      // Reckoned from the one attacked, so that both fronts bend together.
      const by = u.on && !u.edge && u.met < Infinity ? u : [...units.values()].find((v) => v.on?.u === u && !v.edge && v.met < Infinity);
      if (by === u) back += u.L * sway(-side / u.L + 40 * H(u.on!.u.wide, 3), now) * gentle((now - u.met) / 6);
      else if (by) back -= u.L * sway(side / u.L + 40 * H(u.wide, 3), now) * gentle((now - by.met) / 6);
    }
    const at: Pair = [u.x - f[0] * back + r[0] * side, u.y - f[1] * back + r[1] * side];
    if (u.settle) {
      const k = gentle((now - u.settle.t) / 4);
      if (k >= 1) u.settle = undefined;
      else {
        const p = beside(u.settle.l, u.settle.off + side, u.settle.back + straight, now, L).at;
        return [p[0] + (at[0] - p[0]) * k, p[1] + (at[1] - p[1]) * k];
      }
    }
    return at;
  };
  /** Where a block belongs once the walls in its way are reckoned with. */
  const post = (u: Unit, rank: number, file: number): Pair => {
    const at = slot(u, rank, file);
    if (!walls.length) return at;
    const back = backed(u, rank ? slot(u, 0, file) : at);
    const d = dir(u.h);
    return back ? [at[0] - back * d[0], at[1] - back * d[1]] : at;
  };
  for (const g of b.units) {
    const group = s.file.groups.find((q) => q.id === g.group)!;
    const piece = madeFor(g.piece ?? pieceOf(group.element!, group.side!), showsAlive(s.file.troops));
    const { L: size, gap } = spacing(piece, free);
    const at = !g.at ? o : Array.isArray(g.at) ? here(g.at) : place(s.route, g.at.place, s.named);
    const on = g.at && !Array.isArray(g.at) && typeof g.at.place === "object" && "route" in g.at.place ? g.at.place : null;
    const u: Unit = { id: g.id, group: g.group, side: group.side!, piece, L: size, gap, files: Array.from({ length: g.files }, () => []), x: at[0], y: at[1], h: facing(g.facing), path: [], pace: paceOf({ piece }).walk, end: null, on: null, met: Infinity, give: [], broke: Infinity, trail: null, wide: g.files, across: on?.across ? on.across * higher(on.route) : 0 };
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
  /** Units of blocks that should have fallen, but no foe was before them any more. */
  const spared: string[] = [];
  const landings: { t: number; group: string; mark: number; want: { u: Unit; rank: number; file: number }[] }[] = [];

  const begin = (q: BattleStep, t: number) => {
    const us = each(q.units);
    if (q.do === "march" || q.do === "attack") for (const u of us) u.crowd = q.do === "march" && q.crowd ? t : undefined;
    if (q.do === "march") {
      // Several units keep their places to each other: the way is their middle's.
      const mid = us.reduce((a, v) => [a[0] + v.x / us.length, a[1] + v.y / us.length] as Pair, [0, 0] as Pair);
      if (free && q.to && !q.column) return goTogether(us, q.to.map(here), q.facing === undefined ? null : facing(q.facing), q.bends ?? "wheel", q.pace ?? "walk");
      if (free) us.forEach(release);
      us.forEach((u) => {
        const off: Pair = us.length > 1 ? [u.x - mid[0], u.y - mid[1]] : [0, 0];
        u.path = q.to ? q.to.map(here).map(([x, y]) => [x + off[0], y + off[1]]) : routeWay(onRoute([u.x, u.y]), q.route!, u.across);
        if (!q.column) line(u);
        else if (!u.trail) {
          u.trail = [[u.x, u.y]];
          refile(u, COLUMN_FILES);
        }
        [u.pace, u.on, u.met, u.end] = [paceOf(u)[q.pace ?? "walk"], null, Infinity, q.facing === undefined ? null : facing(q.facing)];
      });
    } else if (q.do === "attack") {
      const foes = each(q.on);
      us.forEach(line);
      // Units side by side against foes side by side come on as one line.
      if (free && us.length > 1 && (!q.side || q.side === "rear") && us.length === foes.length && [us, foes].every((l) => l.every((v) => Math.abs(wrap(v.h - l[0]!.h)) < 0.25))) setOff(us, [[foes[0]!.x, foes[0]!.y]], null, paceOf(us[0]!)[q.pace ?? "walk"]).joint = true;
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
        u.edge = foe.trail ? undefined : q.side;
        [u.round, u.past] = [false, false];
        // Its foe is behind it: about on the spot, not round in a wide bend.
        if (free && u.lead && !u.lead.l.joint && Math.abs(wrap(headingTo(foe.x - u.x, foe.y - u.y) - u.h)) > 1.95) [u.lead, u.settle] = [undefined, undefined];
        [u.on, u.met, u.path, u.pace] = [{ u: foe, side: !flank && same.length > 1 ? (k - (same.length - 1) / 2) * wide * 1.08 : 0, ...(flank ? { flank } : {}) }, Infinity, [], paceOf(u)[q.pace ?? "walk"]];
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
    } else if (q.do === "give") for (const u of us) line(u), u.give.push({ a: t, b: time(q.until), m: q.lengths * L, done: 0, lengths: q.lengths });
    else if (q.do === "lose") {
      const span = time(q.until) - t;
      for (const u of us) u.spot = q.spot;
      // One here, one there, not at an even beat.
      for (let i = 0; i < q.blocks; i++) deaths.push({ t: t + (span * (i + 0.15 + 0.7 * R(i, q.units.length + 5))) / q.blocks, units: us });
      deaths.sort((p, r) => p.t - r.t);
    } else if (q.do === "flee") {
      for (const u of us) {
        [u.broke, u.on, u.path, u.give, u.haste] = [t, null, [], [], q.haste ?? 1];
        for (const m of u.files.flat()) {
          if (m.died < Infinity) continue;
          const ways = q.ways.map((w) => w.map(here));
          m.way = ways.reduce((p, w) => (Math.hypot(w[0]![0] - m.x, w[0]![1] - m.y) < Math.hypot(p[0]![0] - m.x, p[0]![1] - m.y) ? w : p)).map(([x, y], k) => [x + (R(m.id, 11 + k) - 0.5) * 5 * L, y + (R(m.id, 31 + k) - 0.5) * 5 * L]);
          if (heavy) m.flees = t + flees(Math.max(0, u.files[m.file]?.indexOf(m) ?? 0), Math.max(...u.files.map((x) => x.length)), m.file, u.files.length, q.spot ?? 0, m.id);
          else m.flees = t + (rides(u.piece) ? 1.2 : 2.6) * R(m.id, 8) + (q.spot === undefined ? 0 : (rides(u.piece) ? 0.8 : 2.4) * Math.abs((2 * m.file) / Math.max(1, u.files.length - 1) - 1 - q.spot) / 2);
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
  const last = Math.ceil((Math.min(until, stop) - from) * FPS);
  const run: Run = { key: runKey(s, b), steps: steps.map(({ q, t }) => ({ t, text: JSON.stringify(q) })), frames, states: [] };
  const before = onward(runs, run.key, run.steps);
  if (before) {
    const { at, run: old } = before;
    // One copy of all of it, so that who is the same in two places stays the same.
    const c = structuredClone(at.state);
    for (const [mine, its] of [[units, c.units], [leads, c.leads]] as [Map<unknown, unknown>, Map<unknown, unknown>][]) {
      mine.clear();
      for (const [k, v] of its) mine.set(k, v);
    }
    for (const id of c.reached) reached.add(id);
    for (const [mine, its] of [[men, c.men], [touched, c.touched], [problems, c.problems], [deaths, c.deaths], [spared, c.spared], [landings, c.landings]] as [unknown[], unknown[]][]) mine.splice(0, mine.length, ...its);
    clash = c.clash;
    steps.splice(0, at.done);
    frames.push(...old.frames.slice(0, at.k));
    run.states.push(...old.states.filter((x) => x.k <= at.k));
  }
  for (let k = before?.at.k ?? 0; k <= last + 1; k++) {
    const t = from + k / FPS;
    if (k && k % STATE_EVERY === 0 && k !== before?.at.k) run.states.push({ k, t0: from + (k - 1) / FPS + 1e-6, done: run.steps.length - steps.length, state: structuredClone<State>({ units, men, leads, reached, touched, problems, deaths, spared, landings, clash }) });
    const dt = 1 / FPS;
    now = t;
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
      const faced = (m: Man) => men.some((q) => closer(q, m, apart(q, m, m.u.trail ? 1.7 : 2.4)) && q.u.side !== m.u.side && q.died === Infinity && q.born <= t);
      const front = us.flatMap((u) => (u.trail || u.sided !== undefined ? u.files.flatMap((f) => f.map((m) => [m])) : u.files).filter((f) => f.length && f[0]!.died === Infinity && f[0]!.born <= t && t - f[0]!.hit > 1.6).map((f) => ({ m: f[0]!, n: f.length + 1.4 * R(f[0]!.id, k) - (u.spot === undefined ? 0 : 1.5 * Math.abs((2 * f[0]!.file) / Math.max(1, u.files.length - 1) - 1 - u.spot)) - (faced(f[0]!) ? 0 : 99) })));
      // (In a column every block is a front.) Everyone in front has just struck: it falls a moment later.
      if (!front.length) {
        if (!later() && free) spared.push(us[0]!.id);
        continue;
      }
      const m = front.reduce((p, q) => (q.n > p.n ? q : p)).m;
      // With a version nobody falls before a foe has reached him: he falls as soon as one has.
      if (free && !faced(m)) {
        if (!later()) spared.push(m.u.id);
        continue;
      }
      m.died = t;
      m.vx = m.vy = 0;
      // The blow that fells it.
      const foe = men.filter((q) => q.u.side !== m.u.side && q.died === Infinity && q.born <= t).reduce<Man | null>((p, q) => (!p || Math.hypot(q.x - m.x, q.y - m.y) < Math.hypot(p.x - m.x, p.y - m.y) ? q : p), null);
      if (foe && Math.hypot(foe.x - m.x, foe.y - m.y) < apart(foe, m, 2.4)) foe.hit = foe.next = t - tempo.strike.out;
      else problems.push(`a block of ${m.u.id} falls at ${t.toFixed(1)} s with no foe before it: the lines have not met yet; begin the losses later, or the attack earlier`);
    }
    for (const [l, all] of leads) {
      const live = all.filter((u) => u.lead?.l === l);
      if (!live.length) {
        leads.delete(l);
        continue;
      }
      advance(l, t, dt, L, all.length === 1, live.some((u) => u.on));
      for (const u of live) {
        const { off, back } = u.lead!;
        const c = behind(l, Math.max(0, back), L);
        const [f, q, ahead] = [dir(c.h), right(c.h), Math.max(0, -back)];
        [u.x, u.y, u.h] = [c.at[0] + q[0] * off + f[0] * ahead, c.at[1] + q[1] * off + f[1] * ahead, c.h];
      }
      if (l.stopped < Infinity) {
        const [x, y] = l.goal;
        if (all.length > 1 && Math.hypot(l.x - x, l.y - y) > 3 * L) problems.push(`${all.map((u) => u.id).join(", ")} are too wide a line for their way: they end ${Math.round(Math.hypot(l.x - x, l.y - y))} m from where it leads. Give it a wider bend, or let them take it one behind the other ("bends": "file")`);
        live.forEach(release);
      }
    }
    for (const u of units.values()) {
      // The one behind steps up; a file that runs dry gets the last of the longest.
      for (const f of u.files) for (let i = f.length - 1; i >= 0; i--) if (t - f[i]!.died > paceOf(u).fall.step_up_after) f.splice(i, 1);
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
        const now = g.m * (heavy && g.lengths ? surge(g.a, g.b, g.lengths, t) : gentle((t - g.a) / (g.b - g.a)));
        const f = dir(u.h);
        [u.x, u.y, g.done] = [u.x - f[0] * (now - g.done), u.y - f[1] * (now - g.done), now];
      }
      const turn = (to: number, hold = false) => {
        // It wheels no faster than its outer file can walk.
        const most = ((hold ? paceOf(u).walk : u.pace) * L) / Math.max(L, (u.files.length / 2) * u.gap[1]);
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
        const [fx, fy, looks] = struck(u);
        // Two who go at each other meet head on.
        const fh = free && u.met === Infinity && !u.edge && foe.on?.u === u ? headingTo(u.x - fx, u.y - fy) : looks;
        if (u.edge && !foe.trail && u.met < Infinity) foe.sided ??= t;
        const [f, r] = [dir(fh), right(fh)];
        const gap = paceOf(u).gap * L;
        const to: Pair = [fx + f[0] * gap + r[0] * u.on.side, fy + f[1] * gap + r[1] * u.on.side];
        const d = Math.hypot(to[0] - u.x, to[1] - u.y);
        if (free && u.met === Infinity) {
          // March and attack are one: it goes on as it goes, comes in square, takes the last stretch faster.
          const line = u.lead?.l.joint ? [...units.values()].filter((v) => v.lead?.l === u.lead!.l && v.on) : [u];
          if (line[0] !== u) continue;
          // As one line the middle of all goes for the middle of their foes.
          const n = line.length;
          const c = line.reduce((a, v) => [a[0] + struck(v)[0] / n, a[1] + struck(v)[1] / n] as Pair, [0, 0] as Pair);
          const goal: Pair = n > 1 ? [c[0] + f[0] * gap, c[1] + f[1] * gap] : to;
          if (!u.lead || (!u.lead.l.joint && leads.get(u.lead.l)!.length > 1)) release(u), setOff([u], [goal], null, u.pace);
          const l = u.lead!.l;
          /** How far off that side of its foe it is, and how far beside its line of attack. */
          const [out, beside] = [(l.x - goal[0]) * f[0] + (l.y - goal[1]) * f[1], (l.x - goal[0]) * r[0] + (l.y - goal[1]) * r[1]];
          const { walk, charge } = paceOf(u);
          // Far enough off on that side it can come in square without going round.
          if (u.edge && out > 6 * L && out > 1.2 * Math.abs(beside)) u.round = true;
          if ((u.edge || u.past) && !u.round) {
            // Not through its foe: round his corner first, to a place from which it can come in square.
            const stage: Pair = [goal[0] + f[0] * 8 * L, goal[1] + f[1] * 8 * L];
            const clear = l.half + 0.5 * Math.max(foe.files.length * foe.gap[1], Math.max(...foe.files.map((x) => x.length)) * foe.gap[0]) + 2 * L;
            const corner = Math.sign(beside || 1) * clear;
            const behindHim = out < 2 * L && Math.abs(beside) < clear + 6 * L;
            l.onto = undefined;
            l.way = behindHim ? [[goal[0] + f[0] * 3 * L + r[0] * corner, goal[1] + f[1] * 3 * L + r[1] * corner], stage] : [stage];
            l.pace = u.pace;
            if (Math.hypot(stage[0] - l.x, stage[1] - l.y) < 4 * L || (Math.abs(beside) < 2 * L && out > 3 * L)) {
              u.round = true;
              if (u.past) release(u), setOff([u], [goal], null, u.pace);
            }
          } else {
            [l.way, l.onto] = [[goal], { to: goal, h: fh + Math.PI }];
            l.pace = u.pace > walk ? u.pace : walk + (charge - walk) * gentle(((heavy ? (kindOf(u.piece).run ?? 5.5) : 5.5) * L - out) / (2.5 * L));
            if (out < (foe.on?.u === u ? 1.2 : 0.35) * L && (Math.abs(beside) < 2.5 * L || n > 1))
              // Whoever goes at the one that reaches him has met him too.
              for (const v of [...line, ...line.map((q) => q.on!.u).filter((q) => q.on && q.met === Infinity && line.includes(q.on.u))]) {
                v.met = t;
                reached.add(v.id);
                touched.push({ unit: v.id, foe: v.on!.u.id, t });
                shock(v);
                release(v);
              }
            // It came past him: once more round to his side.
            else if (out < -2 * L) {
              // Once more to the place in front of him: it turns about, and does not circle.
              u.round = false;
              if (!u.edge) (u.past = true), release(u), setOff([u], [[goal[0] + f[0] * 8 * L, goal[1] + f[1] * 8 * L]], null, u.pace);
            }
          }
          if (foe.broke < Infinity && u.on) (u.on = null), release(u);
          continue;
        }
        // Its foe turns his back and goes: it stands, and does not run round him.
        if (free && foe.lead && !foe.on) continue;
        // From far off it looks where it goes; near its foe it squares up to him.
        turn(d > 7 * L ? headingTo(to[0] - u.x, to[1] - u.y) : fh + Math.PI);
        if (go(to, u.met < Infinity ? (heavy ? 2.4 : paceOf(u).walk) : u.pace) < 0.1 * L && u.met === Infinity) (u.met = t), reached.add(u.id), touched.push({ unit: u.id, foe: foe.id, t });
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
        if (!u.keeps && d > 2 * L) turn(headingTo(to[0] - u.x, to[1] - u.y));
        else if (u.path.length === 1 && u.end !== null) turn(u.end, true);
        if (go(to, u.pace) < 1) u.path.shift();
      } else if (u.end !== null) turn(u.end, true);
    }
    // Two of a unit that would have to pass each other change places instead, so that nobody jams on the way in.
    if (free && k % 5 === 0) for (const u of units.values()) if (!u.trail && t < u.broke) swapPlaces(u.files.flatMap((l, f) => l.flatMap((m, i) => (m.died === Infinity ? [{ f, i, m, at: post(u, i, f) }] : []))), u.files);
    const up: Man[] = [];
    for (const u of units.values())
      u.files.forEach((file, f) =>
        file.forEach((m, i) => {
          if (m.died < Infinity) return;
          up.push(m);
          // Nobody stands like a stone: he drifts a very little about his place, more once his unit is in a fight; the rows stay.
          const calm = u.on || u.met < Infinity ? 1 : 0.35;
          const wild = (free ? 0.12 : kindOfPiece(u.piece) === "block.gauls" ? 1 : 0.3) * calm;
          const pace = paceOf(u);
          let [tx, ty] = post(u, i, f);
          // Horse at its foe never stands: it wheels in and out of the line.
          const [mill, beat] = rides(u.piece) && u.met < Infinity && u.on ? [pace.mill, 2.6] : [(free ? 0.03 : 0.1) * calm, 1];
          tx += L * (mill * Math.sin(t * 0.55 * beat + 6 * R(m.id, 1)) + (R(m.id, 2) - 0.5) * 0.34 * wild);
          ty += L * (mill * Math.sin(t * 0.47 * beat + 6 * R(m.id, 6)) + (R(m.id, 3) - 0.5) * 0.34 * wild);
          if (u.crowd !== undefined && t > u.crowd + CROWD.late * R(m.id, 41)) {
            const [d, r] = [dir(u.h), right(u.h)];
            const [ahead, aside] = [CROWD.ahead * L * R(m.id, 42) + CROWD.press * i * u.gap[0], CROWD.aside * L * (R(m.id, 43) - 0.5)];
            [tx, ty] = [tx + d[0] * ahead + r[0] * aside, ty + d[1] * ahead + r[1] * aside];
          }
          let most = Math.max(pace.walk, u.on || u.path.length ? u.pace : 0, u.lead?.l.pace ?? 0) * (u.lead || u.settle ? 1.7 : 1.18);
          let hd = u.trail ? inColumn(u, i * u.gap[0]).h : u.lead ? beside(u.lead.l, u.lead.off, u.lead.back + i * u.gap[0], now, L).h : u.h;
          // In a column whoever has a foe beside him turns to him.
          if (u.trail || u.sided !== undefined) {
            let [foe, near]: [Man | null, number] = [null, apart(m, m, 2.2)];
            for (const q of men) if (closer(q, m, near) && q.u.side !== u.side && q.died === Infinity && q.born <= t) [foe, near] = [q, Math.hypot(q.x - m.x, q.y - m.y)];
            if (foe) hd = headingTo(foe.x - m.x, foe.y - m.y);
          }
          const fights = heavy && u.on !== null && u.met < Infinity;
          if (heavy && !rides(u.piece) && (fights || u.give.some((g) => t >= g.a && t < g.b + 1))) most = Math.max(most, 2.2);
          // Light horse circles before its foe instead of standing at him.
          if (fights && kindOfPiece(u.piece) === "block.numidians") {
            const c = ringed(m.id, b.units.find((g) => g.id === u.id)?.blocks ?? 12, t);
            const [d, r] = [dir(u.h), right(u.h)];
            [tx, ty] = [u.x - (d[0] * c.back - r[0] * c.side) * L, u.y - (d[1] * c.back - r[1] * c.side) * L];
            [hd, most] = [u.h + c.heading, 2.2];
          }
          if (t >= m.flees && m.way) {
            let to = m.way[m.leg]!;
            if (Math.hypot(to[0] - m.x, to[1] - m.y) < 1.5 * L && m.leg < m.way.length - 1) to = m.way[++m.leg]!;
            [tx, ty] = to;
            most = (u.haste ?? 1) * pace.flee * (0.85 + 0.3 * R(m.id, 13));
          }
          const [ex, ey] = [tx - m.x, ty - m.y];
          const e = Math.hypot(ex, ey);
          // A heavy body: it gathers way and comes to rest, never at once.
          const want = Math.min(most * L, e * (heavy && u.met < Infinity && !rides(u.piece) ? 3 : fights ? 2.4 : pace.weight));
          const ease = 1 - Math.exp(-dt * (heavy && u.met < Infinity ? 9 : 3.2));
          m.vx += ((e > 0.01 ? (ex / e) * want : 0) - m.vx) * ease;
          m.vy += ((e > 0.01 ? (ey / e) * want : 0) - m.vy) * ease;
          [m.wasX, m.wasY] = [m.x, m.y];
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          const v = Math.hypot(m.vx, m.vy);
          // He looks where he goes only on a longer way; a step back into line he takes facing the foe.
          if (!(fights && kindOfPiece(u.piece) === "block.numidians") && e > (free ? 3 : 1.2) * L && v > 0.3 * L && !(u.met < Infinity && u.on)) hd = headingTo(m.vx, m.vy);
          if (t >= m.flees) hd = headingTo(m.vx, m.vy);
          // Struck from the side or behind, a unit in line turns to its foe in quarter turns only: square to square, the rows stay.
          if (free && t < m.flees && !u.trail && !u.lead && u.sided !== undefined) hd = u.h + (Math.PI / 2) * Math.round(wrap(hd - u.h) / (Math.PI / 2));
          const dh = wrap(hd - m.h);
          m.h += Math.sign(dh) * Math.min(Math.abs(dh) * 0.12, ((pace.turn * Math.PI) / 180) * dt);
        }),
      );
    if (walls.length) keepOut(up);
    // Room for each.
    up.sort((p, q) => p.x - q.x || p.id - q.id);
    const widest = Math.max(L, ...[...units.values()].map((u) => u.L));
    // Two squares cannot touch past the sum of their half diagonals.
    const reach = 1.5 * widest;
    if (!free) roomInCircles(up, widest, L);
    else {
      const all = up.map(squareOf);
      const stood = up.map((m): Pair => [m.x, m.y]);
      // Once nobody stands in anybody, another round would change nothing.
      for (let round = 0, moved = true; round < 8 && moved; round++) {
        moved = false;
        for (let i = 0; i < all.length; i++) {
          const p = all[i]!;
          for (let j = i + 1; j < all.length && all[j]!.m.x - p.m.x < reach; j++) if (Math.abs(all[j]!.m.y - p.m.y) < reach && part(p, all[j]!, heavy)) moved = true;
        }
      }
      // Nobody is thrown aside: who comes to stand in another, stepping out of a boat or running through a line, parts from him at a run.
      up.forEach((m, i) => {
        const [dx, dy] = [m.x - stood[i]![0], m.y - stood[i]![1]];
        const most = ((heavy ? 4 : PUSHED) * L * dt) / Math.max(1e-9, Math.hypot(dx, dy));
        if (most < 1) (m.x = stood[i]![0] + dx * most), (m.y = stood[i]![1] + dy * most);
      });
    }
    if (walls.length) keepOut(up);
    // Metres gone and pace are what he really went, once the others have left him no more room.
    for (const m of up) {
      const gone = Math.hypot(m.x - m.wasX, m.y - m.wasY);
      m.walked += gone;
      m.pace += (gone / dt / L - m.pace) * 0.2;
    }
    // Blows: whoever has a foe before him strikes, each at his own slow beat; the one struck is shaken.
    for (const m of up) {
      if (t < m.next || t >= m.flees) continue;
      const foe = up.find((q) => q.u.side !== m.u.side && closer(q, m, 0.75 * L + (m.u.L + q.u.L) / 2));
      if (foe) {
        m.hit = t;
        const [lo, hi] = paceOf(m.u).strike.every as Pair;
        m.next = t + lo + (hi - lo) * R(m.id, k);
        foe.vx += ((foe.x - m.x) / L) * 5;
        foe.vy += ((foe.y - m.y) / L) * 5;
      } else m.next = t + 0.4 * R(m.id, k);
    }
    if ([...units.values()].some((u) => u.on && u.met <= t)) clash = [clash?.[0] ?? t, t];
    const x = new Float32Array(men.length * N);
    for (const m of men) {
      const a = t - m.hit;
      const { out, back } = tempo.strike;
      m.front += (((m.u.trail || m.u.files[m.file]?.[0] === m) && t < m.flees ? 1 : 0) - m.front) * (k ? 0.06 : 1);
      const strikes = a < 0 ? 0 : a < out ? Math.sin((a / out) * (Math.PI / 2)) ** 2 : a < out + back ? Math.cos(((a - out) / back) * (Math.PI / 2)) ** 2 : 0;
      // The one whose blow fells his man has struck already when it is seen: his arm still goes out in time.
      const lunge = (m.lunge += Math.max(heavy ? -0.12 : -1, Math.min(strikes - m.lunge, 0.2)));
      const gone = Math.min(1, Math.max(0, (t - m.flees - tempo.gone.after) / tempo.gone.seconds));
      x.set([m.x, m.y, m.h, m.walked, lunge, Math.min(1, (t - m.born) / 0.5) * (1 - gone), Math.min(1, Math.max(0, (t - m.died) / paceOf(m.u).fall.seconds)), m.died < Infinity ? 0 : m.pace, m.front], m.id * N);
    }
    frames.push(x);
  }
  runs.push(run);
  if (runs.length > RUNS_KEPT) runs.shift();
  for (const q of b.steps) if (q.do === "attack") for (const id of q.units) if (!reached.has(id)) problems.push(`${id} never reaches its foe: begin its attack earlier, or let it start nearer`);
  if (free && stop === Infinity) {
    for (const d of deaths) spared.push(d.units[0]!.id);
    for (const id of new Set(spared)) problems.push(`${spared.filter((q) => q === id).length} more of ${id} should fall, but no foe is before them any more: begin the losses earlier, or name fewer`);
  }
  return { from, men, frames, clash, touched, steps: b.steps, spared, problems };
}

/** Worked out once for each battle as it stands: the editor resolves a scene again after every change, most of which leave its battles alone. */
const films = new Map<string, Film>();
const kept = new WeakMap<Scene, Film[]>();
/** What a battle's film follows from. Its reasons and locks are not among it. */
function filmKey(s: Scene, b: Battle): string {
  const boats = new Set(b.steps.flatMap((q) => (q.do === "land" ? q.from : [])));
  const rings = new Set((b.walls ?? []).map((w) => w.group));
  const plain = JSON.stringify(b, (k, v: unknown) => (["why", "locked", "facts", "assume"].includes(k) ? undefined : v));
  return JSON.stringify([plain, s.beats.map((x) => [x.id, x.start, x.end, x.planned]), weighty(s.file), s.seconds, s.named, s.file.groups.filter((g) => boats.has(g.id) || rings.has(g.id) || b.units.some((u) => u.group === g.id)).map((g) => [g.id, g.element, g.side, g.count, boats.has(g.id) || rings.has(g.id) ? g.keys : 0, ...(rings.has(g.id) ? [g.size ?? 1] : [])])]);
}
/** What a run rests on besides its steps; whoever lands counts with his boats. */
const runKey = (s: Scene, b: Battle) => filmKey(s, { ...b, steps: b.steps.filter((q) => q.do === "land"), meet: undefined, ends: undefined, losses: undefined } as unknown as Battle);
/** Takes over a film worked out somewhere else, for the battle of that number. */
export function keepFilm(s: Scene, battle: number, film: Film): void {
  if (films.size > 7) films.delete(films.keys().next().value!);
  films.set(filmKey(s, s.file.battles[battle]!), film);
}
/** The battles that still have to be worked out: seconds of work, which the editor does beside the page. */
export const filmsMissing = (s: Scene): number[] => s.file.battles.flatMap((b, i) => (kept.has(s) || films.has(filmKey(s, b)) ? [] : [i]));
/** `runs`: what the caller keeps from the times before, so that a small change is quick. */
export const filmOf = (s: Scene, battle: number, runs?: Runs): Film => ordered(s, s.file.battles[battle]!, runs);
export function battleFilms(s: Scene): Film[] {
  const known = kept.get(s);
  if (known) return known;
  const all = s.file.battles.map((b, i) => {
    const film = films.get(filmKey(s, b)) ?? filmOf(s, i);
    keepFilm(s, i, film);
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
  front: number;
  /** Seconds since it fell and since it ran; below 0 before. */
  dead: number;
  fled: number;
  /** How much its unit is in the fight, 0 to 1. */
  war: number;
}
/** How near a foe must be to be fought: in full up to the first, not at all from the second, in block lengths. */
const NEAR = [3, 6] as const;
/** Where a block was at a second; before its time, where it came in. */
function placeAt(film: Film, id: number, t: number): { x: number; y: number; h: number; walked: number } {
  const e = Math.min(film.frames.length - 1, Math.max(0, (t - film.from) * FPS, Math.ceil((film.men[id]!.born - film.from) * FPS)));
  const j = Math.min(film.frames.length - 2, Math.floor(e));
  const [c, d] = [film.frames[j]!, film.frames[j + 1]!];
  const k = id * N < c.length ? c : d;
  const at = (n: number) => k[id * N + n]! + (d[id * N + n]! - k[id * N + n]!) * (e - j);
  return { x: at(0), y: at(1), h: at(2), walked: at(3) };
}
export function fighters(s: Scene, t: number): Fighter[] {
  const out: Fighter[] = [];
  battleFilms(s).forEach((film, battle) => {
    const f = (t - film.from) * FPS;
    if (f < 0 || f > film.frames.length - 1) return;
    const i = Math.min(film.frames.length - 2, Math.floor(f));
    const [p, q, u] = [film.frames[i]!, film.frames[i + 1]!, f - i];
    const at = (m: Man, j: number) => p[m.id * N + j]! + (q[m.id * N + j]! - p[m.id * N + j]!) * u;
    const there = film.men.filter((m) => m.id * N < p.length && at(m, 5) >= 0.02).map((m) => ({ m, x: at(m, 0), y: at(m, 1), stands: 1 - at(m, 6) }));
    const part = (v: number) => Math.min(1, Math.max(0, v));
    /** 1 while a unit holds, 0 soon after it breaks. */
    const holds = (unit: Man["u"]) => 1 - part((t - unit.broke) / 0.8);
    const wars = new Map<Man["u"], number>();
    for (const unit of new Set(there.map((a) => a.m.u))) {
      // It gets ready a moment before the first touch, whoever came at whom, and stops when it breaks or no standing foe is near.
      const met = Math.min(unit.met, ...film.touched.filter((x) => x.foe === unit.id || x.unit === unit.id).map((x) => x.t));
      const ready = part((t - met + 2.5) / 1.6) * holds(unit);
      let near = 0;
      if (ready > 0)
        for (const b of there) {
          const most = b.m.u.side === unit.side ? 0 : b.stands * holds(b.m.u);
          if (most <= near) continue;
          for (const a of there) if (a.m.u === unit && a.stands > 0.5) near = Math.max(near, most * part((NEAR[1] - Math.hypot(a.x - b.x, a.y - b.y) / LENGTH) / (NEAR[1] - NEAR[0])));
        }
      wars.set(unit, ready * near);
    }
    for (const m of film.men) {
      if (m.id * N >= p.length) continue;
      const g = (j: number) => at(m, j);
      if (g(5) < 0.02) continue;
      out.push({ battle, of: m.of, id: m.id, unit: m.u, x: g(0), y: g(1), h: g(2), walked: g(3), lunge: g(4), shown: g(5), fallen: g(6), speed: g(7), since: t - m.born, front: g(8), dead: t - m.died, fled: t - m.flees, war: wars.get(m.u)! });
    }
  });
  const b = s.file.battles;
  return out.filter((q) => b[q.battle]!.until === undefined || t < timeOf(b[q.battle]!.until!, s.beats));
}

/** How fast a unit's standing blocks go at `t`, in block lengths a second; null while none is there. */
export function speedOf(film: Film, unit: string, t: number): number | null {
  const p = film.frames[Math.min(film.frames.length - 1, Math.max(0, Math.round((t - film.from) * FPS)))]!;
  const mine = film.men.filter((m) => m.u.id === unit && m.id * N < p.length && p[m.id * N + 5]! > 0.02 && p[m.id * N + 6]! === 0);
  return mine.length ? mine.reduce((a, m) => a + p[m.id * N + 7]!, 0) / mine.length : null;
}

/** The middle of each group's standing blocks in one battle, for the evidence lens. */
export function middles(s: Scene, battle: number, t: number): Pair[] {
  const by = new Map<string, Fighter[]>();
  for (const q of fighters(s, t)) if (q.battle === battle && q.fallen === 0) (by.get(q.of) ?? by.set(q.of, []).get(q.of)!).push(q);
  return [...by.values()].map((l) => [l.reduce((a, q) => a + q.x, 0) / l.length, l.reduce((a, q) => a + q.y, 0) / l.length]);
}

/** How much later than its block the last piece of a living mass goes its way, in seconds. */
const TRAIL = [0.18, 0.36, 0.54];
/** The battles of a scene as the renderer's blocks. For a living mass each block also says where it was a moment ago, for single men it can be asked. */
export function battleBlocks(s: Scene, on: Footing, t: number, troops: Troops = "blocks"): Block[] {
  const now = blocksAt(s, on, t, troops);
  if (!now.length) return now;
  if (troops === "men") {
    const films = battleFilms(s);
    return fighters(s, t).map((q, i) => ({ ...now[i]!, act: { ...now[i]!.act!, then: (ago: number) => placeAt(films[q.battle]!, q.id, t - ago) } }));
  }
  if (troops !== "mass") return now;
  const key = (b: Block) => `${b.of}/${b.act!.id}`;
  const then = TRAIL.map((d) => new Map(blocksAt(s, on, t - d).map((b) => [key(b), b])));
  return now.map((b) => ({ ...b, trail: [b, ...then.map((m) => m.get(key(b)) ?? b)] }));
}
/** A number that stands for a name, the same every time. */
const numberOf = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
/** Seconds after which who landed has long gone ashore. */
const ABOARD = 10;
function blocksAt(s: Scene, on: Footing, t: number, troops: Troops = "blocks"): Block[] {
  if (!s.file.battles.length) return [];
  const [K, L] = [tempo.unit_m, LENGTH];
  const heavy = troops === "blocks" && weighty(s.file);
  return fighters(s, t).map((q) => {
    const p = PIECES[q.unit.piece]!;
    const horse = rides(q.unit.piece);
    const reach = q.lunge * tempo.strike.reach * L;
    const x = q.x + Math.cos(q.h) * reach;
    const y = inRow(on, x, q.y - Math.sin(q.h) * reach, L);
    // It steps as far as it goes, one step a block's length; who stands, stands, and only shifts his weight.
    const step = (q.walked / q.unit.L + H(q.id, 4)) * Math.PI;
    const go = Math.min(1, Math.max(0, (q.speed - 0.04) / 0.31));
    // It falls: tips away from the blow, faster and faster, and lies flat and dark where it fell.
    const down = q.fallen * q.fallen;
    const size = K * q.shown * (1 + 0.12 * down);
    const tall = p.block[2]! * (kindOfPiece(q.unit.piece) === "block.gauls" ? gaulish(q.id) : 1) * K * q.shown * (1 - 0.8 * down);
    const { up, foot: deep } = level(on, x, y, L);
    const foot = deep * (1 - down);
    if (heavy) return weighed(s, on, t, q, [p.block[0]! * K, p.block[1]! * K, p.block[2]! * (1 + (kindOf(q.unit.piece).uneven ?? 0) * (H(q.id, 21) - 0.5)) * K]);
    // Out of a boat he is seen from the bank on. Who is still in the water long after is seen there, and the check names him.
    const seen = q.since < ABOARD + 2 ? (px: number, py: number) => Math.max(gentle(on.shore(px, py) / (0.3 * L)), gentle((q.since - ABOARD) / 2)) : undefined;
    return {
      of: q.of, x, y, h: q.h, ...(seen ? { there: troops === "men" ? 1 : seen(x, y) } : {}),
      z: on.height(x, y) + (tall - foot) / 2 + Math.abs(Math.sin(step)) * 2.6 * K * go * (1 - q.fallen),
      pitch: 0.05 * Math.sin(step) * go + 0.03 * Math.sin(t * 0.9 + 6 * H(q.id, 5)) * (1 - go) + 0.2 * q.lunge * (1 - q.fallen) - (horse ? 0 : 0.5) * Math.sin(Math.PI * Math.min(1, down * 1.05)),
      // Horse goes over on its side, to the left or the right.
      ...(horse && q.fallen > 0 ? { roll: (H(q.id, 7) < 0.5 ? -0.8 : 0.8) * Math.sin(Math.PI * Math.min(1, down * 1.05)) } : {}),
      up,
      L: p.block[0]! * size, W: p.block[1]! * size, H: tall + foot,
      side: sideOf(q.unit.side), mark: p.mark as MarkSign, part: [0, 0, 1, 1], fallen: down,
      act: {
        kind: horse ? "rider" : "man", id: q.id, rank: Math.floor(q.id / 5) % 5, unit: numberOf(q.unit.id), shown: q.shown, walked: q.walked, go,
        war: q.war, flee: t >= q.unit.broke ? 1 : 0,
        lunge: q.lunge * (1 - q.fallen), pace: q.speed, dead: q.dead, fled: q.fled, ...(seen && troops === "men" ? { seen } : {}),
      },
      ...(p.loose ? {} : { front: q.front }),
    };
  });
}

/** One block of a battle with its weight (block-moves.ts). */
function weighed(s: Scene, on: Footing, t: number, q: Fighter, size: [number, number, number]): Block {
  const p = PIECES[q.unit.piece]!;
  const film = battleFilms(s)[q.battle]!;
  const pose = poseAt(film, (w) => timeOf(w, s.beats), film.men[q.id]!, t, size, q);
  const [f, r] = [dir(q.h), right(q.h)];
  const { ahead } = pose;
  const x = q.x + pose.x + f[0] * ahead + r[0] * pose.side;
  const y = inRow(on, x, q.y + pose.y + f[1] * ahead + r[1] * pose.side, LENGTH);
  const { up, foot: deep } = level(on, x, y, LENGTH);
  const down = Math.min(1, Math.max(0, q.dead / 0.62)) ** 3;
  const foot = deep * (1 - down);
  const seen = q.since < ABOARD + 2 ? Math.max(gentle(on.shore(x, y) / (0.3 * LENGTH)), gentle((q.since - ABOARD) / 2)) : undefined;
  return {
    of: q.of, x, y, h: q.h, ...(seen === undefined ? {} : { there: seen }),
    z: on.height(x, y) + (pose.up - foot / 2) * q.shown, pitch: pose.pitch, roll: pose.roll, up,
    L: pose.size[0] * q.shown, W: pose.size[1] * q.shown, H: (pose.size[2] + foot) * q.shown,
    side: sideOf(q.unit.side), mark: p.mark as MarkSign, part: [0, 0, 1, 1], fallen: down,
    act: { kind: rides(q.unit.piece) ? "rider" : "man", id: q.id, rank: film.men[q.id]!.row, unit: numberOf(q.unit.id), shown: q.shown, walked: q.walked, go: Math.min(1, q.speed / 0.35), war: q.war, flee: t >= q.unit.broke ? 1 : 0, lunge: q.lunge, pace: q.speed, dead: q.dead, fled: q.fled },
    // Fallen on its side it shows no sign.
    ...(p.loose && !down ? {} : { front: (p.loose ? 1 : q.front) * (1 - Math.min(1, 2 * down)) }),
  };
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
