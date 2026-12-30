/** An invented stage, built as the real ones are, into a temporary project: for the tests that draw films. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildFrom, type StageConfig } from "../src/map/build.ts";

/** `cell`: metres a cell; above 100 the studio draws it as a campaign map. */
export function inventedStage(dir: string, name: string, cell = 50): void {
  const [width, height] = [360, 240];
  const z = new Float32Array(width * height).map((_, c) => 800 + 600 * Math.sin((c % width) / 30) * Math.cos(Math.floor(c / width) / 25));
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -6000, east: 6000, south: -3375, north: 3375, cell },
    water: { west: -9000, east: 9000, south: -6000, north: 6000, cell: 100, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  const built = buildFrom(cfg, { width, height, west: 6.9, north: 45.1, step: 1 / 1200, z, water: new Uint8Array(width * height) }, { lon: 7.05, lat: 45.0 });
  const mapDir = join(dir, "data", "cache", "map", name);
  mkdirSync(mapDir, { recursive: true });
  for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(mapDir, k), v);
}
