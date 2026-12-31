/**
 * Realms on a campaign map (src/map/realms.ts): shared border lines, one realm file per campaign, which areas hold in a
 * year, river lines snapped to the drawn river, and the Hannibal campaign's own files checked against the facts.
 * The toy campaign below is invented for the tests only and names no real realm.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { type Borders, FADE_KM, placeRealms, type RealmFile, realmProblems, smoothLine, snapToRiver, type Xy } from "../src/map/realms.ts";
import { type Held, stateInYear, type World } from "../src/map/world.ts";
import { readWorld } from "../src/check/world.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const P = { lon0: 0, lat0: 0, k0: 1 };

// A toy campaign: two realms split by a river running north, a ridge to the north, the sea round the rest.
const borders: Borders = {
  lines: [
    { id: "toy-river", follows: "river", points: [[0, -1], [0.05, 0], [0, 1]], why: "The toy river, a border both toy realms agree on." },
    { id: "toy-ridge", follows: "ridge", points: [[0, 1], [1, 1.2]], why: "The toy ridge, the watershed north of the eastern toy realm." },
  ],
};
const toy: RealmFile = {
  campaign: "toy",
  sides: { west: "rome", east: "carthage" },
  areas: [
    { id: "east", begins: { holder: "east", facts: ["toy"] }, why: "The toy east, from the river to the ridge and the sea.", outline: [{ line: "toy-river", edge: "firm" }, { line: "toy-ridge", edge: "approximate" }, { sea: [[1.2, 1], [1.2, -1]] }] },
    { id: "west", begins: { holder: "west", facts: ["toy"] }, why: "The toy west, across the river until it falls.", outline: [{ line: "toy-river", reverse: true, edge: "disputed" }, { sea: [[-1, 1], [-1, -1]] }] },
    { id: "town", why: "A toy town land allied to the west, a round of 20 km.", round: { at: [-0.5, 0], km: 20, edge: "approximate" } },
  ],
};

const step = (id: string, year: string, changes: World["steps"][number]["changes"]) => ({ id, title: id, date: { from: year, sure: "guessed" }, facts: ["toy"], episodes: [], changes });
const story: World = { places: {}, steps: [step("the-town-joins", "260", [{ area: "town", holder: "west", kind: "allied", facts: ["toy"] }]), step("the-west-falls", "250", [{ area: "west", holder: "nobody", facts: ["toy"] }])] };
const held = (year: number): Record<string, Held> => stateInYear(story, toy.areas, year).areas;

test("Realms: an unsure edge fades", () => {
  assert.ok(FADE_KM.firm === 0 && FADE_KM.approximate < FADE_KM.disputed, "a reading fades, a dispute fades most");
});

test("Realms: a toy campaign places its areas from shared lines, by year, with stretches by edge kind", () => {
  assert.deepEqual(realmProblems(toy, borders), []);
  const at280 = placeRealms(toy, borders, P, held(280));
  assert.deepEqual(at280.map((a) => a.area.id), ["east", "west"], "the town is not yet allied in 280");
  const at255 = placeRealms(toy, borders, P, held(255));
  assert.deepEqual(at255.map((a) => a.area.id), ["east", "west", "town"]);
  assert.deepEqual(placeRealms(toy, borders, P, held(240)).map((a) => a.area.id), ["east", "town"], "the west falls in 250");
  const [east, west, town] = at255;
  assert.deepEqual(east!.stretches.map((s) => s.edge), ["firm", "approximate"], "the sea is no border");
  assert.deepEqual(west!.stretches.map((s) => s.edge), ["disputed"]);
  // Both realms share one line: the west runs it backwards, point for point.
  assert.deepEqual(west!.stretches[0]!.points, [...east!.stretches[0]!.points].reverse());
  // The town: a ring of 20 km round its centre.
  const c: Xy = [town!.ring.reduce((s, p) => s + p[0], 0) / 48, town!.ring.reduce((s, p) => s + p[1], 0) / 48];
  for (const p of town!.ring) assert.ok(Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - 20000) < 400, "20 km round");
});

test("Realms: a line that splits one land is drawn only while its two sides have different holders", () => {
  const file = structuredClone(toy);
  for (const a of file.areas) for (const p of a.outline ?? []) if ("line" in p && p.line === "toy-river") p.split = true;
  const drawn = (holders: [string, string]) => placeRealms(file, borders, P, Object.fromEntries(["east", "west"].map((id, i) => [id, { holder: holders[i]!, kind: "ruled", besieged: false, facts: [] }]))).map((a) => a.stretches.length);
  assert.deepEqual(drawn(["east", "west"]), [2, 1]);
  assert.deepEqual(drawn(["west", "west"]), [1, 0], "one holder: the river is no border, the ridge still is");
});

test("Realms: a line keeps its ends when smoothed, and a river line follows the drawn river", () => {
  const s = smoothLine([[0, 0], [100, 100], [200, 0]]);
  assert.deepEqual(s[0], [0, 0]);
  assert.deepEqual(s.at(-1), [200, 0]);
  assert.ok(s.length > 3);
  // The drawn river: two pieces with a 6 km gap between them (split at a confluence), bending east by 4 km.
  const river = { lines: [{ points: Array.from({ length: 51 }, (_, i): Xy => [4000 * Math.sin((i / 50) * Math.PI), i * 1000]) }, { points: Array.from({ length: 50 }, (_, i): Xy => [0, 56000 + i * 1000]) }] };
  const guide: Xy[] = [[0, 0], [5000, 25000], [0, 105000]];
  const snapped = snapToRiver(guide, river)!;
  assert.ok(snapped, "snapped across the gap");
  assert.deepEqual(snapped[0], guide[0], "its ends stay where the line says");
  assert.deepEqual(snapped.at(-1), guide.at(-1));
  const mid = snapped.find((p) => Math.abs(p[1] - 25000) < 600)!;
  assert.ok(Math.abs(mid[0] - 4000) < 200, `on the drawn river at 25 km, not on the guide (${mid[0]})`);
  assert.equal(snapToRiver([[50000, 0], [50000, 50000]], river), null, "nothing near: no snap");
  // The toy campaign's river line, placed with the drawn river, is the snapped one.
  const withRiver = placeRealms(toy, { lines: [{ ...borders.lines[0]!, points: [[0, 0], [0.045, 0.225], [0, 0.94]] }, borders.lines[1]!] }, P, held(280), river);
  assert.ok(withRiver[0]!.stretches[0]!.points.length > 50);
});

test("Realms: a whole stage's rivers are joined once, not for every border line", () => {
  // As many pieces and points as Gaul has: joined anew for each of 16 lines, the map page stood still for a minute.
  const rivers = { lines: Array.from({ length: 600 }, (_, k) => ({ points: Array.from({ length: 130 }, (_, i): Xy => [k * 2000 + 300 * Math.sin(i / 9), i * 1000]) })) };
  const guide = (k: number): Xy[] => [[k * 2000, 0], [k * 2000, 60000], [k * 2000, 120000]];
  const first = snapToRiver(guide(3), rivers)!;
  let read = 0;
  const lines = rivers.lines;
  Object.defineProperty(rivers, "lines", { get: () => (read++, lines) });
  for (let k = 0; k < 16; k++) assert.ok(snapToRiver(guide(k), rivers)!.length > 100);
  assert.deepEqual(snapToRiver(guide(3), rivers), first);
  assert.equal(read, 0, "the rivers are not gone through again");
});

test("Realms: a realm file names lines, sides, kinds and edges that exist", () => {
  const bad = structuredClone(toy);
  bad.areas.push({ ...bad.areas[0]!, outline: [{ line: "nowhere", edge: "firm" }] });
  bad.areas.push({ id: "x", begins: { holder: "north" }, why: "short", round: { at: [0, 0], km: 5, edge: "firm" } });
  const problems = realmProblems(bad, borders);
  for (const p of ["east: twice", "east: no border line nowhere", "x: side north not in sides", "x: the beginning names its facts, or says in \"assume\" why it is shown so", "x: say why the shape is drawn so"]) assert.ok(problems.includes(p), `${p} in ${problems.join("; ")}`);
});

test("Realms: Spain and southern Italy change hands when the facts say so, not all at the end (#952)", () => {
  const file = JSON.parse(readFileSync(join(ROOT, "data", "map", "realms", "hannibal.json"), "utf8")) as RealmFile;
  const in_ = (year: number) => stateInYear(readWorld(ROOT), file.areas, year);
  const spain = (year: number) => ["beyond-the-ebro", "spain-east", "barcid-spain"].map((a) => in_(year).areas[a]!.holder);
  assert.deepEqual(spain(218), ["rome", "carthage", "carthage"], "Gnaeus Scipio wins the coast to the Ebro in 218");
  assert.deepEqual(spain(207), ["rome", "rome", "carthage"], "Livy 28.1");
  assert.deepEqual(spain(206), ["rome", "rome", "rome"]);
  const left = Object.entries(in_(201).places).filter(([, p]) => p.holder === "carthage").map(([id]) => id);
  assert.ok(!["acerrae", "compsa", "croton", "herdonea", "metapontum", "nuceria", "petelia", "thurii"].some((t) => left.includes(t)), left.join(", "));
});

test("Realms: the Hannibal campaign's realm file holds against data/map/borders.json and the facts", () => {
  const b = JSON.parse(readFileSync(join(ROOT, "data", "map", "borders.json"), "utf8")) as Borders;
  const file = JSON.parse(readFileSync(join(ROOT, "data", "map", "realms", "hannibal.json"), "utf8")) as RealmFile;
  assert.deepEqual(realmProblems(file, b), []);
  for (const a of file.areas) for (const f of a.begins?.facts ?? []) assert.ok(existsSync(join(ROOT, "content", "facts", `${f}.json`)), `${a.id}: no fact ${f}`);
  for (const l of b.lines) assert.ok(/^[a-z0-9-]+$/.test(l.id) && l.points.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 90), l.id);
  const campaign = JSON.parse(readFileSync(join(ROOT, "data", "map", "campaign.json"), "utf8"));
  const placed = placeRealms(file, b, campaign.projection, stateInYear(readWorld(ROOT), file.areas, 218).areas);
  assert.ok(placed.length >= 10 && placed.every((a) => a.ring.length >= 3 && a.ring.every((p) => p.every(Number.isFinite))));
});
