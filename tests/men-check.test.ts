/**
 * The single men of a scene, measured as they are drawn (#800): each fault is found where it is made on purpose, and scenes
 * that nobody has drawn yet are free of them. So the next episode is measured by the same rule as the last one.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { LENGTH } from "../src/scene/battle.ts";
import { type Block, planAt } from "../src/scene/blocks.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { type Figure, figures, STRIDE } from "../src/scene/figures.ts";
import { MEN, menFaults, menProblems, menSpans } from "../src/scene/men-check.ts";
import { german } from "../src/studio/german.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const plain: Footing = { height: () => 0, shore: () => 5000 };
/** Ten men in a row, two metres tall, three metres apart, who go to the east. */
const row = (gone: number, change: (f: Figure, k: number) => void = () => {}): Figure[] =>
  Array.from({ length: 10 }, (_, k) => {
    const f = { q: { of: "heer/0" } as Block, act: { kind: "man", unit: 1 } as Figure["act"], k, row: 0, x: gone, y: 3 * k, h: 0, low: 0, there: 1, cut: 0, fast: 0, step: gone / (2 * STRIDE.man), go: 1, gait: 1 as const, tall: 2, room: 3 };
    change(f, k);
    return f;
  });
const kinds = (before: Figure[], now: Figure[], on: Pick<Footing, "shore"> = plain, ...more: [((of: string) => boolean)?, ((of: string) => boolean)?]) => menFaults(before, now, 0.25, on, ...more).map((f) => `${f.what} ${f.most}/${f.of}`);

test("Men check: a sound march has no fault, and each fault is found where it is made", () => {
  assert.deepEqual(kinds(row(0), row(0.4)), []);
  assert.deepEqual(kinds(row(0), row(0.4, (f, k) => { if (k === 3) (f.x += 8), (f.y += 0.5); })), ["jump 1/10"]);
  assert.deepEqual(kinds(row(0), row(0.4), { shore: (_x, y) => 10 - y }), ["water 6/10"]);
  assert.deepEqual(kinds(row(0), row(0.4, (f) => { f.y = f.k * 0.01; })).filter((f) => f.startsWith("heap")), ["heap 10/10"]);
  assert.deepEqual(kinds(row(0), row(0.4, (f, k) => { if (k < 5) f.h = 2; })), ["spin 5/10"]);
  assert.deepEqual(kinds(row(0), row(0.4, (f) => { f.step = 0; })), ["feet 10/10"], "they slide");
  assert.deepEqual(kinds(row(0), row(0.4, (f) => { f.step *= 3; })), ["feet 10/10"], "they skate");
});

test("Men check: who is carried may be on the water, a new picture is no jump, the fallen and the fading do not count", () => {
  assert.deepEqual(kinds(row(0), row(0.4), { shore: () => -50 }, () => true), []);
  assert.deepEqual(kinds(row(0), row(400), plain, () => false, () => true), []);
  assert.deepEqual(kinds(row(0), row(400, (f) => { f.low = 1; })), []);
  assert.deepEqual(kinds(row(0), row(400, (f) => { f.there = 0.3; })), []);
});

const script = { title: "t", beats: [{ id: "marsch", text: "Sie kommen. Dann kämpfen sie.", see: "x", pace: { seconds: 30, sentences: [0, 12] } }, { id: "danach", text: "Ende eins zwei drei.", see: "y" }] } as Script;
const at = (a: number, d: number): [number, number] => [Math.round(a * LENGTH), Math.round(d * LENGTH)];
/** Two units march up in one picture and fight in the next moment: the battle gives them other places than the march left them. */
const fight = (shift: number, until = "danach.end") => resolve({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "t" }, camera: [{ at: "marsch", look: [0, 0], width_km: 4 }], texts: [],
  troops: [{ at: "marsch", look: "men" }],
  groups: ([["rom", "rome", -1], ["gallier", "gauls", 1]] as const).map(([id, side, s]) => ({ id, element: "counter.foot", side, count: 1, basis: "source", keys: [
    { at: "marsch", points: [[s * 900, shift]], facing: s < 0 ? 90 : 270, alpha: 1 }, { at: "marsch +1", seconds: 8, points: [[s * 420, shift]], facing: s < 0 ? 90 : 270 }] })),
  battles: [{
    id: "b", version: 1, from: "marsch +12", until, at: [0, 0], ahead: 90, assume: "test",
    units: [{ id: "r", group: "rom", blocks: 25, files: 5, at: at(0, -9), facing: 0 }, { id: "g", group: "gallier", blocks: 25, files: 5, at: at(0, 9), facing: 180 }],
    steps: [], meet: [{ units: ["r"], on: ["g"], contact: "marsch +22" }], ends: [{ units: ["g"], at: "marsch +27", how: "flee" }],
  }],
} as unknown as SceneFile, script, null);

