/**
 * The block style in the studio (#434, #435): the drawing plan and the ground without a browser, on an invented scene
 * and an invented stage; the picture and the editor in headless Chrome.
 */
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { chromePath } from "../src/map/stills.ts";
import { blockGround, distance, type Footing, footing, heights, held, TILT } from "../src/scene/block-ground.ts";
import { type Block, clearings, notInBlocks, planAt, sizeAt } from "../src/scene/blocks.ts";
import { sceneStills } from "../src/scene/command.ts";
import { resolve, type Scene, type SceneFile, type Script } from "../src/scene/model.ts";
import { startStudio } from "../src/studio/serve.ts";
import type { Rivers, Stage } from "../src/web/ground.ts";
import { drive } from "./drive.ts";

const ROOT = join(import.meta.dirname, "..");
const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const script: Script = { title: "Invented", beats: [{ id: "eins", text: "Ein zwei drei vier fünf sechs sieben acht neun zehn.", see: "A march" }, { id: "zwei", text: "Elf zwölf dreizehn vierzehn fünfzehn sechzehn.", see: "A halt" }] };
const group = (id: string, element: string, side: string, keys: object[], more: object = {}) => ({ id, kind: "column", element, side, count: 1, basis: "invented", keys, ...more });
const file = (groups: object[]): SceneFile =>
  ({
    format: 1, title: "Erfunden", script: "s", stage: "test",
    timing: { words_per_minute: 60, pause: 0, tail: 12, how: "test" },
    camera: [{ at: "eins", look: [0, 0], width_km: 5 }],
    groups, texts: [], places: {}, flashes: [], smoke: [], arrows: [], moods: [], time: [], near: [],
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
  // data/block-style.json: foot and Gauls 5 × 5, a legion 6 × 6, heavy horse 4 × 3.
  assert.deepEqual(first.blocks.reduce<Record<string, number>>((n, b) => ({ ...n, [`${b.side} ${b.mark}`]: (n[`${b.side} ${b.mark}`] ?? 0) + 1 }), {}), { "carthage x": 25, "gauls x": 25, "rome x": 36, "carthage slash": 12 });
  // The parts of a mark over a whole unit cover it once.
  assert.equal(new Set(first.blocks.slice(0, 25).map((b) => b.part.join())).size, 25);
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
  let before = planAt(s, plain, 0).blocks;
  for (let t = 1 / 30; t < s.seconds; t += 1 / 30) {
    const now = planAt(s, plain, t).blocks;
    now.forEach((b, i) => assert.ok(Math.hypot(b.x - before[i]!.x, b.y - before[i]!.y) < 25, `block ${i} at ${t.toFixed(2)} s: ${Math.hypot(b.x - before[i]!.x, b.y - before[i]!.y).toFixed(0)} m in one picture`));
    before = now;
  }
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

test("Block plan: a ship carries its side's stripe and leaves a wake; the wide stage round a crossing is drawn", () => {
  const s = scene(group("s", "ship", "rome", stand(1000, 0)));
  const p = planAt(s, plain, 1);
  assert.deepEqual(p.props.map((q) => q.kind), ["ship"]);
  assert.ok(p.blocks.length > 0 && p.blocks.every((b) => b.side === "rome" && Math.hypot(b.x - 1000, b.y) < p.props[0]!.s / 2));
  assert.equal(p.flat.wakes.length, 1);
  assert.equal(notInBlocks(file([group("s", "ship", "rome", stand(0, 0))]), 80), null);
});

test("Block camera: the stage's edge stays out of the picture; a view inside it is left alone", () => {
  const g = { west: -5000, north: 4000, w: 1000, h: 800, cell: 10 };
  const v = { x: 100, y: -200, mpu: 2 };
  assert.deepEqual(held(g, v, 1280, 720), v);
  const low = held(g, { ...v, y: -3900 }, 1280, 720);
  assert.ok(low.y - 720 / Math.sin(TILT) > -4000 && low.y < -3000);
  assert.equal(held(g, { ...v, mpu: 50 }, 1280, 720).x, 0);
});

test("Block plan: a scene blocks cannot draw yet is named, with what is missing", () => {
  const f = file([group("s", "counter.hero", "carthage", stand(0, 0))]);
  assert.match(notInBlocks(f, 20)!, /^blocks draw no counter.hero yet/);
  assert.match(notInBlocks({ ...f, groups: [] }, 500)!, /campaign map/);
  assert.equal(notInBlocks({ ...f, groups: [] }, 20), null);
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

function hasChrome(): boolean {
  try {
    return !!chromePath();
  } catch {
    return false;
  }
}
/** A project folder with the real code, the invented stage and a scene on it. */
function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "studio-blocks-"));
  made.push(dir);
  for (const d of ["src", "node_modules"]) symlinkSync(join(ROOT, d), join(dir, d), "junction");
  const map = join(dir, "data", "cache", "map", "test");
  for (const d of [map, ...["content/scenes", "content/scripts", "data/map"].map((q) => join(dir, q))]) mkdirSync(d, { recursive: true });
  copyFileSync(join(ROOT, "data", "block-style.json"), join(dir, "data", "block-style.json"));
  const { stage, relief, rivers } = inventedStage();
  writeFileSync(join(map, "stage.json"), JSON.stringify(stage));
  writeFileSync(join(map, "relief.bin"), relief);
  writeFileSync(join(map, "rivers.json"), JSON.stringify(rivers));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  const f = file([group("a", "counter.foot", "carthage", stand(0, 0)), group("b", "boat", "carthage", stand(1000, 200))]);
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(f));
  writeFileSync(join(dir, "content", "scenes", "portraet.json"), JSON.stringify({ ...f, groups: [group("s", "counter.hero", "carthage", stand(1000, 0))] }));
  return dir;
}

test("Blocks in Chrome: the same second gives the same bytes twice and in two runs; what cannot be drawn is refused", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = project();
  const still = (out: string, times: number[], name = "s") => sceneStills(dir, name, times, { w: 640, h: 360 }, join(dir, out), { look: "blocks" });
  const [one, two, no] = await Promise.all([still("one", [2, 7, 2]), still("two", [7, 2]), still("no", [1], "portraet").then(() => "", (e: Error) => e.message)]);
  assert.equal(one[0], one[2]);
  assert.deepEqual([...one.slice(0, 2)].sort(), [...two].sort());
  assert.notEqual(one[0]!.split(" ")[1], one[1]!.split(" ")[1]);
  assert.match(one[0]!, /^s-blocks-2s000\.png /);
  assert.match(no, /blocks draw no counter.hero yet/);
});

test("Editor in Chrome: a scene opens in blocks; one with a portrait opens in the old look and says why", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = project();
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const [p, q] = await Promise.all([drive(`${url}?look=blocks&scene=s`, { made, servers }), drive(`${url}?look=blocks&scene=portraet`, { made, servers })]);
  const says = (page: typeof p) => page.value<string>(`document.querySelector('[data-subject="look"]')?.innerText ?? ""`);
  assert.doesNotMatch(await says(p), /noch im alten Look/);
  assert.match(await says(q), /noch im alten Look gezeichnet: Blöcke zeichnen noch nicht: counter.hero/);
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
  q.close();
});
