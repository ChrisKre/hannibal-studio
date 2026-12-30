/**
 * The people a collection's piece brings with it, measured man by man like the troops (#863): a train that turns or goes back, a ring of
 * wagons that is stormed, a unit that comes up to a rampart. Speeds are heights of a man a second.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ringReach } from "../src/kits/wagon-ring/index.ts";
import { LENGTH } from "../src/scene/battle.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { manOf, planAt } from "../src/scene/blocks.ts";
import { figures } from "../src/scene/figures.ts";
import { menProblems, menSpans } from "../src/scene/men-check.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const flat: Footing = { height: () => 0, shore: () => 3000 };
const script = { title: "T", language: "de", beats: [{ id: "a", text: Array(120).fill("wort").join(" "), see: "…", without_fact: "label" }] } as unknown as Script;
const scene = (groups: unknown[], more: object = {}) =>
  resolve({ format: 1, title: "T", script: "t", stage: "s", troops: [{ at: "a", look: "men" }], timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, camera: [{ at: "a", look: [0, 0], width_km: 4 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], groups, ...more } as unknown as SceneFile, script, null);
const said = (s: ReturnType<typeof scene>) => menProblems(s, menSpans(s, flat, [[1, 55]]));
type Place = [number, number];
/** A group that goes from place to place, so many heights of a man a second. */
const goes = (element: string, way: Place[], pace: number, tall: number) => {
  let t = 0;
  return { id: "zug", element, side: "gauls", count: 1, basis: "invented", keys: way.map((p, i) => {
    const [from, q] = [t, i ? way[i - 1]! : p];
    const seconds = Math.hypot(p[0] - q[0], p[1] - q[1]) / (pace * tall);
    t += seconds;
    return { at: `a +${from.toFixed(3)}`, seconds, line: [p, p], ease: "linear", alpha: 1, facing: 270 };
  }) };
};
const tall = figures(planAt(scene([goes("trek", [[0, 0]], 1, 20)]), flat, 1).blocks, 1)[0]!.tall;

test("Men of a train: round corners and straight back again nobody is thrown to the other side", () => {
  for (const element of ["trek", "people"]) {
    assert.deepEqual(said(scene([goes(element, [[1000, 0], [-1000, 0], [-1000, -600], [1000, -600]], 2.5, tall)])), [], `${element} round two corners`);
    assert.deepEqual(said(scene([goes(element, [[700, 0], [-700, 0], [700, 0]], 1.5, tall)])), [], `${element} back the way it came`);
  }
});

test("Men of a ring of wagons: when it is stormed its people run with steps of their own", () => {
  const R = ringReach() * manOf(LENGTH);
  const foot = (id: string, side: string, x: number) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", keys: [{ at: "a", seconds: 0, line: [[x, 0], [x, 0]], alpha: 1, facing: 270 }] });
  const s = scene([{ ...foot("burg", "gauls", 0), element: "wagon-ring" }, foot("g", "gauls", 0), foot("r", "rome", -1500)], { battles: [{
    id: "b", from: "a", at: [0, 0], ahead: 270, version: 1, assume: "test", walls: [{ group: "burg", until: "a +28" }],
    units: [{ id: "in", group: "g", blocks: 18, files: 6, at: [0, R - 60], facing: 0 }, { id: "out", group: "r", blocks: 18, files: 6, at: [0, R + 500], facing: 180 }],
    steps: [{ at: "a +1", do: "attack", units: ["out"], on: ["in"], pace: "charge" }, { at: "a +30", do: "give", units: ["in"], lengths: 6, until: "a +45" }],
  }] });
  assert.deepEqual(said(s), []);
  const ran = planAt(s, flat, 34).blocks.filter((b) => b.act?.folk && b.act.go > 0.5);
  assert.ok(ran.length > 10 && ran.every((b) => b.act!.walked > 0), "they do run");
});

test("Men on a rampart: a unit that comes up to it and spreads along it steps as far as it goes", () => {
  const s = scene([{ ...goes("counter.foot", [[500, -900], [500, 0]], 1.2, tall), side: "rome" }], { ramparts: [{ side: "rome", points: [[3000, 0], [0, 0], [-3000, 0]], from: "a", to: "a.end", assume: "test" }] });
  assert.deepEqual(said(s), []);
});
