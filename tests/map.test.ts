/**
 * The map's pieces on invented data with known answers: a GeoTIFF reader on files written here, water on made-up
 * terrain, the projection against an independent integral, a whole build run twice, and two renders in Chrome.
 * Nothing here was used to choose the stage's numbers.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { afterEach, test } from "node:test";
import { buildFrom, type Mosaic, mosaic, mosaicThin, placesOf, type StageConfig, thinTile, tileCorner } from "../src/map/build.ts";
import { parseCsv, sitesFrom } from "../src/map/sites.ts";
import { flow, localRelief, rivers, saddles, simplify } from "../src/map/hydrology.ts";
import { forward, inverse, WGS84 } from "../src/map/projection.ts";
import { chromePath, drawInChrome } from "../src/map/stills.ts";
import { sceneSite } from "../src/scene/command.ts";
import { mainStem, pointAt } from "../src/map/upriver.ts";
import { readTiff } from "../src/map/tiff.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const temp = () => {
  const d = mkdtempSync(join(tmpdir(), "studio-map-"));
  made.push(d);
  return d;
};

// ---------- A GeoTIFF writer, for the reader to read ----------

interface Spec {
  width: number;
  height: number;
  values: number[];
  kind: "f32" | "u8" | "i16";
  le: boolean;
  compression: 1 | 8;
  predictor: 1 | 2 | 3;
  tile?: [number, number];
  rowsPerStrip?: number;
  geo?: { west: number; north: number; step: number; /** Where a pixel is not square: its height. */ stepY?: number; point: boolean };
}

/** Writes the samples the plain way, then applies the predictor and compression as the TIFF spec describes. */
function writeTiff(s: Spec): Uint8Array {
  const bps = s.kind === "f32" ? 4 : s.kind === "i16" ? 2 : 1;
  const [tw, th] = s.tile ?? [s.width, s.rowsPerStrip ?? s.height];
  const blocks: Uint8Array[] = [];
  for (let by = 0; by < s.height; by += th) {
    for (let bx = 0; bx < s.width; bx += tw) {
      // Strips end at the image; tiles are always whole, padded with zeros.
      const rows = s.tile ? th : Math.min(th, s.height - by);
      const block = new Uint8Array(tw * rows * bps);
      const dv = new DataView(block.buffer);
      for (let r = 0; r < rows; r++) {
        const rowBytes = new Uint8Array(tw * bps);
        const rdv = new DataView(rowBytes.buffer);
        let prev = 0;
        for (let c = 0; c < tw; c++) {
          const [x, y] = [bx + c, by + r];
          const v = x < s.width && y < s.height ? s.values[y * s.width + x]! : 0;
          if (s.kind === "f32") rdv.setFloat32(c * 4, v, false); // big-endian, for the plane split below
          else if (s.kind === "i16") rdv.setInt16(c * 2, s.predictor === 2 ? ((v - prev) << 16) >> 16 : v, s.le);
          else rdv.setUint8(c, s.predictor === 2 ? (v - prev) & 255 : v);
          prev = v;
        }
        if (s.kind === "f32") {
          if (s.predictor === 3) {
            // Planes: all most significant bytes, then the next, ...; then each byte minus the one before it.
            const planes = new Uint8Array(tw * 4);
            for (let c = 0; c < tw; c++) for (let b = 0; b < 4; b++) planes[b * tw + c] = rowBytes[c * 4 + b]!;
            for (let i = planes.length - 1; i > 0; i--) planes[i] = (planes[i]! - planes[i - 1]!) & 255;
            block.set(planes, r * tw * 4);
          } else for (let c = 0; c < tw; c++) dv.setFloat32((r * tw + c) * 4, rdv.getFloat32(c * 4, false), s.le);
        } else block.set(rowBytes, r * tw * bps);
      }
      blocks.push(s.compression === 8 ? new Uint8Array(deflateSync(block)) : block);
    }
  }
  const entries: [number, number, number[]][] = [
    [256, 4, [s.width]],
    [257, 4, [s.height]],
    [258, 3, [bps * 8]],
    [259, 3, [s.compression]],
    [262, 3, [1]],
    [277, 3, [1]],
    [317, 3, [s.predictor]],
    [339, 3, [s.kind === "f32" ? 3 : s.kind === "i16" ? 2 : 1]],
  ];
  const offTag = s.tile ? 324 : 273;
  const cntTag = s.tile ? 325 : 279;
  if (s.tile) entries.push([322, 3, [tw]], [323, 3, [th]]);
  else entries.push([278, 3, [th]]);
  entries.push([offTag, 4, blocks.map(() => 0)], [cntTag, 4, blocks.map((b) => b.length)]);
  if (s.geo) {
    const g = s.geo;
    const tieX = g.point ? g.west + g.step / 2 : g.west;
    const tieY = g.point ? g.north - g.step / 2 : g.north;
    entries.push([33550, 12, [g.step, g.stepY ?? g.step, 0]], [33922, 12, [0, 0, 0, tieX, tieY, 0]], [34735, 3, [1, 1, 0, 2, 1024, 0, 1, 2, 1025, 0, 1, g.point ? 2 : 1]]);
  }
  entries.sort((a, b) => a[0] - b[0]);
  const size: Record<number, number> = { 3: 2, 4: 4, 12: 8 };
  const ifdSize = 2 + entries.length * 12 + 4;
  let extra = 8 + ifdSize;
  const extras: { at: number; type: number; values: number[] }[] = [];
  const placed = entries.map(([tag, type, values]) => {
    const bytes = size[type]! * values.length;
    if (bytes <= 4) return { tag, type, values, at: -1 };
    const at = extra;
    extra += bytes;
    extras.push({ at, type, values });
    return { tag, type, values, at };
  });
  let dataAt = extra;
  const offsets = blocks.map((b) => {
    const o = dataAt;
    dataAt += b.length;
    return o;
  });
  for (const p of placed) if (p.tag === offTag) p.values = offsets;
  for (const e of extras) if (placed.find((p) => p.at === e.at)!.tag === offTag) e.values = offsets;
  const out = new Uint8Array(dataAt);
  const dv = new DataView(out.buffer);
  out[0] = out[1] = (s.le ? "I" : "M").charCodeAt(0);
  dv.setUint16(2, 42, s.le);
  dv.setUint32(4, 8, s.le);
  dv.setUint16(8, entries.length, s.le);
  const put = (at: number, type: number, v: number) => (type === 3 ? dv.setUint16(at, v, s.le) : type === 4 ? dv.setUint32(at, v, s.le) : dv.setFloat64(at, v, s.le));
  placed.forEach((p, i) => {
    const e = 10 + i * 12;
    dv.setUint16(e, p.tag, s.le);
    dv.setUint16(e + 2, p.type, s.le);
    dv.setUint32(e + 4, p.values.length, s.le);
    if (p.at < 0) p.values.forEach((v, k) => put(e + 8 + k * size[p.type]!, p.type, v));
    else dv.setUint32(e + 8, p.at, s.le);
  });
  for (const e of extras) e.values.forEach((v, k) => put(e.at + k * size[e.type]!, e.type, v));
  blocks.forEach((b, i) => out.set(b, offsets[i]!));
  return out;
}

