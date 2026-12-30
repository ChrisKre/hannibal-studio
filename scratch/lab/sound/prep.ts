/** The placed and dated events of the war, 218 to 201 BC, in story order, each with its kind and what it changes.  node prep.ts OUT.json */
import { readFileSync, writeFileSync } from "node:fs";
import { readWorld } from "../../../src/check/world.ts";
const ROOT = new URL("../../../", import.meta.url).pathname, w = readWorld(ROOT);
const holder: Record<string, string> = Object.fromEntries(Object.entries(w.places).flatMap(([k, p]) => (p.begins ? [[k, p.begins.holder]] : [])));
const out: object[] = [], lost = { undated: 0, unplaced: 0 };
for (const s of w.steps) {
  const turns = (s.changes ?? []).filter((c) => c.place && c.holder && c.holder !== holder[c.place]).map((c) => ({ place: c.place!, holder: (holder[c.place!] = c.holder!), at: w.places[c.place!]?.at }));
  const year = s.date ? Number.parseInt(s.date.from) : NaN;
  if (!(year <= 218 && year >= 201)) { if (!s.date) lost.undated++; continue; }
  const spot = s.place ?? turns[0]?.place, at = spot ? w.places[spot]?.at : undefined;
  if (!at) { lost.unplaced++; out.push({ id: s.id, year, kind: "unplaced", title: s.title, turns: [] }); continue; }
  const e = JSON.parse(readFileSync(`${ROOT}content/events/${s.id}.json`, "utf8")), t: string[] = e.topics ?? [], title = s.title.toLowerCase();
  const kind = turns.length ? "turn" : /^rome (hears|refuses|acts)/.test(title) ? "rome" : /battle|beat|defeat|ambush|storm|destroy|falls|attack/.test(title) || t.includes("battles") ? "battle" : t.includes("sieges") || /siege|besieg/.test(title) ? "siege" : t.includes("navy") || /fleet|ship/.test(title) ? "ship" : t.includes("rome") || spot === "rome" ? "rome" : "other";
  out.push({ id: s.id, year, kind, at, title: s.title, turns: turns.filter((x) => x.at) });
}
const cities = Object.entries(w.places).filter(([, p]) => p.at && p.begins).map(([id, p]) => ({ id, at: p.at, holder: p.begins!.holder }));
writeFileSync(process.argv[2]!, JSON.stringify({ events: out, cities }));
const by = (k: string) => Object.entries(Object.groupBy(out as Record<string, unknown>[], (e) => String(e[k]))).map(([a, b]) => `${a} ${b!.length}`).join(", ");
console.log(out.length, "events;", by("kind"), "|", by("year"), "| of these without a place", lost.unplaced, "| no date", lost.undated, "| cities", cities.length);
