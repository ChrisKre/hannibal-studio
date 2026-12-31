/**
 * An army of small men on the campaign map (#417, decided 28 Dec 2026): one man for every 500, each with a way of his own.
 * He walks the way of his army with his own delay, from his place in the last halt to his place in the next, so nobody
 * jumps into a rank. `column`, the normal way (#649): one line on the way, unit behind unit (column.ts). `loose`: bands in three columns that spread in open land, riders ranging ahead and beside them.
 * `closed`: one square that leaves rank by rank as one column and forms again. Everything follows from the scene file
 * and the second; how the men are drawn is src/web/troops.ts. Bands, their number and the riders' ways claim nothing
 * (docs/features/campaign-map/README.md, "The army and its commander").
 */
import style from "../../data/block-style.json" with { type: "json" };
import { BANNER, bannerFoot, COMMANDERS, type LeaderStand, leaderWide } from "../kits/banner/index.ts";
import { type Footing, TILT } from "./block-ground.ts";
import { ELEPHANT, type Kind, march, packOf, quarters } from "./column.ts";
import { type Men, numbersOf } from "./counts.ts";
import type { Trod } from "../kits/trail/index.ts";
import { around, ashore, atSea, type Fit, fit, FEWER, type Hinder, landBetween, type Room, roomAt, sameBank, type Sight, type Try } from "./placing.ts";
import { type BeatTime, type Change, ease, type Group, type Mark, type Pair, type Pos, type Scene, timeOf } from "./model.ts";

/** How an army on the campaign map goes from a second on; it changes over some seconds, never at once. */
export interface OrderKey {
  at: string;
  order: Order;
}
export const ORDERS = ["column", "loose", "closed"] as const;
export type Order = (typeof ORDERS)[number];
/** How an army goes and stands unless its scene says otherwise. */
export const NORMAL: Order = "column";
/** Who leads an army: his banner stands on the map at its head and goes with it. */
export interface Leader {
  /** One of the people with a banner (data/block-style.json: `portraits.people`, and `banner.letters` for whom nobody has drawn yet). */
  person: string;
  /** How large he stands there: large while the story is about him (from the start, unless said), small beside others, or not at all. */
  keys?: LeaderKey[];
  /** On trial (troop-views.ts): where his banner is planted on close ground; without it, behind his unit. */
  place?: Pos;
  /** On trial: from then on he stands where he stood, while his unit goes, over the river or into a fight. */
  stays?: string;
  /** False: his men's number does not stand under his name. */
  number?: boolean;
}
export const LEADER_SHOWS = ["hidden", "small", "large"] as const;
export interface LeaderKey extends Change {
  show: (typeof LEADER_SHOWS)[number];
}

const S = style.campaign.men;
const g = S.gap;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** A number between 0 and 1 that follows from its place in the list alone. */
const R = (i: number, j: number) => {
  const q = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453;
  return q - Math.floor(q);
};

/** Refuses an army whose order or leader cannot be read. */
export function checkHosts(groups: readonly Group[], beats: BeatTime[], trial = false): void {
  const led = new Map<string, string>();
  for (const x of groups) {
    for (const what of ["orders", "leader"] as const) if (x[what] && !x.men && !(trial && what === "leader")) throw new Error(`group ${x.id}: "${what}" is for an army that says its "men"`);
    let last = -Infinity;
    for (const k of x.orders ?? []) {
      const t = timeOf(k.at, beats);
      if (!ORDERS.includes(k.order)) throw new Error(`group ${x.id}, orders at "${k.at}": no order "${k.order}" (${ORDERS.join(", ")})`);
      if (t <= last) throw new Error(`group ${x.id}, orders at "${k.at}": comes after the one before it`);
      last = t;
    }
    if (!x.leader) continue;
    const who = x.leader.person;
    if (!Object.hasOwn(COMMANDERS, who)) throw new Error(`group ${x.id}: no banner of "${who}" to lead it (${Object.keys(COMMANDERS).join(", ")})`);
    if (COMMANDERS[who]!.side !== x.side) throw new Error(`group ${x.id}: ${who} is on side "${COMMANDERS[who]!.side}", not "${x.side}"`);
    const twice = led.get(who) ?? groups.find((q) => q.element === "counter.hero" && q.for === who)?.id;
    if (twice) throw new Error(`group ${x.id}: ${who} already stands in this scene (${twice})`);
    led.set(who, x.id);
    last = -Infinity;
    for (const k of x.leader.keys ?? []) {
      const t = timeOf(k.at, beats);
      if (!LEADER_SHOWS.includes(k.show)) throw new Error(`group ${x.id}, leader at "${k.at}": cannot be "${k.show}" (${LEADER_SHOWS.join(", ")})`);
      if (t < last) throw new Error(`group ${x.id}, leader at "${k.at}": comes before the one above it`);
      last = t;
    }
  }
}

// ---- The leader ----------------------------------------------------------------------------------------------------

export const numberOf = (k: Pick<Men, "foot" | "horse">): string => {
  const n = (k.foot ?? 0) + (k.horse ?? 0);
  return n ? `${n.toLocaleString("de-DE")} Mann` : "";
};
/** How far a leader is shown and how large he is at a second, each 0 to 1. `first`: how large he is before his first key. */
export function shownAt(who: Leader, beats: BeatTime[], t: number, first: 0 | 1): { up: number; large: number } {
  let [up, large] = [1, first as number];
  for (const k of who.keys ?? []) {
    const at = timeOf(k.at, beats);
    if (at > t) break;
    const u = k.seconds === 0 ? 1 : ease((t - at) / (k.seconds ?? 1));
    // Out of nothing he comes in the size he will have.
    if (k.show !== "hidden") large = mix(up < 0.01 ? (k.show === "large" ? 1 : 0) : large, k.show === "large" ? 1 : 0, u);
    up = mix(up, k.show === "hidden" ? 0 : 1, u);
  }
  return { up, large };
}
export function leaderAt(s: Scene, group: Group, n: Mark, t: number, wide: number, on: Footing, speed = 0): LeaderStand | null {
  const who = group.leader;
  if (!who) return null;
  const { up, large } = shownAt(who, s.beats, t, 1);
  const alpha = up * n.alpha;
  if (alpha < 0.02) return null;
  const holds = numbersOf(s, group.id);
  // The new number stands there once the men are gone.
  const now = holds.findLast((h) => t >= h.t + 0.7 * h.seconds) ?? holds[0]!;
  const side = leaderWide(large) * wide;
  return { of: `${n.group}/${n.index}`, person: who.person, name: COMMANDERS[who.person]!.name, number: who.number === false ? "" : numberOf(now.k), x: n.x, y: n.y, z: bannerFoot(on, n.x, n.y, side), side, alpha, large, go: ease(speed / (0.025 * wide)) };
}

// ---- The men -------------------------------------------------------------------------------------------------------

/** A man of an army at a second: his place, where he looks (clockwise from east), how much he walks, how far he has fallen, how far he is there at all. */
export interface Walker {
  id: number;
  horse: boolean;
  /** A pack animal, which counts for no man. */
  pack?: true;
  x: number;
  y: number;
  h: number;
  /** Metres he has gone, by which he steps. */
  walked: number;
  go: number;
  low: number;
  shown: number;
}
/** Where the army's middle was at a second, null while it is not in the picture; the seconds at which it is put elsewhere at once. */
export interface Course {
  step: number;
  at: readonly (Pair | null)[];
  cuts: readonly number[];
}

/** A place in a halt, in shares of the picture's width from the army's middle; which band stands there. */
interface Slot {
  kind: Kind;
  x: number;
  y: number;
  band: number;
  /** In a camp of the order `column`: his place in the line and the corners of his way to it (column.ts). */
  back?: number;
  lane?: number;
  turn?: Pair;
  row?: Pair;
}
/** One way from halt to halt: the points passed, how far along each lies, and the army's own way at each step of time. */
interface Leg {
  t0: number;
  t1: number;
  p: Pair[];
  s: number[];
  /** Metres gone at each step since `t0`, and the seconds of walking until then: while the army halts on its way, its column halts too. */
  gone: number[];
  clock: number[];
  /** Its pace in full march, metres a second. */
  v: number;
  /** The picture's width in metres halfway: how far its men go apart. */
  wide: number;
  /** The same at its start and shortly after its end, where a camera that came nearer stands again. */
  ends: Pair;
  /** How much of the full column it stretches into: a short move keeps its shape. */
  long: number;
}
/** How a man goes on one leg: how far behind the army's head, how far beside its way, what he does of his own. */
interface Gait {
  back: number;
  lane: number;
  col: number;
  dx: number;
  dy: number;
  wave: number;
  own: number;
}
interface Halt {
  /** Where the army stands, and the cities near it, which its men go round. */
  at: Pair;
  cities: readonly { x: number; y: number; reach: number }[];
  /** From when on each arrangement is taken up, and over how long. */
  forms: { t: number; seconds: number; slots: Map<number, Slot> }[];
}
/** A stretch between two cuts: halt, leg, halt, leg, … halt. */
interface Part {
  from: number;
  to: number;
  halts: Halt[];
  /** `dry`: how far each man may stand off the way of the army, share by share of it, so that a coast holds him. */
  /** `together`: a short move on which everybody keeps his place. */
  legs: { together?: boolean; leg: Leg; gaits: Map<number, Gait>; narrow: (s: number) => number; dry: Map<number, number[]>; filed?: Filed; sides?: [number[], number[]] }[];
}
interface Crowd {
  /** How many soldiers one man stands for. */
  per: number;
  /** How many of each kind there are ever; the lower numbers live longest. */
  many: Record<Kind, number>;
  kindOf: (id: number) => Kind;

  /** The last time a man belonged to the army: since when, until when, and whether he then walked off to a place (`leave`) or fell behind. */
  since: (id: number, t: number) => { from: number; until: number; to?: { at: Pair; stay: boolean; k: number } } | null;
}