/** Repeatable invented numbers. */
const noise = (i: number, k = 1) => {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
};

test("GeoTIFF: floats with DEFLATE and the floating point predictor, in tiles that overhang the image", () => {
  const [width, height] = [37, 23];
  const values = Array.from({ length: width * height }, (_, i) => Math.fround(250 + 3000 * noise(i) - (i % 7) * 0.125));
  for (const le of [true, false]) {
    const r = readTiff(writeTiff({ width, height, values, kind: "f32", le, compression: 8, predictor: 3, tile: [16, 16], geo: { west: 6, north: 46, step: 1 / 3600, point: true } }));
    assert.equal(r.width, width);
    assert.deepEqual(Array.from(r.data), values);
    // A pixel that is a point: the file ties the pixel's centre (written half a pixel in from the corner), and the
    // reader gives the outer corner again.
    assert.ok(Math.abs(r.geo!.west - 6) < 1e-12 && Math.abs(r.geo!.north - 46) < 1e-12, JSON.stringify(r.geo));
    assert.equal(r.geo!.rasterType, 2);
  }
});

test("GeoTIFF: bytes in strips with horizontal differencing, a short last strip, and 16-bit integers", () => {
  const [width, height] = [13, 11];
  const bytes = Array.from({ length: width * height }, (_, i) => Math.floor(noise(i, 2) * 256));
  const r = readTiff(writeTiff({ width, height, values: bytes, kind: "u8", le: false, compression: 8, predictor: 2, rowsPerStrip: 4, geo: { west: 7, north: 45, step: 0.5, point: false } }));
  assert.deepEqual(Array.from(r.data), bytes);
  assert.deepEqual([r.geo!.west, r.geo!.north, r.geo!.rasterType], [7, 45, 1]);
  const ints = Array.from({ length: width * height }, (_, i) => Math.floor(noise(i, 3) * 60000) - 30000);
  for (const predictor of [1, 2] as const) assert.deepEqual(Array.from(readTiff(writeTiff({ width, height, values: ints, kind: "i16", le: true, compression: 1, predictor })).data), ints);
  assert.throws(() => readTiff(new Uint8Array([0x49, 0x49, 43, 0, 8, 0, 0, 0])), /BigTIFF/);
});