test("Men check: from the march into the fight nobody jumps, whirls, slides or stands in another", () => {
  for (const shift of [0, 60, -110]) {
    const s = fight(shift);
    assert.deepEqual(menProblems(s, menSpans(s, plain, [[0, 32]], 0.1)), [], `${shift} m beside their place in the fight`);
  }
});

test("Men check: a fight that ends in the picture and puts its men back where the march left them is refused", () => {
  const s = fight(0, "marsch +28");
  assert.match(menProblems(s, menSpans(s, plain, [[26, 29]])).join("\n"), /^group rom: \d+ of \d+ men are suddenly somewhere else at 27\.8–28\.0 s \(marsch\)/m);
});

const WIDE = 1e6;
/** A coast close to the road, with a bay that comes over it; as on the real map its distance ends at 12.8 km. */
const coast: Footing = { map: true, height: () => 0, shore: (x, y) => Math.max(-12800, Math.min(12800, y + 25000 - 40000 * Math.exp(-((x / 60000) ** 2)))) };
const words: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(80).fill("Wort").join(" "), see: "x", without_fact: "label" }] };
const campaign = (men: unknown[], element = "counter.foot") => resolve({
  format: 1, title: "T", script: "t", stage: "campaign", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "x" },
  camera: [{ at: "a", look: [0, 0], width_km: WIDE / 1000 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [{ at: "a", look: "men" }],
  groups: [{ id: "h", element, side: "carthage", count: 1, basis: "invented", men, keys: [{ at: "a", points: [[-300000, 0]], alpha: 1 }, { at: "a +5", seconds: 20, points: [[250000, 0]] }] }],
} as unknown as SceneFile, words, null);

test("Men check: on a campaign map newcomers on the march and a bay across the road make no heap, no jump and nobody walks on the sea", () => {
  const grows = [{ at: "a", unknown: true, assume: "test" }, { at: "a +9", seconds: 3, foot: 40000, horse: 6000, assume: "test" }, { at: "a +16", seconds: 2, foot: 25000, horse: 5000, assume: "test" }];
  for (const [name, on] of [["open land", { ...coast, shore: () => 12800 }], ["coast", coast]] as const) {
    const s = campaign(grows);
    assert.deepEqual(menProblems(s, menSpans(s, on, undefined, 0.2)), [], name);
  }
});

test("Men check: a few of a group of horse are riders, a few of a group of foot are men", () => {
  for (const [element, kind] of [["counter.horse", "rider"], ["counter.foot", "man"]] as const) {
    const s = campaign([{ at: "a", few: true, assume: "test" }], element);
    assert.deepEqual([...new Set(figures(planAt(s, coast, 2).blocks, 2).filter((f) => f.act.kind !== "horse").map((f) => f.act.kind))], [kind]);
  }
});

test("Men check: a scene whose troops are drawn as blocks has no single men to measure", () => {
  const s = campaign([{ at: "a", unknown: true, assume: "test" }]);
  s.file.troops = [{ at: "a", look: "blocks" }];
  assert.deepEqual(menSpans(s, { ...coast, shore: () => -500 }), []);
});

test("Men check: every fault has its sentence, which says who, when and how much", () => {
  const s = campaign([{ at: "a", unknown: true, assume: "test" }]);
  const said = menProblems(s, (["jump", "water", "heap", "spin", "feet"] as const).map((what) => ({ what, group: "h", most: 5, of: 9, value: 2.5, from: 1, to: 2, at: [3, 4] })));
  assert.equal(said.length, 5);
  assert.ok(said.every((x) => x.startsWith("group h: ") && x.includes("1.0–2.0 s (a)")), said.join("\n"));
  assert.ok(said.every((x) => german(x).startsWith("Gruppe h: ") && german(x) !== x), said.map(german).join("\n"));
  assert.ok(MEN.look <= 0.25);
});

test("Men check: figures of nobody are nobody", () => assert.deepEqual(figures([], 3), []));
