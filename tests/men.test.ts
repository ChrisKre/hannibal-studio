/**
 * Single men within the blocks of a battle (#539): they step back facing the foe, turn towards a way to the side, fall one
 * after the other, spread as they flee, never jump, and the same second always gives the same men.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Battle, battleBlocks, fighters, LENGTH } from "../src/scene/battle.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { type Drill, manAt, type Then } from "../src/scene/men.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const L = LENGTH;
const STEP = (L * 1.17) / 2;
const calm: Drill = { dead: -Infinity, fled: -Infinity, war: 0, front: 1, L, step: STEP };
/** A block that looks along x and goes with this speed, in lengths a second; heights grow to the north, headings turn to the south. */
const going = (vx: number, vy: number): Then => (ago) => ({ x: -vx * L * ago, y: -vy * L * ago, h: 0 });
const men = (then: Then, d: Partial<Drill> = {}, t = 10) => [0, 1, 2, 3].map((k) => manAt(then, { ...calm, ...d }, k, k < 2 ? -STEP / 2 : STEP / 2, k % 2 ? STEP / 2 : -STEP / 2, k >= 2, t));

test("Men: ahead they walk ahead; giving ground they step back and keep facing the foe; to the side they turn towards their way", () => {
  assert.ok(men(going(0.8, 0)).every((m) => m.gait === 1 && Math.abs(m.h) < 0.01));
  assert.ok(men(going(-0.4, 0), { war: 1 }).every((m) => m.gait === -1 && Math.abs(m.h) < 0.01));
  assert.ok(men(going(0, 0.8)).every((m) => m.gait === 1 && m.h < -0.6), "north is to the left of who looks east");
  assert.ok(men(going(0, 0.3), { war: 1 }).every((m) => Math.abs(m.h) < 0.3), "in a fight they keep their eyes on the foe");
});

test("Men: they fall one after the other within a good two seconds, and spread as they flee", () => {
  const down = [0.3, 0.8, 1.3, 2.3].map((dead) => men(going(0, 0), { dead }).filter((m) => m.low > 0.5).length);
  assert.ok(down[0]! < 4 && down[3] === 4 && down.every((n, i) => i === 0 || n >= down[i - 1]!), `${down}`);
  // Every man on the middle of his own block, so that only his own way tells them apart.
  const wide = (fled: number) => { const y = Array.from({ length: 40 }, (_, k) => manAt(going(1.5, 0), { ...calm, fled }, k, 0, 0, false, 10).y); return Math.max(...y) - Math.min(...y); };
  assert.ok(wide(0.01) < 0.01 * STEP && wide(8) > 1.5 * STEP, `${wide(0.01)} and ${wide(8)}`);
});

const script = { title: "t", beats: [{ id: "a", text: "Sie kämpfen. Dann fliehen sie.", see: "x", pace: { seconds: 40, sentences: [0, 30] } }, { id: "b", text: "Ende eins zwei drei.", see: "y" }] } as Script;
const at = (a: number, d: number): [number, number] => [Math.round(a * L), Math.round(d * L)];
const battle: Battle = {
  id: "b", version: 1, from: "a", until: "b", at: [0, 0], ahead: 0, assume: "test",
  units: [{ id: "r", group: "rom", blocks: 25, files: 5, at: at(0, -7), facing: 0 }, { id: "g", group: "gallier", blocks: 25, files: 5, at: at(0, 4), facing: 180 }],
  steps: [], meet: [{ units: ["r"], on: ["g"], contact: "a +13" }], ends: [{ units: ["g"], at: "a +30", how: "flee" }],
};
const load = (other: Partial<Battle> = {}) => resolve({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "t" }, camera: [{ at: "a", look: [0, 0], width_km: 4 }], texts: [], battles: [{ ...structuredClone(battle), ...other }],
  groups: [["rom", "rome"], ["gallier", "gauls"]].map(([id, side]) => ({ id, element: "counter.foot", side, count: 1, basis: "source", keys: [{ at: "a", points: [[0, 0]], alpha: 1 }] })),
} as unknown as SceneFile, script, null);
const plain: Footing = { height: () => 0, shore: () => 5000 };
const all = (s: ReturnType<typeof load>, t: number) => battleBlocks(s, plain, t, "men").flatMap((q) => {
  const { id, then, dead, fled, war } = q.act!;
  return [0, 1, 2, 3].map((k) => ({ key: `${q.of}/${id * 4 + k}`, ...manAt(then!, { dead: dead!, fled: fled!, war, front: q.front ?? 1, L, step: STEP }, id * 4 + k, k < 2 ? -STEP / 2 : STEP / 2, k % 2 ? STEP / 2 : -STEP / 2, k >= 2, t) }));
});

test("Men: in a whole fight nobody jumps or flickers, and a second is the same whatever was asked before", () => {
  const s = load();
  let was = new Map(all(s, 0).map((m) => [m.key, m]));
  for (let t = 0.1; t < 39; t += 0.1) {
    const now = all(s, t);
    for (const m of now) {
      const p = was.get(m.key)!;
      assert.ok(Math.hypot(m.x - p.x, m.y - p.y) < 0.36 * L, `${m.key} jumps ${Math.hypot(m.x - p.x, m.y - p.y) / L} lengths at ${t.toFixed(1)}`);
      assert.ok(m.low >= p.low - 1e-9, `${m.key} gets up again at ${t.toFixed(1)}`);
    }
    was = new Map(now.map((m) => [m.key, m]));
  }
  assert.deepEqual(all(load(), 33.3), all(s, 33.3));
});

test("Both sides fight: who is struck fights as well as who struck; the blocks' look does not carry the men's way", () => {
  const s = load();
  const war = (g: string, t: number) => battleBlocks(s, plain, t).filter((q) => q.of.startsWith(g)).map((q) => q.act!.war);
  assert.ok(["rom", "gallier"].every((g) => war(g, 20).every((v) => v === 1) && war(g, 5).every((v) => v === 0)));
  assert.ok(battleBlocks(s, plain, 20).every((q) => q.act!.then === undefined));
  assert.equal(fighters(s, 20).length, battleBlocks(s, plain, 20, "men").length);
});

test("Who has no standing foe near him any more stops striking; without a version the struck side fights too", () => {
  const war = (s: ReturnType<typeof load>, g: string, t: number) => Math.max(...battleBlocks(s, plain, t).filter((q) => q.of.startsWith(g) && !q.fallen).map((q) => q.act!.war));
  const s = load();
  assert.equal(war(s, "rom", 29), 1);
  assert.equal(war(s, "rom", 33), 0, "the Gauls ran at 30");
  const old = load({ version: undefined, meet: undefined, ends: undefined, steps: [{ at: "a", units: ["r"], do: "attack", on: ["g"] }] } as unknown as Partial<Battle>);
  assert.deepEqual(["rom", "gallier"].map((g) => war(old, g, 25)), [1, 1]);
});
