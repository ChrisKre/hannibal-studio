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
import { type Borders, FADE_KM, holds, placeRealms, type RealmFile, realmProblems, smoothLine, snapToRiver, type Xy } from "../src/map/realms.ts";
import { HANNIBAL, themeFor, THEMES } from "../src/web/theme.ts";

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
    { id: "east", side: "east", kind: "ruled", from: "300", facts: [], why: "The toy east, from the river to the ridge and the sea.", outline: [{ line: "toy-river", edge: "firm" }, { line: "toy-ridge", edge: "approximate" }, { sea: [[1.2, 1], [1.2, -1]] }] },
    { id: "west", side: "west", kind: "ruled", from: "300", to: "250", facts: [], why: "The toy west, across the river until it falls.", outline: [{ line: "toy-river", reverse: true, edge: "disputed" }, { sea: [[-1, 1], [-1, -1]] }] },
    { id: "town", side: "west", kind: "allied", from: "260", facts: [], why: "A toy town land allied to the west, a round of 20 km.", round: { at: [-0.5, 0], km: 20, edge: "approximate" } },
  ],
  names: [{ side: "east", text: "EAST", at: [0.6, 0], size: 20, from: "300" }],
};

test("Realms: which areas hold in a year BC", () => {
  assert.ok(holds({ from: "241" }, 218));
  assert.ok(holds({ from: "218" }, 218));
  assert.ok(!holds({ from: "218" }, 219), "not before it begins");
  assert.ok(holds({ from: "263", to: "215" }, 215));
  assert.ok(!holds({ from: "263", to: "215" }, 214), "not after it ends");
  assert.ok(FADE_KM.firm === 0 && FADE_KM.approximate < FADE_KM.disputed, "a reading fades, a dispute fades most");
});

test("Realms: a toy campaign places its areas from shared lines, by year, with stretches by edge kind", () => {
  assert.deepEqual(realmProblems(toy, borders), []);
  const at280 = placeRealms(toy, borders, P, 280);
  assert.deepEqual(at280.map((a) => a.area.id), ["east", "west"], "the town is not yet allied in 280");
  const at255 = placeRealms(toy, borders, P, 255);
  assert.deepEqual(at255.map((a) => a.area.id), ["east", "west", "town"]);
  assert.deepEqual(placeRealms(toy, borders, P, 240).map((a) => a.area.id), ["east", "town"], "the west falls in 250");
  const [east, west, town] = at255;
  assert.deepEqual(east!.stretches.map((s) => s.edge), ["firm", "approximate"], "the sea is no border");
  assert.deepEqual(west!.stretches.map((s) => s.edge), ["disputed"]);
  // Both realms share one line: the west runs it backwards, point for point.
  assert.deepEqual(west!.stretches[0]!.points, [...east!.stretches[0]!.points].reverse());
  // The town: a ring of 20 km round its centre.
  const c: Xy = [town!.ring.reduce((s, p) => s + p[0], 0) / 48, town!.ring.reduce((s, p) => s + p[1], 0) / 48];
  for (const p of town!.ring) assert.ok(Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - 20000) < 400, "20 km round");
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
  const withRiver = placeRealms(toy, { lines: [{ ...borders.lines[0]!, points: [[0, 0], [0.045, 0.225], [0, 0.94]] }, borders.lines[1]!] }, P, 280, river);
  assert.ok(withRiver[0]!.stretches[0]!.points.length > 50);
});

test("Realms: a realm file names lines, sides, kinds and edges that exist", () => {
  const bad = structuredClone(toy);
  bad.areas.push({ ...bad.areas[0]!, outline: [{ line: "nowhere", edge: "firm" }] });
  bad.areas.push({ id: "x", side: "north", kind: "ruled", from: "200", to: "210", facts: [], why: "short", round: { at: [0, 0], km: 5, edge: "firm" } });
  const problems = realmProblems(bad, borders);
  for (const p of ["east: twice", "east: no border line nowhere", "x: side north not in sides", "x: years", "x: say why the shape is drawn so"]) assert.ok(problems.includes(p), `${p} in ${problems.join("; ")}`);
});

test("Realms: the Hannibal campaign's realm file holds against data/map/borders.json, the facts and the theme", () => {
  const b = JSON.parse(readFileSync(join(ROOT, "data", "map", "borders.json"), "utf8")) as Borders;
  const file = JSON.parse(readFileSync(join(ROOT, "data", "map", "realms", "hannibal.json"), "utf8")) as RealmFile;
  assert.deepEqual(realmProblems(file, b), []);
  for (const a of file.areas) for (const f of a.facts) assert.ok(existsSync(join(ROOT, "content", "facts", `${f}.json`)), `${a.id}: no fact ${f}`);
  for (const key of Object.values(file.sides)) assert.ok(HANNIBAL.realms.colours[key], `no realm colour ${key}`);
  for (const l of b.lines) assert.ok(/^[a-z0-9-]+$/.test(l.id) && l.points.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 90), l.id);
  const campaign = JSON.parse(readFileSync(join(ROOT, "data", "map", "campaign.json"), "utf8"));
  const placed = placeRealms(file, b, campaign.projection, 218);
  assert.ok(placed.length >= 10 && placed.every((a) => a.ring.length >= 3 && a.ring.every((p) => p.every(Number.isFinite))));
});

test("Realms: the campaign stage gets its own theme, other stages the house theme", () => {
  const t = themeFor(THEMES.hannibal!, "campaign");
  assert.ok(t.crisp && t.coast && t.grade, "the Gilded ground");
  assert.notDeepEqual(t.sea, HANNIBAL.sea);
  assert.deepEqual(themeFor(THEMES.hannibal!, "alps").sea, HANNIBAL.sea);
  assert.deepEqual(themeFor(THEMES.hannibal!, null).heights, HANNIBAL.heights);
});