test("Mosaic: tiles are placed by their own positions, and a gap is refused", () => {
  const step = 1 / 4;
  const tile = (west: number, north: number, base: number) => ({
    dem: writeTiff({ width: 4, height: 4, values: Array.from({ length: 16 }, (_, i) => base + i), kind: "f32", le: true, compression: 8, predictor: 3, tile: [16, 16], geo: { west, north, step, point: false } }),
    wbm: writeTiff({ width: 4, height: 4, values: Array.from({ length: 16 }, (_, i) => (i === 5 ? 2 : 0)), kind: "u8", le: true, compression: 8, predictor: 2, geo: { west, north, step, point: false } }),
  });
  const m = mosaic([tile(7, 46, 100), tile(6, 46, 0), tile(6, 45, 200), tile(7, 45, 300)]);
  assert.deepEqual([m.width, m.height, m.west, m.north], [8, 8, 6, 46]);
  assert.equal(m.z[0], 0);
  assert.equal(m.z[4], 100);
  assert.equal(m.z[4 * 8], 200);
  assert.equal(m.z[4 * 8 + 4 + 8 + 1], 305);
  assert.equal(m.water[8 + 1], 2);
  assert.throws(() => mosaic([tile(6, 46, 0), tile(7, 45, 300)]), /gap/);
});

test("Thinned tiles: a block becomes its mean height and its middle pixel's water; tiles sit by their positions", () => {
  const step = 1 / 6;
  const tile = (west: number, north: number, base: number) => ({
    dem: writeTiff({ width: 6, height: 6, values: Array.from({ length: 36 }, (_, i) => base + i), kind: "f32", le: true, compression: 8, predictor: 3, tile: [16, 16], geo: { west, north, step, point: false } }),
    wbm: writeTiff({ width: 6, height: 6, values: Array.from({ length: 36 }, (_, i) => (i === 7 ? 1 : i === 0 ? 2 : 0)), kind: "u8", le: true, compression: 8, predictor: 2, geo: { west, north, step, point: false } }),
  });
  const t = thinTile(tile(6, 46, 0), 3);
  assert.deepEqual([t.width, t.height, t.west, t.north, t.step], [2, 2, 6, 46, 0.5]);
  // Rows 0 to 2, columns 0 to 2: values 0,1,2, 6,7,8, 12,13,14, mean 7; its middle pixel is index 7 (sea).
  assert.deepEqual([t.z[0], t.z[1], t.z[2]], [7, 10, 25]);
  assert.deepEqual(Array.from(t.water), [1, 0, 0, 0]);
  const order = [tile(7, 46, 100), tile(6, 46, 0), tile(6, 45, 200), tile(7, 45, 300)];
  const m = mosaicThin(4, (i) => order[i]!, 3);
  assert.deepEqual([m.width, m.height, m.west, m.north, m.step], [4, 4, 6, 46, 0.5]);
  assert.deepEqual([m.z[0], m.z[2], m.z[8], m.z[10]], [7, 107, 207, 307]);
  assert.throws(() => thinTile(tile(6, 46, 0), 2), /odd/);
  assert.throws(() => thinTile(tile(6, 46, 0), 5), /cannot be thinned/);
  assert.throws(() => mosaicThin(2, (i) => [order[1]!, order[3]!][i]!, 3), /gap/);
  // The two missing tiles named as sea: height 0 and the mask's sea value, on the same pixel grid.
  const withSea = mosaicThin(2, (i) => [order[1]!, order[3]!][i]!, 3, [tileCorner("N45_00_E007_00"), tileCorner("N44_00_E006_00")]);
  assert.deepEqual([withSea.width, withSea.height, withSea.west, withSea.north], [4, 4, 6, 46]);
  assert.deepEqual([withSea.z[0], withSea.z[2], withSea.z[8], withSea.z[10]], [7, 0, 0, 307]);
  assert.deepEqual([withSea.water[2], withSea.water[3], withSea.water[8], withSea.water[11]], [1, 1, 1, 0]);
  assert.deepEqual(tileCorner("N36_00_W006_00"), { west: -6, south: 36 });
  assert.throws(() => tileCorner("N36_W006"), /not a tile/);
});

