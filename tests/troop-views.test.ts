/** The trial of #977 (src/scene/troop-views.ts): off without its word; with it, blocks that count, men on the same ground, a change nobody jumps in. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Footing } from "../src/scene/block-ground.ts";
import { type Block, notInBlocks, planAt } from "../src/scene/blocks.ts";
import { resolve, type Scene, type SceneFile, type Script } from "../src/scene/model.ts";
import { chainAt } from "../src/scene/troop-lines.ts";
import { sinks, unitSize } from "../src/scene/troop-views.ts";

const script: Script = { title: "Invented", beats: [{ id: "eins", text: Array(20).fill("Wort").join(" "), see: "…" }] } as Script;
const land: Footing = { height: (x, y) => 40 + 0.05 * x + 0.02 * y, shore: () => 5000 };
const unit = (id: string, at: number[], more: object = {}) => ({ id, element: "counter.foot", side: "carthage", count: 1, basis: "invented", keys: [{ at: "eins", points: [at], alpha: 1, facing: 90 }], ...more });
const nine = { men: [{ at: "eins", foot: 9000, assume: "invented" }] };
const file = (groups: object[], more: object = {}): SceneFile =>
  ({ format: 1, title: "T", script: "s", stage: "t", timing: { words_per_minute: 60, pause: 0, tail: 0, how: "t" }, camera: [{ at: "eins", look: [0, 0], width_km: 24 }], groups, texts: [], places: {}, troops: [{ at: 0, look: "blocks" }], ...more }) as unknown as SceneFile;
const scene = (f: SceneFile): Scene => resolve(f, script, null);
const box = (L: Block[]) => (["x", "y"] as const).map((k) => [Math.min(...L.map((b) => b[k] - b.L / 2)), Math.max(...L.map((b) => b[k] + b.L / 2))]).flat();
const changes = [{ at: 0, look: "blocks" }, { at: "eins +2", look: "men", seconds: 3 }];

test("Trial: without its word nothing of it is taken, and the plan is as it was", () => {
  const plain = scene(file([unit("a", [0, 0])]));
  assert.equal(planAt(plain, land, 1).trial, undefined);
  assert.throws(() => scene(file([unit("a", [0, 0])], { troops: changes })), /on trial only/);
  assert.throws(() => scene(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal", place: [0, 0] } })])), /on trial only/);
  assert.match(notInBlocks(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal" } })]), 20)!, /campaign map only/);
  assert.throws(() => scene(file([unit("a", [0, 0])], { views: "four" })), /not known/);
});

test("Trial: one block for 1,000 men, twice as wide at 24 km as without it, the same on the screen on the way down, and in the battle as large as a fight draws it", () => {
  const count = (foot: number) => planAt(scene(file([unit("a", [0, 0], { men: [{ at: "eins", foot, assume: "invented" }] })], { views: "trial" })), land, 1).blocks.length;
  assert.deepEqual([1000, 2000, 8000, 9000, 12000].map(count), [1, 2, 8, 9, 12]);
  const wide = (more: object) => {
    const [a, b] = box(planAt(scene(file([unit("a", [0, 0], more)], more)), land, 1).blocks);
    return b! - a!;
  };
  const [now, was] = [wide({ ...nine, views: "trial" }), wide({})];
  assert.ok(now / was > 1.8 && now / was < 2.2, `${now / was}`);
  assert.equal(unitSize(8), unitSize(18));
  assert.ok(Math.abs(unitSize(3.9) * 3.9 - unitSize(3.2) * 3.2) < 1e-9, "in the battle it keeps the fight's metres");
  assert.ok(Math.abs(unitSize(39) * 39 - unitSize(30) * 30) < 1e-9, "farther out it keeps its metres");
});

test("Trial: each block turns into men on its own ground, front rank first, and nobody jumps", () => {
  const s = scene(file([unit("a", [0, 0], nine)], { views: "trial", troops: changes }));
  const at = (t: number) => { const p = planAt(s, land, t).blocks; return { lids: p.filter((b) => !b.act), men: p.filter((b) => b.act) }; };
  assert.deepEqual([at(1.9).lids.length, at(1.9).men.length], [9, 0]);
  const mid = at(3.5);
  assert.deepEqual([mid.lids.length, mid.men.length], [9, 25]);
  assert.deepEqual([at(5.1).lids.length, at(5.1).men.length], [0, 25]);
  // The men have the ground the blocks had, to a few hundredths of its width.
  const [a, b] = [box(at(1.9).lids), box(at(5.1).men)];
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(a[i]! - b[i]!) < 0.06 * (a[1]! - a[0]!), `${a} and ${b}`);
  // Lids only sink, men only straighten up.
  let [z, up] = [Infinity, -Infinity];
  for (let t = 2; t < 5; t += 0.1) {
    const { lids, men } = at(t);
    const [q, m] = [lids.reduce((n, l) => n + l.z, 0), Math.min(...men.map((l) => l.act!.up!))];
    assert.ok(q <= z + 1e-6 && m >= up - 1e-6, `at ${t}`);
    [z, up] = [q, m];
  }
  assert.ok(sinks(0.4, 0, 3).down > sinks(0.4, 2, 3).down);
  assert.deepEqual([sinks(0, 0, 3), sinks(1, 2, 3)], [{ down: 0, up: 0 }, { down: 1, up: 1 }]);
});

test("Trial: the banner is planted where the scene says, and stays there while the camera moves", () => {
  const s = scene(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal", place: [-900, 400] } })], { views: "trial" }));
  for (const mpu of [18, 3.5]) {
    const [l, ...more] = planAt(s, land, 1, { x: 0, y: 0, mpu }).leaders;
    assert.deepEqual([l!.x, l!.y, l!.person, l!.number, more.length], [-900, 400, "hannibal", "", 0]);
  }
  const behind = planAt(scene(file([unit("a", [0, 0], { ...nine, leader: { person: "hannibal" } })], { views: "trial" })), land, 1).leaders[0]!;
  assert.ok(behind.x < -300, "a unit that looks east has it to the west");
});

test("Trial: the commander grows when he is named, in one calm movement from one foot, and never jumps", () => {
  const leader = { person: "hannibal", keys: [{ at: "eins +4", show: "large", seconds: 2.5 }] };
  const s = scene(file([unit("a", [0, 0], { ...nine, leader })], { views: "trial" }));
  const seen = Array.from({ length: 121 }, (_, i) => planAt(s, land, 3 + i / 30).leaders[0]!);
  assert.ok(Math.abs(seen.at(-1)!.side / seen[0]!.side - 2) < 0.01, "twice as large");
  for (const [i, l] of seen.entries()) {
    assert.ok(l.x === seen[0]!.x && l.y === seen[0]!.y, "his pole stays");
    if (i) assert.ok(l.side >= seen[i - 1]!.side && l.side - seen[i - 1]!.side < 0.03 * seen[0]!.side, `calm at frame ${i}`);
  }
});

test("Trial: a line stands closed at every width, faces ahead, and nobody in it is left behind on the way down", () => {
  const men = (n: number) => ({ men: [{ at: "eins", foot: n, assume: "invented" }] });
  const groups = [unit("a", [0, 0], men(9000)), unit("b", [0, 0], men(9000)), unit("c", [0, 0], { blocks: 8, ranks: 2 })];
  // A front that bends towards the foe in the east.
  const lines = [{ groups: ["a", "b", "c"], front: [[-1500, 6000], [0, 2000], [0, -2000], [-1500, -6000]], middle: [0, 0], faces: [5000, 0], assume: "invented" }];
  const s = scene(file(groups, { views: "trial", lines, camera: [{ at: "eins", look: [0, 0], width_km: 24 }, { at: "eins +1", seconds: 6, look: [0, 0], width_km: 5 }] }));
  for (const t of [0, 3, 5, 9]) {
    const p = planAt(s, land, t);
    const mpu = p.view.mpu;
    const of = (id: string) => p.blocks.filter((b) => b.of === `${id}/0`);
    const [a, b, c] = ["a", "b", "c"].map(of) as [Block[], Block[], Block[]];
    assert.deepEqual([a.length, b.length, c.length], [9, 9, 8]);
    // From left to right as they look: from north to south.
    const y = (L: Block[]) => L.reduce((n, q) => n + q.y, 0) / L.length;
    assert.ok(y(a) > y(b) && y(b) > y(c));
    const least = (L: Block[], M: Block[]) => Math.min(...L.flatMap((q) => M.map((r) => Math.hypot(q.x - r.x, q.y - r.y) - (q.L + r.L) / 2))) / mpu;
    // In layout units: no gap a unit could stand in, and none in another.
    for (const [L, M] of [[a, b], [b, c]] as const) assert.ok(least(L, M) > -2 && least(L, M) < 14, `at ${t} s ${least(L, M).toFixed(1)}`);
    for (const q of b) assert.ok(Math.abs(Math.sin(q.h)) < 0.3 && Math.cos(q.h) > 0, `at ${t} s it looks ${q.h.toFixed(2)}`);
  }
});

test("Trial: a line, a chain and troops in a camp are refused without the trial's word or half told", () => {
  const line = { groups: ["a"], front: [[0, 0], [0, 100]], middle: [0, 50], faces: [100, 50], assume: "invented" };
  assert.throws(() => scene(file([unit("a", [0, 0])], { lines: [line] })), /on trial only/);
  assert.throws(() => scene(file([unit("a", [0, 0], { blocks: 2 })])), /on trial only/);
  assert.throws(() => scene(file([unit("a", [0, 0])], { views: "trial", lines: [{ ...line, assume: "" }] })), /guess/);
  assert.throws(() => scene(file([unit("a", [0, 0])], { views: "trial", lines: [line, line] })), /two lines/);
  assert.throws(() => scene(file([unit("a", [0, 0], { inside: { camp: "x", at: [0, 0] } })], { views: "trial" })), /no camp/);
});

test("Trial: a chain follows its track, one block for 1,000 men and a wagon after every four, and goes in at the camp's gate", () => {
  const track: [number, number][] = [[-20000, 0], [-10000, 0], [-10000, 8000]];
  const links = chainAt(track, [-10000, 1500], 11, 4, 18.75, null);
  assert.equal(links.filter((w) => !w.wagon).length, 11);
  assert.equal(links.filter((w) => w.wagon).length, 2);
  assert.ok(links.every((w) => Math.abs(w.y) < 1 || Math.abs(w.x + 10000) < 1), "on the track");
  for (let i = 1; i < links.length; i++) assert.ok(Math.hypot(links[i]!.x - links[i - 1]!.x, links[i]!.y - links[i - 1]!.y) > 200, "nobody in another");
  const gone = chainAt(track, [-10000, 8000], 11, 4, 18.75, { x: -10000, y: 8000, r: 700 });
  assert.equal(gone[0]!.shown, 0);
  assert.equal(gone.at(-1)!.shown, 1);
});

/** A line of two rows that goes into a fight and comes out of it; then the picture opens and its men turn into blocks. */
const fought = () => {
  const side = (id: string, at: number[], facing: number, more: object = {}) => ({ ...unit(id, at, { blocks: 9, ...more }), side: id === "g" ? "gauls" : "carthage", keys: [{ at: "eins", points: [at], alpha: 1, facing }] });
  const line = { groups: [["a", "r"]], front: [[0, 1500], [0, -1500]], middle: [0, 0], faces: [900, 0], assume: "invented" };
  return scene(file([side("a", [0, 0], 90), side("r", [0, 0], 90, { blocks: 3, ranks: 1 }), side("g", [900, 0], 270)], {
    views: "trial", lines: [line], camera: [{ at: "eins", look: [0, 0], width_km: 5 }, { at: "eins +12.5", seconds: 5, look: [0, 0], width_km: 24 }],
    troops: [{ at: 0, look: "men" }, { at: "eins +14", look: "blocks", seconds: 2 }],
    battles: [{ id: "k", from: "eins +2", until: "eins +12", at: [0, 0], ahead: 90, version: 1, assume: "invented",
      units: [{ id: "a", group: "a", blocks: 25, files: 5, at: [0, -20], facing: 0 }, { id: "g", group: "g", blocks: 25, files: 5, at: [0, 800], facing: 180 }],
      steps: [{ at: "eins +3", units: ["g"], do: "march", to: [[0, 500]], pace: "charge", crowd: true, bends: "front" }, { at: "eins +9", units: ["g"], do: "march", to: [[0, 700]], facing: 180, bends: "front" }] }],
  }));
};

