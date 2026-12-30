/**
 * Builds a stage from its recorded inputs: measured heights in, relief and rivers out.
 *
 *   data/map/STAGE.json          the choices (extent, projection, river threshold, saddle search), in git
 *   data/provenance.json         the inputs, with hashes
 *   data/cache/map/STAGE/        relief.bin, rivers.json, stage.json: rebuildable, outside git
 *   data/map/STAGE.build.json    what came out: hashes of every output, the saddle, the lakes, measurements; in git
 *
 * Single-threaded, fixed order, no clock or randomness in anything written to the cache.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { flow, localRelief, rivers, saddles, simplify } from "./hydrology.ts";
import { packFile, packGround } from "./ground-pack.ts";
import { forward, inverse, type Projection } from "./projection.ts";
import { findInput, readInput, readProvenance } from "./provenance.ts";
import { readTiff } from "./tiff.ts";
import type { Stage } from "../web/ground.ts";

export interface Box {
  west: number;
  east: number;
  south: number;
  north: number;
  cell: number;
}
export interface StageConfig {
  projection: Projection;
  stage: Box;
  /** `tiles` and `thin` here give the water grid tiles of its own: a close stage keeps full detail and still gets rivers from their whole catchment. */
  water: Box & { riverKm2: number; plain: { radius: number; relief: number; km2: number }; tiles?: string[]; thin?: number };
  tiles: string[];
  /** One-degree tiles the dataset does not hold because they are all sea ("N36_00_E004_00"): read as sea at height 0. */
  sea?: string[];
  /**
   * Names on the stage: each a spot in `data/sites/` and the film's word for it. `entity` is the place in
   * `content/entities/` the name stands for; the build marks the name `certain` only if that entity is identified with
   * this site as certain, by a fact. Otherwise it is `gazetteer`: the gazetteer's word alone.
   */
  places?: { site: string; entity?: string; label: string }[];
  /**
   * The lakes that are water on this stage, each by a point on it; every other lake and reservoir of the mask is level
   * ground (docs/decisions.md). Without the list the mask's lakes keep their flag, as on Hannibal's stages.
   */
  lakes?: { name: string; lon: number; lat: number }[];
  /** How a campaign map draws the stage otherwise than Hannibal's (src/web/ground.ts); `why` stays here. */
  drawn?: NonNullable<Stage["drawn"]> & { why?: string };
  /** Tiles are read at every `thin`-th pixel's block mean (an odd number), for stages too wide to hold at full detail. */
  thin?: number;
  /** A pass to derive from the heights, for stages that have one. */
  saddle?: { start: string; radius: number; minDepth: number };
  /** Views for `npm run map -- stills`: centre in stage metres and the picture's width in metres. */
  shots?: Record<string, { x: number; y: number; width: number }>;
  /**
   * Places the studio marks on the stage without a source naming them: reckoned from distances, or chosen. Each says
   * how it was arrived at; the stills show them with their label, a film only as a scene decides.
   */
  marks?: { id: string; label: string; lon: number; lat: number; grade: "reckoned" | "chosen"; why: string }[];
  relief: { azimuth: number; altitude: number; flat: number; top: number; fine?: boolean };
}

/** A grid of cells over a box, row by row from the north-west. */
export class Grid {
  readonly w: number;
  readonly h: number;
  readonly box: Box;
  constructor(box: Box) {
    this.box = box;
    this.w = Math.round((box.east - box.west) / box.cell);
    this.h = Math.round((box.north - box.south) / box.cell);
    if (Math.abs(this.w * box.cell - (box.east - box.west)) > 1e-6 || Math.abs(this.h * box.cell - (box.north - box.south)) > 1e-6)
      throw new Error("a box must be a whole number of cells across and down");
  }
  x(i: number): number {
    return this.box.west + (i + 0.5) * this.box.cell;
  }
  y(j: number): number {
    return this.box.north - (j + 0.5) * this.box.cell;
  }
}

/** The tiles side by side, read as one raster of heights and one of the water body mask. */
export interface Mosaic {
  width: number;
  height: number;
  /** Outer corner of the top-left pixel, and pixel size, in degrees. */
  west: number;
  north: number;
  step: number;
  z: Float32Array;
  water: Uint8Array;
}