test("Thinned tiles north of 50 N: wider pixels give the same square blocks on the same grid, beside a tile from further south", () => {
  // As in GLO-30: 12 by 8 pixels a degree instead of 12 by 12, each tile half a pixel west of its degree.
  const tile = (north: number, across: number, base: number) => {
    const [dx, dy] = [1 / across, 1 / 12];
    const geo = { west: 6 - dx / 2, north: north + dy / 2, step: dx, stepY: dy, point: false };
    const n = across * 12;
    return {
      dem: writeTiff({ width: across, height: 12, values: Array.from({ length: n }, (_, i) => base + (i % across) / across), kind: "f32", le: true, compression: 8, predictor: 3, tile: [16, 16], geo }),
      wbm: writeTiff({ width: across, height: 12, values: Array.from({ length: n }, () => 0), kind: "u8", le: true, compression: 8, predictor: 2, geo }),
    };
  };
  const north = thinTile(tile(51, 8, 100), 3);
  const south = thinTile(tile(50, 12, 0), 3);
  assert.deepEqual([north.width, north.height], [4, 4]);
  assert.ok(Math.abs(north.step - south.step) < 1e-12 && Math.abs(north.west - south.west) < 1e-12, `${north.west} ${south.west}`);
  // Two pixels across, three down: the mean of 0/8 and 1/8.
  assert.ok(Math.abs(north.z[0]! - 100.0625) < 1e-4, String(north.z[0]));
  const m = mosaicThin(2, (i) => [tile(51, 8, 100), tile(50, 12, 0)][i]!, 3);
  assert.deepEqual([m.width, m.height], [4, 8]);
  // 8 pixels cannot be cut into blocks that are as wide as 1 pixel is high.
  assert.throws(() => thinTile(tile(51, 8, 100), 1), /cannot be thinned/);
});

test("Projection: the central meridian matches the integrated meridian arc, and the map is conformal", () => {
  const p = { lon0: 7.2, lat0: 45.12, k0: 1 };
  const { a, f } = WGS84;
  const e2 = f * (2 - f);
  const rad = Math.PI / 180;
  const arc = (phi: number) => {
    const n = 4000;
    let s = 0;
    for (let i = 0; i <= n; i++) {
      const t = (phi * i) / n;
      s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * ((a * (1 - e2)) / (1 - e2 * Math.sin(t) ** 2) ** 1.5);
    }
    return (s * phi) / n / 3;
  };
  for (const lat of [44, 45.12, 46]) {
    const [x, y] = forward(p, 7.2, lat);
    assert.ok(Math.abs(x) < 1e-9);
    assert.ok(Math.abs(y - (arc(lat * rad) - arc(45.12 * rad))) < 1e-4, `meridian at ${lat}`);
  }
  for (const [lon, lat] of [[6, 44], [8, 46], [6.9, 45.2]] as const) {
    const [x, y] = forward(p, lon, lat);
    const [lon2, lat2] = inverse(p, x, y);
    assert.ok(Math.abs(lon2 - lon) < 1e-9 && Math.abs(lat2 - lat) < 1e-9, "round trip");
    const d = 1e-6;
    const [xe, ye] = forward(p, lon + d, lat);
    const [xn, yn] = forward(p, lon, lat + d);
    const nRad = a / Math.sqrt(1 - e2 * Math.sin(lat * rad) ** 2);
    const mRad = (a * (1 - e2)) / (1 - e2 * Math.sin(lat * rad) ** 2) ** 1.5;
    const kE = Math.hypot(xe - x, ye - y) / (nRad * Math.cos(lat * rad) * d * rad);
    const kN = Math.hypot(xn - x, yn - y) / (mRad * d * rad);
    assert.ok(Math.abs(kE - kN) < 1e-6, "same scale east and north");
    assert.ok(Math.abs((xe - x) * (xn - x) + (ye - y) * (yn - y)) / Math.hypot(xe - x, ye - y) / Math.hypot(xn - x, yn - y) < 1e-6, "right angles stay right");
  }
});

/** Follows receivers from every cell; each path must leave the grid without passing a cell twice. */
function drains(receiver: Int32Array): boolean {
  for (let c = 0; c < receiver.length; c++) {
    let at = c;
    for (let steps = 0; at >= 0; steps++) {
      if (steps > receiver.length) return false;
      at = receiver[at]!;
    }
  }
  return true;
}

