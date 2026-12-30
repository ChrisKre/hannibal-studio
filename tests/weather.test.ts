/** Weather and the light it makes (#773): it comes and goes, claims nothing unsaid, never flickers, and fires become lamps. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { airOf, lightning, type Weather, weather } from "../src/kits/weather/index.ts";

const told = { at: (w: string) => Number(w), place: (p: unknown) => p as [number, number], marks: () => [] };
const X: Weather = { kind: "rain", from: "0", to: "20", assume: "test" };
const now = (x: Weather, t: number) => weather.now(x, t, told, 0);

test("Weather comes slowly, stays, and is gone at its end", () => {
  assert.ok(now(X, 1)!.strength < 0.2);
  assert.equal(now(X, 10)!.strength, 0.7);
  assert.ok(now(X, 19.9)!.strength < 0.01);
  assert.equal(now(X, 20), null);
  assert.equal(now({ ...X, comes: 0 }, 0)!.strength, 0.7, "after a cut it is there at once");
});

test("Weather says what backs it, and snow alone lies", () => {
  const refuse = (more: Partial<Weather>, why: RegExp) => assert.throws(() => weather.check!({ ...X, ...more }, told), why);
  assert.doesNotThrow(() => weather.check!(X, told));
  assert.doesNotThrow(() => weather.check!({ ...X, kind: "snow", strength: 0, lies: 1 }, told));
  refuse({ assume: undefined }, /facts/);
  refuse({ kind: "hail" as never }, /no kind/);
  refuse({ strength: 2 }, /0 to 1/);
  refuse({ lies: 0.5 }, /only snow/);
  refuse({ to: "5" }, /longer/);
});

test("A clear sky is no weather; only a storm has lightning", () => {
  assert.deepEqual(Object.values(airOf([], 7.7)), [0, 0, 0, 0, 0, 0, 0.5]);
  const at = (kind: Weather["kind"], t: number) => airOf([{ kind, strength: 1, lies: 0 }], t);
  const seconds = Array.from({ length: 6000 }, (_, i) => i / 100);
  assert.ok(seconds.some((t) => at("storm", t).flash > 0.8));
  assert.ok(seconds.every((t) => at("rain", t).flash === 0));
  assert.deepEqual(at("clouds", 7.7), { ...airOf([], 7.7), cloud: 1 }, "a grey sky lets nothing fall");
});

test("Lightning strikes at most twice in any second", () => {
  let last = 0;
  const strokes: number[] = [];
  for (let i = 0; i < 60000; i++) {
    const v = lightning(i / 100);
    if (v > last + 0.1) strokes.push(i / 100);
    last = v;
  }
  const starts = strokes.filter((t, i) => !i || t - strokes[i - 1]! > 0.1);
  assert.ok(starts.length > 50);
  for (let i = 2; i < starts.length; i++) assert.ok(starts[i]! - starts[i - 2]! > 1, `three strokes from ${starts[i - 2]}`);
});