export function mosaic(tiles: { dem: Uint8Array; wbm: Uint8Array }[]): Mosaic {
  const read = tiles.map((t) => ({ dem: readTiff(t.dem), wbm: readTiff(t.wbm) }));
  const step = read[0]!.dem.geo!.dx;
  for (const r of read) {
    for (const t of [r.dem, r.wbm]) {
      const g = t.geo;
      if (!g || g.dx !== step || g.dy !== step) throw new Error("tiles differ in pixel size, or have no position");
      if (!(t.data instanceof (t === r.dem ? Float32Array : Uint8Array))) throw new Error("unexpected sample type in a tile");
    }
    if (r.dem.geo!.west !== r.wbm.geo!.west || r.dem.geo!.north !== r.wbm.geo!.north) throw new Error("a water mask does not cover its tile");
  }
  const west = Math.min(...read.map((r) => r.dem.geo!.west));
  const north = Math.max(...read.map((r) => r.dem.geo!.north));
  const at = (v: number) => {
    const k = Math.round(v / step);
    if (Math.abs(k * step - v) > step * 1e-6) throw new Error("tiles are not on one pixel grid");
    return k;
  };
  const width = Math.max(...read.map((r) => at(r.dem.geo!.west - west) + r.dem.width));
  const height = Math.max(...read.map((r) => at(north - r.dem.geo!.north) + r.dem.height));
  const z = new Float32Array(width * height).fill(Number.NaN);
  const water = new Uint8Array(width * height);
  for (const r of read) {
    const x0 = at(r.dem.geo!.west - west);
    const y0 = at(north - r.dem.geo!.north);
    for (let y = 0; y < r.dem.height; y++) {
      z.set((r.dem.data as Float32Array).subarray(y * r.dem.width, (y + 1) * r.dem.width), (y0 + y) * width + x0);
      water.set((r.wbm.data as Uint8Array).subarray(y * r.dem.width, (y + 1) * r.dem.width), (y0 + y) * width + x0);
    }
  }
  const noData = new Set(read.map((r) => r.dem.noData).filter((v) => v !== undefined));
  for (let i = 0; i < z.length; i++) if (Number.isNaN(z[i]!) || noData.has(z[i]!)) throw new Error("the tiles leave a gap, or hold no-data pixels");
  return { width, height, west, north, step, z, water };
}

/**
 * One tile at a coarser pixel: each `k` by `k` block becomes its mean height and the water value of its middle pixel.
 * The block mean is what a wide stage needs: picking single pixels 30 m apart for cells of 80 m would alias ridges.
 *
 * North of 50 N the dataset's pixels are half as wide again in degrees (1.5 by 1 arc second). There a block has fewer
 * pixels across, so that every thinned tile has the same square pixel. Such a tile sits a quarter of an arc second (some
 * 5 m) off the others' pixel grid; it is laid onto theirs, which a stage with cells of 80 m or more cannot show.
 */
export function thinTile(t: { dem: Uint8Array; wbm: Uint8Array }, k: number): { west: number; north: number; step: number; width: number; height: number; z: Float32Array; water: Uint8Array } {
  if (k % 2 !== 1 || k < 1) throw new Error("thin must be an odd number");
  const [dem, wbm] = [readTiff(t.dem), readTiff(t.wbm)];
  const g = dem.geo;
  if (!g || !wbm.geo || g.west !== wbm.geo.west || g.north !== wbm.geo.north || wbm.width !== dem.width) throw new Error("a tile has no position, or its water mask does not cover it");
  if (!(dem.data instanceof Float32Array) || !(wbm.data instanceof Uint8Array)) throw new Error("unexpected sample type in a tile");
  // Pixels across a block: k, or fewer where a pixel is wider than high.
  const across = Math.round((k * g.dy) / g.dx);
  if (across < 1 || Math.abs(across * g.dx - k * g.dy) > g.dy * 1e-6 || dem.width % across || dem.height % k) throw new Error(`a tile of ${dem.width} by ${dem.height} pixels cannot be thinned by ${k}`);
  const [width, height] = [dem.width / across, dem.height / k];
  const z = new Float32Array(width * height);
  const water = new Uint8Array(width * height);
  const [midX, midY] = [across >> 1, k >> 1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < across; dx++) {
        const v = dem.data[(y * k + dy) * dem.width + x * across + dx]!;
        if (Number.isNaN(v) || v === dem.noData) throw new Error("a tile holds no-data pixels");
        sum += v;
      }
      z[y * width + x] = sum / (across * k);
      water[y * width + x] = wbm.data[(y * k + midY) * dem.width + x * across + midX]!;
    }
  }
  return { west: g.dx === g.dy ? g.west : g.west + (g.dx - g.dy) / 2, north: g.north, step: g.dy * k, width, height, z, water };
}

