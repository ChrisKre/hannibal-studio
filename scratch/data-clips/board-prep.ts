/**
 * The German states from Natural Earth (public domain) and the names, into .cache/board.json, for the storyboard of the place names film.
 *   node places.ts && node names-prep.ts && node reich-prep.ts && node board-prep.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const CACHE = new URL(".cache/", import.meta.url).pathname, F = "ne_10m_admin_1_states_provinces.geojson";
if (!existsSync(CACHE + F)) writeFileSync(CACHE + F, Buffer.from(await (await fetch(`https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/${F}`)).arrayBuffer()));
const states = JSON.parse(readFileSync(CACHE + F, "utf8")).features.filter((f: any) => f.properties.iso_a2 === "DE").map((f: any) => ({ name: f.properties.name, geometry: f.geometry }));
const names = JSON.parse(readFileSync(`${CACHE}names.json`, "utf8"));

/**
 * The border between the two German states of 1949 to 1990, put together from today's borders of the states it lay between.
 * It is close, not exact: a few places changed hands in 1990 and after. The largest, Amt Neuhaus on the Elbe, is right
 * here, because Natural Earth still draws the border there along the river.
 */
const WEST = ["Schleswig-Holstein", "Niedersachsen", "Hessen", "Bayern"], EAST = ["Brandenburg", "Mecklenburg-Vorpommern", "Sachsen-Anhalt", "Thüringen", "Sachsen"];
type P = [number, number];
const rings = (g: any): P[][] => (g.type === "Polygon" ? g.coordinates : g.coordinates.flat()), key = (p: P) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;
const edges = new Map<string, [P, P]>(), of = (list: string[]) => list.flatMap((n) => rings(states.find((s: any) => s.name === n).geometry));
for (const r of of(WEST)) for (let i = 1; i < r.length; i++) edges.set([key(r[i - 1]), key(r[i])].sort().join(" "), [r[i - 1], r[i]]);
const next = new Map<string, P[]>(), add = (a: P, b: P) => next.set(key(a), [...(next.get(key(a)) ?? []), b]);
for (const r of of(EAST)) for (let i = 1; i < r.length; i++) if (edges.has([key(r[i - 1]), key(r[i])].sort().join(" "))) { add(r[i - 1], r[i]); add(r[i], r[i - 1]); }
const ends = [...next].filter(([, n]) => n.length === 1).map(([k]) => k.split(",").map(Number) as P).sort((a, b) => b[1] - a[1]);
let here = ends[0], inner: P[] = [here]; const seen = new Set([key(here)]);
for (;;) { const n = (next.get(key(here)) ?? []).find((q) => !seen.has(key(q))); if (!n) break; inner.push(n); seen.add(key(n)); here = n; }
console.log(`inner border: ${edges.size} edges in the west, ${next.size} shared points, ${ends.length} ends`, ends.slice(0, 4), `chain of ${inner.length} from ${inner[0]} to ${inner.at(-1)}`);
writeFileSync(`${CACHE}board.json`, JSON.stringify({ ...names, states, inner }));
console.log(states.map((s: any) => s.name).join(", "));
for (let n = 1; n <= 12; n++) if (existsSync(`${CACHE}scene${n}.json`)) writeFileSync(`${CACHE}scene${n}-data.json`, JSON.stringify({ ...names, states, inner, voice: JSON.parse(readFileSync(`${CACHE}scene${n}.json`, "utf8")), ...(n === 7 ? { reich: JSON.parse(readFileSync(`${CACHE}reich-1937.json`, "utf8")) } : {}) }));