test("Trial: a fight takes over from a line and gives it back: as many men, as large, and nobody jumps", () => {
  const s = fought();
  const men = (t: number, of: string) => planAt(s, land, t).blocks.filter((b) => b.of === `${of}/0` && b.act);
  for (const who of ["a", "g"]) for (const at of [2, 12]) {
    const [before, after] = [men(at - 0.02, who).filter((b) => !b.fallen), men(at + 0.02, who)];
    assert.equal(after.length, 25, `${who} at ${at}`);
    const far = Math.max(...after.map((b) => Math.min(...before.map((q) => Math.hypot(q.x - b.x, q.y - b.y)))));
    assert.ok(far < 0.35 * after[0]!.L, `${who} at ${at} s: ${far.toFixed(1)} m, a man's block is ${after[0]!.L.toFixed(1)} m`);
    assert.ok(Math.abs(before[0]!.L / after[0]!.L - 1) < 0.02, "as large as before");
  }
});

test("Trial: rows of one unit stand behind each other, and men turn back into blocks round them", () => {
  const s = fought();
  const at = (t: number, of: string) => planAt(s, land, t).blocks.filter((b) => b.of === `${of}/0`);
  const x = (L: Block[]) => L.map((b) => b.x);
  assert.ok(Math.max(...x(at(1, "r"))) < Math.min(...x(at(1, "a"))), "the second row stands behind the first");
  const count = (t: number) => { const l = at(t, "a"); return [l.filter((b) => !b.act).length, l.filter((b) => b.act).length]; };
  assert.deepEqual([13.9, 15, 16.1].map(count), [[0, 25], [9, 25], [9, 0]]);
  const z = [14.2, 14.8, 15.4, 15.9].map((t) => at(t, "a").filter((b) => !b.act).reduce((n, b) => n + b.z - 0.05 * b.x - 0.02 * b.y, 0));
  assert.ok(z.every((v, i) => !i || v > z[i - 1]!), "the blocks rise");
});