/** Thinned tiles side by side. Tiles are read one at a time, so a wide stage does not hold them all at full detail. */
export function mosaicThin(count: number, tile: (i: number) => { dem: Uint8Array; wbm: Uint8Array }, k: number, sea: { west: number; south: number }[] = []): Mosaic {
  const parts = Array.from({ length: count }, (_, i) => thinTile(tile(i), k));
  const step = parts[0]!.step;
  if (sea.length) {
    // A tile of sea: one degree square at height 0, on the pixel grid of the first tile (tiles sit half a pixel off the degree).
    const n = Math.round(1 / step);
    if (Math.abs(n * step - 1) > 1e-9) throw new Error("sea tiles need a pixel size that divides a degree");
    const [ox, oy] = [parts[0]!.west - Math.round(parts[0]!.west), parts[0]!.north - Math.round(parts[0]!.north)];
    for (const t of sea) parts.push({ west: t.west + ox, north: t.south + 1 + oy, step, width: n, height: n, z: new Float32Array(n * n), water: new Uint8Array(n * n).fill(1) });
  }
  const west = Math.min(...parts.map((q) => q.west));
  const north = Math.max(...parts.map((q) => q.north));
  const at = (v: number) => {
    const n = Math.round(v / step);
    if (Math.abs(n * step - v) > step * 1e-6) throw new Error("tiles are not on one pixel grid");
    return n;
  };
  if (parts.some((q) => Math.abs(q.step - step) > step * 1e-9)) throw new Error("tiles differ in pixel size");
  const width = Math.max(...parts.map((q) => at(q.west - west) + q.width));
  const height = Math.max(...parts.map((q) => at(north - q.north) + q.height));
  const z = new Float32Array(width * height).fill(Number.NaN);
  const water = new Uint8Array(width * height);
  for (const q of parts) {
    const [x0, y0] = [at(q.west - west), at(north - q.north)];
    for (let y = 0; y < q.height; y++) {
      z.set(q.z.subarray(y * q.width, (y + 1) * q.width), (y0 + y) * width + x0);
      water.set(q.water.subarray(y * q.width, (y + 1) * q.width), (y0 + y) * width + x0);
    }
  }
  for (let i = 0; i < z.length; i++) if (Number.isNaN(z[i]!)) throw new Error("the tiles leave a gap");
  return { width, height, west, north, step, z, water };
}

/** Heights (bilinear) and the water mask (nearest) at each cell of a grid. */
export function resample(m: Mosaic, g: Grid, p: Projection): { z: Float32Array; water: Uint8Array } {
  const z = new Float32Array(g.w * g.h);
  const water = new Uint8Array(g.w * g.h);
  for (let j = 0; j < g.h; j++) {
    const y = g.y(j);
    for (let i = 0; i < g.w; i++) {
      const [lon, lat] = inverse(p, g.x(i), y);
      // Pixel centres sit half a pixel in from the outer corner.
      const fx = (lon - m.west) / m.step - 0.5;
      const fy = (m.north - lat) / m.step - 0.5;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      if (x0 < 0 || y0 < 0 || x0 + 1 >= m.width || y0 + 1 >= m.height) throw new Error(`cell ${i},${j} (${lon.toFixed(4)} E, ${lat.toFixed(4)} N) lies outside the tiles`);
      const ax = fx - x0;
      const ay = fy - y0;
      const k = y0 * m.width + x0;
      const top = m.z[k]! + (m.z[k + 1]! - m.z[k]!) * ax;
      const bottom = m.z[k + m.width]! + (m.z[k + m.width + 1]! - m.z[k + m.width]!) * ax;
      z[j * g.w + i] = top + (bottom - top) * ay;
      water[j * g.w + i] = m.water[Math.round(fy) * m.width + Math.round(fx)]!;
    }
  }
  return { z, water };
}

