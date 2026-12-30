/**
 * The studio tools (#298): what the agent uses to list, inspect, change and look at scenes, on the command line and
 * as an MCP server. An invented project in a temporary folder; stills and clips on an invented built stage, where
 * Chrome is installed.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, test } from "node:test";
import { buildFrom, type StageConfig } from "../src/map/build.ts";
import { chromePath } from "../src/map/stills.ts";
import { type SceneFile, type Script } from "../src/scene/model.ts";
import { readBatch } from "../src/studio/cli.ts";
import { Studio } from "../src/studio/journal.ts";
import { answer, TOOLS } from "../src/studio/mcp.ts";
import { fileText } from "../src/studio/ops.ts";
import { applyBatch, clip, historyLines, inspect, listScenes, readiness, stills } from "../src/studio/tools.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const script: Script = {
  title: "t",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "Marks appear" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "Marks move" },
  ],
};
const scene: SceneFile = {
  format: 1, title: "t", script: "s", stage: "test", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 6 }],
  groups: [
    { id: "a", element: "counter.foot", side: "carthage", count: 2, basis: "invented", keys: [{ at: "eins", line: [[-100, 0], [-100, 500]], alpha: 1 }, { at: "zwei", seconds: 2, line: [[0, 0], [0, 500]] }] },
    { id: "b", element: "counter.foot", side: "rome", count: 1, basis: "invented", locked: true, keys: [{ at: "eins", line: [[1500, 0], [1500, 0]], alpha: 1 }] },
  ],
  texts: [],
} as SceneFile;

function project(): string {
  const dir = mkdtempSync(join(tmpdir(), "studio-tools-"));
  made.push(dir);
  for (const sub of ["content/scenes", "content/scripts", "data/map"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scenes", "s.json"), fileText(scene));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  return dir;
}

test("Tools: list, inspect with marks at a second, a batch with its lines, history and undo", () => {
  const dir = project();
  const [s] = listScenes(dir);
  assert.deepEqual([s!.id, s!.stage, s!.seconds, s!.groups, s!.locked, s!.on_screen], ["s", "test", 8, 2, 1, "always"]);
  const all = inspect(dir, "s");
  assert.ok(all.outline!.includes("groups/b: counter.foot rome ×1 (invented) [locked]"), all.outline!.join("\n"));
  assert.ok(all.outline!.includes("  groups/a/keys/1: at \"zwei\" over 2 s line"));
  const one = inspect(dir, "s", "groups/a", 5.5);
  assert.deepEqual(one.marks, [{ index: 0, x: 0, y: 0, alpha: 1 }, { index: 1, x: 0, y: 500, alpha: 1 }]);
  const r = applyBatch(dir, [{ scene: "s", op: "move", target: "groups/a/keys/1", by: [20, 0] }], "agent", { note: "nudge" });
  assert.deepEqual(r.lines.slice(0, 2), ["1. move groups/a/keys/1", "   s/groups/0/keys/1/line/0/0: 0 → 20"]);
  assert.deepEqual(r.problems, [{ scene: "s", errors: [], warnings: ["ground not checked: stage test is not built here"] }]);
  assert.deepEqual(historyLines(new Studio(dir).history()).map((l) => l.replace(/, \d{4}-[^:]+:\d\d:\d\d\.\d+Z/, "")), ["batch 1, agent: nudge", "  1. move groups/a/keys/1 (2 changes)"]);
  // The agent's change to what the owner locked is refused, and the batch with it.
  assert.throws(() => applyBatch(dir, [{ scene: "s", op: "move", target: "groups/a/keys/0", by: [1, 0] }, { scene: "s", op: "move", target: "groups/b/keys/0", by: [1, 0] }], "agent"), /locked by the owner/);
  assert.equal(new Studio(dir).history().length, 1);
  new Studio(dir).undo();
  assert.equal(readFileSync(join(dir, "content", "scenes", "s.json"), "utf8"), fileText(scene));
});

test("Tools: a batch file cannot claim to be the owner's", () => {
  assert.deepEqual(readBatch('[{"scene":"s","op":"lock","target":"groups/a"}]').ops.length, 1);
  assert.equal(readBatch('{"note":"n","ops":[]}').note, "n");
  assert.throws(() => readBatch('{"who":"owner","ops":[]}'), /cannot say who/);
  assert.throws(() => readBatch("nope"), /not JSON/);
});

test("MCP: initialize, the tool list, a call; a call that is refused comes back as an error, and the agent cannot unlock", async () => {
  const dir = project();
  const init = (await answer(dir, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } })) as { result: { capabilities: object } };
  assert.ok("tools" in init.result.capabilities);
  assert.equal(await answer(dir, { jsonrpc: "2.0", method: "notifications/initialized" }), undefined);
  const list = (await answer(dir, { jsonrpc: "2.0", id: 2, method: "tools/list" })) as { result: { tools: { name: string }[] } };
  assert.deepEqual(list.result.tools.map((t) => t.name), TOOLS.map((t) => t.name));
  const call = async (name: string, args: object) => ((await answer(dir, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args as never } })) as { result: { content: { text: string }[]; isError?: boolean } }).result;
  const ok = await call("apply", { ops: [{ scene: "s", op: "retime", target: "groups/a", by: 0.5 }], note: "later" });
  assert.equal(ok.isError, undefined, ok.content[0]!.text);
  assert.match(ok.content[0]!.text, /^Batch 1: s/);
  const no = await call("apply", { ops: [{ scene: "s", op: "unlock", target: "groups/b" }] });
  assert.equal(no.isError, true);
  assert.match(no.content[0]!.text, /owner/);
  assert.match((await call("history", {})).content[0]!.text, /batch 1, agent/);
  assert.match((await call("undo", {})).content[0]!.text, /Took back batch 1/);
});

function hasChrome(): boolean {
  try {
    chromePath();
    return true;
  } catch {
    return false;
  }
}

/** The project on an invented built stage (a ridge with a notch), with the real drawing code beside it. */
function builtProject(): string {
  const dir = project();
  const step = 1 / 1200;
  const [width, height] = [360, 240];
  const z = new Float32Array(width * height).map((_, c) => {
    const [x, y] = [(c % width) / width, Math.floor(c / width) / height];
    return 2000 - 1600 * Math.abs(x - 0.5) * 2 - 300 * Math.exp(-((y - 0.5) ** 2) / 0.01) + 200 * y;
  });
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -6000, east: 6000, south: -3375, north: 3375, cell: 50 },
    water: { west: -9000, east: 9000, south: -6000, north: 6000, cell: 100, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    saddle: { start: "invented", radius: 3000, minDepth: 50 },
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  const built = buildFrom(cfg, { width, height, west: 6.9, north: 45.1, step, z, water: new Uint8Array(width * height) }, { lon: 7.05, lat: 45.0 });
  const mapDir = join(dir, "data", "cache", "map", "test");
  mkdirSync(mapDir, { recursive: true });
  for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(mapDir, k), v);
  // The drawing code, its library and the block style's numbers are the real ones.
  symlinkSync(join(ROOT, "src"), join(dir, "src"));
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"));
  for (const f of ["block-style.json", "battle-tempo.json", "series.json", "city-plans.json", "growth.json"]) symlinkSync(join(ROOT, "data", f), join(dir, "data", f));
  return dir;
}

