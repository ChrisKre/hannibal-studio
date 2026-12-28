/**
 * Battles block by block (#510): a second is always the same picture, lines meet, fall and close up, whoever flees runs,
 * whoever lands comes out of a boat; and what cannot be worked out, or never happens in its time, is named.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import tempo from "../data/battle-tempo.json" with { type: "json" };
import { type Battle, battleBlocks, battleFilms, battleProblems, fighters, LENGTH } from "../src/scene/battle.ts";
import { planAt } from "../src/scene/blocks.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const plain: Footing = { height: () => 0, shore: () => 5000 };
const script = { title: "t", beats: [
  { id: "kampf", text: "Sie kämpfen. Dann fliehen sie.", see: "They fight", pace: { seconds: 40, sentences: [0, 30] } },
  { id: "danach", text: "Eins zwei drei vier fünf sechs sieben acht neun zehn.", see: "It is over" },
] } as Script;
const base: Battle = {
  id: "b", from: "kampf", until: "danach.end", at: [0, 0], ahead: 90, assume: "test",
  units: [{ id: "r", group: "rom", blocks: 10, files: 5, at: [0, 0] }, { id: "g", group: "gallier", blocks: 15, files: 5, at: [0, 300], facing: 180 }],
  steps: [
    { at: "kampf", units: ["r"], do: "attack", on: ["g"] },
    { at: "kampf +12", units: ["g"], do: "lose", blocks: 6, until: "kampf +28" },
    { at: "kampf +15", units: ["g"], do: "give", lengths: 1.5, until: "kampf +25" },
    { at: "kampf +30", units: ["g"], do: "flee", ways: [[[0, 1200], [0, 9000]]] },
  ],
};
const scene = (battle: Partial<Battle> = {}, more: Partial<SceneFile> = {}): SceneFile => ({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "kampf", look: [200, 0], width_km: 4 }], texts: [],
  groups: [
    { id: "rom", element: "counter.foot", side: "rome", count: 1, basis: "source", keys: [{ at: "kampf", points: [[0, 0]], alpha: 1 }] },
    { id: "gallier", element: "counter.foot", side: "gauls", count: 1, basis: "source", keys: [{ at: "kampf", points: [[300, 0]], alpha: 1 }] },
    { id: "boote", element: "boat", side: "neutral", count: 2, basis: "source", keys: [{ at: "kampf", points: [[-600, 100], [-600, -100]], alpha: 1 }, { at: "kampf", seconds: 3, points: [[-300, 100], [-300, -100]] }] },
  ],
  battles: [{ ...structuredClone(base), ...battle }], ...more,
}) as SceneFile;
const load = (f: SceneFile) => resolve(f, script, null);

test("Battle: a second gives the same blocks whatever was asked before, and in a scene loaded again", () => {
  const s = load(scene());
  const first = battleBlocks(s, plain, 21.37);
  for (const t of [35, 2, 21.4]) battleBlocks(s, plain, t);
  assert.deepEqual(battleBlocks(s, plain, 21.37), first);
  assert.deepEqual(battleBlocks(load(scene()), plain, 21.37), first);
});

test("Battle: its blocks stand in for the marks of its groups while it lasts, one sign on every block", () => {
  const s = load(scene({ until: "danach" }));
  assert.deepEqual(momentOf(s, 5).marks.map((m) => m.element), ["boat", "boat"]);
  assert.equal(planAt(s, plain, 5).blocks.filter((b) => b.mark === "x").length, 25);
  assert.ok(planAt(s, plain, 5).blocks.every((b) => b.part.join() === "0,0,1,1"));
  assert.equal(battleBlocks(s, plain, 41).length, 0);
  assert.ok(momentOf(s, 41).marks.some((m) => m.group === "gallier"), "the marks are back afterwards");
});

test("Battle: the lines meet, the front falls and lies dark to the end, the file behind steps up, the rest runs", () => {
  const s = load(scene());
  const at = (t: number) => fighters(s, t);
  const gap = (t: number) => Math.min(...at(t).filter((q) => q.of[0] === "g" && !q.fallen).map((q) => q.x)) - Math.max(...at(t).filter((q) => q.of[0] === "r" && !q.fallen).map((q) => q.x));
  assert.ok(gap(1) > 4 * LENGTH && gap(11) < 1.6 * LENGTH, `${gap(1)}, ${gap(11)}`);
  const down = at(29.5).filter((q) => q.fallen === 1);
  assert.equal(down.length, 6);
  assert.ok(down.every((q) => q.of === "gallier/0"));
  const later = new Map(at(39).map((q) => [q.id, q]));
  for (const q of down) assert.ok(Math.hypot(later.get(q.id)!.x - q.x, later.get(q.id)!.y - q.y) < 1e-3, "it lies where it fell");
  assert.ok(battleBlocks(s, plain, 39).filter((b) => b.fallen === 1).length === 6);
  const run = at(39).filter((q) => q.of[0] === "g" && !q.fallen);
  assert.ok(run.every((q) => q.speed > 0.8 && q.x > 600), "each runs");
  assert.deepEqual(battleProblems(s), []);
});

test("Battle: nobody walks, runs or stands inside another; no block moves faster than the tempo allows", () => {
  const s = load(scene());
  for (let t = 0; t < 40; t += 0.5) {
    const up = fighters(s, t).filter((q) => !q.fallen);
    for (const q of up) assert.ok(q.speed < tempo.flee * 1.3, `${q.speed} at ${t}`);
    up.forEach((p, i) => up.slice(i + 1).forEach((q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 0.75 * LENGTH, `${p.id} and ${q.id} at ${t}`)));
  }
});

test("Battle: who lands comes out of the boats one after the other and forms up", () => {
  const s = load(scene({
    units: [{ id: "r", group: "rom", blocks: 10, files: 5 }],
    steps: [{ at: "kampf", units: ["r"], do: "land", from: ["boote"], form: [[0, 0]] }],
  }));
  assert.equal(fighters(s, 2).length, 0, "the boats are still on their way");
  const n = [4, 5, 6, 8].map((t) => fighters(s, t).length);
  assert.ok(n[0]! < n[1]! && n[1]! < n[2]! && n[3] === 10, n.join());
  assert.ok(fighters(s, 3.9).every((q) => q.x < -230), "at the boats first");
  assert.ok(fighters(s, 30).every((q) => q.x < 10 && q.x > -2.5 * LENGTH), "in line at the end");
});

test("Battle: the last ranks turn round and are a unit of their own", () => {
  const s = load(scene({ steps: [{ at: "kampf +1", units: ["g"], do: "split", ranks: 1, as: ["h"] }] }));
  const east = fighters(s, 20).filter((q) => q.of[0] === "g" && Math.cos(q.h) > 0.9);
  assert.equal(east.length, 5);
  assert.equal(battleFilms(s)[0]!.men.length, 25);
});

test("Battle: what never happens in its time is named; what cannot be read is refused", () => {
  const early = load(scene({ steps: [{ at: "kampf", units: ["g"], do: "lose", blocks: 3, until: "kampf +3" }] }));
  assert.match(battleProblems(early).join(), /with no foe before it/);
  const far = load(scene({ units: [base.units[0]!, { ...base.units[1]!, at: [0, 9000] }], steps: [base.steps[0]!] }));
  assert.match(battleProblems(far).join(), /never reaches its foe/);
  const bad = (b: Partial<Battle>, why: RegExp) => assert.throws(() => load(scene(b)), why);
  bad({ assume: "" }, /assume/);
  bad({ units: [{ ...base.units[0]!, group: "punier" }] }, /no group "punier"/);
  bad({ steps: [{ at: "kampf", units: ["x"], do: "attack", on: ["g"] }] }, /no unit "x"/);
  bad({ steps: [base.steps[3]!, base.steps[0]!] }, /comes before the step above/);
  bad({ units: [{ id: "r", group: "rom", blocks: 10, files: 5 }], steps: [] }, /says where it stands/);
});

test("Battle: horse rides faster than foot walks, meets in open order, and more of the losers fall", () => {
  const horse = scene({
    units: [{ id: "n", group: "gallier", piece: "block.numidians", blocks: 10, files: 5, at: [0, 480], facing: 180 }, { id: "r", group: "rom", blocks: 6, files: 4, at: [0, -480] }],
    steps: [
      { at: "kampf", units: ["n"], do: "attack", on: ["r"], pace: "charge" },
      { at: "kampf", units: ["r"], do: "attack", on: ["n"], pace: "charge" },
      { at: "kampf +9", units: ["n"], do: "lose", blocks: 4, until: "kampf +14" },
      { at: "kampf +9.5", units: ["r"], do: "lose", blocks: 3, until: "kampf +14" },
      { at: "kampf +15", units: ["n"], do: "flee", ways: [[[0, 500], [0, 4000]]] },
      { at: "kampf +16", units: ["r"], do: "march", to: [[0, 1500]] },
    ],
  });
  for (const g of horse.groups) if (g.id !== "boote") g.element = "counter.horse";
  const s = load(horse);
  assert.deepEqual(battleProblems(s), []);
  assert.ok(battleFilms(s)[0]!.clash![0] < 9, "960 m in under 9 seconds");
  const down = (g: string) => fighters(s, 18).filter((q) => q.of.startsWith(g) && q.fallen === 1).length;
  assert.deepEqual([down("gallier"), down("rom")], [4, 3]);
  assert.ok(battleBlocks(s, plain, 6).every((b) => b.mark === "slash"));
  assert.throws(() => load(scene({ units: [{ ...base.units[0]!, piece: "block.camels" }, base.units[1]!] })), /no kind of unit/);
});

test("Pace: a beat with a pace of its own keeps its length whatever the voice does, and its sentences their seconds", () => {
  const s = resolve(scene(), script, null, { kampf: 9, danach: 7 });
  assert.deepEqual([s.beats[0]!.end, s.beats[1]!.end], [40, 47]);
  assert.deepEqual(s.beats[0]!.sentences, [0, 30]);
});

/** A route in a wide bend: 3 km east, a quarter circle, then north; the ground is higher to its left. */
const bend = (() => {
  const pts: [number, number][] = [];
  for (let x = -3000; x < 0; x += 50) pts.push([x, 0]);
  for (let a = 0; a <= 90; a += 5) pts.push([600 * Math.sin((a * Math.PI) / 180), 600 - 600 * Math.cos((a * Math.PI) / 180)]);
  for (let y = 650; y <= 3000; y += 50) pts.push([600, y]);
  let d = 0;
  const points = pts.map(([x, y], i) => [x, y, 0, (d += i ? Math.hypot(x - pts[i - 1]![0], y - pts[i - 1]![1]) : 0)] as [number, number, number, number]);
  const high = points.map((_, i) => {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as [number, number];
  });
  return { id: "bend", label: "t", grade: "reconstructed", points, high, length: d };
})();
const fromBend = (x: number, y: number) => Math.min(...bend.points.map((p) => Math.hypot(p[0] - x, p[1] - y)));
const column = (steps: Battle["steps"], more: Battle["units"] = [], across = 0) =>
  resolve(scene({ units: [{ id: "r", group: "rom", blocks: 40, files: 5, at: { place: { route: 0.45, across } }, column: true }, ...more], steps }, { route: { id: "bend", keys: [] } }), script, bend);