/** `rides`: the group is horse, so men whose number nobody gives are riders. */
export const manyOf = (k: Men, kind: Kind, per: number, rides = false): number => {
  if (kind === "p") return packOf(manyOf(k, "f", per, rides) + manyOf(k, "h", per, rides));
  if (kind === "e") return k.elephants ? 1 : 0;
  const n = (kind === "f" ? k.foot : k.horse) ?? 0;
  // Fewer than a thousand are a handful: its size says nothing.
  // An army whose number nobody gives is one band of men: its size says nothing either.
  const own = (k.horse ?? 0) > (k.foot ?? 0) || (rides && !k.foot) ? "h" : "f";
  if (k.unknown) return kind === own ? S.unknown : 0;
  if (k.few || (k.foot ?? 0) + (k.horse ?? 0) < 1000) return kind === own ? S.few : 0;
  return n > 0 ? Math.max(1, Math.round(n / per)) : 0;
};

/** The square of an army that stands closed, horse on its wings; `close`: how close, 1 as usual. */
function square(foot: number, horse: number, elephant: boolean, close = 1): Slot[] {
  const [Q, out] = [1.35 * close, [] as Slot[]];
  const files = Math.max(3, Math.round(Math.sqrt(foot * 2.4)));
  const down = elephant ? 0.024 : 0;
  for (let k = 0; k < foot; k++) {
    const row = Math.floor(k / files);
    const own = Math.min(files, foot - row * files);
    out.push({ kind: "f", x: ((k % files) - (own - 1) / 2) * g * Q, y: -(row + 0.6) * g * 1.15 * Q - down, band: 0 });
  }
  for (let k = 0; k < horse; k++) {
    const r = k >> 1;
    out.push({ kind: "h", x: (k % 2 ? 1 : -1) * (files / 2 + 1 + 1.3 * Math.floor(r / 6)) * g * Q, y: -((r % 6) + 0.5) * 1.3 * g * Q - down, band: 0 });
  }
  return out;
}
/**
 * The same army where the land has no room for its square: rank by rank as before, but the ranks follow the land, nobody much
 * farther from the middle than in the square. Null where that is not enough either.
 */
function moulded(whole: readonly Slot[], close: number, free: Room, reached: (p: Pair) => boolean): Slot[] | null {
  const [x, y] = [g * 1.35 * close, g * 1.15 * 1.35 * close];
  const [xs, ys] = [whole.map((q) => q.x), whole.map((q) => q.y)];
  const [mx, my] = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
  const most = 0.6 * Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 2 * x;
  const cells: { p: Pair; d: number }[] = [];
  for (let j = -Math.ceil(most / y); j <= most / y; j++) for (let i = -Math.ceil(most / x); i <= most / x; i++) {
    const p: Pair = [mx + i * x, my + j * y];
    const d = Math.hypot(p[0] - mx, 1.4 * (p[1] - my));
    if (d <= most) cells.push({ p, d });
  }
  const got: Pair[] = [];
  for (const { p } of cells.sort((a, b) => a.d - b.d)) if (free(...p) && reached(p) && got.push(p) === whole.length) break;
  if (got.length < whole.length) return null;
  // The horse keeps the wings.
  const horse = whole.filter((q) => q.kind === "h").length;
  const out = got.sort((a, b) => Math.abs(b[0] - mx) - Math.abs(a[0] - mx) || b[1] - a[1]).map((p, i): Slot => ({ kind: i < horse ? "h" : "f", x: p[0], y: p[1], band: 0 }));
  return out;
}
/** A man's place within a band of `n`. */
const inBand = (k: number, n: number, r: number, id: number): Pair => {
  const [a, q] = [k * 2.39996 + n, r * Math.sqrt((k + 0.5) / n)];
  return [q * Math.cos(a) + (R(id, 6) - 0.5) * 0.7 * g, q * Math.sin(a) + (R(id, 7) - 0.5) * 0.7 * g];
};
/** Places for bands round the commander: rings from the inside out, first in front of him, none behind his portrait. */
function* rings(from: number, apart: number, most: number): Generator<Pair> {
  for (let r = from, ring = 0; r <= most; ring++, r += apart) {
    const n = Math.round((2 * Math.PI * r) / (apart * 1.05));
    const list: { p: Pair; far: number }[] = [];
    for (let i = 0; i < n; i++) {
      // Counted from the front to both sides; no ring stands exactly behind the other.
      const off = ((i % 2 ? 1 : -1) * ((i + 1) >> 1) + 0.5 * (ring % 2)) / n;
      const a = 2 * Math.PI * off - Math.PI / 2;
      const p: Pair = [r * 1.15 * Math.cos(a) + (R(i + 40 * ring, 11) - 0.5) * 0.3 * apart, r * 0.72 * Math.sin(a) - 0.012 + (R(i + 40 * ring, 12) - 0.5) * 0.3 * apart];
      if (p[1] > -0.02 && p[1] < 0.15 && Math.abs(p[0]) < 0.075) continue;
      list.push({ p, far: Math.abs(off) });
    }
    for (const q of list.sort((a, b) => a.far - b.far)) yield q.p;
  }
}
const RING = { from: 0.048, apart: 0.038 };
/** How many bands of how many men. */
const share = (n: number, by: number) => Array.from({ length: Math.ceil(n / by) }, (_, b, all = Math.ceil(n / by)) => Math.floor(((b + 1) * n) / all) - Math.floor((b * n) / all));
/** The ring a loose camp ends with in open land: on tight land it reaches little farther, so that it stays one camp. */
function campReach(foot: number, horse: number): number {
  let [left, r] = [share(foot, S.band).length + share(horse, 6).length, RING.from];
  for (const p of rings(RING.from, RING.apart, 2)) {
    if (left-- <= 0) break;
    r = Math.max(r, Math.hypot(p[0] / 1.15, (p[1] + 0.012) / 0.72));
  }
  return r;
}
/**
 * A loose camp: bands round the commander, riders outermost. Bands stand only where every man of them has room and land lies all
 * the way to the camp's middle; null where they do not all find a place near it.
 */
function camp(foot: number, horse: number, close = 1, free: Room = () => true, reached: (p: Pair) => boolean = () => true): Slot[] | null {
  const out: Slot[] = [];
  const [bands, rides] = [share(foot, S.band), share(horse, 6)];
  const all = [...bands, ...rides];
  const places = rings(RING.from * close, RING.apart * close, 1.4 * campReach(foot, horse));
  for (const [b, n] of all.entries()) {
    const ride = b >= bands.length;
    // No band is round: each is drawn out a little in a direction of its own.
    const [a, long] = [Math.PI * R(b, 15), 1.15 + 0.35 * R(b, 16)];
    const men = Array.from({ length: n }, (_, k): Pair => {
      const [u, v] = inBand(k, n, Math.sqrt(n) * g * (ride ? 0.95 : 0.8), b * 40 + k);
      const [p, q] = [(u * Math.cos(a) + v * Math.sin(a)) * long, (v * Math.cos(a) - u * Math.sin(a)) / long];
      return [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)];
    });
    for (;;) {
      const next = places.next();
      if (next.done) return null;
      const [x, y] = next.value;
      if (!free(x, y) || !men.every(([p, q]) => free(x + p, y + q)) || !reached([x, y])) continue;
      out.push(...men.map(([p, q]): Slot => ({ kind: ride ? "h" : "f", x: x + p, y: y + q, band: b })));
      break;
    }
  }
  return out;
}

/** An army that asks for a place: its men on the picture, and how they stand. */
export interface Asks {
  order: Order;
  foot: number;
  horse: number;
  elephant?: boolean;
  /** For a column: its pack animals, and the way it comes or goes, counter-clockwise from east. */
  pack?: number;
  h?: number;
}
const spread = (l: readonly { x: number; y: number }[]) => Math.max(0.03, Math.max(...l.map((q) => q.x)) - Math.min(...l.map((q) => q.x)));
const lines = ({ foot, horse, pack = 0, elephant = false, h = 0 }: Asks, close: number, free: Room, reached: (p: Pair) => boolean): Slot[] | null =>
  quarters(march(foot, horse, pack, elephant), h, close, free, reached)?.map((q) => ({ ...q, band: 0 })) ?? null;
/** The open-land shape of an army, and how wide that is. */
const shapeOf = (asks: Asks): Slot[] => {
  const { order, foot, horse, elephant = false } = asks;
  if (order === "column") return lines(asks, 1, () => true, () => true)!;
  const men = order === "closed" ? square(foot, horse, elephant) : camp(foot, horse)!;
  return elephant ? [...men, { kind: "e", x: 0, y: -0.014, band: -1 }] : men;
};
/** The place where an army stands at a spot by the one rule of placing.ts, or null where there is none within a camp's width; `as`: it stands exactly so, only moved as a whole. */
export function settled(on: Footing, at: Pair, sights: readonly Sight[], asks: Asks, allowed?: ReadonlySet<Hinder>, tries?: (reach: number) => Try[], as?: readonly Slot[]): Fit<Slot> | null {
  const { order, foot, horse, elephant = false } = asks;
  const room = roomAt(on, at, sights, allowed);
  // A camp lies on the bank of its spot; from a spot in a river itself, on either.
  const over = allowed?.has("water") || allowed?.has("river");
  const spot = (q: Pair, wide: number): Pair => [at[0] + q[0] * wide, at[1] + q[1] * wide];
  const inRiver = sights.some((q) => (on.river?.(...at, q.wide) ?? 1) <= 0);
  const bank = (a: Pair, b: Pair) => over || (inRiver && !a[0] && !a[1]) || sights.every((q) => sameBank(on, q.wide, spot(a, q.wide), spot(b, q.wide)));
  const dry = (a: Pair, b: Pair) => (allowed?.has("water") || landBetween(on, at, sights, a, b)) && bank(a, b);
  // From a spot on land nobody is sent over the water; from one in the water, to any shore.
  const home = on.shore(...at) > 0;
  const middles = new Map<string, boolean>();
  const near = (m: Pair) => {
    const key = m.join();
    if (!middles.has(key)) middles.set(key, m[0] || m[1] ? room(...m) && (home ? dry([0, 0], m) : bank([0, 0], m)) : home || !!allowed?.has("water"));
    return middles.get(key)!;
  };
  const make = (close: number, free: Room, m: Pair): Slot[] | null => {
    if (as && close < 1) return null;
    if (!near(m)) return null;
    const reached = ([x, y]: Pair) => dry(m, [m[0] + x, m[1] + y]);
    if (as) return as.every((q) => free(q.x, q.y) && reached([q.x, q.y])) ? [...as] : null;
    if (order === "column") return lines(asks, close, free, reached);
    let men: Slot[] | null;
    if (order === "closed") {
      men = square(foot, horse, elephant, close);
      if (!men.every((q) => free(q.x, q.y)) || !men.every((q, i) => i % 7 || reached([q.x, q.y]))) men = moulded(men, close, free, reached);
    } else men = camp(foot, horse, close, free, reached);
    return men && elephant ? [...men, { kind: "e", x: 0, y: -0.014, band: -1 }] : men;
  };
  // A column's camp is long one way and narrow the other: it may go as far as it is long.
  const shape = as ?? shapeOf(asks);
  const reach = order === "column" ? Math.max(spread(shape), spread(shape.map((q) => ({ x: q.y, y: q.x })))) : spread(shape);
  return fit(make, room, (tries ?? around)(reach));
}

