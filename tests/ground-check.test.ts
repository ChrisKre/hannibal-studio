/**
 * Ships on water, troops on land (8 Dec 2026): the ground check follows every mark through the scene against the
 * stage's water as the painted look draws it. An invented stage in a temporary folder: land in the west, sea in the
 * east, a river line across the land.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { drawnGround, groundProblems, groundSpans, waterAt } from "../src/scene/ground-check.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const script: Script = {
  title: "t",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "Boats wait" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "They put to sea" },
  ],
} as Script;
// 6 words at 120 a minute = 3 s, + 0.5 pause: beats at 0 and 3.5; 8 s in all.
const base = (more: Partial<SceneFile>): SceneFile => ({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [5000, 2500], width_km: 12 }], groups: [], texts: [], ...more,
});

/** 100 × 50 cells of 100 m from west 0, north 5000: land west of x = 6000, sea east of it; a river line along y = 2500. */
function toyStage(): string {
  const root = mkdtempSync(join(tmpdir(), "ground-"));
  const dir = join(root, "data", "cache", "map", "toy");
  mkdirSync(dir, { recursive: true });
  const [W, H] = [100, 50];
  writeFileSync(join(dir, "stage.json"), JSON.stringify({ width: W, height: H, box: { west: 0, north: 5000, cell: 100 } }));
  const relief = Buffer.alloc(W * H * 4);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (c >= 60) relief[(r * W + c) * 4 + 2] = 4;
  writeFileSync(join(dir, "relief.bin"), relief);
  // Drainage 100,000 times the smallest: about 9 units wide at 100 m a unit, so about 450 m either side of the line.
  writeFileSync(join(dir, "rivers.json"), JSON.stringify({ km2Min: 1, lines: [{ points: [[0, 2500], [3000, 2500], [6000, 2500]], km2: [1e5, 1e5, 1e5] }] }));
  return root;
}

test("Ground: water is the sea and the river as drawn at that camera", () => {
  const root = toyStage();
  try {
    const g = drawnGround(root, "toy");
    assert.equal(waterAt(g, 8000, 1000, 10), true, "the sea");
    assert.equal(waterAt(g, 2000, 1000, 10), false, "dry land");
    assert.equal(waterAt(g, 2000, 2500, 10), true, "on the river line");
    assert.equal(waterAt(g, 2000, 2500 + 2000, 10), false, "two km off the line");
    // The line is drawn wider in metres the wider the view: 300 m off it is water at 100 m a unit, not at 10 m.
    assert.equal(waterAt(g, 2000, 2800, 100), true);
    assert.equal(waterAt(g, 2000, 2800, 10), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Ground: a boat on land and a counter in the sea are named with their seconds; afloat and on_screen excuse them", () => {
  const root = toyStage();
  try {
    const g = drawnGround(root, "toy");
    const file = base({
      groups: [
        // On land until zwei, then out to sea.
        { id: "boote", kind: "boats", element: "boat", side: "carthage", count: 2, basis: "invented", keys: [{ at: "eins", line: [[1000, 1000], [2000, 1000]], alpha: 1 }, { at: "zwei", seconds: 1, points: [[8000, 1000], [9000, 1500]] }] },
        // On the river line the whole time: fine.
        { id: "floss", kind: "boats", element: "raft", side: "carthage", count: 1, basis: "invented", keys: [{ at: "eins", line: [[2500, 2500], [2500, 2500]], alpha: 1 }] },
        // Troops standing in the sea from zwei.
        { id: "heer", kind: "carthaginians", count: 1, basis: "invented", keys: [{ at: "eins", line: [[3000, 1000], [3000, 1000]], alpha: 1 }, { at: "zwei", seconds: 0, line: [[7000, 1000], [7000, 1000]] }] },
        // Out of the picture: not judged.
        { id: "fern", kind: "boats", element: "boat", side: "carthage", count: 1, basis: "invented", keys: [{ at: "eins", line: [[-5000, 4900], [-5000, 4900]], alpha: 1 }] },
      ],
      camera: [{ at: "eins", look: [5000, 2500], width_km: 12 }],
    } as Partial<SceneFile>);
    const s = resolve(file, script, null);
    const problems = groundProblems(s, groundSpans(s, g));
    assert.equal(problems.length, 2, problems.join("\n"));
    assert.match(problems[0]!, /^group boote: a boat floats, but stands on land at 0\.0–4\.\d s \(mark 1, eins\)/);
    assert.match(problems[1]!, /^group heer: a counter\.foot stands on land, but is in the water .* at 3\.5–8\.0 s/);
    // afloat for the troops' seconds, and the scene cut out before the boats sail: nothing left.
    const heer = file.groups.find((x) => x.id === "heer")!;
    heer.afloat = [{ from: "zwei", to: "zwei.end", why: "they cross in boats" }];
    const later = resolve({ ...file, on_screen: [{ from: "zwei +1", to: "zwei.end", why: "the campaign map before" }] }, script, null);
    assert.deepEqual(groundProblems(later, groundSpans(later, g)), []);
    // A point list must give each mark one point; afloat needs a why.
    assert.throws(() => resolve({ ...file, groups: [{ ...file.groups[0]!, keys: [{ at: "eins", points: [[1, 1]] }] }] }, script, null), /1 points for 2 marks/);
    assert.throws(() => resolve({ ...file, groups: [{ ...heer, afloat: [{ from: "eins", to: "zwei", why: "" }] }] }, script, null), /needs a why/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
