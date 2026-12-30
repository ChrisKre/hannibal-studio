/** The one way storyboards are drawn (#899): sketches are scene files, the series says how its troops look. Invented, in temporary folders. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { resolve, type SceneFile, showsAlive } from "../src/scene/model.ts";
import { INTO, named, picturesOf, type SketchFile, sketchesOf } from "../src/scene/sketches.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const REPO = join(import.meta.dirname, "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});
const load = (more: Partial<SketchFile> = {}) => resolve({ ...sceneFile, ...more } as SceneFile, script, null);
/** Another process, as a series: its settings are read when the code is loaded. */
const inSeries = (root: string, code: string) => spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8", cwd: REPO, env: { ...process.env, HANNIBAL_ROOT: root } });

test("Sketches: a picture for each beat the camera names, late in it, or the pictures the sketch asks for", () => {
  const s = load({ camera: [{ at: "0", look: [0, 0], width_km: 4 }, ...sceneFile.camera] });
  const [eins, zwei] = s.beats;
  assert.deepEqual(picturesOf("a", s).map((p) => p.beat), ["eins", "zwei"]);
  assert.ok(Math.abs(picturesOf("a", s)[1]!.t - (zwei!.start + INTO * (zwei!.end - zwei!.start))) < 0.001);
  const asked = picturesOf("a", load({ pictures: ["eins", "eins +0.5", "zwei.end -1"] }));
  assert.deepEqual(asked.map((p) => p.beat), ["eins", "eins", "zwei"]);
  assert.ok(Math.abs(asked[1]!.t - eins!.start - 0.5) < 0.001);
  assert.throws(() => picturesOf("a", load({ pictures: ["drei"] })), /names no beat/);
  assert.throws(() => picturesOf("a", load({ pictures: ["eins +50"] })), /outside its beat/);
});

test("Sketches: a beat's second picture, also from another sketch, is BEAT-2; a card has no room for a third", () => {
  const p = (sketch: string, beat: string) => ({ sketch, beat, t: 1 });
  assert.deepEqual(named([p("a", "eins"), p("a", "zwei"), p("b", "eins")]).map((x) => x.name), ["eins", "zwei", "eins-2"]);
  assert.throws(() => named([p("a", "eins"), p("b", "eins"), p("c", "eins")]), /more than two pictures/);
});

test("Troops: the series says how they look, a scene's own line wins, and nothing said is blocks", () => {
  const dir = inventedProject(made);
  const settings = JSON.parse(readFileSync(join(dir, "data", "series.json"), "utf8"));
  const ask = (troops?: string) => {
    writeFileSync(join(dir, "data", "series.json"), JSON.stringify({ ...settings, troops }));
    return inSeries(dir, `const { momentOf, resolve, showsAlive } = await import("./src/scene/model.ts"); const { sceneFile, script } = await import("./tests/invented.ts");
      const { troops: _, ...bare } = sceneFile; const s = resolve(bare, script, null), own = resolve({ ...bare, troops: [{ at: "zwei", look: "blocks" }] }, script, null);
      console.log(momentOf(s, 1).troops, showsAlive(s.file.troops), momentOf(own, 1).troops, momentOf(own, 6).troops);`);
  };
  assert.equal(ask().stdout.trim(), "blocks false blocks blocks");
  assert.equal(ask("blocks").stdout.trim(), "blocks false blocks blocks");
  assert.equal(ask("men").stdout.trim(), "men true men blocks");
  assert.match(ask("mass").stderr, /neither "blocks" nor "men"/);
  assert.equal(showsAlive([{ at: "0", look: "blocks" }]), false);
});

test("Troops: the check names a scene that shows them otherwise than its series", () => {
  const dir = inventedProject(made);
  rmSync(join(dir, "content", "scenes", "broken.json"));
  const write = (troops?: unknown) => writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify({ ...sceneFile, troops }));
  const run = () => inSeries(dir, `const { checkProject } = await import("./src/check/content.ts"); for (const i of checkProject(${JSON.stringify(dir)}, ["content/scenes/s.json"])) console.log(i.level, i.where, i.text);`);
  write([{ at: 0, look: "blocks" }]);
  const r = run();
  assert.match(r.stdout, /warning scenes\/s .*blocks.*series.*men/, r.stderr);
  write([{ at: 0, look: "men" }]);
  assert.doesNotMatch(run().stdout, /its series/);
});

test("Storyboard draw: sketches of the script into the board's folder, without a place in content/scenes", { skip: !hasChrome() && "Chrome is not here" }, () => {
  const dir = inventedProject(made);
  const draw = (...args: string[]) => spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), "storyboard", "draw", ...args], { encoding: "utf8", env: { ...process.env, HANNIBAL_ROOT: dir } });
  assert.match(draw("s").stderr, /no sketch/);
  mkdirSync(join(dir, "content", "sketches"));
  writeFileSync(join(dir, "content", "sketches", "nah.json"), JSON.stringify(sceneFile));
  writeFileSync(join(dir, "content", "sketches", "andere.json"), JSON.stringify({ ...sceneFile, script: "other" }));
  assert.deepEqual(sketchesOf(dir, "s"), ["nah"]);
  assert.match(draw("s", "drei").stderr, /no beat "drei"/);
  assert.match(draw("s", "--troops", "tiny").stderr, /--troops takes one of/);
  const r = draw("s", "zwei", "--version", "3");
  assert.equal(r.status, 0, r.stderr);
  const out = join(dir, "renders", "boards", "s", "v3");
  assert.deepEqual(readdirSync(out), ["zwei.jpg"]);
  assert.deepEqual([...readFileSync(join(out, "zwei.jpg")).subarray(0, 2)], [0xff, 0xd8]);
});
