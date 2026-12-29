/**
 * The cities of the campaign map (#657): the land that rises under each of them, and every wall, house and temple on it, as
 * plain lists worked out without a browser. They stand on the stage's own ground; src/kits/cities/draw.ts draws them.
 *
 * One unit is one part of 41 across the largest city. The plans are in data/city-plans.json; every hill, wall and house is
 * invented (docs/features/map-and-terrain/formats.md, "What no fact backs").
 */
import style from "../../../data/block-style.json" with { type: "json" };
import type { Footing } from "../../scene/block-ground.ts";
import type { Camps } from "../../scene/block-camps.ts";
import { CITY_WIDE, type CityStand } from "../../scene/block-map.ts";
import { H } from "../../scene/blocks.ts";
import { CITY_PLANS, type CityPlan } from "../../scene/settings.ts";
import { fbm } from "../../web/ground-shapes.ts";

type P2 = [number, number];
const MAP = style.campaign;
const TAU = 2 * Math.PI;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 at `a`, 1 at `b`, soft at both ends; `a` may be the larger one. */
const ss = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/** Directions in which the walls' reach is kept. */
const N = 96;
const [STONE, PLASTER, PALE, DARK_LEAF] = ["#6a5f4b", "#7d6e55", "#94856a", "#3b4a28"];
const ROOFS = MAP.town.roofs;

const lays = new WeakMap<Footing, Map<string, P2[]>>();

const outlineOf = (plan: CityPlan): P2[] => plan.outline.map(([x, y]) => [x! * 1.1, y! * 1.1]);
const sizeOf = (O: P2[]) => Math.max(...O.map((q) => Math.hypot(...q)));
/** A lake is no coast: water with land nearly all round it does not hold a city back. In units, from the model's middle. */
const shoreFrom = (on: Footing, X: number, Y: number, k: number) => (x: number, y: number) => {
  const d = on.shore(X + x * k, Y + y * k) / k;
  if (d > 2.3) return d;
  let n = 0;
  for (let i = 0; i < 8; i++) if (on.shore(X + (x + 5 * Math.cos(i * 0.785)) * k, Y + (y + 5 * Math.sin(i * 0.785)) * k) > 0) n++;
  return n >= 7 ? 2.3 : d;
};
const radiusIn = (reach: number[]) => (a: number) => {
  const f = ((((a / TAU) % 1) + 1) % 1) * N;
  const i = Math.floor(f);
  return reach[i % N]! * (1 - f + i) + reach[(i + 1) % N]! * (f - i);
};

/** How far the walls stand in each direction: the plan's outline, drawn in where the sea begins. */
function reachOf(plan: CityPlan, s: number, shore: (x: number, y: number) => number): number[] {
  const O = outlineOf(plan);
  const reach = Array.from({ length: N }, (_, i) => {
    const [dx, dy] = [Math.cos((i / N) * TAU), Math.sin((i / N) * TAU)];
    const r = wallAt(O, dx, dy);
    let before = 9;
    for (let t = 1; t <= r; t += 0.4) {
      const now = shore(dx * t, dy * t);
      if (now < 0.9) return Math.max(2.6 * s, t - 0.4 * clamp((0.9 - now) / Math.max(0.01, before - now)));
      before = now;
    }
    return Math.max(2.6 * s, r);
  });
  for (let n = 0; n < 2; n++) {
    const old = [...reach];
    for (let i = 0; i < N; i++) reach[i] = Math.min(old[i]! + 0.4, (old[(i + N - 1) % N]! + 2 * old[i]! + old[(i + 1) % N]!) / 4);
  }
  return reach;
}
/** How far out the plan's wall stands in a direction. */
function wallAt(O: P2[], dx: number, dy: number): number {
  let r = 4;
  for (const [j, p] of O.entries()) {
    const q = O[(j + 1) % O.length]!;
    const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
    const d = dx * ey - dy * ex;
    if (Math.abs(d) < 1e-9) continue;
    const [t, u] = [(p[0] * ey - p[1] * ex) / d, (p[0] * dy - p[1] * dx) / d];
    if (t > 0 && u >= 0 && u <= 1) r = Math.max(r, t);
  }
  return r;
}

