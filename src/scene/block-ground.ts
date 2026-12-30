/**
 * The ground the block style stands on (#435), worked out from a stage's built files: heights in metres without the
 * steps of their one byte, metres to the nearest water, and where invented woods stand. Pure, for the page's worker,
 * the stills and the tests. The same files give the same ground.
 *
 * The heights in relief.bin are one byte each, so level land comes in steps of 1 to 3 m. A smoothed height that stays
 * within the step its byte stands for is as true to the file as the byte and shows no terraces. Real 16-bit heights: #408.
 */
import type { View } from "./model.ts";
import type { Rivers, Stage } from "../web/ground.ts";
import { boxBlur, fbm, forestAt, riverCells, smoothLines, type Woodland } from "../web/ground-shapes.ts";
import style from "../../data/block-style.json" with { type: "json" };

export const CLOSE = style.close;
/** The fixed high camera, in radians. */
export const TILT = (style.camera_degrees * Math.PI) / 180;

/** The cells of a stage, row by row from the north-west. */
export interface BlockGround {
  west: number;
  north: number;
  w: number;
  h: number;
  cell: number;
  /** Metres above the sea. */
  z: Float32Array;
  /** Metres to the water's edge, less than 0 on the water; right to about 6 %, and cut off at FAR. */
  shore: Float32Array;
  /** How many times life its heights are drawn, on close ground. */
  raise: number;
  /** What a campaign map draws otherwise than Hannibal's: its stage says so (`drawn`). */
  drawn?: Stage["drawn"];
  /** Close ground only: places its stage keeps free of invented wood (`drawn.open`), in stage metres. */
  open?: NonNullable<Stage["drawn"]>["open"];
  /** Close ground only: the height in metres from which snow lies (`drawn.snow`), and lines of trees and thorns (`drawn.thickets`). */
  snow?: number;
  thickets?: NonNullable<Stage["drawn"]>["thickets"];
  /** 0 to 1, how much invented wood; one value for WOOD_STEP cells each way. */
  wood: Float32Array;
  /** The campaign map (cells of 500 m): heights and distances are drawn otherwise than on the close ground. */
  map?: {
    /** Metres to the nearest river line, and the root of the land above it in 100,000 km², by cell. */
    river: Float32Array;
    size: Float32Array;
  };
}
/** Beyond this many metres from the water the distance is not kept. */
export const FAR = 3000;
/** The same on the campaign map. */
export const MAP_FAR = 12800;
/** Stages with larger cells than this are campaign maps. */
export const MAP_CELL = 100;
export const WOOD_STEP = 4;
/**
 * How a river is drawn on the campaign map, by its size (root of the land above it in 100,000 km²): half its bed in layout
 * units, and from which size on it is drawn at all, on a near picture and on a wide one (km a unit). On a near picture it is
 * drawn wider: there the story is told along it, and an army keeps to its bank (`NEAR`: up to 460 km across).
 */
export const RIVER = { half: [0.5, 1.3], wider: 2.6, near: [0.1, 0.36], least: [0.27, 0.447], wide: [0.47, 1.25] } as const;
/** Above this many metres an army on the campaign map marches, but does not camp unless its scene says so (#631). */
export const HIGH = 1500;

const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** Cells to the nearest cell where on(i): two passes with steps of 1 and √2, within 6 % of the true distance. */
export function distance(w: number, h: number, on: (i: number) => boolean): Float32Array {
  const d = new Float32Array(w * h).fill(1e6);
  for (let i = 0; i < w * h; i++) if (on(i)) d[i] = 0;
  const s = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    let v = d[i]!;
    if (v === 0) continue;
    if (x) v = Math.min(v, d[i - 1]! + 1);
    if (y) {
      v = Math.min(v, d[i - w]! + 1);
      if (x) v = Math.min(v, d[i - w - 1]! + s);
      if (x < w - 1) v = Math.min(v, d[i - w + 1]! + s);
    }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    let v = d[i]!;
    if (v === 0) continue;
    if (x < w - 1) v = Math.min(v, d[i + 1]! + 1);
    if (y < h - 1) {
      v = Math.min(v, d[i + w]! + 1);
      if (x < w - 1) v = Math.min(v, d[i + w + 1]! + s);
      if (x) v = Math.min(v, d[i + w - 1]! + s);
    }
    d[i] = v;
  }
  return d;
}

