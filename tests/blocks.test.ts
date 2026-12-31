/**
 * The block style in the studio (#434, #435): the drawing plan and the ground without a browser, on an invented scene
 * and an invented stage; the picture and the editor in headless Chrome.
 */
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { chromePath } from "../src/map/stills.ts";
import type { Projection } from "../src/geo/projection.ts";
import { borderBlocks, citiesOf, landUnder, MAP, realmsOf } from "../src/scene/block-map.ts";
import { blockGround, distance, type Footing, footing, heights, held, isOpen, TILT, joinedRivers } from "../src/scene/block-ground.ts";
import { type Block, clearings, notInBlocks, planAt, sizeAt } from "../src/scene/blocks.ts";
import { sceneStills } from "../src/scene/command.ts";
import { resolve, type Scene, type SceneFile, type Script } from "../src/scene/model.ts";
import { sceneList, startStudio } from "../src/studio/serve.ts";
import { two } from "../src/web/block-material.ts";
import type { Rivers, Stage } from "../src/web/ground.ts";
import { drive } from "./drive.ts";
import { MeshToonMaterial } from "three";

const ROOT = join(import.meta.dirname, "..");
const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const script: Script = { title: "Invented", beats: [{ id: "eins", text: "Ein zwei drei vier fünf sechs sieben acht neun zehn.", see: "A march" }, { id: "zwei", text: "Elf zwölf dreizehn vierzehn fünfzehn sechzehn.", see: "A halt" }] };
const group = (id: string, element: string, side: string, keys: object[], more: object = {}) => ({ id, element, side, count: 1, basis: "invented", keys, ...more });
const file = (groups: object[]): SceneFile =>
  ({
    format: 1, title: "Erfunden", script: "s", stage: "test",
    timing: { words_per_minute: 60, pause: 0, tail: 12, how: "test" },
    camera: [{ at: "eins", look: [0, 0], width_km: 5 }],
    groups, texts: [], places: {}, flashes: [], smoke: [], arrows: [], moods: [], time: [], near: [],
    // These tests are about blocks, whatever look the series has.
    troops: [{ at: "0", look: "blocks" }],
  }) as unknown as SceneFile;
const scene = (...groups: object[]): Scene => resolve(file(groups), script, null);
/** Level land with a river along x = 1000, 200 m wide. */
const plain: Footing = { height: () => 0, shore: (x) => Math.abs(x - 1000) - 100 };
const stand = (x: number, y: number) => [{ at: "eins", points: [[x, y]], alpha: 1 }];
const spread = (L: Block[], k: "x" | "y") => Math.max(...L.map((b) => b[k])) - Math.min(...L.map((b) => b[k]));

test("Block plan: a second gives the same list whatever was asked before it; every unit is one body of one side", () => {
  const groups = [group("a", "counter.foot", "carthage", stand(-1000, 0)), group("b", "counter.foot", "gauls", stand(-600, 0)), group("c", "counter.foot", "rome", stand(-200, 0)), group("d", "counter.horse", "carthage", stand(200, 0))];
  const s = scene(...groups);
  const first = planAt(s, plain, 3.3);
  for (const t of [9, 0, 5.1]) planAt(s, plain, t);
  assert.deepEqual(planAt(s, plain, 3.3), first);
  assert.deepEqual(planAt(scene(...groups), plain, 3.3), first, "a scene loaded again");
  // data/block-style.json, `large`: foot, Gauls and a legion 3 × 3, heavy horse 3 × 2.
  assert.deepEqual(first.blocks.reduce<Record<string, number>>((n, b) => ({ ...n, [`${b.side} ${b.mark}`]: (n[`${b.side} ${b.mark}`] ?? 0) + 1 }), {}), { "carthage x": 9, "gauls x": 9, "rome x": 9, "carthage slash": 6 });
  // Close up every block carries the whole mark; on the campaign map the parts of one mark cover the unit once (27 Dec 2026).
  assert.ok(first.blocks.every((b) => b.part.join() === "0,0,1,1"));
  assert.equal(new Set(planAt(s, { ...plain, map: true }, 3.3).blocks.slice(0, 25).map((b) => b.part.join())).size, 25);
});

test("Block plan: large blocks only where a scene is drawn as blocks throughout; with small men and on the campaign map a unit stays as it was", () => {
  const one = file([group("a", "counter.foot", "carthage", stand(-1000, 0))]);
  const count = (f: SceneFile, on = plain) => planAt(resolve(f, script, null), on, 3.3).blocks.filter((b) => b.side === "carthage").length;
  assert.equal(count(one), 9);
  assert.equal(count({ ...one, troops: [{ at: "0", look: "men" }] }), 25);
  assert.equal(count({ ...one, troops: [{ at: "0", look: "blocks" }, { at: "zwei", look: "men" }] }), 25, "one that changes its look keeps its units");
  assert.equal(count(one, { ...plain, map: true }), 25);
});

test("Block plan: units keep their size on the screen close up, and are smaller on wide pictures, without a jump", () => {
  const s = scene(group("a", "counter.foot", "carthage", stand(0, 0)));
  const at = (km: number) => spread(planAt(s, plain, 1, { x: 0, y: 0, mpu: (km * 1000) / 1280 }).blocks, "y") / ((km * 1000) / 1280);
  assert.ok(Math.abs(at(3) / at(5) - 1) < 0.02);
  assert.ok(at(20) < 0.55 * at(5) && at(20) > 0.4 * at(5), String(at(20) / at(5)));
  for (let mpu = 2; mpu < 80; mpu *= 1.05) assert.ok(sizeAt(mpu) - sizeAt(mpu * 1.05) < 0.05);
});

