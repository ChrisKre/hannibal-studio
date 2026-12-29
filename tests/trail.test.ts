/** The trodden trail behind an army of the campaign map (#667): where it walked, not where it will go, and not over a cut. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Footing } from "../src/scene/block-ground.ts";
import { planAt } from "../src/scene/blocks.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const on: Footing = { map: true, height: () => 0, shore: () => 12800 };
const script: Script = { title: "T", language: "de", beats: ["a", "b"].map((id) => ({ id, text: Array(60).fill("Wort").join(" "), see: "…", without_fact: "label" })) };
const scene = (b?: [number, number]) =>
  resolve({
    format: 1, title: "T", script: "t", stage: "campaign", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" },
    places: {}, moods: [], texts: [], falls: [], flashes: [], arrows: [],
    camera: [{ at: "a", look: [0, 0], width_km: 1000 }, ...(b ? [{ at: "b", look: [0, 0], width_km: 1000 }] : [])],
    troops: [{ at: "a", look: "men" }],
    groups: [{ id: "h", element: "counter.column", side: "carthage", for: "x", count: 1, basis: "invented", men: [{ at: "a", foot: 40000, assume: "test" }],
      keys: [{ at: "a", line: [[-300000, 0], [-300000, 0]], alpha: 1 }, { at: "a +3", seconds: 20, line: [[250000, 0], [250000, 0]] }, ...(b ? [{ at: "b", line: [b, b] }] : [])] }],
  } as unknown as SceneFile, script, null);
const plan = (s: ReturnType<typeof scene>, t: number) => planAt(s, on, t);
const bare = (s: ReturnType<typeof scene>, t: number, x: number, y = 0): number => {
  const q = plan(s, t).trodden;
  if (!q) return 0;
  const [i, j] = [Math.round(((x - q.at[0] + q.wide / 2) / q.wide) * q.n), Math.round(((q.at[1] - y + q.wide / 2) / q.wide) * q.n)];
  return q.worn[j * q.n + i]!;
};

test("A trail lies where the army has walked, and nowhere before it sets off, ahead of it or beside it", () => {
  const s = scene();
  assert.equal(plan(s, 1).trodden, null);
  const banner = 0;
  const half = Array.from({ length: 200 }, (_, i) => i / 10 + 3).find((t) => plan(s, t).leaders.length ? plan(s, t).leaders[0]!.x >= banner : plan(s, t).trodden && bare(s, t, -20000) > 0)!;
  assert.ok(half > 5 && half < 23);
  assert.ok(bare(s, half, -200000) > 0.5, "well behind it is bare");
  assert.ok(bare(s, half, -20000) < bare(s, half, -200000), "right behind the first only few have passed");
  assert.equal(bare(s, half, 60000), 0);
  assert.equal(bare(s, half, -200000, 20000), 0);
});

test("A cut ends a trail only where the army stands elsewhere after it", () => {
  const cut = scene().beats[1]!.start;
  assert.equal(plan(scene([-100000, 200000]), cut + 1).trodden, null, "put elsewhere, nothing leads there");
  assert.ok(bare(scene([250000, 0]), cut + 1, 0) > 0.3, "the same place in a new picture keeps its trail");
});

test("A trail fades and stays, woods do not grow back on it, and the same second gives the same ground", () => {
  const s = scene();
  const [soon, late] = [bare(s, 24, 100000), bare(s, 55, 100000)];
  assert.ok(late > 0.3 && late < soon, `${soon} ${late}`);
  assert.ok(plan(s, 24).units.some(([x]) => Math.abs(x + 100000) < 20000), "woods keep clear of the way behind it");
  const once = plan(s, 14).trodden!.worn;
  plan(s, 40);
  assert.deepEqual(plan(s, 14).trodden!.worn, once);
  assert.deepEqual(plan(scene(), 14).trodden!.worn, once);
});