/** Heights in metres: exact where the stage keeps what the byte rounds away, else smoothed as far as the byte allows (#408). */
export function heights(relief: Uint8Array, w: number, h: number, top: number, fine = false): Float32Array {
  if (fine) {
    const z = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) z[i] = (Math.max(0, relief[4 * i + 1]! + relief[4 * i + 3]! / 250 - 0.5) / 255) ** 2 * top;
    return boxBlur(z, w, h, 1);
  }
  const lo = Float32Array.from({ length: 256 }, (_, v) => (Math.max(0, v - 0.5) / 255) ** 2 * top);
  const hi = Float32Array.from({ length: 256 }, (_, v) => ((v + 0.5) / 255) ** 2 * top);
  let z = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) z[i] = (relief[4 * i + 1]! / 255) ** 2 * top;
  for (const r of [8, 4, 2, 1]) {
    z = boxBlur(z, w, h, r);
    for (let i = 0; i < w * h; i++) {
      const v = relief[4 * i + 1]!;
      z[i] = Math.min(hi[v]!, Math.max(lo[v]!, z[i]!));
    }
  }
  return boxBlur(z, w, h, 1);
}

/** Half the width a stream is drawn with, in metres, by the land above it in km². Invented: the lines have no width. */
export const streamHalf = (km2: number, min: number) => 7 + 3.5 * Math.log2(Math.max(1, km2 / min));

/** Metres to the water's edge for every cell, from the flags in a stage's relief and its river lines. */
export function shoreOf(stage: Stage, relief: Uint8Array, rivers: Rivers): Float32Array {
  const [w, h, cell] = [stage.width, stage.height, stage.box.cell];
  const n = w * h;
  const map = cell > MAP_CELL;
  const far = map ? MAP_FAR : FAR;
  // A river is a line on the campaign map: a cell of 500 m is wider than it is.
  const { mask, banked } = map ? { mask: new Uint8Array(n), banked: [] } : riverCells(stage, relief, rivers);
  for (let i = 0; i < n; i++) if (relief[4 * i + 2]! & 5) mask[i] = 1;
  const land = distance(w, h, (i) => mask[i] === 1);
  const deep = distance(w, h, (i) => mask[i] !== 1);
  const raw = land;
  for (let i = 0; i < n; i++) raw[i] = Math.max(-far, Math.min(far, (raw[i]! > 0 ? raw[i]! - 0.5 : 0.5 - deep[i]!) * cell));
  const shore = boxBlur(boxBlur(raw, w, h, 1), w, h, 1);
  // Streams the water cells do not hold: the computed line, with a width of its own.
  const reach = Math.ceil(300 / cell);
  if (!map) smoothLines(rivers).forEach((pts, k) => {
    if (banked[k]) return;
    for (let q = 0; q + 1 < pts.length; q++) {
      const [[ax, ay, a2], [bx, by]] = [pts[q]!, pts[q + 1]!];
      const half = Math.max(streamHalf(a2, rivers.km2Min), cell * 1.1);
      const [dx, dy] = [bx - ax, by - ay];
      const len = dx * dx + dy * dy || 1;
      const col = (x: number) => Math.floor((x - stage.box.west) / cell);
      const row = (y: number) => Math.floor((stage.box.north - y) / cell);
      for (let j = Math.max(0, row(Math.max(ay, by)) - reach); j <= Math.min(h - 1, row(Math.min(ay, by)) + reach); j++)
        for (let i = Math.max(0, col(Math.min(ax, bx)) - reach); i <= Math.min(w - 1, col(Math.max(ax, bx)) + reach); i++) {
          const [x, y] = [stage.box.west + (i + 0.5) * cell, stage.box.north - (j + 0.5) * cell];
          const u = clamp(((x - ax) * dx + (y - ay) * dy) / len);
          const d = Math.hypot(x - ax - u * dx, y - ay - u * dy) - half;
          const o = j * w + i;
          if (d < shore[o]!) shore[o] = d;
        }
    }
  });
  return shore;
}

