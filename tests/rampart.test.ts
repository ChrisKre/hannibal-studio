/**
 * Ramparts (#526): raised ground that troops walk up to and spread along. Without one the ground is the very same; it needs a fact
 * or a guess; it grows, opens and leaves water free; and the same second gives the same picture.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { BANK, raisedOn } from "../src/kits/rampart/ground.ts";
import { courseOf, type Rampart, rampart, type RampartNow } from "../src/kits/rampart/index.ts";
import { CLOSE, type Footing } from "../src/scene/block-ground.ts";
import { clearings, notInBlocks, planAt, sizeAt } from "../src/scene/blocks.ts";
import { lensOf } from "../src/scene/lens.ts";
import { momentOf, type Pair, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const flat: Footing = { height: () => 0, shore: () => 3000 };
const script = { title: "T", language: "de", beats: [{ id: "a", text: Array(120).fill("wort").join(" "), see: "…", without_fact: "label" }] } as unknown as Script;
const wall = (more: Partial<Rampart> = {}): Rampart => ({ side: "rome", points: [[3000, 0], [0, 0], [-3000, 0]], from: "a", to: "a.end", assume: "test", ...more });
const scene = (ramparts: Rampart[], groups: unknown[] = [], more: object = {}) =>
  resolve({ format: 1, title: "T", script: "t", stage: "s", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, camera: [{ at: "a", look: [0, 0], width_km: 6 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], groups, ramparts, ...more } as unknown as SceneFile, script, null);
const foot = (keys: object[]) => ({ id: "r", element: "counter.foot", side: "rome", count: 1, basis: "invented", keys });
const at = (when: string, p: Pair, seconds = 0) => ({ at: when, seconds, line: [p, p], ease: "linear", alpha: 1, facing: 0 });
/** Metres of one unit of the troops' pieces, 6 km wide. */
const u = CLOSE.unit * 6000 / 1280 * sizeAt(6000 / 1280);
const ground = (s: ReturnType<typeof scene>, t: number, bare = flat) => raisedOn(bare, momentOf(s, t).effects.ramparts as RampartNow[], u);

test("Rampart: without one the ground is the very same object, so no other picture can change", () => {
  assert.equal(raisedOn(flat, [], 3), flat);
  assert.ok(!("raised" in planAt(scene([], [foot([at("a", [0, 0])])]), flat, 1)));
});

test("Rampart: a line without a fact or a guess is refused, and so is one on a campaign map", () => {
  assert.throws(() => scene([wall({ assume: undefined })]), /name the facts/);
  assert.throws(() => scene([wall({ points: [[0, 0]] })]), /at least two places/);
  assert.throws(() => scene([wall({ gaps: [{ from: 0.6, to: 0.4 }] })]), /a gap goes/);
  assert.throws(() => scene([wall({ grow: 1000 })]), /longer to grow/);
  const s = scene([wall({ facts: ["f"] })]);
  assert.match(notInBlocks(s.file, 500) ?? "", /close ground only/);
  assert.equal(notInBlocks(s.file, 10), null);
  assert.equal(lensOf(s, 1).find((x) => x.id === "ramparts/0")?.sure, "fact");
});

test("Rampart: it is as high as its crest, runs out in its slopes, and opens where a gap says so", () => {
  const s = scene([wall({ gaps: [{ from: 0.4, to: 0.6, at: "a +10", seconds: 2, trace: true }] })]);
  const on = ground(s, 5);
  assert.ok(Math.abs(on.height(500, 0) - BANK.high * u) < 0.01);
  // Going west the ditch lies to the right, in the north.
  const [out, inside] = [on.height(500, (BANK.crest + BANK.outer / 2) * u), on.height(500, -(BANK.crest + BANK.inner / 2) * u)];
  for (const z of [out, inside]) assert.ok(Math.abs(z - (BANK.high * u) / 2) < 1, String(z));
  assert.equal(on.height(500, 60 * u), 0);
  assert.ok(ground(s, 5).height(0, 0) > 0);
  assert.equal(ground(s, 13).height(0, 0), 0, "open after its seconds");
  assert.ok(ground(s, 13).height(2000, 0) > 0, "the rest still stands");
});

test("Rampart: it grows from its first place to its last, and leaves a river free", () => {
  const s = scene([wall({ grow: 20 })]);
  assert.ok(ground(s, 8).height(2000, 0) > 0);
  assert.equal(ground(s, 8).height(-2000, 0), 0);
  assert.ok(ground(s, 21).height(-2000, 0) > 0);
  const river: Footing = { height: () => 0, shore: (x) => Math.abs(x) - 100 };
  assert.equal(ground(s, 21, river).height(0, 0), 0);
  assert.ok(ground(s, 21, river).height(1500, 0) > 0);
});

test("Rampart: a unit walks up without a jump, stands on it in two ranks and looks outwards", () => {
  const s = scene([wall()], [foot([at("a", [500, -1500]), at("a", [500, 0], 20)])]);
  const square = planAt(s, flat, 0).blocks;
  const manned = planAt(s, flat, 21).blocks;
  assert.equal(manned.length, square.length);
  const ys = manned.map((b) => b.y);
  assert.ok(Math.max(...ys) - Math.min(...ys) < 2 * BANK.crest * u, "both ranks on the crest");
  const xs = manned.map((b) => b.x);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 180 * u, "spread along it");
  for (const b of manned) {
    assert.ok(b.z - b.H / 2 > 0.8 * BANK.high * u, "nobody stands in the bank");
    assert.ok(Math.abs(b.h + Math.PI / 2) < 0.05, "front to the north, where the ditch is");
  }
  for (let t = 10; t < 21; t += 0.25) {
    const [a, b] = [planAt(s, flat, t).blocks, planAt(s, flat, t + 0.05).blocks];
    a.forEach((p, i) => assert.ok(Math.hypot(p.x - b[i]!.x, p.y - b[i]!.y) < 40, `${t}: ${i}`));
  }
  assert.deepEqual(planAt(scene([wall()], [foot([at("a", [500, -1500]), at("a", [500, 0], 20)])]), flat, 15), planAt(s, flat, 15));
});

test("Rampart: its line keeps its ends and even steps, trees keep clear of it, and its pieces fit one picture", () => {
  const c = courseOf([[0, 0], [1000, 0], [1000, 1000]]);
  assert.deepEqual([c.at[0], c.at.at(-1)], [[0, 0], [1000, 1000]]);
  assert.ok(clearings(scene([wall()])).some(([x, y]) => Math.abs(x) < 60 && Math.abs(y) < 60));
  const long = scene([wall({ points: [[-14000, 0], [14000, 0]] as Pair[] })]);
  const n = Map.groupBy(planAt(long, flat, 1).camps.parts, (p) => p.shape);
  // The renderer holds 2,000 of each shape, and 8,000 boxes.
  assert.ok(n.get("tent")!.length < 2000 && n.get("stake")!.length < 2000 && n.get("box")!.length < 8000);
  assert.ok(rampart.element);
});
