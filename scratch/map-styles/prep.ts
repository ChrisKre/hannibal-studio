/**
 * Census CSVs (1 km grid, Destatis) to one small binary the page can read.
 * node prep.ts POPULATION.csv AGE.csv OUTDIR      (outline: Natural Earth 1:10m, public domain, from the package world-atlas)
 * grid.bin: people per cell (Uint16), then mean age x 100 (Uint16, 0 = nobody lives there), rows from north to south,
 * then 1 for each cell inside Germany (Uint8), because 40 % of the land has no inhabitant.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { cell } from "./common.js";

const require = createRequire(import.meta.url);

const [popFile, ageFile, out] = process.argv.slice(2) as [string, string, string];

/** Rows as [x km, y km, value]; finds the columns by name, reads decimal commas, skips cells without a number. */
function read(file: string, value: RegExp): [number, number, number][] {
  const lines = readFileSync(file, "latin1").split(/\r?\n/);
  const head = lines[0]!.split(";");
  const cx = head.findIndex((h) => /x_mp/i.test(h));
  const cy = head.findIndex((h) => /y_mp/i.test(h));
  const cv = head.findIndex((h) => value.test(h));
  if (cx < 0 || cy < 0 || cv < 0) throw new Error(`${file}: columns not found in ${lines[0]}`);
  const rows: [number, number, number][] = [];
  let skipped = 0;
  for (const line of lines.slice(1)) {
    if (!line) continue;
    const c = line.split(";");
    const v = Number(c[cv]!.replace(",", "."));
    if (!c[cv] || !Number.isFinite(v)) skipped++;
    else rows.push([Math.floor(Number(c[cx]) / 1000), Math.floor(Number(c[cy]) / 1000), v]);
  }
  console.log(`${file}: ${rows.length} cells, ${skipped} without a number`);
  return rows;
}

const pop = read(popFile, /einwohner/i);
const age = read(ageFile, /durchschnittsalter/i);
let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
for (const [x, y] of pop) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const w = x1 - x0 + 1, h = y1 - y0 + 1;
const P = new Uint16Array(w * h), A = new Uint16Array(w * h);
let people = 0, withAge = 0, years = 0;
for (const [x, y, v] of pop) { P[(y1 - y) * w + x - x0] = v; people += v; }
for (const [x, y, v] of age) {
  if (x < x0 || x > x1 || y < y0 || y > y1) continue;
  const i = (y1 - y) * w + x - x0;
  A[i] = Math.round(v * 100);
  withAge += P[i]!; years += P[i]! * v;
}
const land = new Uint8Array(w * h);
type Ring = [number, number][];
const world = require("world-atlas/countries-10m.json");
const germany = require("topojson-client").feature(world, world.objects.countries).features.find((f: { id: string }) => f.id === "276");
const rings: Ring[] = germany.geometry.coordinates.flat().map((r: Ring) => r.map(([lon, lat]) => cell({ x0, y1 }, lon, lat)));
for (let j = 0; j < h; j++) {
  // Even-odd rule along the middle of each row.
  const y = j + 0.5, cuts: number[] = [];
  for (const r of rings) for (let i = 1; i < r.length; i++) {
    const [ax, ay] = r[i - 1]!, [bx, by] = r[i]!;
    if (ay > y !== by > y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
  }
  cuts.sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.max(0, Math.round(cuts[i]!)); x < Math.min(w, Math.round(cuts[i + 1]!)); x++) land[j * w + x] = 1;
}
for (let i = 0; i < w * h; i++) if (P[i]) land[i] = 1;
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "grid.bin"), Buffer.concat([Buffer.from(P.buffer), Buffer.from(A.buffer), land]));
const meta = { x0, y1, w, h, land: land.reduce((a, b) => a + b, 0), inhabited: pop.length, people, withAge, meanAge: years / withAge };
writeFileSync(join(out, "grid.json"), JSON.stringify(meta));
console.log(meta);