/** An army on the map over time: its men and the spot it stands at, in stage metres. */
export interface Standing {
  foot?: number;
  horse?: number;
  at: readonly [number, number];
  /** Where it stands if there is room: left (-1) or right (1) of its spot, as its commander's banner does beside another. */
  side: -1 | 1;
  /** The picture's west and east edge, in stage metres: the army stays between them where there is room. */
  seen?: readonly [number, number];
}
/** The men of one army on the map over time; `per`: how many soldiers one stands for. No men and why, where it has no room. */
export interface Stands {
  men: { x: number; y: number; horse: boolean }[];
  per: number;
  why?: string;
}
/**
 * The armies on the map over time. Such a picture is up to thousands of kilometres wide, where a loose camp would cover half a
 * country: each stands closed beside its spot, by the one rule of placing.ts. Where one of them has no room, a man stands for
 * more soldiers in all of them. On which side of its spot an army stands says nothing of who stood where.
 */
export function standing(armies: readonly Standing[], wide: number, on: Footing, cities: Sight["cities"] = []): Stands[] {
  let best: { out: Stands[]; cost: number } | null = null;
  // Fewer men stand nearer to their spot: a man stands for more soldiers where that brings the farthest army a good deal nearer.
  // Who is placed first takes the nearer land, so both ways round are tried.
  const turns = armies.length > 1 ? [false, true] : [false];
  for (const [k, times] of FEWER.entries()) for (const back of turns) {
    const per = S.over_time * times;
    let far = 0;
    const others: Pair[] = [];
    const out = (back ? armies.toReversed() : armies).map(({ foot = 0, horse = 0, at, side, seen }): Stands => {
      const [f, h] = [foot, horse].map((n) => (n > 0 ? Math.max(1, Math.round(n / per)) : 0)) as [number, number];
      const shape = square(f, h, false);
      const [w, mid] = [spread(shape) + 2 * g, (Math.max(...shape.map((q) => q.y)) + Math.min(...shape.map((q) => q.y))) / 2];
      const tries = (reach: number): Try[] =>
        [side, -side].flatMap((s) => Array.from({ length: 9 }, (_, i) => (i * reach) / 8).flatMap((out) => Array.from({ length: 11 }, (_, i) => ((i % 2 ? -1 : 1) * ((i + 1) >> 1) * reach) / 8).filter((dy) => Math.hypot(out, dy) <= reach).map((dy): Try => ({ dx: s * (0.024 + w / 2 + out), dy: dy - mid, cost: Math.hypot(out, dy) / reach + (s === side ? 0 : 0.15) })))).sort((a, b) => a.cost - b.cost);
      const inside = (q: Try) => !seen || (at[0] + (q.dx - w / 2) * wide > seen[0] && at[0] + (q.dx + w / 2) * wide < seen[1]);
      const find = (list: (reach: number) => Try[]) => settled(on, [at[0], at[1]], [{ wide, cities, others }], { order: "closed", foot: f, horse: h }, undefined, list);
      const place = (seen && find((reach) => tries(reach).filter(inside))) || find(tries);
      if (!place) return { men: [], per, why: "no land beside it within the width of its camp" };
      const men = place.slots.map((q) => ({ x: at[0] + q.x * wide, y: at[1] + q.y * wide, horse: q.kind === "h" }));
      others.push(...men.map((m): Pair => [m.x, m.y]));
      far = Math.max(far, Math.hypot(place.dx, place.dy + mid));
      return { men, per };
    });
    const cost = far + 0.03 * k + out.filter((q) => q.why).length;
    if (!best || cost < best.cost) best = { out: back ? out.reverse() : out, cost };
  }
  return best!.out;
}

const heading = (a: Pair, b: Pair) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** How far out in a direction a place lies: who stands farthest out leaves first and arrives farthest on. */
const along = (h: number) => (q: { x: number; y: number }) => q.x * Math.cos(h) + q.y * Math.sin(h);

/** The point so many metres along a leg, and where it leads there (counter-clockwise from east). */
function pointAt(l: Leg, s: number): { x: number; y: number; h: number } {
  const end = l.s.at(-1)!;
  const find = (d: number): Pair => {
    const c = Math.min(end, Math.max(0, d));
    let [a, b] = [0, l.s.length - 1];
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (l.s[m]! <= c) a = m;
      else b = m;
    }
    const u = l.s[b]! > l.s[a]! ? (c - l.s[a]!) / (l.s[b]! - l.s[a]!) : 0;
    return [mix(l.p[a]![0], l.p[b]![0], u), mix(l.p[a]![1], l.p[b]![1], u)];
  };
  // Corners are walked round: the middle of a short stretch before and behind, and the way it leads.
  const r = Math.min(0.09 * end, l.long * 0.03 * end + 0.02 * end, s, end - s);
  const [p, q, m] = [find(s - r), find(s + r), find(s)];
  const e = 0.04 * end;
  return { x: (p[0] + q[0] + 2 * m[0]) / 4, y: (p[1] + q[1] + 2 * m[1]) / 4, h: heading(find(Math.max(0, Math.min(s - e, end - 2 * e))), find(Math.min(end, Math.max(s + e, 2 * e)))) };
}
/** The seconds the column has walked on a leg at `t`; before and after it the clock just runs. */
function clockAt(l: Leg, t: number, step: number): number {
  if (t <= l.t0) return t - l.t0;
  if (t >= l.t1) return l.clock.at(-1)! + t - l.t1;
  const i = (t - l.t0) / step;
  const a = Math.min(l.clock.length - 2, Math.floor(i));
  return mix(l.clock[a]!, l.clock[a + 1]!, i - a);
}
/** How far the army's head was after so many seconds of walking. */
function goneAt(l: Leg, w: number): number {
  if (w <= 0) return 0;
  let [a, b] = [0, l.clock.length - 1];
  if (w >= l.clock[b]!) return l.gone[b]!;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (l.clock[m]! <= w) a = m;
    else b = m;
  }
  return l.clock[b]! > l.clock[a]! ? mix(l.gone[a]!, l.gone[b]!, (w - l.clock[a]!) / (l.clock[b]! - l.clock[a]!)) : l.gone[b]!;
}

/** The part of the picture's width a full column takes, for how long its last men need. */
const REACH = 0.26;
/** The same for a column of men on foot in one line; its first units are on the way before the banner. */
const LINE = 0.14;

/** The ways of an army between two cuts. Two of them become one while the last men of the first have not come in yet: then the column halts as it is. */
function legsOf(c: Course, a: number, b: number, wideAt: (t: number) => number, line = false): Leg[] {
  const { step, at } = c;
  const d = (i: number) => Math.hypot(at[i + 1]![0] - at[i]![0], at[i + 1]![1] - at[i]![1]);
  const runs: [number, number][] = [];
  for (let i = a; i < b; i++) {
    if (d(i) < 1e-5 * wideAt(i * step)) continue;
    const last = runs.at(-1);
    if (last && last[1] === i) last[1] = i + 1;
    else runs.push([i, i + 1]);
  }
  const make = ([i, j]: [number, number]): Leg => {
    const wide = wideAt(((i + j) / 2) * step);
    const [p, s, gone] = [[at[i]!] as Pair[], [0], [0]];
    for (let k = i; k < j; k++) {
      const m = d(k);
      gone.push(gone.at(-1)! + m);
      if (m > 0) p.push(at[k + 1]!), s.push(gone.at(-1)!);
    }
    const steps = Array.from({ length: j - i }, (_, k) => d(i + k)).filter((m) => m > 1e-5 * wide).sort((x, y) => x - y);
    // The clock slows down and starts again over a second and a half, so that nobody freezes in his step.
    const walks = Array.from({ length: j - i }, (_, k) => (d(i + k) > 1e-5 * wide ? 1 : 0));
    const clock = [0];
    walks.forEach((_, k) => {
      const near = walks.slice(Math.max(0, k - 3), k + 4);
      clock.push(clock.at(-1)! + (step * near.reduce((a, b) => a + b, 0)) / near.length);
    });
    return { wide, ends: [wideAt(i * step), wideAt(Math.min(b, j + Math.round(3 / step)) * step)], clock, t0: i * step, t1: j * step, p, s, gone, v: steps[Math.floor(0.7 * steps.length)]! / step, long: ease(gone.at(-1)! / (0.45 * wide)) };
  };
  const out: [number, number][] = [];
  for (const r of runs) {
    const last = out.at(-1);
    const l = last && make(last);
    if (l && r[0] * step < l.t1 + (line ? LINE * l.wide : REACH * l.wide * l.long) / l.v + 0.5) last![1] = r[1];
    else out.push([...r]);
  }
  return out.map(make);
}

