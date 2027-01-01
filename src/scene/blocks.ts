/**
 * What stands where, second by second, when a scene is drawn in blocks (#434): the drawing plan. A pure list, worked out
 * from the scene, the second and the ground alone, so it is tested without a browser; src/web/blocks.ts draws it.
 *
 * Sizes, colours and the make-up of each unit come from data/block-style.json. No number of blocks is a number of men, but on the campaign map (src/scene/counts.ts).
 */
import style from "../../data/block-style.json" with { type: "json" };
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { leaning, stride, weighty } from "./block-moves.ts";
import { battleBlocks, inBattle, LENGTH, siegeOf, wallOf, battlePlaces } from "./battle.ts";
import { type CountryNow, countryOf, standCamp, standVillages } from "./country.ts";
import { type Dust, dustAt, type Trodden, trodden } from "./dust.ts";
import { gather } from "../kits/banner/gather.ts";
import { bannerFoot, COMMANDERS, type LeaderStand, leaderWide, swingOf } from "../kits/banner/index.ts";
import { standGroup, standKits } from "../kits/ground.ts";
import { groupKit } from "../kits/index.ts";
import { haltClears } from "../kits/halt/plan.ts";
import { manning, raisedOn, rampartPlaces } from "../kits/rampart/ground.ts";
import { courseOf, type RampartNow } from "../kits/rampart/index.ts";
import type { Camps, Puff, Soldier } from "../kits/kit.ts";
import { clearOf, type Trod, trailGround } from "../kits/trail/index.ts";
import { onGroup, type SignNow } from "../kits/signs/index.ts";
import { foamOf } from "../kits/wake/foam.ts";
import { type Dash, wakeOf } from "../kits/wake/index.ts";
import { type Air, airOf, type WeatherNow } from "../kits/weather/index.ts";
import { CLOSE, type Footing, MAP_CELL, TILT } from "./block-ground.ts";
import { inRow, level } from "./block-rows.ts";
import { army, lengthOf, menAt, type Pose, staying } from "./counts.ts";
import { citiesOf, type CityStand } from "./block-map.ts";
import { figures } from "./figures.ts";
import { sizeOfMen } from "./men.ts";
import { type Around, leaderAt, type Marching, movedOf, standing, trodOf, type Walker, walkers } from "./host.ts";
import { type Hinder, HINDERS } from "./placing.ts";
import { type Group, type Mark, type Moment, momentOf, type Pair, place, type Scene, type SceneFile, showsAlive, timeOf, type View, type Troops } from "./model.ts";
import { kindOfPiece, madeFor, pieceOf, PIECES } from "./pieces.ts";
import { COLOURS, OTHERS } from "./settings.ts";
import { shownSpans } from "./shown.ts";
import { onTheirWay, takeOver, type TakeOver } from "./take-over.ts";
import { arranged, cart, chainAt } from "./troop-lines.ts";
import { bannerClose, changing, onTrial, sinks, stayed, unitOnTrial, unitSize, VIEWS } from "./troop-views.ts";

/** A number between 0 and 1 that follows from its place in the list alone. */
export const H = (i: number, j = 0): number => {
  const q = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453;
  return q - Math.floor(q);
};
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

/** The Gauls' blocks are not quite of one height (a drawing choice, not a fact); more than this looks like broken rows. */
export const gaulish = (id: number) => 0.97 + 0.06 * H(id, 21);

export type MarkSign = "x" | "slash" | "dart" | "stone" | "tusk" | "pack" | "none";
/** Where something stands: stage metres, height on the raised ground, heading clockwise from east in radians. */
interface Stand {
  x: number;
  y: number;
  z: number;
  h: number;
  roll?: number;
  pitch?: number;
  /** How much of it is seen while it comes or goes, 0 to 1 (1 unless said); its place and its size stay the same. */
  there?: number;
  /** The ground's own upright, for what tilts with the slope: east, up, south. */
  up?: [number, number, number];
}
/** A block: its middle, its length along the heading, width and height in metres, and the part of the mark on its top. */
export interface Block extends Stand {
  /** Whose block it is: the group and the mark in it, as "GROUP/INDEX". */
  of: string;
  L: number;
  W: number;
  H: number;
  side: string;
  mark: MarkSign;
  /** The part of the mark this block carries: from the left, from the top, share of each. */
  part: [number, number, number, number];
  /** One of a main character's guard: gold-brown sides instead of the side's dark colour. */
  guard?: boolean;
  /** Fallen in a battle: 0 standing, 1 lying flat, and darker the more it lies. */
  fallen?: number;
  /** How much of its unit's sign a block shows. In units that keep rows: 1 in the front row, 0 behind it; in a marching column 1 for every block. */
  front?: number;
  /** What the men of a block do, for the looks that draw them (src/web/troops.ts); a block without it stays a block in every look. */
  act?: Act;
  /** In a living mass: the block now and a little earlier, for the pieces that follow later. */
  trail?: Block[];
}
/** How tall a man of a close picture is drawn against the ground he has: far more than in life, or nobody would see him. */
export const MEN_TALL = 1.65;
/** How tall the men of a block stand that is so many metres long: two of them side by side, a little apart. */
export const manOf = (L: number): number => ((L * 1.17) / 2) * MEN_TALL;
export interface Act {
  /** `crew` sits in a boat, `horse` has no rider. */
  kind: "man" | "rider" | "horse" | "crew" | "elephant";
  /** Its number in its unit, the rank it began in (0 in front) and a number for the unit: they give chance and rhythm, nothing else. */
  id: number;
  rank: number;
  unit: number;
  /** How far it has come up out of nothing, 0 to 1. */
  shown: number;
  /** Metres gone, and how much it walks (`go`), fights (`war`), runs away (`flee`) and strikes (`lunge`), each 0 to 1. */
  walked: number;
  go: number;
  war: number;
  flee: number;
  lunge: number;
  /** For single men (men.ts): how fast it goes in block lengths a second, seconds since it fell and since it ran (below 0 before), and where it was a moment ago. */
  pace?: number;
  dead?: number;
  fled?: number;
  then?: (ago: number) => { x: number; y: number; h: number; walked?: number };
  /** Nobody's soldier: a man, a woman or a child of a people on the move, and how many metres he stands above the ground. */
  folk?: "man" | "woman" | "child";
  up?: number;
  /** On trial: a horse led through the water, without a cloth on its back. */
  led?: true;
  /** How much of a man is seen at a place: who steps off a boat is seen from the bank on. */
  seen?: (x: number, y: number) => number;
  /** One man of an army on the campaign map (host.ts): how tall he stands, in metres; then the block is he alone. */
  tall?: number;
}
/** A main character's portrait square: the place of its foot on the ground and the portrait's side in metres. */
export interface Portrait {
  person: string;
  /** The whole head, or the picture cut close to the face and lighter, which still reads when it is small. */
  cut: "near" | "far";
  x: number;
  y: number;
  z: number;
  side: number;
}
export interface Prop extends Stand {
  kind: "canoe" | "raft" | "ship" | "tusk";
  /** How large, in metres; each shape is one unit long (a tusk: the elephant's own units). */
  s: number;
}
/** What the flat layer over the picture draws, still in stage metres. */
export interface Flat {
  wakes: { x: number; y: number; z: number; h: number; s: number; raft: boolean; id: number; alpha: number }[];
  rings: { x: number; y: number; z: number; r: number; id: number; alpha: number }[];
  ropes: { from: [number, number, number]; to: [number, number, number]; alpha: number }[];
  /** The dashed wake behind the ships of a campaign map. */
  dashes: Dash[];
  /** White water round boats under way, on trial; it lies on the water, under the boats. */
  foam?: Puff[];
}
export interface Plan {
  t: number;
  view: View;
  light: { rung: string; next: string; mix: number; night: number };
  /** The weather of the second. */
  air: Air;
  blocks: Block[];
  props: Prop[];
  portraits: Portrait[];
  /** Who leads an army on the campaign map, drawn over the picture (block-view.ts). */
  leaders: LeaderStand[];
  /** The armies on the map over time: for how many soldiers a man stands, and why one has no room. */
  armies: { person: string; per: number; why?: string }[];
  /** Camps with their trodden ground, flames, smoke and glow. */
  camps: Camps;
  /** The ramparts troops stand on, and metres of one unit of their pieces (src/kits/rampart/). */
  raised?: { list: RampartNow[]; u: number };
  flat: Flat;
  /** Where units stand: woods keep clear of them on the campaign map. */
  units: Pair[];
  troops: Troops;
  /** On trial (troop-views.ts): blocks close up are cut pieces also beside men, and every picture is drawn equally fine. */
  trial?: true;
  /** What fights leave in the air and on the ground, where a scene draws its troops as a mass or as men; on a campaign map the trail behind an army. */
  dust: Dust[];
  trodden: Trodden | null;
  /** The land of a closer campaign view, where the scene asks for it (src/scene/country.ts). */
  country?: CountryNow;
}

/** A ship's sail in lengths of the ship: how far before its middle, how high, how far it leans back (radians). */
export const SAIL = { at: 0.06, up: 0.44, lean: 0.75 };

/** A portrait narrower than this on the picture (layout units, 720 on the short side) shows the face alone. */
const FACE = 60;

/** What the plan can draw; a scene that shows anything else is not drawn in blocks yet. */
const DRAWS = new Set(["boat", "raft", "ship", "elephant", "horse", "counter.foot", "counter.horse", "counter.column", "counter.hero"]);
/** Why a scene cannot be drawn in blocks yet, or null when it can. Said on the page and in the terminal. */
export function notInBlocks(file: SceneFile, cell: number): string | null {
  if (cell > MAP_CELL && file.troops?.some((k) => k.look === "mass")) return "on a campaign map troops are blocks or men, never a mass (#551, #417)";
  if (cell > MAP_CELL && file.ramparts?.length) return "a rampart stands on close ground only: on a campaign map nobody would see it (#526)";
  if (cell > MAP_CELL && file.cuts?.length) return "the land is cut open on close ground only: a campaign map has no slope to show (#942)";
  if (cell > MAP_CELL && file.volleys?.length) return "a volley flies on close ground only: on a campaign map nobody would see it";
  if (cell <= MAP_CELL && !onTrial(file) && file.groups.some((g) => g.leader)) return "a \"leader\" stands on the campaign map only; close up a person is a counter.hero (#417)";
  const missing = [...new Set(file.groups.map((g) => g.element).filter((e): e is string => !!e && !DRAWS.has(e) && !groupKit(e)))];
  if (missing.length) return `blocks draw no ${missing.join(", ")} yet (#435)`;
  if (file.groups.some((g) => !g.element)) return "a group names no element of the catalogue";
  const more = ((cell > MAP_CELL ? ["route", "snow", "grows"] : ["route", "snow", "realms", "grows", "spotlights", "cities"]) as (keyof SceneFile)[]).filter((k) => {
    // A route may be named for its places; only drawing its line is still missing.
    const v = k === "route" ? file.route?.keys : (file as unknown as Record<string, unknown>)[k];
    return Array.isArray(v) ? v.length > 0 : !!v;
  });
  return more.length ? `blocks draw no ${more.join(", ")} yet (#435)` : null;
}