test("Water: a slope drains straight down, a pit is filled and drained, and area adds up", () => {
  // Falls to the east everywhere; slightly to the south too, so no ties.
  const [w, h] = [12, 7];
  const z = new Float32Array(w * h).map((_, c) => 100 - (c % w) * 2 - Math.floor(c / w) * 0.01);
  const f = flow(z, w, h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) assert.equal(f.receiver[y * w + x], y * w + x + 1, `cell ${x},${y} drains east`);
  // An interior cell next to the east edge carries its whole row except the column on the west edge, which drains out.
  assert.equal(f.cells[3 * w + (w - 2)], w - 2);
  assert.ok(drains(f.receiver));
  // A pit in the middle of a slope.
  const pit = new Float32Array(z);
  pit[3 * w + 5] = 50;
  pit[3 * w + 6] = 50;
  const g = flow(pit, w, h);
  assert.ok(drains(g.receiver));
  // Its lowest neighbour is (7, 4); the pit fills to exactly that height and spills there.
  assert.equal(g.filled[3 * w + 5], z[4 * w + 7]);
  assert.equal(g.filled[3 * w + 6], z[4 * w + 7]);
  let total = 0;
  for (let c = 0; c < w * h; c++) if (g.receiver[c] === -1) total += g.cells[c]!;
  assert.equal(total, w * h, "every cell's water leaves the grid once");
});

test("Water: a valley gathers one river along its floor, and tributaries end where they join", () => {
  // A V-shaped valley along x = 10, falling to the south, with a side valley entering from the east at y = 20.
  const [w, h] = [21, 40];
  const z = new Float32Array(w * h).map((_, c) => {
    const [x, y] = [c % w, Math.floor(c / w)];
    const main = Math.abs(x - 10) * 20 + (h - y) * 5;
    const side = x > 10 && y < 20 ? Math.abs(y - (20 - (x - 10))) * 15 + (h - y) * 5 + (x - 10) * 2 : Infinity;
    return Math.min(main, side) + noise(c, 9) * 0.1;
  });
  const f = flow(z, w, h);
  const lines = rivers(f, 25);
  const longest = lines.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
  const xs = longest.cells.slice(5).map((c) => c % w);
  assert.ok(xs.every((x) => x === 10), `the main river keeps to the floor: ${xs.join(",")}`);
  for (const l of lines) if (l !== longest) assert.equal(l.joins, true, "every other line ends in a river");
});

test("Saddle: the crossing between two basins, where both sides fall far enough", () => {
  // z = x² − y² around (20, 15), on a 41 × 31 grid: the saddle is the centre.
  const [w, h] = [41, 31];
  const z = new Float32Array(w * h).map((_, c) => 1000 + ((c % w) - 20) ** 2 - (Math.floor(c / w) - 15) ** 2);
  const disk: number[] = [];
  for (let c = 0; c < w * h; c++) if (((c % w) - 20) ** 2 + (Math.floor(c / w) - 15) ** 2 <= 14 ** 2) disk.push(c);
  const s = saddles(z, w, disk, 50);
  assert.equal(s[0]!.cell, 15 * w + 20);
  assert.equal(s[0]!.height, 1000);
  assert.equal(saddles(z, w, disk, 500).length, 0, "both basins are only 196 m deep");
});

test("Local relief and simplification", () => {
  const [w, h, r] = [17, 9, 3];
  const z = new Float32Array(w * h).map((_, i) => Math.round(noise(i, 4) * 1000));
  const fast = localRelief(z, w, h, r);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let [lo, hi] = [Infinity, -Infinity];
      for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++)
        for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) [lo, hi] = [Math.min(lo, z[j * w + i]!), Math.max(hi, z[j * w + i]!)];
      assert.equal(fast[y * w + x], hi - lo);
    }
  assert.deepEqual(simplify([[0, 0, 1], [1, 0.01, 2], [2, 0, 3], [3, 5, 4]], 0.5), [[0, 0, 1], [2, 0, 3], [3, 5, 4]]);
});

/** A small invented stage: a ridge with a notch between two valleys, on a mosaic near 7 E, 45 N. */
function inventedStage(): { cfg: StageConfig; m: Mosaic; start: { lon: number; lat: number } } {
  const step = 1 / 1200;
  const [width, height] = [360, 240];
  const [west, north] = [6.9, 45.1];
  const z = new Float32Array(width * height).map((_, c) => {
    const [x, y] = [(c % width) / width, Math.floor(c / width) / height];
    const ridge = 2000 - 1600 * Math.abs(x - 0.5) * 2;
    const notch = 300 * Math.exp(-((y - 0.5) ** 2) / 0.01);
    return ridge - notch + 200 * y + noise(c, 5) * 4;
  });
  const water = new Uint8Array(width * height);
  for (let c = 0; c < water.length; c++) if (c % width < 20 && Math.floor(c / width) > 200) water[c] = 2;
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -4000, east: 4000, south: -2250, north: 2250, cell: 50 },
    water: { west: -9000, east: 9000, south: -6000, north: 6000, cell: 100, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    saddle: { start: "invented", radius: 3000, minDepth: 50 },
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  return { cfg, m: { width, height, west, north, step, z, water }, start: { lon: 7.05, lat: 45.0 } };
}