/** How much of its plan a city would have room for with its middle here, 0 to 1: a quick look in 24 directions. */
function room(O: P2[], on: Footing, X: number, Y: number, k: number): number {
  if (on.shore(X, Y) < 2.5 * k) return 0;
  const shore = shoreFrom(on, X, Y, k);
  let [has, wants] = [0, 0];
  for (let i = 0; i < 24; i++) {
    const [dx, dy] = [Math.cos((i / 24) * TAU), Math.sin((i / 24) * TAU)];
    const r = wallAt(O, dx, dy);
    let t = 2;
    while (t < r && shore(dx * t, dy * t) > 0.9) t++;
    has += Math.min(r, t);
    wants += r;
  }
  return has / wants;
}
/**
 * The middles for every size a view can ask for, from the closest up. The walls spread to where there is land, the middle
 * moves as little as it must, and from one size to the next it moves little too: the best way through all sizes at once.
 */
function lay(plan: CityPlan, [X, Y]: P2, on: Footing): P2[] {
  const O = outlineOf(plan);
  const size = sizeOf(O);
  const G = 5;
  const sites = Array.from({ length: (2 * G + 1) ** 2 }, (_, n): P2 => [(((n % (2 * G + 1)) - G) / G) * size, ((Math.floor(n / (2 * G + 1)) - G) / G) * size]);
  let cost = sites.map(() => 0);
  const back: number[][] = [];
  for (let n = SMALLEST; n <= LARGEST; n++) {
    const k = 2 ** (n / STEPS);
    // With land all round, nothing needs a second look.
    const free = on.shore(X, Y) > 1.2 * size * k;
    const here = sites.map(([x, y]) => (0.35 * Math.hypot(x, y)) / size - (free ? 1 : room(O, on, X + x * k, Y + y * k, k)));
    const from = sites.map(([x, y]) => {
      let best = 0;
      let least = Infinity;
      for (const [m, [a, b]] of sites.entries()) {
        const c = cost[m]! + 6 * (Math.hypot(x - a, y - b) / size) ** 2;
        if (c < least) [best, least] = [m, c];
      }
      return best;
    });
    back.push(from);
    cost = sites.map(([x, y], m) => here[m]! + cost[from[m]!]! + 6 * (Math.hypot(x - sites[from[m]!]![0], y - sites[from[m]!]![1]) / size) ** 2);
  }
  let at = cost.indexOf(Math.min(...cost));
  const out: P2[] = [];
  for (const from of back.reverse()) {
    out.unshift(sites[at]!);
    at = from[at]!;
  }
  return out;
}
/** Sizes in a doubling for which a city's middle is worked out, and between which sizes: pictures about 100 to 4,000 km wide. */
const STEPS = 3;
const [SMALLEST, LARGEST] = [18, 39];
/** How wide the round harbour is, from its middle. */
const HARBOUR = 4.6;

/** A city on its ground at the size this view draws it. */
export interface CityLand {
  plan: CityPlan;
  /** Metres of one unit, across and up. */
  k: number;
  up: number;
  /** Where the model's middle stands, in stage metres. */
  x: number;
  y: number;
  /** One share of a house: the smaller a city's rank, the more of it a house takes, so that houses are the same size in all. */
  s: number;
  harbour: P2 | null;
  radius(a: number): number;
  /** How far out a place lies: 1 at the walls. */
  out(x: number, y: number): number;
  shore(x: number, y: number): number;
  /** Units the land rises above the stage's own, and how high it then lies, in metres. `rise`: how much of the hill there is yet. */
  bump(x: number, y: number): number;
  height(x: number, y: number, rise?: number): number;
}

