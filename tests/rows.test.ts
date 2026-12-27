/** A unit on uneven ground keeps its rows (#531): straight for the slanted camera, on the ground, out of the water. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { inRow, level, wideHeight } from "../src/scene/block-rows.ts";
import { type Footing, TILT } from "../src/scene/block-ground.ts";

const L = 46;
const up = 1 / Math.tan(TILT);
/** Bumps of some tens of metres on a long slope. */
const bumpy: Footing = { shore: () => 5000, height: (x, y) => 0.1 * x + 18 * Math.sin(x / 70) * Math.cos(y / 90) };
const xs = Array.from({ length: 12 }, (_, i) => i * 1.1 * L);
/** How far a row strays from its straight line, as the camera sees it, in block lengths. */
const stray = (y: (x: number) => number) => {
  const seen = xs.map((x) => y(x) + up * bumpy.height(x, y(x)) - up * 0.1 * x);
  const mid = seen.reduce((a, q) => a + q, 0) / seen.length;
  return Math.max(...seen.map((q) => Math.abs(q - mid))) / L;
};

test("Rows: bumps bend a row for the camera, and the unit straightens it", () => {
  const [before, after] = [stray(() => 0), stray((x) => inRow(bumpy, x, 0, L))];
  assert.ok(before > 0.2, `the bumps are high enough to matter: ${before}`);
  assert.ok(after < before / 3, `${after} against ${before}`);
});

test("Rows: level ground and an even slope move nobody", () => {
  for (const height of [() => 12, (x: number, y: number) => 0.3 * x - 0.2 * y]) assert.ok(Math.abs(inRow({ shore: () => 5000, height }, 90, 40, L) - 40) < 0.01);
});

test("Rows: nobody is moved into the water, and the foot reaches the ground all round", () => {
  const bank: Footing = { shore: (_x, y) => y, height: (x, y) => 60 * Math.exp(-((x - 100) ** 2 + (y - 60) ** 2) / 4000) };
  for (let y = 5; y < 300; y += 10) assert.ok(inRow(bank, 100, y, L) > 0, `from ${y} m`);
  assert.equal(inRow(bank, 100, -20, L), -20, "who is on the water stays where he is");
  const { up: u, foot } = level(bumpy, 30, 10, L);
  assert.ok(Math.abs(Math.hypot(...u) - 1) < 1e-9);
  assert.ok(foot >= bumpy.height(30, 10) - bumpy.height(30 - L / 2, 10));
  assert.ok(Math.abs(wideHeight({ shore: () => 1, height: (x) => x }, 7, 0, L) - 7) < 1e-9);
});
