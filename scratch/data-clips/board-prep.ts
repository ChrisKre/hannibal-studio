/**
 * The German states from Natural Earth (public domain) and the names, into .cache/board.json, for the storyboard of the place names film.
 *   node places.ts && node names-prep.ts && node board-prep.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const CACHE = new URL(".cache/", import.meta.url).pathname, F = "ne_10m_admin_1_states_provinces.geojson";
if (!existsSync(CACHE + F)) writeFileSync(CACHE + F, Buffer.from(await (await fetch(`https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/${F}`)).arrayBuffer()));
const states = JSON.parse(readFileSync(CACHE + F, "utf8")).features.filter((f: any) => f.properties.iso_a2 === "DE").map((f: any) => ({ name: f.properties.name, geometry: f.geometry }));
const names = JSON.parse(readFileSync(`${CACHE}names.json`, "utf8"));
writeFileSync(`${CACHE}board.json`, JSON.stringify({ ...names, states }));
console.log(states.map((s: any) => s.name).join(", "));
