/**
 * How the built-up land of a stage grew, as blocks that each stand for so many hectares of buildings (#627, step 4).
 *
 *   data/map/STAGE.growth.json   the choices: size of a block, districts and what is known of each, in git
 *   data/growth.json             what came out, by stage: one row a block (east, north, year it stands, place), in git
 *
 * From the first year of the satellite data (GHS-BUILT-S) every block follows the data. Before it, nobody has measured
 * where a house stood: how much land each district had by which year comes from the choices file, and inside a district the
 * blocks nearest its middle are taken as the oldest. That order is a guess, and so are the years of places without figures.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import type { StageConfig } from "./build.ts";
import { forward, inverse } from "./projection.ts";

export interface GrowthPlace {
  id: string;
  /** Longitude and latitude of its middle. */
  at: [number, number];
  /** The year it joined the city; without it it never did. */
  joins?: number;
  /** Hectares newly settled in each period of `periods`. Without them it grows as the districts of `like` together. */
  hectares?: number[];
  /** Its blocks are the older the nearer they are to this place's middle, where it grew out of it. */
  from?: string;
}
export interface GrowthConfig {
  about: string;
  data: { url: string; years: number[] };
  /** Hectares of buildings one block stands for, metres of a cell in which they are counted, and the box of the measurement (west, south, east, north). */
  hectares: number;
  cell: number;
  measure: [number, number, number, number];
  /** The last year of each period, and the first year anything stands. */
  first: number;
  periods: number[];
  like: string[];
  places: GrowthPlace[];
}
/** A stage's growth: its places, and a row for each block: east, north, the year from which it stands, its place's number. */
export interface Growth {
  hectares: number;
  since: number;
  places: { id: string; joins?: number }[];
  blocks: [number, number, number, number][];
}

/** Built-up square metres per pixel in a window of one year's world file. */
interface Window {
  west: number;
  north: number;
  dx: number;
  dy: number;
  w: number;
  h: number;
  data: Uint16Array;
}

/** Reads one window out of a tiled, deflated GeoTIFF of 16-bit numbers on the web, without downloading the rest. */
export async function readWindow(get: (from: number, bytes: number) => Promise<Buffer>, [west, south, east, north]: readonly number[]): Promise<Window> {
  const head = await get(0, 16);
  if (head.toString("latin1", 0, 2) !== "II") throw new Error("not a little-endian TIFF");
  const big = head.readUInt16LE(2) === 43;
  const long = (b: Buffer, o: number) => (big ? Number(b.readBigUInt64LE(o)) : b.readUInt32LE(o));
  const ifd = long(head, big ? 8 : 4);
  const [lead, each, wide] = big ? [8, 20, 8] : [2, 12, 4];
  const n = big ? Number((await get(ifd, 8)).readBigUInt64LE(0)) : (await get(ifd, 2)).readUInt16LE(0);
  const dir = await get(ifd + lead, n * each);
  const SIZE: Record<number, number> = { 3: 2, 4: 4, 12: 8, 16: 8 };
  /** `count` values of a tag from the `from`-th on. */
  const tag = async (id: number, from = 0, count = 1): Promise<number[]> => {
    for (let i = 0; i < n; i++) {
      const o = i * each;
      if (dir.readUInt16LE(o) !== id) continue;
      const type = dir.readUInt16LE(o + 2);
      const s = SIZE[type]!;
      const inside = long(dir, o + 4) * s <= wide;
      const b = inside ? dir.subarray(o + 4 + wide + from * s) : await get(long(dir, o + 4 + wide) + from * s, count * s);
      return Array.from({ length: count }, (_, k) => (type === 3 ? b.readUInt16LE(k * s) : type === 4 ? b.readUInt32LE(k * s) : type === 12 ? b.readDoubleLE(k * s) : Number(b.readBigUInt64LE(k * s))));
    }
    if (id === 317) return [1];
    throw new Error(`the file lacks TIFF tag ${id}`);
  };
  const one = async (id: number) => (await tag(id))[0]!;
  const [width, size, bits, packed, predictor] = [await one(256), await one(322), await one(258), await one(259), await one(317)];
  if (bits !== 16 || packed !== 8 || predictor > 2 || (await one(323)) !== size) throw new Error("only square tiles of deflated 16-bit numbers are read");
  const [dx, dy] = await tag(33550, 0, 2);
  const tie = await tag(33922, 0, 6);
  const [w0, n0] = [tie[3]! - tie[0]! * dx!, tie[4]! + tie[1]! * dy!];
  const [i0, i1, j0, j1] = [Math.floor((west! - w0) / dx!), Math.ceil((east! - w0) / dx!), Math.floor((n0 - north!) / dy!), Math.ceil((n0 - south!) / dy!)];
  const out: Window = { west: w0 + i0 * dx!, north: n0 - j0 * dy!, dx: dx!, dy: dy!, w: i1 - i0, h: j1 - j0, data: new Uint16Array((i1 - i0) * (j1 - j0)) };
  const across = Math.ceil(width / size);
  for (let b = Math.floor(j0 / size); b * size < j1; b++) for (let a = Math.floor(i0 / size); a * size < i1; a++) {
    const [[at], [bytes]] = [await tag(324, b * across + a), await tag(325, b * across + a)];
    if (!bytes) continue;
    const raw = inflateSync(await get(at!, bytes));
    for (let r = 0; r < size; r++) for (let c = 0, v = 0; c < size; c++) {
      const s = raw.readUInt16LE((r * size + c) * 2);
      v = predictor === 2 ? (v + s) & 65535 : s;
      const [x, y] = [a * size + c - i0, b * size + r - j0];
      // 65535 is the data set's word for "nothing known".
      if (x >= 0 && x < out.w && y >= 0 && y < out.h) out.data[y * out.w + x] = v === 65535 ? 0 : v;
    }
  }
  return out;
}