/** Light on each cell (Horn's slopes), as a byte: `flat` for level ground, 0 for a slope turned away from the light. */
export function shade(z: Float32Array, w: number, h: number, cell: number, r: StageConfig["relief"]): Uint8Array {
  const out = new Uint8Array(w * h);
  const az = (r.azimuth * Math.PI) / 180;
  const alt = (r.altitude * Math.PI) / 180;
  const [lx, ly, lz] = [Math.cos(alt) * Math.sin(az), Math.cos(alt) * Math.cos(az), Math.sin(alt)];
  const at = (i: number, j: number) => z[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))]!;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const east = at(i + 1, j - 1) + 2 * at(i + 1, j) + at(i + 1, j + 1) - (at(i - 1, j - 1) + 2 * at(i - 1, j) + at(i - 1, j + 1));
      // Rows run southwards, so north is row j - 1.
      const north = at(i - 1, j - 1) + 2 * at(i, j - 1) + at(i + 1, j - 1) - (at(i - 1, j + 1) + 2 * at(i, j + 1) + at(i + 1, j + 1));
      const [nx, ny] = [-east / (8 * cell), -north / (8 * cell)];
      const lit = Math.max(0, (nx * lx + ny * ly + lz) / Math.sqrt(nx * nx + ny * ny + 1)) / lz;
      out[j * w + i] = Math.min(255, Math.round(r.flat * lit));
    }
  }
  return out;
}

/** Flags in the relief's third byte. */
export const FLAG = { lake: 1, river: 2, ocean: 4 } as const;

const sha = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");

/** Corner cutting (Chaikin), twice: smooth curves through the cell centres, with the same weights for any value carried along. */
function smooth(points: number[][], times = 2): number[][] {
  let p = points;
  for (let t = 0; t < times && p.length > 2; t++) {
    const q: number[][] = [p[0]!];
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i]!, p[i + 1]!];
      q.push(a.map((v, k) => 0.75 * v + 0.25 * b[k]!), a.map((v, k) => 0.25 * v + 0.75 * b[k]!));
    }
    q.push(p[p.length - 1]!);
    p = q;
  }
  return p;
}

export interface Built {
  outputs: Record<string, Uint8Array | string>;
  record: Record<string, unknown>;
}