/** How each man goes on a leg, from where he stands at its start. */
function gaitsOf(order: Order, slots: Map<number, Slot>, h: number): Map<number, Gait> {
  const out = new Map<number, Gait>();
  if (order === "column") return new Map([...slots].map(([id, q]) => [id, { back: q.back!, lane: q.lane!, col: 0, dx: 0, dy: 0, wave: 0, own: 0 }]));
  const still = { col: 0, dx: 0, dy: 0, wave: 0, own: 0 };
  const far = along(h);
  const men = [...slots].filter(([, q]) => q.kind !== "e").sort(([i, p], [j, q]) => far(q) - far(p) || i - j);
  const front = 0.03 + (men.length < slots.size ? 0.02 : 0);
  for (const [id, q] of slots) if (q.kind === "e") out.set(id, { back: 0.03, lane: 0, ...still });
  if (order === "closed") {
    let back = front;
    let row: [number, Slot][] = [];
    const flush = () => {
      if (!row.length) return;
      const rides = row[0]![1].kind === "h";
      const side = ([, q]: [number, Slot]) => -q.x * Math.sin(h) + q.y * Math.cos(h);
      row.sort((p, q) => side(p) - side(q) || p[0] - q[0]);
      row.forEach(([id], i) => out.set(id, { back, lane: (i - (row.length - 1) / 2) * g * (rides ? 1.35 : 1), ...still }));
      back += g * (rides ? 1.4 : 1.05);
      row = [];
    };
    // A large army goes broader, so that its column stays on the picture.
    const files = Math.max(5, Math.round(men.length / 48));
    for (const m of men) {
      if (row.length && (row[0]![1].kind !== m[1].kind || row.length >= (m[1].kind === "h" ? Math.max(3, files - 2) : files))) flush();
      row.push(m);
    }
    flush();
    const deep = Math.max(1, back / REACH);
    for (const q of out.values()) q.back /= deep;
    return out;
  }
  const bands = Map.groupBy(men, ([, q]) => q.band);
  const middle = (list: [number, Slot][]) => ({ x: list.reduce((n, [, q]) => n + q.x, 0) / list.length, y: list.reduce((n, [, q]) => n + q.y, 0) / list.length });
  const all = [...bands].map(([band, list]) => ({ band, list, at: middle(list), rides: list[0]![1].kind === "h" })).sort((p, q) => far(q.at) - far(p.at) || p.band - q.band);
  const [foot, horse] = [all.filter((b) => !b.rides), all.filter((b) => b.rides)];
  const rows = Math.ceil(foot.length / 3);
  const deep = Math.min(0.045, 0.19 / Math.max(1, rows));
  const put = (b: (typeof all)[number], back: number, col: number, wave: number) => {
    for (const [id, q] of b.list) out.set(id, { back, lane: 0, col, dx: q.x - b.at.x, dy: q.y - b.at.y, wave, own: R(b.band, 9) * 2 * Math.PI });
  };
  foot.forEach((b, i) => put(b, front + 0.005 + Math.floor(i / 3) * deep + [0.016, 0, 0.024][i % 3]! * (deep / 0.045), (i % 3) - 1, 0.007));
  // Riders range ahead of the army, beside it and behind it.
  horse.forEach((b, i) => put(b, mix(-0.045, Math.min(0.2, rows * deep), horse.length > 2 ? (i >> 1) / Math.max(1, (horse.length - 1) >> 1) : 0) + R(b.band, 3) * 0.02, i % 2 ? 1.75 : -1.75, 0.034));
  return out;
}

/** Everything about one army that does not change with the second: worked out once a scene. */
interface Host {
  on: Footing;
  crowd: Crowd;
  parts: Record<Order, Part[]>;
  moved: Moved[];
}

const totalOf = (many: Record<Kind, number>) => many.f + many.h + many.e + many.p;
/** An army's numbers over time. What changes while it is out of the picture or put elsewhere is changed at once: nobody runs into a picture that has just begun. */
function holdsOf(s: Scene, group: string, { at, cuts, step }: Course) {
  const begins = (t: number) => {
    return cuts.some((c) => Math.abs(c - t) < 0.11) || (t > 0 && !at[Math.ceil(t / step - 1e-6) - 1]);
  };
  return numbersOf(s, group).map((h) => (begins(h.t) ? { ...h, seconds: 0 } : h));
}
function crowdOf(s: Scene, course: Course, group: string, place: (p: Pos) => Pair, per: number): Crowd {
  const holds = holdsOf(s, group, course);
  const rides = s.file.groups.find((q) => q.id === group)?.element === "counter.horse";
  const many = Object.fromEntries((["f", "h", "e", "p"] as const).map((k) => [k, Math.max(...holds.map((h) => manyOf(h.k, k, per, rides)))])) as Record<Kind, number>;
  const kindOf = (id: number): Kind => (id < many.f ? "f" : id < many.f + many.h ? "h" : id < many.f + many.h + many.e ? "e" : "p");
  const total = totalOf(many);
  const spans = Array.from({ length: total }, () => [] as { from: number; until: number; to?: { at: Pair; stay: boolean; k: number } }[]);
  for (const [kind, first] of [["f", 0], ["h", many.f], ["e", many.f + many.h], ["p", many.f + many.h + many.e]] as const) {
    const now = holds.map((h) => manyOf(h.k, kind, per, rides));
    for (let k = 0; k < now[0]!; k++) spans[first + k]!.push({ from: -Infinity, until: Infinity });
    for (let j = 1; j < holds.length; j++) {
      const [h, was, is] = [holds[j]!, now[j - 1]!, now[j]!];
      for (let k = was; k < is; k++) spans[first + k]!.push({ from: h.t + (0.6 * h.seconds * (k - was)) / (is - was), until: Infinity });
      let k = is;
      for (const q of kind === "e" || kind === "p" ? [] : (h.k.leave ?? [])) {
        const n = Math.min(was - k, Math.round(((kind === "f" ? q.foot : q.horse) ?? 0) / per));
        const at = place(q.to);
        for (let i = 0; i < n; i++, k++) Object.assign(spans[first + k]!.at(-1)!, { until: h.t + 0.4 * h.seconds * R(k, 31), to: { at, stay: !!q.stay, k: i } });
      }
      // The others fall behind one after another.
      for (const from = k; k < was; k++) spans[first + k]!.at(-1)!.until = h.t + 0.75 * h.seconds * ((k - from + R(k, 32)) / (was - from));
    }
  }
  return { per, many, kindOf, since: (id, t) => spans[id]!.findLast((q) => q.from <= t) ?? null };
}

const alive = (c: Crowd, t: number): number[] => {
  const out: number[] = [];
  for (let id = 0; id < totalOf(c.many); id++) {
    const q = c.since(id, t);
    if (q && q.until > t) out.push(id);
  }
  return out;
};

/** Gives men places in a halt: in the order in which they come, to the places farthest on first. */
function settle(c: Crowd, order: Order, men: number[], h: number, find: (asks: Asks) => Fit<Slot> | null, tell: (f: Fit<Slot> | null) => void): Map<number, Slot> {
  const by = Map.groupBy(men, c.kindOf);
  const [f, r, e, pack] = [by.get("f") ?? [], by.get("h") ?? [], by.get("e") ?? [], order === "column" ? (by.get("p") ?? []) : []];
  const asks: Asks = { order, foot: f.length, horse: r.length, elephant: e.length > 0, pack: pack.length, h };
  const found = find(asks);
  tell(found);
  // Without room it stands as in open land: the check refuses the picture, and the page shows what is wrong.
  const free = found?.slots ?? shapeOf(asks);
  const far = along(h);
  const out = new Map<number, Slot>();
  for (const [kind, list] of [["f", f], ["h", r], ["p", pack]] as const) {
    const mine = free.filter((q) => q.kind === kind);
    // The camp of a column has its places in the order in which they fill.
    if (order === "column") {
      list.forEach((id, i) => out.set(id, mine[i]!));
      continue;
    }
    // A band stays together: its middle says when its turn comes.
    const mid = new Map([...Map.groupBy(mine, (q) => q.band)].map(([b, l]) => [b, l.reduce((n, q) => n + far(q), 0) / l.length]));
    mine.sort((p, q) => mid.get(q.band)! - mid.get(p.band)! || p.band - q.band || far(q) - far(p));
    list.forEach((id, i) => out.set(id, mine[i]!));
  }
  for (const id of e) out.set(id, free.find((q) => q.kind === "e")!);
  return out;
}