test("Block plan: the army marches as a column along its way and closes up after the halt; a unit never jumps", () => {
  const s = scene(group("h", "counter.column", "carthage", [{ at: "eins", points: [[-1300, 0]], alpha: 1 }, { at: "eins +0.5", seconds: 9, points: [[-300, 0]], ease: "linear" }]));
  const [march, rest] = [planAt(s, plain, 8).blocks, planAt(s, plain, s.seconds).blocks];
  assert.ok(spread(march, "x") > 2 * spread(march, "y"), "a column on the march");
  assert.ok(spread(rest, "x") < 1.5 * spread(rest, "y"), "a square at rest");
  // The sign: on every block of the column, on the front row of the square (#551).
  assert.ok(march.every((b) => b.front! > 0.95), "a column carries its sign on every block");
  const front = rest.filter((b) => b.front! > 0.99);
  assert.ok(front.length < rest.length / 2 && rest.every((b) => b.front! > 0.99 || b.front! < 0.01), `${front.length} of ${rest.length} carry it at rest`);
  assert.ok(Math.min(...front.map((b) => b.x)) > Math.max(...rest.filter((b) => !front.includes(b)).map((b) => b.x)), "the front looks where it went");
  let before = planAt(s, plain, 0).blocks;
  for (let t = 1 / 30; t < s.seconds; t += 1 / 30) {
    const now = planAt(s, plain, t).blocks;
    now.forEach((b, i) => assert.ok(Math.hypot(b.x - before[i]!.x, b.y - before[i]!.y) < 25, `block ${i} at ${t.toFixed(2)} s: ${Math.hypot(b.x - before[i]!.x, b.y - before[i]!.y).toFixed(0)} m in one picture`));
    before = now;
  }
});

/** Block by block from picture to picture, 30 a second: the longest step in metres and the largest turn in degrees. */
function motion(s: Scene, from: number, to: number, n = Infinity): { step: number; turn: number } {
  const out = { step: 0, turn: 0 };
  let before = planAt(s, plain, from).blocks.slice(0, n);
  for (let t = from + 1 / 30; t < to; t += 1 / 30) {
    const now = planAt(s, plain, t).blocks.slice(0, n);
    if (now.length === before.length)
      now.forEach((b, i) => {
        const o = before[i]!;
        out.step = Math.max(out.step, Math.hypot(b.x - o.x, b.y - o.y));
        out.turn = Math.max(out.turn, (Math.abs(Math.atan2(Math.sin(b.h - o.h), Math.cos(b.h - o.h))) * 180) / Math.PI);
      });
    before = now;
  }
  return out;
}

test("Block plan: a unit put somewhere else at once is there whole; no rank trails across the map (#505)", () => {
  const s = scene(group("a", "counter.foot", "carthage", [{ at: "eins", points: [[-9000, 0]], alpha: 1 }, { at: "eins +5.1", points: [[-3000, 0]] }]));
  assert.ok(spread(planAt(s, plain, 5.05).blocks, "x") < 400);
  for (const t of [5.15, 5.3, 5.6]) assert.ok(spread(planAt(s, plain, t).blocks, "x") < 400, `at ${t}`);
  const back = scene(group("a", "counter.foot", "carthage", [{ at: "eins", points: [[-9000, 0]], alpha: 1 }, { at: "eins +5", alpha: 0 }, { at: "eins +5.3", points: [[-3000, 0]], alpha: 1 }]));
  for (const t of [5.35, 5.6, 5.9]) assert.ok(spread(planAt(back, plain, t).blocks, "x") < 400, `gone and back, at ${t}`);
});

test("Block plan: a unit that turns back wheels, it never spins (#506)", () => {
  const s = scene(group("a", "counter.foot", "carthage", [{ at: "eins", points: [[-6000, 0]], alpha: 1 }, { at: "eins", seconds: 6, points: [[-5200, 0]] }, { at: "eins +6", seconds: 6, points: [[-6000, 0]] }]));
  assert.ok(motion(s, 0, 12).turn < 5, String(motion(s, 0, 12).turn));
});

test("Block plan: a unit that has marched and then stands for minutes goes on looking the way it went (#977)", () => {
  // It goes west, away from the river near it, and halts for two minutes and more.
  const f = file([group("a", "counter.foot", "carthage", [{ at: "eins", points: [[600, 0]], alpha: 1 }, { at: "eins +1", seconds: 8, points: [[0, 0]], ease: "linear" }])]);
  const s = resolve({ ...f, timing: { ...f.timing, tail: 170 } }, script, null);
  const west = (t: number) => Math.cos(planAt(s, plain, t).blocks[0]!.h);
  assert.ok(s.seconds > 180);
  for (let t = 12; t < s.seconds; t += 4) assert.ok(west(t) < -0.99, `at ${t} s it looks ${west(t)}`);
});

test("Block plan: a column forms without one block passing through another (#508)", () => {
  const s = scene(group("h", "counter.column", "carthage", [{ at: "eins", points: [[-9000, 0]], alpha: 1 }, { at: "eins +1", seconds: 14, points: [[-7600, 0]] }]));
  let least = Infinity;
  for (let t = 1; t < s.seconds; t += 0.1) {
    const L = planAt(s, plain, t).blocks;
    L.forEach((b, i) => L.slice(i + 1).forEach((c) => (least = Math.min(least, Math.hypot(b.x - c.x, b.y - c.y) / b.L))));
  }
  assert.ok(least > 0.75, `two middles ${least.toFixed(2)} of a block apart`);
});