/** A number from 0 to 1 that belongs to a cell for good. */
const lot = (i: number, j: number): number => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const SLOTS = 3;

/** The blocks, from the windows of every year of the data. */
export function growthOf(stage: StageConfig, c: GrowthConfig, windows: Window[]): Growth {
  const p = stage.projection;
  const { west, east, south, north } = stage.stage;
  const [W, H] = [Math.floor((east - west) / c.cell), Math.floor((north - south) / c.cell)];
  const years = c.data.years;
  const sum = years.map(() => new Float64Array(W * H));
  const slots = new Float64Array(W * H * SLOTS * SLOTS);
  windows.forEach((w, k) => {
    for (let r = 0; r < w.h; r++) for (let q = 0; q < w.w; q++) {
      const v = w.data[r * w.w + q]!;
      if (!v) continue;
      const [x, y] = forward(p, w.west + (q + 0.5) * w.dx, w.north - (r + 0.5) * w.dy);
      const [a, b] = [(x - west) / c.cell, (y - south) / c.cell];
      if (a < 0 || b < 0 || a >= W || b >= H) continue;
      const i = Math.floor(b) * W + Math.floor(a);
      sum[k]![i]! += v / 1e4;
      if (k === years.length - 1) slots[i * SLOTS * SLOTS + Math.floor((b % 1) * SLOTS) * SLOTS + Math.floor((a % 1) * SLOTS)]! += v;
    }
  });
  const middles = c.places.map((q) => forward(p, q.at[0], q.at[1]));
  // How far a place reaches by itself: half the radius its settled hectares would have as a circle; without figures, as a small town.
  const reach = c.places.map((q) => 50 * Math.sqrt((q.hectares?.reduce((a, b) => a + b, 0) ?? 200) / Math.PI));
  const first: { x: number; y: number; place: number; d: number }[][] = c.places.map(() => []);
  const blocks: Growth["blocks"] = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const cell = j * W + i;
    const own = Array.from({ length: SLOTS * SLOTS }, (_, s) => s).filter((s) => slots[cell * SLOTS * SLOTS + s]! > 0).sort((a, b) => slots[cell * SLOTS * SLOTS + b]! - slots[cell * SLOTS * SLOTS + a]! || a - b);
    // The lot of the cell rounds up or down, so that thinly built land is neither lost nor doubled in the sum.
    const due = sum.map((s) => s[cell]! / c.hectares + lot(i, j));
    const many = Math.min(own.length, Math.floor(due.at(-1)!));
    for (let n = 1; n <= many; n++) {
      const s = own[n - 1]!;
      const [x, y] = [west + (i + ((s % SLOTS) + 0.5) / SLOTS) * c.cell, south + (j + (Math.floor(s / SLOTS) + 0.5) / SLOTS) * c.cell].map((v, e) => Math.round(v + (lot(cell * 9 + s, e) - 0.5) * 0.17 * c.cell)) as [number, number];
      const far = middles.map((m, k) => Math.hypot(m[0] - x, m[1] - y) - reach[k]!);
      const place = far.indexOf(Math.min(...far));
      const k = due.findIndex((v) => v >= n);
      if (k > 0) blocks.push([x, y, Math.ceil(years[k - 1]! + ((n - due[k - 1]!) / (due[k]! - due[k - 1]!)) * (years[k]! - years[k - 1]!)), place]);
      else {
        const from = c.places[place]!.from;
        const core = middles[from ? c.places.findIndex((q) => q.id === from) : place]!;
        first[place]!.push({ x, y, place, d: Math.hypot(core[0] - x, core[1] - y) * (0.85 + 0.3 * lot(cell, s + 11)) });
      }
    }
  }
  const like = c.periods.map((_, k) => c.places.filter((q) => c.like.includes(q.id)).reduce((n, q) => n + q.hectares![k]!, 0));
  for (const [k, list] of first.entries()) {
    const ha = c.places[k]!.hectares ?? like;
    const begins = [c.first, ...c.periods];
    // The period in which the satellite data begin counts only as far as their first year, evenly.
    const share = ha.map((h, i) => h * Math.max(0, Math.min(1, (years[0]! - begins[i]!) / (begins[i + 1]! - begins[i]!))));
    const all = share.reduce((a, b) => a + b, 0);
    list.sort((a, b) => a.d - b.d || a.x - b.x || a.y - b.y).forEach((q, n) => {
      let u = ((n + 0.5) / list.length) * all;
      let i = 0;
      while (i < share.length - 1 && u > share[i]!) u -= share[i++]!;
      blocks.push([q.x, q.y, Math.ceil(begins[i]! + (u / share[i]!) * (Math.min(begins[i + 1]!, years[0]!) - begins[i]!)), k]);
    });
  }
  blocks.sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]);
  return { hectares: c.hectares, since: years[0]!, places: c.places.map(({ id, joins }) => ({ id, ...(joins ? { joins } : {}) })), blocks };
}

