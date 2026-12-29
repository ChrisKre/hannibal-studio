/** Which cities the viewer sees on the campaign map (#521): a scene shows, names, lights and enlarges them, and never says who holds them. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Footing } from "../src/scene/block-ground.ts";
import { citiesOf, farmsteads, MAP, type RealmsInput, townParts, townsBetween, townsOf } from "../src/scene/block-map.ts";
import { momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { CITIES, CITY_IDS } from "../src/scene/settings.ts";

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
  const at = (t: number) => citiesOf(places, flat, view, {}, momentOf(s, t).cities);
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
  const rome = citiesOf(places, flat, view, {})[0]!;
  const farms = farmsteads(flat, rome);
  assert.ok(farms.length > 10);
  assert.ok(farms.every((p) => Math.hypot(p.x - rome.x, p.y - rome.y) > 1.4 * rome.reach));
  assert.equal(farmsteads({ ...flat, shore: () => 0 }, rome).length, 0);
  assert.equal(farmsteads({ ...flat, height: (x) => x }, rome).length, 0);
  assert.equal(farmsteads(flat, { ...rome, shown: 0 }).length, 0);
});

// Two towns 100 km apart, a third right beside the first; "beta" is founded by the second event.
const input = {
  file: { campaign: "toy", sides: { rome: "rome", carthage: "carthage" }, areas: [], towns: [{ id: "alpha", label: "Alpha" }, { id: "beta", label: "Beta", after: "founded" }, { id: "gamma", label: "Gamma" }] },
  borders: { lines: [] },
  world: {
    places: { alpha: { name: "Alpha", begins: { holder: "rome", facts: ["f"] }, at: [10, 40] }, beta: { name: "Beta", at: [11.2, 40] }, gamma: { name: "Gamma", at: [10.02, 40] } },
    steps: [{ id: "founded", facts: [] }, { id: "taken", facts: [], changes: [{ place: "alpha", holder: "carthage", facts: ["f"] }] }],
  },
} as unknown as RealmsInput;
const stageProjection = { lon0: 10, lat0: 40, k0: 1 };

test("Towns: they carry their holder's colour, none without a fact, and stand from the event that founded them", () => {
  const at = (after: string | null, mpu = 300) => townsOf(input, stageProjection, flat, { x: 0, y: 0, mpu }, { after }, []);
  assert.deepEqual(at(null).map((t) => [t.id, t.side]), [["alpha", "rome"]]);
  assert.deepEqual(at("taken").map((t) => [t.id, t.side]), [["alpha", "carthage"], ["beta", null]]);
  // From close by there is room for the neighbour too, and names can be read.
  assert.deepEqual(at("taken", 20).map((t) => t.id), ["alpha", "beta", "gamma"]);
  assert.deepEqual([at(null, 20)[0]!.named, at(null, 2000)[0]!.named], [1, 0]);
});

test("Towns: a change of holder goes softly, and the houses are the same each time", () => {
  const at = (after: string | null) => townsOf(input, stageProjection, flat, { x: 0, y: 0, mpu: 300 }, { after }, []);
  const [a, b] = [at(null), at("taken")];
  const half = (u: number) => townsBetween(a, b, u).map((t) => [t.id, t.side, t.tint, t.shown]);
  assert.deepEqual(half(0.25), [["alpha", "rome", 0.5, 1], ["beta", null, 1, 0.25]]);
  assert.deepEqual(half(0.75), [["alpha", "carthage", 0.5, 1], ["beta", null, 1, 0.75]]);
  const parts = townParts(flat, a[0]!, () => "#ff0000");
  assert.ok(parts.length >= 12);
  assert.deepEqual(parts, townParts(flat, a[0]!, () => "#ff0000"));
});
