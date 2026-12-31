/** A halted army at its camp (src/kits/halt/): every man keeps his feet on the ground, does his work in time and stands in his place again. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { halt, type HaltNow } from "../src/kits/halt/index.ts";
import { planOf, seenAt } from "../src/kits/halt/plan.ts";
import type { Soldier } from "../src/kits/kit.ts";
import { H } from "../src/scene/blocks.ts";
import type { Pair } from "../src/scene/model.ts";

const now: HaltNow = { groups: [], patrol: [], on: [0, 0], wood: [], gates: [50, 232], palisade: true, built: false, night: true, reach: 24, from: 19, done: 44, sleep: 49, wake: 55, to: 69.5 };
// Two bodies of a hundred men on either side of the middle, and five riders outside.
const foot = [8, -8].flatMap((cx, g) => Array.from({ length: 100 }, (_, i) => ({ id: `${g}/${i}`, x: cx + ((i % 10) - 4.5) * 0.65, y: (Math.floor(i / 10) - 4.5) * 0.65, h: 0, side: "carthage", tall: 1, z: 0, low: 0, flees: false }) as Soldier));
const horse = Array.from({ length: 5 }, (_, i) => ({ ...foot[0]!, id: `r/${i}`, x: i * 2, y: -28 }));
const men = [...foot, ...horse];
const wood: Pair[] = [[-3, 32], [-34, 3]];
const plan = (more: Partial<HaltNow> = {}) => planOf({ ...now, ...more }, men, new Map(men.map((m) => [m.id, [m.x, m.y] as Pair])), wood, new Set(horse.map((m) => m.id)), H);

test("Halt: nobody jumps or runs, and everybody stands in his own place again when the army is to march", () => {
  const p = plan();
  assert.equal(p.ways.length, men.length);
  for (const [i, w] of p.ways.entries()) {
    let was = seenAt(w, now.from);
    assert.ok(Math.hypot(was.x - men[i]!.x, was.y - men[i]!.y) < 0.05, `${w.id} begins in his place`);
    for (let t = now.from + 0.25; t <= now.to + 1; t += 0.25) {
      const q = seenAt(w, t);
      const d = Math.hypot(q.x - was.x, q.y - was.y);
      assert.ok(d < 5 * 0.25, `${w.id} goes ${d.toFixed(2)} heights in a quarter second at ${t}`);
      assert.ok(q.walked >= was.walked - 1e-9 && q.walked - was.walked > 0.5 * d - 0.05, `${w.id}: his feet fit the ground at ${t}`);
      was = q;
    }
    assert.ok(was.back, `${w.id} is back`);
    assert.ok(Math.hypot(was.x - men[i]!.x, was.y - men[i]!.y) < 0.05, `${w.id} ends in his place`);
  }
});

test("Halt: the ditch is dug before the stakes, both leave the gates open, and tents and fires are gone before the march", () => {
  const p = plan();
  assert.ok(p.dug.length > 100 && p.stakes.length > 100 && p.tents.length > 5 && p.fires.length > 5);
  assert.ok(Math.max(...p.dug.map((q) => q.to)) < Math.min(...p.stakes.map((q) => q.at)));
  for (const q of p.dug) assert.ok(q.to - q.from >= 1, "every stretch of the ditch gets dug");
  assert.ok(Math.max(...p.stakes.map((q) => q.at)) <= now.done);
  assert.ok(new Set(p.lit).size === 6, "no more lights than the renderer has lamps");
  for (const q of p.tents) assert.ok(q.down + 2.2 < now.to && q.up < now.done);
  const gate = (Math.PI / 180) * (90 - 50);
  assert.ok(p.stakes.every((q) => Math.abs(q.a - gate) > 0.05));
});

test("Halt: without a palisade nobody digs; the same halt gives the same camp", () => {
  const open = plan({ palisade: false });
  assert.equal(open.dug.length + open.stakes.length, 0);
  assert.ok(open.ways.every((w) => w.parts.every((q) => q.work !== "dig")));
  assert.deepEqual(plan(), plan());
});

test("Halt: too short a halt is refused, and so is a camp without a fact or a guess", () => {
  const told = { at: Number, place: (p: unknown) => p as Pair };
  const x = { groups: ["a"], on: [0, 0] as Pair, from: "1", done: "20", sleep: "24", wake: "28", to: "43", wood: [[90, 0] as Pair], gates: [50], palisade: true };
  assert.throws(() => halt.check!(x, told), /assume/);
  assert.throws(() => halt.check!({ ...x, assume: "test", done: "10" }, told), /the work has 9\.0 s, it needs at least 18/);
  halt.check!({ ...x, assume: "test" }, told);
});

test("Halt: in a camp that stands already nobody builds, by day nobody sleeps, and everybody is back in time", () => {
  const p = plan({ built: true, night: false, done: 19, sleep: 55, wake: 55 });
  assert.ok(p.ways.every((w) => w.parts.every((q) => q.work !== "dig" && !("gone" in q && q.gone))));
  assert.ok(p.dug.every((q) => q.to < now.from) && p.stakes.every((q) => q.at < now.from) && p.tents.every((q) => q.up < now.from));
  assert.ok(new Set(p.ways.flatMap((w) => w.parts.map((q) => q.work))).size > 3, "they do different things");
  for (const w of p.ways) assert.ok(seenAt(w, now.to).back, `${w.id} is back`);
});

test("Halt: on the map each man begins when his unit is there and ends when it leaves, and nobody digs or camps in the water", () => {
  const small = { ...now, reach: 8, gates: [0, 180], from: 0, done: 14, sleep: 18, wake: 21, to: 32 };
  const at = (q: Soldier): Pair => [q.x / 3, q.y / 3];
  const span = new Map(foot.map((q, i): [string, Pair] => [q.id, i < 100 ? [0, 32] : [3, 34]]));
  const p = planOf(small, foot.map((q) => ({ ...q, x: at(q)[0], y: at(q)[1] })), new Map(foot.map((q) => [q.id, at(q)])), [[-12, 0]], new Set(), H, { span, dry: ([x]) => x < 4 });
  assert.ok(p.dug.length > 20 && p.dug.every((q) => Math.cos(q.a) * small.reach < 4));
  assert.ok(p.tents.length > 2 && [...p.tents, ...p.fires].every((q) => q.x < 4));
  for (const w of p.ways) {
    const [since, until] = span.get(w.id)!;
    assert.ok(w.parts[0]!.t0 >= since && seenAt(w, until).back, `${w.id} from ${since} to ${until}`);
  }
});

test("Halt: on the campaign map a halt needs only its army, its seconds and what it rests on", () => {
  const told = { at: Number, place: (p: unknown) => p as Pair };
  const x = { groups: ["a"], from: "1", to: "40", palisade: true, assume: "test" };
  halt.check!(x, told);
  halt.check!({ ...x, sleep: "20", wake: "28" }, told);
  halt.check!({ ...x, built: true, to: "12" }, told);
  assert.throws(() => halt.check!({ ...x, sleep: "20" }, told), /both `sleep` and `wake`/);
  assert.throws(() => halt.check!({ ...x, built: true, done: "12" }, told), /has no `done`/);
  assert.throws(() => halt.check!({ ...x, scale: 2 }, told), /between 0.3 and 1/);
  assert.throws(() => halt.check!({ ...x, to: "9" }, told), /at least/);
});