test("Build: the same heights give the same relief, rivers and record, and the saddle is found in the notch", () => {
  const { cfg, m, start } = inventedStage();
  const a = buildFrom(cfg, m, start);
  const b = buildFrom(cfg, m, start);
  const hashes = (x: typeof a) => Object.entries(x.outputs).map(([k, v]) => `${k} ${createHash("sha256").update(v).digest("hex")}`);
  assert.deepEqual(hashes(a), hashes(b));
  const strip = (r: Record<string, unknown>) => JSON.stringify({ ...r, measured: undefined });
  assert.equal(strip(a.record), strip(b.record));
  const saddle = (a.record.saddle as { found: { lon: number; lat: number; height: number } }).found;
  // The notch lies on the ridge line (x = 0.5 of the mosaic: 7.05 E) at mid-height (45.0 N).
  assert.ok(Math.abs(saddle.lon - 7.05) < 0.01 && Math.abs(saddle.lat - 45.0) < 0.01, JSON.stringify(saddle));
});

test("Build: a stage without a saddle and with a sea; no river is drawn across the sea, and the stage carries its shots", () => {
  const { cfg, m } = inventedStage();
  // The southern third is sea at height 0, as the water body mask and the heights have it.
  const water = new Uint8Array(m.water);
  const z = new Float32Array(m.z);
  for (let c = 0; c < z.length; c++) if (Math.floor(c / m.width) > 130) [z[c], water[c]] = [0, 1];
  const { saddle: _none, ...rest } = cfg;
  const coast: StageConfig = { ...rest, shots: { stage: { x: 0, y: 0, width: 8000 } } };
  const built = buildFrom(coast, { ...m, z, water });
  assert.equal(built.record.saddle, undefined);
  const stage = JSON.parse(built.outputs["stage.json"] as string) as { saddle: unknown; shots: unknown; projection: StageConfig["projection"] };
  assert.equal(stage.saddle, null);
  assert.deepEqual(stage.shots, coast.shots);
  const relief = built.outputs["relief.bin"] as Uint8Array;
  let sea = 0;
  for (let c = 0; c < relief.length / 4; c++) if (relief[4 * c + 2]! & 4) sea++;
  assert.ok(sea > 0, "no sea cell on the stage");
  // Every river vertex lies north of the shore: mosaic row 130 of 240, from 45.1 N down in steps of 1/1200 degree.
  const shoreLat = 45.1 - 131 / 1200;
  const [, shoreY] = forward(stage.projection, 7.05, shoreLat);
  const lines = (JSON.parse(built.outputs["rivers.json"] as string) as { lines: { points: [number, number][] }[] }).lines;
  assert.ok(lines.length > 0);
  for (const l of lines) for (const q of l.points) assert.ok(q[1] > shoreY - 150, `a river vertex lies in the sea: ${q}`);
});

test("Build: only the lakes a stage lists stay water, a list that misses its lake is refused, and the stage carries how it is drawn", () => {
  const { cfg, m } = inventedStage();
  const { saddle: _none, ...rest } = cfg;
  // Two lakes on the stage, round 7.02 E and 7.08 E.
  const water = new Uint8Array(m.water.length);
  const col = (lon: number) => Math.round((lon - m.west) / m.step);
  const row = Math.round((m.north - 45.0) / m.step);
  for (const lon of [7.02, 7.08]) for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) water[(row + j) * m.width + col(lon) + i] = 2;
  const land = { ...m, water };
  const flags = (b: { outputs: Record<string, Uint8Array | string> }) => (b.outputs["relief.bin"] as Uint8Array).filter((_, i) => i % 4 === 2).reduce((n, v) => n + (v & 1), 0);
  const all = buildFrom(rest, land);
  const one = buildFrom({ ...rest, lakes: [{ name: "der eine", lon: 7.02, lat: 45.0 }], drawn: { rivers: 3, lakes: true, why: "test" } }, land);
  assert.ok(flags(one) > 0 && Math.abs(flags(one) / flags(all) - 0.5) < 0.1, `${flags(one)} of ${flags(all)}`);
  assert.deepEqual((one.record.lakes as { list: { water?: string }[] }).list.map((l) => l.water).sort(), ["der eine", undefined]);
  assert.deepEqual((JSON.parse(one.outputs["stage.json"] as string) as { drawn: unknown }).drawn, { rivers: 3, lakes: true });
  assert.equal((JSON.parse(all.outputs["stage.json"] as string) as { drawn?: unknown }).drawn, undefined);
  assert.throws(() => buildFrom({ ...rest, lakes: [{ name: "keiner", lon: 7.05, lat: 45.0 }] }, land), /has no lake/);
});