test("Block plan: a unit whose foe dies, or who meets a second one, turns and leans over; it never jumps (#507)", () => {
  const f = file([group("a", "counter.foot", "carthage", stand(-6000, 0)), group("b", "counter.foot", "gauls", [{ at: "eins", points: [[-5740, 60], [-6100, -320]], alpha: 1 }], { count: 2 }), group("c", "counter.foot", "carthage", stand(-5480, 0))]);
  f.fights = [
    { a: "a", b: "b", from: "eins +2", to: "eins +12", loser: "b", assume: "invented" },
    { a: "c", b: "b", from: "eins +5", to: "eins +14", loser: "b", dies: [0], assume: "invented" },
  ];
  const s = resolve(f, script, null);
  // The first unit alone, so that its foes' fading does not matter.
  const m = motion(s, 1, 15, 9);
  assert.ok(m.step < 45 && m.turn < 6, JSON.stringify(m));
});

test("Block plan: elephants swim in the river and not on a raft; a swimming horse is led by a canoe; trees keep clear of the way", () => {
  const swims = planAt(scene(group("e", "elephant", "carthage", stand(1000, 0))), plain, 1);
  const rides = planAt(scene(group("e", "elephant", "carthage", stand(1000, 0)), group("f", "raft", "carthage", stand(1000, 0))), plain, 1);
  assert.deepEqual([swims.flat.rings.length, rides.flat.rings.length], [1, 0]);
  assert.ok(rides.blocks[0]!.z > swims.blocks[0]!.z);
  assert.equal(swims.props.filter((p) => p.kind === "tusk").length, 2);
  const led = scene(group("p", "horse", "carthage", stand(1000, 0)), group("b", "boat", "carthage", stand(1000, 60)));
  assert.equal(planAt(led, plain, 1).flat.ropes.length, 1);
  const way = clearings(scene(group("h", "counter.foot", "carthage", [{ at: "eins", points: [[0, 0]], alpha: 1 }, { at: "eins +1", seconds: 5, points: [[600, 0]] }])));
  assert.ok(way.some((p) => p[0] < 60) && way.some((p) => p[0] > 540));
});

test("Block plan: among small men an elephant is an animal, on land and on a raft; among blocks it keeps its tusks", () => {
  for (const [look, act, tusks] of [["men", "elephant", 0], ["blocks", undefined, 2]] as const) {
    const s = scene(group("e", "elephant", "carthage", stand(1000, 0)));
    const plan = planAt({ ...s, file: { ...s.file, troops: [{ at: 0, look }] } } as typeof s, plain, 1);
    assert.deepEqual([plan.blocks.find((b) => b.mark === "tusk")!.act?.kind, plan.props.filter((p) => p.kind === "tusk").length], [act, tusks]);
  }
});

test("Block plan: a ship carries its side's stripe and leaves a wake; the wide stage round a crossing is drawn", () => {
  const s = scene(group("s", "ship", "rome", stand(1000, 0)));
  const p = planAt(s, plain, 1);
  assert.deepEqual(p.props.map((q) => q.kind), ["ship"]);
  assert.ok(p.blocks.length > 0 && p.blocks.every((b) => b.side === "rome" && Math.hypot(b.x - 1000, b.y) < p.props[0]!.s / 2));
  assert.equal(p.flat.wakes.length, 1);
  assert.equal(notInBlocks(file([group("s", "ship", "rome", stand(0, 0))]), 80), null);
});

test("Block map: realms as distances to their edge, allies told apart, the sea left out; a spotlight's land", () => {
  const { r, g } = inventedMap();
  const at = (x: number, y: number) => 4 * (Math.floor((g.north - y) / 2000) * r.w + Math.floor((x - g.west) / 2000));
  assert.ok(Math.abs(r.field[at(-60000, 0)]! - 20) < 3, "20 km inside Carthage's ground");
  assert.ok(r.field[at(-10000, 0)]! < -25 && r.field[at(60000, 0) + 1]! > 0);
  assert.deepEqual([r.field[at(60000, 0) + 2], r.field[at(-60000, 0) + 2]], [1, 0]);
  assert.ok(r.field[at(-60000, -95000)]! < 0, "the sea belongs to nobody");
  const lit = landUnder(g, r, ["carthage"]);
  assert.deepEqual([lit[at(-60000, 0) / 4], lit[at(60000, 0) / 4], lit[at(-60000, -95000) / 4]], [1, 0, 0]);
});

test("Block map: a firm border is a closed row at every zoom, a reading has gaps; no block slides along the ground", () => {
  const { r, g } = inventedMap();
  const row = (mpu: number, side: string) => borderBlocks(r, footing(g), { x: 0, y: 0, mpu }, (s) => s).filter((b) => b.side === side).sort((a, b) => a.y - b.y);
  for (const mpu of [150, 170, 190, 215, 240]) {
    const gaps = (side: string) => ((L) => L.slice(1).map((b, i) => b.y - b.L / 2 - (L[i]!.y + L[i]!.L / 2)))(row(mpu, side));
    const s = mpu * 1280 * MAP.border_block;
    assert.ok(Math.max(...gaps("carthage")) < 0.2 * s, `closed at ${mpu}: ${Math.max(...gaps("carthage"))} of ${s}`);
    assert.ok(Math.max(...gaps("rome")) > 0.3 * s, `gaps at ${mpu}`);
  }
  const near = new Set(row(150, "carthage").map((b) => Math.round(b.y)));
  assert.ok(row(240, "carthage").filter((b) => Math.abs(b.y) < 70000).every((b) => near.has(Math.round(b.y))));
});

