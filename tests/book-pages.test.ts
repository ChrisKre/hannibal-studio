/** Pages of the war book inside a scene (#773): what a scene file may say, when a page comes and goes, what it must rest on. Invented data. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { type Leaf, PASS, leafProblems, leaves, wayOf } from "../src/kits/book/index.ts";
import { clockOf, each, leafAt } from "../src/kits/book/leaves.ts";
import { numbersIn } from "../src/kits/signs/index.ts";
import { backing } from "../src/studio/evidence.ts";
import { MOTIFS } from "../src/scene/settings.ts";
import type { Scene } from "../src/scene/model.ts";

const told = { at: (w: string) => Number(w), place: (p: unknown) => p as [number, number] };
const leaf = (more: Partial<Leaf>): Leaf => ({ id: "a", page: "question", from: "1", to: "10", words: "Wohin?", ...more });
const numbers = leaf({ page: "numbers", words: "Das Heer", note: "Mann", lines: [{ words: "vorher", number: 9000, facts: ["f"] }, { words: "nachher", number: 4000, facts: ["f"] }] });

test("A page is refused when something it needs is missing or something does not belong to it", () => {
  const refuse = (x: Partial<Leaf>, why: RegExp) => assert.throws(() => leaves.check!(leaf(x), told), why);
  for (const x of [leaf({}), numbers, leaf({ page: "year", words: undefined, number: 220 }), leaf({ page: "turn", words: undefined, to: "2" })]) assert.doesNotThrow(() => leaves.check!(x, told));
  refuse({ page: "karte" as never }, /no page "karte"/);
  refuse({ in: "wipe" as never }, /no way "wipe"/);
  refuse({ words: " " }, /needs "words"/);
  refuse({ page: "year", words: undefined }, /needs "number"/);
  refuse({ source: "Livius" }, /"source" does not belong/);
  refuse({ page: "opponents", words: undefined, who: ["a"] }, /two leaders/);
  refuse({ page: "tellings", lines: [{ words: "x", source: "Livius" }] }, /has 2 lines/);
  refuse({ page: "tellings", lines: [{ words: "x", source: "Livius" }, { words: "y" }] }, /who tells "y"/);
  refuse({ page: "thing", lines: [{ words: "x" }] }, /the place it points at/);
  refuse({ to: "4" }, /at least 3\.2 seconds/);
  refuse({ page: "turn", words: undefined }, /0\.4 to 3 seconds/);
});

test("A page comes, stays and goes; its own clock begins once it can be seen", () => {
  const now = (t: number) => leaves.now(leaf({}), t, told, 0)!;
  assert.equal(leaves.now(leaf({}), 10, told, 0), null);
  assert.deepEqual([now(1).came, now(1).goes], [0, 0]);
  assert.deepEqual([now(5).came, now(5).goes], [1, 0]);
  assert.ok(Math.abs(now(10 - PASS / 2).goes - 0.5) < 1e-9);
  assert.equal(clockOf(now(1)), 0);
  assert.ok(clockOf(now(5)) > 3);
  assert.equal(leaves.now(leaf({ page: "turn", to: "2" }), 1.5, told, 0)!.came, 0.5);
  assert.deepEqual([wayOf(leaf({ page: "plan" }), "in"), wayOf(leaf({ page: "plan", out: "fire" }), "out")], ["ink", "fire"]);
});

test("What is only planned is drawn and gets no colour; what happens has it", () => {
  const [plan] = leafAt(leaf({ page: "plan" }), 5, []), [scene] = leafAt(leaf({ page: "scene" }), 5, []);
  assert.ok(plan!.ink! > 0 && !plan!.colour);
  assert.ok(!scene!.ink);
  assert.deepEqual(leafAt(leaf({ page: "opponents" }), 5, [false, true]).map((w) => w.shows), [0], "who has no portrait has no window");
});

test("A spear stands for a round number, and no line needs more than 22", () => {
  for (const [most, one] of [[102000, 5000], [22, 1], [23, 2], [9000, 500], [46000, 5000]] as const) assert.equal(each([{ words: "", number: most }]), one);
});

test("Evidence: a page rests on facts, its numbers stand in them, and what it points at stands still", () => {
  const run = (list: Leaf[], still = true, more: object = {}) => leafProblems({ file: { leaves: list, signs: [], texts: [], ...more } } as unknown as Scene, (f) => (f === "f" ? "He had 9,000 men, later 4,000" : null), { at: Number, still: () => still, numbers: numbersIn, leader: (id) => id === "hannibal" }).map((p) => `${p.level}: ${p.text}`).join("\n");
  assert.equal(run([leaf({}), { ...numbers, id: "b", from: "10", to: "20" }]), "");
  assert.match(run([leaf({ page: "scene" })]), /error: leaf a: rests on nothing/);
  assert.match(run([leaf({ page: "source", source: "Livius", assume: "x" })]), /needs a fact/);
  assert.match(run([{ ...numbers, lines: [numbers.lines![0]!, { words: "nachher", number: 5000, facts: ["f"] }] }]), /none of its facts gives the number 5000/);
  assert.match(run([leaf({ page: "scene", facts: ["g"] })]), /no fact "g"/);
  assert.match(run([leaf({ page: "person", who: ["niemand"], assume: "x" })]), /no leader "niemand"/);
  const plan = leaf({ page: "plan", facts: ["f"], assume: "the bend", way: [[0, 0], [1, 1]] });
  assert.equal(run([plan]), "");
  assert.match(run([plan], false), /the camera moves under it/);
  assert.match(run([{ ...plan, assume: undefined }]), /what of its way no source gives/);
  assert.match(run([leaf({}), leaf({ id: "b", from: "9", to: "20" })]), /another leaf is still there/);
  assert.equal(backing({ page: "question" }), "without_fact");
  assert.equal(backing({ page: "year" }), null);
  assert.match(run([leaf({})], true, { signs: [{ id: "s", from: "3", to: "6" }] }), /warning: leaf a: covers sign s/);
});

test("Every series with cards says what its book tells of", () => {
  for (const at of ["data", "series/caesar/data"]) assert.ok(MOTIFS.includes(JSON.parse(readFileSync(`${at}/series.json`, "utf8")).cards.motif), at);
});