/** What the studio did for an army that had no room where the scene puts it; `none`: there is no room, and the picture is refused. */
export interface Moved {
  t: number;
  what: "moved" | "closer" | "fewer" | "none";
  km: number;
  per: number;
}
/** What an army's surroundings are over a halt, and what its scene allows there. */
export interface Around {
  sights: (from: number, to: number) => Sight[];
  allowed: (from: number, to: number) => ReadonlySet<Hinder>;
}
/** The line of those who are left: each keeps his turn, and the gaps of the lost are closed. */
function closeUp(c: Crowd, slots: Map<number, Slot>): Map<number, Slot> {
  const by = Map.groupBy([...slots].sort(([a, p], [b, q]) => p.back! - q.back! || a - b), ([id]) => c.kindOf(id));
  const many = (k: Kind) => by.get(k)?.length ?? 0;
  const line = march(many("f"), many("h"), many("p"), many("e") > 0);
  return new Map([...by].flatMap(([kind, list]) => line.filter((p) => p.kind === kind).map((p, i): [number, Slot] => [list[i]![0], { ...list[i]![1], back: p.back, lane: p.lane }])));
}
function partsOf(s: Scene, group: string, c: Course, crowd: Crowd, order: Order, round: Around, on: Footing, wideAt: (t: number) => number, moved: Moved[]): Part[] {
  const { step, at } = c;
  const out: Part[] = [];
  const holds = holdsOf(s, group, c);
  for (let i = 0; i < at.length; i++) {
    if (!at[i]) continue;
    let j = i;
    const cut = (k: number) => c.cuts.some((t) => t > k * step && t <= (k + 1) * step);
    while (at[j + 1] && !cut(j)) j++;
    const [from, to] = [i ? (c.cuts.find((t) => t > (i - 1) * step && t <= i * step) ?? (i - 1) * step) : -Infinity, c.cuts.find((t) => t > j * step && t <= (j + 1) * step) ?? (j === at.length - 1 ? Infinity : (j + 1) * step)];
    const legs = legsOf(c, i, j, wideAt, order === "column");
    const part: Part = { from, to, halts: [], legs: [] };
    // Standing, it looks where it will go; first of all a mixed crowd, so that who falls first says nothing.
    let men = alive(crowd, Math.max(0, i * step)).sort((p, q) => R(p, 41) - R(q, 41));
    let h = legs[0] ? pointAt(legs[0], 0).h : 0;
    let [start, spot] = [-Infinity, at[i]!];
    for (let k = 0; ; k++) {
      const next = legs[k];
      // It keeps its places while the camera comes nearer or goes back: they are free in all of these pictures.
      const [since, until] = [Math.max(start, i * step), Math.min(next?.t0 ?? to, j * step)];
      const [here, sights, allowed] = [spot, round.sights(since, until), new Set(round.allowed(since, until))];
      // Whoever is carried and halts on land has gone ashore, all of him.
      if (atSea(on, here, wideAt(since)) < 0.5) allowed.delete("water");
      const room = roomAt(on, here, sights, allowed);
      const find = (asks: Asks) => settled(on, here, sights, asks, allowed);
      const tell = (f: Fit<Slot> | null) => {
        const km = f ? (Math.hypot(f.dx, f.dy) * wideAt(since)) / 1000 : 0;
        const what = !f ? "none" : km > 0 ? "moved" : f.close < 1 ? "closer" : crowd.per > S.per ? "fewer" : null;
        if (what) moved.push({ t: since, what, km, per: crowd.per });
      };
      // After a short move everyone takes the place he had. Where some would have no room there, the camp goes beside its spot as
      // it is: formed anew, its men would cross each other's way on so short a one.
      const old = k && legs[k - 1]!.long < 0.6 ? part.halts[k - 1]!.forms.at(-1)!.slots : null;
      let same: Map<number, Slot> | null = null;
      if (old && men.every((id) => (order !== "column" && crowd.kindOf(id) === "p") || old.has(id))) {
        const mine = men.filter((id) => old.has(id));
        const as = mine.map((id) => old.get(id)!);
        const beside = on.shore(...here) <= 0 && as.every((q) => room(q.x, q.y)) ? { slots: as, dx: 0, dy: 0, close: 1 } : settled(on, here, sights, { order, foot: 0, horse: 0 }, allowed, undefined, as);
        if (beside) same = new Map(mine.map((id, i) => [id, beside.slots[i]!]));
        if (beside?.dx || beside?.dy) tell(beside);
      }
      if (k) part.legs[k - 1]!.together = !!same;
      const halt: Halt = { at: spot, cities: sights.at(-1)?.cities ?? [], forms: [{ t: start, seconds: 0, slots: same ?? settle(crowd, order, men, h, find, tell) }] };
      // Where its number changes while it stands, the others close up.
      for (const q of holds) {
        const t = q.t + 0.4 * q.seconds;
        if (t <= Math.max(start, i * step) || t >= (next?.t0 ?? to)) continue;
        const [was, far] = [halt.forms.at(-1)!.slots, along(h)];
        const now = new Set(alive(crowd, q.t + q.seconds + 0.01));
        // In a column's camp the places of the lost stay empty; the ranks close when it next sets off.
        if (order === "column" && [...now].every((id) => was.has(id) || crowd.kindOf(id) === "e")) {
          halt.forms.push({ t, seconds: 0, slots: new Map([...now].map((id) => [id, was.get(id) ?? { ...ELEPHANT, band: 0 }])) });
          continue;
        }
        const stay = [...was].filter(([id]) => now.has(id)).sort(([a, p], [b, r]) => far(r) - far(p) || a - b).map(([id]) => id);
        halt.forms.push({ t, seconds: Math.max(1.5, q.seconds), slots: settle(crowd, order, [...stay, ...[...now].filter((id) => !was.has(id))], h, find, tell) });
      }
      part.halts.push(halt);
      if (!next) break;
      const slots = halt.forms.at(-1)!.slots;
      const wide = next.wide;
      // Who comes to the army on its way walks with the last.
      const end = alive(crowd, next.t1);
      // In a column they have their place in the line from the start, and come up behind it (`filed`).
      const during = holds.map((q) => q.t + q.seconds + 0.01).filter((t) => t > next.t0 && t < next.t1);
      const come = [next.t0 + 0.01, ...during].flatMap((t) => alive(crowd, t)).concat(end).filter((id) => !slots.has(id));
      const all = new Map([...slots, ...[...new Set(come)].map((id): [number, Slot] => [id, { kind: crowd.kindOf(id), x: 0, y: 0, band: 0, back: 1, lane: 0 }])]);
      const gaits = gaitsOf(order, order === "column" ? closeUp(crowd, all) : slots, pointAt(next, 0).h);
      for (const id of come) if (!gaits.has(id)) gaits.set(id, { back: REACH * R(id, 42), lane: (R(id, 43) - 0.5) * 4 * g, col: 0, dx: 0, dy: 0, wave: 0, own: 0 });
      // The columns stand far apart in open land and close at the narrow spots of the way: its start and end, and its sharpest bend.
      const len = next.s.at(-1)!;
      let [bend, sharp] = [0, 0.5];
      for (let q = 1; q < 40; q++) {
        const [a, b] = [pointAt(next, ((q - 1) / 40) * len).h, pointAt(next, ((q + 1) / 40) * len).h];
        const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
        if (turn > sharp) [bend, sharp] = [(q / 40) * len, turn];
      }
      const open = (d: number, w: number) => ease(Math.min(1, Math.abs(d) / w));
      part.legs.push({ leg: next, gaits, dry: new Map(), narrow: (d) => 0.12 + 0.88 * (bend ? open(d - bend, 0.12 * wide) : 1) * open(d - len, 0.16 * wide) });
      h = pointAt(next, len).h;
      men = end.sort((p, q) => gaits.get(p)!.back - gaits.get(q)!.back || p - q);
      [start, spot] = [next.t1, next.p.at(-1)!];
    }
    out.push(part);
    i = j;
  }
  return out;
}

const kept = new WeakMap<Scene, Map<string, Host>>();
function hostOf(s: Scene, group: Group, course: Course, wideAt: (t: number) => number, place: (p: Pos) => Pair, on: Footing, round: Around): Host {
  let all = kept.get(s);
  if (!all) kept.set(s, (all = new Map()));
  let h = all.get(group.id);
  if (h?.on === on) return h;
  // Only the orders it ever takes: a camp it never makes needs no room.
  const first = group.orders?.[0];
  const used = new Set<Order>([...(first && timeOf(first.at, s.beats) <= 0 ? [] : [NORMAL]), ...(group.orders ?? []).map((k) => k.order)]);
  const make = (per: number): Host => {
    const crowd = crowdOf(s, course, group.id, place, per);
    const moved: Moved[] = [];
    const parts = Object.fromEntries([...used].map((o) => [o, partsOf(s, group.id, course, crowd, o, round, on, wideAt, moved)]));
    for (const o of ORDERS) parts[o] ??= parts[[...used][0]!]!;
    return { on, crowd, parts: parts as Host["parts"], moved: moved.sort((a, b) => a.t - b.t) };
  };
  // Where there is no room for them all, one man stands for more soldiers, through the whole scene; where that does not help
  // either, all are drawn as they were asked for and the check refuses the picture.
  h = make(S.per);
  for (const times of FEWER.slice(1)) {
    if (!h.moved.some((m) => m.what === "none")) break;
    const fewer = make(S.per * times);
    if (!fewer.moved.some((m) => m.what === "none")) h = fewer;
  }
  all.set(group.id, h);
  return h;
}

