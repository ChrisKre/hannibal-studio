/** An invented project for the studio's tests: the real code, a small built stage, a scene on it. */
import { copyFileSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildFrom, type StageConfig } from "../src/map/build.ts";
import { chromePath } from "../src/map/stills.ts";
import type { SceneFile, Script } from "../src/scene/model.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const script: Script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein zwei drei vier – fünf sechs.", see: "Marks appear" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf dreizehn.", see: "Marks fall" },
  ],
};
export const sceneFile: SceneFile = {
  format: 1,
  title: "Erfunden",
  script: "s",
  stage: "test",
  timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [
    { at: "eins", look: [-5000, 0], width_km: 4 },
    { at: "zwei", seconds: 2, look: [5000, 0], width_km: 16 },
  ],
  groups: [{ id: "g", element: "counter.column", side: "carthage", count: 3, basis: "invented", keys: [{ at: "eins", line: [[-3000, 0], [-1000, 0]], alpha: 1 }, { at: "zwei", seconds: 2, line: [[-2900, 0], [-900, 0]] }] }],
  texts: [{ text: "Tag 9", kind: "counter", from: "eins +0.5", to: "zwei.end", screen: [0.1, 0.1], without_fact: "label" }],
};

/** A project folder with the real code (src/ linked), an invented built stage, a scene on it, one on a stage not built and one broken file. */
export function inventedProject(made: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), "studio-editor-"));
  made.push(dir);
  for (const d of ["src", "node_modules"]) symlinkSync(join(ROOT, d), join(dir, d), "junction");
  mkdirSync(join(dir, "data"));
  for (const f of ["block-style.json", "battle-tempo.json", "series.json", "city-plans.json", "growth.json"]) copyFileSync(join(ROOT, "data", f), join(dir, "data", f));
  const step = 1 / 1200;
  const [width, height] = [360, 240];
  const z = new Float32Array(width * height).map((_, c) => {
    const [x, y] = [(c % width) / width, Math.floor(c / width) / height];
    return 2000 - 1600 * Math.abs(x - 0.5) * 2 - 300 * Math.exp(-((y - 0.5) ** 2) / 0.01) + 200 * y;
  });
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -6000, east: 6000, south: -3375, north: 3375, cell: 50 },
    water: { west: -9000, east: 9000, south: -6000, north: 6000, cell: 100, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    saddle: { start: "invented", radius: 3000, minDepth: 50 },
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  const built = buildFrom(cfg, { width, height, west: 6.9, north: 45.1, step, z, water: new Uint8Array(width * height) }, { lon: 7.05, lat: 45.0 });
  const mapDir = join(dir, "data", "cache", "map", "test");
  mkdirSync(mapDir, { recursive: true });
  for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(mapDir, k), v);
  for (const sub of ["content/scenes", "content/scripts", "data/map"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(sceneFile));
  writeFileSync(join(dir, "content", "scenes", "elsewhere.json"), JSON.stringify({ ...sceneFile, title: "Anderswo", stage: "other" }));
  writeFileSync(join(dir, "content", "scenes", "broken.json"), "{ not json");
  return dir;
}

export function hasChrome(): boolean {
  try {
    chromePath();
    return true;
  } catch {
    return false;
  }
}
