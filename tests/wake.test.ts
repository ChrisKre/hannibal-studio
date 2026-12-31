/** The dashed wake behind a ship of the campaign map (#671): behind it, still on the water, gone after some seconds. */
import assert from "node:assert/strict";
import { test } from "node:test";
import style from "../data/block-style.json" with { type: "json" };
import { foamOf } from "../src/kits/wake/foam.ts";
import { wakeOf } from "../src/kits/wake/index.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { planAt } from "../src/scene/blocks.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const [WIDE, STERN, FADE] = [1e6, 20000, style.campaign.wake.fade_seconds];
/** It lies still for two seconds, sails east for ten and lies still again. */
const sail = (t: number): [number, number] => [15000 * Math.min(10, Math.max(0, t - 2)), 0];
const wake = (t: number) => wakeOf(sail, t, STERN, WIDE, 1);

test("A wake lies behind the ship, begins where it set off, and fades", () => {
  assert.deepEqual(wake(1.5), []);
  const w = wake(8);
  assert.ok(w.length > 3);
  for (const d of w) for (const [x] of d.p) assert.ok(x >= 0 && x <= sail(8)[0] - STERN + 1);
  assert.ok(w[1]!.alpha > w.at(-1)!.alpha, "the older the paler");
  assert.deepEqual(wake(12 + FADE + 1), [], "gone when it has long been at anchor");
});

test("The dashes lie still while the ship goes on", () => {
  const starts = (t: number) => new Set(wake(t).map((d) => Math.round(d.p[0]![0])));
  const later = starts(8.13);
  // The oldest one may have gone meanwhile.
  assert.ok([...starts(8)].slice(0, -1).every((x) => later.has(x)));
});

test("Only the campaign map draws it, and never over the ships that follow", () => {
  const script: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(60).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
  const s = resolve({
    format: 1, title: "T", script: "t", stage: "campaign", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" },
    places: {}, moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [], camera: [{ at: "a", look: [0, 0], width_km: WIDE / 1000 }],
    groups: [{ id: "s", element: "ship", side: "rome", for: "x", count: 2, basis: "invented", keys: [{ at: "a", line: [[-200000, 0], [-140000, 0]], alpha: 1, facing: 90 }, { at: "a +1", seconds: 10, line: [[0, 0], [60000, 0]] }] }],
  } as unknown as SceneFile, script, null);
  const on = (map: boolean): Footing => ({ map, height: () => 0, shore: () => -12800 });
  const p = planAt(s, on(true), 9);
  const ships = p.props.filter((q) => q.kind === "ship");
  assert.equal(ships.length, 2);
  assert.ok(p.flat.dashes.length > 3);
  for (const d of p.flat.dashes) for (const [x, y] of d.p) for (const q of ships) assert.ok(Math.hypot(x - q.x, y - q.y) > 0.5 * q.s);
  assert.equal(planAt(s, on(false), 9).flat.dashes.length, 0);
});

const boat = (t: number, still = false) => {
  // It sets off at second 2, faces east and is carried south as fast as it goes ahead.
  const way = (T: number): [number, number] => (still || T < 2 ? [0, 0] : [6 * (T - 2), -6 * (T - 2)]);
  const gone = (T: number) => Math.hypot(...way(T));
  const [x, y] = way(t);
  return { x, y, foam: foamOf({ x, y, h: 0, s: 60, id: 3, alpha: 1 }, t, way, gone, () => 1, 0, () => 0.5) };
};

test("White water: a boat under way has a trail straight behind its stern, also where the river carries it sideways; one that stands has none", () => {
  assert.equal(boat(30, true).foam.length, 0);
  assert.equal(boat(1.9).foam.length, 0);
  const { x, y, foam } = boat(30);
  const trail = foam.filter((p) => p.x < x - 20);
  assert.ok(trail.length > 20 && foam.some((p) => p.x > x + 20), "a trail and a bow");
  assert.ok(trail.every((p) => Math.abs(p.y - y) < 0.35 * 60), "it leaves the stern, not the side");
  const wide = (from: number, to: number) => Math.max(...trail.filter((p) => x - p.x >= from && x - p.x < to).map((p) => Math.abs(p.y - y)));
  assert.ok(wide(90, 130) > 1.5 * wide(20, 45), "it widens");
  const strong = (from: number, to: number) => Math.max(...trail.filter((p) => x - p.x >= from && x - p.x < to).map((p) => p.alpha));
  assert.ok(strong(90, 130) < 0.5 * strong(30, 60), "it fades");
});

test("White water does not jump from one frame to the next", () => {
  const [a, b] = [boat(30).foam, boat(30 + 1 / 30).foam];
  const at = new Map(a.map((p) => [p.id, p]));
  for (const p of b) {
    const o = at.get(p.id);
    if (o) assert.ok(Math.hypot(p.x - o.x, p.y - o.y) < 0.5 && Math.abs(p.alpha - o.alpha) < 0.1);
    else assert.ok(p.alpha < 0.15, "a new fleck comes in faint");
  }
});