/** A man's place in a halt at a second, in metres from its middle. */
function slotAt(h: Halt, id: number, t: number, wide: number): Pair {
  let q: Pair | null = null;
  for (const f of h.forms) {
    const n = f.slots.get(id);
    if (!n || (q && f.t > t)) continue;
    const u = q && f.seconds ? ease((t - f.t) / f.seconds) : 1;
    q = q ? [mix(q[0], n.x, u), mix(q[1], n.y, u)] : [n.x, n.y];
  }
  return q ? [q[0] * wide, q[1] * wide] : [0, -0.03 * wide];
}
/** How far beside the point of the way he has reached a man goes: from his old place over his place in the column to his new one. */
function besides(p: Part, k: number, id: number, s: number, q: { h: number }, t: number, wide: number): Pair {
  const { leg, gaits, narrow } = p.legs[k]!;
  const m = gaits.get(id);
  const end = leg.s.at(-1)!;
  // He leaves his old place and finds the new one over a good stretch of the way, or he would have to run.
  // Along the way everything keeps to the ground, or a camera that comes nearer would drive him on.
  const over = Math.min(0.24 * leg.wide, end / 2);
  const [a, b] = [1 - ease(s / over), ease((s - (end - over)) / over)];
  const w = (1 - a - b) * leg.long;
  let [side, ex, ey] = [(m?.lane ?? 0) * wide, 0, 0];
  if (m && m.wave > 0) {
    const n = narrow(s);
    side = (m.col * 0.034 * n + Math.sin(s / ((m.wave > 0.02 ? 0.05 : 0.07) * leg.wide) + m.own) * m.wave * (0.25 + 0.75 * n)) * wide;
    const [r, f] = [(0.62 + 0.38 * n) * wide, 0.35 * g * wide];
    [ex, ey] = [m.dx * r + Math.sin(s / (0.03 * leg.wide) + id * 1.7) * f, m.dy * r + Math.cos(s / (0.034 * leg.wide) + id * 2.3) * f];
  }
  const [from, to] = [slotAt(p.halts[k]!, id, t, wide), slotAt(p.halts[k + 1]!, id, t, wide)];
  // A short move has no full column: between the two places he goes partly straight from one to the other.
  const [mid, half] = [(1 - a - b) * (1 - leg.long), ease(s / end)];
  const [f, e] = [a + mid * (1 - half), b + mid * half];
  return [(-Math.sin(q.h) * side + ex) * w + from[0] * f + to[0] * e, (Math.cos(q.h) * side + ey) * w + from[1] * f + to[1] * e];
}
/** The share of his way beside the army at which a man stays on land, at 48 points of a leg: he draws in before a bay and out again behind it. */
function dryOf(p: Part, k: number, id: number, on: Footing): number[] {
  const { leg, dry } = p.legs[k]!;
  let out = dry.get(id);
  if (out) return out;
  const [N, end] = [48, leg.s.at(-1)!];
  const free = Array.from({ length: N + 1 }, (_, i) => {
    const q = pointAt(leg, (i / N) * end);
    if (on.shore(q.x, q.y) <= 0) return 0.3;
    const [x, y] = besides(p, k, id, (i / N) * end, q, (leg.t0 + leg.t1) / 2, leg.wide);
    let f = 10;
    while (f > 0 && on.shore(q.x + (x * f) / 10, q.y + (y * f) / 10) < 0.004 * leg.wide) f--;
    return f / 10;
  });
  const near = Math.min(N / 4, Math.max(1, Math.round((0.06 * leg.wide * N) / end)));
  const least = free.map((_, i) => Math.min(...free.slice(Math.max(0, i - near), i + near + 1)));
  // At both ends he stands in his place.
  out = least.map((_, i) => mix(1, least.slice(Math.max(0, i - near), i + near + 1).reduce((a, b, _k, l) => a + b / l.length, 0), ease(Math.min(i, N - i) / near)));
  dry.set(id, out);
  return out;
}
/** A way from a camp or into one: corners as metres from the camp's middle and shares of the picture's width, and how far along each lies. */
interface Lane {
  p: { m: Pair; q: Pair }[];
  s: number[];
}
const laneOf = (p: Lane["p"], wide: number): Lane => {
  const at = p.map(({ m, q }): Pair => [m[0] + q[0] * wide, m[1] + q[1] * wide]);
  const s = [0];
  for (let i = 1; i < at.length; i++) s.push(s[i - 1]! + Math.hypot(at[i]![0] - at[i - 1]![0], at[i]![1] - at[i - 1]![1]));
  return { p, s };
};
/** A way that would lead through a city gets a corner beside it, on the side it passes anyway. */
const besideCities = (p: Lane["p"], halt: Halt, wide: number): Lane["p"] =>
  p.flatMap((to, i) => {
    if (!i) return [to];
    const [a, b] = [p[i - 1]!, to].map(({ m, q }): Pair => [halt.at[0] + m[0] + q[0] * wide, halt.at[1] + m[1] + q[1] * wide]) as [Pair, Pair];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(dx, dy);
    const corners = halt.cities.flatMap((c) => {
      const along = ((c.x - a[0]) * dx + (c.y - a[1]) * dy) / long;
      const off = ((a[0] - c.x) * dy - (a[1] - c.y) * dx) / long;
      if (!(along > 0 && along < long && Math.abs(off) < 1.3 * c.reach)) return [];
      const side = (off < 0 ? -1.5 : 1.5) * c.reach;
      return [{ along, m: [c.x + (side * dy) / long - halt.at[0], c.y - (side * dx) / long - halt.at[1]] as Pair, q: [0, 0] as Pair }];
    });
    return [...corners.sort((x, y) => x.along - y.along).map(({ m, q }) => ({ m, q })), to];
  });
const onLane = ({ p, s }: Lane, d: number, wide: number): Pair => {
  let i = 1;
  while (i < s.length - 1 && d > s[i]!) i++;
  const u = clamp((d - s[i - 1]!) / Math.max(1e-9, s[i]! - s[i - 1]!));
  const [a, b] = [p[i - 1]!, p[i]!];
  return [mix(a.m[0], b.m[0], u) + mix(a.q[0], b.q[0], u) * wide, mix(a.m[1], b.m[1], u) + mix(a.q[1], b.q[1], u) * wide];
};
/** A column's leg by the man: his way from his place to the road and from the road to his next place, and where he leaves the road. */
interface File {
  out: Lane;
  into: Lane;
  off: number;
}
interface Filed {
  /** The pace in full march, until when the banner keeps it, and how far behind the banner the line begins. */
  v: number;
  until: number;
  lead: number;
  /** How far along the way they come to the road. */
  join: number;
  men: Map<number, File>;
}
/**
 * How far beside its road a file walks at a point of it. The column goes on the land as a whole: where a coast runs into
 * its width it moves over to the other side, and only between two waters its files close up. So nobody walks on the sea, and
 * none is pushed onto the next.
 */
