/**
 * The fixed views of the campaign map in the editor: which camera keys are one view, cutting to one, changing one
 * everywhere. The pure parts first; the last test does it in Chrome.
 */
import assert from "node:assert/strict";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { momentOf, resolve, type SceneFile, timeOf } from "../src/scene/model.ts";
import { partAt, standsUntil, viewsOf } from "../src/scene/views.ts";
import { Studio } from "../src/studio/journal.ts";
import type { Op } from "../src/studio/ops.ts";
import { startStudio } from "../src/studio/serve.ts";
import { changeViewOps, pickViewOps } from "../src/studio/view-ops.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** Four parts of five seconds. The camera: near, wide, near again, and a dive out of it. */
const long = { ...script, beats: ["eins", "zwei", "drei", "vier"].map((id) => ({ ...script.beats[0]!, id, text: Array(10).fill("Wort").join(" ") })) };
const file = {
  ...sceneFile, stage: "campaign", title: "Karte", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" }, places: {}, texts: [], groups: [],
  camera: [
    { at: "eins", look: [0, 0], width_km: 60 },
    { at: "zwei", look: [5000, 0], width_km: 100 },
    { at: "drei", seconds: 0, look: [0, 0], width_km: 60 },
    { at: "drei +3", seconds: 1, look: [10000, 0], width_km: 20 },
  ],
} as unknown as SceneFile;
const scene = (f: SceneFile = file) => resolve(f, long, null);

function project(stage = file) {
  const dir = inventedProject(made);
  const path = join(dir, "content", "scenes", "h.json");
  writeFileSync(path, JSON.stringify(stage));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(long));
  for (const other of ["s", "elsewhere", "broken"]) rmSync(join(dir, "content", "scenes", `${other}.json`));
  const studio = new Studio(dir);
  return { dir, now: () => JSON.parse(readFileSync(path, "utf8")) as SceneFile, apply: (ops: Op[]) => studio.apply(ops, "owner") };
}
const widths = (f: SceneFile, ...at: number[]) => at.map((t) => Math.round((momentOf(scene(f), t).view.mpu * 1280) / 1000));

test("The same picture is one view however often it comes; a picture only travelled to is a dive", () => {
  const { views, dives } = viewsOf(scene());
  assert.deepEqual(views.map((v) => [v.width_km, v.keys, v.from]), [[60, [0, 2], [0, 10]], [100, [1], [5]]]);
  assert.deepEqual(dives, [3]);
});

test("A part and how long a view stands in it", () => {
  const s = scene();
  assert.deepEqual([0, 4.9, 5, 19].map((t) => partAt(s.beats, t).id), ["eins", "eins", "zwei", "vier"]);
  assert.deepEqual([0, 5, 10, 15].map((t) => standsUntil(s, t)), [5, 10, 13, 20]);
});

test("Taking a view cuts to it at the start of the part: in a new key, or in the one that stands there", () => {
  const { now, apply } = project();
  apply(pickViewOps(scene(), "h", "vier", { look: [5000, 0], width_km: 100 }));
  assert.deepEqual(widths(now(), 14.9, 15.01), [20, 100]);
  assert.equal(now().camera[4]!.locked, true, "the agent leaves it alone");
  // A key that travelled there cuts now.
  const travels = structuredClone(file) as SceneFile;
  travels.camera[1]!.seconds = 2;
  const other = project(travels);
  other.apply(pickViewOps(scene(travels), "h", "zwei", { look: [0, 0], width_km: 60 }));
  assert.deepEqual([other.now().camera.length, other.now().camera[1]!.seconds], [4, undefined]);
  assert.deepEqual(widths(other.now(), 4.9, 5.01, 6), [60, 60, 60]);
});

test("Changing a view changes it wherever the film shows it", () => {
  const { now, apply } = project();
  apply(changeViewOps(scene(), "h", viewsOf(scene()).views[0]!, { look: [1000.4, 0], width_km: 70 }));
  assert.deepEqual(now().camera.map((k) => [k.look, k.width_km]), [[[1000, 0], 70], [[5000, 0], 100], [[1000, 0], 70], [[10000, 0], 20]]);
  assert.equal(viewsOf(scene(now())).views.length, 2);
});

test("In Chrome: the views stand side by side; one is taken, one is replaced by the free view, one undo takes that back", { skip: !hasChrome() && "no Chrome" }, async () => {
  const { dir, now } = project();
  // The invented stage made ten times as wide.
  const map = join(dir, "data", "cache", "map", "campaign");
  cpSync(join(dir, "data", "cache", "map", "test"), map, { recursive: true });
  const larger = (name: string, change: (x: Record<string, never>) => object) => writeFileSync(join(map, name), JSON.stringify(change(JSON.parse(readFileSync(join(map, name), "utf8")))));
  larger("stage.json", (x) => ({ ...x, box: Object.fromEntries(Object.entries(x.box!).map(([side, v]) => [side, 10 * (v as number)])) }));
  larger("rivers.json", (x) => ({ ...x, lines: [] }));
  const site = await startStudio(dir);
  servers.push(site.server);
  const p = await drive(`${site.url}?scene=h`, { made, servers });
  const press = (where: string, what: string) => p.until(what, () => p.value<boolean>(`(() => { const b = [...document.querySelectorAll('${where} button')].find((x) => x.textContent.includes(${JSON.stringify(what)}) && !x.disabled); b?.click(); return !!b; })()`));
  const figures = () => p.value<string[]>("[...document.querySelectorAll('#views figure')].map((f) => f.querySelector('b').textContent)");
  const same = (what: string, f: () => boolean) => p.until(what, async () => f() && JSON.stringify(await p.value("studio.scene().file.camera")) === JSON.stringify(now().camera));
  try {
    await p.until("the page", () => p.value<boolean>("!!window.studio?.scene?.() && !!document.querySelector('#still-views')"));
    await p.value("(() => { const s = document.querySelector('#film input'); s.value = 7; s.dispatchEvent(new Event('input')); })()");
    await press("body", "Feste Bilder");
    assert.deepEqual(await figures(), ["Bild 1", "Bild 2, steht hier"]);
    await p.until("each is drawn", () => p.value<boolean>("[...document.querySelectorAll('#views canvas')].every((c) => c.width > 100 && new Set(c.getContext('2d').getImageData(0, c.height / 2, c.width, 1).data).size > 3)"));
    await press("#views", "Ab 0:05,0 zeigen");
    await same("the cut", () => now().camera[1]!.width_km === 60);
    assert.deepEqual(await figures(), [], "the picture is back");

    // Look around, and take that instead of a view, everywhere.
    await p.value("(() => { const c = document.querySelector('#wrap canvas'), r = c.getBoundingClientRect(); c.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true, cancelable: true })); })()");
    await press("body", "Feste Bilder");
    await p.until("the free view beside them", async () => (await figures()).at(-1) === "Deine freie Ansicht");
    await press("#views", "Durch die freie Ansicht ersetzen");
    await same("changed everywhere", () => [0, 1, 2].every((i) => now().camera[i]!.width_km < 59));
    await press("body", "Zurück");
    await same("one step back", () => [0, 1, 2].every((i) => now().camera[i]!.width_km === 60));
  } finally {
    p.close();
  }
});
