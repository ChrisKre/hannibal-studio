/**
 * The place names episode: groups the places by ending, finds the line where -ow and -itz stop, prints every number a clip shows.
 *   node places.ts && node names-prep.ts          writes .cache/names.json
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as d3 from "d3";
import { feature } from "topojson-client";

const CACHE = new URL(".cache/", import.meta.url).pathname;
const RIVERS = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";
const rivers: any[] = [];
for (const f of ["ne_10m_rivers_lake_centerlines.geojson", "ne_10m_rivers_europe.geojson"]) {
  if (!existsSync(CACHE + f)) writeFileSync(CACHE + f, Buffer.from(await (await fetch(RIVERS + f)).arrayBuffer()));
  for (const r of JSON.parse(readFileSync(CACHE + f, "utf8")).features) if (["Elbe", "Saale"].includes(r.properties.name)) rivers.push({ name: r.properties.name, geometry: r.geometry });
}
const atlas = JSON.parse(readFileSync(createRequire(import.meta.url).resolve("world-atlas/countries-10m.json"), "utf8"));
const germany = (feature(atlas, atlas.objects.countries) as any).features.find((f: any) => f.id === "276").geometry;

type Place = [string, number, number, string];
const all = JSON.parse(readFileSync(`${CACHE}places.json`, "utf8")) as Place[];
const kind = (n: string) => (/ow$/.test(n) ? 1 : /itz$/.test(n) ? 2 : /(ingen|heim)$/.test(n) ? 3 : 0);
const places = all.map((p) => [...p, kind(p[0])] as [string, number, number, string, number]);
const lit = places.filter((p) => p[4] === 1 || p[4] === 2);
const show: Record<string, unknown> = {};
const say = (k: string, v: unknown) => { show[k] = v; console.log(k, JSON.stringify(v)); };
const pc = (a: number, b: number) => Math.round((1000 * a) / b) / 10;

say("places", places.length);
say("endings", { ow: lit.filter((p) => p[4] === 1).length, itz: lit.filter((p) => p[4] === 2).length, both: lit.length, ingen_heim: places.filter((p) => p[4] === 3).length });
say("east_of_11", { both_percent: pc(lit.filter((p) => p[1] > 11).length, lit.length), all_percent: pc(places.filter((p) => p[1] > 11).length, places.length) });
const west = places.filter((p) => p[4] === 3);
say("ingen_heim_west_of_11", pc(west.filter((p) => p[1] < 11).length, west.length));
say("middle_latitude", { ow: d3.median(lit.filter((p) => p[4] === 1), (p) => p[2]), itz: d3.median(lit.filter((p) => p[4] === 2), (p) => p[2]) });

// The line: on every parallel, coming from the east, the first spot round which fewer than SHARE of the places end so.
// Near places count more (a bell curve of KM), so one odd village does not bend it.
const SHARE = 0.03, KM = 15;
const near = d3.group(places, (p) => Math.floor(p[2] * 4));
const share = (lon: number, lat: number) => {
  let a = 0, b = 0;
  for (let r = -2; r <= 2; r++) for (const p of near.get(Math.floor(lat * 4) + r) ?? []) {
    const dy = (p[2] - lat) * 111.2, dx = (p[1] - lon) * 111.2 * Math.cos((lat * Math.PI) / 180), d = dx * dx + dy * dy;
    if (d > 9 * KM * KM) continue;
    const w = Math.exp(-d / (2 * KM * KM)); b += w; if (p[4] === 1 || p[4] === 2) a += w;
  }
  return b > 0.5 ? a / b : NaN;
};
const raw: [number, number][] = [];
for (let lat = 54.3; lat > 50.05; lat -= 0.05) {
  let lon = 12.2;
  while (lon > 9 && !(share(lon, lat) < SHARE)) lon -= 0.02;
  raw.push([lon, lat]);
}
const line = raw.map((_, i) => [d3.mean(raw.slice(Math.max(0, i - 2), i + 3), (q) => q[0])!, raw[i][1]].map((v) => +v.toFixed(3))) as [number, number][];
const edge = (lat: number) => { const i = Math.max(0, Math.min(line.length - 1, Math.round((54.3 - lat) / 0.05))); return line[i][0]; };
const within = places.filter((p) => p[2] < 54.3 && p[2] > 50.05);
const e = within.filter((p) => p[1] > edge(p[2])), w = within.filter((p) => p[1] <= edge(p[2])), hit = (l: typeof within) => l.filter((p) => p[4] === 1 || p[4] === 2).length;
say("line", { share: SHARE, km: KM, east: [hit(e), e.length, pc(hit(e), e.length)], west: [hit(w), w.length, pc(hit(w), w.length)], west_one_in: Math.round(w.length / hit(w)), east_one_in: Math.round(e.length / hit(e)) });
for (const s of [0.02, 0.05]) { const l = [54, 53, 52, 51, 50.2].map((lat) => { let lon = 12.2; while (lon > 9 && !(share(lon, lat) < s)) lon -= 0.02; return +lon.toFixed(2); }); console.log(`  with ${s}: at 54, 53, 52, 51, 50.2 north`, l); }
console.log("  used:", [54, 53, 52, 51, 50.2].map((l) => edge(l)));

const far = lit.filter((p) => p[1] < 10);
say("odd_ones_west_of_10", far.length);
const town = places.find((p) => p[0] === "Lüchow" && p[1] > 11)!, km = (p: typeof town) => d3.geoDistance([p[1], p[2]], [town[1], town[2]]) * 6371;
const round = places.filter((p) => km(p) < 15);
say("luechow_15_km", { at: [town[1], town[2]], places: round.length, ow_itz: hit(round), ingen_heim: round.filter((p) => p[4] === 3).length, percent: pc(hit(round), round.length) });
writeFileSync(`${CACHE}names.json`, JSON.stringify({ show, places: places.map((p) => [p[0], p[1], p[2], p[3] === "city" ? 3 : p[3] === "town" ? 2 : p[3] === "village" ? 1 : 0, p[4]]), line, germany, rivers }));