test("Block map: the army on the march is a column of three files, larger than the unit at rest", () => {
  const m = scene(group("h", "counter.column", "carthage", [{ at: "eins", points: [[-100000, 0]], alpha: 1 }, { at: "eins", seconds: 9, points: [[100000, 0]] }]));
  const on: Footing = { ...plain, map: true };
  const [rest, march] = [0, 6].map((t) => planAt(m, on, t, { x: 0, y: 0, mpu: 800 }));
  const across = new Set(march!.blocks.map((b) => Math.round(b.y / 9000)));
  assert.equal(across.size, 3);
  assert.ok(march!.blocks[0]!.L > 1.5 * rest!.blocks[0]!.L);
});

test("Block map: cities keep their share of the picture and carry their holder's colour", () => {
  const { g } = inventedMap();
  const places = [{ id: "saguntum", label: "Sagunt", x: 0, y: 0 }, { id: "rome", label: "Rom", x: 50000, y: 0 }, { id: "cannae", label: "Cannae", x: 0, y: 0 }];
  const [rome, saguntum, ...more] = citiesOf(places, footing(g), { x: 0, y: 0, mpu: 1000 }, { rome: "rome", saguntum: "carthage" });
  assert.equal(more.length, 0);
  assert.equal(rome!.wide, 1280000 * MAP.city_width);
  assert.deepEqual([rome!.side, saguntum!.side, citiesOf(places, footing(g), { x: 0, y: 0, mpu: 1 }, {})[1]!.side], ["rome", "carthage", null]);
});

test("Block camera: the stage's edge stays out of the picture; a view inside it is left alone", () => {
  const g = { west: -5000, north: 4000, w: 1000, h: 800, cell: 10 };
  const v = { x: 100, y: -200, mpu: 2 };
  const same = held(g, v, 1280, 720);
  assert.ok(same.x === v.x && same.y === v.y && Math.abs(same.mpu - v.mpu) < 1e-3);
  const whole = held(g, { ...v, mpu: 50 }, 1280, 720);
  assert.ok(whole.mpu * 1280 < 10000 && (whole.mpu * 720) / Math.sin(TILT) < 8000);
  const low = held(g, { ...v, y: -3900 }, 1280, 720);
  assert.ok(low.y - 720 / Math.sin(TILT) > -4000 && low.y < -3000);
});

test("Block plan: a main character is one portrait with a guard of eight round it, four on the campaign map", () => {
  const hero = (more: object = {}) => scene(group("h", "counter.hero", "carthage", stand(0, 0), { for: "hannibal", ...more }));
  const p = planAt(hero(), plain, 2);
  assert.deepEqual(p.portraits.map((q) => [q.person, q.x, q.y]), [["hannibal", 0, 0]]);
  assert.equal(p.blocks.length, 8);
  assert.ok(p.blocks.every((b) => b.guard && b.side === "carthage" && Math.hypot(b.x, b.y) > p.portraits[0]!.side));
  // Small on the picture the face alone is shown; a scene that draws it large shows the whole head.
  assert.deepEqual([p.portraits[0]!.cut, planAt(hero({ size: 3 }), plain, 2).portraits[0]!.cut], ["far", "near"]);
  const map = planAt(hero(), { ...plain, map: true } as Footing, 2);
  assert.equal(map.blocks.length, 4);
  assert.ok(Math.abs(map.portraits[0]!.side / 5000 - 0.028) < 1e-6, "its share of the picture's width");
  // The person must have a picture, stand on their own side, and stand there once.
  assert.throws(() => hero({ for: undefined }), /"for" must name the person/);
  assert.throws(() => hero({ for: "maharbal" }), /no portrait of "maharbal" \(hannibal/);
  assert.throws(() => hero({ side: "rome" }), /hannibal is on side "carthage", not "rome"/);
  assert.throws(() => hero({ count: 2 }), /a person is one mark/);
  assert.throws(() => scene(...["h", "i"].map((id) => group(id, "counter.hero", "carthage", stand(0, 0), { for: "hannibal" }))), /already has a portrait/);
});

test("Block plan: a scene blocks cannot draw yet is named, with what is missing", () => {
  const f = { ...file([]), snow: [{ at: "eins", strength: 1 }] } as unknown as SceneFile;
  assert.match(notInBlocks(f, 20)!, /^blocks draw no snow yet/);
  const realms = { ...file([]), realms: [{ at: "eins", year: 218 }] };
  assert.match(notInBlocks(realms, 20)!, /^blocks draw no realms yet/);
  assert.equal(notInBlocks(realms, 500), null);
  assert.match(notInBlocks({ ...realms, grows: [{ area: "x", at: "eins" }] }, 500)!, /^blocks draw no grows yet/);
  assert.equal(notInBlocks(file([]), 20), null);
});

/** A slope of 1 in 100 from west to east with a river from north to south, in the files a built stage has. */
function inventedStage(w = 300, h = 200): { stage: Stage; relief: Uint8Array; rivers: Rivers } {
  const cell = 20;
  const stage: Stage = { box: { west: -3000, east: 3000, south: -2000, north: 2000, cell }, width: w, height: h, relief: { flat: 160, top: 2500 }, saddle: null };
  const relief = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = 4 * (j * w + i);
    relief[o + 1] = Math.round(Math.sqrt((20 + i * cell * 0.01) / 2500) * 255);
    relief[o + 2] = i >= 195 && i < 205 ? 2 : 0;
  }
  const line = (x: number, km2: number, n = 40) => ({ points: Array.from({ length: n }, (_, k) => [x, 1990 - k * 100] as [number, number]), km2: Array.from({ length: n }, () => km2) });
  return { stage, relief, rivers: { km2Min: 50, lines: [line(1000, 90000), line(-2000, 100)] } };
}