test("Trial: a crowd runs up without order: its files do not stand as files any more", () => {
  const s = fought();
  /** How far, on the mean, a man stands beside the file next to him, in lengths of a man's block. */
  const uneven = (t: number) => {
    const l = planAt(s, land, t).blocks.filter((b) => b.of === "g/0" && !b.fallen);
    const y = l.map((b) => b.y).sort((p, q) => p - q);
    return [0, 1, 2, 3, 4].reduce((n, f) => n + y[5 * f + 4]! - y[5 * f]!, 0) / 5 / l[0]!.L;
  };
  assert.ok(uneven(8) > 1.5 * uneven(1.9), `${uneven(1.9)} and ${uneven(8)}`);
});

test("Trial: who comes into a line or leaves it goes there step by step, and the commander can stay behind", () => {
  const line = (more: object) => ({ groups: ["a"], front: [[0, 3000], [0, -3000]], middle: [0, 0], faces: [900, 0], assume: "invented", ...more });
  const group = unit("a", [-1500, 0], { ...nine, leader: { person: "hannibal", stays: "eins +8" }, keys: [{ at: "eins", points: [[-1500, 0]], alpha: 1, facing: 90 }, { at: "eins +8", seconds: 5, points: [[-1500, 2000]] }] });
  const s = scene(file([group], { views: "trial", lines: [line({ from: "eins +1", until: "eins +7" })] }));
  const at = (t: number) => { const l = planAt(s, land, t).blocks; return [l.reduce((n, b) => n + b.x / l.length, 0), l.reduce((n, b) => n + b.y / l.length, 0)]; };
  assert.ok(at(0.5)[0]! < -1400 && at(6)[0]! > -700 && at(14)[0]! < -1400);
  for (let t = 0.5; t < 14; t += 0.1) assert.ok(Math.hypot(at(t + 0.1)[0]! - at(t)[0]!, at(t + 0.1)[1]! - at(t)[1]!) < 90, `calm at ${t.toFixed(1)}`);
  const banner = (t: number) => { const l = planAt(s, land, t).leaders[0]!; return [Math.round(l.x), Math.round(l.y)]; };
  assert.deepEqual(banner(16), banner(8.1));
  assert.throws(() => scene(file([group], { views: "trial", lines: [line({ from: "eins +7", until: "eins +1" })] })), /leaves its line before/);
  assert.throws(() => scene(file([unit("a", [0, 0], { over: "swims" })])), /on trial only/);
});

