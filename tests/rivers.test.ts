/**
 * The painted rivers: which water cells count as the river's banks, and the smoothed lines. Invented data only.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Rivers, Stage } from "../src/web/ground.ts";
import { riverCells, smoothLines } from "../src/web/ground-shapes.ts";
import { banksIn } from "../src/web/painted.ts";

/** A stage of 40 by 30 cells of 20 m; `water` marks river cells in the relief's flag byte. */
function stageWith(water: (x: number, y: number) => boolean): { stage: Stage; relief: Uint8Array } {
  const [w, h, cell] = [40, 30, 20];
  const relief = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) relief[4 * (y * w + x) + 2] = water(x, y) ? 2 : 0;
  const stage = { width: w, height: h, box: { west: 0, north: h * cell, east: w * cell, south: 0, cell } } as unknown as Stage;
  return { stage, relief };
}

test("Banks: river cells joined to a drawn line count, a canal on its own does not; the line is marked as covered", () => {
  // A river four cells wide down column 10-13, and a canal of its own at columns 36-37; a small stream between them, on dry cells.
  const { stage, relief } = stageWith((x) => (x >= 10 && x <= 13) || x === 36 || x === 37);
  // The line runs down the river, 30 m off its middle, with a step every 120 m as on the water grid.
  const pts: [number, number][] = [];
  for (let i = 0; i <= 12; i++) pts.push([12 * 20 + (i % 2 ? 30 : -30), 600 - i * 45]);
  const rivers: Rivers = { km2Min: 100, lines: [{ points: pts, km2: pts.map(() => 5000) }, { points: [[490, 590], [490, 10]], km2: [200, 200] }] };
  const { mask, banked } = riverCells(stage, relief, rivers);
  const at = (x: number, y: number) => mask[y * 40 + x];
  assert.equal(at(11, 0), 1);
  assert.equal(at(13, 29), 1);
  assert.equal(at(36, 15), 0, "a canal not joined to a drawn river is not drawn as river");
  assert.equal(at(5, 15), 0);
  assert.deepEqual(banked, [true, false]);
});

test("Banks fade in between 70 and 40 m a unit", () => {
  assert.equal(banksIn(80), 0);
  assert.equal(banksIn(70), 0);
  assert.equal(banksIn(40), 1);
  assert.ok(banksIn(55) > 0.3 && banksIn(55) < 0.7);
});

test("Lines: the stairs of the water grid are smoothed away, the ends stay, the land above rides along", () => {
  // A staircase of 120 m steps.
  const pts: [number, number][] = [];
  for (let i = 0; i < 20; i++) pts.push([i * 120, Math.floor(i / 2) * 120]);
  const rivers: Rivers = { km2Min: 100, lines: [{ points: pts, km2: pts.map((_, i) => 1000 + i) }] };
  const [line] = smoothLines(rivers);
  assert.deepEqual(line![0]!.slice(0, 2), pts[0]);
  assert.deepEqual(line![line!.length - 1]!.slice(0, 2), pts[pts.length - 1]);
  // No sharp turn is left: every corner turns by less than 30 degrees.
  for (let i = 1; i + 1 < line!.length; i++) {
    const [a, b, c] = [line![i - 1]!, line![i]!, line![i + 1]!];
    const turn = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
    assert.ok(Math.min(turn, 2 * Math.PI - turn) < Math.PI / 6, `corner ${i} turns ${turn}`);
  }
  for (const q of line!) assert.ok(q[2] >= 1000 && q[2] <= 1019);
  assert.equal(smoothLines(rivers), smoothLines(rivers), "smoothed once per stage");
});