export function blockGround(stage: Stage, relief: Uint8Array, rivers: Rivers): BlockGround {
  const [w, h, cell] = [stage.width, stage.height, stage.box.cell];
  const n = w * h;
  const z = heights(relief, w, h, stage.relief.top, stage.relief.fine);
  const map = cell > MAP_CELL;
  const lake = new Uint8Array(n);
  const sea = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    lake[i] = relief[4 * i + 2]! & 1;
    sea[i] = relief[4 * i + 2]! & 4 ? 1 : 0;
  }
  const shore = shoreOf(stage, relief, rivers);
  const g: BlockGround = { west: stage.box.west, north: stage.box.north, w, h, cell, z, shore, raise: raiseOf(z, cell) * (map ? 1 : (stage.drawn?.heights ?? 1)), ...(map && stage.drawn ? { drawn: stage.drawn } : {}), ...(!map && stage.drawn?.open ? { open: stage.drawn.open } : {}), ...(!map && stage.drawn?.snow !== undefined ? { snow: stage.drawn.snow } : {}), ...(!map && stage.drawn?.thickets ? { thickets: stage.drawn.thickets } : {}), wood: new Float32Array(0), ...(map ? { map: drawnRivers(stage, relief, rivers) } : {}) };
  const T = woodland(g, lake, sea);
  const [ww, wh] = [Math.ceil(w / WOOD_STEP), Math.ceil(h / WOOD_STEP)];
  g.wood = new Float32Array(ww * wh);
  for (let j = 0; j < wh; j++) for (let i = 0; i < ww; i++) {
    const [x, y] = [g.west + (i + 0.5) * WOOD_STEP * cell, g.north - (j + 0.5) * WOOD_STEP * cell];
    g.wood[j * ww + i] = isOpen(g, x, y) ? 0 : (map ? mapForest : forestAt)(T, x, y);
  }
  return g;
}

/** Whether a place lies in the open country its stage asks for. The edge is uneven, so that it does not read as a circle. */
export const isOpen = (g: Pick<BlockGround, "open">, x: number, y: number): boolean =>
  !!g.open?.some((o) => Math.hypot(x - o.x, y - o.y) < o.r * (0.75 + 0.5 * fbm(x, y, 500, 91)));

/** Whether a place lies in one of the thickets its stage asks for. */
export const inThicket = (g: Pick<BlockGround, "thickets">, x: number, y: number): boolean =>
  !!g.thickets?.some((k) => k.points.some((a, i) => {
    const b = k.points[i + 1];
    if (!b) return false;
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1));
    return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy) < k.width;
  }));

/** Hills are raised so that they show at all; mountains seen from near less, or the near side of a valley hides its floor. */
export function raiseOf(z: Float32Array, cell: number): number {
  let top = 0;
  for (const v of z) if (v > top) top = v;
  return top > CLOSE.mountains.from_m && cell <= CLOSE.mountains.cells_to_m ? CLOSE.mountains.heights : CLOSE.heights;
}

/** A river runs on over a gap in its line of at most this many metres. */
const RIVER_GAP = 16_000;
/** So short a gap closes also beside a lagoon or on the shore: at a river's mouth the cells of both mix. */
const SHORT_GAP = 4000;
/**
 * The river lines without gaps. The build draws no river where the water mask holds a lake or the sea, so a reservoir or a
 * wide mouth breaks one into pieces. A piece that ends on land runs on to the nearest place of another that drains as much
 * land or more, but not through one of the lakes the stage draws: there the river ends at the shore. Only for the
 * campaign map's picture; the build and what is worked out from it stay as they are.
 */
export function joinedRivers(rivers: Rivers, wet: (x: number, y: number) => boolean = () => false): Rivers {
  const lines = rivers.lines.map((l, k) => {
    const [x, y] = l.points.at(-1)!;
    const own = l.km2.at(-1)!;
    let [best, near] = [null as { p: [number, number]; km2: number } | null, RIVER_GAP];
    rivers.lines.forEach((m, j) => {
      if (j !== k) m.points.forEach((p, i) => {
        const d = Math.hypot(p[0] - x, p[1] - y);
        if (m.km2[i]! >= own && d < near) [best, near] = [{ p: [p[0], p[1]], km2: m.km2[i]! }, d];
      });
    });
    const to = best as { p: [number, number]; km2: number } | null;
    if (!to || near === 0) return l;
    const steps = Math.ceil(near / 500);
    if (near > SHORT_GAP) for (let i = 1; i < steps; i++) if (wet(x + ((to.p[0] - x) * i) / steps, y + ((to.p[1] - y) * i) / steps)) return l;
    return { ...l, points: [...l.points, to.p], km2: [...l.km2, to.km2] };
  });
  return { ...rivers, lines };
}

/** The rivers of a campaign map as it draws them, from a stage's files. */
export const drawnRivers = (stage: Stage, relief: Uint8Array, rivers: Rivers): NonNullable<BlockGround["map"]> =>
  riverField(stage, joinedRivers(rivers, (x, y) => (relief[4 * (Math.floor((stage.box.north - y) / stage.box.cell) * stage.width + Math.floor((x - stage.box.west) / stage.box.cell)) + 2]! & 5) !== 0));
