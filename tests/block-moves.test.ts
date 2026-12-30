/**
 * Blocks with weight (src/scene/block-moves.ts): only a scene all in blocks has them; nobody jumps or stands in another; the
 * order alone says who falls; a fallen block lies on its side; each kind of troops goes its own way.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Battle, battleBlocks, battleFilms, battleProblems, LENGTH } from "../src/scene/battle.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { falling, flees, shared, shoves, stride, surge, weighty } from "../src/scene/block-moves.ts";
import { planAt } from "../src/scene/blocks.ts";
import { resolve, type Scene, type SceneFile, type Script } from "../src/scene/model.ts";

const flat: Footing = { height: () => 0, shore: () => 5000 };
const SIZES: Record<string, [number, number]> = { foot: [25, 5], legion: [36, 6], gauls: [25, 5], horse: [12, 4], numidians: [12, 4], elephants: [4, 2] };
/** A unit: across and ahead of the battle's middle in block lengths, and where it looks. */
const unit = (id: string, group: string, kind: string, across: number, ahead: number, facing: number) => ({ id, group, piece: `block.${kind}`, blocks: SIZES[kind]![0], files: SIZES[kind]![1], at: [across * LENGTH, ahead * LENGTH] as [number, number], facing });
const load = (seconds: number, battle: Partial<Battle>, look = "blocks", from = "k"): Scene => {
  const script = { title: "t", beats: [{ id: "k", text: "Sie kämpfen.", see: "They fight", pace: { seconds, sentences: [0] } }] } as unknown as Script;
  const group = (id: string, side: string, y: number) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", keys: [{ at: "k", points: [[0, y]], alpha: 1 }] });
  return resolve({
    format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" }, camera: [{ at: "k", look: [0, 0], width_km: 8 }], texts: [],
    troops: [{ at: 0, look }], groups: [group("green", "carthage", -500), group("red", "rome", 500), group("gaul", "gauls", 900)],
    battles: [{ id: "b", from, at: [0, 0], ahead: 0, version: 3, assume: "invented", steps: [], ...battle }],
  } as unknown as SceneFile, script, null);
};
const FIGHT: Partial<Battle> = {
  units: [unit("c0", "green", "foot", -4, -6, 0), unit("c1", "green", "foot", 4, -6, 0), unit("r0", "red", "foot", -4, 3, 180), unit("r1", "red", "foot", 4, 3, 180), unit("h", "green", "horse", 16, -10, 0)],
  meet: [{ units: ["c0", "c1"], on: ["r0", "r1"], contact: "k +10" }, { units: ["h"], on: ["r1"], from: "left", contact: "k +15" }],
  ends: [{ units: ["r1"], at: "k +22", how: "flee" }],
};
const fight = load(27, FIGHT);

test("Weight: only a scene that shows blocks from beginning to end has it", () => {
  assert.equal(weighty({ troops: [{ at: "0", look: "blocks" }] }), true);
  for (const troops of [[], [{ at: "0", look: "men" as const }], [{ at: "0", look: "blocks" as const }, { at: "k", look: "men" as const }]]) assert.equal(weighty({ troops }), false);
});

test("Weight: a second gives the same picture whatever was asked before", () => {
  const first = battleBlocks(fight, flat, 17.37);
  for (const t of [25, 3, 17.4]) battleBlocks(fight, flat, t);
  assert.deepEqual(battleBlocks(fight, flat, 17.37), first);
  assert.deepEqual(battleBlocks(load(27, FIGHT), flat, 17.37), first);
});

test("Weight: nobody jumps, nobody stands in another, and they lean and hop", () => {
  let [lean, hop] = [0, 0];
  let last = new Map<number, [number, number]>();
  for (let i = 0; i < 26 * 30; i++) {
    const up = battleBlocks(fight, flat, i / 30).filter((b) => !b.fallen);
    for (const b of up) {
      const was = last.get(b.act!.id);
      if (was) assert.ok(Math.hypot(b.x - was[0], b.y - was[1]) < 0.22 * LENGTH, `block ${b.act!.id} jumps at ${(i / 30).toFixed(2)} s`);
      [lean, hop] = [Math.max(lean, Math.abs(b.pitch!), Math.abs(b.roll!)), Math.max(hop, b.z - b.H / 2)];
    }
    last = new Map(up.map((b) => [b.act!.id, [b.x, b.y]]));
    if (i % 6 === 0) up.forEach((p, k) => up.slice(k + 1).forEach((q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > (Math.min(p.L, p.W) + Math.min(q.L, q.W)) / 2 - 0.2 * LENGTH, `two stand in one another at ${(i / 30).toFixed(2)} s`)));
  }
  assert.ok(lean > 0.25 && lean < 0.8 && hop > 0.15 * LENGTH, `${lean}, ${hop}`);
});

test("Weight: as many fall as without it, and they lie on their side without a sign", () => {
  const men = load(27, FIGHT, "men");
  const dead = (s: Scene) => battleFilms(s)[0]!.men.filter((m) => m.died < Infinity).length;
  assert.ok(Math.abs(dead(fight) - dead(men)) <= 1, `${dead(fight)}, ${dead(men)}`);
  const lie = battleBlocks(fight, flat, 26).filter((b) => b.act!.dead! > 3);
  assert.ok(lie.length > 4);
  for (const b of lie) {
    assert.ok(Math.abs(Math.max(Math.abs(b.pitch!), Math.abs(b.roll!)) - Math.PI / 2) < 0.01 && b.front === 0 && b.fallen === 1);
    assert.ok(b.z > 0 && b.z < 0.4 * LENGTH, "it lies on the ground");
  }
  assert.deepEqual(battleProblems(fight), []);
});