test("Block ground: a stage that keeps what the byte rounds away has no steps high up (#408)", () => {
  const [w, h, top] = [200, 40, 4000];
  const relief = new Uint8Array(w * h * 4);
  const true_ = (i: number) => 2000 + i * 1.5 + 6 * Math.sin(i / 4);
  for (let c = 0; c < w * h; c++) {
    const q = Math.sqrt(true_(c % w) / top) * 255;
    relief[4 * c + 1] = Math.round(q);
    relief[4 * c + 3] = Math.round((q - Math.round(q) + 0.5) * 250);
  }
  const worst = (z: Float32Array) => Math.max(...Array.from({ length: 160 }, (_, i) => Math.abs(z[20 * w + 20 + i]! - true_(20 + i))));
  assert.ok(worst(heights(relief, w, h, top)) > 2, "whole bytes are off by metres");
  assert.ok(worst(heights(relief, w, h, top, true)) < 0.5, String(worst(heights(relief, w, h, top, true))));
});

test("Block ground: heights lose the steps of their byte and stay true to it; distances to the water have the right sign", () => {
  const { stage, relief, rivers } = inventedStage();
  const z = heights(relief, stage.width, stage.height, 2500);
  const row = 100 * stage.width;
  let [raw, smooth, off] = [0, 0, 0];
  const byte = (i: number) => (relief[4 * (row + i) + 1]! / 255) ** 2 * 2500;
  for (let i = 20; i < 280; i++) {
    raw = Math.max(raw, Math.abs(byte(i + 1) - byte(i)));
    smooth = Math.max(smooth, Math.abs(z[row + i + 1]! - z[row + i]!));
    off = Math.max(off, Math.abs(z[row + i]! - (20 + i * 0.2)));
  }
  assert.ok(raw > 1.5 && smooth < 0.75 * raw, `${raw} ${smooth}`);
  assert.ok(off < 2.5, String(off));
  const on = footing(blockGround(stage, relief, rivers));
  assert.ok(on.shore(1000, 0) < -60, "in the river");
  assert.ok(Math.abs(on.shore(1500, 0) - 400) < 40, String(on.shore(1500, 0)));
  assert.ok(on.shore(-2000, 0) < 0 && on.shore(-1800, 0) > 100, "a stream that is only a line has water too");
  assert.ok(on.height(1000, 0) < on.height(1200, 0), "the banks stand over the water");
  assert.deepEqual([...distance(5, 1, (i) => i === 1)], [1, 0, 1, 2, 3]);
});

test("Campaign map: a stage that says so has its lakes at their own height, larger rivers, lower land, and woods off the rivers", () => {
  const [w, h, cell] = [400, 240, 120];
  const plain: Stage = { box: { west: -24000, east: 24000, south: -14400, north: 14400, cell }, width: w, height: h, relief: { flat: 160, top: 4900 }, saddle: null };
  // Land at some 400 m, a lake in the west, and sea along the south.
  const relief = new Uint8Array(w * h * 4);
  const up = Math.round(Math.sqrt(400 / 4900) * 255);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) relief.set([160, j > 200 ? 0 : up, j > 200 ? 4 : i > 40 && i < 120 && j > 60 && j < 140 ? 1 : 0, 255], 4 * (j * w + i));
  const rivers = { km2Min: 1000, lines: [{ points: [[10000, 14000], [10000, -9000]], km2: [2000, 2000] }] } as unknown as Rivers;
  const [a, b] = [plain, { ...plain, drawn: { rivers: 4, heights: 0.5, lakes: true, woods: { size: 3, from: 0.3 } } }].map((s) => blockGround(s, relief, rivers)) as [ReturnType<typeof blockGround>, ReturnType<typeof blockGround>];
  const [on, own] = [footing(a), footing(b)];
  const [lake, land, sea] = [[-14400, 2400], [2000, 2400], [0, -13000]] as [number, number][] as [[number, number], [number, number], [number, number]];
  assert.ok(on.height(...lake) < 0, "without it a lake lies as deep as the sea");
  assert.ok(own.height(...lake) > 0.8 * own.height(...land) && own.height(...lake) < own.height(...land), `${own.height(...lake)} ${own.height(...land)}`);
  assert.ok(own.height(...sea) < 0, "the sea stays below");
  assert.ok(Math.abs(own.height(...land) - on.height(...land) / 2) < 1);
  const at = (g: typeof a) => g.map!.size[100 * w + Math.floor((10000 + 24000) / cell)]!;
  assert.ok(Math.abs(at(b) - 2 * at(a)) < 1e-6, "four times the land is twice the size");
  const wood = (g: typeof a, x: number, y: number) => g.wood[Math.floor((14400 - y) / cell / 4) * Math.ceil(w / 4) + Math.floor((x + 24000) / cell / 4)]!;
  for (let y = 12000; y > -8000; y -= 480) assert.equal(wood(b, 10000, y), 0, "a tree on the river");
  assert.ok(b.wood.some((v) => v > 0));
});