function widthOn(p: Part, k: number, d: number, lane: number, on: Footing): number {
  const l = p.legs[k]!;
  const [N, end] = [96, l.leg.s.at(-1)!];
  const lanes = [...l.gaits.values()].map((m) => m.lane);
  const [left, right] = [Math.min(0, ...lanes), Math.max(0, ...lanes)];
  if (!(right > left)) return lane;
  if (!l.sides) {
    const { wide } = l.leg;
    const [near, need, step, far] = [Math.max(1, Math.round((0.03 * wide * N) / end)), 0.004 * wide, 0.002, 0.06];
    // The land across the road, as far as it matters: from where to where beside it, in picture widths.
    const land = Array.from({ length: N + 1 }, (_, i): Pair => {
      const q = pointAt(l.leg, (i / N) * end);
      const free = (o: number) => on.shore(q.x - Math.sin(q.h) * o * wide, q.y + Math.cos(q.h) * o * wide) > need;
      let from = 0;
      for (let o = 0; !free(from) && o <= far; o += step) from = free(o) ? o : free(-o) ? -o : 0;
      if (!free(from)) return [left, right];
      let [a, b] = [from, from];
      while (a > -far && free(a - step)) a -= step;
      while (b < far && free(b + step)) b += step;
      return [a, b];
    });
    const place = land.map((own, i): Pair => {
      const round = land.slice(Math.max(0, i - near), i + near + 1);
      const [a, b] = [Math.max(...round.map((q) => q[0])), Math.min(...round.map((q) => q[1]))];
      const [lo, hi] = a < b ? [a, b] : own;
      const w = Math.min(right - left, hi - lo);
      const from = Math.min(hi - w, Math.max(lo, left));
      return [from, from + w];
    });
    const even = (o: 0 | 1) => place.map((_, i) => place.slice(Math.max(0, i - near), i + near + 1).reduce((n, q, _k, all) => n + q[o] / all.length, 0));
    l.sides = [even(0), even(1)];
  }
  const i = clamp(d / end) * N;
  const [a, b] = l.sides.map((side) => mix(side[Math.floor(i)]!, side[Math.min(N, Math.floor(i) + 1)]!, i % 1)) as Pair;
  return mix(a, b, (lane - left) / (right - left));
}
/** The slowest a column goes, in widths of the picture a second: about half a man's height. */
const SLOW = 0.005;
function filed(p: Part, k: number, step: number, on: Footing): Filed | null {
  const l = p.legs[k]!;
  if (l.together) return null;
  if (l.filed) return l.filed;
  const { leg, gaits } = l;
  const [end, wide, [near, far]] = [leg.s.at(-1)!, leg.wide, leg.ends];
  const [a, b] = [p.halts[k]!.forms.at(-1)!.slots, p.halts[k + 1]!.forms[0]!.slots];
  const [p0, p1] = [p.halts[k]!, p.halts[k + 1]!];
  const corners = (q: Slot): Lane["p"] => [q.turn!, q.row!, [0, 0] as Pair].map(([x, y]) => ({ m: [0, 0], q: [q.x + x, q.y + y] }));
  /** The point of the road `d` metres along, in his file, seen from a halt. */
  const road = (d: number, wideLane: number, from: Pair): Lane["p"][number] => {
    const [q, lane] = [pointAt(leg, d), widthOn(p, k, d, wideLane, on)];
    return { m: [q.x - from[0], q.y - from[1]], q: [-Math.sin(q.h) * lane, Math.cos(q.h) * lane] };
  };
  // Out of the camp they go down its street, or straight to a point of the road farther on where that is the shorter way.
  const leave = (id: number, m: Gait, join: number): Lane => {
    const [from, gate] = [a.get(id), road(join, m.lane, p.halts[k]!.at)];
    if (!from) {
      // He was not in the camp: he comes up on the road from behind it, in his place in the line.
      const { h } = pointAt(leg, 0);
      const back = m.back + LINE;
      return laneOf(besideCities([{ m: [gate.m[0], gate.m[1]], q: [gate.q[0] - Math.cos(h) * back, gate.q[1] - Math.sin(h) * back] }, gate], p0, near), near);
    }
    const [slot, row, street] = corners(from).reverse() as [Lane["p"][number], Lane["p"][number], Lane["p"][number]];
    const way = (l: Lane["p"]) => laneOf(besideCities(l, p0, near), near);
    if (!join) return way([slot, row, street, gate]);
    // Where water lies between, they go by the gate after all.
    const [x, y] = [row.q[0] * near, row.q[1] * near];
    const dry = Array.from({ length: 13 }, (_, i) => i / 12).every((u) => on.shore(p.halts[k]!.at[0] + mix(x, gate.m[0], u), p.halts[k]!.at[1] + mix(y, gate.m[1], u)) > 0);
    return way(dry ? [slot, row, gate] : [slot, row, road(0, m.lane, p.halts[k]!.at), road(join / 2, m.lane, p.halts[k]!.at), gate]);
  };
  const v = Math.max(leg.v, SLOW * wide);
  let until = 0;
  for (let w = 0; w < leg.clock.at(-1)!; w += step) if ((goneAt(leg, w + step) - goneAt(leg, w)) / step >= 0.85 * v) until = w + step;
  // Nobody can be on the road before he has come to it from his place; where the halt is long enough they set off before the banner.
  const early = v * Math.max(0, leg.t0 - (k ? p.legs[k - 1]!.leg.t1 + (LINE * wide) / v : Math.max(0, p.from)) - 0.7);
  const line = [...gaits].filter(([id, m]) => m.back > 0 && a.has(id));
  let [join, lead] = [0, Infinity];
  for (let j = 0; j <= Math.min(0.2 * wide, 0.4 * end) && lead > 0; j += 0.02 * wide) {
    const late = Math.max(0, ...line.map(([id, m]) => leave(id, m, j).s.at(-1)! - m.back * wide - j - early));
    if (late < lead - 0.004 * wide) [join, lead] = [j, late];
  }
  const men = new Map<number, File>();
  for (const [id, m] of gaits) {
    const to = b.get(id) ?? a.get(id);
    // He turns off the road where his row lies, so nobody walks to the gate and back again.
    const off = Math.max(0.5 * end, end - (to ? Math.hypot(to.x + to.turn![0], to.y + to.turn![1]) * far : 0));
    const turn = road(off, m.lane, p.halts[k + 1]!.at);
    men.set(id, { out: leave(id, m, join), into: laneOf(to ? besideCities([turn, ...corners(to).slice(1)], p1, far) : [turn, turn], far), off });
  }
  return (l.filed = { v, until, join, lead, men });
}
/** Nobody walks over a city on his way out of a camp or into it: he goes round its walls. */
function aroundCities([x, y]: Pair, cities: Halt["cities"]): Pair {
  for (const c of cities) {
    const [d, r] = [Math.hypot(x - c.x, y - c.y), 1.3 * c.reach];
    if (d < r && d > 0) return [c.x + ((x - c.x) / d) * r, c.y + ((y - c.y) / d) * r];
  }
  return [x, y];
}
/** A place in stage metres, the metres a man has gone until there, by which his feet step, and where the road leads there (clockwise from east, as a man looks). */
type Spot = [number, number, number, number];
/** How far a man goes on a leg in all. */
const longOf = (p: Part, k: number, id: number): number => {
  const l = p.legs[k]!;
  const f = l.filed?.men.get(id);
  return f ? f.out.s.at(-1)! + f.off - l.filed!.join + f.into.s.at(-1)! : l.leg.s.at(-1)!;
};
/** Where the road leads as an army sets off on a leg. */
const setsOff = (p: Part, k: number): number => (p.legs[k] ? -pointAt(p.legs[k]!.leg, p.legs[k]!.filed?.join ?? 0).h : Math.PI / 2);
/** Where a man of a column is at a second. */
function fileOf(p: Part, id: number, t: number, wide: number, step: number, on: Footing): Spot {
  for (let k = p.legs.length - 1; k >= 0; k--) {
    const { leg, gaits } = p.legs[k]!;
    const w = clockAt(leg, t, step);
    const f = filed(p, k, step, on);
    const m = gaits.get(id);
    if (!f || !m) {
      if (w >= ((m?.back ?? 0.03) * leg.long * leg.wide) / leg.v) return spotOf(p, id, t, wide, step, on);
      continue;
    }
    const { out, into, off } = f.men.get(id)!;
    const first = out.s.at(-1)!;
    let before = 0;
    for (let j = 0; j < k; j++) before += longOf(p, j, id);
    // Those behind keep the pace of the march when the banner has halted, until they are in.
    const head = w < 0 ? f.v * w : w <= f.until ? goneAt(leg, w) : goneAt(leg, f.until) + f.v * (w - f.until);
    // What the first unit lost while the camp broke up, the line makes up again on the way; on a short one only a part, or it would run.
    const end = leg.s.at(-1)!;
    const d = head - m.back * leg.wide - f.lead + Math.min(f.lead, 0.3 * end) * ease(head / end) - f.join + first;
    if (d <= 0) continue;
    if (d < first) {
      const [h, [x, y]] = [p.halts[k]!, onLane(out, d, wide)];
      return [...aroundCities([h.at[0] + x, h.at[1] + y], h.cities), before + d, -pointAt(leg, f.join).h];
    }
    const r = f.join + d - first;
    if (r < off) {
      const [q, lane] = [pointAt(leg, r), widthOn(p, k, r, m.lane, on) * wide];
      return [q.x - Math.sin(q.h) * lane, q.y + Math.cos(q.h) * lane, before + d, -q.h];
    }
    const h = p.halts[k + 1]!;
    if (r - off < into.s.at(-1)!) {
      const [x, y] = onLane(into, r - off, wide);
      // Newcomers may have changed the camp since he turned off for it.
      const [first, now, u] = [h.forms[0]!.slots.get(id), slotAt(h, id, t, wide), (r - off) / into.s.at(-1)!];
      return [...aroundCities([h.at[0] + x + (first ? (now[0] - first.x * wide) * u : 0), h.at[1] + y + (first ? (now[1] - first.y * wide) * u : 0)], h.cities), before + d, -pointAt(leg, off).h];
    }
    const [x, y] = slotAt(h, id, t, wide);
    return [h.at[0] + x, h.at[1] + y, before + longOf(p, k, id), p.legs[k + 1] && t > p.legs[k + 1]!.leg.t0 - 1 ? setsOff(p, k + 1) : -pointAt(leg, off).h];
  }
  const h = p.halts[0]!;
  const [x, y] = slotAt(h, id, t, wide);
  return [h.at[0] + x, h.at[1] + y, 0, setsOff(p, 0)];
}
/** Where a man is on the way of his army at a second, in stage metres. */
function spotOf(p: Part, id: number, t: number, wide: number, step: number, on: Footing): Spot {
  const late = (k: number) => ((p.legs[k]!.gaits.get(id)?.back ?? 0.03) * p.legs[k]!.leg.long * p.legs[k]!.leg.wide) / p.legs[k]!.leg.v;
  let k = p.legs.length - 1;
  while (k >= 0 && clockAt(p.legs[k]!.leg, t, step) < late(k)) k--;
  if (k < 0) {
    const h = p.halts[0]!;
    const [x, y] = slotAt(h, id, t, wide);
    return [h.at[0] + x, h.at[1] + y, 0, setsOff(p, 0)];
  }
  const { leg, gaits } = p.legs[k]!;
  const m = gaits.get(id);
  const end = leg.s.at(-1)!;
  let s = goneAt(leg, clockAt(leg, t, step) - late(k));
  if (m && m.wave > 0) s = Math.min(end, Math.max(0, s + Math.sin((Math.PI * s) / end) * Math.sin(s / (0.09 * leg.wide) + m.own) * 0.006 * leg.wide * leg.long));
  const q = pointAt(leg, s);
  let [x, y] = besides(p, k, id, s, q, t, wide);
  const land = dryOf(p, k, id, on);
  const i = clamp(s / end) * (land.length - 1);
  const f = mix(land[Math.floor(i)]!, land[Math.min(land.length - 1, Math.floor(i) + 1)]!, i - Math.floor(i));
  (x *= f), (y *= f);
  // At a long halt some riders sweep out over the land and come back.
  if (m && m.wave > 0.02 && s >= end && (p.legs[k + 1]?.leg.t0 ?? p.to) - leg.t1 > 6) {
    const u = clamp((t - leg.t1 - late(k) - 0.5) / 4);
    const o = Math.sin(Math.PI * u) ** 2 * leg.long;
    (x += Math.sign(x) * o * 0.05 * wide), (y += Math.sin(2 * Math.PI * u) * 0.022 * wide * leg.long);
  }
  let before = 0;
  for (let j = 0; j < k; j++) before += longOf(p, j, id);
  return [q.x + x, q.y + y, before + s, -q.h];
}

/** How far each order holds at a second; together they are 1. */
export function sharesAt(s: Scene, group: Group, t: number): Record<Order, number> {
  const out = Object.fromEntries(ORDERS.map((o) => [o, o === NORMAL ? 1 : 0])) as Record<Order, number>;
  for (const k of group.orders ?? []) {
    const at = timeOf(k.at, s.beats);
    if (at > Math.max(0, t)) break;
    const u = at > 0 ? ease((t - at) / S.order_seconds) : 1;
    for (const o of ORDERS) out[o] = mix(out[o], k.order === o ? 1 : 0, u);
  }
  return out;
}