type Place = Pick<CityStand, "id" | "rank" | "spot" | "wide">;
const planOf = (id: string): CityPlan => {
  const plan = CITY_PLANS[id];
  if (!plan) throw new Error(`no plan of the city ${id} (data/city-plans.json)`);
  return plan;
};
const shareOf = (c: Pick<CityStand, "rank">) => 1 / MAP.city_ranks[c.rank - 1]!;
/** The middle of a city's model in stage metres. It slides softly while the camera comes nearer. */
export function cityMiddle(c: Place, on: Footing): { x: number; y: number } {
  const k = c.wide / CITY_WIDE;
  if (!lays.has(on)) lays.set(on, new Map());
  const known = lays.get(on)!;
  const key = `${c.id} ${c.spot}`;
  let l = known.get(key);
  if (!l) known.set(key, (l = lay(planOf(c.id), c.spot, on)));
  const e = Math.min(LARGEST - SMALLEST, Math.max(0, STEPS * Math.log2(k) - SMALLEST));
  const [a, b, u] = [l[Math.floor(e)]!, l[Math.ceil(e)]!, e - Math.floor(e)];
  const [x, y] = [0, 1].map((i) => c.spot[i]! + (a[i]! + (b[i]! - a[i]!) * u) * k) as P2;
  return { x, y };
}

/** Sizes in a doubling for which the walls are drawn in, and units they may move while the picture doubles. */
const [FINE, MOST] = [8, 30];
const walls = new WeakMap<Footing, Map<string, number[]>>();
/**
 * How far the walls reach in this view. When the camera moves, a bay can suddenly cut a city in two; so the walls draw in
 * before that size is reached and spread again after it, never faster than MOST.
 */
function reachAt(c: Place, on: Footing): number[] {
  if (!walls.has(on)) walls.set(on, new Map());
  const known = walls.get(on)!;
  const raw = (n: number): number[] => {
    const key = `${c.id} ${c.spot} ${n}`;
    let r = known.get(key);
    if (!r) {
      const k = 2 ** (n / FINE);
      const { x, y } = cityMiddle({ ...c, wide: k * CITY_WIDE }, on);
      known.set(key, (r = reachOf(planOf(c.id), shareOf(c), shoreFrom(on, x, y, k))));
    }
    return r;
  };
  const soft = (n: number): number[] => {
    const key = `${c.id} ${c.spot} ${n} soft`;
    let r = known.get(key);
    if (!r) {
      r = [...raw(n)];
      for (let m = -FINE; m <= FINE; m++) for (const [i, v] of raw(n + m).entries()) r[i] = Math.min(r[i]!, v + (MOST * Math.abs(m)) / FINE);
      known.set(key, r);
    }
    return r;
  };
  const e = FINE * Math.log2(c.wide / CITY_WIDE);
  const [a, b, u] = [soft(Math.floor(e)), soft(Math.floor(e) + 1), e - Math.floor(e)];
  return a.map((v, i) => v + (b[i]! - v) * u);
}

