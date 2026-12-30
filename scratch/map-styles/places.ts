/**
 * The places of Germany for the first episode, by the ending of their names.
 * node places.ts DIVISIONS.parquet RIVERS_DIR GRID_DIR      (Overture Maps, divisions, type=division; Natural Earth 1:10m rivers as GeoJSON)
 * Writes GRID_DIR/places.json, in the kilometres of grid.json: x from the west, y from the north.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { DuckDBInstance } from "@duckdb/node-api";
import { cell } from "./common.js";

const require = createRequire(import.meta.url);
const [parquet, rivers, dir] = process.argv.slice(2) as [string, string, string];
const grid = JSON.parse(readFileSync(join(dir, "grid.json"), "utf8")) as { x0: number; y1: number; w: number; h: number };
const round = (v: number) => Math.round(v * 100) / 100;

const db = await (await DuckDBInstance.create()).connect();
const rows = (await db.runAndReadAll(`select names.primary, (bbox.xmin + bbox.xmax) / 2, (bbox.ymin + bbox.ymax) / 2, coalesce(class, ''), coalesce(population, 0)
  from read_parquet('${parquet}') where country = 'DE' and subtype = 'locality' and names.primary is not null order by id`)).getRows() as [string, number, number, string, number][];

/** 1: -ow, 2: -itz, 3: -ingen, 4: -heim, 0: any other. */
const group = (n: string) => (n.endsWith("ow") ? 1 : n.endsWith("itz") ? 2 : n.endsWith("ingen") ? 3 : n.endsWith("heim") ? 4 : 0);
const places = rows.map(([n, lon, lat, c, p]) => { const [x, y] = cell(grid, lon, lat) as [number, number]; return [n, round(x), round(y), group(n), c === "city" ? 4 : c === "town" ? 3 : c === "village" ? 2 : 1, Number(p)]; });

const world = require("world-atlas/countries-10m.json");
const germany = require("topojson-client").feature(world, world.objects.countries).features.find((f: { id: string }) => f.id === "276");
const line = (r: [number, number][]) => r.map(([lon, lat]) => cell(grid, lon, lat).map(round));
const outline = germany.geometry.coordinates.flat().map(line);
const water: unknown[] = [];
for (const f of ["ne_10m_rivers_lake_centerlines.geojson", "ne_10m_rivers_europe.geojson"]) for (const { geometry: g } of JSON.parse(readFileSync(join(rivers, f), "utf8")).features) {
  if (!g) continue;
  for (const l of g.type === "LineString" ? [g.coordinates] : g.coordinates) { const q = line(l); if (q.some(([x, y]) => x! > -50 && x! < grid.w + 50 && y! > -50 && y! < grid.h + 50)) water.push(q); }
}
writeFileSync(join(dir, "places.json"), JSON.stringify({ places, outline, rivers: water }));

const lit = rows.filter((r) => group(r[0]) === 1 || group(r[0]) === 2), east = (a: typeof rows) => ((a.filter((r) => r[1] > 11).length / a.length) * 100).toFixed(1);
console.log(`${rows.length} places, ${lit.length} in -ow or -itz; east of 11 degrees: ${east(lit)} % of them, ${east(rows)} % of all`, [1, 2, 3, 4].map((g) => places.filter((p) => p[3] === g).length), `${water.length} rivers`);