test("Close ground: a stage that says so is raised less and keeps places open; without it nothing changes", () => {
  const [w, h, cell] = [400, 240, 20];
  const plain: Stage = { box: { west: -4000, east: 4000, south: -2400, north: 2400, cell }, width: w, height: h, relief: { flat: 160, top: 1800 }, saddle: null };
  const relief = new Uint8Array(w * h * 4);
  const up = Math.round(Math.sqrt(600 / 1800) * 255);
  for (let i = 0; i < w * h; i++) relief.set([160, up, 0, 255], 4 * i);
  const none: Rivers = { km2Min: 100, lines: [] };
  const a = blockGround(plain, relief, none);
  assert.equal(a.open, undefined);
  // Where a wood stands without it: the open place is laid there.
  const ww = Math.ceil(w / 4);
  const full = a.wood.findIndex((v) => v >= 1);
  assert.ok(full >= 0, "the invented ground has a wood");
  const [x, y] = [-4000 + ((full % ww) + 0.5) * 4 * cell, 2400 - (Math.floor(full / ww) + 0.5) * 4 * cell];
  const b = blockGround({ ...plain, drawn: { heights: 0.5, open: [{ x, y, r: 400 }] } }, relief, none);
  assert.ok(Math.abs(footing(b).height(0, 0) - footing(a).height(0, 0) / 2) < 1, "half as high");
  assert.ok(isOpen(b, x, y) && !isOpen(b, x + 600, y) && !isOpen(a, x, y));
  assert.equal(b.wood[full], 0);
  for (let i = 0; i < a.wood.length; i++) if (!isOpen(b, -4000 + ((i % ww) + 0.5) * 4 * cell, 2400 - (Math.floor(i / ww) + 0.5) * 4 * cell)) assert.equal(b.wood[i], a.wood[i], "elsewhere the woods stay");
});

function hasChrome(): boolean {
  try {
    return !!chromePath();
  } catch {
    return false;
  }
}
/** 400 by 240 km in cells of 500 m, land but for a strip of sea in the south: Carthage's land in the west behind a firm
 * border, an ally of Rome in the east behind one that is a reading. */
function inventedMap() {
  const [w, h, cell] = [800, 480, 500];
  const stage: Stage = { box: { west: -200000, east: 200000, south: -120000, north: 120000, cell }, width: w, height: h, relief: { flat: 160, top: 4900 }, saddle: null };
  const relief = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) relief.set([160, 40, j > 400 ? 4 : 0, 255], 4 * (j * w + i));
  const g = blockGround(stage, relief, { km2Min: 8000, lines: [{ points: [[0, 100000], [0, -80000]], km2: [9000, 90000] }] } as Rivers);
  const projection = { kind: "transverse mercator, WGS 84", lon0: 0, lat0: 0, k0: 1, why: "test" } as unknown as Projection;
  const deg = (km: number) => km / 111.3;
  const line = (id: string, x: number) => ({ id, follows: "line" as const, points: [[deg(x), deg(-110)], [deg(x), deg(110)]] as [number, number][], why: "test" });
  const area = (id: string, side: string, kind: "ruled" | "allied", edge: "firm" | "approximate", out: number) => ({ id, begins: { holder: side, kind, facts: ["test"] }, why: "test", outline: [{ line: id, edge }, { sea: [[deg(out), deg(110)], [deg(out), deg(-110)]] as [number, number][] }] });
  const r = realmsOf(g, projection, {
    borders: { lines: [line("west", -40), line("east", 40)] },
    file: { campaign: "test", sides: { carthage: "carthage", rome: "rome" }, areas: [area("west", "carthage", "ruled", "firm", -190), area("east", "rome", "allied", "approximate", 190)] },
    world: { steps: [], places: {} },
  }, { year: 218 });
  return { g, r };
}
/** A project folder with the real code, the invented stage and a scene on it. */
function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "studio-blocks-"));
  made.push(dir);
  mkdirSync(join(dir, "data"));
  for (const d of ["src", "node_modules", "data/portraits"]) symlinkSync(join(ROOT, d), join(dir, d), "junction");
  const map = join(dir, "data", "cache", "map", "test");
  for (const d of [map, ...["content/scenes", "content/scripts", "data/map"].map((q) => join(dir, q))]) mkdirSync(d, { recursive: true });
  for (const f of ["block-style.json", "battle-tempo.json", "series.json", "city-plans.json", "growth.json"]) copyFileSync(join(ROOT, "data", f), join(dir, "data", f));
  const { stage, relief, rivers } = inventedStage();
  writeFileSync(join(map, "stage.json"), JSON.stringify(stage));
  writeFileSync(join(map, "relief.bin"), relief);
  writeFileSync(join(map, "rivers.json"), JSON.stringify(rivers));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  const f = file([group("a", "counter.foot", "carthage", stand(0, 0)), group("b", "boat", "carthage", stand(1000, 200))]);
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(f));
  writeFileSync(join(dir, "content", "scenes", "portraet.json"), JSON.stringify(file([group("h", "counter.hero", "carthage", stand(0, 0), { for: "hannibal" })])));
  writeFileSync(join(dir, "content", "scenes", "schnee.json"), JSON.stringify({ ...file([group("a", "counter.foot", "carthage", stand(0, 0)), group("z", "counter.foot", "gauls", stand(500, 0))]), rivers: [{ id: "r", name: "River", through: [1000, 0], either: "The test is about the snow." }], snow: { above_m: 100, soft_m: 50, around: [0, 0], radius_km: 5, keys: [{ at: "eins", strength: 1 }], facts: ["x"], why: "test" } }));
  return dir;
}

