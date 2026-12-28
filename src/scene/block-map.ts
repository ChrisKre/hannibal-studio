/**
 * The campaign map in the block style (#463): what lies on it for a year, worked out without a browser. The realms as
 * distances to their edges (the ground's colour follows from them) and as rows of small border blocks, and the cities.
 * The rules are the owner's (docs/features/campaign-map/README.md), the sizes are in data/block-style.json, `campaign`.
 */
import style from "../../data/block-style.json" with { type: "json" };
import { type Borders, type Edge, type PlacedArea, placeRealms, type RealmFile, type RiverLines, type Xy } from "../geo/realms.ts";
import { isPast, type State, stateAfter, stateInYear, type World } from "../geo/world.ts";
import { forward, type Projection } from "../geo/projection.ts";
import { type BlockGround, distance, type Footing } from "./block-ground.ts";
import type { Part } from "./block-camps.ts";
import { type Block, H } from "./blocks.ts";
import type { CityLook, View } from "./model.ts";

export const MAP = style.campaign;

export interface RealmsInput {
  file: RealmFile;
  borders: Borders;
  rivers?: RiverLines;
  /** The story's events and what they change (src/map/world.ts). */
  world: World;
}
/** The moment of the story a map shows: after an event, or at the end of a year BC. */
export type Then = { after: string | null } | { year: number };
export const stateOf = (input: RealmsInput, t: Then): State => ("after" in t ? stateAfter(input.world, input.file.areas, t.after) : stateInYear(input.world, input.file.areas, t.year));
export const thenKey = (t: Then) => ("after" in t ? `after ${t.after}` : String(t.year));
/** The realms of one moment on a stage. */
export interface Realms {
  key: string;
  areas: PlacedArea[];
  /** For each cell of the coarser grid, km to the edge of Carthage's ground and of Rome's (more than 0 inside), whether an
   * ally holds it, and 0. */
  field: Float32Array;
  w: number;
  h: number;
}
/** Cells of the stage along one cell of the realms' grid. */
const COARSE = 4;

/** Fills the cells whose middle lies in a ring. */
function fill(out: Uint8Array, w: number, h: number, ring: readonly Xy[], x: (v: number) => number, y: (v: number) => number): void {
  const p = ring.map(([a, b]) => [x(a), y(b)] as const);
  for (let j = 0; j < h; j++) {
    const cuts: number[] = [];
    for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
      const [[ax, ay], [bx, by]] = [p[k]!, p[i]!];
      if (ay > j + 0.5 !== by > j + 0.5) cuts.push(ax + ((j + 0.5 - ay) / (by - ay)) * (bx - ax));
    }
    cuts.sort((a, b) => a - b);
    for (let c = 0; c + 1 < cuts.length; c += 2) for (let i = Math.max(0, Math.ceil(cuts[c]! - 0.5)); i < Math.min(w, cuts[c + 1]! - 0.5); i++) out[j * w + i] = 1;
  }
}

const landOf = (g: BlockGround, w: number) => (i: number) => g.shore[Math.min(g.h - 1, (Math.floor(i / w) + 0.5) * COARSE) * g.w + Math.min(g.w - 1, ((i % w) + 0.5) * COARSE)]! > 0;

/** The cells of the realms' grid on the land of the named areas or sides: what a spotlight leaves lit. */
export function landUnder(g: BlockGround, r: Realms, names: readonly string[]): Uint8Array {
  const out = new Uint8Array(r.w * r.h);
  for (const a of r.areas) if (names.includes(a.area.id) || names.includes(a.side)) fill(out, r.w, r.h, a.ring, (x) => (x - g.west) / (COARSE * g.cell), (y) => (g.north - y) / (COARSE * g.cell));
  const land = landOf(g, r.w);
  return out.map((v, i) => (v && land(i) ? 1 : 0));
}

