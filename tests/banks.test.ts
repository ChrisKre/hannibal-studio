/**
 * On which bank of a river an army stands (#847): the scene says it from its facts, and what is drawn is held against it.
 * An invented river that runs north along x = 0, so the left bank is the west; it is broken into two pieces and has a side river.
 */
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { bankTable, filmBankProblems, linesOf, sideOf } from "../src/scene/banks.ts";
import { loadScene } from "../src/scene/command.ts";
import type { DrawnGround } from "../src/scene/ground-check.ts";
import { type Group, type Pair, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { type CheckGround, placementProblems, standFaults } from "../src/scene/stand-check.ts";
import { bankProblems, type BankFault, lasting } from "../src/scene/banks.ts";
import { known } from "../src/studio/german.ts";
import type { Rivers } from "../src/web/ground.ts";

const line = (points: Pair[], km2: number) => ({ points, km2: points.map(() => km2) });
const rivers = { lines: [line([[0, -20000], [0, -9000], [0, -500]], 5000), line([[0, 500], [0, 9000], [0, 20000]], 5100), line([[20000, 15000], [9000, 12000], [0, 10000]], 900)] } as unknown as Rivers;
const wet = (x: number) => Math.abs(x) < 100;
const ground: CheckGround = {
  drawn: { cell: 20, wet, sea: () => false, riverCell: () => false, banks: true, river: () => null, km2Min: 1, slope: () => 0, fine: false } as unknown as DrawnGround,
  on: { height: () => 0, shore: (x: number) => (wet(x) ? -100 : 100) },
  rivers,
};
const script: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(40).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
const RIVER = { id: "r", name: "Fluss", through: [50, 0] as Pair };
const unit = (at: Pair, more: Partial<Group> = {}) => ({ id: "h", element: "counter.foot", side: "carthage", for: "x", count: 1, basis: "invented", keys: [{ at: "a", points: [at], alpha: 1 }], ...more }) as unknown as Group;
const scene = (groups: Group[], more: object = {}) =>
  resolve({ format: 1, title: "T", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, places: {}, camera: [{ at: "a", look: [0, 0], width_km: 12 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [], rivers: [RIVER], groups, ...more } as unknown as SceneFile, script);
const said = (s: ReturnType<typeof scene>): string[] => {
  const banks: BankFault[] = [];
  standFaults(s, ground, undefined, banks);
  return bankProblems(s, lasting(banks));
};
const left = { at: "a", river: "r", bank: "left", assume: "test" } as const;

test("Banks: a river broken into pieces is one river, a side river another; left and right look downstream", () => {
  const l = linesOf(rivers);
  assert.deepEqual([...l.of([50, 0])!.lines].sort(), [0, 1]);
  assert.deepEqual([...l.of([9000, 12000])!.lines], [2]);
  const { course } = l.of([0, 9000])!;
  assert.equal(sideOf(course, [-700, 0]).bank, "left");
  assert.equal(sideOf(course, [700, 0]).bank, "right");
  assert.equal(sideOf(course, [700, 0]).d, 700);
  assert.equal(sideOf(course, [700, 30000]).bank, null, "beyond its mouth there is no bank");
});

test("Banks: a side river that ends beside a lake is not taken for the river above the lake", () => {
  // As at Geneva: the Rhône comes through the lake (0, then 1), the Arve (2) flows into it just below and is nearly as large.
  const lake = { lines: [line([[0, 9000], [0, 6000]], 8000), line([[-600, 4000], [-9000, 0]], 8000), line([[20000, -6000], [9000, -3000], [-2000, 3500]], 9000)] } as unknown as Rivers;
  const { lines, course } = linesOf(lake).of([0, 8000])!;
  assert.deepEqual([...lines].sort(), [0, 1]);
  assert.deepEqual(course[0], [0, 9000]);
});

test("Banks: an army on the bank its scene names passes; on the other it is refused, in the owner's language too", () => {
  assert.deepEqual(said(scene([unit([-700, 0], { banks: [left] })])), []);
  const [wrong] = said(scene([unit([700, 0], { banks: [left] })]));
  assert.match(wrong!, /^group h: up to \d+ of \d+ stand on the wrong bank of the river Fluss at 0\.0–\d+\.\d s \(a\); first at .+ it belongs on the left bank$/);
  assert.match(known(wrong!)!, /auf dem falschen Ufer des Flusses Fluss.+linke Ufer/);
});

test("Banks: near a river the scene must say the bank, or why it does not matter; far from it nothing is asked", () => {
  const silent = said(scene([unit([700, 0])]));
  assert.match(silent.join(), /^group h: it stands near the river Fluss .+ does not say on which bank it belongs/);
  assert.ok(known(silent[0]!));
  const unnamed = said(scene([unit([700, 0])], { rivers: [] }));
  assert.match(unnamed.join(), /^river at \[0, -?\d+\]: h stand near it .+ the scene does not name it/);
  assert.ok(known(unnamed[0]!));
  assert.deepEqual(said(scene([unit([700, 0])], { rivers: [{ ...RIVER, either: "No sentence speaks of it." }] })), []);
  assert.deepEqual(said(scene([unit([-4500, 0])])), []);
});

test("Banks: before the viewer's eyes an army changes banks only by a crossing", () => {
  const over = (banks: Group["banks"]) => scene([unit([0, 0], { keys: [], banks })], { intents: [{ id: "over", do: "cross", group: "h", from: "a", to: "a +15", via: [[-900, 0], [900, 0]], how: "They swim." }] });
  const right = { at: "a +15", river: "r", bank: "right", assume: "test" } as const;
  assert.deepEqual(said(over([{ ...left, bank: "crossing" }, right])), []);
  const leap = said(over([left, { ...right, at: "a +7.5" }]));
  const sentence = leap.find((p) => /changes to the other bank/.test(p));
  assert.ok(sentence, leap.join("\n"));
  assert.ok(known(sentence!));
});

test("Banks: an entry rests on facts or is openly a guess, names a river of the scene and comes in order", () => {
  const bad = (banks: object[], more: object = {}) => () => scene([unit([700, 0], { banks: banks as Group["banks"] })], more);
  assert.throws(bad([{ at: "a", river: "r", bank: "left" }]), /name the facts it rests on, or say in "assume"/);
  assert.throws(bad([{ ...left, river: "q" }]), /no river "q"/);
  assert.throws(bad([{ ...left, bank: "west" }]), /no bank "west"/);
  assert.throws(bad([left, left]), /comes after the one before it/);
  assert.throws(bad([left], { rivers: [{ ...RIVER, either: "Nobody asks." }] }), /does not matter/);
});

const ROOT = join(import.meta.dirname, "..");
test("Banks: the Rhône film passes; its foot marching over a bend and its army back on the first bank are refused", () => {
  const map = () => loadScene(ROOT, "rhone-feldzug");
  const at = [537, 600];
  assert.deepEqual(placementProblems(ROOT, map(), at).problems, []);
  const s = map();
  const heer = s.file.groups.find((g) => g.id === "heer")! as unknown as { men: { leave?: { to: Pair }[] }[] };
  // As the scene was: the foot marched over a bend of the Rhône.
  heer.men.find((m) => m.leave?.length === 1)!.leave![0]!.to = [66000, 340000];
  assert.match(placementProblems(ROOT, s, [537]).problems.join("\n"), /group heer: .+ wrong bank of the river Rhône/);
  // Hannibal's army back on the side it came from.
  const back = map();
  back.file.groups.find((g) => g.id === "heer")!.banks!.at(-1)!.bank = "right";
  assert.match(placementProblems(ROOT, back, [440]).problems.join("\n"), /group heer: .+ belongs on the right bank/);
});

test("Banks: two scenes of one film agree at the cut, and the list for the reader names time, bank and facts", () => {
  const both = () => ["rhone-feldzug", "rhone-am-fluss"].map((id) => ({ id, s: loadScene(ROOT, id) }));
  assert.deepEqual(filmBankProblems(both()), []);
  const two = both();
  two[1]!.s.file.groups.find((g) => g.id === "heer")!.banks![0]!.bank = "left";
  assert.match(filmBankProblems(two).join("\n"), /^carthaginian-army stands on the right bank of the river Rhône at the end of scene rhone-feldzug and on the left bank/m);
  const table = bankTable(two[0]!.s);
  assert.ok(table.some((l) => /246\.4 s {2}hanno \(hanno\): Rhône, right bank\. Facts: hanno-sent/.test(l)), table.join("\n"));
  assert.ok(table.some((l) => /A guess: /.test(l)));
});
