/** Fog over what one side does not know (#672): it covers its outline, opens from where the news comes, and claims nothing unsaid. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Fog, fog } from "../src/kits/fog/index.ts";

const told = { at: (w: string) => Number(w), place: (p: unknown) => p as [number, number], marks: () => [] };
const X: Fog = { side: "rome", points: [[0, 0], [0, 100], [200, 100], [200, 0]], from: "0", to: "10", closes: 1, seconds: 4, opens: [0, 50], assume: "test" };
const banks = (x: Fog, t: number) => fog.now(x, t, told, 0) ?? [];
/** How much of the fog lies over a point, 0 to 1. */
const over = (x: Fog, t: number, a: number, b: number) => 1 - banks(x, t).reduce((k, q) => k * (1 - q.thick * Math.max(0, 1 - Math.hypot(q.at[0] - a, q.at[1] - b) / q.r)), 1);

test("Fog hides all of its land while it stands, and leaves the rest alone", () => {
  for (let a = 10; a < 200; a += 10) for (let b = 10; b < 100; b += 10) assert.ok(over(X, 4, a, b) > 0.75, `${a}, ${b}: ${over(X, 4, a, b)}`);
  assert.equal(over(X, 4, 260, 50), 0);
  const bay: Fog = { ...X, points: [[0, 0], [0, 100], [200, 100], [200, 90], [40, 90], [40, 0]] };
  assert.equal(over(bay, 4, 150, 30), 0, "a hollow of its outline stays clear");
});

test("Fog closes, drifts, opens from its place first, and is gone at its end", () => {
  assert.ok(banks(X, 0.2).reduce((n, q) => n + q.thick, 0) < 0.5 * banks(X, 2).reduce((n, q) => n + q.thick, 0));
  assert.ok(banks({ ...X, closes: 0 }, 0).every((q) => q.thick === 1), "after a cut it stands there at once");
  assert.notDeepEqual(banks(X, 3)[0]!.at, banks(X, 4)[0]!.at);
  assert.ok(over(X, 7.8, 10, 50) < 0.2 && over(X, 7.8, 190, 50) > 0.75);
  assert.ok(banks(X, 9.99).every((q) => q.thick < 0.02));
  assert.equal(fog.now(X, 10, told, 0), null);
});

test("Fog says whose view it is and what backs it", () => {
  const refuse = (more: Partial<Fog>, why: RegExp) => assert.throws(() => fog.check!({ ...X, ...more }, told), why);
  assert.doesNotThrow(() => fog.check!(X, told));
  refuse({ side: "" }, /whose view/);
  refuse({ assume: undefined }, /facts/);
  refuse({ points: [[0, 0], [1, 1]] }, /three places/);
  refuse({ to: "3" }, /longer/);
});
