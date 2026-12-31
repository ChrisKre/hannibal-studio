/** The trial of #977 (src/scene/troop-views.ts): off without its word; with it, blocks that count, men on the same ground, a change nobody jumps in. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Footing } from "../src/scene/block-ground.ts";
import { type Block, notInBlocks, planAt } from "../src/scene/blocks.ts";
import { resolve, type Scene, type SceneFile, type Script } from "../src/scene/model.ts";
import { chainAt } from "../src/scene/troop-lines.ts";
import { sinks, unitSize } from "../src/scene/troop-views.ts";

const script: Script = { title: "Invented", beats: [{ id: "eins", text: Array(20).fill("Wort").join(" "), see: "…" }] } as Script;
const land: Footing = { height: (x, y) => 40 + 0.05 * x + 0.02 * y, shore: () => 5000 };
const unit = (id: string, at: number[], more: object = {}) => ({ id, element: "counter.foot", side: "carthage", count: 1, basis: "invented", keys: [{ at: "eins", points: [at], alpha: 1, facing: 90 }], ...more });
const nine = { men: [{ at: "eins", foot: 9000, assume: "invented" }] };
const file = (groups: object[], more: object = {}): SceneFile =>
  ({ format: 1, title: "T", script: "s", stage: "t", timing: { words_per_minute: 60, pause: 0, tail: 0, how: "t" }, camera: [{ at: "eins", look: [0, 0], width_km: 24 }], groups, texts: [], places: {}, troops: [{ at: 0, look: "blocks" }], ...more }) as unknown as SceneFile;
const scene = (f: SceneFile): Scene => resolve(f, script, null);
const box = (L: Block[]) => (["x", "y"] as const).map((k) => [Math.min(...L.map((b) => b[k] - b.L / 2)), Math.max(...L.map((b) => b[k] + b.L / 2))]).flat();
const changes = [{ at: 0, look: "blocks" }, { at: "eins +2", look: "men", seconds: 3 }];

test("Trial: without its word nothing of it is taken, and the plan is as it was", () => {
  const plain = scene(file([unit("a", [0, 0])]));
  assert.equal(planAt(plain, land, 1).trial, undefined);
  assert.throws(() => scene(file([unit("a", [0, 0])], { troops: changes })), /on trial only/);
  assert.throws(() => scene(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal", place: [0, 0] } })])), /on trial only/);
  assert.match(notInBlocks(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal" } })]), 20)!, /campaign map only/);
  assert.throws(() => scene(file([unit("a", [0, 0])], { views: "four" })), /not known/);
});

test("Trial: one block for 1,000 men, twice as wide at 24 km as without it, and the same on the screen down to the battle", () => {
  const count = (foot: number) => planAt(scene(file([unit("a", [0, 0], { men: [{ at: "eins", foot, assume: "invented" }] })], { views: "trial" })), land, 1).blocks.length;
  assert.deepEqual([1000, 2000, 8000, 9000, 12000].map(count), [1, 2, 8, 9, 12]);
  const wide = (more: object) => {
    const [a, b] = box(planAt(scene(file([unit("a", [0, 0], more)], more)), land, 1).blocks);
    return b! - a!;
  };
  const [now, was] = [wide({ ...nine, views: "trial" }), wide({})];
  assert.ok(now / was > 1.8 && now / was < 2.2, `${now / was}`);
  assert.equal(unitSize(3.5), unitSize(18));
  assert.ok(Math.abs(unitSize(39) * 39 - unitSize(30) * 30) < 1e-9, "farther out it keeps its metres");
});

test("Trial: each block turns into men on its own ground, front rank first, and nobody jumps", () => {
  const s = scene(file([unit("a", [0, 0], nine)], { views: "trial", troops: changes }));
  const at = (t: number) => { const p = planAt(s, land, t).blocks; return { lids: p.filter((b) => !b.act), men: p.filter((b) => b.act) }; };
  assert.deepEqual([at(1.9).lids.length, at(1.9).men.length], [9, 0]);
  const mid = at(3.5);
  assert.deepEqual([mid.lids.length, mid.men.length], [9, 25]);
  assert.deepEqual([at(5.1).lids.length, at(5.1).men.length], [0, 25]);
  // The men have the ground the blocks had, to a few hundredths of its width.
  const [a, b] = [box(at(1.9).lids), box(at(5.1).men)];
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(a[i]! - b[i]!) < 0.06 * (a[1]! - a[0]!), `${a} and ${b}`);
  // Lids only sink, men only straighten up.
  let [z, up] = [Infinity, -Infinity];
  for (let t = 2; t < 5; t += 0.1) {
    const { lids, men } = at(t);
    const [q, m] = [lids.reduce((n, l) => n + l.z, 0), Math.min(...men.map((l) => l.act!.up!))];
    assert.ok(q <= z + 1e-6 && m >= up - 1e-6, `at ${t}`);
    [z, up] = [q, m];
  }
  assert.ok(sinks(0.4, 0, 3).down > sinks(0.4, 2, 3).down);
  assert.deepEqual([sinks(0, 0, 3), sinks(1, 2, 3)], [{ down: 0, up: 0 }, { down: 1, up: 1 }]);
});

test("Trial: the banner is planted where the scene says, and stays there while the camera moves", () => {
  const s = scene(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal", place: [-900, 400] } })], { views: "trial" }));
  for (const mpu of [18, 3.5]) {
    const [l, ...more] = planAt(s, land, 1, { x: 0, y: 0, mpu }).leaders;
    assert.deepEqual([l!.x, l!.y, l!.person, l!.number, more.length], [-900, 400, "hannibal", "", 0]);
  }
  const behind = planAt(scene(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal" } })], { views: "trial" })), land, 1).leaders[0]!;
  assert.ok(behind.x < -300, "a unit that looks east has it to the west");
});

test("Trial: the commander grows when he is named, in one calm movement from one foot, and never jumps", () => {
  const leader = { person: "hannibal", keys: [{ at: "eins +4", show: "large", seconds: 2.5 }] };
  const s = scene(file([unit("a", [0, 0], { ...nine, leader })], { views: "trial" }));
  const seen = Array.from({ length: 121 }, (_, i) => planAt(s, land, 3 + i / 30).leaders[0]!);
  assert.ok(Math.abs(seen.at(-1)!.side / seen[0]!.side - 2) < 0.01, "twice as large");
  for (const [i, l] of seen.entries()) {
    assert.ok(l.x === seen[0]!.x && l.y === seen[0]!.y, "his pole stays");
    if (i) assert.ok(l.side >= seen[i - 1]!.side && l.side - seen[i - 1]!.side < 0.03 * seen[0]!.side, `calm at frame ${i}`);
  }
});

test("Trial: a line stands closed at every width, faces ahead, and nobody in it is left behind on the way down", () => {
  const men = (n: number) => ({ men: [{ at: "eins", foot: n, assume: "invented" }] });
  const groups = [unit("a", [0, 0], men(9000)), unit("b", [0, 0], men(9000)), unit("c", [0, 0], { blocks: 8, ranks: 2 })];
  // A front that bends towards the foe in the east.
  const lines = [{ groups: ["a", "b", "c"], front: [[-1500, 6000], [0, 2000], [0, -2000], [-1500, -6000]], middle: [0, 0], faces: [5000, 0], assume: "invented" }];
  const s = scene(file(groups, { views: "trial", lines, camera: [{ at: "eins", look: [0, 0], width_km: 24 }, { at: "eins +1", seconds: 6, look: [0, 0], width_km: 5 }] }));
  for (const t of [0, 3, 5, 9]) {
    const p = planAt(s, land, t);
    const mpu = p.view.mpu;
    const of = (id: string) => p.blocks.filter((b) => b.of === `${id}/0`);
    const [a, b, c] = ["a", "b", "c"].map(of) as [Block[], Block[], Block[]];
    assert.deepEqual([a.length, b.length, c.length], [9, 9, 8]);
    // From left to right as they look: from north to south.
    const y = (L: Block[]) => L.reduce((n, q) => n + q.y, 0) / L.length;
    assert.ok(y(a) > y(b) && y(b) > y(c));
    const least = (L: Block[], M: Block[]) => Math.min(...L.flatMap((q) => M.map((r) => Math.hypot(q.x - r.x, q.y - r.y) - (q.L + r.L) / 2))) / mpu;
    // In layout units: no gap a unit could stand in, and none in another.
    for (const [L, M] of [[a, b], [b, c]] as const) assert.ok(least(L, M) > -2 && least(L, M) < 14, `at ${t} s ${least(L, M).toFixed(1)}`);
    for (const q of b) assert.ok(Math.abs(Math.sin(q.h)) < 0.3 && Math.cos(q.h) > 0, `at ${t} s it looks ${q.h.toFixed(2)}`);
  }
});

test("Trial: a line, a chain and troops in a camp are refused without the trial's word or half told", () => {
  const line = { groups: ["a"], front: [[0, 0], [0, 100]], middle: [0, 50], faces: [100, 50], assume: "invented" };
  assert.throws(() => scene(file([unit("a", [0, 0])], { lines: [line] })), /on trial only/);
  assert.throws(() => scene(file([unit("a", [0, 0], { blocks: 2 })])), /on trial only/);
  assert.throws(() => scene(file([unit("a", [0, 0])], { views: "trial", lines: [{ ...line, assume: "" }] })), /guess/);
  assert.throws(() => scene(file([unit("a", [0, 0])], { views: "trial", lines: [line, line] })), /two lines/);
  assert.throws(() => scene(file([unit("a", [0, 0], { inside: { camp: "x", at: [0, 0] } })], { views: "trial" })), /no camp/);
});

test("Trial: a chain follows its track, one block for 1,000 men and a wagon after every four, and goes in at the camp's gate", () => {
  const track: [number, number][] = [[-20000, 0], [-10000, 0], [-10000, 8000]];
  const links = chainAt(track, [-10000, 1500], 11, 4, 18.75, null);
  assert.equal(links.filter((w) => !w.wagon).length, 11);
  assert.equal(links.filter((w) => w.wagon).length, 2);
  assert.ok(links.every((w) => Math.abs(w.y) < 1 || Math.abs(w.x + 10000) < 1), "on the track");
  for (let i = 1; i < links.length; i++) assert.ok(Math.hypot(links[i]!.x - links[i - 1]!.x, links[i]!.y - links[i - 1]!.y) > 200, "nobody in another");
  const gone = chainAt(track, [-10000, 8000], 11, 4, 18.75, { x: -10000, y: 8000, r: 700 });
  assert.equal(gone[0]!.shown, 0);
  assert.equal(gone.at(-1)!.shown, 1);
});
