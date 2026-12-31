/** The land cut open (#942): when it opens and closes, what a scene may not ask of it, and that the side view stands where the map stands. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Cut, cut } from "../src/kits/cuts/index.ts";
import { notInBlocks } from "../src/scene/blocks.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { heightsSaid, roomFor, sideOf, slid } from "../src/web/block-cut.ts";

const told = { at: Number, place: (p: unknown) => p as [number, number] };
const X: Cut = { from: "0", to: "20", on: [0, 50], why: "the slope" };
const now = (t: number, more: Partial<Cut> = {}) => cut.now({ ...X, ...more }, t, told, 0);
const script: Script = { title: "Invented", beats: [{ id: "a", text: "wort ".repeat(30).trim(), see: "-" }] };
const scene = (cuts: Partial<Cut>[], more: object = {}) =>
  resolve({ format: 1, title: "T", script: "s", stage: "t", timing: { words_per_minute: 60, pause: 0, tail: 0, how: "t" }, camera: [{ at: "a", look: [0, 0], width_km: 5 }], groups: [], texts: [], places: {}, cuts: cuts.map((c) => ({ ...X, from: "a +2", to: "a +12", ...c })), ...more } as unknown as SceneFile, script, null);

test("The line runs first, then the land opens, stays open and closes to nothing", () => {
  assert.ok(now(1)!.run > 0 && now(1)!.run < 1 && now(1)!.open === 0);
  assert.equal(now(2)!.run, 1);
  assert.ok(now(3.5)!.open > 0 && now(3.5)!.open < 1);
  assert.equal(now(10)!.open, 1);
  assert.ok(now(19.9)!.open < 0.01 && now(19.9)!.line < 0.01);
  assert.equal(now(20), null);
  assert.equal(now(0, { opens: 0 })!.open, 1, "after a change of view it stands open at once");
});

test("A name stands in the gap as long as it says", () => {
  const names = [{ text: "Hier", on: [0, 0] as [number, number], from: "6", to: "9" }];
  assert.deepEqual([5, 7.5, 10].map((t) => now(t, { names })!.names[0]!.alpha), [0, 1, 0]);
});

test("Refused: no reason, too little time, a gap that leaves no map, two at once, a page on the land, a line outside the picture, a campaign map", () => {
  assert.doesNotThrow(() => scene([{}, { from: "a +12", to: "a +22" }]));
  assert.throws(() => scene([{ why: " " }]), /from the side/);
  assert.throws(() => scene([{ to: "a +5" }]), /longer to open/);
  assert.throws(() => scene([{ gap: 0.9 }]), /0\.2 to 0\.6/);
  assert.throws(() => scene([{ names: [{ text: "Hier", on: "nowhere" }] }]), /nowhere/);
  assert.throws(() => scene([{}, { from: "a +10", to: "a +20" }]), /one at a time/);
  assert.throws(() => scene([{ on: [0, 1500] }]), /middle half/);
  assert.throws(() => scene([{}], { camera: [{ at: "a", look: [0, 0], width_km: 5 }, { at: "a +5", seconds: 2, look: [0, 4000], width_km: 5 }] }), /middle half/, "also when the camera leaves it");
  const group = { id: "g", element: "counter.foot", side: "rome", count: 1, basis: "invented", keys: [{ at: "a", points: [[0, 0]], alpha: 1 }] };
  assert.throws(() => scene([{}], { groups: [group], pages: [{ from: "a +5", to: "a +15", on: [[0, 0]], km: 1, groups: ["g"], why: "test" }] }), /a page lies on the land/);
  assert.match(notInBlocks(scene([{}]).file as unknown as SceneFile, 500)!, /close ground only/);
});

test("From the side a place stands under itself on the map, at its true height, and the gap holds the whole slope through a zoom", () => {
  const [w, h, u] = [1280, 720, 1];
  const hill = (x: number) => 300 * Math.exp(-((x / 600) ** 2));
  const n = now(10)!;
  const views = [{ x: 0, mpu: 3 }, { x: 200, mpu: 4 }];
  const room = roomFor(n, views, hill, w, h, u);
  for (const v of views) {
    const s = sideOf(n, room, v, ([x]) => [w / 2 + (x - v.x) / v.mpu, 360 - hill(x) / (2 * v.mpu)], hill, w, h, u);
    const at = (x: number) => s.profile.reduce((a, p) => (Math.abs(p[0] - (w / 2 + (x - v.x) / v.mpu)) < Math.abs(a[0] - (w / 2 + (x - v.x) / v.mpu)) ? p : a))[1];
    assert.ok(Math.abs(at(-1500) - at(0) - (hill(0) - hill(-1500)) / v.mpu) < 1);
    const y = Math.min(...s.edge.map((p) => p[1]));
    assert.ok(at(0) - 40 > y - room.gap / 2, "men on the top have room");
    assert.ok(s.tall <= h);
  }
  assert.equal(slid(n, room, 51), -room.gap / 2);
  assert.equal(slid(n, room, 49), room.gap / 2);
});

test("The picture says how many times too high it draws, and nothing where the heights are true", () => {
  assert.deepEqual([3, 2.4, 1].map(heightsSaid), ["Höhe dreifach gezeichnet", "Höhe 2,4-fach gezeichnet", null]);
});
