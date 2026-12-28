/** Which cities the viewer sees on the campaign map (#521): a scene shows, names, lights and enlarges them, and never says who holds them. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Footing } from "../src/scene/block-ground.ts";
import { CITIES, citiesOf, farmsteads, MAP } from "../src/scene/block-map.ts";
import { CITY_IDS, momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const script: Script = { title: "Invented", beats: [
  { id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "The map" },
  { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "One city" },
] };
// 6 words at 120 a minute = 3 s, + 0.5: the second beat starts at 3.5.
const scene = (cities?: SceneFile["cities"]) => resolve({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 5, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 100 }], groups: [], texts: [], ...(cities ? { cities } : {}),
} as SceneFile, script, null);
const flat: Footing = { height: () => 100, shore: () => 1e6, map: true };
const places = CITY_IDS.map((id, i) => ({ id, label: id, x: i * 1e6, y: 0 }));
const view = { x: 0, y: 0, mpu: 1000 };

test("Cities: a scene that says nothing names them all", () => {
  const m = momentOf(scene(), 1);
  assert.deepEqual(m.cities, Object.fromEntries(CITY_IDS.map((id) => [id, [1, 1, 0, 0]])));
  assert.deepEqual(CITIES.map((c) => c.id), CITY_IDS);
});

test("Cities: each keeps what it was told last; all others go together; the change is soft", () => {
  const s = scene([{ at: "eins", seconds: 0, show: { "*": "hidden", rome: "named" } }, { at: "zwei", seconds: 2, show: { capua: "large" } }]);
  assert.deepEqual([momentOf(s, 1).cities.rome, momentOf(s, 1).cities.capua], [[1, 1, 0, 0], [0, 0, 0, 0]]);
  assert.deepEqual(momentOf(s, 4.5).cities.capua, [0.5, 0.5, 0.5, 0.5]);
  assert.deepEqual([momentOf(s, 6).cities.capua, momentOf(s, 6).cities.rome, momentOf(s, 6).cities.carthage], [[1, 1, 1, 1], [1, 1, 0, 0], [0, 0, 0, 0]]);
  const at = (t: number) => citiesOf(places, flat, view, 218, momentOf(s, t).cities);
  assert.deepEqual(at(1).map((c) => c.id), ["rome"]);
  assert.deepEqual(at(6).map((c) => c.id), ["rome", "capua"]);
  assert.ok(Math.abs(at(6)[1]!.wide - 1280 * 1000 * MAP.city_width * MAP.city_ranks[2]! * MAP.city_large) < 1);
});

test("Cities: a city without a model, an unknown word and an empty change are refused", () => {
  assert.throws(() => scene([{ at: "eins", show: { cannae: "named" } }]), /no city "cannae"/);
  assert.throws(() => scene([{ at: "eins", show: { rome: "carthage" } } as never]), /rome cannot be "carthage"/);
  assert.throws(() => scene([{ at: "eins", show: {} }]), /name in "show"/);
  assert.throws(() => scene([{ at: "zwei", show: { rome: "lit" } }, { at: "eins", show: { rome: "named" } }]), /before the change above/);
});

test("Cities: farmsteads stand outside the walls and on dry, level land, and go with their city", () => {
  const rome = citiesOf(places, flat, view, 218)[0]!;
  const farms = farmsteads(flat, rome);
  assert.ok(farms.length > 10);
  assert.ok(farms.every((p) => Math.hypot(p.x - rome.x, p.y - rome.y) > 1.4 * rome.reach));
  assert.equal(farmsteads({ ...flat, shore: () => 0 }, rome).length, 0);
  assert.equal(farmsteads({ ...flat, height: (x) => x }, rome).length, 0);
  assert.equal(farmsteads(flat, { ...rome, shown: 0 }).length, 0);
});
