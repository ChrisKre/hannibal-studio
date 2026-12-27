/**
 * Throw-away test for workshop B (#503): can one dated list per city answer "what was true then" for every episode, in any
 * order of episodes, and find contradictions? Run: node scratch/cities/truth.ts
 * The holders below are typed in from facts and events of the project; `gap` marks what has no fact yet.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { CITIES } from "../../src/scene/block-map.ts";

const read = (d: string) => Object.fromEntries(readdirSync(`content/${d}`).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(`content/${d}/${f}`, "utf8"))]));
const [facts, events, episodes] = [read("facts"), read("events"), read("episodes")];
interface Held { side: string; from: number; event?: string; fact?: string; gap?: string }
/** Years BC count down: 219 is before 211. */
const TRUTH: Record<string, Held[]> = {
  saguntum: [{ side: "saguntum", from: 300, fact: "saguntum-in-romes-faith" }, { side: "carthage", from: 219, event: "saguntum-falls", fact: "saguntum-taken-eighth-month" }, { side: "rome", from: 212, gap: "retaken by Rome (Livy 24.42)" }],
  capua: [{ side: "rome", from: 300, gap: "allied with Rome before 216" }, { side: "carthage", from: 216, event: "capua-goes-over", fact: "capua-treaty" }, { side: "rome", from: 211, event: "capua-falls", fact: "capua-surrenders" }],
  tarentum: [{ side: "rome", from: 300, gap: "allied with Rome before 212" }, { side: "carthage", from: 212, event: "tarentum-taken-by-night", fact: "hannibal-takes-tarentum" }, { side: "rome", from: 209, event: "fabius-retakes-tarentum", fact: "tarentum-retaken" }],
  syracuse: [{ side: "free", from: 300, fact: "hiero-friend-and-ally" }, { side: "carthage", from: 214, gap: "goes over after Hiero's death (Livy 24)" }, { side: "rome", from: 212, event: "syracuse-falls", fact: "archimedes-killed" }],
  "new-carthage": [{ side: "carthage", from: 300, fact: "hoyos-new-carthage-silver" }, { side: "rome", from: 209, event: "new-carthage-falls", fact: "new-carthage-stormed" }],
};
const at = (city: string, year: number) => TRUTH[city]!.findLast((h) => h.from >= year)!;
for (const [c, l] of Object.entries(TRUTH)) for (const h of l) {
  if (h.fact && !facts[h.fact]) console.log(`! ${c}: no fact ${h.fact}`);
  if (h.event && !events[h.event]) console.log(`! ${c}: no event ${h.event}`);
}
const story = execFileSync("node", ["--no-warnings", "src/cli/studio.ts", "timeline"], { encoding: "utf8" }).split("\n").map((l) => l.match(/ {3,}([a-z0-9-]+): /)?.[1]).filter((x) => x);
/** Who holds a city just before an event, by the order of the story. Holders without an event count by their year. */
const before = (city: string, event: string, year: number) => TRUTH[city]!.findLast((h) => (h.event ? story.indexOf(h.event) < story.indexOf(event) : h.from > year || h.from === 300))!;
const order = Object.entries(episodes).map(([id, e]) => ({ id, ...e })).sort((a, b) => a.number - b.number);
const cities = Object.keys(TRUTH);
console.log(`Who holds each city when the episode begins (${cities.join(", ")}).\nIn brackets: what the year alone would say, where it differs.\n`);
let [last, back, coarse] = [999, 0, 0];
for (const e of order) {
  const [year, to] = [Number.parseInt(e.span.from), Number.parseInt(e.span.to)];
  if (year > last) back++;
  const cells = cities.map((c) => {
    const [t, y] = [before(c, e.events[0], year).side, at(c, year).side];
    if (t !== y) coarse++;
    return t === y ? t : `${t} (${y})`;
  });
  console.log(`${String(e.number).padStart(2)} ${e.id.padEnd(22)} ${year}${year > last ? ` <- ${year - last} years back` : ""}  ${cells.join(", ")}`);
  last = to;
}
console.log(`\n${back} episodes begin earlier than the one before ended. By the year alone, ${coarse} of ${order.length * cities.length} cells are wrong.`);
console.log("\nWhat the code draws today, at the end of each year from 219 to 201 BC:");
for (const c of CITIES) if (TRUTH[c.id]) {
  const wrong = Array.from({ length: 19 }, (_, i) => 219 - i).filter((y) => (c.side(y) ?? "free") !== at(c.id, y).side);
  console.log(`${c.id}: ${wrong.length ? `wrong in ${wrong.length} of 19 years (${wrong[0]} to ${wrong.at(-1)} BC)` : "right"}`);
}
const all = Object.values(TRUTH).flat();
console.log(`\n${all.length} holders in ${cities.length} cities: ${all.filter((h) => h.fact).length} with a fact, ${all.filter((h) => h.gap).length} without.`);