/** Everything but reading and writing files, so tests can run it on invented heights. */
export function buildFrom(
  cfg: StageConfig,
  m: Mosaic,
  start?: { lon: number; lat: number; ele?: number },
  waterTiles: Mosaic = m,
  places: { id: string; label: string; grade: "certain" | "gazetteer"; lon: number; lat: number }[] = [],
): Built {
  const p = cfg.projection;
  const clock: Record<string, number> = {};
  let t = performance.now();
  const lap = (name: string) => {
    const now = performance.now();
    clock[name] = Math.round(now - t);
    t = now;
  };

  // Water first, on the large grid.
  const wg = new Grid(cfg.water);
  const wr = resample(waterTiles, wg, p);
  lap("resample water grid");
  const cellKm2 = (cfg.water.cell * cfg.water.cell) / 1e6;
  const f = flow(wr.z, wg.w, wg.h, cellKm2);
  lap("flood, directions, upstream area");
  const s = cfg.stage;
  const margin = 2000;
  const inStage = (c: number) => {
    const x = wg.x(c % wg.w);
    const y = wg.y(Math.floor(c / wg.w));
    return x >= s.west - margin && x <= s.east + margin && y >= s.south - margin && y <= s.north + margin;
  };
  // Where the land is flat, the surface model cannot say where water goes: fields, buildings, canals, and courses that
  // have moved since. There only the large rivers are drawn.
  const pl = cfg.water.plain;
  const flatness = localRelief(wr.z, wg.w, wg.h, Math.round(pl.radius / cfg.water.cell));
  lap("local relief");
  // Under a lake the ground is unknown, so no river is drawn across one. Nor across the sea, where a river ends.
  // A short piece that joins nothing is a stream crossing a small hill on the plain: dropped.
  const lines = rivers(f, cfg.water.riverKm2, (c) => inStage(c) && wr.water[c] !== 2 && wr.water[c] !== 1 && (flatness[c]! >= pl.relief || f.cells[c]! >= pl.km2)).filter(
    (l) => l.joins || l.cells.length * cfg.water.cell >= 2000,
  );
  const riverLines = lines
    .map((l) => simplify(smooth(l.cells.map((c) => [wg.x(c % wg.w), wg.y(Math.floor(c / wg.w)), f.cells[c]!])), 2))
    .map((pts) => ({ points: pts.map(([x, y]) => [Math.round(x! * 10) / 10, Math.round(y! * 10) / 10]), km2: pts.map((q) => Math.round(q[2]! * 100) / 100) }));
  lap("river lines");

  // The stage itself.
  const g = new Grid(s);
  const sr = resample(m, g, p);
  lap("resample stage");
  const light = shade(sr.z, g.w, g.h, s.cell, cfg.relief);
  const relief = new Uint8Array(g.w * g.h * 4);
  for (let c = 0; c < g.w * g.h; c++) {
    const wbm = sr.water[c]!;
    relief[4 * c] = light[c]!;
    relief[4 * c + 1] = Math.min(255, Math.round(Math.sqrt(Math.max(0, sr.z[c]!) / cfg.relief.top) * 255));
    relief[4 * c + 2] = (wbm === 2 ? FLAG.lake : 0) | (wbm === 3 ? FLAG.river : 0) | (wbm === 1 ? FLAG.ocean : 0);
    // What the byte rounds away, in 250 steps, or 255 for a stage that does not keep it (#408).
    const exact = Math.sqrt(Math.max(0, sr.z[c]!) / cfg.relief.top) * 255;
    relief[4 * c + 3] = cfg.relief.fine ? Math.max(0, Math.min(250, Math.round((exact - relief[4 * c + 1]! + 0.5) * 250))) : 255;
  }
  lap("relief");

  // Lakes on the stage, as the water body mask has them.
  const kept = new Map((cfg.lakes ?? []).map((l) => {
    const [x, y] = forward(p, l.lon, l.lat);
    const [i, j] = [Math.floor((x - s.west) / s.cell), Math.floor((s.north - y) / s.cell)];
    if (i < 0 || j < 0 || i >= g.w || j >= g.h || sr.water[j * g.w + i] !== 2) throw new Error(`lake "${l.name}": the water body mask has no lake at ${l.lon} E, ${l.lat} N`);
    return [j * g.w + i, l.name] as const;
  }));
  const seen = new Uint8Array(g.w * g.h);
  const lakes: { lon: number; lat: number; km2: number; surface: number; water?: string }[] = [];
  for (let c = 0; c < g.w * g.h; c++) {
    if (seen[c] || sr.water[c] !== 2) continue;
    const stack = [c];
    const cells: number[] = [];
    let name: string | undefined;
    seen[c] = 1;
    let n = 0;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    while (stack.length) {
      const q = stack.pop()!;
      if (cfg.lakes) cells.push(q);
      name ??= kept.get(q);
      n++;
      sx += q % g.w;
      sy += Math.floor(q / g.w);
      sz += sr.z[q]!;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = (q % g.w) + dx;
          const y = Math.floor(q / g.w) + dy;
          if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
          const r = y * g.w + x;
          if (!seen[r] && sr.water[r] === 2) {
            seen[r] = 1;
            stack.push(r);
          }
        }
      }
    }
    if (cfg.lakes && !name) for (const q of cells) relief[4 * q + 2]! &= ~FLAG.lake;
    const km2 = (n * s.cell * s.cell) / 1e6;
    if (km2 < 0.05) continue;
    const [lon, lat] = inverse(p, g.x(sx / n), g.y(sy / n));
    lakes.push({ lon: round(lon, 4), lat: round(lat, 4), km2: round(km2, 2), surface: Math.round(sz / n), ...(name ? { water: name } : {}) });
  }
  lakes.sort((a, b) => b.km2 - a.km2);
  lap("lakes");

  // The saddle: the most pronounced one near the start, from the stage's heights. Only for a stage that asks for one.
  let candidates: { x: number; y: number; lon: number; lat: number; fromStart: number; height: number; depths: number[] }[] = [];
  let [sx0, sy0, rad] = [0, 0, 0];
  if (cfg.saddle && start) {
    [sx0, sy0] = forward(p, start.lon, start.lat);
    const disk: number[] = [];
    rad = cfg.saddle.radius;
    for (let j = 0; j < g.h; j++) {
      const dy = g.y(j) - sy0;
      if (Math.abs(dy) > rad) continue;
      for (let i = 0; i < g.w; i++) {
        const dx = g.x(i) - sx0;
        if (dx * dx + dy * dy <= rad * rad) disk.push(j * g.w + i);
      }
    }
    const describe = (c: number) => {
      const [x, y] = [g.x(c % g.w), g.y(Math.floor(c / g.w))];
      const [lon, lat] = inverse(p, x, y);
      return { x, y, lon: round(lon, 5), lat: round(lat, 5), fromStart: round(Math.hypot(x - sx0, y - sy0), 1) };
    };
    candidates = saddles(sr.z, g.w, disk, cfg.saddle.minDepth)
      .map((q) => ({ ...describe(q.cell), height: round(q.height, 1), depths: q.depths.map((d) => Math.round(d)) }))
      .sort((a, b) => a.fromStart - b.fromStart || a.y - b.y || a.x - b.x)
      .slice(0, 6);
  }
  lap("saddle");

  // A comparison with data the rivers were not drawn from: river pixels of the water body mask on the stage, and how
  // many lie within 100 m of a drawn river. The mask is not independent of the heights (rivers were edited to flow), so
  // this checks the tracing and the threshold, not the ground.
  const near = new Uint8Array(wg.w * wg.h);
  for (const l of lines)
    for (const c of l.cells) {
      const [ci, cj] = [c % wg.w, Math.floor(c / wg.w)];
      for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) if (di * di + dj * dj <= 6.25 && ci + di >= 0 && ci + di < wg.w && cj + dj >= 0 && cj + dj < wg.h) near[(cj + dj) * wg.w + ci + di] = 1;
    }
  let maskRiver = 0;
  let nearDrawn = 0;
  for (let j = 0; j < g.h; j++) {
    for (let i = 0; i < g.w; i++) {
      if (sr.water[j * g.w + i] !== 3) continue;
      maskRiver++;
      const wi = Math.floor((g.x(i) - cfg.water.west) / cfg.water.cell);
      const wj = Math.floor((cfg.water.north - g.y(j)) / cfg.water.cell);
      if (near[wj * wg.w + wi]) nearDrawn++;
    }
  }
  lap("comparison with the mask");

  let lo = Infinity;
  let hi = -Infinity;
  for (const v of sr.z) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const stage = {
    projection: p,
    box: s,
    width: g.w,
    height: g.h,
    relief: { format: "RGBA bytes, row by row from the north-west: R light (flat = level ground), G sqrt(height/top)*255, B flags (1 lake, 2 river surface, 4 sea), A what G rounds away: (exact - G + 0.5)*250, or 255 when the stage does not keep it", ...cfg.relief },
    heights: { min: round(lo, 1), max: round(hi, 1) },
    saddle: candidates[0] ?? null,
    ...(cfg.drawn ? { drawn: Object.fromEntries(Object.entries(cfg.drawn).filter(([k]) => k !== "why")) } : {}),
    ...(cfg.shots ? { shots: cfg.shots } : {}),
    ...(cfg.marks
      ? {
          marks: cfg.marks.map((k) => {
            const [x, y] = forward(p, k.lon, k.lat);
            return { id: k.id, label: k.label, grade: k.grade, x: Math.round(x), y: Math.round(y) };
          }),
        }
      : {}),
    ...(places.length
      ? {
          places: places.map((k) => {
            const [x, y] = forward(p, k.lon, k.lat);
            return { id: k.id, label: k.label, grade: k.grade, x: Math.round(x), y: Math.round(y) };
          }),
        }
      : {}),
  };
  const riversJson = JSON.stringify({ km2Min: cfg.water.riverKm2, lines: riverLines });
  const stageJson = `${JSON.stringify(stage, null, 2)}\n`;
  const outputs = { "relief.bin": relief, "rivers.json": riversJson, "stage.json": stageJson };
  const record = {
    outputs: Object.fromEntries(Object.entries(outputs).map(([k, v]) => [k, sha(v)])),
    stage: { width: g.w, height: g.h, cell: s.cell, heights: stage.heights },
    ...(cfg.saddle && start ? { saddle: {
      how: `The saddle nearest the search start, in the stage heights (20 m cells, bilinear from GLO-30), among those whose two sides both fall at least ${cfg.saddle.minDepth} m within ${rad} m of the start. depths: how far each side falls within that disk`,
      start: { ...start, x: Math.round(sx0), y: Math.round(sy0) },
      found: candidates[0] ?? null,
      others: candidates.slice(1),
      startEleMinusFound: start.ele !== undefined && candidates[0] ? round(start.ele - candidates[0].height, 1) : null,
    } } : {}),
    lakes: { note: "Water body mask value 2 (lake), connected, at least 0.05 km². The heights hold their surface; no river is drawn across them." + (cfg.lakes ? " `water`: drawn as a lake; every other one is level ground." : ""), list: lakes },
    rivers: { km2Min: cfg.water.riverKm2, lines: riverLines.length, vertices: riverLines.reduce((n, l) => n + l.points.length, 0), maskRiverPixelsOnStage: maskRiver, withinAbout100mOfADrawnRiver: maskRiver ? round(nearDrawn / maskRiver, 3) : null },
  };
  lap("hashes");
  return { outputs, record: { ...record, measured: { milliseconds: clock, waterCells: wg.w * wg.h, stageCells: g.w * g.h } } };
}

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;