test("Trial: over water each block has its raft, or comes apart into swimmers, and closes up again on the far bank", () => {
  // A river from north to south, 800 m wide.
  const wet: Footing = { height: () => 40, shore: (x) => Math.abs(x) - 400 };
  const at = (over: string, x: number) => planAt(scene(file([unit("a", [x, 0], { blocks: 3, ranks: 1, over })], { views: "trial" })), wet, 1);
  const seen = (p: ReturnType<typeof at>) => p.blocks.filter((b) => (b.there ?? 1) > 0.05).length;
  const rafts = (p: ReturnType<typeof at>) => p.props.filter((q) => q.kind === "raft").length;
  assert.deepEqual([-2000, 0, 2000].map((x) => rafts(at("rafts", x))), [0, 3, 0]);
  assert.deepEqual([-2000, 0, 2000].map((x) => seen(at("swims", x))), [3, 18, 3]);
  assert.throws(() => at("flies", 0), /"swims" or "rafts"/);
});

test("Trial: who flees with haste is farther away, and the last of them fade before the battle ends", () => {
  const flight = (haste?: number) => {
    const side = (id: string, at: number[], facing: number) => ({ ...unit(id, at, { blocks: 9 }), side: id === "g" ? "gauls" : "carthage", keys: [{ at: "eins", points: [at], alpha: 1, facing }] });
    return scene(file([side("a", [0, 0], 90), side("g", [900, 0], 270)], {
      views: "trial", camera: [{ at: "eins", look: [0, 0], width_km: 5 }], troops: [{ at: 0, look: "men" }],
      battles: [{ id: "k", from: "eins +1", until: "eins +12", at: [0, 0], ahead: 90, version: 1, assume: "invented",
        units: [{ id: "a", group: "a", blocks: 25, files: 5, at: [0, -20], facing: 0 }, { id: "g", group: "g", blocks: 25, files: 5, at: [0, 800], facing: 180 }],
        steps: [{ at: "eins +2", units: ["g"], do: "flee", ways: [[[0, 4000]]], ...(haste ? { haste } : {}) }] }],
    }));
  };
  const them = (s: Scene, t: number) => planAt(s, land, t).blocks.filter((b) => b.of === "g/0");
  const far = (s: Scene) => { const l = them(s, 9); return l.reduce((n, b) => n + b.x / l.length, 0) - 900; };
  assert.ok(far(flight(1.6)) > 1.3 * far(flight()), "they run faster");
  assert.ok(them(flight(1.6), 10).every((b) => (b.there ?? 1) === 1) && them(flight(1.6), 11.95).every((b) => b.there! < 0.1));
  assert.throws(() => flight(3), /haste/);
});