/** The scale of everything that stands on the ground: full size close up, smaller on wide pictures, so units do not cover each other. */
export function sizeAt(mpu: number): number {
  const k = clamp(Math.log(mpu / CLOSE.near_mpu) / Math.log(CLOSE.far_mpu / CLOSE.near_mpu));
  return 1 + (CLOSE.far - 1) * smooth(k);
}

/** One mark through the scene, one entry every STEP seconds; null where it was not in the picture. */
interface Track {
  p: (Pair | null)[];
  /** What turns it: the scene's facing, the foe it fights, the scene camera's metres per unit. */
  was: ({ facing: number; foe?: Pair; engage: number; mpu: number } | null)[];
  /** Where it was put somewhere else at once (a cut in the scene file), and when. */
  cuts: { t: number; from: Pair; to: Pair }[];
  /** The headings worked out so far, one a step (`headingOf`). */
  heads: Map<number, number>;
  /** Seconds at which the picture begins anew while it stands: whoever was still on his way has come in (`anew`). */
  anew?: number[];
  /** Metres it had gone at each step, without its cuts (`gone`). */
  gone?: number[];
}
type Tracks = Map<string, Track>;
const STEP = 0.25;
/** Seconds a unit takes to wheel: it begins this long before its way, the bank or its foe asks for it and ends as long after. */
export const WHEEL = 2;
/** A column forms by how far the army came within `moved` seconds, evened out over the last `over` seconds. */
const FORM = { moved: 6, over: 6 };
const kept = new WeakMap<Scene, Tracks>();
const keyOf = (n: { group: string; index: number }) => `${n.group}/${n.index}`;
export function tracks(scene: Scene): Tracks {
  let all = kept.get(scene);
  if (all) return all;
  all = new Map();
  const n = Math.ceil(scene.seconds / STEP) + 1;
  for (let i = 0; i < n; i++)
  {
    const m = momentOf(scene, Math.min(scene.seconds, i * STEP));
    for (const q of m.marks) {
      if (q.alpha <= 0.02) continue;
      let L = all.get(keyOf(q));
      if (!L) all.set(keyOf(q), (L = { p: new Array<Pair | null>(n).fill(null), was: new Array<Track["was"][number]>(n).fill(null), cuts: [], heads: new Map() }));
      L.p[i] = [q.x, q.y];
      L.was[i] = { facing: q.facing, ...(q.foe ? { foe: q.foe } : {}), engage: q.engage ?? 0, mpu: m.view.mpu };
    }
  }
  for (const [key, L] of all) L.cuts = cutsOf(scene, key, L.p);
  kept.set(scene, all);
  return all;
}
/** The cuts in a mark's way: a step far longer than the ones beside it, of which half falls into a moment, however short. */
function cutsOf(scene: Scene, key: string, p: (Pair | null)[]): Track["cuts"] {
  const step = (i: number) => (p[i] && p[i + 1] ? Math.hypot(p[i + 1]![0] - p[i]![0], p[i + 1]![1] - p[i]![1]) : 0);
  const at = (t: number): Pair | null => {
    const m = momentOf(scene, t).marks.find((q) => keyOf(q) === key);
    return m ? [m.x, m.y] : null;
  };
  const out: Track["cuts"] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const d = step(i);
    if (d < 1 || d < 3 * Math.max(step(i - 1), step(i + 1))) continue;
    let [a, b, from, to] = [i * STEP, Math.min(scene.seconds, (i + 1) * STEP), p[i]!, p[i + 1]!];
    for (let k = 0; k < 14; k++) {
      const c = (a + b) / 2;
      const mid = at(c);
      if (!mid) break;
      if (Math.hypot(mid[0] - from[0], mid[1] - from[1]) > Math.hypot(to[0] - mid[0], to[1] - mid[1])) [b, to] = [c, mid];
      else [a, from] = [c, mid];
    }
    if (Math.hypot(to[0] - from[0], to[1] - from[1]) > d / 2) out.push({ t: b, from, to });
  }
  return out;
}
/** Where a mark was at `t`, seen from `now` (its place at `until`): never before it came into the picture or was last put somewhere else. */
function was(track: Track | undefined, t: number, now: Pair, until: number): Pair {
  if (!track) return now;
  const last = track.cuts.findLast((c) => c.t <= until);
  if (last && t <= last.t) return last.to;
  let i = Math.floor(Math.max(0, t) / STEP);
  let u = Math.max(0, t) / STEP - i;
  // It was not there yet, or had gone in between: its first place since it came.
  let since = Math.min(track.p.length - 1, Math.floor(until / STEP));
  if (!track.p[since]) return now;
  while (since > i && track.p[since - 1]) since--;
  if (since > i || !track.p[i]) [i, u] = [since, 0];
  let [a, b] = [track.p[i]!, track.p[i + 1] ?? track.p[i]!];
  const cut = track.cuts.find((c) => c.t > i * STEP && c.t <= (i + 1) * STEP);
  if (cut) {
    const s = cut.t / STEP - i;
    if (u < s) [b, u] = [cut.from, u / s];
    else [a, u] = [cut.to, s < 1 ? (u - s) / (1 - s) : 1];
  }
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
/** How many metres a mark at `now` has gone since the scene began: its feet, hooves and legs step by it, never by the clock. */
function gone(track: Track | undefined, t: number, now: Pair): number {
  if (!track) return 0;
  const far = (a: Pair | null | undefined, b: Pair | null | undefined) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0);
  const i = Math.floor(t / STEP);
  const jumps = (from: number, to: number) => track.cuts.find((c) => c.t > from && c.t <= to);
  if (!track.gone) {
    track.gone = [0];
    for (let k = 1; k < track.p.length; k++) {
      const c = jumps((k - 1) * STEP, k * STEP);
      track.gone.push(track.gone[k - 1]! + (c ? far(track.p[k - 1], c.from) + far(c.to, track.p[k]) : far(track.p[k - 1], track.p[k])));
    }
  }
  const c = jumps(i * STEP, t);
  return track.gone[Math.min(i, track.gone.length - 1)]! + (c ? far(track.p[i], c.from) + far(c.to, now) : far(track.p[i], now));
}
/** The way behind a mark, from where it stands back to `length` metres, at most `most` seconds long; it ends at a cut, or at a halt of `halt` seconds. */
function behind(track: Track | undefined, t: number, now: Pair, length: number, halt = Infinity, most = Infinity): Pair[] {
  const out: Pair[] = [now];
  let [left, still] = [length, 0];
  const cut = track?.cuts.findLast((c) => c.t <= t)?.t ?? -1;
  for (let i = Math.ceil(t / STEP) - 1; track && i >= 0 && i * STEP >= cut && left > 0 && t - i * STEP < most; i--) {
    const p = track.p[i];
    if (!p) break;
    const q = out[out.length - 1]!;
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < 0.5) {
      if ((still += STEP) >= halt) break;
      continue;
    }
    still = 0;
    out.push(p);
    left -= d;
  }
  return out;
}
/** The point `s` metres back along a way; past its end it goes straight on. */
function along(way: Pair[], s: number, heading: number): { x: number; y: number; h: number } {
  let h = heading;
  for (let i = 0; i + 1 < way.length; i++) {
    const [[ax, ay], [bx, by]] = [way[i]!, way[i + 1]!];
    const d = Math.hypot(bx - ax, by - ay);
    h = Math.atan2(-(ay - by), ax - bx);
    if (s <= d) return { x: ax + ((bx - ax) * s) / d, y: ay + ((by - ay) * s) / d, h };
    s -= d;
  }
  const [x, y] = way[way.length - 1]!;
  return { x: x - Math.cos(h) * s, y: y + Math.sin(h) * s, h };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A heading part of the way to another, the short way round. */
const turned = (a: number, b: number, u: number) => a + wrap(b - a) * clamp(u);

/**
 * Where a unit wants to look at one step of its track, clockwise from east: to the water when that is near, along its
 * way when it marches, to its foe in a fight.
 */
function wants(L: Track, i: number, on: Footing): number {
  const known = L.heads.get(i);
  if (known !== undefined) return known;
  const [p, w] = [L.p[i]!, L.was[i]!];
  const h = ((w.facing - 90) * Math.PI) / 180;
  // However long it has stood: it goes on looking the way it came (#977).
  const way = behind(L, i * STEP, p, 40 * w.mpu);
  const from = along(way, 12 * w.mpu, h);
  const come = way.slice(1).reduce((d, q, k) => d + Math.hypot(q[0] - way[k]![0], q[1] - way[k]![1]), 0);
  const e = 200;
  let hd = !on.map && on.shore(p[0], p[1]) < 1500 ? Math.atan2(on.shore(p[0], p[1] + e) - on.shore(p[0], p[1] - e), on.shore(p[0] - e, p[1]) - on.shore(p[0] + e, p[1])) : h;
  hd = turned(hd, Math.atan2(-(p[1] - from.y), p[0] - from.x), smooth(come / (30 * w.mpu)));
  if (w.foe && w.engage) hd = turned(hd, Math.atan2(-(w.foe[1] - p[1]), w.foe[0] - p[0]), w.engage);
  L.heads.set(i, hd);
  return hd;
}
/** The heading of a unit: what it wants over the seconds round `t`, so that it wheels and never spins; only a cut turns it at once. */
function headingOf(L: Track | undefined, t: number, on: Footing, h: number): number {
  if (!L) return h;
  const cut = [L.cuts.findLast((c) => c.t <= t)?.t ?? -Infinity, L.cuts.find((c) => c.t > t)?.t ?? Infinity] as const;
  const ok = (i: number) => i >= 0 && !!L.p[i] && i * STEP >= cut[0] && i * STEP < cut[1];
  const here = [Math.floor(t / STEP), Math.ceil(t / STEP)].find(ok);
  if (here === undefined) return h;
  const base = wants(L, here, on);
  let [sum, all] = [0, 0];
  for (const d of [-1, 1])
    for (let i = d < 0 ? here : here + 1, a = 0, last = base; ok(i) && Math.abs(i * STEP - t) < WHEEL; i += d) {
      const b = wants(L, i, on);
      a += wrap(b - last);
      last = b;
      const w = 1 + Math.cos((Math.PI * (i * STEP - t)) / WHEEL);
      sum += w * a;
      all += w;
    }
  return all > 0 ? base + sum / all : base;
}

/**
 * The place of every block of a unit in the column, as [row, file]: rank after rank from the front, and within a rank
 * the left ones to the left, the inner ones first, so that no block has to pass another when the column forms.
 */
const orders = new Map<string, Pair[]>();
export function columnOrder(ranks: number, wide: number, files: number): Pair[] {
  const key = `${ranks} ${wide} ${files}`;
  const known = orders.get(key);
  if (known) return known;
  const out: Pair[] = [];
  for (let r = 0; r < ranks; r++) {
    const slots = Array.from({ length: wide }, (_, i): Pair => [Math.floor((r * wide + i) / files), (r * wide + i) % files]);
    out.push(...slots.sort((p, q) => p[1] - q[1] || (p[1] < (files - 1) / 2 ? q[0] - p[0] : p[0] - q[0])));
  }
  orders.set(key, out);
  return out;
}

/** Blocks making room: how often, the share of what is missing each time, the room they want in block sizes, how gently two that meet head on pass. */
const ROOM = { rounds: 10, share: 0.4, apart: 1.04, soft: 0.35 };
interface Man {
  b: Block;
  /** 0 a unit standing in its square; 1 halfway between square and column, or broken up in a fight: then its own blocks make room too. */
  forming: number;
}
/**
 * Blocks make room for each other where units meet or a column forms: each pair that would stand in one another is moved
 * apart, a little in every round. Two that pass exactly through one another swap sides quickly instead of jumping.
 */
function makeRoom(men: Man[]): void {
  const size = (b: Block) => (b.L + b.W) / 4;
  const near: [Man, Man, number][] = [];
  const far = Math.max(0, ...men.map((q) => size(q.b))) * 4;
  const order = [...men].sort((p, q) => p.b.x - q.b.x);
  order.forEach((p, i) => {
    for (let j = i + 1; j < order.length && order[j]!.b.x - p.b.x < far; j++) {
      const q = order[j]!;
      if (Math.abs(q.b.y - p.b.y) >= far) continue;
      const D = (size(p.b) + size(q.b)) * ROOM.apart;
      // Two of one unit only want the distance they have in its square; while a column forms, room for each.
      const own = Math.min(D, Math.hypot(q.b.x - p.b.x, q.b.y - p.b.y));
      near.push([p, q, p.b.of === q.b.of ? own + (D - own) * p.forming : D]);
    }
  });
  if (!near.length) return;
  const move = new Map<Man, [number, number, number]>(men.map((q) => [q, [0, 0, 1]]));
  for (let k = 0; k < ROOM.rounds; k++) {
    for (const [p, q, D] of near) {
      const [dx, dy] = [q.b.x - p.b.x, q.b.y - p.b.y];
      const d = Math.hypot(dx, dy);
      if (d >= D) continue;
      const by = ((D - d) * ROOM.share) / (d + ROOM.soft * D);
      const [mp, mq] = [move.get(p)!, move.get(q)!];
      (mp[0] -= dx * by), (mp[1] -= dy * by), (mq[0] += dx * by), (mq[1] += dy * by);
      // Pushed from several sides it goes the middle way, not the sum of all.
      const n = 2 * (1 - d / D);
      (mp[2] += n), (mq[2] += n);
    }
    for (const [q, m] of move) (q.b.x += m[0] / m[2]), (q.b.y += m[1] / m[2]), (m[0] = 0), (m[1] = 0), (m[2] = 1);
  }
}

/** Places every tree keeps clear of: each spot a mark passes, one for every 60 m. */
export function clearings(scene: Scene): Pair[] {
  const seen = new Set<string>();
  const out: Pair[] = battlePlaces(scene);
  const add = (p: Pair) => {
    const k = `${Math.round(p[0] / 60)},${Math.round(p[1] / 60)}`;
    if (!seen.has(k)) seen.add(k), out.push(p);
  };
  // As wide as a rampart is in the widest picture of the scene.
  const far = Math.max(...scene.file.camera.map((k) => k.width_km)) / 1.28;
  for (const r of scene.file.ramparts ?? []) for (const p of rampartPlaces({ course: courseOf(r.points.map((q) => place(scene.route, q, scene.named))) }, CLOSE.unit * far * sizeAt(far) * (r.size ?? 1))) add(p);
  const man = manOf(PIECES["block.foot"]!.block[0]! * CLOSE.unit * far * sizeAt(far));
  for (const h of scene.file.halts ?? []) {
    if (!h.on) continue;
    const [x, y] = place(scene.route, h.on, scene.named);
    const tall = man * (scene.file.groups.find((g) => g.id === h.groups[0])?.size ?? 1);
    for (const [a, b] of haltClears(h.reach ?? 24)) add([x + a * tall, y + b * tall]);
  }
  const wide = new Map(scene.file.groups.map((g) => [g.id, groupKit(g.element)?.clear]));
  // On trial a unit that stands has open ground round it, from the first second on (troop-views.ts).
  const stood = onTrial(scene.file) ? new Set(scene.file.groups.filter((g) => /^counter\.(foot|horse|column)$/.test(g.element ?? "")).map((g) => g.id)) : null;
  const open = new Map(scene.file.groups.map((g) => [g.id, groupKit(g.element)?.open]));
  // Who is only ever on a page fells no tree.
  const unreal = new Set((scene.file.pages ?? []).filter((x) => !x.takes).flatMap((x) => x.groups));
  if (stood) for (const g of scene.file.groups) if (g.leader?.place) add(place(scene.route, g.leader.place, scene.named));
  // A line steps together on the way down: the ground of its widest picture stays open.
  const lined = new Set((stood ? scene.file.lines ?? [] : []).flatMap((l) => l.groups));
  let last: Pair | null = null;
  for (const [key, L] of tracks(scene))
    for (const p of unreal.has(key.slice(0, key.lastIndexOf("/"))) ? [] : L.p) {
      if (!p) continue;
      add(p);
      const still = stood?.has(key.slice(0, key.lastIndexOf("/"))) && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.5;
      last = p;
      const o = lined.has(key.slice(0, key.lastIndexOf("/"))) ? VIEWS.line.open_m : still ? VIEWS.open_m : open.get(key.slice(0, key.lastIndexOf("/"))) ?? 0;
      for (let a = -o; a < o; a += 120) for (let b = -o; b < o; b += 120) if (Math.hypot(a, b) < o) add([p[0] + a, p[1] + b]);
      const r = wide.get(key.slice(0, key.lastIndexOf("/")));
      if (r) for (let i = 0; i < 8; i++) add([p[0] + r * Math.cos((i * Math.PI) / 4), p[1] + r * Math.sin((i * Math.PI) / 4)]);
    }
  return out;
}

/** Sides the block style has no colour for stand in another's (none on the close stages today). */
export const sideOf = (side: string) => (side in COLOURS ? side : OTHERS);

/** The cities a campaign map shows at a moment, for what must not stand on them. */
export const standingCities = (scene: Scene, on: Footing, m: Pick<Moment, "cities">, v: Pick<View, "mpu">): CityStand[] =>
  citiesOf(Object.entries(scene.named).map(([id, [x, y]]) => ({ id, label: id, x, y })), on, { x: 0, y: 0, mpu: v.mpu }, {}, m.cities).filter((c) => c.shown > 0.3);
/** Whether two groups fight each other at a second, or stand in one another on the scene's word (`stands`). */
export const meets = (scene: Scene, a: Group, b: Group, t: number): boolean =>
  scene.file.fights.some((f) => ((f.a === a.id && f.b === b.id) || (f.a === b.id && f.b === a.id)) && t >= timeOf(f.from, scene.beats) - 2 && t <= timeOf(f.to, scene.beats) + 2) || mayStand(scene, a, "others", t) || mayStand(scene, b, "others", t);
/** Whether the scene says that a group stands there at a second, and why (`stands`; for the water `afloat`). */
export const mayStand = (scene: Scene, g: Group, where: Hinder, t: number): boolean =>
  (where === "water" ? (g.afloat ?? []) : (g.stands ?? []).filter((q) => q.in === where)).some((q) => t >= timeOf(q.from, scene.beats) && t <= timeOf(q.to, scene.beats));

/** What stands around an army of a campaign map over a while: how wide the picture is, its cities, the other armies there. */
function around(scene: Scene, g: Group, on: Footing): Around {
  const mine = scene.file.groups.indexOf(g);
  const over = (from: number, to: number) => [0, 0.25, 0.5, 0.75, 1].map((u) => from + (to - from) * u);
  return {
    sights: (from, to) =>
      over(from, to).map((t) => {
        const m = momentOf(scene, t);
        const wide = 1280 * m.view.mpu;
        const others = scene.file.groups.flatMap((q, i): Pair[] => {
          const mark = q !== g && q.men ? m.marks.find((k) => k.group === q.id && k.alpha > 0.3) : undefined;
          if (!mark || meets(scene, g, q, t)) return [];
          const now = menAt(scene, q.id, t).k;
          // One slab stands for those whose number nobody gives: it has one place, so the men make room for it.
          if (m.troops !== "men") {
            const [L, W] = style.campaign.count.slab.map((v) => (v * style.campaign.count.share * wide) / 2) as [number, number];
            return [-1, -0.5, 0, 0.5, 1].flatMap((a) => [-1, -0.5, 0, 0.5, 1].map((b): Pair => [mark.x + a * L, mark.y + b * W]));
          }
          // Of two armies of men the one named first in the scene has its place first.
          return i < mine ? marching(scene, q, mark, t, wide, on).filter((w) => w.shown > 0.3 && !w.low).map((w): Pair => [w.x, w.y]) : [];
        });
        return { wide, cities: standingCities(scene, on, m, m.view), others };
      }),
    allowed: (from, to) => new Set(HINDERS.filter((h) => over(from, to).some((t) => mayStand(scene, g, h, t)))),
  };
}

/** The men of an army where a campaign map draws them as men (host.ts), from its way through the scene. */
export function marching(scene: Scene, g: Group, n: Mark, t: number, wide: number, on: Footing): Walker[] {
  return walkers(scene, n, t, wide, on, wayOf(scene, g, n, wide, on));
}
/** Where the studio had to move an army or draw it with fewer men to find it room, and where it found none. */
export const movedArmy = (scene: Scene, g: Group, n: Mark, wide: number, on: Footing) => movedOf(scene, on, wayOf(scene, g, n, wide, on));
/** The seconds at which the camera jumps or the scene comes on screen. */
const begins = (scene: Scene): number[] => [...new Set([...shownSpans(scene).map(([a]) => a), ...scene.file.camera.slice(1).filter((k) => k.seconds === 0).map((k) => timeOf(k.at, scene.beats))])];
/**
 * The seconds at which a new picture begins while a mark stands: the camera jumps, or the scene comes on screen. What the
 * eye did not see is over by then, so nobody runs after his army into the new picture.
 */
function anew(scene: Scene, track: Track): number[] {
  if (track.anew) return track.anew;
  return (track.anew = begins(scene).filter((t) => {
    const i = Math.floor(t / STEP);
    const [a, b] = [track.p[i], track.p[i + 1]];
    return a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01 * 1280 * Math.max(track.was[i]!.mpu, track.was[i + 1]!.mpu) && track.cuts.every((c) => Math.abs(c.t - t) > STEP);
  }));
}
/** Whether between two seconds the picture began anew for a mark: the camera jumped, the scene came on, or it was put elsewhere at once. */
export function beganAnew(scene: Scene, of: string, from: number, to: number): boolean {
  const within = (t: number) => t > from && t <= to;
  return (tracks(scene).get(of)?.cuts ?? []).some((c) => within(c.t)) || begins(scene).some(within);
}
function wayOf(scene: Scene, group: Group, n: Mark, wide: number, on: Footing): Marching {
  const track = tracks(scene).get(keyOf(n))!;
  return {
    group,
    course: { step: STEP, at: track.p, cuts: [...track.cuts.map((c) => c.t), ...anew(scene, track)].sort((a, b) => a - b) },
    wideAt: (T) => 1280 * (track.was[Math.min(track.was.length - 1, Math.max(0, Math.round(T / STEP)))]?.mpu ?? wide / 1280),
    place: (p) => place(scene.route, p, scene.named),
    round: around(scene, group, on),
  };
}

const landed = new WeakMap<Scene, Map<string, Pair[]>>();
/** Where the boats of each mark lie still while men of a battle step out of them. */
function landings(scene: Scene, all: Tracks): Map<string, Pair[]> {
  const known = landed.get(scene);
  if (known) return known;
  const out = new Map<string, Pair[]>();
  for (const step of scene.file.battles.flatMap((b) => b.steps)) {
    if (step.do !== "land") continue;
    for (const [key, { p }] of all) {
      if (!step.from.includes(key.slice(0, key.lastIndexOf("/")))) continue;
      let i = Math.ceil(timeOf(step.at, scene.beats) / STEP);
      while (p[i] && p[i + 1] && Math.hypot(p[i + 1]![0] - p[i]![0], p[i + 1]![1] - p[i]![1]) > 0.1) i++;
      if (p[i]) (out.get(key) ?? out.set(key, []).get(key)!).push(p[i]!);
    }
  }
  landed.set(scene, out);
  return out;
}
/** How far and where a boat of length `s` goes on towards the land until its end is on the bank; nowhere if none lies within reach. */
function ashoreFrom(on: Footing, [x, y]: Pair, s: number): Pair {
  const out: Pair = [0, 0];
  const e = 0.2 * s;
  for (let i = 0; i < 6; i++) {
    const [px, py] = [x + out[0], y + out[1]];
    const d = -on.shore(px, py) - 0.42 * s;
    if (d <= 0) break;
    const [gx, gy] = [on.shore(px + e, py) - on.shore(px - e, py), on.shore(px, py + e) - on.shore(px, py - e)];
    const l = Math.hypot(gx, gy);
    if (l < 1e-6) break;
    (out[0] += (gx / l) * d), (out[1] += (gy / l) * d);
  }
  const near = smooth((1.9 * s - Math.hypot(...out)) / (0.5 * s));
  return [out[0] * near, out[1] * near];
}

const taken = new WeakMap<Scene, { on: Footing; of: Map<string, TakeOver> }>();
/** The blocks of the battles as they are seen: a unit that was there before its battle begins from where it stood (take-over.ts). */
function fighting(scene: Scene, on: Footing, t: number, troops: Troops): Block[] {
  let list = battleBlocks(scene, on, t, troops);
  if (!list.length || on.map) return list;
  let kept = taken.get(scene);
  if (kept?.on !== on) taken.set(scene, (kept = { on, of: new Map() }));
  for (const b of scene.file.battles) {
    const from = timeOf(b.from, scene.beats);
    if (t < from || from <= 0) continue;
    const mine = new Set(b.units.map((u) => u.group));
    const its = (q: Block) => mine.has(q.of.slice(0, q.of.lastIndexOf("/")));
    const key = `${b.id}/${troops}`;
    let take = kept.of.get(key);
    if (!take) {
      const m = momentOf(scene, from - 1e-3);
      // What flies from man to man asks for this very list: it is left out here.
      const before = planAt(scene, on, from - 1e-3, undefined, { ...m, effects: { ...m.effects, volleys: [], halts: [] } }, "troops");
      kept.of.set(key, (take = takeOver(from, before.blocks.filter(its), battleBlocks(scene, on, from, troops).filter(its))));
    }
    const own = onTheirWay(take, list.filter(its), t, on);
    let i = 0;
    list = list.map((q) => (its(q) ? own[i++]! : q));
    const left = onTrial(scene.file) && b.until !== undefined ? (timeOf(b.until, scene.beats) - t) / AFTER.fade : 1;
    if (left < 1) list = list.map((q) => (its(q) && (q.fallen || q.act?.flee) ? { ...q, there: Math.max(0, left) } : q));
  }
  return list;
}

/** On trial (#977), and only where a battle ends before its scene: how many seconds the fallen and the last who flee take to fade, and how long units may still walk to their places. */
const AFTER = { fade: 1.5, walk: 6 };
/** The groups after their battle, as they are seen: every man starts where he stood when it ended, and walks to his place in the unit. */
function handBack(scene: Scene, on: Footing, t: number, blocks: Block[]): Block[] {
  for (const b of scene.file.battles) {
    const until = b.until === undefined ? Infinity : timeOf(b.until, scene.beats);
    if (t < until || t > until + AFTER.walk) continue;
    let kept = taken.get(scene);
    if (kept?.on !== on) taken.set(scene, (kept = { on, of: new Map() }));
    const key = `${b.id}/back`;
    let take = kept.of.get(key);
    if (!take) kept.of.set(key, (take = takeOver(until, fighting(scene, on, until - 1e-3, "men"), planAt(scene, on, until, undefined, undefined, "marks").blocks, true)));
    blocks = onTheirWay(take, blocks, t, on);
  }
  return blocks;
}

/** Does the group fight at `t`, or do its men still walk to their places after it? Then its banner goes by the men and not by its mark. */
const fought = (s: Scene, group: string, t: number): boolean =>
  s.file.battles.some((b) => b.units.some((u) => u.group === group) && t >= timeOf(b.from, s.beats) && (b.until === undefined || t < timeOf(b.until, s.beats) + AFTER.walk));
/**
 * On trial: the banners of a group whose men are in a battle, each behind the men of its unit who stand. In a fight they look
 * every way and turn about in a second; the banner follows what they did over the last seconds, and stands among them while
 * they look nowhere in particular.
 */
function bannersInFight(scene: Scene, g: Group, on: Footing, t: number, wide: number, blocks: readonly Block[]): LeaderStand[] {
  const standing = (l: readonly Block[], of?: string) => l.filter((b) => (of ? b.of === of : b.of.slice(0, b.of.lastIndexOf("/")) === g.id) && !b.fallen && b.side !== "trodden");
  const seenAt = (of: string, l: readonly Block[], T: number) => {
    const sum = (f: (b: Block) => number) => l.reduce((a, b) => a + f(b) / l.length, 0);
    const [x, y, c, s] = [sum((b) => b.x), sum((b) => b.y), sum((b) => Math.cos(b.h)), sum((b) => Math.sin(b.h))];
    const h = Math.atan2(s, c);
    // As deep as a full rectangle of this spread is.
    const deep = Math.sqrt(12 * sum((b) => ((b.x - x) * Math.cos(h) - (b.y - y) * Math.sin(h)) ** 2)) + l[0]!.L;
    const n = { group: g.id, index: Number(of.slice(of.lastIndexOf("/") + 1)), x, y, alpha: sum((b) => b.there ?? 1) } as Mark;
    const leader = bannerClose(scene, g, n, h, deep, wide, T, on);
    return leader && { leader, x, y, off: [(leader.x - x) * Math.hypot(c, s), (leader.y - y) * Math.hypot(c, s)] as Pair };
  };
  return [...new Set(standing(blocks).map((b) => b.of))].flatMap((of) => {
    const now = seenAt(of, standing(blocks, of), t);
    if (!now) return [];
    if (g.leader!.place) return [now.leader];
    const offs = [now.off];
    for (let ago = 0.5; ago <= 6; ago += 0.5) {
      const l = inBattle(scene, g.id, t - ago) ? standing(fighting(scene, on, t - ago, "men"), of) : [];
      const then = l.length ? seenAt(of, l, t) : null;
      if (then) offs.push(then.off);
    }
    const [x, y] = [0, 1].map((i) => (i ? now.y : now.x) + offs.reduce((a, q) => a + q[i]!, 0) / offs.length) as Pair;
    return [{ ...now.leader, x, y, z: bannerFoot(on, x, y, now.leader.side) }];
  });
}

/** Which man of the picture it is: `k` counts him within his unit (men.ts). */
export const soldierId = (q: Block, k: number): string => `${q.of} ${q.act!.unit} ${k}`;
/** Where the men of these blocks stand, in every look of the troops. */
export function soldiersOf(blocks: readonly Block[], on: Footing, t: number): Soldier[] {
  return figures(blocks, t).flatMap((f) => {
    const { q, act } = f;
    // Women, children and men with bundles neither throw nor are thrown at; a portrait's guard and a sail do nothing.
    if (act.folk || act.kind === "horse" || act.shown < 0.5) return [];
    const { kind, id, up = 0, fled = -1 } = act;
    if (kind === "elephant") return [{ id: soldierId(q, id), x: q.x, y: q.y, z: q.z - q.H / 2, tall: q.H, low: 0, flees: false, h: q.h, side: q.side }];
    // A rider holds it a horse's back higher; who sits in a boat keeps his.
    const arm = kind === "man" ? { arm: 0.6 } : kind === "rider" ? { arm: 1.02, rides: true as const } : {};
    return [{ id: soldierId(q, f.k), x: f.x, y: f.y, z: kind === "crew" ? q.z - q.H / 2 : on.height(f.x, f.y) + up, tall: sizeOfMen(q).tall, low: f.low, flees: fled > 0, h: f.h, side: q.side, ...arm }];
  });
}
/** Men worked out for other seconds than the picture's, by scene and ground: a volley asks for the same few again and again. */
const asked = new WeakMap<Scene, WeakMap<Footing, Map<string, Soldier[]>>>();
/** The blocks a group's marks stand for at a second, without what effects make of them. */
const plainly = (scene: Scene, bare: Footing, group: string, t: number, v: View, m: Moment = momentOf(scene, t)): Block[] =>
  planAt(scene, bare, t, v, { ...m, marks: m.marks.filter((q) => q.group === group), leaders: [], effects: { ...m.effects, volleys: [], halts: [] } }, "marks").blocks;
const beastsAt = (scene: Scene, bare: Footing, group: string, t: number, v: View): { id: string; x: number; y: number }[] => {
  const T = Math.min(scene.seconds, Math.max(0, t));
  return figures(plainly(scene, bare, group, T, v).filter((q) => q.side !== "trodden"), T).flatMap((f) => (f.act.shown > 0.5 && (f.act.kind === "horse" || f.act.kind === "elephant") ? [{ id: soldierId(f.q, f.k), x: f.x, y: f.y }] : []));
};
function soldiersAt(scene: Scene, bare: Footing, group: string, t: number, v: View): Soldier[] {
  let by = asked.get(scene);
  if (!by) asked.set(scene, (by = new WeakMap()));
  let all = by.get(bare);
  if (!all) by.set(bare, (all = new Map()));
  const T = Math.min(scene.seconds, Math.max(0, t));
  const fights = inBattle(scene, group, T);
  // A battle keeps its metres however wide the picture is; only a bank under it does not.
  const key = fights && !scene.file.ramparts.length ? `${group} ${T}` : `${group} ${T} ${v.mpu}`;
  let men = all.get(key);
  if (!men) {
    if (all.size > 600) all.clear();
    const m = momentOf(scene, T);
    const on = raisedOn(bare, m.effects.ramparts as RampartNow[], CLOSE.unit * v.mpu * sizeAt(v.mpu));
    const own = (q: Block) => q.of.startsWith(`${group}/`);
    const blocks = fights ? fighting(scene, on, T, "men") : plainly(scene, bare, group, T, v, m);
    all.set(key, (men = soldiersOf(blocks.filter(own), on, T)));
  }
  return men;
}

/** Where a group's men stand as the picture draws them: from the south-west corner to the north-east one. Null for whoever stands on his mark itself. */
export function groupStand(scene: Scene, bare: Footing, group: string, t: number, v: View): [Pair, Pair] | null {
  if (!bare.map || !scene.file.groups.find((g) => g.id === group)?.men) return null;
  const m = momentOf(scene, t);
  // Also while they fade in, or a sign that comes with them would jump.
  const marks = m.marks.filter((q) => q.group === group).map((q) => ({ ...q, alpha: 1 }));
  const men = planAt(scene, bare, t, v, { ...m, marks, leaders: [] }, "marks").blocks.filter((q) => q.of.startsWith(`${group}/`) && q.side !== "trodden" && (q.act?.shown ?? 1) > 0.5 && !q.fallen);
  if (!men.length) return null;
  const [x, y] = [men.map((q) => q.x), men.map((q) => q.y)];
  return [[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]];
}
const came = new WeakMap<Scene, Map<string, Pair | null>>();
/**
 * The signs of a second, those of a group on its men as drawn (#905): on the campaign map they leave the group's own place free for a
 * commander's banner, so a pin there points beside them. `led`: groups whose banner is in the picture; their signs hang on it.
 */
export function signsOnMen(scene: Scene, bare: Footing, m: Moment, v: View, led: (group: string) => boolean): SignNow[] {
  return m.signs.map((n) => {
    const group = onGroup(n.sign.on);
    const men = group !== null && !led(group) ? groupStand(scene, bare, group, m.t, v) : null;
    if (!men) return n;
    const middle = ([a, b]: [Pair, Pair]): Pair => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let all = came.get(scene);
    if (!all) came.set(scene, (all = new Map()));
    let first = all.get(n.sign.id);
    if (first === undefined) {
      const t = timeOf(n.sign.from, scene.beats);
      const then = groupStand(scene, bare, group!, t, cameraAt(scene, t));
      all.set(n.sign.id, (first = then && middle(then)));
    }
    return { ...n, at: middle(men), first: first ?? middle(men), men };
  });
}

/** What the scene's own camera sees at a second, kept: a volley asks for each of its javelins. */
const cameras = new WeakMap<Scene, Map<number, View>>();
export function cameraAt(scene: Scene, t: number): View {
  let all = cameras.get(scene);
  if (!all) cameras.set(scene, (all = new Map()));
  let v = all.get(t);
  if (!v) all.set(t, (v = momentOf(scene, Math.min(scene.seconds, Math.max(0, t))).view));
  return v;
}

/**
 * One second of the scene. `view` is the scene's camera unless the editor's free view replaces it. `what`: all of it, only its
 * `troops`, without dust and trodden earth, or only the blocks its `marks` stand for, without battles either.
 */
export function planAt(scene: Scene, bare: Footing, t: number, view?: View, m: Moment = momentOf(scene, t), what: "all" | "troops" | "marks" = "all"): Plan {
  const all = tracks(scene);
  const v = view ?? m.view;
  const mpu = v.mpu;
  // How many metres one of a piece's own units is, here.
  const u0 = mpu * sizeAt(mpu);
  const ramparts = m.effects.ramparts as RampartNow[];
  const on = raisedOn(bare, ramparts, CLOSE.unit * u0);
  const blocks: Block[] = [];
  const men: (Man & { stand: () => void })[] = [];
  /** Blocks that are turning into the men who stand in them (troop-views.ts). */
  const lids: typeof men = [];
  const props: Prop[] = [];
  const portraits: Portrait[] = [];
  const leaders: LeaderStand[] = [];
  const walking: Pair[] = [];
  const trods: Trod[] = [];
  const armies: Plan["armies"] = [];
  const flat: Flat = { wakes: [], rings: [], ropes: [], dashes: [] };
  const camps: Camps = { parts: [], soil: [], flames: [], smoke: [], glows: [] };
  const country = on.map ? null : countryOf(scene, (p) => place(scene.route, p, scene.named));
  const land: CountryNow = { camps: [], villages: [] };
  const night = Math.min(1, Math.max(0, ...m.moods.filter((q) => q.mood === "night").map((q) => q.strength)));
  const canoes: { x: number; y: number; z: number; h: number; s: number; alpha: number }[] = [];
  const horses: { x: number; y: number; z: number; alpha: number; size: number; drawn: Block; ring: Flat["rings"][number] }[] = [];
  const rafts = m.marks.filter((q) => q.element === "raft" && q.alpha > 0.5);
  const slope = (x: number, y: number, d: number): [number, number, number] => {
    const [a, b] = [on.height(x - d, y) - on.height(x + d, y), on.height(x, y + d) - on.height(x, y - d)];
    const l = Math.hypot(a, 2 * d, b);
    return [a / l, (2 * d) / l, b / l];
  };
  let of = "";
  const seen = (alpha: number) => (alpha < 1 ? { there: alpha } : {});
  const block = (s: Stand, size: readonly number[], side: string, mark: MarkSign, part: Block["part"] = [0, 0, 1, 1]) => blocks.push({ ...s, of, L: size[0]!, W: size[1]!, H: size[2]!, side: sideOf(side), mark, part });
  /** Metres the mark now being drawn has gone. */
  let walked = 0;
  /** What the block pushed last does. */
  const acts = (kind: Act["kind"], id: number, unit: number, rest: Partial<Act> = {}) => {
    blocks[blocks.length - 1]!.act = { kind, id, rank: 0, unit, shown: 1, walked, go: 0, war: 0, flee: 0, lunge: 0, ...rest };
  };

  /** How tall a man of this group is: as in the battle whose wall it is, else as the picture shows its units. */
  const manHere = (n: Mark) => (on.map ? style.campaign.men.tall * 1280 * mpu : manOf(wallOf(scene, n.group) ? LENGTH : PIECES["block.foot"]!.block[0]! * CLOSE.unit * u0));
  /** What a group of the collection knows of its men's size, of the way it came, and of what is done with it. */
  const onTheWay = (n: Mark, track: Track | undefined, h: number, speed: number) => {
    const man = manHere(n);
    const g = scene.file.groups.find((q) => q.id === n.group);
    const siege = siegeOf(scene, n.group, t);
    const gathers = g?.gathers && [timeOf(g.gathers.from, scene.beats), timeOf(g.gathers.to, scene.beats)];
    const more = { man, ...(siege ? { siege } : {}), ...(gathers ? { gathered: clamp((t - gathers[0]!) / (gathers[1]! - gathers[0]!)) } : {}) };
    if (!groupKit(n.element)?.moves) return more;
    // A people is long and slow: its way counts from where it came into the picture, not a minute only.
    const way = behind(track, t, [n.x, n.y], 1280 * mpu);
    return { ...more, way: { back: (s: number) => along(way, s, h), go: clamp(speed / (0.5 * man)) } };
  };
  /** The kind of unit a mark is and its make: the campaign map counts with blocks and keeps its own. */
  const made = (n: Mark) => madeFor(pieceOf(n.element, n.side), !!on.map || showsAlive(scene.file.troops));
  /** On trial units on close ground have a make and a size of their own, and blocks may be turning into men (troop-views.ts). */
  const trial = !on.map && onTrial(scene.file);
  const change = trial ? changing(scene, t) : null;
  const pieceAt = (n: Mark, look: "blocks" | "men") => (trial ? unitOnTrial(pieceOf(n.element, n.side), look, scene.file.groups.find((q) => q.id === n.group) ?? {}) : PIECES[made(n)]!);
  const u1 = trial ? mpu * unitSize(mpu) : u0;
  /** A unit standing in its square, or stretched into two files along the way it came (`column` 0 to 1). */
  const unit = (n: Mark, id: number, h: number, speed: number, column: number, way: Pair[], columnWas = column, look: "blocks" | "men" = m.troops === "blocks" ? "blocks" : "men") => {
    const name = made(n);
    const p = pieceAt(n, look);
    const most = "count" in p ? (p.count as number) : Infinity;
    // On the campaign map the army on the march is the arrow: three files of larger blocks, or it is lost on the land.
    // With weight a unit is as large on its way as in its fight, or it would swell when that begins.
    const heavy = trial ? look === "blocks" : !on.map && m.troops === "blocks" && weighty(scene.file);
    const k0 = (heavy && !trial && scene.file.battles.length ? tempo.unit_m : CLOSE.unit * u1) * (n.size ?? 1) * (on.map ? 1 + (style.campaign.column.larger - 1) * column : 1);
    const files = on.map ? style.campaign.column.files : 2;
    const track = all.get(keyOf(n));
    const swims = trial && look === "blocks" && scene.file.groups.find((q) => q.id === n.group)?.over;
    const wild = Math.max(0.55 + Math.min(0.45, speed / 60), n.engage ?? 0);
    const size = p.block.map((q) => q * k0);
    // In a fight the unit leans on its foe, slowly to and fro; the one that loses is pushed back and loosens (nobody falls).
    let [ox, oy] = [0, 0];
    const crack = n.crack ?? 0;
    if (n.foe && n.engage) {
      const D = Math.hypot(n.foe[0] - n.x, n.foe[1] - n.y) || 1;
      const deep = p.ranks * p.gap[0]! * k0;
      // Between two foes, while it turns from one to the other, it stands upright instead of being thrown across.
      const k = smooth(D / (0.8 * deep)) / D;
      const [dx, dy] = [(n.foe[0] - n.x) * k, (n.foe[1] - n.y) * k];
      // It closes up to a foe within reach, and only leans towards one farther off.
      const close = Math.max(0, (Math.min(D, 3 * deep) - deep) / 2);
      const push = ((Math.sin(t * 2.1 + n.index * 0.9) * 0.07 - crack * 0.5) * deep + close + (0.3 * deep - close) * smooth((D - 3 * deep) / (2 * deep))) * n.engage;
      const slide = Math.sin(t * 1.25) * 0.12 * deep * n.engage;
      [ox, oy] = [dx * push - dy * slide, dy * push + dx * slide];
    }
    const mid = on.height(n.x, n.y);
    // Come up to a rampart, it draws out along it: each file becomes two or three, so that nobody passes another.
    const wall = on.map ? null : manning(bare, ramparts, CLOSE.unit * u0, n.x, n.y);
    // On its way down again it closes up: the way back to his place in the square is a way too.
    const was0 = wall && wall.spread > 0 && wall.spread < 1 ? was(track, Math.max(0, t - 0.5), [n.x, n.y], t) : null;
    const leaves = !!was0 && (manning(bare, ramparts, CLOSE.unit * u0, ...was0)?.spread ?? 0) > wall!.spread;
    const order = columnOrder(p.ranks, p.files, files);
    // While the column forms or closes up a block goes less or farther than its unit: its men step by their own way.
    const walks = (dx: number, row: number, far: number) => {
      const ahead = (c: number) => ((1 - c) * dx - c * row * p.gap[0]!) * k0;
      const own = Math.abs(speed + (ahead(column) - ahead(columnWas)) / 0.25);
      return { walked: far + ahead(column), go: Math.min(1, own / size[0]! / 0.35) };
    };
    for (let r = 0; r < p.ranks; r++) {
      // Ranks follow the front rank a moment later, so a unit flows instead of sliding like a stamp.
      const later = (0.18 * r * p.ranks) / 5;
      const at = was(track, t - later, [n.x, n.y], t);
      for (let f = 0; f < p.files; f++) {
        const k = r * p.files + f;
        if (k >= most) continue;
        // On trial a block that turns into men sinks, and its men straighten up where it stood.
        const turns = change === null ? null : sinks(change, r, p.ranks);
        const loose = (p.loose ?? 0.25) * (1 + 6 * crack);
        let dx = -(r - (p.ranks - 1) / 2) * p.gap[0]! + (H(k, 4) - 0.5) * 2 * loose;
        let dy = ((p.files - 1) / 2 - f) * p.gap[1]! + (H(k, 13) - 0.5) * 2 * loose;
        if (p.groups_of) {
          // Groups like a chessboard: the middle row stands off to the side.
          const [a, b] = [Math.floor(r / p.groups_of), Math.floor(f / p.groups_of)];
          dx -= (a - 1) * 9;
          dy -= (b - 1) * 13 + (a === 1 ? 9.5 : -3);
        }
        let [x, y, hd] = [at[0] + (dx * Math.cos(h) + dy * Math.sin(h)) * k0 + ox, at[1] + (-dx * Math.sin(h) + dy * Math.cos(h)) * k0 + oy, h];
        if (column > 0) {
          const [row, file] = order[k]!;
          const back = row * p.gap[0]! * k0;
          const c = along(way, back, h);
          // Round a bend a block turns over its own length and a half, not at the corner.
          const [front, rear] = [along(way, Math.max(0, back - 1.2 * size[0]!), h), along(way, back + 1.2 * size[0]!, h)];
          if (Math.hypot(front.x - rear.x, front.y - rear.y) > 1) c.h = Math.atan2(-(front.y - rear.y), front.x - rear.x);
          const side = ((files - 1) / 2 - file) * p.gap[1]! * k0;
          const [cx, cy] = [c.x + side * Math.sin(c.h), c.y + side * Math.cos(c.h)];
          x += (cx - x) * column;
          y += (cy - y) * column;
          hd = h + Math.atan2(Math.sin(c.h - h), Math.cos(c.h - h)) * column;
        }
        /** What a man goes along the rampart to his place on it, besides the way of his unit. */
        let aside = 0;
        if (wall) {
          const slot = f * p.ranks + r;
          const c = wall.place(Math.floor(slot / 2), slot % 2, Math.ceil((p.ranks * p.files) / 2), Math.min(p.gap[1]!, 1.14 * p.block[1]!) * k0);
          aside = Math.abs((c.x - x) * Math.sin(h) + (c.y - y) * Math.cos(h)) * (leaves ? 2 - wall.spread : wall.spread);
          x += (c.x - x) * wall.spread;
          y += (c.y - y) * wall.spread;
          hd = turned(hd, c.h, wall.spread);
        }
        const w = t * 7.5 + H(k, id) * 6;
        const step = heavy ? stride(name, gone(track, Math.max(0, t - later), at), speed, size[0]!, r, f, k) : null;
        if (step) (x += Math.cos(hd) * step.ahead), (y -= Math.sin(hd) * step.ahead);
        const hop = step ? step.up : Math.max(0, Math.sin(w)) * 4.2 * wild * k0;
        const tall = kindOfPiece(name) === "block.gauls" ? size[2]! * gaulish(k) : size[2]!;
        // Close up every block carries the sign, so that it cannot scramble; the campaign map keeps one over the army.
        const part: Block["part"] = p.each || !on.map ? [0, 0, 1, 1] : [(p.ranks - 1 - r) / p.ranks, f / p.files, 1 / p.ranks, 1 / p.files];
        // On the campaign map a unit covers whole mountains: it stays nearly level; only a column follows the land.
        block({ x, y, z: 0, h: hd, pitch: step ? step.pitch : 0.09 * Math.cos(w) * wild, ...(step ? { roll: step.roll } : {}), ...seen(n.alpha) }, [size[0]!, size[1]!, tall], n.side, p.mark as MarkSign, part);
        if (!on.map && !(trial && look === "blocks")) acts(n.element === "counter.horse" ? "rider" : "man", k, id, { rank: r, ...walks(dx, order[k]![0], gone(track, Math.max(0, t - later), at) + aside), war: n.engage ?? 0, ...(turns ? { up: -(1 - turns.up) * VIEWS.change.low * manOf(size[0]!) } : {}) });
        const b = blocks[blocks.length - 1]!;
        if (!on.map && !p.each) b.front = r === 0 ? 1 : Math.max(column, wall?.spread ?? 0);
        // Its height follows once every block has found its place.
        const stand = () => {
          if (!on.map) b.y += (inRow(on, b.x, b.y, size[0]!) - b.y) * (1 - (wall?.spread ?? 0));
          const own = on.height(b.x, b.y);
          b.z = (on.map ? own + ((mid - own) * 2 * (1 - column)) / 3 : own) + (step ? leaning([size[0]!, size[1]!, tall], step.pitch, step.roll) : tall / 2) + hop;
          if (on.map) return;
          const { up, foot } = level(on, b.x, b.y, size[0]!);
          [b.up, b.H, b.z] = [up, tall + foot, b.z - foot / 2];
          if (turns && look === "blocks") b.z -= turns.down * 1.3 * b.H;
          // Over water: swimming, or each block on a raft.
          const wet = swims ? smooth(-on.shore(b.x, b.y) / (0.35 * size[0]!)) : 0;
          // On rafts: each block on one of its own, longer than itself, from bank to bank.
          if (swims === "rafts" && wet > 0) {
            const s = 2.1 * size[0]!;
            props.push({ kind: "raft", x: b.x, y: b.y, z: own + 0.02 * s, h: b.h, s, there: wet * n.alpha });
            b.z += 0.1 * s * wet;
          } else if (wet > 0) {
            // A block in the water comes apart into its swimmers and closes up again on the far bank.
            for (let i = 0; i < 6; i++) {
              const [dx, dy] = [((i % 2) - 0.5) * 0.75 + (H(k, 50 + i) - 0.5) * 0.3, (Math.floor(i / 2) - 1) * 0.36 + (H(k, 60 + i) - 0.5) * 0.12];
              const [px, py] = [b.x + size[0]! * wet * (dx * Math.cos(b.h) + dy * Math.sin(b.h)), b.y + size[0]! * wet * (dy * Math.cos(b.h) - dx * Math.sin(b.h))];
              const small = 0.24 * size[0]!;
              blocks.push({ ...b, x: px, y: py, z: own + small * (0.25 + 0.12 * Math.sin(3 * t + i + k)), L: small, W: small, H: small, mark: "none", part: [0, 0, 1, 1], there: wet * n.alpha });
              flat.rings.push({ x: px, y: py, z: own, r: 0.85 * small, id: 31 * id + 7 * k + i, alpha: wet * n.alpha });
            }
            b.there = (b.there ?? 1) * (1 - wet);
          }
        };
        men.push({ b, forming: Math.max(4 * column * (1 - column), wall ? 4 * wall.spread * (1 - wall.spread) : 0, Math.min(1, 2 * crack)), stand });
      }
    }
  };

  /** On trial an army on the march is a chain of small blocks on its track, wagons between them. */
  const chain = (n: Mark, g: Group, id: number, go: number) => {
    const at = m.marks.filter((q) => q.element === "camp").map((q) => ({ x: q.x, y: q.y, r: VIEWS.camp.half_m })).sort((p, q) => Math.hypot(p.x - n.x, p.y - n.y) - Math.hypot(q.x - n.x, q.y - n.y))[0] ?? null;
    const size = VIEWS.chain.block.map((q) => q * CLOSE.unit * u1);
    for (const w of chainAt(country!.tracks[g.chain!.track]!, [n.x, n.y], unitOnTrial(pieceOf(n.element, n.side), "blocks", g).count, g.chain!.wagon_after, mpu, at)) {
      const shown = w.shown * n.alpha;
      if (shown <= 0.02) continue;
      walking.push([w.x, w.y]);
      if (w.wagon) {
        cart(camps, { ...w, shown }, 31 * id, go, mpu, { H, t, mpu, size: sizeAt(mpu), height: on.height, map: false, id, side: sideOf(n.side), marks: m.marks });
        continue;
      }
      const hop = Math.max(0, Math.sin(6 * t + 6 * H(w.i, id))) * 1.6 * CLOSE.unit * u1 * go;
      block({ x: w.x, y: w.y, z: on.height(w.x, w.y) + (size[2]! * shown) / 2 + hop, h: w.h, up: level(on, w.x, w.y, size[0]!).up }, size.map((q) => q * shown), n.side, PIECES[pieceOf(n.element, n.side)]!.mark as MarkSign);
      blocks[blocks.length - 1]!.front = 1;
    }
  };
  for (const n of m.marks) {
    if (n.alpha <= 0.02) continue;
    const [a, there] = [n.alpha, seen(n.alpha)];
    of = keyOf(n);
    const track = all.get(keyOf(n));
    const h = ((n.facing - 90) * Math.PI) / 180;
    const id = n.index + n.group.length * 7;
    const old = was(track, t - 0.25, [n.x, n.y], t);
    const speed = Math.hypot(n.x - old[0], n.y - old[1]) / 0.25;
    walked = gone(track, t, [n.x, n.y]);
    const z = on.height(n.x, n.y);
    const bob = Math.sin(t * 2.1 + id * 1.7);
    const [cx, cy] = [Math.cos(h), -Math.sin(h)];
    if (n.element === "boat") {
      const big = (n.size ?? 1) > 1.2;
      // On trial a boat is as large as its `size` says; elsewhere there are two sizes.
      const s = (trial ? CLOSE.boat * (n.size ?? 1) : big ? CLOSE.large_boat : CLOSE.boat) * u0;
      const roll = { roll: 0.05 * Math.sin(t * 2.4 + id), pitch: 0.035 * bob, ...there };
      // Boats that men step out of lie at the bank, wherever in the shallows their mark stands.
      const bank = landings(scene, all).get(of)?.reduce<Pair | null>((p, q) => (p && Math.hypot(p[0] - n.x, p[1] - n.y) < Math.hypot(q[0] - n.x, q[1] - n.y) ? p : q), null);
      const rest = bank ? 1 - smooth(Math.hypot(bank[0] - n.x, bank[1] - n.y) / (2 * s)) : 0;
      const [rx, ry] = rest > 0 ? ashoreFrom(on, bank!, s) : [0, 0];
      const [bx, by] = [n.x + rest * rx, n.y + rest * ry];
      props.push({ kind: "canoe", x: bx, y: by, z: z - 0.02 * s + 0.01 * s * bob, h, s, ...roll });
      const seats: Pair[] = big ? [[-0.27, 0.09], [-0.27, -0.09], [-0.05, 0.11], [-0.05, -0.11], [0.17, 0.09], [0.17, -0.09]] : [[-0.2, 0], [0.12, 0]];
      const b = (big ? 0.155 : 0.23) * s;
      seats.forEach(([p, q], i) => {
        block({ x: bx + p * s * cx + q * s * cy, y: by + p * s * cy - q * s * cx, z: z + 0.135 * s + b * 0.45 + 0.012 * s * Math.max(0, Math.sin(t * 3.2 + i * 0.9 + id)), h, ...roll }, [b, b, b * 0.9], n.side, "none");
        acts("crew", i, id);
      });
      if (!big || trial) canoes.push({ x: bx, y: by, z, h, s, alpha: a });
      if (trial) {
        const back = (T: number): Pair => (T >= t ? [n.x, n.y] : was(track, T, [n.x, n.y], t));
        (flat.foam ??= []).push(...foamOf({ x: bx, y: by, h, s, id, alpha: a * (1 - rest) }, t, back, (T) => gone(track, T, back(T)), (x, y) => smooth(-on.shore(x, y) / (0.12 * s)), z, H));
      } else flat.wakes.push({ x: bx, y: by, z, h, s, raft: false, id, alpha: a });
    } else if (n.element === "raft") {
      const s = CLOSE.raft * u0 * (trial ? (n.size ?? 1) : 1);
      props.push({ kind: "raft", x: n.x, y: n.y, z: z + 0.005 * s * bob, h, s, roll: 0.02 * bob, ...there });
      flat.wakes.push({ x: n.x, y: n.y, z, h, s, raft: true, id, alpha: a });
    } else if (n.element === "ship") {
      const s = CLOSE.ship * u0 * (n.size ?? 1);
      const roll = { roll: 0.05 * bob, pitch: 0.03 * Math.sin(t * 1.7 + id), ...there };
      props.push({ kind: "ship", x: n.x, y: n.y, z: z + 0.01 * s * bob, h, s, ...roll });
      // Whose ship it is: the stripe on its sail and the men on deck. Their number says nothing.
      block({ x: n.x + SAIL.at * s * cx, y: n.y + SAIL.at * s * cy, z: z + (SAIL.up + 0.01 * bob) * s, h, roll: roll.roll, pitch: SAIL.lean + roll.pitch, ...there }, [0.05 * s, 0.18 * s, 0.47 * s], n.side, "none");
      for (const [i, q] of [-0.3, -0.16, 0.26].entries()) {
        block({ x: n.x + q * s * cx, y: n.y + q * s * cy, z: z + 0.23 * s, h, ...roll }, [0.1 * s, 0.14 * s, 0.1 * s], n.side, "none");
        acts("crew", i, id);
      }
      flat.wakes.push({ x: n.x, y: n.y, z, h, s, raft: false, id, alpha: a });
      if (on.map) flat.dashes.push(...wakeOf((T) => (T === t ? [n.x, n.y] : was(track, T, [n.x, n.y], t)), t, 0.55 * s, 1280 * mpu, a));
    } else if (n.element === "elephant") {
      const e = PIECES["block.elephants"]!.block;
      const k = (u0 * CLOSE.elephant * (trial ? (n.size ?? 1) : 1)) / e[0]!;
      const off = (q: Mark) => Math.hypot(q.x - n.x, q.y - n.y);
      const under = rafts.reduce<Mark | null>((p, q) => (off(q) < 32 * u0 && (!p || off(q) < off(p)) ? q : p), null);
      /** How much of it stands on a raft: it steps up and down, it is not lifted at once. */
      const raft = under ? 1 - smooth((off(under) / u0 - 22) / 10) : 0;
      // On a raft under way it stands still in its place and goes with it, until it leaves it.
      let [carried, px, py] = [false, n.x, n.y];
      if (under) {
        const [now, then] = [under, was(all.get(keyOf(under)), t - 0.25, [under.x, under.y], t)];
        const floats = smooth(Math.hypot(now.x - then[0], now.y - then[1]) / 0.25 / u0);
        const d = off(under);
        const keep = 1 - floats * (1 - smooth((d / u0 - 8) / 14));
        carried = keep < 0.5;
        [px, py] = [under.x + (n.x - under.x) * keep, under.y + (n.y - under.y) * keep];
      }
      const swims = raft < 0.5 && on.shore(px, py) < 0;
      const sway = swims ? 0.05 * bob : 0.07 * Math.sin(t * 2.1 + id) * Math.min(1, speed / 8 + 0.25);
      const deep = smooth(-on.shore(px, py) / (10 * u0));
      const mid = z + raft * 0.13 * CLOSE.raft * u0 + (1 - raft) * deep * (1.2 * bob - 12) * k + (e[2]! / 2) * k;
      block({ x: px, y: py, z: mid, h, roll: sway, pitch: 0.03 * bob, ...there }, e.map((q) => q * k), n.side, "tusk");
      if (m.troops === "men") acts("elephant", 0, id, { go: raft > 0.5 && carried ? 0 : Math.min(1, speed / 6) });
      else for (const q of [-6, 6]) {
        const [f, g] = [20 * k, q * k];
        props.push({ kind: "tusk", x: px + f * cx + g * cy, y: py + f * cy - g * cx, z: mid - 4 * k, h, s: k, roll: sway, ...there });
      }
      if (swims) flat.rings.push({ x: px, y: py, z, r: 20 * k, id, alpha: a });
    } else if (n.element === "horse") {
      const e = PIECES["block.horse"]!.block;
      const large = trial ? (n.size ?? 1) : 1;
      const k = (u0 * CLOSE.swimming_horse * large) / e[0]!;
      block({ x: n.x, y: n.y, z: z + (bob - (trial ? 0.5 : 3.4)) * k, h, pitch: 0.1 * Math.sin(t * 2.8 + id), ...there }, e.map((q) => q * k), n.side, "slash");
      acts("horse", 0, id, on.shore(n.x, n.y) < 0 ? { go: 0.5, walked: 0.35 * e[0]! * k * t, ...(trial ? { led: true as const } : {}) } : { go: Math.min(1, speed / 6), ...(trial ? { led: true as const } : {}) });
      flat.rings.push({ x: n.x, y: n.y, z, r: 15 * k, id, alpha: a });
      horses.push({ x: n.x, y: n.y, z, alpha: a, size: large, drawn: blocks[blocks.length - 1]!, ring: flat.rings[flat.rings.length - 1]! });
    } else if (n.element === "counter.hero") {
      // The portrait faces the camera, whatever its way; the guard stands round it in a ring and goes with it. How many
      // guards says nothing, and that he had them is a guess (docs/features/map-and-terrain/formats.md, "What no fact backs").
      const p = style.pieces["block.commander"];
      const side = on.map ? style.portraits.plate.far_width * mpu * 1280 * a : p.portrait * CLOSE.unit * u0 * a * (n.size ?? 1);
      const k = side / p.portrait;
      portraits.push({ person: n.person!, cut: side / a / mpu < FACE ? "far" : "near", x: n.x, y: n.y, z, side });
      const guard = on.map ? style.campaign.guard : p.guard;
      const [across, deep] = style.portraits.plate.ring as [number, number];
      const wild = 0.55 + Math.min(0.45, speed / 60);
      for (let i = 0; i < guard; i++) {
        const w = ((i + 0.5) / guard) * 2 * Math.PI;
        const [x, y] = [n.x + Math.cos(w) * side * across, n.y + Math.sin(w) * side * deep];
        const [L, W, tall] = p.guard_block.map((q) => q * k) as [number, number, number];
        const step = t * 7.5 + H(i, id) * 6;
        // On the campaign map the ring covers mountains and stays level, like a unit.
        const own = on.height(x, y);
        blocks.push({ of, x, y, z: (on.map ? own + ((z - own) * 2) / 3 : own) + tall / 2 + Math.max(0, Math.sin(step)) * 4.2 * wild * k, h: -w, pitch: 0.09 * Math.cos(step) * wild, ...(on.map ? {} : { up: slope(x, y, Math.max(12, L)) }), L, W, H: tall, side: sideOf(n.side), mark: "none", part: [0, 0, 1, 1], guard: true });
      }
    } else if (country && n.element === "camp") {
      standCamp(camps, land, country, n, on, H, t, mpu, m.marks, id, night);
    } else if (standGroup(camps, n, { H, t, mpu, size: sizeAt(mpu), height: on.height, map: !!on.map, id, side: sideOf(n.side), marks: m.marks, shore: on.shore, ...onTheWay(n, track, h, speed) })) {
      // Drawn by the collection; the people it puts there stand in the look of the troops.
      const man = manHere(n);
      for (const [i, q] of (camps.folk?.splice(0) ?? []).entries()) {
        // On the map woods keep clear of them, as of an army's men.
        if (on.map && i % 3 === 0) walking.push([q.x, q.y]);
        const tall = man * { armed: 1, man: 0.97, woman: 0.9, child: 0.62 }[q.kind];
        const [L, high] = [0.42 * tall, 0.78 * tall];
        block({ x: q.x, y: q.y, z: on.height(q.x, q.y) + q.up + high / 2 + 0.06 * tall * q.go * Math.max(0, Math.sin(7 * t + 6 * H(q.id, id))), h: q.h }, [L * q.shown, L * q.shown, high * q.shown], n.side, "none");
        acts("man", q.id, id, { tall, up: q.up, shown: q.shown, go: q.go, war: q.war, ...(q.walked === undefined ? {} : { walked: q.walked }), ...(q.kind === "armed" ? {} : { folk: q.kind }) });
      }
    } else {
      /** The army on the march is a column; it draws out and closes up again over some seconds, never at once. */
      const columnAt = (t: number, now: Pair) => {
        let column = 0;
        if (n.element === "counter.column")
          for (let k = 0; k < FORM.over; k++) {
            const [a, b] = [was(track, t - k, now, t), was(track, t - k - FORM.moved, now, t)];
            column += smooth(Math.hypot(a[0] - b[0], a[1] - b[1]) / (90 * mpu)) / FORM.over;
          }
        return column;
      };
      const g = scene.file.groups.find((g) => g.id === n.group)!;
      if (g.men && !trial) {
        const wide = 1280 * mpu;
        const now: Pair = [n.x, n.y];
        const leader = on.map ? leaderAt(scene, g, n, t, wide, on, speed) : null;
        if (leader) leaders.push({ ...leader, swing: swingOf((ago) => (ago ? was(track, t - ago, now, t) : now), wide) });
        if (on.map && m.troops === "men") {
          const list = marching(scene, g, n, t, wide, on);
          trods.push(...trodOf(scene, on, wayOf(scene, g, n, wide, on), t, n.alpha));
          const c = style.campaign.men;
          const tall = c.tall * wide;
          for (const w of list) {
            if (w.id < 0) {
              const e = PIECES["block.elephants"]!.block;
              const k = (style.campaign.count.share * 2.3 * wide) / e[0]!;
              const mid = on.height(w.x, w.y) + (e[2]! / 2) * k;
              block({ x: w.x, y: w.y, z: mid, h: w.h }, e.map((q) => q * k), n.side, "tusk");
              acts("elephant", 0, id, { shown: w.shown, go: w.go, walked: w.walked });
              continue;
            }
            const L = c.gap * wide;
            block({ x: w.x, y: w.y, z: on.height(w.x, w.y) + tall / 2, h: w.h }, [L, L, tall], n.side, w.horse ? "slash" : "none");
            acts(w.pack ? "horse" : w.horse ? "rider" : "man", w.id, id, { shown: w.shown, go: w.go, walked: w.walked, tall: w.horse ? 1.25 * tall : tall });
            if (w.low) blocks[blocks.length - 1]!.fallen = w.low;
          }
          // Woods keep clear of some of them; of all of them would cost a second a picture.
          const every = Math.max(1, Math.ceil(list.length / 90));
          walking.push(...list.filter((_, i) => i % every === 0).map((w): Pair => [w.x, w.y]));
          continue;
        }
        const pose = (T: number): Pose => {
          const at = T === t ? ([n.x, n.y] as Pair) : was(track, T, [n.x, n.y], T);
          const hd = headingOf(track, T, on, h);
          const way = behind(track, T, at, lengthOf(scene, n.group, wide), FORM.moved + FORM.over + 1);
          return { at, h: hd, column: columnAt(T, at), back: (s) => along(way, s, hd) };
        };
        const all = army(scene, n, t, wide, on, sideOf(n.side), pose, (p) => place(scene.route, p, scene.named), (b, forming, stand) => men.push({ b, forming, stand }));
        blocks.push(...all.blocks);
        props.push(...all.props);
        continue;
      }
      if (trial && g.chain) {
        chain(n, g, id, Math.min(1, speed / (6 * mpu)));
        continue;
      }
      const p = pieceAt(n, m.troops === "blocks" ? "blocks" : "men");
      const long = (on.map ? style.campaign.column.larger : 1) * (Math.ceil((p.ranks * p.files) / 2) + 1) * p.gap[0]! * CLOSE.unit * u1;
      const way = behind(track, t, [n.x, n.y], Math.max(long, 40 * mpu), FORM.moved + FORM.over + 1);
      const hd = trial && arranged(scene, n.group, t) ? h : headingOf(track, t, on, h);
      unit(n, id, hd, speed, columnAt(t, [n.x, n.y]), way, columnAt(t - 0.25, old));
      if (change !== null) {
        // The blocks these men stand in are no neighbours of theirs: nobody makes room for them.
        const own = men.splice(0);
        unit(n, id, hd, speed, columnAt(t, [n.x, n.y]), way, columnAt(t - 0.25, old), "blocks");
        lids.push(...men.splice(0));
        men.push(...own);
      }
      if (trial && !fought(scene, n.group, t)) {
        const leader = bannerClose(scene, g, n, hd, ((p.ranks - 1) * p.gap[0]! + p.block[0]!) * CLOSE.unit * u1, 1280 * mpu, t, on);
        if (leader) leaders.push(leader);
      }
    }
  }
  if (trial && what !== "marks") for (const n of stayed(scene, t)) {
    const p = pieceAt(n, "men");
    const leader = bannerClose(scene, scene.file.groups.find((q) => q.id === n.group)!, n, ((n.facing - 90) * Math.PI) / 180, ((p.ranks - 1) * p.gap[0]! + p.block[0]!) * CLOSE.unit * u1, 1280 * mpu, t, on, true);
    if (leader) leaders.push(leader);
  }
  // The wake lies under the ships that follow in it; it is ink over the picture, so it is left out there.
  const ships = props.filter((q) => q.kind === "ship");
  flat.dashes = flat.dashes.filter(({ p }) => ships.every((q) => p.every(([x, y]) => Math.hypot(x - q.x, y - q.y) > 0.5 * q.s)));
  makeRoom(men);
  for (const q of [...men, ...lids]) q.stand();
  const counted = on.map ? men.map((q) => q.b) : [];
  // An army stands on pale trodden ground, or it is lost on land of its own colour; it covers no more than the army's edge.
  const pale = onTrial(scene.file) ? VIEWS.ground : style.campaign.trodden;
  const b = style.campaign.count.share * 1280 * mpu;
  blocks.push(...counted.map((q): Block => ({ ...q, z: q.z - q.H / 2 + (pale.size[1]! * b) / 2, L: q.L + (pale.size[0]! - 1) * b, W: q.W + (pale.size[0]! - 1) * b, H: pale.size[1]! * b, side: "trodden", mark: "none", part: [0, 0, 1, 1] })));
  if (trial && what !== "marks") blocks.splice(0, blocks.length, ...handBack(scene, on, t, blocks));
  if (what !== "marks") blocks.push(...fighting(scene, on, t, m.troops));
  if (trial && what !== "marks") for (const g of scene.file.groups.filter((q) => q.leader && fought(scene, q.id, t))) leaders.push(...bannersInFight(scene, g, on, t, 1280 * mpu, blocks));
  if (country && what === "all") standVillages(camps, land, country, on, H, t, mpu);
  standKits(camps, m.effects, { H, t, mpu, size: sizeAt(mpu), unit: CLOSE.unit, height: on.height, map: !!on.map, man: (T) => style.campaign.men.tall * 1280 * cameraAt(scene, T).mpu, shore: on.shore, ...(on.river ? { river: (x, y, T) => on.river!(x, y, 1280 * cameraAt(scene, T).mpu) } : {}), ...(on.high ? { high: on.high } : {}), soldiers: (group, T) => soldiersAt(scene, bare, group, T, v), beasts: (group, T) => beastsAt(scene, bare, group, T, cameraAt(scene, T)), chosen: (group, T) => soldiersAt(scene, bare, group, T, cameraAt(scene, T)) });
  for (const q of horses) {
    // A swimming horse is led by a line from the nearest canoe (docs/features/storyboard-and-elements/formats.md, element "horse").
    const b = canoes.sort((i, j) => Math.hypot(i.x - q.x, i.y - q.y) - Math.hypot(j.x - q.x, j.y - q.y))[0];
    if (!b || Math.hypot(b.x - q.x, b.y - q.y) > 80 * u0 + (trial ? Math.max(0, 0.5 * (b.s - CLOSE.boat * u0)) : 0)) continue;
    const [cx, cy] = [Math.cos(b.h), -Math.sin(b.h)];
    if (trial) {
      // A larger boat would lie over it: it swims a rope's length behind the stern, as far as the water reaches there, and looks to it.
      const least = 0.5 * b.s + (0.5 * CLOSE.swimming_horse * q.size + 13) * u0;
      const more = Math.max(0, least + (q.x - b.x) * cx + (q.y - b.y) * cy);
      const wet = (d: number) => on.shore(q.x - d * cx, q.y - d * cy) < -0.4 * CLOSE.swimming_horse * q.size * u0;
      let [back, dry] = [0, more];
      for (let i = 1; i <= 12 && wet((more * i) / 12); i++) back = (more * i) / 12;
      if (back < more) for (let i = ((dry = back + more / 12), 0); i < 10; i++) wet((back + dry) / 2) ? (back = (back + dry) / 2) : (dry = (back + dry) / 2);
      [q.x, q.y] = [q.x - back * cx, q.y - back * cy];
      const to = Math.atan2(-(b.y - 0.45 * b.s * cy - q.y), b.x - 0.45 * b.s * cx - q.x);
      Object.assign(q.drawn, { x: q.x, y: q.y, h: to });
      Object.assign(q.ring, { x: q.x, y: q.y });
    }
    flat.ropes.push({ from: [b.x - 0.45 * b.s * cx, b.y - 0.45 * b.s * cy, b.z + 0.12 * b.s], to: [q.x + 6 * u0 * q.size * cx, q.y + 6 * u0 * q.size * cy, q.z + 3 * u0 * q.size], alpha: Math.min(q.alpha, b.alpha) });
  }
  if (on.map) leaders.splice(0, leaders.length, ...gather(leaders, 1280 * mpu, Math.sin(TILT), (x, y, side) => bannerFoot(on, x, y, side)));
  // Dust and trodden ground belong to a scene that shows its troops alive, also in the seconds it draws them as blocks.
  const alive = !on.map && what === "all" && (m.troops !== "blocks" || showsAlive(scene.file.troops));
  for (const l of on.map ? m.leaders ?? [] : []) {
    const side = leaderWide(l.large) * 1280 * mpu;
    leaders.push({ ...l, z: bannerFoot(on, l.x, l.y, side), side });
  }
  const hosts = on.map ? (m.leaders ?? []).filter((l) => l.men) : [];
  const [wide, c] = [1280 * mpu, style.campaign.men];
  const [L, tall] = [c.gap * wide, c.tall * wide];
  for (const [i, list] of standing(hosts.map((l) => l.men!), wide, on, hosts.length ? standingCities(scene, on, m, v) : []).entries()) {
    const l = hosts[i]!;
    armies.push({ person: l.person, per: list.per, ...(list.why ? { why: list.why } : {}) });
    for (const [k, w] of list.men.entries()) {
      block({ x: w.x, y: w.y, z: on.height(w.x, w.y) + tall / 2, h: Math.PI / 2 }, [L, L, tall], COMMANDERS[l.person]!.side, w.horse ? "slash" : "none");
      acts(w.horse ? "rider" : "man", k, i, { shown: l.alpha, tall: w.horse ? 1.25 * tall : tall });
    }
    walking.push(...list.men.filter((_, n) => n % 3 === 0).map((w): Pair => [w.x, w.y]));
  }
  return { t, view: v, troops: m.troops, ...(onTrial(scene.file) ? { trial: true as const } : {}), dust: alive ? dustAt(scene, bare, t) : [], trodden: alive ? trodden(scene, bare, t) : trods.length ? trailGround(trods, [v.x, v.y], 1280 * mpu) : null, ...(country ? { country: land } : {}), light: { rung: m.light.rung, next: m.light.next, mix: m.light.mix, night }, air: airOf((m.effects.weather ?? []) as WeatherNow[], t), blocks, props, portraits, leaders, armies, camps, ...(ramparts.length ? { raised: { list: ramparts, u: CLOSE.unit * u0 } } : {}), flat, units: [...m.marks.filter((q) => q.alpha > 0.02 && q.element !== "ship").map((q): Pair => [q.x, q.y]), ...staying(scene, t, (p) => place(scene.route, p, scene.named)), ...counted.map((q): Pair => [q.x, q.y]), ...walking, ...clearOf(trods)] };
}