export function realmsOf(g: BlockGround, projection: Projection, input: RealmsInput, then: Then): Realms {
  const areas = placeRealms(input.file, input.borders, projection, stateOf(input, then).areas, input.rivers);
  const [w, h] = [Math.ceil(g.w / COARSE), Math.ceil(g.h / COARSE)];
  const n = w * h;
  const cell = COARSE * g.cell;
  const land = landOf(g, w);
  const held = { carthage: new Uint8Array(n), rome: new Uint8Array(n), ally: new Uint8Array(n) };
  for (const a of areas) {
    const side = input.file.sides[a.side] ?? a.side;
    if (side !== "carthage" && side !== "rome") throw new Error(`realm ${a.area.id}: the block style has no ground colour for ${side} yet`);
    // A later area lies on top: its ground is nobody else's.
    const on = new Uint8Array(n);
    fill(on, w, h, a.ring, (x) => (x - g.west) / cell, (y) => (g.north - y) / cell);
    for (let i = 0; i < n; i++) if (on[i]) {
      held[side === "rome" ? "carthage" : "rome"][i] = 0;
      held[side][i] = 1;
      held.ally[i] = a.kind === "allied" ? 1 : 0;
    }
  }
  const field = new Float32Array(4 * n);
  [held.carthage, held.rome].forEach((on, c) => {
    for (let i = 0; i < n; i++) if (on[i] && !land(i)) on[i] = 0;
    if (!on.some((v) => v)) {
      for (let i = 0; i < n; i++) field[4 * i + c] = -1000;
      return;
    }
    const [out, into] = [distance(w, h, (i) => on[i] === 1), distance(w, h, (i) => on[i] !== 1)];
    for (let i = 0; i < n; i++) field[4 * i + c] = ((on[i] ? into[i]! - 0.5 : 0.5 - out[i]!) * cell) / 1000;
  });
  for (let i = 0; i < n; i++) field[4 * i + 2] = held.ally[i]!;
  return { key: `${input.file.campaign}:${thenKey(then)}`, areas, field, w, h };
}
/** How far from its border land still counts while a realm grows or shrinks, in km. */
const REACH = 90;
/** The ground on the way from one moment to the next, `u` from 0 to 1: land that changes hands fills from its middle to its edge. */
export function between(a: Realms, b: Realms, u: number): Realms {
  const field = new Float32Array(a.field.length);
  const near = (v: number) => Math.max(-REACH, Math.min(REACH, v));
  for (let i = 0; i < field.length; i += 4) {
    for (const c of [i, i + 1]) field[c] = a.field[c] === b.field[c] ? a.field[c]! : near(a.field[c]!) * (1 - u) + near(b.field[c]!) * u;
    field[i + 2] = a.field[i + 2]! * (1 - u) + b.field[i + 2]! * u;
  }
  return { key: `${a.key} > ${b.key} ${u.toFixed(3)}`, areas: u < 0.5 ? a.areas : b.areas, field, w: a.w, h: a.h };
}

/** Metres of border from the middle of one block to the next, and how far the picture has come towards half of that. */
export function pitch(wide: number, edge: Edge): { step: number; halfway: number } {
  const e = Math.log2(wide * MAP.border_block * MAP.border_gap[edge]);
  return { step: 2 ** Math.ceil(e), halfway: Math.ceil(e) - e };
}

/**
 * The borders in view as rows of small blocks: closed where a fact fixes them, with gaps for a reading, wide gaps where
 * disputed. They stand at fixed places: as the camera comes nearer, a new block grows between two others while those get
 * shorter by as much, so a closed row stays closed and nothing slides along the ground.
 */
export function borderBlocks(r: Realms, on: Footing, v: View, sideOf: (side: string) => string): Block[] {
  const wide = v.mpu * 1280;
  const s = wide * MAP.border_block;
  const out: Block[] = [];
  const [rx, ry] = [wide * 0.55, wide * 0.42];
  for (const a of r.areas) {
    // A town's land no larger than its city on the picture gets no wall of its own.
    const xs = a.ring.map((q) => q[0]);
    if (Math.max(...xs) - Math.min(...xs) < 0.045 * wide) continue;
    for (const { points, edge } of a.stretches) {
      const { step, halfway } = pitch(wide, edge);
      const long = step / MAP.border_gap[edge];
      let from = 0;
      let k = 0;
      for (let i = 1; i < points.length; i++) {
        const [[ax, ay], [bx, by]] = [points[i - 1]!, points[i]!];
        const d = Math.hypot(bx - ax, by - ay);
        for (; k * (step / 2) < from + d; k++) {
          const u = (k * (step / 2) - from) / d;
          const [x, y] = [ax + (bx - ax) * u, ay + (by - ay) * u];
          const L = long * (k & 1 ? halfway / 2 : 1 - halfway / 2);
          if (L < 0.02 * long || Math.abs(x - v.x) > rx || Math.abs(y - v.y) > ry || on.shore(x, y) < 1000) continue;
          out.push({ x, y, z: on.height(x, y) + 0.42 * s, h: Math.atan2(-(by - ay), bx - ax), L: L * 0.95, W: 0.62 * s, H: 0.88 * s, side: sideOf(a.side), mark: "none", part: [0, 0, 1, 1] });
        }
        from += d;
      }
    }
  }
  return out;
}

