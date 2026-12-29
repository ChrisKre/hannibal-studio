/** Signs over the campaign map (#616): what is refused, what is warned of, where they stand, and the look that can be switched. Invented scenes. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { numbersIn, type Sign, sentenceTimes, signProblems } from "../src/scene/signs.ts";
import { look } from "../src/web/sign-look.ts";
import { boxBeside } from "../src/web/signs.ts";
import style from "../data/block-style.json" with { type: "json" };

const script: Script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein zwei drei. Vier fünf sechs.", see: "" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "" },
  ],
};
// 6 words at 120 a minute = 3 s, + 0.5: beats start at 0 and 3.5; the second sentence of the first at 1.5.
const scene = (signs: Partial<Sign>[], more: Partial<SceneFile> = {}) => resolve({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 100 }], texts: [],
  groups: [{ id: "heer", element: "counter.foot", side: "rome", count: 2, basis: "invented", keys: [{ at: "eins", points: [[0, 0], [1000, 0]], alpha: 1 }, { at: "zwei", seconds: 2, points: [[10000, 0], [11000, 0]] }] }],
  signs: signs as Sign[], ...more,
} as SceneFile, script, null);
const ok: Sign = { id: "a", sign: "word", from: "eins", to: "eins +1.4", on: [0, 0], words: "Wort", facts: ["f"] };
const facts: Record<string, string> = { f: "Polybius counts thirty-seven elephants and about 38,000 foot in 218 BC" };
const says = (signs: Partial<Sign>[]) => signProblems(scene(signs), (id) => facts[id] ?? null).map((x) => `${x.level}: ${x.text}`);

test("Signs: a sign that cannot be read is refused, and says why", () => {
  scene([ok]);
  for (const [bad, why] of [
    [{ id: undefined }, /needs an "id"/],
    [{ sign: "pop-up" }, /no sign "pop-up"/],
    [{ to: "eins" }, /"to" comes before/],
    [{ words: " " }, /has no "words"/],
    [{ screen: [0.5, 0.5] }, /not both/],
    [{ on: undefined }, /what it hangs on/],
    [{ on: { group: "niemand" } }, /no group "niemand"/],
    [{ on: "nirgends" }, /nirgends/],
    [{ beside: "behind" }, /no side "behind"/],
    [{ of: "etruria" }, /no side "etruria"/],
    [{ number: 3 }, /"number" belongs/],
    [{ sign: "number" }, /"number" belongs/],
    [{ sign: "speech" }, /who says so/],
    [{ sign: "thought", on: undefined, screen: [0.5, 0.5], source: "x" }, /whoever says it/],
    [{ sign: "intro" }, /one to 3 lines/],
  ] as [object, RegExp][]) assert.throws(() => scene([{ ...ok, ...bad } as Sign]), why, JSON.stringify(bad));
  assert.throws(() => scene([ok, ok]), /twice/);
});

test("Signs: they come and go with their time, go along with their group and know its side", () => {
  const s = scene([{ ...ok, from: "zwei", to: "zwei.end", on: { group: "heer" } }, { ...ok, id: "b" }]);
  assert.deepEqual(momentOf(s, 0).signs.map((x) => x.sign.id), ["b"]);
  assert.deepEqual(momentOf(s, 1.4).signs, []);
  const now = momentOf(s, 5.5).signs[0]!;
  assert.deepEqual([now.at, now.first, now.of, now.age], [[10500, 0], [500, 0], "rome", 2]);
});

test("Signs: the check wants facts, and a number its fact gives", () => {
  assert.deepEqual(says([ok]), []);
  assert.match(says([{ ...ok, facts: [] }])[0]!, /^error: sign a: rests on nothing/);
  assert.match(says([{ ...ok, facts: ["g"] }])[0]!, /^error: .*no fact "g"/);
  assert.match(says([{ ...ok, sign: "source", source: "Polybios", facts: undefined, assume: "so" }])[0]!, /^error: .*needs a fact/);
  const number = { ...ok, sign: "number" as const };
  for (const n of [37, 38000, 218]) assert.deepEqual(says([{ ...number, number: n }]), [], String(n));
  for (const n of [38, 7, 40000]) assert.match(says([{ ...number, number: n }])[0]!, /gives the number/, String(n));
  assert.match(says([{ ...ok, sign: "intro", lines: [{ words: "x", facts: [] }] }])[0]!, /names no fact/);
  assert.match(says([{ ...ok, words: "„Wort“" }])[0]!, /^warning: .*direct speech/);
  assert.deepEqual(says([{ id: "q", sign: "question", from: "eins", to: "eins +1.4", words: "Was nun?" }]), []);
  assert.deepEqual([...numbersIn("fifteen days, 12,000 men and 300 horse")].sort((a, b) => a - b), [15, 300, 12000]);
});

test("Signs: one a sentence, gone with it, never a fourth at once", () => {
  const s = scene([]);
  assert.deepEqual(sentenceTimes(s.beats, 0.5).map((x) => [x.beat, x.n, x.from, x.to]), [["eins", 1, 0, 1.5], ["eins", 2, 1.5, 3.5], ["zwei", 1, 3.5, 7]]);
  assert.match(says([ok, { ...ok, id: "b", from: "eins +0.5" }])[0]!, /b: begins in the same sentence as a/);
  assert.deepEqual(says([ok, { ...ok, id: "b", from: "eins +1.6", to: "eins.end" }]), []);
  assert.match(says([{ ...ok, to: "zwei.end" }])[0]!, /stays 5\.5 s after its sentence/);
  assert.ok(says(["a", "b", "c", "d"].map((id) => ({ ...ok, id }))).some((x) => /d: more than 3 signs at once/.test(x)));
});

test("Signs: a box stands on the first side with room and stays inside the picture", () => {
  const size = { w: 200, h: 100 };
  const at = (x: number, y: number) => ({ x, y, w: 0, h: 0 });
  const beside = (x: number, y: number) => boxBeside(size, at(x, y), ["right", "left"], 20, 1280, 720, 18);
  assert.deepEqual(beside(400, 300), { ...size, x: 420, y: 250, side: "right" });
  assert.deepEqual(beside(1200, 300), { ...size, x: 980, y: 250, side: "left" });
  assert.equal(beside(400, 5).y, 18);
});

test("Signs: the look is one name; a style may give each side its own, and every style in use is whole", () => {
  const own = style.signs.styles.studio;
  const styles = { studio: own, other: { ...own, what: "other" }, sides: { what: "s", by: { rome: "other", none: "studio" } } } as unknown as Parameters<typeof look>[2];
  assert.equal(look("rome", "other", styles).what, "other");
  assert.equal(look("rome", "sides", styles).what, "other");
  assert.equal(look("carthage", "sides", styles).what, own.what);
  assert.equal(look(undefined, "sides", styles).what, own.what);
  assert.throws(() => look(undefined, "marble", styles), /no style "marble"/);
  for (const who of ["rome", "carthage", "gauls", undefined]) assert.ok(look(who).surfaces.bubble.fill);
});
