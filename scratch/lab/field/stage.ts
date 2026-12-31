/**
 * node stage.ts TILES [NAME...]: the grounds of the battle map workshop as stages of the studio (data/cache/map only, outside git).
 * TILES holds the Copernicus tiles as N45_00_E003_DEM.tif and N45_00_E003_WBM.tif. Bibracte is the Caesar series' own stage, built from its own choices.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { buildFrom, mosaic, type StageConfig } from "../../../src/map/build.ts";
const ROOT = new URL("../../../", import.meta.url).pathname, [tiles, ...only] = process.argv.slice(2) as [string, ...string[]];
const own = JSON.parse(readFileSync(`${ROOT}series/caesar/data/map/battlefield.json`, "utf8")) as StageConfig;
/** `lon`, `lat`: the middle. Which of these places is known and which is an example stands in docs/lab/battle-map.md. */
const PLACES: Record<string, { lon: number; lat: number; tiles: string[]; km2: number; top: number }> = {
  gergovia: { lon: 3.130, lat: 45.702, tiles: ["N45_00_E003"], km2: 900, top: 900 },
  baecula: { lon: -3.085, lat: 37.995, tiles: ["N37_00_W004", "N38_00_W004", "N37_00_W003", "N38_00_W003"], km2: 900, top: 1000 },
  ilipa: { lon: -5.965, lat: 37.535, tiles: ["N37_00_W006", "N37_00_W007"], km2: 3000, top: 320 },
  metaurus: { lon: 13.17, lat: 43.67, tiles: ["N43_00_E013"], km2: 200, top: 400 },
};
const file = (t: string) => ({ dem: readFileSync(`${tiles}/${t}_DEM.tif`), wbm: readFileSync(`${tiles}/${t}_WBM.tif`) });
for (const [name, p] of Object.entries(PLACES).concat([["battlefield", { lon: 0, lat: 0, tiles: ["N46_00_E003", "N46_00_E004"], km2: 500, top: 700 }]])) {
  if (only.length && !only.includes(name)) continue;
  const near = { west: -9000, east: 9000, south: -6000, north: 6000, cell: 60, riverKm2: p.km2, plain: { radius: 600, relief: 30, km2: p.km2 } };
  const cfg: StageConfig = { ...(name === "battlefield" ? own : { projection: { lon0: p.lon, lat0: p.lat, k0: 1 } as StageConfig["projection"], stage: { west: -8000, east: 8000, south: -4500, north: 4500, cell: 10 }, relief: { azimuth: 315, altitude: 45, flat: 160, top: p.top, fine: true } }), water: near, tiles: [], lakes: [] } as StageConfig;
  const m = mosaic(p.tiles.map(file)); const out = `${ROOT}data/cache/map/${name}/`; mkdirSync(out, { recursive: true });
  // Houses and rows of trees stand in the heights as bumps; a median over 5 pixels each way takes the single ones out.
  if (name !== "battlefield") { const W = m.width, a = m.z.slice(), v = new Float32Array(5); for (const [s, d, dx, dy] of [[a, m.z, 1, 0], [m.z, a, 0, 1], [a, m.z, 1, 0], [m.z, a, 0, 1]] as const) for (let y = 0; y < m.height; y++) for (let x = 0; x < W; x++) { for (let k = -2; k <= 2; k++) v[k + 2] = s[Math.min(m.height - 1, Math.max(0, y + k * dy)) * W + Math.min(W - 1, Math.max(0, x + k * dx))]!; v.sort(); d[y * W + x] = v[2]!; } m.z.set(a); }
  m.water.fill(0);
  for (const [k, v] of Object.entries(buildFrom(cfg, m).outputs)) writeFileSync(out + k, v as Uint8Array);
  console.log("built", name);
}
