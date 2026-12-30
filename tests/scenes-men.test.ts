/**
 * Every scene there is, man by man (#800): a scene in which men jump, walk on the water, stand in one another, whirl about or
 * slide does not get into the film. A new episode is measured from its first pull request on, without a word here.
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readGround } from "../src/map/ground-pack.ts";
import { loadScene } from "../src/scene/command.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const scenes = readdirSync(join(root, "content", "scenes")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
const measure = (id: string) =>
  new Promise<{ code: number; said: string }>((done) => execFile(process.execPath, [join(root, "src", "cli", "studio.ts"), "scene", "men", id], { cwd: root }, (e, out, err) => done({ code: e ? 1 : 0, said: `${out}${e ? err : ""}` })));

test("Every scene, man by man: nobody jumps, walks on the water, stands in another, whirls about or slides", { concurrency: 2 }, async (t) => {
  assert.ok(scenes.length > 0);
  await Promise.all(scenes.map((id) => {
    const skip = readGround(root, loadScene(root, id).file.stage) ? false : "its stage is not built and has no small map in git";
    return t.test(id, { skip }, async () => {
      const { code, said } = await measure(id);
      assert.equal(code, 0, said);
    });
  }));
});