test("Blocks in Chrome: the same second gives the same bytes twice and in two runs; what cannot be drawn is refused", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = project();
  const it = JSON.parse(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8")) as SceneFile;
  writeFileSync(join(dir, "content", "scenes", "seite.json"), JSON.stringify({ ...it, groups: [...it.groups, group("g", "counter.foot", "rome", stand(-900, 0))], pages: [{ from: "eins +1", to: "zwei +4", on: [[-900, 0]], km: 0.8, groups: ["g"], why: "test" }] }));
  writeFileSync(join(dir, "content", "scenes", "schnitt.json"), JSON.stringify({ ...it, cuts: [{ from: "eins +1", to: "zwei +2", on: [0, 0], opens: 2, closes: 1, why: "test" }] }));
  const still = (out: string, times: number[], name = "s", light?: string) => sceneStills(dir, name, times, { w: 640, h: 360 }, join(dir, out), light);
  const [one, two, gold, face, page, open, no] = await Promise.all([still("one", [2, 7, 2]), still("two", [7, 2]), still("gold", [2], "s", "golden"), still("face", [2, 7, 2], "portraet"), still("page", [0.5, 7, 0.5, 7], "seite"), still("open", [0.5, 7, 13, 7], "schnitt"), still("no", [1], "schnee").then(() => "", (e: Error) => e.message)]);
  assert.equal(one[0], one[2]);
  assert.deepEqual([...one.slice(0, 2)].sort(), [...two].sort());
  assert.notEqual(one[0]!.split(" ")[1], one[1]!.split(" ")[1]);
  assert.match(gold[0]!, /^s-blocks-golden-2s000\.png /);
  assert.notEqual(gold[0]!.split(" ")[1], one[0]!.split(" ")[1]);
  assert.match(one[0]!, /^s-blocks-2s000\.png /);
  assert.match(no, /blocks draw no snow yet/);
  assert.equal(face[0], face[2], "the portrait: the same second drawn twice");
  assert.deepEqual(page.slice(0, 2), page.slice(2), "a page leaves nothing behind");
  assert.equal(page[0]!.split(" ")[1], (await still("bare", [0.5]))[0]!.split(" ")[1], "before it opens nothing of it is seen");
  assert.notEqual(page[1]!.split(" ")[1], one[1]!.split(" ")[1]);
  assert.equal(open[1], open[3], "the land cut open: the same second drawn twice");
  assert.notEqual(open[1]!.split(" ")[1], one[1]!.split(" ")[1]);
  assert.equal(open[0]!.split(" ")[1], page[0]!.split(" ")[1], "before it opens nothing of it is seen");
  assert.equal(open[2]!.split(" ")[1], (await still("bare", [13]))[0]!.split(" ")[1], "once it has closed the land is whole");
});

test("Editor in Chrome: a unit is taken where it is drawn; a scene blocks cannot draw is listed with the reason", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = project();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const p = await drive(`${url}?scene=s`, { made, servers });
  assert.deepEqual(sceneList(dir).map((s) => [s.id, s.problem]), [["portraet", null], ["s", null], ["schnee", "blocks draw no snow yet (#435)"]]);
  // A click on a unit selects it, where the blocks stand on their raised ground; dragging it moves it under the pointer.
  const where = () => p.value<{ x: number; y: number }>(`(async () => { const { blockView } = await import("/web/block-view.ts"); const { momentOf } = await import("/scene/model.ts"); const v = await blockView("/stages/test"); const c = document.querySelector("#stage canvas"); const r = c.getBoundingClientRect(); v.aim(studio.view(), c.width, c.height); const k = momentOf(studio.scene(), studio.time()).marks.find((m) => m.group === "a"); const [x, y] = v.px([k.x, k.y]); return { x: r.x + x * r.width / c.width, y: r.y + y * r.height / c.height }; })()`);
  const at = await where();
  await p.mouse("mousePressed", at.x, at.y);
  await p.mouse("mouseReleased", at.x, at.y);
  assert.equal(await p.value("studio.selected()"), "groups/a");
  await p.mouse("mousePressed", at.x, at.y);
  await p.mouse("mouseMoved", at.x + 40, at.y + 30, { buttons: 1 });
  await p.mouse("mouseReleased", at.x + 40, at.y + 30);
  // Nothing backs the invented unit: the editor asks why it stands there.
  await p.until("the question", () => p.value<boolean>("!!document.querySelector('#why input')"));
  await p.value(`document.querySelector("#why input").value = "erfunden"; [...document.querySelectorAll("#why button")][0].click()`);
  const there = await p.until("the move", async () => ((now) => (Math.abs(now.x - at.x) > 5 ? now : undefined))(await where()));
  assert.ok(Math.hypot(there.x - at.x - 40, there.y - at.y - 30) < 1.5, JSON.stringify([at, there]));
  p.close();
});

test("Camps: each side's own, everything on the ground; a fire standing in one burns its tents and nothing else, and leaves no trace of the picture before", () => {
  const camp = (side: string) => group("lager", "camp", side, stand(-1000, 0));
  const hill: Footing = { height: (x, y) => 0.2 * x + 0.1 * y + 500, shore: () => -1000 };
  const at = (...g: object[]) => planAt(scene(...g), hill, 4).camps;
  const [rome, gauls] = [at(camp("rome")), at(camp("gauls"))];
  assert.deepEqual([rome.soil[0]!.square, gauls.soil[0]!.square], [true, false]);
  assert.deepEqual([rome.flames.length, rome.smoke.length, rome.glows.length], [0, 0, 0]);
  const k = rome.soil[0]!.k;
  for (const c of [rome, gauls]) for (const p of c.parts) {
    assert.ok(Math.hypot(p.x + 1000, p.y) < 85 * k, "within the camp");
    const up = p.z - hill.height(p.x, p.y);
    assert.ok(up >= 0 && up < 30 * k, `${p.shape} ${up / k} above the ground`);
  }
  // A blaze in the camp: the same pieces, some of them charred; the fire is the tents' and not one of its own.
  const lit = at(camp("gauls"), group("feuer", "blaze", "neutral", stand(-1000, 10)));
  assert.deepEqual(lit.parts.map((p) => [p.shape, p.x, p.y]), gauls.parts.map((p) => [p.shape, p.x, p.y]));
  assert.ok(lit.parts.some((p, i) => p.shade < gauls.parts[i]!.shade) && lit.glows.length > 3 && lit.smoke.length > 0);
  // Beside the camp it burns alone, and only a blaze has smoke.
  const [beside, fire] = [at(camp("gauls"), group("feuer", "blaze", "neutral", stand(1500, 0))), at(group("feuer", "fire", "neutral", stand(0, 0)))];
  assert.deepEqual([beside.parts, beside.glows.length], [gauls.parts, 1]);
  assert.ok(beside.smoke.length > 0 && fire.flames.length > 0 && fire.smoke.length === 0);
  const s = scene(camp("gauls"), group("feuer", "blaze", "neutral", stand(-1000, 10)));
  const first = planAt(s, hill, 6.2);
  for (const t of [1, 14, 0]) planAt(s, hill, t);
  assert.deepEqual(planAt(s, hill, 6.2), first);
});