const lands = new WeakMap<Footing, Map<string, { key: string; land: CityLand }>>();
/** Where and how a city lies in this view. */
export function cityLand(c: Place, on: Footing): CityLand {
  if (!lands.has(on)) lands.set(on, new Map());
  const last = lands.get(on)!;
  const key = `${c.spot} ${c.wide}`;
  if (last.get(c.id)?.key !== key) last.set(c.id, { key, land: worked(c, on) });
  return last.get(c.id)!.land;
}
function worked(c: Place, on: Footing): CityLand {
  const plan = planOf(c.id);
  const k = c.wide / CITY_WIDE;
  const up = k * MAP.city_tall;
  const s = shareOf(c);
  const { x: X, y: Y } = cityMiddle(c, on);
  const shore = shoreFrom(on, X, Y, k);
  const own = (x: number, y: number) => on.height(X + x * k, Y + y * k);
  const radius = radiusIn(reachAt(c, on));
  // The land is evened to its higher parts, so that no slope hides half the city in shadow.
  const level = Array.from({ length: 200 }, (_, n) => {
    const r = radius(n * 2.4) * Math.sqrt(n / 200) * 0.95;
    return own(Math.cos(n * 2.4) * r, Math.sin(n * 2.4) * r);
  }).sort((a, b) => a - b)[120]!;
  let harbour: P2 | null = null;
  if (plan.harbour) {
    // It looks to where the water is near, from many sides at once, so that it swings round and does not jump.
    let [hx, hy] = [0, 0];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const r = radius(a);
      // Rather on the near side, where the high camera sees it.
      const w = Math.exp(-1.5 * (shore(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1)) + (Math.sin(a) > 0 ? 2 * Math.sin(a) : 0)));
      hx += w * Math.cos(a);
      hy += w * Math.sin(a);
    }
    const h = Math.atan2(hy, hx);
    const d = Math.max(HARBOUR + 5, radius(h) - HARBOUR * 0.72);
    harbour = [Math.cos(h) * d, Math.sin(h) * d];
  }
  const out = (x: number, y: number) => Math.hypot(x, y) / radius(Math.atan2(y, x));
  const f = 0.35 + 0.65 * Math.min(1, sizeOf(outlineOf(plan)) / 18);
  const bump = (x: number, y: number) => {
    const o = out(x, y);
    // The hill ends well inside this; beyond it the land is the stage's own.
    if (o > 1.85) return 0;
    const sea = shore(x, y);
    const e = o + 0.22 * (fbm(x / 5 + 40, y / 5 + plan.seed * 3, 1, 5) - 0.5);
    const top = plan.hills.reduce((m, [a, b, r, h]) => Math.max(m, h! * ss(1, 0, Math.hypot(x - a!, y - b!) / (r! * 1.25))), 0);
    const rise = ss(0.1, 1.9, sea) * f * (ss(1.5, 0.88, e) * (plan.flat ? 3 : 5.4) + ss(1.12, 0.8, e) * top * 0.78 + ss(1.6, 1, e) * 1.3 * fbm(x / 2.2, y / 2.2, 1, 9));
    const dry = harbour ? ss(HARBOUR * 0.95, HARBOUR + 1.5, Math.hypot(x - harbour[0], y - harbour[1])) : 1;
    return dry * ((ss(1.45, 0.88, o) * ss(0.1, 2.2, sea) * (level - own(x, y))) / up + rise);
  };
  return { plan, k, up, x: X, y: Y, s, harbour, radius, out, shore, bump, height: (x, y, rise = 1) => own(x, y) + bump(x, y) * up * rise };
}

/** One piece of a city, before it is set on the ground: units, its foot at 0, `deep` of it in the slope. */
export interface Piece {
  shape: "box" | "roof" | "pole" | "cone" | "disc";
  x: number;
  y: number;
  /** Units above the ground, or above `level` where it has one. */
  z: number;
  L: number;
  H: number;
  W: number;
  /** Heading counter-clockwise from east in radians. */
  h: number;
  colour: string;
  shade: number;
  /** When it comes while the city appears, burns or changes hands: 0 first, 1 last. */
  order: number;
  /** How brightly it is lit at night. */
  lamp: number;
  /** Units of it that stand in the slope. */
  deep: number;
  /** It carries the holder's colour. */
  own?: boolean;
  /** Darker at its foot, as if it stood in the dust. */
  body?: boolean;
  /** Stands level at this height, in metres. */
  level?: number;
}

/** The steps of the wall that carry a tower, from the plan alone, so that none jumps while the camera moves. */
function towers(plan: CityPlan, s: number, steps: number): Set<number> {
  const O = outlineOf(plan);
  const at = (i: number): P2 => {
    const [dx, dy] = [Math.cos((i / steps) * TAU), Math.sin((i / steps) * TAU)];
    const r = wallAt(O, dx, dy);
    return [dx * r, dy * r];
  };
  const out = new Set<number>();
  let since = 0;
  for (let i = 0; i < steps; i++) {
    const [p, q] = [at(i), at(i + 1)];
    since += Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (since > 4.6 * s) {
      since = 0;
      out.add(i);
    }
  }
  return out;
}

