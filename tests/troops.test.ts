/**
 * How troops look close up (#551): blocks, a living mass or small men, named by the scene from a second on. The fight is
 * the same in every look; the dust and the trodden ground follow from the second alone; blocks are what they were.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { inflateSync } from "node:zlib";
import type { Footing } from "../src/scene/block-ground.ts";
import { type Block, notInBlocks, planAt } from "../src/scene/blocks.ts";
import { sceneStills } from "../src/scene/command.ts";
import { dustAt, trodden } from "../src/scene/dust.ts";
import { momentOf, resolve, type SceneFile, type TroopsKey } from "../src/scene/model.ts";
import { applyOp } from "../src/studio/ops.ts";
import { objects } from "../src/studio/inspect.ts";
import { startStudio } from "../src/studio/serve.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const stand = (id: string, element: string, side: string, y: number, x = 0) => ({ id, element, side, count: 1, basis: "invented", assume: "invented", keys: [{ at: "eins", points: [[x, y]], alpha: 1 }] });
/** Foot against foot, a unit of horse and a boat that are in no fight. */
const file = (troops?: TroopsKey[]): SceneFile => ({
  ...sceneFile,
  camera: [{ at: "eins", look: [0, 0], width_km: 4.5 }],
  texts: [],
  groups: [stand("nord", "counter.foot", "gauls", 300), stand("sued", "counter.foot", "rome", -300), stand("reiter", "counter.horse", "carthage", 0, 900), stand("boot", "boat", "carthage", 0, -900), stand("elefant", "elephant", "carthage", 500, 900)],
  battles: [{
    id: "treffen", from: "eins", at: [0, 0], ahead: 0, version: 1, assume: "all of it is invented",
    units: [{ id: "n", group: "nord", blocks: 9, files: 3, at: [0, 60], facing: 180 }, { id: "s", group: "sued", blocks: 9, files: 3, at: [0, -60], facing: 0 }],
    steps: [{ at: "eins +0.5", units: ["n"], do: "attack", on: ["s"] }, { at: "zwei +2", units: ["n"], do: "flee", ways: [[[0, 3000]]] }],
  }],
  ...(troops ? { troops } : {}),
}) as unknown as SceneFile;
/** As blocks until `troops` says otherwise, whatever look the series has (tests/sketches.test.ts tests that). */
const load = (troops: TroopsKey[] = []) => resolve(file([{ at: "0", look: "blocks" }, ...troops]), script, null);
const plain: Footing = { height: () => 0, shore: () => 5000 };
const seconds = [0.4, 2, 4.2, 6.9];
const sum = (a: Float32Array) => a.reduce((x, v) => x + v, 0);

test("Troops: a look holds from its second until the next one", () => {
  assert.equal(momentOf(load(), 3).troops, "blocks");
  const s = load([{ at: "eins +1", look: "mass" }, { at: "zwei", look: "men" }, { at: "zwei +2", look: "blocks" }]);
  assert.deepEqual([0.9, 1, 3.4, 3.5, 5.4, 5.5].map((t) => momentOf(s, t).troops), ["blocks", "mass", "mass", "men", "men", "blocks"]);
  assert.throws(() => load([{ at: "eins", look: "tiny" as never }]), /no look "tiny"/);
  assert.throws(() => load([{ at: "zwei", look: "men" }, { at: "eins", look: "mass" }]), /comes before/);
});

test("Troops: a campaign map draws blocks or men, never a mass, and says so", () => {
  assert.match(notInBlocks({ ...file([{ at: "eins", look: "mass" }]), battles: [] }, 500)!, /campaign map troops are blocks or men/);
  for (const look of ["blocks", "men"] as const) assert.equal(notInBlocks({ ...file([{ at: "eins", look }]), battles: [] }, 500), null);
});

test("Troops: the look changes the drawing only: every block stands, falls and strikes the same", () => {
  const bare = (b: Block) => ({ ...b, act: undefined, trail: undefined });
  // Small men in the first instant: the scene then keeps the small blocks in every look. A scene of blocks alone has
  // fewer, larger ones (tests/blocks.test.ts tests that).
  const as = (look: "blocks" | "mass" | "men") => load([{ at: "eins", look: "men" }, { at: "eins +0.2", look }]);
  for (const t of seconds) {
    assert.equal(momentOf(as("blocks"), t).troops, "blocks");
    const [a, b, c] = [planAt(as("blocks"), plain, t), planAt(as("mass"), plain, t), planAt(as("men"), plain, t)];
    assert.deepEqual(b.blocks.map(bare), a.blocks.map(bare));
    assert.deepEqual(c.blocks.map(bare), a.blocks.map(bare));
    assert.ok(b.blocks.some((q) => q.trail) && !c.blocks.some((q) => q.trail));
  }
});

