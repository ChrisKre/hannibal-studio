/** Built-up land that grows (src/map/growth.ts): reading a window of a large file, and the blocks made of it. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateSync } from "node:zlib";
import type { StageConfig } from "../src/map/build.ts";
import { type GrowthConfig, growthOf, readWindow } from "../src/map/growth.ts";
import { inverse } from "../src/map/projection.ts";

/** A tiled GeoTIFF of 16-bit numbers, 32 by 32 pixels in four tiles; pixel (x, y) holds x + 100 y. Its corner is at 9 E, 49 N, a pixel 0.001 degrees. */
function tiff(): Buffer {
  const tiles = [0, 1, 2, 3].map((k) => {
    const b = Buffer.alloc(512);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) b.writeUInt16LE((k % 2) * 16 + c + 100 * (Math.floor(k / 2) * 16 + r), (r * 16 + c) * 2);
    return deflateSync(b);
  });
  const doubles = (v: number[]) => Buffer.concat(v.map((d) => { const b = Buffer.alloc(8); b.writeDoubleLE(d); return b; }));
  const longs = (v: number[]) => Buffer.concat(v.map((d) => { const b = Buffer.alloc(4); b.writeUInt32LE(d); return b; }));
  const start = 8 + 2 + 10 * 12 + 4;
  let at = start;
  const offsets = tiles.map((t) => { const o = at; at += t.length; return o; });
  const extra = [longs(offsets), longs(tiles.map((t) => t.length)), doubles([0.001, 0.001, 0]), doubles([0, 0, 0, 9, 49, 0])];
  const where = extra.map((e) => { const o = at; at += e.length; return o; });
  const tags: [number, number, number, number][] = [[256, 3, 1, 32], [257, 3, 1, 32], [258, 3, 1, 16], [259, 3, 1, 8], [322, 3, 1, 16], [323, 3, 1, 16], [324, 4, 4, where[0]!], [325, 4, 4, where[1]!], [33550, 12, 3, where[2]!], [33922, 12, 6, where[3]!]];
  const head = Buffer.alloc(start);
  head.write("II", 0, "latin1");
  head.writeUInt16LE(42, 2);
  head.writeUInt32LE(8, 4);
  head.writeUInt16LE(tags.length, 8);
  tags.forEach(([id, type, n, v], i) => (head.writeUInt16LE(id, 10 + i * 12), head.writeUInt16LE(type, 12 + i * 12), head.writeUInt32LE(n, 14 + i * 12), head.writeUInt32LE(v, 18 + i * 12)));
  return Buffer.concat([head, ...tiles, ...extra]);
}

test("Growth: a window across four tiles is read by ranges alone, each pixel in its place", async () => {
  const file = tiff();
  const w = await readWindow(async (from, bytes) => file.subarray(from, from + bytes), [9.0142, 48.9802, 9.0178, 48.9858]);
  assert.deepEqual([w.w, w.h], [4, 6]);
  assert.equal(w.data[0], 14 + 100 * 14);
  assert.equal(w.data[5 * 4 + 3], 17 + 100 * 19);
  assert.ok(Math.abs(w.west - 9.014) < 1e-9 && Math.abs(w.north - 48.986) < 1e-9);
});

test("Growth: the blocks add up to the data, follow the figures before it, and never vanish again", () => {
  const projection = { kind: "transverse mercator, WGS 84", lon0: 9, lat0: 49, k0: 1 } as StageConfig["projection"];
  const stage = { projection, stage: { west: -4000, east: 4000, south: -4000, north: 4000, cell: 20 } } as StageConfig;
  const c = { data: { url: "", years: [1975, 2020] }, hectares: 2, cell: 400, first: 1000, periods: [1850, 1900, 1975], like: ["town"], places: [{ id: "town", at: [9, 49], joins: 1220, hectares: [10, 30, 60] }] } as unknown as GrowthConfig;
  const [west] = inverse(projection, -4000, 0);
  const [, north] = inverse(projection, 0, 4000);
  // 80 by 80 pixels of about 100 m, each with a fifth, later a quarter of its hectare built on.
  const window = (v: number) => ({ west, north, dx: (2 * (9 - west)) / 80, dy: (2 * (north - 49)) / 80, w: 80, h: 80, data: new Uint16Array(6400).fill(v) });
  const g = growthOf(stage, c, [window(2000), window(2500)]);
  const by = (year: number) => g.blocks.filter((b) => b[2] <= year).length;
  const near = (n: number, want: number, off: number) => assert.ok(Math.abs(n - want) <= off, `${n} instead of about ${want}`);
  near(by(1975), 640, 30);
  near(by(2020), 800, 30);
  near(by(1850), by(1975) * 0.1, 2);
  near(by(1900), by(1975) * 0.4, 2);
  const far = (from: number, to: number) => { const l = g.blocks.filter((b) => b[2] > from && b[2] <= to).map((b) => Math.hypot(b[0], b[1])); return l.reduce((a, b) => a + b, 0) / l.length; };
  assert.ok(far(0, 1850) < far(1850, 1900) && far(1850, 1900) < far(1900, 1975), "the oldest stands nearest the middle");
  assert.deepEqual(growthOf(stage, c, [window(2000), window(2500)]), g);
});