test("Build: water from tiles of its own, and marks carried onto the stage at their projected place, without their reasons", () => {
  const { cfg, m } = inventedStage();
  const { saddle: _none, ...rest } = cfg;
  const marks: StageConfig["marks"] = [{ id: "ford", label: "gerechnet", lon: 7.06, lat: 45.01, grade: "reckoned", why: "invented for the test" }];
  const plain = buildFrom(rest, m);
  // The same heights given a second time as the water's own tiles: the same rivers.
  const own = buildFrom({ ...rest, marks }, m, undefined, { ...m, z: new Float32Array(m.z) });
  assert.equal(own.outputs["rivers.json"], plain.outputs["rivers.json"]);
  // Other heights for the water alone: other rivers, the same relief.
  const tilted = buildFrom(rest, m, undefined, { ...m, z: m.z.map((v, c) => v + 3000 * ((c % m.width) / m.width)) });
  assert.notEqual(tilted.outputs["rivers.json"], plain.outputs["rivers.json"]);
  assert.deepEqual(tilted.outputs["relief.bin"], plain.outputs["relief.bin"]);
  const stage = JSON.parse(own.outputs["stage.json"] as string) as { marks: { id: string; label: string; grade: string; x: number; y: number; why?: string }[] };
  const [x, y] = forward(rest.projection, 7.06, 45.01);
  assert.deepEqual(stage.marks, [{ id: "ford", label: "gerechnet", grade: "reckoned", x: Math.round(x), y: Math.round(y) }]);
  assert.equal((JSON.parse(plain.outputs["stage.json"] as string) as { marks?: unknown }).marks, undefined);
});

test("Places: a site file from the gazetteer's table; a name is certain only where a fact identifies the entity with that site", () => {
  // An invented table in the shape of Pleiades' places.csv: a quoted field with a comma, a doubled quote and a line break.
  const table = '\ufefftitle,description,id,representative_latitude,representative_longitude,location_precision\r\n' +
    'Portus Fictus,"A harbour, ""invented""\nfor the test",111,45.01,7.06,precise\r\n' +
    'Nusquam,nowhere,222,,,rough\r\n';
  assert.deepEqual(parseCsv(table)[1], ["Portus Fictus", 'A harbour, "invented"\nfor the test', "111", "45.01", "7.06", "precise"]);
  const files = sitesFrom({ sites: { harbour: { pleiades: "111" } } }, table, "CC BY 3.0");
  assert.deepEqual(JSON.parse(files.harbour!), { name: "Portus Fictus", point: [7.06, 45.01], from: { gazetteer: "pleiades", id: "111", url: "https://pleiades.stoa.org/places/111", licence: "CC BY 3.0", precision: "precise" } });
  assert.throws(() => sitesFrom({ sites: { x: { pleiades: "222" } } }, table, "CC BY 3.0"), /has no point/);
  assert.throws(() => sitesFrom({ sites: { x: { pleiades: "333" } } }, table, "CC BY 3.0"), /not in the table/);

  const root = temp();
  mkdirSync(join(root, "data", "sites"), { recursive: true });
  mkdirSync(join(root, "content", "entities"), { recursive: true });
  writeFileSync(join(root, "data", "sites", "harbour.json"), files.harbour!);
  const entity = (id: string, identified_as?: unknown) => writeFileSync(join(root, "content", "entities", `${id}.json`), JSON.stringify({ kind: "place", name: id, identified_as }));
  entity("proved", [{ site: "harbour", fact: "someone-says-so", sure: "certain" }]);
  entity("likely", [{ site: "harbour", fact: "someone-says-so", sure: "likely" }]);
  entity("elsewhere", [{ site: "other", fact: "someone-says-so", sure: "certain" }]);
  entity("bare");
  writeFileSync(join(root, "content", "entities", "man.json"), JSON.stringify({ kind: "person", name: "a man" }));
  const { cfg, m } = inventedStage();
  const { saddle: _none, ...rest } = cfg;
  const of = (entity?: string) => placesOf(root, { ...rest, places: [{ site: "harbour", entity, label: "Hafen" }] });
  assert.deepEqual(["proved", "likely", "elsewhere", "bare", undefined].map((e) => of(e)[0]!.grade), ["certain", "gazetteer", "gazetteer", "gazetteer", "gazetteer"]);
  assert.deepEqual(of("proved")[0], { id: "harbour", label: "Hafen", grade: "certain", lon: 7.06, lat: 45.01, from: "pleiades 111" });
  assert.throws(() => of("man"), /not a place/);
  assert.throws(() => of("nobody"), /no entity/);
  assert.throws(() => placesOf(root, { ...rest, places: [{ site: "nowhere", label: "X" }] }), /no site/);
  // The build carries the names onto the stage at their projected place.
  const stage = JSON.parse(buildFrom(rest, m, undefined, m, of("bare")).outputs["stage.json"] as string) as { places: unknown[] };
  const [x, y] = forward(rest.projection, 7.06, 45.01);
  assert.deepEqual(stage.places, [{ id: "harbour", label: "Hafen", grade: "gazetteer", x: Math.round(x), y: Math.round(y) }]);
});