test("Troops: men, riders and a boat's crew are told apart; an elephant stays a block", () => {
  const all = planAt(load(), plain, 2).blocks;
  const kinds = (of: string) => [...new Set(all.filter((b) => b.of?.startsWith(of)).map((b) => b.act?.kind))];
  assert.deepEqual([kinds("nord"), kinds("reiter"), kinds("boot"), kinds("elefant")], [["man"], ["rider"], ["crew"], [undefined]]);
});

test("Dust and trodden ground: the same second is the same whatever was asked before; the ground only wears more; none where all are blocks", () => {
  const s = load([{ at: "eins", look: "men" }]);
  const first = seconds.map((t) => [dustAt(s, plain, t), trodden(s, plain, t)!.worn] as const);
  for (const [i, t] of [...seconds.entries()].reverse()) assert.deepEqual([dustAt(s, plain, t), trodden(s, plain, t)!.worn], first[i]);
  const again = load([{ at: "eins", look: "men" }]);
  assert.deepEqual(trodden(again, plain, 6.9)!.worn, first[3]![1]);
  assert.ok(first[3]![0].length > 0, "somebody raises dust");
  for (let i = 1; i < first.length; i++) {
    assert.ok(sum(first[i]![1]) > sum(first[i - 1]![1]));
    assert.ok(first[i]![1].every((v, c) => v >= first[i - 1]![1][c]! && v <= 1));
  }
  const blocks = planAt(load(), plain, 4);
  assert.deepEqual([blocks.dust, blocks.trodden], [[], null]);
  // A scene that changes its look keeps its ground when the troops are blocks again.
  assert.ok(planAt(load([{ at: "eins", look: "men" }, { at: "zwei", look: "blocks" }]), plain, 6).trodden);
});

test("Troops: a key begins the list where a scene has none, and the list names it in German", () => {
  const files = { a: file() };
  applyOp(files, { op: "key", scene: "a", target: "troops", key: { at: "zwei", look: "mass" } }, "agent", { script: () => script });
  applyOp(files, { op: "key", scene: "a", target: "troops", key: { at: "eins", look: "men" } }, "agent", { script: () => script });
  assert.deepEqual(files.a.troops, [{ at: "eins", look: "men" }, { at: "zwei", look: "mass" }]);
  assert.deepEqual(objects(resolve(files.a, script, null)).filter((o) => o.layer === "troops").map((o) => o.label), ["Truppen als echte Männer", "Truppen als lebende Masse"]);
});

const inScene = (dir: string, f: SceneFile) => writeFileSync(join(dir, "content", "scenes", "f.json"), JSON.stringify(f));
/** The invented stage with a pond under the boat: a boat on dry land is not drawn (#631). */
function withPond(): string {
  const dir = inventedProject(made);
  const at = join(dir, "data", "cache", "map", "test");
  const { box, width } = JSON.parse(readFileSync(join(at, "stage.json"), "utf8")) as { box: { west: number; north: number; cell: number }; width: number };
  const relief = readFileSync(join(at, "relief.bin"));
  const [c, r] = [Math.floor((-900 - box.west) / box.cell), Math.floor(box.north / box.cell)];
  for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) relief[4 * ((r + y) * width + c + x) + 2]! |= 1;
  writeFileSync(join(at, "relief.bin"), relief);
  return dir;
}
const hash = (dir: string, out: string, written: string) => createHash("sha256").update(readFileSync(join(dir, out, written.split(" ")[0]!))).digest("hex");