/** Every river line as a field: how far the nearest one is and how large. Where two meet, the larger one's bed wins. */
function riverField(stage: Stage, rivers: Rivers): NonNullable<BlockGround["map"]> {
  const [w, h, { cell, west, north }] = [stage.width, stage.height, stage.box];
  const river = new Float32Array(w * h).fill(MAP_FAR);
  const size = new Float32Array(w * h);
  const best = new Float32Array(w * h).fill(1e9);
  // 9 km on cells of 500 m. On finer cells the pictures are closer and the lines as much narrower, so 18 cells do there too.
  const reach = Math.min(18, Math.ceil(9000 / cell));
  const bold = stage.drawn?.rivers ?? 1;
  for (const pts of smoothLines(rivers))
    for (let q = 0; q + 1 < pts.length; q++) {
      const [[ax, ay, a2], [bx, by]] = [pts[q]!, pts[q + 1]!];
      const s = Math.sqrt((a2 * bold) / 1e5);
      const [dx, dy] = [bx - ax, by - ay];
      const len = dx * dx + dy * dy || 1;
      const [i0, i1] = [Math.min(ax, bx), Math.max(ax, bx)].map((x) => Math.floor((x - west) / cell)) as [number, number];
      const [j0, j1] = [Math.max(ay, by), Math.min(ay, by)].map((y) => Math.floor((north - y) / cell)) as [number, number];
      const wide = 5000 * s;
      const [iFrom, iTo, jTo] = [Math.max(0, i0 - reach), Math.min(w - 1, i1 + reach), Math.min(h - 1, j1 + reach)];
      for (let j = Math.max(0, j0 - reach); j <= jTo; j++) {
        const y = north - (j + 0.5) * cell;
        for (let i = iFrom; i <= iTo; i++) {
          const x = west + (i + 0.5) * cell;
          const t = ((x - ax) * dx + (y - ay) * dy) / len;
          const u = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x - ax - u * dx;
          const ey = y - ay - u * dy;
          const o = j * w + i;
          // Most cells already have a nearer river: ruled out without the root, which is most of the work on a large stage.
          const most = best[o]! + wide;
          if (most <= 0 || ex * ex + ey * ey > most * most * 1.000001) continue;
          const d = Math.hypot(ex, ey);
          if (d - wide >= best[o]!) continue;
          best[o] = d - wide;
          river[o] = d;
          size[o] = s;
        }
      }
    }
  return { river, size };
}

/** Invented woods of the campaign map, in clumps of some tens of kilometres; none high up or on the water. */
function mapForest(T: Woodland & Pick<BlockGround, "map" | "drawn">, x: number, y: number): number {
  const i = Math.max(0, Math.min(T.h - 1, Math.floor((T.north - y) / T.cell))) * T.w + Math.max(0, Math.min(T.w - 1, Math.floor((x - T.west) / T.cell)));
  if (T.lake[i] || T.sea[i]) return 0;
  const own = T.drawn?.woods;
  // A stage that says how its woods lie also keeps them off its rivers, or the story's rivers vanish under trees.
  if (own && T.map!.river[i]! < 16 * T.cell) return 0;
  return clamp((fbm(x / 1000, y / 1000, own?.size ?? 80, 71) * clamp((1700 - T.z[i]!) / 300) - (own?.from ?? 0.52)) / 0.06);
}

function woodland(g: BlockGround, lake: Uint8Array, sea: Uint8Array): Woodland & BlockGround {
  const { w, h, z, cell } = g;
  const slope = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    slope[i] = Math.hypot(z[i + 1]! - z[i - 1]!, z[i - w]! - z[i + w]!) / (2 * cell);
  }
  return { ...g, slope, lake, sea };
}

/** A value between cells, from an array of a grid whose cells are `cell` metres. */
export function between(a: Float32Array, w: number, h: number, west: number, north: number, cell: number, x: number, y: number): number {
  const u = Math.max(0, Math.min(w - 1, (x - west) / cell - 0.5));
  const v = Math.max(0, Math.min(h - 1, (north - y) / cell - 0.5));
  const i = Math.min(w - 2, Math.floor(u));
  const j = Math.min(h - 2, Math.floor(v));
  const [f, g] = [u - i, v - j];
  const o = j * w + i;
  return (a[o]! * (1 - f) + a[o + 1]! * f) * (1 - g) + (a[o + w]! * (1 - f) + a[o + w + 1]! * f) * g;
}