test("Up the river: the largest river from its mouth, across a gap, past a tributary; a distance beyond its end is refused", () => {
  // Drawn downstream. The main river in two pieces with a gap of 1 km (a dammed reach), a tributary that joins at the
  // lower piece's head with the main river's land on its last vertex, and a far river that is smaller.
  const lower = { points: [[0, 10000], [0, 5000], [0, 0]] as [number, number][], km2: [900, 950, 1000] };
  const upper = { points: [[3000, 20000], [0, 20000], [0, 11000]] as [number, number][], km2: [500, 600, 880] };
  const tributary = { points: [[8000, 10000], [0, 10000]] as [number, number][], km2: [100, 900] };
  const far = { points: [[50000, 0], [50000, 9000]] as [number, number][], km2: [10, 300] };
  // One line given upstream first: its direction is read from the land above.
  const stem = mainStem({ lines: [far, tributary, { points: [...upper.points].reverse(), km2: [...upper.km2].reverse() }, lower] });
  assert.deepEqual([stem[0]!.x, stem[0]!.y, stem[0]!.km2], [0, 0, 1000]);
  assert.equal(stem[stem.length - 1]!.from, 23000);
  assert.deepEqual(pointAt(stem, 2500), { x: 0, y: 2500, km2: 1000 });
  // In the gap: on the straight line between the pieces.
  assert.deepEqual(pointAt(stem, 10500), { x: 0, y: 10500, km2: 900 });
  assert.deepEqual(pointAt(stem, 21500), { x: 1500, y: 20000, km2: 600 });
  assert.throws(() => pointAt(stem, 23001), /23\.0 km long/);
  // A gap wider than the join ends the river there.
  assert.equal(mainStem({ lines: [lower, upper] }, 500).at(-1)!.from, 10000);
});

test("Stills: a stage's own shot, with a sea, gives the same bytes in two runs; its marks and names are drawn; the saddle has shots of its own", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const { cfg, m, start } = inventedStage();
  const water = new Uint8Array(m.water);
  const z = new Float32Array(m.z);
  for (let c = 0; c < z.length; c++) if (Math.floor(c / m.width) > 130) [z[c], water[c]] = [0, 1];
  const { saddle: _none, ...rest } = cfg;
  const sea = { ...m, z, water };
  const own = { ...rest, shots: { coast: { x: 0, y: 0, width: 6000 } } };
  const dir = temp();
  const stage = (id: string, built: { outputs: Record<string, string | Uint8Array> }) => {
    mkdirSync(join(dir, "data", "cache", "map", id), { recursive: true });
    for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(dir, "data", "cache", "map", id, k), v);
  };
  stage("bare", buildFrom(own, sea));
  stage("marked", buildFrom({ ...own, marks: [{ id: "ford", label: "gerechnet", lon: 7.05, lat: 45.0, grade: "reckoned", why: "invented for the test" }] }, sea));
  stage("named", buildFrom(own, sea, undefined, sea, [{ id: "harbour", label: "Hafen", grade: "gazetteer", lon: 7.05, lat: 45.0 }]));
  stage("ridge", buildFrom(cfg, m, start));
  const site = sceneSite(dir, "/web/still.ts", ROOT);
  const still = async (id: string, out: string, shots: string) => (await drawInChrome(site, join(dir, out), `stage=${id}&shots=${shots}&w=640&h=360`)).map((l) => l.split(" ") as [string, string]);
  const [a, b, mark, name, pass, none] = await Promise.all([still("bare", "a", "coast"), still("bare", "b", "coast"), still("marked", "c", "coast"), still("named", "d", "coast"), still("ridge", "e", "stage,pass"), still("bare", "f", "pass").then(() => "", (e: Error) => e.message)]);
  assert.deepEqual(a, b);
  assert.equal(a[0]![0], "coast-blocks.png");
  assert.equal(new Set([a, mark, name].map((x) => x[0]![1])).size, 3, "a mark and a name are drawn");
  assert.deepEqual(pass.map((x) => x[0]), ["stage-blocks.png", "pass-blocks.png"]);
  assert.match(none, /no shot "pass": coast/);
});

function hasChrome(): boolean {
  try {
    return existsSync(chromePath());
  } catch {
    return false;
  }
}
