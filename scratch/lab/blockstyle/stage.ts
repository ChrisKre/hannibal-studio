/**
 * node stage.ts alps | node stage.ts cannae DEM.tif MASK.tif: grounds for the trials (data/cache only).
 * alps: the studio's own stage of the Alps, without the search for the saddle (its start point comes from OpenStreetMap, which this machine may not ask).
 * cannae: the plain at the Aufidus, tile N41 E016, smoothed. The exact field is argued over; the river has moved since.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { buildFrom, mosaic, type StageConfig } from "../../../src/map/build.ts";
const [which, dem, wbm] = process.argv.slice(2) as [string, string, string], ROOT = new URL("../../../", import.meta.url).pathname;
let cfg: StageConfig, m;
if (which === "alps") {
  cfg = JSON.parse(readFileSync(`${ROOT}data/map/alps.json`, "utf8")); delete (cfg as any).saddle;
  const f = (id: string, k: string) => readFileSync(`${ROOT}data/cache/dem/Copernicus_DSM_COG_10_${id}_${k}.tif`); m = mosaic(cfg.tiles.map((id) => ({ dem: f(id, "DEM"), wbm: f(id, "WBM") })));
} else {
  cfg = { projection: { lon0: 16.15, lat0: 41.31, k0: 1 } as StageConfig["projection"], stage: { west: -8000, east: 8000, south: -4500, north: 4500, cell: 20 }, water: { west: -12000, east: 12000, south: -9000, north: 9000, cell: 60, riverKm2: 100000, plain: { radius: 1200, relief: 60, km2: 100000 } }, tiles: [], lakes: [], relief: { azimuth: 315, altitude: 45, flat: 160, top: 2500, fine: true } } as any;
  m = mosaic([{ dem: readFileSync(dem), wbm: readFileSync(wbm) }]);
  const R = 4, W = m.width, tmp = new Float32Array(m.z.length);   // houses and rows of trees are bumps in these heights
  for (const [a, b, dx, dy] of [[m.z, tmp, 1, 0], [tmp, m.z, 0, 1]] as const) for (let y = 0; y < m.height; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += a[Math.min(m.height - 1, Math.max(0, y + k * dy)) * W + Math.min(W - 1, Math.max(0, x + k * dx))]!; b[y * W + x] = s / (2 * R + 1); }
  m.water.fill(0);
}
const out = `${ROOT}data/cache/map/${which}/`; mkdirSync(out, { recursive: true });
for (const [k, v] of Object.entries(buildFrom(cfg, m).outputs)) writeFileSync(out + k, v as Uint8Array);
console.log("built", out);
