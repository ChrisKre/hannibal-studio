/**
 * Fetches the open data once into .cache/, checks it, works out every number a clip shows, and writes .cache/data.json.
 *   node prep.ts
 * It prints the numbers, so that a caption can be compared with them. The hashes say which state of the data was used.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as d3 from "d3";
import countries from "i18n-iso-countries";
import { feature } from "topojson-client";

const HERE = new URL(".", import.meta.url).pathname;
const CACHE = `${HERE}.cache/`;
const SOURCES = {
  "co2.csv": ["https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-data.csv", "300fb68fe6b0d514ed7f5cf773df77d7e24a495438d84b76e2f39eba1584a0f7"],
  "airports.dat": ["https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat", "9387cdb38df5bd664da823f8ccb69fdd9b33a1888f5b7cca09c34a3cd9ff59f9"],
  "routes.dat": ["https://raw.githubusercontent.com/jpatokal/openflights/master/data/routes.dat", "bd373706238134f619c624c606dccc74c05c2582a977c489c81de501735f2390"],
  "energy.csv": ["https://raw.githubusercontent.com/owid/energy-data/master/owid-energy-data.csv", "266f2e2baad7975351bc9bb4aa061d22b1da9fe4c47d51d2ac6071e01e171f76"],
  "wals-values.csv": ["https://raw.githubusercontent.com/cldf-datasets/wals/master/cldf/values.csv", "2d672f80dbe8cf1839061af0301650bde60c326bbb486835c93ab7304b5b06cd"],
  "wals-languages.csv": ["https://raw.githubusercontent.com/cldf-datasets/wals/master/cldf/languages.csv", "10e0742f158dadd4ef9484797ef7606a337306ee49a110a58c8e658826d3290e"],
  // Grows every day: only the days up to the end of 2025 are read and hashed.
  "jena.csv": ["https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/GM000004204.csv", "d279b7843cc13add002449ced137f591a9f2477f39bd3fc26bc2513d3fb84e70"],
} as const;

mkdirSync(CACHE, { recursive: true });
const text: Record<string, string> = {};
for (const [name, [url, hash]] of Object.entries(SOURCES)) {
  if (!existsSync(CACHE + name)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    writeFileSync(CACHE + name, Buffer.from(await r.arrayBuffer()));
  }
  let bytes = readFileSync(CACHE + name);
  if (name === "jena.csv") bytes = Buffer.from(bytes.toString("utf8").split("\n").filter((l) => l && l.split(",")[1] < "2026").join("\n"));
  const is = createHash("sha256").update(bytes).digest("hex");
  if (is !== hash) console.warn(`${name} is not the state the clips were made from: ${is}. Read every caption again.`);
  text[name] = bytes.toString("utf8");
}

type Row = { p?: number; g?: number; c?: number; u?: number };
const num = (s?: string) => (s ? Number(s) : undefined);
const FROM = 1900, TO = 2025;
const all = new Map<string, Map<number, Row>>();
const world = new Map<number, Row>();
for (const r of d3.csvParse(text["co2.csv"])) {
  const y = Number(r.year);
  if (y < FROM) continue;
  const row: Row = { p: num(r.population), g: num(r.gdp), c: num(r.co2), u: num(r.consumption_co2) };
  if (r.country === "World") world.set(y, row);
  const code = r.country === "Kosovo" ? "XKX" : r.iso_code;
  if (!code || code.length !== 3) continue;
  if (!all.has(code)) all.set(code, new Map());
  all.get(code)!.set(y, row);
}
const at = (code: string, y: number): Row => all.get(code)?.get(y) ?? {};
const codes = [...all.keys()];

// The map, and which of its shapes have no row in the data.
const atlas = JSON.parse(readFileSync(createRequire(import.meta.url).resolve("world-atlas/countries-50m.json"), "utf8"));
const shapes = (feature(atlas, atlas.objects.countries) as unknown as { features: any[] }).features;
const SHORT: Record<string, string> = { USA: "USA", RUS: "Russland", IRN: "Iran", KOR: "Südkorea", PRK: "Nordkorea", COD: "DR Kongo", XKX: "Kosovo", GBR: "Großbritannien", CHN: "China", CZE: "Tschechien" };
const name = (c: string) => SHORT[c] ?? countries.getName(c, "de") ?? c;
countries.registerLocale(createRequire(import.meta.url)("i18n-iso-countries/langs/de.json"));
const geo = shapes.map((s) => {
  const code = s.properties.name === "Kosovo" ? "XKX" : s.id ? countries.numericToAlpha3(s.id) : undefined;
  return { code: code && all.has(code) ? code : null, name: s.properties.name, geometry: s.geometry };
}).filter((s) => s.name !== "Antarctica");
console.log("Shapes without data (grey):", geo.filter((g) => !g.code).map((g) => g.name).join(", "));
const drawn = new Set(geo.map((g) => g.code));
console.log("Data without a shape:", codes.filter((c) => !drawn.has(c)).join(", "));

const show: Record<string, unknown> = {};
const say = (k: string, v: unknown) => { show[k] = v; console.log(k, JSON.stringify(v)); };
const share = (a: number, b: number) => Math.round((1000 * a) / b) / 10;

// The countries must add up to the world, but for ships and planes between countries.
for (const y of [1950, 2000, TO]) say(`countries_share_of_world_co2_${y}`, share(d3.sum(codes, (c) => at(c, y).c ?? 0), world.get(y)!.c!));
say("countries_share_of_world_people_2025", share(d3.sum(codes, (c) => at(c, TO).p ?? 0), world.get(TO)!.p!));

const rank = (key: "c" | "p", y: number) => codes.filter((c) => at(c, y)[key]).sort((a, b) => at(b, y)[key]! - at(a, y)[key]!);
const running = (list: string[], key: "c" | "p", y: number) => { let s = 0; return list.map((c) => ({ code: c, value: at(c, y)[key], sum: share((s += at(c, y)[key]!), world.get(y)![key]!) })); };
say("top_co2_2025", running(rank("c", TO).slice(0, 10), "c", TO));
say("top_people_2025", running(rank("p", TO).slice(0, 8), "p", TO));

// Income and CO2 per person, 2022 (the last year with GDP).
const pairs = codes.map((code) => ({ code, ...at(code, 2022) })).filter((r) => r.g && r.p && r.c).map((r) => ({ code: r.code, x: r.g! / r.p!, y: (r.c! * 1e6) / r.p! }));
const lx = pairs.map((p) => Math.log10(p.x)), ly = pairs.map((p) => Math.log10(p.y));
const mx = d3.mean(lx)!, my = d3.mean(ly)!;
const sxy = d3.sum(lx, (_, i) => (lx[i] - mx) * (ly[i] - my)), sxx = d3.sum(lx, (v) => (v - mx) ** 2), syy = d3.sum(ly, (v) => (v - my) ** 2);
const slope = sxy / sxx;
say("income_co2", { countries: pairs.length, r_of_logs: +(sxy / Math.sqrt(sxx * syy)).toFixed(3), slope: +slope.toFixed(3), intercept: my - slope * mx });

// Who lives below the world's average?
const mean = (world.get(TO)!.c! * 1e6) / world.get(TO)!.p!;
const below = codes.filter((c) => at(c, TO).c !== undefined && at(c, TO).p && (at(c, TO).c! * 1e6) / at(c, TO).p! < mean);
say("average_2025", { tonnes: +mean.toFixed(2), countries_below: below.length, of: codes.filter((c) => at(c, TO).c !== undefined && at(c, TO).p).length, people_below_percent: share(d3.sum(below, (c) => at(c, TO).p!), world.get(TO)!.p!) });

// Economy up, CO2 down, 1990 to 2022; and the same with the CO2 of what a country consumes.
const both = codes.filter((c) => [1990, 2022].every((y) => at(c, y).g && at(c, y).c));
const apart = both.filter((c) => at(c, 2022).g! > at(c, 1990).g! && at(c, 2022).c! < at(c, 1990).c!);
const withUse = apart.filter((c) => at(c, 1990).u && at(c, 2022).u);
say("apart_1990_2022", { of: both.length, count: apart.length, with_trade_data: withUse.length, also_by_consumption: withUse.filter((c) => at(c, 2022).u! < at(c, 1990).u!).length, codes: apart });

// China passes Germany per person.
const per = (c: string, y: number) => (at(c, y).c! * 1e6) / at(c, y).p!;
say("china_passes_germany", d3.range(1950, TO + 1).filter((y) => per("CHN", y) > per("DEU", y) && per("CHN", y - 1) <= per("DEU", y - 1)));
say("per_person", Object.fromEntries(["DEU", "CHN", "USA", "IND", "QAT"].map((c) => [c, [1950, 1979, 1990, 2025].map((y) => +per(c, y).toFixed(1))])));

// The centre of emissions: each country's CO2 at its middle (a simplification), averaged on the globe and pushed to its surface.
const middle = new Map(geo.filter((g) => g.code).map((g) => [g.code!, d3.geoCentroid(g.geometry)]));
const centre = d3.range(FROM, TO + 1).map((y) => {
  let X = 0, Y = 0, Z = 0;
  for (const [c, [lon, lat]] of middle) {
    const w = at(c, y).c ?? 0, a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180;
    X += w * Math.cos(b) * Math.cos(a); Y += w * Math.cos(b) * Math.sin(a); Z += w * Math.sin(b);
  }
  return [+((Math.atan2(Y, X) * 180) / Math.PI).toFixed(2), +((Math.atan2(Z, Math.hypot(X, Y)) * 180) / Math.PI).toFixed(2)];
});
say("centre", Object.fromEntries([1900, 1950, 1975, 2000, 2010, 2025].map((y) => [y, centre[y - FROM]])));

// Direct destinations of Frankfurt (airlines summed, one line per destination).
const airports = new Map(d3.csvParseRows(text["airports.dat"]).filter((r) => r[4].length === 3).map((r) => [r[4], { name: r[2], country: r[3], at: [+r[7], +r[6]] as [number, number] }]));
const direct = new Map<string, Set<string>>();
for (const r of d3.csvParseRows(text["routes.dat"])) {
  if (r[7] !== "0" || !airports.has(r[2]) || !airports.has(r[4])) continue;
  if (!direct.has(r[2])) direct.set(r[2], new Set());
  direct.get(r[2])!.add(r[4]);
}
say("hubs", [...direct].sort((a, b) => b[1].size - a[1].size).slice(0, 5).map(([k, v]) => [k, v.size]));
const flights = [...direct.get("FRA")!].map((k) => ({ iata: k, ...airports.get(k)! }));
say("frankfurt", { destinations: flights.length, countries: new Set(flights.map((f) => f.country)).size });

// Solar power's share of the electricity, only countries with a figure for every year and at least 10 TWh in 2025.
const SUN = d3.range(2010, 2026);
const power = d3.group(d3.csvParse(text["energy.csv"]).filter((r) => r.iso_code.length === 3 && +r.year >= 2010), (r) => r.iso_code);
const sun = [...power].flatMap(([code, rows]) => {
  const by = new Map(rows.map((r) => [+r.year, r]));
  if (!SUN.every((y) => by.get(y)?.solar_share_elec) || +by.get(2025)!.electricity_generation < 10) return [];
  return [{ code, share: SUN.map((y) => +(+by.get(y)!.solar_share_elec).toFixed(2)) }];
});
const last = [...power].filter(([, r]) => r.some((q) => +q.year === 2024 && +q.electricity_generation >= 10));
say("solar_2025", { countries: sun.length, of_all_with_10_TWh_in_2024: last.length, top: [...sun].sort((a, b) => b.share[15] - a.share[15]).slice(0, 8).map((r) => [r.code, r.share[15]]), pakistan: sun.find((r) => r.code === "PAK")!.share, germany: sun.find((r) => r.code === "DEU")!.share[15] });
say("solar_left_out", last.filter(([c]) => !sun.some((s) => s.code === c)).map(([c, r]) => [c, +r.find((q) => +q.year === 2024)!.solar_share_elec]).sort((a, b) => +b[1] - +a[1]).slice(0, 6));

// Words for tea (WALS 138A).
const where = new Map(d3.csvParse(text["wals-languages.csv"]).map((r) => [r.ID, r]));
const tea = d3.csvParse(text["wals-values.csv"]).filter((r) => r.Parameter_ID === "138A").map((r) => ({ kind: +r.Value, name: where.get(r.Language_ID)!.Name, at: [+where.get(r.Language_ID)!.Longitude, +where.get(r.Language_ID)!.Latitude] }));
say("tea", { cha: tea.filter((r) => r.kind === 1).length, te: tea.filter((r) => r.kind === 2).length, other: tea.filter((r) => r.kind === 3).length });

// Highest temperature of each day in Jena, without values that failed a quality check.
const hot: Record<string, (number | null)[]> = Object.fromEntries(d3.range(1950, 2026).map((y) => [y, Array(366).fill(null)]));
for (const l of text["jena.csv"].split("\n")) {
  const [, day, what, value, , bad] = l.split(",");
  if (what !== "TMAX" || bad || !hot[day.slice(0, 4)]) continue;
  // Every year is laid out like a leap year, so that a date keeps its column.
  hot[day.slice(0, 4)][(Date.UTC(2024, +day.slice(4, 6) - 1, +day.slice(6)) - Date.UTC(2024, 0, 1)) / 864e5] = +value / 10;
}
const over = (y: number) => hot[y].filter((v) => v !== null && v >= 30).length;
say("jena_days_of_30", { mean_1950_1979: +d3.mean(d3.range(1950, 1980), over)!.toFixed(1), mean_2010_2025: +d3.mean(d3.range(2010, 2026), over)!.toFixed(1), days_missing: d3.sum(d3.range(1950, 2026), (y) => 365 - hot[y].filter((v) => v !== null).length + (y % 4 ? 0 : 1)) });

const years = d3.range(FROM, TO + 1);
const col = (c: string, k: keyof Row, digits: number) => years.map((y) => { const v = at(c, y)[k]; return v === undefined ? null : +v.toFixed(digits); });
writeFileSync(`${CACHE}data.json`, JSON.stringify({
  from: FROM, to: TO, show, geo, centre, sun, tea, hot, flights, frankfurt: airports.get("FRA")!.at,
  world: { p: years.map((y) => world.get(y)!.p), c: years.map((y) => world.get(y)!.c) },
  countries: Object.fromEntries(codes.map((c) => [c, { name: name(c), p: col(c, "p", 0), g: col(c, "g", 0), c: col(c, "c", 3) }])),
}));
