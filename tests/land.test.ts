/**
 * The `land` layer's pixels (src/web/land.ts): a pure function of the stage's heights and flags, nothing on water,
 * little on steep ground, hatching at every scale with its spacing kept on screen; and how far it is in by scale.
 * The toy stage is invented for the test.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { hatchPeriod, landIn, landPixel, levelFor, levelsFor, mpuOf } from "../src/web/land.ts";
import { HANNIBAL, themeFor } from "../src/web/theme.ts";

const st = HANNIBAL.land!;
// 200 x 200 cells of 20 m: flat meadow at 100 m in the west, a river surface down x = 50, a slope too steep for fields, tracks or woods in the east.
const [w, h, cell, top] = [200, 200, 20, 2500];
const relief = new Uint8Array(w * h * 4);
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const z = x < 120 ? 100 : 100 + (x - 120) * 25;
    relief.set([160, Math.round(Math.sqrt(z / top) * 255), x === 50 ? 2 : 0, 255], 4 * i);
  }
const src = { stage: { box: { west: 0, east: w * cell, south: -h * cell, north: 0, cell }, width: w, height: h, relief: { flat: 160, top }, saddle: null }, relief };
const at = (cx: number, cy: number) => [cx * cell, -cy * cell] as const;

test("Land: the same place gives the same pixel; water gives none", () => {
  const [x, y] = at(30, 100);
  assert.deepEqual(landPixel(src, st, x, y, 4), landPixel(src, st, x, y, 4));
  const wet = landPixel(src, st, ...at(50, 100), 4);
  assert.equal(wet.land[3], 0);
  assert.equal(wet.hatch[3], 0);
});

test("Land: patches and hatching lie on level ground, little on steep ground", () => {
  const sum = (x0: number, x1: number, key: "land" | "hatch") => {
    let s = 0;
    for (let cy = 20; cy < 180; cy += 3) for (let cx = x0; cx < x1; cx += 3) s += landPixel(src, st, ...at(cx, cy), 4)[key][3]!;
    return s;
  };
  assert.ok(sum(5, 45, "land") > 5 * sum(150, 190, "land"), "level meadow far richer than the steep slope");
  assert.ok(sum(5, 45, "hatch") > 0, "hatched on level ground");
  assert.equal(sum(150, 190, "hatch"), 0, "no hatching on steep ground");
});

test("Land: hatching stays at coarse pixels, at a wider spacing", () => {
  let fine = 0;
  let coarse = 0;
  for (let cy = 20; cy < 180; cy += 2)
    for (let cx = 5; cx < 45; cx += 2) {
      fine += landPixel(src, st, ...at(cx, cy), 4).hatch[3]!;
      coarse += landPixel(src, st, ...at(cx, cy), 32).hatch[3]!;
    }
  assert.ok(fine > 0);
  assert.ok(coarse > 0, "hatched at 32 m a pixel too");
});

test("Land: the same land at every width a film uses; only the fine woods give way", () => {
  for (const km of [3, 8, 12, 25, 40, 52, 96]) assert.equal(landIn(st, mpuOf(km)).land, 1, `${km} km`);
  assert.equal(landIn(st, mpuOf(600)).land, 0, "the campaign map shows none");
  assert.equal(landIn(st, mpuOf(12)).woods, 1);
  assert.equal(landIn(st, mpuOf(40)).woods, 0);
  // The hatching keeps its spacing in pixels at every tile level.
  for (const mpp of [4, 8, 16, 32, 64]) assert.ok(Math.abs(hatchPeriod(st, mpp) / mpp - 4.5) < 0.01, `${mpp} m a pixel`);
  // Levels: the finer one at most a screen pixel, crossfaded to the next coarser.
  const l = levelsFor(mpuOf(30), 1.5);
  assert.ok(l.fine <= mpuOf(30) / 1.5 && l.coarse === 2 * l.fine && l.f >= 0 && l.f < 1);
  assert.ok(levelFor(mpuOf(5), 1.5) < levelFor(mpuOf(30), 1.5), "finer tiles closer in");
  assert.ok(themeFor(HANNIBAL, "campaign").land, "every stage of the theme has land; the campaign map is too wide to show it");
});
