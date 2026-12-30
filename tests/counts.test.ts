import assert from "node:assert/strict";
import { test } from "node:test";
import type { Footing } from "../src/scene/block-ground.ts";
import { type Block, planAt } from "../src/scene/blocks.ts";
import { blocksFor, countProblems, type Men } from "../src/scene/counts.ts";
import { type Group, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const on: Footing = { map: true, height: () => 0, shore: () => 1e6 };
const script: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(60).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
const army = (men: Men[], more: Partial<Group> = {}) =>
  resolve(
    {
      format: 1, title: "T", script: "t", stage: "campaign", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" },
      places: { hanno: { at: [-90000, -60000], why: "…" } },
      camera: [{ at: "a", look: [0, 0], width_km: 1000 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [{ at: "0", look: "blocks" }],
      groups: [{ id: "h", element: "counter.column", side: "carthage", for: "x", count: 1, basis: "invented", men, keys: [{ at: "a", line: [[0, 0], [0, 0]], alpha: 1 }], ...more }],
    } as unknown as SceneFile,
    script,
    null,
  );
const drawn = (s: ReturnType<typeof army>, t: number) => planAt(s, on, t).blocks;
/** The army's own blocks, without the pale ground under them. */
const at = (s: ReturnType<typeof army>, t: number) => drawn(s, t).filter((b) => b.side !== "trodden");
const foot = (b: Block[]) => b.filter((q) => q.mark !== "slash" && q.mark !== "tusk");
const horse = (b: Block[]) => b.filter((q) => q.mark === "slash");
const MARCH: Men[] = [{ at: "a", foot: 90000, horse: 12000, assume: "test" }, { at: "a +5", seconds: 3, foot: 50000, horse: 9000, assume: "test", leave: [{ foot: 10000, horse: 1000, to: "hanno", stay: true, why: "test" }] }];

test("Counting: one block for 1,000 men, to the nearest thousand, every one the same size: 0.5 % of the picture", () => {
  assert.deepEqual([0, 200, 1499, 1500, 38000].map(blocksFor), [0, 1, 1, 2, 38]);
  const start = drawn(army(MARCH), 0.5);
  const pale = start.filter((b) => b.side === "trodden");
  assert.ok(pale.length > 0 && pale.every((p) => start.some((b) => b.side !== "trodden" && b.x === p.x && b.y === p.y && b.L < p.L && b.H > p.H)), "pale ground lies under blocks, wider and flatter than they are");
  const b = at(army(MARCH), 1);
  assert.equal(foot(b).length, 90);
  assert.equal(horse(b).length, 12);
  for (const q of foot(b)) assert.ok(Math.abs(q.L / 1e6 - 0.005) < 1e-9);
});

test("Counting: no block of a standing army stands in another, and one sign lies over the foot", () => {
  // It looks north: a block is as deep as it is long.
  for (const [f, h] of [[90000, 12000], [50000, 9000], [38000, 8000], [20000, 6000], [7000, 0], [0, 4000]]) {
    const b = at(army([{ at: "a", foot: f!, horse: h!, assume: "test" }]), 1);
    for (const [i, p] of b.entries()) for (const q of b.slice(i + 1)) assert.ok(Math.abs(p.x - q.x) >= (p.W + q.W) / 2 - 1 || Math.abs(p.y - q.y) >= (p.L + q.L) / 2 - 1, `${f} foot, ${h} horse`);
    const parts = new Set(foot(b).map((q) => q.part.map((v) => v.toFixed(4)).join()));
    assert.equal(parts.size, f! / 1000, "each block carries its own part of the one sign");
  }
});

test("Counting: those who leave walk to their place and stay, the lost sink where they stood, the rest close up", () => {
  const s = army(MARCH);
  const soon = at(s, 5.4);
  assert.ok(soon.length > 59 && soon.length <= 102);
  const late = at(s, 20);
  const there = late.filter((q) => Math.hypot(q.x + 90000, q.y + 60000) < 40000);
  assert.equal(there.length, 11);
  assert.equal(late.length, 50 + 9 + 11);
  assert.deepEqual(at(s, 20), at(army(MARCH), 20), "the same second, the same blocks");
});

test("Counting: on the march three files of foot, horse before and behind; no block jumps", () => {
  const s = army([{ at: "a", foot: 38000, horse: 8000, elephants: true, assume: "test" }], { keys: [{ at: "a", line: [[-200000, 0], [-200000, 0]], alpha: 1 }, { at: "a +1", seconds: 20, line: [[250000, 0], [250000, 0]] }] });
  const b = at(s, 14);
  const files = new Set(foot(b).map((q) => Math.round(q.y / 1000)));
  assert.equal(files.size, 3);
  const x = (q: Block[]) => q.map((k) => k.x);
  assert.ok(Math.max(...x(horse(b))) > Math.max(...x(foot(b))) && Math.min(...x(horse(b))) < Math.min(...x(foot(b))));
  assert.equal(b.filter((q) => q.mark === "tusk").length, 1);
  for (let t = 1; t < 28; t += 0.1) {
    const [p, q] = [at(s, t), at(s, t + 0.1)];
    p.forEach((k, i) => assert.ok(Math.hypot(k.x - q[i]!.x, k.y - q[i]!.y) < 9000, `${t.toFixed(1)} s, block ${i}`));
  }
});

test("Counting: an unknown number is one slab, a few people one small piece", () => {
  assert.equal(at(army([{ at: "a", unknown: true, assume: "test" }]), 1).length, 1);
  const few = at(army([{ at: "a", horse: 500, assume: "test" }]), 1);
  assert.deepEqual([few.length, few[0]!.mark], [1, "slash"]);
});

test("Counting: refused without a fact or a reason, when more leave than are lost, off the campaign map; asked for on it", () => {
  assert.throws(() => army([{ at: "a", foot: 1000 }]), /name the facts/);
  assert.throws(() => army([{ at: "a", assume: "test" }]), /give a number/);
  assert.throws(() => army([{ at: "a", foot: 9000, assume: "x" }, { at: "a +2", foot: 8000, assume: "x", leave: [{ foot: 3000, to: "hanno", why: "x" }] }]), /more foot leave/);
  const g = army(MARCH).file.groups;
  assert.equal(countProblems(g, true).length, 0);
  assert.equal(countProblems(g, false).length, 1);
  assert.equal(countProblems(g.map(({ men: _, ...q }) => q as Group), true).length, 1);
});