export const codeFiles = ["build.ts", "hydrology.ts", "projection.ts", "tiff.ts"];

/** The south-west corner of a tile named like "N36_00_W006_00". */
export function tileCorner(id: string): { west: number; south: number } {
  const m = /^([NS])(\d\d)_00_([EW])(\d\d\d)_00$/.exec(id);
  if (!m) throw new Error(`"${id}" is not a tile's name`);
  return { west: (m[3] === "E" ? 1 : -1) * Number(m[4]), south: (m[1] === "N" ? 1 : -1) * Number(m[2]) };
}

/**
 * A stage's names, each with its spot from `data/sites/` and its grade. A name is `certain` only where the entity it
 * stands for is identified with that very site as certain, which takes a fact (docs/features/facts-and-library/formats.md); every other name
 * rests on the gazetteer alone.
 */
export function placesOf(root: string, cfg: StageConfig, inputs: Record<string, string> = {}): { id: string; label: string; grade: "certain" | "gazetteer"; lon: number; lat: number; from: string }[] {
  return (cfg.places ?? []).map((k) => {
    const file = join(root, "data", "sites", `${k.site}.json`);
    let text: string;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      throw new Error(`place "${k.label}": no site data/sites/${k.site}.json`);
    }
    const site = JSON.parse(text) as { point?: [number, number]; from?: { gazetteer?: string; id?: string } };
    if (!site.point) throw new Error(`place "${k.label}": site ${k.site} is not a point`);
    inputs[`site/${k.site}`] = sha(text);
    let grade: "certain" | "gazetteer" = "gazetteer";
    if (k.entity) {
      let entity: { kind?: string; identified_as?: { site?: string; sure?: string; fact?: string }[] };
      try {
        entity = JSON.parse(readFileSync(join(root, "content", "entities", `${k.entity}.json`), "utf8"));
      } catch {
        throw new Error(`place "${k.label}": no entity content/entities/${k.entity}.json`);
      }
      if (entity.kind !== "place") throw new Error(`place "${k.label}": ${k.entity} is not a place`);
      if (entity.identified_as?.some((x) => x.site === k.site && x.sure === "certain" && x.fact)) grade = "certain";
    }
    return { id: k.site, label: k.label, grade, lon: site.point[0], lat: site.point[1], from: `${site.from?.gazetteer ?? "?"} ${site.from?.id ?? ""}`.trim() };
  });
}