test("Troops in Chrome: one scene goes through all looks; forwards, backwards and alone a second gives the same bytes", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = withPond();
  inScene(dir, file([{ at: "eins +1", look: "mass" }, { at: "eins +3", look: "men" }, { at: "zwei +2", look: "blocks" }]));
  const still = async (out: string, times: number[]) => Object.fromEntries((await sceneStills(dir, "f", times, { w: 640, h: 360 }, join(dir, out))).map((w, i) => [times[i]!, hash(dir, out, w)]));
  const [on, back, ...alone] = await Promise.all([still("on", [0.8, 2, 4.2, 6]), still("back", [6, 4.2, 2, 0.8]), still("two", [2]), still("four", [4.2])]);
  assert.deepEqual(back, on);
  assert.deepEqual(Object.assign({}, ...alone), { 2: on[2], 4.2: on[4.2] });
  const as = (look: string) => sceneStills(dir, "f", [2], { w: 640, h: 360 }, join(dir, look), undefined, look).then(([w]) => hash(dir, look, w!));
  const [mass, men, blocks] = await Promise.all(["mass", "men", "blocks"].map(as));
  assert.equal(mass, on[2]);
  assert.equal(new Set([mass, men, blocks]).size, 3);
});

test("A shot nearer than usual: only the owner allows it; the agent may keep the yes, not give one", () => {
  const files = { a: { ...file(), camera: [{ at: "eins", look: [0, 0], width_km: 2, nearer: "yes" }] } as unknown as SceneFile };
  const ctx = { script: () => script };
  const near = { at: "zwei", look: [0, 0] as [number, number], width_km: 2, nearer: "yes" };
  assert.throws(() => applyOp(files, { op: "key", scene: "a", target: "camera", key: near }, "agent", ctx), /only the owner allows/);
  assert.throws(() => applyOp(files, { op: "set", scene: "a", target: "camera/0", field: "nearer", value: "I say so" }, "agent", ctx), /only the owner allows/);
  applyOp(files, { op: "set", scene: "a", target: "camera/0", field: "width_km", value: 2.5 }, "agent", ctx);
  applyOp(files, { op: "key", scene: "a", target: "camera", key: near }, "owner", ctx);
  assert.equal(files.a.camera.length, 2);
});

test("Editor in Chrome: a camera nearer than 4 km asks once, writes the yes, and makes the next key a cut", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = inventedProject(made);
  inScene(dir, { ...file([{ at: "eins", look: "men" }, { at: "zwei +3", look: "mass" }]), camera: [{ at: "eins", look: [0, 0], width_km: 4.5 }, { at: "zwei", seconds: 2, look: [0, 0], width_km: 5 }] } as unknown as SceneFile);
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  const p = await drive(`${url}?scene=f`, { made, servers });
  const camera = () => (JSON.parse(readFileSync(join(dir, "content", "scenes", "f.json"), "utf8")) as SceneFile).camera;
  const click = (text: string) => p.until(text, () => p.value<boolean>(`(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.includes(${JSON.stringify(text)})); b?.click(); return !!b; })()`));
  const at = (t: number) => p.value(`(() => { const s = document.querySelector("#film input"); s.value = ${t}; s.dispatchEvent(new Event("input")); })()`);
  const closer = () => p.value(`(() => { const c = document.querySelector("#stage canvas"), r = c.getBoundingClientRect(); for (let i = 0; i < 12; i++) c.dispatchEvent(new WheelEvent("wheel", { deltaY: -120, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true, cancelable: true })); })()`);
  const said = (what: RegExp) => p.until(String(what), async () => what.test(await p.value<string>(`document.querySelector("[data-subject=change]")?.textContent ?? ""`)));
  try {
    await at(1);
    await closer();
    await click("Kamera hier");
    await said(/aus der Nähe.*Schnitt/);
    assert.equal(camera().length, 2, "nothing is written before the yes");
    await click("Ja, erlauben");
    await p.until("the yes in the file", () => camera().length === 3);
    const [, near, out] = camera();
    assert.match(near!.nearer!, /^The owner's yes in the editor, \d+ \w+ \d{4}/);
    assert.ok(near!.width_km < 4 && near!.locked);
    assert.equal(out!.seconds, undefined);
    // Where the troops are no men, no yes helps.
    await p.until("the page after the change", () => p.value<boolean>(`studio.scene().file.camera.length === 3 && !document.querySelector("[data-subject=work]")`));
    await at(7);
    await closer();
    await click("Kamera hier");
    await said(/nur mit echten Männern/);
    assert.equal(camera().length, 3);
  } finally {
    p.close();
  }
});