export interface City {
  id: string;
  /** 1: Rome and Carthage; 2 and 3: smaller. */
  rank: 1 | 2 | 3;
  /** How far its walls reach from its middle, in units of its model (src/web/block-cities.ts). */
  reach: number;
}
/** The cities with a model, by the stage's gazetteer names. Who holds one is what the story's events say (src/map/world.ts). */
export const CITIES: readonly City[] = [
  { id: "rome", rank: 1, reach: 18 },
  { id: "carthage", rank: 1, reach: 18 },
  { id: "new-carthage", rank: 2, reach: 12 },
  { id: "saguntum", rank: 2, reach: 13 },
  { id: "syracuse", rank: 2, reach: 14 },
  { id: "massalia", rank: 3, reach: 9.5 },
  { id: "capua", rank: 3, reach: 10 },
  { id: "tarentum", rank: 3, reach: 10 },
];
/** How wide the largest model is, in its own units. */
export const CITY_WIDE = 41;
export interface CityStand {
  id: string;
  label: string;
  rank: number;
  /** Its number in the list, for what is scattered around it. */
  seed: number;
  x: number;
  y: number;
  z: number;
  /** How wide a city of the first size is drawn at its scale, and how far its own walls reach from its middle, in metres. */
  wide: number;
  reach: number;
  side: string | null;
  shown: number;
  named: number;
  lit: number;
}
/** Whose colour each city carries; null: a holder the block style has no colour for yet (docs/features/campaign-map/proposal.md). */
export const citySides = (input: RealmsInput, s: State): Record<string, string | null> => Object.fromEntries(CITIES.map((c) => [c.id, input.file.sides[s.places[c.id]?.holder ?? ""] ?? null]));
/** The cities the viewer sees in this view, largest share first: a city keeps its share of the picture. */
export function citiesOf(places: readonly { id: string; label: string; x: number; y: number }[], on: Footing, v: View, sides: Record<string, string | null>, looks: Record<string, CityLook> = {}): CityStand[] {
  return CITIES.flatMap((c, seed) => {
    const p = places.find((q) => q.id === c.id);
    const [shown, named, lit, large] = looks[c.id] ?? [1, 1, 0, 0];
    if (!p || shown < 0.02) return [];
    const wide = v.mpu * 1280 * MAP.city_width * MAP.city_ranks[c.rank - 1]! * (1 + (MAP.city_large - 1) * large);
    return [{ id: c.id, label: p.label, rank: c.rank, seed, x: p.x, y: p.y, z: on.height(p.x, p.y), wide, reach: (wide * c.reach) / CITY_WIDE, side: sides[c.id] ?? null, shown, named, lit }];
  });
}

export interface TownStand {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  /** How wide its ground is, in metres. */
  wide: number;
  /** 0 to 1: how far it stands; less where it would run into a city or a town that matters more. */
  shown: number;
  /** 0 to 1: how far its name shows; only a near camera reads it. */
  named: number;
  /** Whose colour its ground carries, and how strongly; null: no fact says who held it. */
  side: string | null;
  tint: number;
}
const ramp = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
/** The small towns in this view: like a city, a town keeps its share of the picture. Which ones there are says the realm file. */
export function townsOf(input: RealmsInput, projection: Projection, on: Footing, v: View, then: Then, cities: readonly CityStand[], tint = 1): TownStand[] {
  const T = MAP.town;
  const s = stateOf(input, then);
  const wide = v.mpu * 1280 * T.width;
  const named = ramp(T.name_from, T.name_full, v.mpu);
  const taken = cities.map((c) => ({ x: c.x, y: c.y, r: 1.35 * c.reach, shown: c.shown }));
  const out: TownStand[] = [];
  for (const t of input.file.towns ?? []) {
    const at = input.world.places[t.id]?.at;
    if (!at || (t.after && !isPast(input.world, t.after, then))) continue;
    const [x, y] = forward(projection, ...at);
    // It gives way softly while the camera moves out, so that none comes or goes at once.
    const shown = taken.reduce((k, c) => k * (1 - c.shown * (1 - ramp(0.75, 1, Math.hypot(x - c.x, y - c.y) / (c.r + 0.45 * wide)))), 1);
    if (shown < 0.02) continue;
    taken.push({ x, y, r: 0.45 * wide, shown });
    out.push({ id: t.id, label: t.label, x, y, z: on.height(x, y), wide, shown, named: named * shown, side: input.file.sides[s.places[t.id]?.holder ?? ""] ?? null, tint });
  }
  return out;
}

/** A town on its way from one holder to the next: the colour goes out and the new one comes. */
export function townsBetween(a: readonly TownStand[], b: readonly TownStand[], u: number): TownStand[] {
  const [old, now] = [new Map(a.map((t) => [t.id, t])), new Set(b.map((t) => t.id))];
  return [
    ...b.map((t) => {
      const was = old.get(t.id);
      if (!was) return { ...t, shown: t.shown * u, named: t.named * u };
      return was.side === t.side ? t : u < 0.5 ? { ...was, tint: was.tint * (1 - 2 * u) } : { ...t, tint: t.tint * (2 * u - 1) };
    }),
    ...a.filter((t) => !now.has(t.id)).map((t) => ({ ...t, shown: t.shown * (1 - u), named: t.named * (1 - u) })),
  ];
}