test("Smoke: a signal starts from nothing, rises without a jump and thins away", () => {
  const f = { ...file([group("a", "counter.foot", "carthage", stand(-1000, 0))]), smoke: [{ at: "eins +2", on: [0, 0], seconds: 5, facts: [] }] } as unknown as SceneFile;
  const s = resolve(f, script, null);
  const smoke = (t: number) => planAt(s, plain, t).camps.smoke;
  const top = (t: number) => Math.max(0, ...smoke(t).map((p) => p.z));
  assert.equal(smoke(1.9).length, 0);
  assert.ok(top(2.2) < 0.15 * top(7) && top(4) < top(6), `${top(2.2)} ${top(4)} ${top(7)}`);
  assert.equal(smoke(9.1).length, 0);
  // A sign meant to be seen: pale, taller, with a fire at its foot; it too starts from the ground.
  const sign = resolve({ ...f, smoke: [{ at: "eins +2", on: [0, 0], seconds: 20, signal: true, facts: [] }] } as unknown as SceneFile, script, null);
  const seen = (t: number) => planAt(sign, plain, t).camps;
  assert.equal(seen(1.9).smoke.length, 0);
  assert.ok(seen(12).smoke.every((p) => p.pale) && !smoke(5).some((p) => p.pale));
  assert.ok(Math.max(...seen(12).smoke.map((p) => p.z)) > 1.5 * top(6.9) && seen(12).flames.length > 0 && seen(12).glows.length > 0);
  let before = new Map(smoke(2).map((p) => [p.id, p]));
  for (let t = 2; t < 9; t += 1 / 30) {
    const now = new Map(smoke(t).map((p) => [p.id, p]));
    // A puff that is gone was as good as invisible, and a new one begins at the foot.
    for (const [id, p] of now) if (before.has(id)) assert.ok(Math.abs(p.z - before.get(id)!.z) < 0.03 * top(7) || p.z < 0.05 * top(7), `puff ${id} at ${t}`);
    before = now;
  }
});

test("Block picture: the last passes read whole pixels only, so a card that rounds a hair differently draws the same picture", () => {
  const code = readFileSync(join(import.meta.dirname, "..", "src", "web", "block-finish.ts"), "utf8");
  for (const name of ["HOLLOW_FS", "POST_FS"]) {
    const shader = new RegExp(`const ${name} = \`([^\`]+)\``).exec(code)![1]!;
    assert.match(shader, /gl_FragCoord/);
    assert.doesNotMatch(shader, /varying|texture2D|fract\(\s*sin/, name);
  }
});

test("Rivers: a gap closes to the piece that drains more; not through a lake, not to a smaller one, not over a long way", () => {
  const line = (points: [number, number][], km2: number[]) => ({ points, km2 });
  const upper = line([[0, 60000], [0, 50000]], [9000, 9100]);
  const lower = line([[0, 42000], [0, 0]], [9200, 9900]);
  const ends = (lines: ReturnType<typeof line>[], wet?: (x: number, y: number) => boolean) => joinedRivers({ km2Min: 8000, lines } as Rivers, wet).lines.map((l) => l.points.at(-1));
  assert.deepEqual(ends([upper, lower]), [[0, 42000], [0, 0]]);
  assert.deepEqual(ends([upper, lower], (_, y) => y > 44000 && y < 48000), [[0, 50000], [0, 0]]);
  assert.deepEqual(ends([upper, line(lower.points, [8000, 8100])]), [[0, 50000], [0, 0]]);
  assert.deepEqual(ends([upper, line([[0, 30000], [0, 0]], [9200, 9900])]), [[0, 50000], [0, 0]]);
});

test("Block picture: what is drawn without ink never shares the shader of what has ink, so men stay without it", () => {
  const key = (inked: boolean) => two(new MeshToonMaterial(), undefined, inked).customProgramCacheKey();
  assert.notEqual(key(false), key(true));
  assert.equal(key(false), key(false));
});

test("Block plan: an elephant on a raft under way goes with it and keeps its feet still (#800)", () => {
  const over = [{ at: "eins", points: [[1000, 0]], alpha: 1 }, { at: "eins +1", seconds: 6, points: [[1200, 0]] }];
  // The animal's own way lags behind the raft's by a little, as it is written by hand.
  const late = [{ at: "eins", points: [[1000, 0]], alpha: 1 }, { at: "eins +1.3", seconds: 6, points: [[1200, 0]] }];
  const s = scene(group("e", "elephant", "carthage", late), group("f", "raft", "carthage", over));
  const men = { ...s, file: { ...s.file, troops: [{ at: 0, look: "men" }] } } as typeof s;
  for (const t of [3, 4, 5]) {
    const p = planAt(men, plain, t);
    const [e, raft] = [p.blocks.find((b) => b.mark === "tusk")!, p.props.find((q) => q.kind === "raft")!];
    assert.ok(Math.hypot(e.x - raft.x, e.y - raft.y) < 0.15 * raft.s, `${e.x} on ${raft.x} at ${t}`);
    assert.equal(e.act!.go, 0);
  }
});