test("Tools: a still at a second, the same bytes twice; a short clip", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = builtProject();
  const a = await stills(dir, "s", [1, 5.5], { w: 320, h: 180 });
  const b = await stills(dir, "s", [1, 5.5], { w: 320, h: 180 });
  assert.equal(a.length, 2);
  assert.deepEqual(a, b);
  assert.notEqual(a[0]!.split(" ")[1], a[1]!.split(" ")[1]);
  const c = await clip(dir, "s", 3, 4, 4, { w: 320, h: 180 });
  assert.equal(c.frames.length, 5);
  for (const f of c.frames) assert.ok(existsSync(f), f);
});

test("The agent's whole loop (#300): a new scene with intentions, ready on the built stage; the owner adjusts; the next pass keeps his hand", () => {
  const dir = builtProject();
  const fresh: SceneFile = {
    format: 1, title: "neu", script: "s", stage: "test", status: "draft", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "as the other scenes of the script" },
    places: { lager: { at: [-2000, 1000], why: "invented for the test" }, furt: { at: [-1500, 1000], why: "invented for the test" } },
    camera: [{ at: "eins", look: [-1500, 1000], width_km: 8 }], groups: [{ id: "heer", element: "counter.foot", side: "carthage", count: 1, basis: "invented", keys: [] }], texts: [],
  } as SceneFile;
  const first = applyBatch(dir, [
    { scene: "neu", op: "new", value: fresh },
    { scene: "neu", op: "add", target: "intents", value: { id: "marsch", do: "march", group: "heer", from: "eins", to: "zwei.end", start: "lager", via: ["furt"], assume: "test" } },
    { scene: "neu", op: "add", target: "texts", value: { text: "Furt", kind: "label", from: "zwei", to: "zwei.end", on: "furt", without_fact: "a name for the test" } },
  ], "agent", { note: "first pass" });
  assert.deepEqual(first.problems.map((p) => p.errors), [[]], first.lines.join("\n"));
  const r = readiness(dir, "neu");
  assert.deepEqual(r.blockers, [], r.blockers.join("\n"));
  assert.equal(r.ready, true);
  assert.ok(r.notes.some((n) => /no brief/.test(n)), r.notes.join("\n"));
  // The owner moves the ford; the agent's next pass moves both places, and only its own goes.
  new Studio(dir).apply([{ scene: "neu", op: "move", target: "places/furt", by: [0, 200] }], "owner");
  const next = applyBatch(dir, [{ scene: "neu", op: "move", target: "places/furt", by: [100, 0] }, { scene: "neu", op: "move", target: "places/lager", by: [100, 0] }], "agent", { skipLocked: true, note: "second pass" });
  assert.ok(next.lines.some((l) => l.startsWith("left out (the owner's)")), next.lines.join("\n"));
  const f = new Studio(dir).read("neu");
  assert.deepEqual([f.places!.furt!.at, f.places!.furt!.locked, f.places!.lager!.at], [[-1500, 1200], true, [-1900, 1000]]);
  assert.equal(readiness(dir, "neu").notes.some((n) => /1 objects locked/.test(n)), true);
});
