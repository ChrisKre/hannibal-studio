/**
 * Which finished scenes a change touches: each scene with a record (data/drawn/) still draws what it drew when it was last
 * looked at. When this fails, the change moved something in a finished film: `npm run scene -- changed` names the seconds,
 * `npm run scene -- seen SCENE` measures and draws them again. Only then is the change finished.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { loadScene } from "../src/scene/command.ts";
import { changedSpans, type Drawn, drawnState, looksAt, markOf, secondsOf, spansText } from "../src/scene/drawn.ts";
import { type Group, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const ROOT = join(import.meta.dirname, "..");
const roots = [ROOT, ...readdirSync(join(ROOT, "series")).map((d) => join(ROOT, "series", d))].filter((r) => existsSync(join(r, "data", "drawn")));
for (const root of roots) for (const f of readdirSync(join(root, "data", "drawn")))
  test(`Drawn: the finished scene ${f.slice(0, -5)} draws what it drew when it was last looked at`, (t) => {
    const name = f.slice(0, -5);
    const { state, spans } = drawnState(root, name, loadScene(root, name));
    // Who changes the scene itself means to change its picture; the record is then only out of date.
    if (state === "rewritten") return t.skip(`the scene was changed since; npm run scene -- seen ${name}`);
    assert.equal(spansText(spans), "", `the code now draws ${name} differently at these seconds. Look at them: npm run scene -- seen ${name}`);
  });

const script: Script = { title: "T", language: "de", beats: ["a", "b"].map((id) => ({ id, text: Array(20).fill("Wort").join(" "), see: "…", without_fact: "label" })) as Script["beats"] };
const scene = (x: number) =>
  resolve({ format: 1, title: "T", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, places: {}, camera: [{ at: "a", look: [0, 0], width_km: 5 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [], groups: [{ id: "h", element: "counter.foot", side: "carthage", for: "x", count: 1, basis: "invented", keys: [{ at: "a", points: [[0, 0]], alpha: 1 }, { at: "b", points: [[x, 0]] }] } as unknown as Group] } as unknown as SceneFile, script);
const on = { height: () => 0, shore: () => 100 };
const record = (s: ReturnType<typeof scene>): Drawn => {
  const beats: Record<string, string> = {};
  for (const { t, beat } of secondsOf(s)) beats[beat.id] = `${beats[beat.id] ? `${beats[beat.id]} ` : ""}${markOf(s, on, t)}`;
  return { scene: "", beats };
};

test("Drawn: the seconds in which somebody stands elsewhere are named, and no others", () => {
  const s = scene(0);
  assert.deepEqual(changedSpans(s, record(s), record(scene(0))), []);
  const [span, ...more] = changedSpans(s, record(s), record(scene(3)));
  assert.deepEqual([span, more], [[10, 19], []], "from the second beat on, three metres to the side");
  assert.deepEqual(looksAt([[10, 19]]), [10, 15, 19]);
  assert.equal(spansText([[3, 3], [10, 19]]), "3 s, 10–19 s");
});