/** Every piece of a city: walls and towers, houses, temples, the harbour. */
export function cityPieces(b: CityLand): Piece[] {
  const { plan, s, out, shore } = b;
  const L: Piece[] = [];
  const put = (q: Partial<Piece> & Pick<Piece, "shape" | "x" | "y" | "L" | "H" | "W" | "colour">, late?: number) =>
    L.push({ z: 0, h: 0, shade: 1, lamp: 0, deep: 0, order: (late ?? 0.75 * Math.min(1, out(q.x, q.y))) + 0.08 * H(Math.round(q.x * 9), Math.round(q.y * 9)), ...q });

  const steps = Math.round(180 / s);
  const [high, wide] = [1.7 * s, 0.62 * s];
  const gates = [0.13, 0.46, 0.8].map((g) => Math.round(g * steps));
  const tower = towers(plan, s, steps);
  for (let i = 0; i < steps; i++) {
    const [p, q] = [i, i + 1].map((n): P2 => ((a) => [Math.cos(a) * b.radius(a), Math.sin(a) * b.radius(a)])((n / steps) * TAU)) as [P2, P2];
    const h = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const late = 0.62 + 0.36 * (i / steps);
    if (!gates.includes(i)) put({ shape: "box", x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, L: Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.25, H: high * (0.95 + 0.1 * H(i, plan.seed)), W: wide, h, colour: STONE, shade: 1.05 + 0.18 * H(i, 5), deep: 1.6, body: true }, late);
    if (!tower.has(i)) continue;
    const tall = high * (1.75 + 0.3 * H(i, 8));
    put({ shape: "box", x: q[0], y: q[1], L: 1.25 * s, H: tall, W: 1.25 * s, h, colour: STONE, shade: 1.22, deep: 1.6, body: true, lamp: 0.8 }, late);
    put({ shape: "box", x: q[0], y: q[1], z: tall - 0.16 * s, L: 1.5 * s, H: 0.32 * s, W: 1.5 * s, h, colour: STONE, shade: 1.5 }, late);
  }

  // Where the coast draws the walls in, what stands out moves in with them.
  const inside = ([x, y]: number[], most: number): P2 => ((e) => [x! * e, y! * e])(Math.min(1, most / Math.max(0.01, out(x!, y!))));
  const [mx, my] = inside(plan.main, 0.55);
  const mt = plan.main[2]!;
  const more = (plan.more ?? []).map((p) => inside(p, 0.75));
  const big = 4.4 * s;
  const free: [number, number, number][] = [[mx, my, big * 0.78], ...more.map(([x, y]): [number, number, number] => [x, y, 2 * s]), ...(plan.citadel ?? []).map(([x, y]): [number, number, number] => [x!, y!, 1.1 * s])];
  if (b.harbour) free.push([...b.harbour, HARBOUR * 1.12]);

  const step = 1.86 * s;
  for (let j = -24; j <= 24; j++) for (let i = -24; i <= 24; i++) {
    const n = (i + 40) * 101 + j + 40 + plan.seed * 977;
    if (H(n, 4) < 0.07) continue;
    // Rows bend with the land; a colony keeps its straight streets.
    const bend = plan.grid ? 0 : 0.9 * (fbm(i / 7 + plan.seed, j / 7, 1, 13) - 0.5);
    const [gx, gy] = [i * step * 1.1 + (plan.grid ? 0.5 * Math.sign(i) : (H(n) - 0.5) * 0.7 * s), j * step * 0.94 + (plan.grid ? 0 : (H(n, 1) - 0.5) * 0.6 * s)];
    const [x, y] = [gx * Math.cos(bend) - gy * Math.sin(bend), gx * Math.sin(bend) + gy * Math.cos(bend)];
    const e = out(x, y);
    // Outside the walls a few more along the roads, thinning out.
    const beyond = e > 1.02;
    if (e > 1.8 || (beyond && H(n, 4) < 0.8 + 0.35 * (e - 1.1))) continue;
    // A house shrinks away before it would stand in the wall, in the water, on a temple or on a steep place, so none comes or goes at once.
    let w = beyond ? clamp((e - 1.12) / 0.04) * clamp((1.79 - e) / 0.04) : clamp((0.95 - e) / 0.03);
    if (w <= 0) continue;
    w *= clamp((shore(x, y) - (beyond ? 1.4 : 0.7)) / 0.4);
    for (const [a, c, r] of free) w *= clamp((Math.hypot(x - a, y - c) - r - 0.4 * s) / (0.25 * s) + 0.5);
    if (w < 0.05) continue;
    const slope = Math.hypot(b.height(x + 0.5, y) - b.height(x - 0.5, y), b.height(x, y + 0.5) - b.height(x, y - 0.5)) / b.up;
    w *= clamp((2.05 - slope) / 0.3);
    if (w < 0.05) continue;
    // Trees between the houses, more towards the edge.
    if (H(n, 30) < 0.05 + 0.1 * e) {
      const tall = (1.5 + H(n, 31)) * s * w;
      put({ shape: "cone", x, y, z: -0.05 * s, L: 1.04 * s * w, H: tall, W: 1.04 * s * w, colour: DARK_LEAF, shade: 0.8 + 0.5 * H(n, 32) });
      continue;
    }
    const [l, d, h] = [(1.42 + 0.5 * H(n, 5)) * s * w, (1.05 + 0.32 * H(n, 6)) * s * w, (0.8 + 0.6 * H(n, 7) + 0.75 * (1 - Math.min(1, e))) * s * w];
    const turn = bend + (H(n, 8) < 0.5 ? 0 : Math.PI / 2) + (plan.grid ? 0 : (H(n, 10) - 0.5) * 0.3);
    put({ shape: "box", x, y, L: l, H: h, W: d, h: turn, colour: PLASTER, shade: 1.12 + 0.5 * H(n, 2), deep: 2, body: true, lamp: H(n, 21) < 0.55 ? 0.35 + 0.65 * H(n, 22) : 0 });
    if (H(n, 3) < plan.red) put({ shape: "roof", x, y, z: h, L: l * 1.16, H: 0.465 * d, W: d * 1.22, h: turn, colour: ROOFS[Math.floor(H(n, 11) * ROOFS.length)]!, shade: 1.15 + 0.55 * H(n, 12) });
    else put({ shape: "box", x, y, z: h, L: l * 0.8, H: 0.11, W: d * 0.76, h: turn, colour: PLASTER, shade: 0.62 });
  }

  const temple = (x: number, y: number, late: number, l: number, h: number, own: boolean) => {
    const [w, tall] = [l * 0.62, l * 0.42];
    const at = (u: number, v: number) => ({ x: x + u * Math.cos(h) - v * Math.sin(h), y: y + u * Math.sin(h) + v * Math.cos(h) });
    put({ shape: "box", x, y, L: l * 1.25, H: 0.35, W: w * 1.35, h, colour: PALE, shade: 0.95, deep: 1.05 }, late);
    // Columns before dark walls read as a colonnade.
    put({ shape: "box", x, y, L: l * 0.8, H: tall + 0.3, W: w * 0.74, h, colour: PALE, shade: 0.5, deep: 0.2, body: true, lamp: 1 }, late);
    const column = (u: number, v: number) => put({ shape: "pole", ...at(u, v), z: 0.35, L: 0.116 * l, H: tall, W: 0.116 * l, h, colour: PALE, shade: 1.35 }, late);
    for (const e of [-1, 1]) {
      for (let i = 0; i < 6; i++) column((i / 5 - 0.5) * l * 0.98, e * w * 0.5);
      for (let i = 1; i < 3; i++) column(e * l * 0.49, (i / 3 - 0.5) * w);
    }
    put({ shape: "roof", x, y, z: tall + 0.35, L: l * 1.16, H: l * 0.24, W: w * 1.3, h, colour: ROOFS[1]!, shade: 1.2, own }, late);
  };
  temple(mx, my, 0.2, big, mt, true);
  // One that would run into the chief temple shrinks away.
  for (const [i, [x, y]] of more.entries()) {
    const w = clamp((Math.hypot(x - mx, y - my) - 0.5 * big) / s - 1);
    if (w > 0.05) temple(x, y, 0.4, 2.7 * s * w, 0.4 - i, false);
  }
  for (const [x, y] of (plan.citadel ?? []) as P2[]) {
    put({ shape: "box", x, y, L: 1.5 * s, H: 2.8 * s, W: 1.5 * s, h: 0.3, colour: STONE, shade: 1.3, deep: 1.6, body: true, lamp: 1 }, 0.4);
    put({ shape: "box", x, y, z: 2.62 * s, L: 1.8 * s, H: 0.35 * s, W: 1.8 * s, h: 0.3, colour: STONE, shade: 1.6 }, 0.4);
  }

  if (b.harbour) {
    // It lies level at the water's height; a ring of ship sheds and an island stand in it.
    const [x, y] = b.harbour;
    const level = b.height(x, y) + 0.5 * b.up;
    const disc = (r: number, H: number, colour: string, shade: number, z: number) => put({ shape: "disc", x, y, z, L: 2 * r, W: 2 * r, H, colour, shade, level }, 0.5);
    disc(HARBOUR, 3, STONE, 1.05, -2.6);
    disc(HARBOUR * 0.8, 0.1, "#24506e", 1, 0.42);
    disc(HARBOUR * 0.3, 0.9, PALE, 1.1, 0.4);
    for (let i = 0; i < 22; i++) {
      const h = (i / 22) * TAU;
      // The way in.
      if (i === 6) continue;
      const at = { x: x + Math.cos(h) * HARBOUR * 0.9, y: y + Math.sin(h) * HARBOUR * 0.9, h, level };
      put({ shape: "box", ...at, z: 0.25, L: HARBOUR * 0.18, H: 0.7, W: HARBOUR * 0.2, colour: PALE }, 0.5);
      put({ shape: "roof", ...at, z: 0.95, L: HARBOUR * 0.2, H: 0.5, W: HARBOUR * 0.25, colour: ROOFS[i % 2]!, shade: 1.05 }, 0.5);
    }
  }
  return L;
}

