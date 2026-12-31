/** Which cities the viewer sees on the campaign map (#521): a scene shows, names, lights and enlarges them, and never says who holds them. */
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { readWorld } from "../src/check/world.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import type { Camps } from "../src/kits/kit.ts";
import { citiesOf, type CityStand, cityStates, foundedLooks, MAP, type RealmsInput, townParts, townsBetween, townsOf } from "../src/scene/block-map.ts";
import { momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { cityLand, cityPieces, cityScene, growing, standsUp } from "../src/kits/cities/index.ts";
import { CITIES, CITY_IDS, CITY_PLANS } from "../src/scene/settings.ts";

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

/** Land west of a straight coast that runs north, with its hills. */
const coast: Footing = { height: (x, y) => 300 + 200 * Math.sin(x / 9000) * Math.cos(y / 7000), shore: (x) => 20000 - x, map: true };
const standAt = (id: string, on: Footing, mpu = 1000) => citiesOf([{ id, label: id, x: 0, y: 0 }], on, { ...view, mpu }, {})[0]!;

test("Cities: every one has a plan, and stands on its spot where nothing is in the way", () => {
  assert.deepEqual(Object.keys(CITY_PLANS).sort(), [...CITY_IDS].sort());
  for (const id of CITY_IDS) {
    const c = standAt(id, flat);
    assert.deepEqual([c.x, c.y], [0, 0]);
    const b = cityLand(c, flat);
    // The land rises under it and is the stage's own again beyond it.
    assert.ok(b.height(0, 0) > 100 + b.up, id);
    assert.equal(b.height(30, 30), 100);
    assert.equal(b.height(0, 0, 0), 100);
  }
});

test("Cities: walls, houses and temples stand on land, houses inside the walls or clear of them", () => {
  for (const id of CITY_IDS) for (const mpu of [600, 1000, 1900]) {
    const c = standAt(id, coast, mpu);
    const b = cityLand(c, coast);
    const pieces = cityPieces(b);
    assert.ok(pieces.length > 100, `${id}: ${pieces.length} pieces`);
    const wet = pieces.filter((p) => p.level === undefined && coast.shore(b.x + p.x * b.k, 0) < 0);
    assert.equal(wet.length, 0, `${id} at ${mpu}`);
    assert.equal(pieces.filter((p) => p.shape === "roof" && p.own).length, 1);
    for (const p of pieces.filter((q) => q.shape === "cone")) assert.ok(Math.abs(b.out(p.x, p.y) - 1.035) > 0.08, id);
  }
  assert.deepEqual(cityPieces(cityLand(standAt(CITY_IDS[0]!, coast), coast)), cityPieces(cityLand(standAt(CITY_IDS[0]!, { ...coast }), { ...coast })));
});

test("Cities: while the camera comes nearer nothing jumps", () => {
  // A bay behind a narrow neck of land, which cuts a city in two at some sizes.
  const bay: Footing = { ...coast, shore: (x, y) => Math.min(20000 - x, Math.hypot(x + 26000, y - 9000) - 11000) };
  for (const id of CITY_IDS) {
    let was: number[] | null = null;
    for (let mpu = 1900; mpu > 300; mpu *= 0.99) {
      const c = standAt(id, bay, mpu);
      const b = cityLand(c, bay);
      const now = [b.x / mpu, b.y / mpu, ...Array.from({ length: 48 }, (_, i) => (b.radius((i / 48) * 2 * Math.PI) * b.k) / mpu)];
      // In units of a picture 1,280 wide.
      if (was) assert.ok(now.every((v, i) => Math.abs(v - was![i]!) < 1.5), `${id} at ${mpu}`);
      was = now;
    }
  }
});

test("Cities: one appears by rising land first, then from its middle to its walls", () => {
  assert.deepEqual([growing(0), growing(1)], [{ rise: 0, built: 0 }, { rise: 1, built: 1 }]);
  const half = growing(0.45);
  assert.equal(half.rise, 1);
  assert.ok(standsUp(0, half.built) > 0.9);
  assert.equal(standsUp(0.9, half.built), 0);
  assert.ok(Math.abs(standsUp(1.02, 1) - 1) < 1e-9);
});

const camps = (): Camps => ({ parts: [], soil: [], flames: [], smoke: [], glows: [] });
test("Cities: siege lines stand round a city, on land; fire only where the scene has one", () => {
  const c = standAt("capua", coast);
  const drawn = (o: Partial<CityStand>, t = 1) => {
    const out = camps();
    cityScene(out, { ...c, ...o }, coast, t, "#ff0000");
    return out;
  };
  const calm = drawn({});
  assert.deepEqual([calm.parts.length, calm.flames.length], [0, 0]);
  assert.ok(calm.smoke.length > 0);
  const lines = drawn({ siege: 1 }).parts;
  assert.ok(lines.length > 100);
  assert.ok(lines.some((p) => p.colour === "#ff0000"));
  const b = cityLand(c, coast);
  for (const p of lines) {
    assert.ok(coast.shore(p.x, p.y) > 0);
    assert.ok(b.out((p.x - b.x) / b.k, (p.y - b.y) / b.k) > 1.2);
  }
  assert.ok(drawn({ siege: 0.5 }).parts.length < 0.6 * lines.length);
  const fire = drawn({ burn: 1 });
  assert.ok(fire.flames.length > 20);
  assert.deepEqual(fire, drawn({ burn: 1 }));
  assert.notDeepEqual(fire, drawn({ burn: 1 }, 2));
});

test("Cities: their holder, the change to a new one and a siege come from the story's events", () => {
  const story = {
    file: { campaign: "toy", sides: { rome: "rome", carthage: "carthage" }, areas: [] },
    borders: { lines: [] },
    world: {
      places: { capua: { name: "Capua", begins: { holder: "rome", facts: ["f"] } } },
      steps: [
        { id: "over", facts: [], changes: [{ place: "capua", holder: "carthage", facts: ["f"] }] },
        { id: "ringed", facts: [], changes: [{ place: "capua", besieged: true, by: "rome", facts: ["f"] }] },
        { id: "falls", facts: [], changes: [{ place: "capua", holder: "rome", facts: ["f"] }] },
      ],
    },
  } as unknown as RealmsInput;
  const of = (after: string | null, from?: { then: { after: string | null }; u: number }) => cityStates(story, { after }, from).capua;
  assert.deepEqual(of("over"), {});
  assert.deepEqual(of("over", { then: { after: null }, u: 0.25 }), { was: "rome", turn: 0.25 });
  assert.deepEqual(of("ringed"), { siege: 1, by: "rome" });
  assert.deepEqual(of("ringed", { then: { after: "over" }, u: 0.25 }), { siege: 0.25, by: "rome" });
  // The city falls: its lines go while the new holder's colour comes.
  assert.deepEqual(of("falls", { then: { after: "ringed" }, u: 0.75 }), { was: "carthage", turn: 0.75, siege: 0.25, by: "rome" });
  assert.deepEqual(of("falls"), {});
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

test("Cities: none stands before the event that founded it, whatever a scene asks for", () => {
  const input = { world: readWorld(join(import.meta.dirname, "..")) } as RealmsInput;
  for (const c of CITIES) if (c.after) assert.ok(input.world.steps.some((e) => e.id === c.after), `${c.id}: no event ${c.after}`);
  const id = "new-carthage", asked = { [id]: [1, 1, 0, 1] as [number, number, number, number] };
  assert.deepEqual(foundedLooks(input, asked, { year: 264 })[id], [0, 0, 0, 1]);
  assert.equal(citiesOf([{ id, label: id, x: 0, y: 0 }], flat, view, {}, foundedLooks(input, {}, { year: 264 })).length, 0);
  assert.deepEqual(foundedLooks(input, asked, { year: 218 })[id], asked[id]);
  assert.equal(foundedLooks(input, asked, { year: 218 }, { then: { year: 264 }, u: 0.25 })[id]![0], 0.25, "it comes up as the map moves on");
  assert.equal(foundedLooks(input, {}, { year: 264 }).capua, undefined, "an older city is left alone");
});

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
  const parts = townParts(flat, a[0]!);
  assert.equal(parts.length, 22);
  assert.deepEqual(parts, townParts(flat, a[0]!));
  // Beside the water only the houses on land are left.
  const few = townParts({ ...flat, shore: (x) => a[0]!.x - x }, a[0]!);
  assert.ok(few.length > 2 && few.length < 22);
});