const mixed = (a: string, b: string, u: number) => "#" + [1, 3, 5].map((i) => Math.round(Number.parseInt(a.slice(i, i + 2), 16) * (1 - u) + Number.parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, "0")).join("");
/** A few houses on a low round ground in the holder's colour. Which houses stand where is invented, the same for a town each time. */
export function townParts(on: Footing, t: TownStand, colourOf: (side: string) => string): Part[] {
  const T = MAP.town;
  const seed = [...t.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  const m = (t.wide / 19) * t.shown;
  const up = m * T.tall;
  const out: Part[] = [];
  const ground = t.side ? mixed(T.ground, colourOf(t.side), t.tint) : T.ground;
  // Two five-sided plates, one turned against the other, make it round; they reach into the slope below.
  for (const h of [0, Math.PI / 5]) out.push({ shape: "pole", x: t.x, y: t.y, z: t.z - 1.1 * up, h, L: 21 * m, H: 4 * up, W: 21 * m, colour: ground, shade: t.side ? 1.15 + 0.65 * t.tint : 1.15 });
  const n = 5 + Math.floor(3 * H(1, seed));
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * 2 * Math.PI + 0.7 * H(i, seed + 1);
    const r = i ? 4.7 + 1.1 * H(i, seed + 2) : 0;
    const [x, y] = [t.x + Math.cos(a) * r * m, t.y + Math.sin(a) * r * m];
    const [L, W, high] = [3 + 0.9 * H(i, seed + 3), 2.2 + 0.5 * H(i, seed + 4), 2.2 + H(i, seed + 5) + (i ? 0 : 2)];
    const h = a + 0.8 * H(i, seed + 6);
    const foot = t.z + 0.9 * up;
    out.push({ shape: "box", x, y, z: foot + (high / 2) * up, h, L: L * m, H: high * up, W: W * m, colour: T.wall, shade: 1.2 + 0.35 * H(i, seed + 7) });
    out.push({ shape: "tent", x, y, z: foot + high * up, h, L: 1.15 * L * m, H: 1.6 * up, W: 1.25 * W * m, colour: T.roofs[H(i, seed + 8) < 0.65 ? 0 : 1]!, shade: 1.15 + 0.35 * H(i, seed + 9) });
  }
  return out;
}

/**
 * The farmsteads around a city: a few houses among its fields, which the ground itself is coloured with (src/web/blocks.ts).
 * All invented (docs/features/map-and-terrain/formats.md, "What no fact backs"). They thin out towards the water and on
 * slopes, so that none comes or goes at once while the camera moves.
 */
export function farmsteads(on: Footing, c: CityStand): Part[] {
  const out: Part[] = [];
  const r = c.reach;
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.7 * H(i, c.seed + 60)) / 9) * 2 * Math.PI;
    const d = (1.65 + 0.75 * H(i, c.seed + 61)) * r;
    const [x, y] = [c.x + Math.cos(a) * d, c.y + Math.sin(a) * d];
    const e = 0.25 * r;
    const steep = Math.hypot(on.height(x + e, y) - on.height(x - e, y), on.height(x, y + e) - on.height(x, y - e)) / (2 * e);
    const k = Math.min(1, Math.max(0, on.shore(x, y) / r - 0.15) / 0.15) * Math.min(1, Math.max(0, 0.5 - steep) / 0.2) * c.shown;
    if (k < 0.05) continue;
    const s = 0.2 * r * k * (0.85 + 0.4 * H(i, c.seed + 62));
    for (const [u, v, l] of i % 3 ? [[0, 0, 1]] as const : [[0, 0, 1], [0.95, 0.5, 0.7]] as const) {
      const [px, py] = [x + u * s, y + v * s];
      const h = 1.4 * H(i, c.seed + 63);
      const z = on.height(px, py);
      out.push({ shape: "box", x: px, y: py, z: z + 0.2 * s * l, h, L: s * l, H: 0.8 * s * l, W: 0.7 * s * l, colour: "#7d705a", shade: 0.95 });
      out.push({ shape: "tent", x: px, y: py, z: z + 0.6 * s * l, h, L: 1.12 * s * l, H: 0.42 * s * l, W: 0.86 * s * l, colour: "#6e4635", shade: 0.8 + 0.3 * H(i, c.seed + 64) });
    }
  }
  return out;
}