/** What an army is asked with: its group, its way, the width of the picture over time and what stands around it. */
export interface Marching {
  group: Group;
  course: Course;
  wideAt: (t: number) => number;
  place: (p: Pos) => Pair;
  round: Around;
}
/** The ways an army has walked until a second, for the trail behind it. A cut ends them only where the army stands elsewhere after it. */
export function trodOf(s: Scene, on: Footing, m: Marching, t: number, alpha: number): Trod[] {
  const parts = hostOf(s, m.group, m.course, m.wideAt, m.place, on, m.round).parts.column;
  const out: Trod[] = [];
  for (let i = parts.findLastIndex((q) => q.from <= t); i >= 0; i--) {
    const part = parts[i]!;
    const [here, before] = [part.halts[0]?.at, parts[i - 1]?.halts.at(-1)?.at];
    const joined = !!here && !!before && Math.hypot(here[0] - before[0], here[1] - before[1]) <= 0.02 * m.wideAt(Math.max(0, part.from));
    for (const [k, { leg, together }] of part.legs.entries()) {
      const w = clockAt(leg, t, m.course.step);
      if (together || w <= 0) continue;
      const [end, last] = [leg.s.at(-1)!, leg.clock.at(-1)!];
      // Those behind keep the pace of the march when the banner has halted, until they are in.
      const banner = w <= last ? goneAt(leg, w) : end + leg.v * (w - last);
      // The line begins as far behind its banner as its men do (`fileOf`): the ground is not worn before they come. The other orders have no line.
      const lead = [...part.halts[k]!.forms.at(-1)!.slots.values()].some((q) => q.turn) ? (filed(part, k, m.course.step, on)?.lead ?? 0) : 0;
      const head = banner - lead + Math.min(lead, 0.3 * end) * ease(banner / end);
      const n = Math.max(2, Math.ceil(end / (0.006 * leg.wide)));
      const d = Array.from({ length: n + 1 }, (_, j) => (j / n) * end);
      out.push({ p: d.map((q) => { const { x, y } = pointAt(leg, q); return [x, y]; }), since: d.map((q) => head - q), v: leg.v, wide: leg.wide, alpha, on: k > 0 || joined });
    }
    if (!joined) break;
  }
  return out;
}
/** Where the studio had to help an army of a scene to its place, and where it could not. */
export const movedOf = (s: Scene, on: Footing, m: Marching): readonly Moved[] => hostOf(s, m.group, m.course, m.wideAt, m.place, on, m.round).moved;

/** The men of an army at second `t` (`wide`: the picture's width in metres), in the order of their numbers. */
export function walkers(s: Scene, n: Mark, t: number, wide: number, on: Footing, { group, course, wideAt, place, round: around }: Marching): Walker[] {
  const host = hostOf(s, group, course, wideAt, place, on, around);
  const { crowd } = host;
  const out: Walker[] = [];
  // An army keeps its feet dry, also where its way runs along the water: who would stand in it goes along the shore. One carried
  // over the water does not (`afloat`), while its middle is out there; it goes aboard and ashore over a second.
  const spans = (group.afloat ?? []).map((a) => [timeOf(a.from, s.beats), timeOf(a.to, s.beats)] as const);
  const land = 1 - ease(atSea(on, [n.x, n.y], wide)) * Math.max(0, ...spans.map(([a, b]) => ease((t - a + 1) / 1) * ease((b + 1 - t) / 1)));
  const ashoreBy = (need: number, e: number) => ([x, y]: Pair, more = 0): Pair => {
    for (let k = 0; k < 12 && land > 0; k++) {
      const d = need + more - on.shore(x, y);
      if (d <= 0) break;
      const [gx, gy] = [on.shore(x + e, y) - on.shore(x - e, y), on.shore(x, y + e) - on.shore(x, y - e)];
      const l = Math.hypot(gx, gy);
      if (l < 1e-6) break;
      (x += ((gx / l) * d * land)), (y += ((gy / l) * d * land));
    }
    return [x, y];
  };
  const dry = ashoreBy(Math.min(0.004 * wide, ashore(wide)), 0.004 * wide);
  /** Evened out over a second a place at a bay may lie in the water again: he keeps to its edge. */
  const edge = ashoreBy(0.0005 * wide, 0.0008 * wide);
  /** Where he is, and where he would be without the water beside him: that way is even, so he turns and steps by it. */
  const exact = (id: number, T: number): [...Spot, Pair] | null => {
    const one = (o: Order) => {
      const p = host.parts[o].findLast((q) => q.from <= T) ?? host.parts[o][0];
      return p ? (o === "column" ? fileOf : spotOf)(p, id, T, wide, course.step, on) : null;
    };
    const shares = sharesAt(s, group, T);
    let [q, sum]: [Spot | null, number] = [null, 0];
    for (const o of ORDERS) {
      const next = shares[o] > 0 ? one(o) : null;
      if (!next) continue;
      sum += shares[o];
      q = q ? [mix(q[0], next[0], shares[o] / sum), mix(q[1], next[1], shares[o] / sum), mix(q[2], next[2], shares[o] / sum), shares[o] > sum / 2 ? next[3] : q[3]] : next;
    }
    // Those whom a coast holds stand behind each other there, not all on its edge.
    return q && [...dry([q[0], q[1]], 0.008 * wide * R(id, 51)), q[2], q[3], [q[0], q[1]]];
  };
  const part = host.parts.column.findLast((q) => q.from <= t) ?? host.parts.column[0];
  if (!part) return out;
  /** His places round a second, evenly spread over 1.2 s and never over a cut: there he is put elsewhere, he does not go there. */
  const partAt = (T: number) => host.parts.column.findLast((q) => q.from <= T) ?? part;
  const round = (id: number, T: number, { from, to } = partAt(T)): [...Spot, Pair][] => [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((d) => exact(id, Math.min(to - 1e-3, Math.max(from, T + d)))).filter((q) => q !== null);
  /** The middle of them, so that nobody darts where a coast or a bend changes his way at once. */
  const middle = (all: readonly Spot[], l = all.length === 7 ? all.slice(1, -1) : all): Spot | null => (l.length ? ([...[0, 1, 2].map((i) => l.reduce((n, q) => n + q[i]!, 0) / l.length), l[l.length >> 1]![3]] as Spot) : null);
  const where = (id: number, T: number): Spot | null => middle(round(id, T));
  // A column goes calmly: its men walk at a pace at which the bands of a loose army only drift.
  const { column } = sharesAt(s, group, t);
  const pace = mix(0.03, 0.008, column) * wide;
  for (let id = 0; id < totalOf(crowd.many); id++) {
    const q = crowd.since(id, t);
    if (!q) continue;
    const kind = crowd.kindOf(id);
    const gone = t - q.until;
    // Who was lost before a cut is not part of the picture after it, but those who stay somewhere are.
    if (gone > 0 && !q.to && (gone > S.lies + 1 || q.until < part.from)) continue;
    let [low, shown] = [0, q.from > -Infinity ? ease((t - q.from) / 0.8) : 1];
    let at: ((T: number) => Spot) | null = null;
    if (gone > 0 && !q.to) {
      const p = where(id, q.until);
      if (!p) continue;
      at = () => p;
      low = ease(gone / 0.8);
      shown *= 1 - ease(gone - S.lies);
    } else if (gone > 0) {
      const p = where(id, q.until);
      if (!p) continue;
      const [dx, dy] = inBand(q.to!.k, 40, Math.sqrt(40) * g * (kind === "h" ? 1.2 : 0.9), id);
      const to: Pair = [q.to!.at[0] + (dx + (kind === "h" ? 0.03 : 0)) * wide, q.to!.at[1] + dy * wide];
      const long = Math.max(S.leave_seconds, Math.hypot(to[0] - p[0], to[1] - p[1]) / (0.012 * wide));
      at = (T) => {
        const u = ease((T - q.until) / long);
        return [...aroundCities(dry([mix(p[0], to[0], u), mix(p[1], to[1], u)]), partAt(q.until).halts.flatMap((h) => h.cities)), p[2] + u * Math.hypot(to[0] - p[0], to[1] - p[1]), -Math.atan2(to[1] - p[1], to[0] - p[0])];
      };
      if (!q.to!.stay) shown *= 1 - ease((gone - 0.75 * long) / (0.25 * long));
    }
    // Pack animals go in a column; the other orders do not show them.
    if (kind === "p") shown *= column;
    if (shown * n.alpha < 0.02) continue;
    const near = at ? [at(t - 0.6), at(t), at(t + 0.6)].flatMap((q) => (q ? [q] : [])) : round(id, t);
    const mid = at ? at(t) : middle(near);
    if (!mid) continue;
    const p = edge([mid[0], mid[1]]);
    let [h, go] = [Math.PI / 2, 0];
    if (!low) {
      const ways = near.map((q) => (q.length > 4 ? (q[4] as Pair) : q));
      const over = (i: number, j: number, seconds: number) => {
        const [a, b] = [ways[i]!, ways[j]!];
        return { v: Math.hypot(b[0] - a[0], b[1] - a[1]) / seconds, way: Math.atan2(a[1] - b[1], b[0] - a[0]) };
      };
      const all = near.length === 7;
      // His legs reach full steps soon: a slow man takes fewer of them, not smaller ones.
      go = ease((all ? over(1, 5, 1.2) : over(0, near.length - 1, 1.2)).v / (0.3 * pace));
      // Standing he looks at us, going he looks ahead. Between the two he turns past the side on which his road lies, and he
      // begins before he goes, so that nobody whirls about when he sets off or goes slowly for a moment.
      const { v, way } = over(0, near.length - 1, all ? 1.8 : 1.2);
      const goes = ease(v / pace);
      const rest = h + Math.atan2(Math.sin(mid[3] - h), Math.cos(mid[3] - h)) * goes;
      const w = 1.15 - goes;
      h = Math.atan2(w * Math.sin(rest) + goes * Math.sin(way), w * Math.cos(rest) + goes * Math.cos(way));
    }
    out.push({ id, horse: kind === "h" || kind === "p", ...(kind === "p" ? { pack: true as const } : {}), x: p[0], y: p[1], walked: mid[2], h, go, low, shown: shown * n.alpha });
    if (kind === "e") out.at(-1)!.id = -1;
  }
  return out;
}

/** What an army covers at a second, in stage metres: its men and its leader's banner. For a page that lets it be clicked or shows where it would go. */
export function outline(men: readonly Walker[], leader: LeaderStand | null): { x: [number, number]; y: [number, number] } | null {
  const pts: Pair[] = men.filter((m) => m.shown > 0.3 && !m.low).map((m) => [m.x, m.y]);
  // The banner stands upright: on the slanted picture it covers the ground north of its foot.
  if (leader) pts.push([leader.x - BANNER.left * leader.side, leader.y], [leader.x + BANNER.right * leader.side, leader.y + (BANNER.tall / Math.sin(TILT)) * leader.side]);
  if (!pts.length) return null;
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  return { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
}
