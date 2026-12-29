/** The shared collection of effects (src/kits/): each keeps the contract, so the engine can take a new one without knowing it. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { KITS } from "../src/kits/index.ts";
import { ELEMENTS } from "../src/scene/elements.ts";
import type { SceneFile } from "../src/scene/model.ts";
import { DRAWING_CODE } from "../src/scene/release.ts";
import { partName, problemTarget } from "../src/studio/names.ts";
import { hangsOn } from "../src/studio/thing-ops.ts";

const DIR = join(import.meta.dirname, "..", "src", "kits");
const told = { at: (w: string) => Number(w), place: (p: unknown) => p as [number, number], marks: (g: string): [number, number][] => [[g.length, 0]] };
/** One entry of each, from second 1; whoever adds an effect adds its entry here. */
const ENTRY: Record<string, object> = {
  flashes: { at: "1", on: [10, 20] },
  arrows: { at: "1", from: [0, 0], to: [10, 20], grow: 2 },
  smoke: { at: "1", on: [10, 20], seconds: 2 },
  volleys: { at: "1", shooters: "a", target: "foe", assume: "test" },
  highlights: { from: "1", to: "5", points: [[0, 0], [10, 20]], why: "test" },
};

test("Collection: every folder is in the list, with a picture, and no two share a list", () => {
  const folders = readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && !["signs", "cities", "trail", "wake"].includes(d.name)).map((d) => d.name);
  assert.equal(folders.length, KITS.length);
  const pictures = ["draw.ts", "ground.ts"];
  for (const f of folders) assert.ok(existsSync(join(DIR, f, "index.ts")) && pictures.some((p) => existsSync(join(DIR, f, p))), f);
  assert.equal(new Set(KITS.map((k) => k.list)).size, KITS.length);
  const lines = pictures.map((p) => readFileSync(join(DIR, p), "utf8")).join("\n");
  for (const k of KITS) assert.match(lines, new RegExp(`^  ${k.list}: \\w+,$`, "m"), `${k.list} has no line in src/kits/draw.ts or ground.ts`);
});

test("Collection: an effect shows nothing before it starts, something after, and the same second gives the same picture", () => {
  for (const k of KITS) {
    const x = ENTRY[k.list];
    assert.ok(x, `${k.list}: no entry in this test`);
    k.check?.(x, told);
    assert.equal(k.now(x, 0.9, told, 0), null, k.list);
    const now = k.now(x, 1.5, told, 0);
    assert.ok(now, k.list);
    k.now(x, 3, told, 0);
    assert.deepEqual(k.now(x, 1.5, told, 0), now, k.list);
    assert.ok(k.places(x).length + (k.groups?.(x).length ?? 0) > 0, k.list);
  }
});

test("Collection: its elements stand in the catalogue, and a change of its files asks for new canvases", () => {
  for (const k of KITS) if (k.element) assert.ok(ELEMENTS.includes(k.element), k.element.id);
  for (const f of ["src/kits/draw.ts", "src/kits/strike/draw.ts", "src/kits/strike/index.ts"]) assert.ok(DRAWING_CODE.includes(f), f);
});

test("Collection: the editor names every effect, finds the one a problem means, and takes it away with its group", () => {
  for (const k of KITS) {
    assert.equal(partName(k.list), k.names);
    assert.equal(problemTarget(`${k.list}/2: changed by hand`), `${k.list}/2`);
    const [group] = k.groups?.(ENTRY[k.list]) ?? [];
    if (group) assert.deepEqual(hangsOn({ [k.list]: [ENTRY[k.list]] } as unknown as SceneFile, `groups/${group}`).goes, [`${k.list}/0`]);
  }
});
