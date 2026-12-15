/**
 * The evidence lens (#307): each thing in the picture is sorted by what it rests on, and the film never draws it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lensOf } from "../src/scene/lens.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");

const script: Script = {
  title: "t",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf.", see: "They meet" },
    { id: "zwei", text: "Dreizehn vierzehn fünfzehn sechzehn.", see: "It is over" },
  ],
} as Script;
// 12 words at 120 a minute = 6 s, + 0.5 pause: the first beat ends at 6.5.
const file: SceneFile = {
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 10 }],
  time: [{ at: "eins", light: "day", hour: "Mittag", assume: "no source gives the hour" }],
  groups: [
    { id: "punier", element: "counter.foot", side: "carthage", count: 1, basis: "source", facts: ["f-punier"], keys: [{ at: "eins", line: [[0, 0], [0, 0]], alpha: 1 }] },
    { id: "boote", element: "boat", side: "carthage", count: 2, basis: "invented", note: "how many is not known", keys: [{ at: "eins", line: [[100, 0], [200, 0]], alpha: 1 }] },
    { id: "spaeter", element: "counter.foot", side: "rome", count: 1, basis: "source", facts: ["f-rom"], keys: [{ at: "eins", line: [[0, 0], [0, 0]], alpha: 0 }, { at: "zwei", line: [[0, 0], [0, 0]], alpha: 1 }] },
  ],
  texts: [
    { text: "Rhône", from: "eins", to: "eins.end", kind: "label", on: [50, 50], without_fact: "label" },
    { text: "Tag 1", from: "zwei", to: "zwei.end", kind: "counter", screen: [0.9, 0.1], facts: ["f-tag"] },
  ],
  highlights: [{ points: [[0, 0], [500, 0]], from: "eins", to: "eins.end", why: "the river as drawn" }],
  flashes: [{ at: "eins +1", on: [0, 0] }],
} as SceneFile;

test("Lens: each visible thing by what it rests on", () => {
  const s = resolve(file, script, null);
  const at2 = new Map(lensOf(s, 2).map((x) => [x.id, x]));
  assert.equal(at2.get("groups/punier")?.sure, "fact");
  assert.deepEqual(at2.get("groups/punier")?.facts, ["f-punier"]);
  assert.equal(at2.get("groups/boote")?.sure, "invented");
  assert.equal(at2.get("groups/boote")?.why, "how many is not known");
  assert.equal((at2.get("groups/boote")?.shape as { ground: unknown[] }).ground.length, 2, "one point per mark");
  assert.ok(!at2.has("groups/spaeter"), "a group not yet on screen is not in the lens");
  assert.equal(at2.get("texts/0")?.sure, "assumed");
  assert.equal(at2.get("highlights/0")?.sure, "reckoned");
  assert.equal(at2.get("highlights/0")?.why, "the river as drawn");
  assert.equal(at2.get("flashes/0")?.sure, "invented", "a flash without a fact is for the picture");
  assert.equal(at2.get("time/0")?.sure, "assumed");
  assert.equal(at2.get("time/0")?.why, "no source gives the hour");

  const at7 = new Map(lensOf(s, 7).map((x) => [x.id, x]));
  assert.equal(at7.get("groups/spaeter")?.sure, "fact");
  assert.deepEqual(at7.get("texts/1")?.shape, { screen: [0.9, 0.1] });
  assert.ok(!at7.has("texts/0") && !at7.has("flashes/0") && !at7.has("highlights/0"), "gone things leave the lens");
});

test("Lens: the film never draws it", () => {
  for (const f of ["src/web/frame.ts", "src/web/render.ts", "src/web/painted.ts", "src/web/still.ts"]) {
    assert.ok(!/lens(-panel)?\.ts/.test(readFileSync(join(REPO, f), "utf8")), `${f} must not import the lens`);
  }
});

test("Lens: every real scene sorts without error", async () => {
  const { loadScene } = await import("../src/scene/command.ts");
  for (const name of ["alpen-30s-a", "rhone-uebergang", "rhone-uebergang-karte", "rhone-uebergang-muendung", "rhone-uebergang-nah"]) {
    let s;
    try {
      s = loadScene(REPO, name);
    } catch {
      continue; // a scene whose stage or route is not built here
    }
    for (let t = 0; t <= s.seconds; t += 1) for (const x of lensOf(s, t)) assert.ok(x.facts.length || x.why || x.sure !== "fact", `${name} ${x.id}`);
  }
});

test("Lens: a clicked fact comes with its passages and words; no paths", async () => {
  const { lensFact } = await import("../src/scene/preview.ts");
  const { Project } = await import("../src/check/content.ts");
  const p = new Project(REPO);
  const id = p.ids("facts").find((f) => p.read<{ sources?: { source: string }[] }>("facts", f)?.sources?.some((s) => p.passageText(s.source)));
  if (!id) return; // no free passage in this checkout
  const f = lensFact(p, id);
  assert.notEqual(f.status, "missing");
  assert.ok(f.sources.some((s) => s.passage && s.passage.includes(s.words)), "the supporting words stand in the passage");
  assert.equal(lensFact(p, "../../etc/passwd").status, "missing");
});