export async function buildGrowth(root: string, stage: string): Promise<string[]> {
  const read = <T>(f: string) => JSON.parse(readFileSync(join(root, "data", f), "utf8")) as T;
  const cfg = read<StageConfig>(`map/${stage}.json`);
  const c = read<GrowthConfig>(`map/${stage}.growth.json`);
  const cache = join(root, "data", "cache", "growth", createHash("sha256").update(JSON.stringify([c.data, cfg.stage, cfg.projection])).digest("hex").slice(0, 12));
  mkdirSync(cache, { recursive: true });
  const { west, south, east, north } = cfg.stage;
  const corners = [[west, south], [west, north], [east, south], [east, north]].map(([x, y]) => inverse(cfg.projection, x!, y!));
  const box = [Math.min(...corners.map((q) => q[0])), Math.min(...corners.map((q) => q[1])), Math.max(...corners.map((q) => q[0])), Math.max(...corners.map((q) => q[1]))];
  const windows = await Promise.all(c.data.years.map(async (year) => {
    const url = c.data.url.replaceAll("YEAR", String(year));
    const file = join(cache, String(year));
    if (!existsSync(`${file}.bin`)) {
      const w = await readWindow(async (from, bytes) => {
        const r = await fetch(url, { headers: { range: `bytes=${from}-${from + bytes - 1}` } });
        if (r.status !== 206) throw new Error(`${url}: ${r.status}`);
        return Buffer.from(await r.arrayBuffer());
      }, box);
      const { data, ...rest } = w;
      writeFileSync(`${file}.json`, JSON.stringify(rest));
      writeFileSync(`${file}.bin`, new Uint8Array(data.buffer));
    }
    const bytes = readFileSync(`${file}.bin`);
    return { ...(JSON.parse(readFileSync(`${file}.json`, "utf8")) as Omit<Window, "data">), data: new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)) };
  }));
  const g = growthOf(cfg, c, windows);
  const file = join(root, "data", "growth.json");
  const all = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>) : {};
  all[stage] = g;
  writeFileSync(file, `${JSON.stringify(all).replace(/"blocks":\[\[/g, '"blocks":[\n[').replaceAll("],[", "],\n[")}\n`);
  const [mw, ms, me, mn] = c.measure;
  const measured = windows.map((w, k) => {
    let n = 0;
    for (let r = 0; r < w.h; r++) for (let q = 0; q < w.w; q++) {
      const [lon, lat] = [w.west + (q + 0.5) * w.dx, w.north - (r + 0.5) * w.dy];
      if (lon > mw && lon < me && lat > ms && lat < mn) n += w.data[r * w.w + q]!;
    }
    return `${c.data.years[k]}: ${(n / 1e6).toFixed(1)}`;
  });
  const inCity = (year: number) => g.blocks.filter((b) => b[2] <= year && g.places[b[3]]!.joins !== undefined).length;
  return [`${stage}: ${g.blocks.length} blocks of ${c.hectares} ha, in data/growth.json`, `in the city's districts: ${[...c.periods.filter((y) => y < g.since), ...c.data.years].map((y) => `${y}: ${inCity(y)}`).join(", ")}`, `built-up km² in the measured box: ${measured.join(", ")}`];
}