/** A height as the picture raises it: `heights` times life, and the banks stand over the water. */
export const raised = (z: number, shore: number, map = false, raise = CLOSE.heights, drawn?: Stage["drawn"]) => {
  if (!map) return z * raise - 7 * (1 - clamp((shore + 8) / 36));
  // The campaign map lifts low land strongly and mountains less, and the coast stands over the sea.
  const up = Math.max(0, z);
  const sea = Math.max(-1600, shore / 2);
  const land = 350 + 160 * Math.sqrt(up) + 6.9 * up;
  if (!drawn) return shore < 0 ? sea : land;
  // A lake lies at its own height, a little under its shore; the sea is what lies at 0.
  const lake = drawn.lakes ? clamp(up / 20) : 0;
  return (drawn.heights ?? 1) * (shore < 0 ? sea + (land - 150 - sea) * lake : land);
};

/** What stands on the ground asks these two, in stage metres. */
export interface Footing {
  height(x: number, y: number): number;
  /** Metres to the water's edge, less than 0 on the water. */
  shore(x: number, y: number): number;
  /** The ground is a campaign map. */
  map?: boolean;
  /** What stands on it raises this ground (src/kits/rampart/); here the land as it lies. */
  bare?: Footing;
  /**
   * Metres to the bed of the nearest river as a picture so wide draws it, 0 or less in it; Infinity where no river is near, or
   * where the picture is so wide that a river is a mere thread and a camp covers whole valleys.
   */
  river?(x: number, y: number, wide: number): number;
  /** The land lies above HIGH metres. */
  high?(x: number, y: number): boolean;
}
/** The river of a campaign map as a Footing asks for it. */
export const riverOf = (g: Pick<BlockGround, "west" | "north" | "w" | "h" | "cell">, map: NonNullable<BlockGround["map"]>): NonNullable<Footing["river"]> => (x, y, wide) => {
  const px = wide / 1280 / 1000;
  if (px >= RIVER.near[1]) return Infinity;
  const size = cellAt(g, map.size, x, y);
  if (size < RIVER.least[0]) return Infinity;
  const u = clamp((px - RIVER.near[0]) / (RIVER.near[1] - RIVER.near[0]));
  const half = (RIVER.half[0] + RIVER.half[1] * size) * px * (1 + RIVER.wider * (1 - u * u * (3 - 2 * u))) * 1000;
  // The line is known by cells: no bed is narrower than one.
  return between(map.river, g.w, g.h, g.west, g.north, g.cell, x, y) - Math.max(half, 0.6 * g.cell);
};
/** The value of the cell a place lies in. */
export const cellAt = (g: Pick<BlockGround, "west" | "north" | "w" | "h" | "cell">, a: ArrayLike<number>, x: number, y: number): number =>
  a[Math.max(0, Math.min(g.h - 1, Math.floor((g.north - y) / g.cell))) * g.w + Math.max(0, Math.min(g.w - 1, Math.floor((x - g.west) / g.cell)))]!;
export const footing = (g: BlockGround): Footing => {
  const shore = (x: number, y: number) => between(g.shore, g.w, g.h, g.west, g.north, g.cell, x, y);
  return { shore, map: !!g.map, ...(g.map ? { river: riverOf(g, g.map) } : {}), high: (x, y) => cellAt(g, g.z, x, y) > HIGH, height: (x, y) => raised(between(g.z, g.w, g.h, g.west, g.north, g.cell, x, y), shore(x, y), !!g.map, g.raise, g.drawn) };
};

/** The view moved as far as it takes to keep the stage's edge out of the picture; the slanted camera sees further north and
 * south than one from straight above. A picture larger than the stage comes nearer until it fits. */
export function held(g: Pick<BlockGround, "west" | "north" | "w" | "h" | "cell">, v: View, w: number, h: number): View {
  const across = 720 * Math.max(1, w / h);
  const most = Math.min(((g.w - 3) * g.cell) / across, ((g.h - 5) * g.cell * Math.sin(TILT) * w) / (1.02 * h * across));
  // Reached softly, so that a zoom out of the whole stage does not start with a jerk; far inside it nothing changes.
  const mpu = v.mpu / (1 + (v.mpu / most) ** 8) ** (1 / 8);
  const wide = mpu * across;
  const keep = (at: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, at)));
  const [rx, ry] = [wide / 2 + g.cell, ((wide * h) / w / 2 / Math.sin(TILT)) * 1.02 + 2 * g.cell];
  return { ...v, mpu, x: keep(v.x, g.west + rx, g.west + g.w * g.cell - rx), y: keep(v.y, g.north - g.h * g.cell + ry, g.north - ry) };
}