/** How much of a city there is while it appears (`shown`): first its land rises, then it is built from its middle to its walls. */
export const growing = (shown: number) => ({ rise: ss(0, 0.45, shown), built: clamp((shown - 0.2) / 0.8) });
/** How far up a piece stands then: it springs a little over its height and settles. */
export const standsUp = (order: number, built: number) => {
  const g = clamp((built * 1.22 - order) / 0.2);
  return g * g * (3 - 2 * g) * (1 + 0.16 * Math.sin(g * Math.PI));
};

/** What a siege and a fire put around and into a city, and the smoke of its hearths. `top`: the besieger's colour, none where no event names him. */
export function cityScene(to: Camps, c: CityStand, on: Footing, t: number, top: string | null): void {
  const b = cityLand(c, on);
  const { k, up, s } = b;
  const { rise, built } = growing(c.shown);
  const at = (x: number, y: number, z = 0) => ({ x: b.x + x * k, y: b.y + y * k, z: b.height(x, y, rise) + z * up });
  const siege = c.siege ?? 0;
  if (siege > 0.01) {
    // Stakes on a bank facing the city, then the tents and men of the besiegers behind it.
    const n = Math.round(150 / s);
    for (let i = 0; i < n * siege * c.shown; i++) {
      const a = (i / n) * TAU + 0.6;
      const r = b.radius(a) * 1.3 + 1.6 * s;
      const place = (far: number, need = 0.8): P2 | null => ((x, y) => (on.shore(b.x + x * k, b.y + y * k) > need * k ? [x, y] : null))(Math.cos(a) * far, Math.sin(a) * far);
      const bank = place(r);
      if (!bank) continue;
      to.parts.push({ shape: "box", ...at(...bank, 0.25 * s), h: -(a + Math.PI / 2), L: (TAU * r * 1.15 * k) / n, H: 1.7 * s * up, W: 0.7 * s * k, colour: "#7a5a34", shade: 1.35 + 0.4 * H(i, 3) });
      if (i % 9 === 4) to.parts.push({ shape: "box", ...at(...bank, 0.7 * s), h: -a, L: 1.15 * s * k, H: 3 * s * up, W: 1.15 * s * k, colour: "#6d5130", shade: 1.35 });
      const tent = i % 3 === 0 && place(r + (1.9 + 1.2 * H(i, 9)) * s);
      if (tent) to.parts.push({ shape: "tent", ...at(...tent), h: a + H(i, 4), L: 1.4 * s * k, H: 1.2 * s * up, W: 1.25 * s * k, colour: "#94815c", shade: 1.25 });
      if (i % 7 === 2) for (const e of [0, 1]) {
        const men = place(r + (3.9 + 1.5 * e) * s);
        if (men) to.parts.push({ shape: "box", ...at(...men, 0.4 * s), h: -(a + Math.PI / 2), L: 2.6 * s * k, H: 0.9 * s * up, W: 1.2 * s * k, colour: top ?? "#7d6e55", shade: 1.9 });
      }
    }
  }
  // Smoke of hearths is thin and pale, of a fire thick, with flames under it.
  const puffs = (x: number, y: number, z: number, size: number, count: number, tall: number, life: number, alpha: number, id: number) => {
    for (let i = 0; i < count; i++) {
      const u = (((t / life + i / count + H(id, 2)) % 1) + 1) % 1;
      const p = at(x, y, z + u * tall);
      to.smoke.push({ x: p.x + (u * tall * 0.55 + 0.4 * Math.sin(u * 7 + id)) * k, y: p.y + u * tall * 0.12 * k, z: p.z, s: size * (0.35 + 1.1 * u) * k, id: id * 17 + i, alpha: alpha * Math.min(1, u * 5) * (1 - u) });
    }
  };
  const burn = (c.burn ?? 0) * built;
  const calm = clamp(1 - 8 * burn) * clamp((built - 0.85) / 0.15);
  if (calm > 0.02) for (let i = 0; i < 3; i++) {
    const a = i * 2.3 + c.seed;
    const r = 0.55 * b.radius(a);
    puffs(Math.cos(a) * r, Math.sin(a) * r, 1.4 * s, 0.42 * s, 7, 5 * s, 5, 0.3 * calm, i + 40 * c.seed);
  }
  if (burn > 0.02) for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = (0.25 + 0.6 * H(i, 5)) * b.radius(a);
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    const lit = clamp(burn * 3 - i * 0.22);
    if (lit <= 0) continue;
    if (i < 5) puffs(x, y, 1.5 * s, 1.5 * s, 12, 11 * s, 4.5, 0.85 * lit, 300 + i + 40 * c.seed);
    for (let j = 0; j < 5; j++) {
      const u = (((t * 1.3 + j / 5 + H(i, j)) % 1) + 1) % 1;
      to.flames.push({ ...at(x + (H(j, i) - 0.5) * 1.2 * s, y, (0.7 + u * 2.4) * s), s: 0.62 * s * (1.1 - 0.7 * u) * k, id: 900 + i * 9 + j, alpha: lit * (1 - u) });
    }
  }
}