test("Column: every block goes the way the front went, two by two, round the bend and beside the route", () => {
  for (const across of [0, 150]) {
    const s = column([{ at: "kampf", units: ["r"], do: "march", route: 0.7, column: true }], [], across);
    for (const t of [0, 10, 20, 35]) {
      const all = fighters(s, t);
      assert.equal(all.length, 40);
      assert.ok(all.every((q) => q.front > 0.99), "every block of a column carries the sign (#551)");
      for (const q of all) assert.ok(Math.abs(fromBend(q.x, q.y) - across) < 1.3 * LENGTH, `${t}: ${fromBend(q.x, q.y)}`);
      for (const p of all) for (const q of all) if (p.id < q.id) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 0.8 * LENGTH, "none in another");
    }
  }
});

test("Column: it is struck on its flank, each attacker at a stretch of its own; it draws up in its files again when it attacks", () => {
  const foe = (id: string, y: number) => ({ id, group: "gallier", blocks: 10, files: 5, at: { place: [y, 700] as [number, number] }, facing: 90 });
  const s = column([
    { at: "kampf", units: ["g1", "g2"], do: "attack", on: ["r"] },
    { at: "kampf +20", units: ["r"], do: "lose", blocks: 4, until: "kampf +34" },
  ], [foe("g1", -500), foe("g2", -500)]);
  assert.deepEqual(battleProblems(s), []);
  const at = fighters(s, 33).filter((q) => q.of[0] === "g");
  const middle = (n: number) => { const l = at.filter((q) => q.of === `gallier/${n}`); return l.reduce((a, q) => a + q.x, 0) / l.length; };
  assert.ok(Math.abs(middle(0) - middle(1)) > 4 * LENGTH, `${middle(0)} ${middle(1)}`);
  assert.ok(at.every((q) => q.y > 0), "from the side they came from");
  // Who falls had a foe beside him: nobody dies on the far side of the column.
  const down = fighters(s, 36).filter((q) => q.of[0] === "r" && q.fallen > 0);
  assert.equal(down.length, 4);
  assert.ok(down.every((q) => q.y > 0), String(down.map((q) => q.y)));
  const wide = column([{ at: "kampf", units: ["r"], do: "attack", on: ["g"] }], [foe("g", -100)]);
  const r = fighters(wide, 30).filter((q) => q.of[0] === "r");
  assert.equal(new Set(r.map((q) => q.unit.files.length)).values().next().value, 5);
  assert.ok(r.filter((q) => q.front > 0.9).length <= 5, "drawn up, only its front row carries the sign");
});

test("Column: a march says where to in one way; along the route it is one unit's", () => {
  assert.throws(() => column([{ at: "kampf", units: ["r"], do: "march" }]), /one of them/);
  assert.throws(() => column([{ at: "kampf", units: ["r"], do: "march", route: 0.6, to: [[0, 0]] }]), /one of them/);
});