/** How light each pixel of a PNG with 8 bits a channel is, 0 to 255, averaged over squares of k × k pixels. */
function light(file: string, k: number): { w: number; v: Float64Array } {
  const b = readFileSync(file);
  const [w, h, n] = [b.readUInt32BE(16), b.readUInt32BE(20), b[25] === 6 ? 4 : 3];
  const parts: Buffer[] = [];
  for (let o = 8; o < b.length; o += 12 + b.readUInt32BE(o)) if (b.toString("latin1", o + 4, o + 8) === "IDAT") parts.push(b.subarray(o + 8, o + 8 + b.readUInt32BE(o)));
  const raw = inflateSync(Buffer.concat(parts));
  const row = w * n;
  const px = new Uint8Array(row * h);
  const v = new Float64Array((w / k) * (h / k));
  for (let y = 0; y < h; y++) for (let x = 0; x < row; x++) {
    const o = y * row + x;
    const [left, up, slant] = [x >= n ? px[o - n]! : 0, y ? px[o - row]! : 0, x >= n && y ? px[o - row - n]! : 0];
    const [p, q, r] = [Math.abs(up - slant), Math.abs(left - slant), Math.abs(left + up - 2 * slant)];
    const guess = [0, left, up, (left + up) >> 1, p <= q && p <= r ? left : q <= r ? up : slant][raw[y * (row + 1)]!]!;
    px[o] = raw[y * (row + 1) + 1 + x]! + guess;
    if (x % n < 3) v[Math.floor(y / k) * (w / k) + Math.floor(x / n / k)]! += px[o]! / (3 * k * k);
  }
  return { w: w / k, v };
}

test("Troops in Chrome: a small picture shows the men as a large one made smaller does, so they do not flicker while the camera moves in", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = withPond();
  inScene(dir, file());
  const drawn = async (look: string, k: number) => {
    const [w] = await sceneStills(dir, "f", [2], { w: 480 * k, h: 270 * k }, join(dir, `${look}${k}`), undefined, look);
    return light(join(dir, `${look}${k}`, w!.split(" ")[0]!), k);
  };
  await Promise.all(["mass", "men"].map(async (look) => {
    const [small, large] = await Promise.all([drawn(look, 1), drawn(look, 6)]);
    let off = 0;
    // The middle of the picture, where the two units fight.
    for (let y = 105; y < 165; y++) for (let x = 210; x < 270; x++) off += Math.abs(small.v[y * small.w + x]! - large.v[y * small.w + x]!) / 3600;
    // It was 4.3 and 4.8 while each pixel was finished at one point.
    assert.ok(off < 3.6, `${look}: ${off.toFixed(1)} of 255 away from the large picture`);
  }));
});

test("Editor in Chrome: a look is tried on without touching the file, then kept from this second on", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = inventedProject(made);
  inScene(dir, file());
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const p = await drive(`${url}?scene=f`, { made, servers });
  const kept = () => (JSON.parse(readFileSync(join(dir, "content", "scenes", "f.json"), "utf8")) as SceneFile).troops;
  const button = `[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Ab hier im Film so"))`;
  assert.equal(await p.value(`${button}.hidden`), true);
  await p.value(`(() => { const s = document.querySelector("#troops"); s.value = "men"; s.dispatchEvent(new Event("change")); })()`);
  assert.equal(await p.value(`${button}.hidden`), false);
  assert.equal(kept(), undefined);
  await p.value(`${button}.click()`);
  await p.until("the look in the file", () => kept()?.length === 1);
  assert.equal(kept()![0]!.look, "men");
  await p.until("the picker back on the film", () => p.value<boolean>(`document.querySelector("#troops").value === "" && ${button}.hidden`));
  p.close();
});

test("Trodden ground: what lies under water stays water", () => {
  const s = load([{ at: "eins", look: "men" }]);
  const dry = trodden(s, plain, 6)!;
  const middle = dry.at[0];
  const wet = trodden(s, { ...plain, shore: (x: number) => x - middle }, 6)!;
  const half = (w: Float32Array, west: boolean) => sum(w.filter((_, i) => i % dry.n < dry.n / 2 === west));
  assert.ok(half(dry.worn, true) > 0 && half(dry.worn, false) > 0, "both halves are trodden while all is land");
  assert.equal(half(wet.worn, true), 0);
  assert.ok(half(wet.worn, false) > 0);
});

test("Dust: none rises from the water", () => {
  const s = load([{ at: "eins", look: "men" }]);
  assert.ok(dustAt(s, plain, 6.9).length > 0);
  assert.equal(dustAt(s, { ...plain, shore: () => -20 }, 6.9).length, 0);
});