export function buildStage(root: string, name: string): string[] {
  const t0 = performance.now();
  const cfgFile = join(root, "data", "map", `${name}.json`);
  const cfgText = readFileSync(cfgFile, "utf8");
  const cfg = JSON.parse(cfgText) as StageConfig;
  const prov = readProvenance(root);
  const inputs: Record<string, string> = {};
  const tileOf = (id: string) => {
    const dem = findInput(prov, `dem/${id}`);
    const wbm = findInput(prov, `wbm/${id}`);
    inputs[dem.id] = dem.sha256!;
    inputs[wbm.id] = wbm.sha256!;
    return { dem: readInput(root, dem), wbm: readInput(root, wbm) };
  };
  let start: { lon: number; lat: number; ele?: number } | undefined;
  const tiles = cfg.thin && cfg.thin > 1 ? [] : cfg.tiles.map(tileOf);
  if (cfg.saddle) {
    const startFile = findInput(prov, cfg.saddle.start);
    inputs[startFile.id] = startFile.sha256!;
    const xml = readInput(root, startFile).toString("utf8");
    const lat = Number(xml.match(/<node [^>]*\blat="([-\d.]+)"/)?.[1]);
    const lon = Number(xml.match(/<node [^>]*\blon="([-\d.]+)"/)?.[1]);
    const ele = xml.match(/<tag k="ele" v="([-\d.]+)"/)?.[1];
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error(`${startFile.id}: no position found`);
    start = { lon, lat, ele: ele === undefined ? undefined : Number(ele) };
  }
  const t1 = performance.now();
  if (cfg.sea && !(cfg.thin && cfg.thin > 1)) throw new Error("sea tiles go with thinned tiles");
  const m = cfg.thin && cfg.thin > 1 ? mosaicThin(cfg.tiles.length, (i) => tileOf(cfg.tiles[i]!), cfg.thin, (cfg.sea ?? []).map(tileCorner)) : mosaic(tiles);
  const places = placesOf(root, cfg, inputs);
  const t2 = performance.now();
  const wt = cfg.water.tiles;
  const waterTiles = wt ? mosaicThin(wt.length, (i) => tileOf(wt[i]!), cfg.water.thin ?? 1) : m;
  const built = buildFrom(cfg, m, start, waterTiles, places);
  if (places.length) built.record.places = places.map((k) => ({ id: k.id, label: k.label, grade: k.grade, from: k.from }));
  const out = join(root, "data", "cache", "map", name);
  mkdirSync(out, { recursive: true });
  for (const [file, data] of Object.entries(built.outputs)) writeFileSync(join(out, file), data);
  const file = built.outputs as { "relief.bin": Uint8Array; "rivers.json": string; "stage.json": string };
  writeFileSync(packFile(root, name), packGround(JSON.parse(file["stage.json"]), file["relief.bin"], JSON.parse(file["rivers.json"]), sha(file["relief.bin"])));
  const code = Object.fromEntries(codeFiles.map((f) => [f, sha(readFileSync(join(import.meta.dirname, f)))]));
  const measured = built.record.measured as { milliseconds: Record<string, number> };
  measured.milliseconds = { "read inputs": Math.round(t1 - t0), "decode tiles": Math.round(t2 - t1), ...measured.milliseconds, total: Math.round(performance.now() - t0) };
  const record = { stage: name, config: sha(cfgText), inputs, code, ...built.record };
  writeFileSync(join(root, "data", "map", `${name}.build.json`), `${JSON.stringify(record, null, 2)}\n`);
  const sd = (record as { saddle?: { found: { lon: number; lat: number; height: number; fromStart: number } | null } }).saddle?.found;
  const st = built.record.stage as { width: number; height: number };
  return [
    `${name}: ${st.width}×${st.height} cells in data/cache/map/${name}`,
    sd ? `saddle ${sd.height} m at ${sd.lon} E, ${sd.lat} N, ${sd.fromStart} m from the search start` : cfg.saddle ? "no saddle found near the start" : "no saddle asked for",
    `${(record.rivers as { lines: number }).lines} river lines; ${(record.lakes as { list: unknown[] }).list.length} lakes`,
    `took ${(measured.milliseconds.total! / 1000).toFixed(1)} s; record in data/map/${name}.build.json`,
  ];
}
