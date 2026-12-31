/** The land of a closer campaign view (#976, src/scene/country.ts): nothing of it without `land`, and no jump while the camera moves. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { BlockGround, Footing } from "../src/scene/block-ground.ts";
import { planAt } from "../src/scene/blocks.ts";
import { brightAt, countryOf, growCountry, LAND as SIZES, type LandFile, towardsMap, trackHalf, treesAt } from "../src/scene/country.ts";
import { place, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const on: Footing = { height: () => 0, shore: () => 3000 };
const script: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(60).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
const scene = (land?: LandFile, width_km = 24) =>
  resolve({
    format: 1, title: "T", script: "t", stage: "rhone-crossing", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" },
    texts: [], camera: [{ at: "a", look: [0, 0], width_km }],
    groups: [{ id: "c", element: "camp", side: "carthage", count: 1, basis: "invented", keys: [{ at: "a", points: [[0, 0]], alpha: 1 }] }],
    ...(land ? { land } : {}),
  } as unknown as SceneFile, script, null);
const LAND: LandFile = { assume: "test", tracks: [{ points: [[-9000, 0], [0, 0]], assume: "test" }], villages: [{ at: [6000, -3000], assume: "test" }] };

test("Without `land` a scene's camp is the one it was, and the plan says nothing of a country", () => {
  const p = planAt(scene(), on, 1);
  assert.equal(p.country, undefined);
  assert.equal(p.camps.soil.length, 1);
});

test("With `land` a camp has a gate where its track comes in, a village stands, and the same second gives the same plan", () => {
  const p = planAt(scene(LAND), on, 1);
  assert.equal(p.camps.soil.length, 0);
  const [c] = p.country!.camps;
  assert.ok(Math.abs(Math.abs(c!.gates[0]!) - Math.PI) < 0.3, "the gate looks west, down the track");
  assert.equal(p.country!.villages.length, 1);
  assert.deepEqual(planAt(scene(LAND), on, 1).camps, p.camps);
  const [x, y] = [Math.cos(c!.gates[0]!) * c!.r, Math.sin(c!.gates[0]!) * c!.r];
  assert.ok(!p.camps.parts.some((q) => q.shape === "stake" && Math.hypot(q.x - x, q.y - y) < 0.07 * c!.r), "no stake in the gate");
});

test("What a source does not say is marked, or the scene is refused", () => {
  assert.throws(() => scene({ assume: "" }), /assume/);
  assert.throws(() => scene({ assume: "x", villages: [{ at: [0, 0] }] }), /village/);
  assert.throws(() => scene({ assume: "x", tracks: [{ points: [[0, 0]], assume: "x" }] }), /two places/);
});

test("From 4 to 60 km every size runs evenly, and trees cover the same share of the land", () => {
  for (const f of [trackHalf, (m: number) => brightAt(m, false).lift, (m: number) => brightAt(m, false).edge, towardsMap, (m: number) => treesAt(m).size, (m: number) => treesAt(m).dense])
    for (let m = 3; m < 48; m *= 1.01) assert.ok(Math.abs(f(m * 1.01) - f(m)) <= 0.05 * Math.max(f(m), 0.3), `${f} at ${m}`);
  for (const m of [3.5, 12, 24, 40]) assert.ok(Math.abs(treesAt(m).size ** 2 * treesAt(m).dense - treesAt(3.5).size ** 2) < 1e-6);
  assert.equal(treesAt(3.5).dense, 1, "close up every tree of today's wood");
  assert.equal(towardsMap(3.5), 0, "and today's colours");
});

test("A camp and a village keep their size on the ground, and the battle its light", () => {
  for (const km of [5, 24, 50]) {
    const p = planAt(scene(LAND, km), on, 1);
    assert.equal(p.country!.camps[0]!.r, SIZES.camp.half);
    assert.equal(p.country!.villages[0]!.r, SIZES.village.half);
  }
  const battle = brightAt(3.9, false);
  assert.deepEqual(battle.night, { lift: 1, shade: 0, edge: 1, tint: [1, 1, 1] }, "the night of the battle stays as it is");
  assert.ok(battle.lift === 1 && battle.shade > 0 && battle.shade < brightAt(18.75, false).shade && battle.edge < 1 && battle.edge > brightAt(18.75, false).edge, "by day its corners do not sink, but stay darker than a campaign view's");
  const { lift, tint } = brightAt(18.75, false).night;
  assert.ok(lift > 1.5 && tint[2] > tint[0], "a night of a campaign view is blue, not dark");
  const [a, b] = [brightAt(18.75, false), brightAt(39, false)];
  assert.ok(a.shade === b.shade && a.edge === b.edge, "every campaign view has the same corners");
});

test("A wood stands where a scene asks for one, also where the land is kept open", () => {
  const [w, h] = [200, 200];
  const g: BlockGround = { west: -10000, north: 10000, w, h, cell: 100, z: new Float32Array(w * h), raise: 3, wood: new Float32Array(50 * 50), shore: new Float32Array(w * h).fill(9000) };
  const s = scene({ ...LAND, open: [{ at: [0, 0], r: 20000 }], woods: [{ points: [[-4000, 4000], [4000, 4000]], wide: 900, assume: "test" }] });
  const { wood } = growCountry(g, countryOf(s, (p) => place(null, p, s.named))!);
  assert.equal(wood[15 * 50 + 25], 1);
  assert.equal(wood[35 * 50 + 25], 0);
  assert.throws(() => scene({ assume: "x", woods: [{ points: [[0, 0], [1, 1]], wide: 9 }] }), /wood/);
});

test("Where trees make room for troops the ground is not dark either", () => {
  const [w, h] = [200, 200];
  const g: BlockGround = { west: -10000, north: 10000, w, h, cell: 100, z: new Float32Array(w * h), raise: 3, wood: new Float32Array(50 * 50), shore: new Float32Array(w * h).fill(9000) };
  const s = scene({ ...LAND, woods: [{ points: [[-4000, 4000], [4000, 4000]], wide: 900, assume: "test" }] });
  const { wood, shade } = growCountry(g, countryOf(s, (p) => place(null, p, s.named))!, (x, y) => Math.hypot(x - 200, y - 3800));
  assert.equal(wood[15 * 50 + 25], 1);
  assert.equal(shade[15 * 50 + 25], 0, "bare where they stand");
  assert.equal(shade[15 * 50 + 20], 1, "dark under the trees beside them");
});

test("The wood along water is added, and not where a view close up shows the land already", () => {
  const [w, h] = [200, 200];
  const g: BlockGround = { west: -10000, north: 10000, w, h, cell: 100, z: new Float32Array(w * h), raise: 3, wood: new Float32Array(50 * 50), shore: Float32Array.from({ length: w * h }, (_, i) => Math.abs((i % w) - 100) * 100 - 100) };
  const grown = (open?: LandFile["open"]) => {
    const s = scene({ ...LAND, ...(open ? { open } : {}) });
    return growCountry(g, countryOf(s, (p) => place(null, p, s.named))!);
  };
  const near = (a: Float32Array) => a.filter((_, i) => Math.abs((i % 50) - 25) <= 1).reduce((n, v) => n + v, 0);
  const far = (a: Float32Array) => a.filter((_, i) => Math.abs((i % 50) - 25) > 6).reduce((n, v) => n + v, 0);
  const { wood, track } = grown();
  assert.ok(near(wood) > 60 && far(wood) === 0);
  assert.equal(near(grown([{ at: [0, 0], r: 20000 }]).wood), 0);
  assert.ok(track[100 * w + 50]! < 200 && track[20 * w + 50] === 255);
});
