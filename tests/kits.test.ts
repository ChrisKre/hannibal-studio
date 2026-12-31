/** The shared collection of effects (src/kits/): each keeps the contract, so the engine can take a new one without knowing it. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import style from "../data/block-style.json" with { type: "json" };
import { standGroup } from "../src/kits/ground.ts";
import { GROUP_KITS, KITS } from "../src/kits/index.ts";
import type { Camps, Site } from "../src/kits/kit.ts";
import { H } from "../src/scene/blocks.ts";
import { ELEMENTS } from "../src/scene/elements.ts";
import type { Mark, SceneFile } from "../src/scene/model.ts";
import { GROUND_OF } from "../src/scene/placement.ts";
import { DRAWING_CODE } from "../src/scene/release.ts";
import { groupName, partName, problemTarget } from "../src/studio/names.ts";
import { hangsOn } from "../src/studio/thing-ops.ts";

const DIR = join(import.meta.dirname, "..", "src", "kits");
const told = { at: (w: string) => Number(w), place: (p: unknown) => p as [number, number] };
/** Folders the engine calls by name, and those of what a scene places as a group. */
const BY_NAME = ["signs", "cities", "banner", "trail", "wake"];
const GROUPS = ["camp", "fire", "paddock", "trek", "wagon-ring"];
/** One entry of each, from second 1; whoever adds an effect adds its entry here. */
const ENTRY: Record<string, object> = {
  growth: { from: "1", to: "9", data: "example", on: [0, 0], years: [{ at: "1", year: 1 }, { at: "2", seconds: 2, year: 1960 }], assume: "test" },
  fog: { side: "rome", points: [[0, 0], [0, 90], [90, 90], [90, 0]], from: "1", to: "9", opens: [0, 0], assume: "test" },
  flashes: { at: "1", on: [10, 20] },
  plans: { at: "1", until: "9", points: [[0, 0], [900, 90], [900, 900]], grow: 2, side: "carthage", why: "test", assume: "test" },
  arrows: { at: "1", from: [0, 0], to: [10, 20], grow: 2 },
  ramparts: { side: "rome", points: [[0, 0], [0, 900]], from: "1", to: "9", assume: "test" },
  smoke: { at: "1", on: [10, 20], seconds: 2 },
  volleys: { at: "1", shooters: "a", target: "foe", assume: "test" },
  highlights: { from: "1", to: "5", points: [[0, 0], [10, 20]], why: "test" },
  halts: { groups: ["a"], on: [0, 0], from: "1", done: "20", sleep: "24", wake: "28", to: "43", wood: [[90, 0]], gates: [50], palisade: true, assume: "test" },
  weather: { kind: "rain", from: "1", to: "10", assume: "test" },
  pages: { from: "1", to: "9", on: [[0, 0], [10, 20]], km: 1, groups: ["a"], why: "test" },
  cuts: { from: "1", to: "9", on: [10, 20], opens: 2, why: "test" },
  leaves: { id: "a", page: "question", from: "1", to: "10", words: "Wohin?" },
};

test("Collection: every folder is in the list, with a picture, and no two share a list", () => {
  const folders = readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && ![...BY_NAME, ...GROUPS].includes(d.name)).map((d) => d.name);
  assert.equal(folders.length, KITS.length);
  const pictures = ["draw.ts", "ground.ts"];
  for (const f of folders) assert.ok(existsSync(join(DIR, f, "index.ts")) && (pictures.some((p) => existsSync(join(DIR, f, p))) || KITS.some((k) => k.whole && k.list === f)), f);
  assert.equal(new Set(KITS.map((k) => k.list)).size, KITS.length);
  const lines = pictures.map((p) => readFileSync(join(DIR, p), "utf8")).join("\n");
  for (const k of KITS) if (!k.whole) assert.match(lines, new RegExp(`^  ${k.list}: \\w+,$`, "m"), `${k.list} has no line in src/kits/draw.ts or ground.ts`);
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
    assert.ok(k.places(x).length + (k.groups?.(x).length ?? 0) > 0 || k.whole, k.list);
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

test("Collection: what is placed as a group stands on the ground, has a German name and a place in the catalogue, and burns where it can", () => {
  assert.equal(GROUP_KITS.length, GROUPS.length);
  const count = (c: Camps) => Object.values(c).reduce((n: number, l) => n + l.length, 0);
  const mark = (element: string, x = 0) => ({ group: "g", index: 0, element, side: "neutral", x, y: 0, alpha: 1 }) as unknown as Mark;
  const draw = (n: Mark, marks: Mark[]) => {
    const out: Camps = { parts: [], soil: [], flames: [], smoke: [], glows: [] };
    const site: Site = { H, t: 3, mpu: 4, size: 1, map: false, height: () => 0, man: 40, way: { back: (s: number) => ({ x: -s, y: 0, h: 0 }), go: 1 }, id: 1, side: Object.keys(style.sides)[0]!, marks };
    assert.ok(standGroup(out, n, site));
    return out;
  };
  for (const k of GROUP_KITS) for (const e of k.elements) {
    assert.ok(ELEMENTS.includes(e), e.id);
    assert.equal(GROUND_OF[e.id], "land");
    assert.equal(groupName({ element: e.id, side: "neutral", count: 1 }), k.german[e.id]![0]);
    const n = mark(e.id);
    const alone = draw(n, [n]);
    assert.ok(count(alone) > 0, e.id);
    assert.deepEqual(draw(n, [n]), alone);
    if (!k.burns) continue;
    const [near, far] = [mark("fire", 5), mark("fire", 1e5)];
    assert.ok(draw(n, [n, near]).flames.length > 0 && !draw(n, [n, far]).flames.length, `${e.id} burns from a fire in it only`);
    assert.equal(count(draw(near, [n, near])), 0, "a fire in it is not drawn by itself");
    assert.ok(count(draw(far, [n, far])) > 0);
  }
  assert.equal(standGroup({ parts: [], soil: [], flames: [], smoke: [], glows: [] }, mark("counter.foot"), {} as Site), false);
});