test("Weight: a block falls over its own edge, which stays where it was", () => {
  for (const [way, long] of [[0, false], [Math.PI, false], [Math.PI / 2, false], [0.2, true]] as const) {
    const half = falling([10, 8, 6], 0.4, way, long);
    const off = Math.abs(half.ahead) + Math.abs(half.side);
    assert.ok(off > 0 && half.up > 3, "on its edge it is higher than it stood");
    if (!long) assert.ok(Math.sign(half.ahead || half.side) === (way === Math.PI ? -1 : 1), "away from the blow");
    assert.equal(half.ahead !== 0, !long && way !== Math.PI / 2);
  }
});

test("Weight: ground is given in shoves, all of it by the end; a side's losses are rounded once", () => {
  assert.ok(shoves(10, 18, 2).length === 4);
  let was = 0;
  for (let t = 10; t <= 18; t += 0.05) {
    const now = surge(10, 18, 2, t);
    assert.ok(now >= was - 1e-9);
    was = now;
  }
  assert.ok(surge(10, 18, 2, 10) === 0 && surge(10, 18, 2, 18) > 0.999);
  assert.deepEqual([...shared(new Map([["a", 1.44], ["b", 1.44], ["c", 1.44]])).values()], [2, 1, 1]);
  assert.ok(flees(4, 5, 0, 5, -1, 1) < flees(0, 5, 4, 5, -1, 1), "the rear and the weak end run first");
});

test("Weight: the ranks step one after another, and a unit moved faster than anyone walks hardly hops", () => {
  const L = LENGTH;
  const at = (rank: number, speed = 0.8 * L) => stride("block.foot", 100, speed, L, rank, 0, 0);
  assert.ok(Math.abs(at(0).up - at(1).up) > 0.02 * L || Math.abs(at(1).up - at(2).up) > 0.02 * L);
  assert.equal(at(0, 0).up, 0);
  assert.equal(at(0, 9 * L).up, 0);
});

test("Weight: a unit is as large on its way as in its fight", () => {
  const s = load(27, { ...FIGHT, meet: [{ units: ["c0", "c1"], on: ["r0", "r1"], contact: "k +16" }], ends: [] }, "blocks", "k +5");
  const size = (t: number) => planAt(s, flat, t).blocks.find((b) => b.of === "green/0")!.L;
  assert.ok(Math.abs(size(4.9) - size(8)) < 0.01 * size(8), `${size(4.9)}, ${size(8)}`);
});

test("Kinds: light horse circles before its foe, elephants go through and push the ranks aside, a legion shuts its gaps", () => {
  const light = load(22, { units: [unit("a", "green", "numidians", 0, -10, 0), unit("r", "red", "foot", 0, 3, 180)], meet: [{ units: ["a"], on: ["r"], contact: "k +9", stays: true }] });
  const men = (s: Scene, id: string, t: number) => battleBlocks(s, flat, t).filter((b) => battleFilms(s)[0]!.men[b.act!.id]!.u.id === id && !b.fallen);
  const later = new Map(men(light, "a", 18).map((b) => [b.act!.id, b]));
  const gone = men(light, "a", 14).filter((b) => later.has(b.act!.id)).map((b) => Math.hypot(b.x - later.get(b.act!.id)!.x, b.y - later.get(b.act!.id)!.y));
  assert.ok(gone.every((d) => d > 1.2 * LENGTH), "each rides on");

  const heavy = load(34, { units: [unit("a", "green", "elephants", 0, -9, 0), unit("r", "red", "foot", 0, 3, 180)], steps: [{ at: "k +1", units: ["a"], do: "march", to: [[0, 20 * LENGTH]] }] });
  const wide = (t: number) => Math.max(...men(heavy, "r", t).map((b) => Math.abs(b.x)));
  const middle = (id: string, t: number) => men(heavy, id, t).reduce((a, b) => a + b.y, 0) / men(heavy, id, t).length;
  assert.ok(middle("a", 33) > middle("r", 33) + 3 * LENGTH && middle("r", 33) < middle("r", 1) + 4 * LENGTH, `they come through: ${middle("a", 33)}, ${middle("r", 33)}`);
  assert.ok(Math.max(...Array.from({ length: 14 }, (_, i) => wide(8 + i))) > wide(1) + 0.3 * LENGTH, "the ranks part");

  const legion = load(22, { units: [unit("a", "gaul", "gauls", 0, -8, 0), unit("r", "red", "legion", 0, 3, 180)], meet: [{ units: ["a"], on: ["r"], contact: "k +12" }] });
  const span = (t: number) => Math.max(...men(legion, "r", t).map((b) => b.x)) - Math.min(...men(legion, "r", t).map((b) => b.x));
  assert.ok(span(8) > span(16) + 0.5 * LENGTH, `${span(8)}, ${span(16)}`);
});