test("Trial: a boat and a swimming horse are as large as they say, and every boat leads horses on a rope that can be seen", () => {
  const water: Footing = { height: () => 40, shore: () => -1000 };
  const at = (boat: number, horse: number, views?: string) => {
    const swimmer = (id: string, element: string, x: number, size: number) => ({ ...unit(id, [x, 0]), element, size });
    return planAt(scene(file([swimmer("b", "boat", 0, boat), swimmer("h", "horse", -30, horse)], { ...(views ? { views } : {}), camera: [{ at: "eins", look: [0, 0], width_km: 2 }] })), water, 1);
  };
  const boat = (p: ReturnType<typeof at>) => p.props.find((q) => q.kind === "canoe")!;
  const horse = (p: ReturnType<typeof at>) => p.blocks.find((b) => b.act?.kind === "horse")!;
  const ratio = (a: number, b: number) => boat(at(a, 1, "trial")).s / boat(at(b, 1, "trial")).s;
  assert.ok(Math.abs(ratio(2.4, 1.8) - 2.4 / 1.8) < 1e-6, "sizes in between count");
  assert.equal(boat(at(2.4, 1)).s, boat(at(1.8, 1)).s, "off trial there are two sizes as before");
  assert.ok(Math.abs(horse(at(1, 2, "trial")).L / horse(at(1, 1, "trial")).L - 2) < 1e-6);
  const p = at(2.4, 2, "trial");
  assert.equal(p.flat.ropes.length, 1);
  assert.equal(at(2.4, 2).flat.ropes.length, 0);
  assert.ok(boat(p).x - horse(p).x > 0.5 * boat(p).s + 0.5 * horse(p).L, "the horse is clear of the stern");
});

test("Trial: a banner stays with its men through a battle and after it, and never jumps", () => {
  const side = (id: string, at: number[], facing: number, more: object = {}) => ({ ...unit(id, at, { blocks: 9, ...more }), side: id === "g" ? "gauls" : "carthage", keys: [{ at: "eins", points: [at], alpha: 1, facing }] });
  const s = scene(file([side("a", [0, 0], 90, { leader: { person: "hanno" } }), side("g", [900, 0], 270)], {
    views: "trial", camera: [{ at: "eins", look: [0, 0], width_km: 3 }], troops: [{ at: 0, look: "men" }],
    battles: [{ id: "k", from: "eins +1", until: "eins +9", at: [0, 0], ahead: 90, version: 1, assume: "invented",
      units: [{ id: "a", group: "a", blocks: 25, files: 5, at: [0, 0], facing: 0 }, { id: "g", group: "g", blocks: 25, files: 5, at: [0, 900], facing: 180 }],
      steps: [{ at: "eins +2", units: ["a"], do: "march", to: [[200, 0]], facing: 180 }] }],
  }));
  let was: { x: number; y: number } | null = null;
  for (let t = 0.5; t < 11; t += 0.25) {
    const [l, ...more] = planAt(s, land, t).leaders;
    assert.ok(l && !more.length, `one banner at ${t}`);
    if (was) assert.ok(Math.hypot(l.x - was.x, l.y - was.y) < 45, `no jump at ${t}: ${Math.hypot(l.x - was.x, l.y - was.y).toFixed(0)} m`);
    was = l;
  }
});
