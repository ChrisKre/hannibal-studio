/** node stage.ts TILE.tif MASK.tif: a piece of the plain west of the Ticinus as a stage of the studio (data/cache only). Where the fight was nobody knows: the place is chosen. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { buildFrom, mosaic, type StageConfig } from "../../../src/map/build.ts";
const [dem, wbm] = process.argv.slice(2).map((f) => readFileSync(f)) as [Buffer, Buffer], ROOT = new URL("../../../", import.meta.url).pathname;
const cfg: StageConfig = {
  projection: { lon0: 8.72, lat0: 45.24, k0: 1 } as StageConfig["projection"],
  stage: { west: -8000, east: 8000, south: -4500, north: 4500, cell: 20 },
  water: { west: -12000, east: 12000, south: -9000, north: 9000, cell: 120, riverKm2: 400, plain: { radius: 1200, relief: 60, km2: 3000 } },
  tiles: [], lakes: [], relief: { azimuth: 315, altitude: 45, flat: 160, top: 2500, fine: true },
};
const m = mosaic([{ dem, wbm }]);
// Houses and rows of trees stand in the heights as bumps; the plain is smoothed over 9 pixels, so that only the lie of the land stays.
const R = 4, tmp = new Float32Array(m.z.length), W = m.width;
for (const [a, b, dx, dy] of [[m.z, tmp, 1, 0], [tmp, m.z, 0, 1]] as const) for (let y = 0; y < m.height; y++) for (let x = 0; x < W; x++) { const v: number[] = []; for (let k = -R; k <= R; k++) { const X = Math.min(W - 1, Math.max(0, x + k * dx)), Y = Math.min(m.height - 1, Math.max(0, y + k * dy)); v.push(a[Y * W + X]!); } v.sort((p, q) => p - q); b[y * W + x] = (v[2]! + v[3]! + v[4]!) / 3; }
m.water.fill(0);
const out = `${ROOT}data/cache/map/ticino/`; mkdirSync(out, { recursive: true });
for (const [k, v] of Object.entries(buildFrom(cfg, m).outputs)) writeFileSync(out + k, v as Uint8Array);
console.log("built", out);
