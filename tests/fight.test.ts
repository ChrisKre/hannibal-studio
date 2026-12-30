/**
 * Fights and volleys (storyboard v5, the owner's look of 8 Dec): foes close and rub, the loser's marks crack, die,
 * fade and stay gone; arrows fly from one group onto another and stay stuck a moment.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { VOLLEY, type VolleyNow } from "../src/kits/volley/index.ts";
import { FIGHT, deathsOf, momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const script: Script = {
  title: "t",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf.", see: "They meet" },
    { id: "zwei", text: "Dreizehn vierzehn fünfzehn sechzehn.", see: "It is over" },
  ],
} as Script;
// 12 words at 120 a minute = 6 s, + 0.5 pause: the first beat ends at 6.5.
const scene = (more: Partial<SceneFile> = {}): SceneFile => ({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 10 }], texts: [],
  groups: [
    { id: "punier", element: "counter.foot", side: "carthage", count: 2, basis: "source", keys: [{ at: "eins", line: [[-1000, 500], [-1000, -500]], alpha: 1 }] },
    { id: "gallier", element: "counter.foot", side: "gauls", count: 2, basis: "source", keys: [{ at: "eins", line: [[1000, 500], [1000, -500]], alpha: 1 }] },
  ],
  fights: [{ a: "punier", b: "gallier", from: "eins", to: "eins.end", loser: "gallier", facts: ["x"] }],
  ...more,
}) as SceneFile;

test("Fight: the foes close, the loser cracks, dies, fades and stays gone", () => {
  const s = resolve(scene(), script, null);
  const deaths = deathsOf(s, s.file.fights[0]!);
  assert.equal(deaths.size, 2);
  const last = Math.max(...deaths.values());
  assert.ok(last + FIGHT.fade <= 6.5 + 1e-9, "the last is gone by the fight's end");
  const mid = momentOf(s, 3);
  const g = mid.marks.filter((m) => m.group === "gallier");
  assert.ok(g.every((m) => m.foe && (m.engage ?? 0) > 0.9), "engaged in the middle");
  assert.ok(g.every((m) => (m.crack ?? 0) > 0 && (m.crack ?? 0) < 1), "cracking");
  assert.ok(mid.marks.filter((m) => m.group === "punier").every((m) => !m.crack), "the winner does not crack");
  const first = Math.min(...deaths.values());
  const dying = momentOf(s, first + FIGHT.fade / 2).marks.find((m) => m.group === "gallier" && deaths.get(m.index) === first)!;
  assert.ok(dying.alpha < 1 && dying.alpha > 0, "fading at its death");
  assert.equal(momentOf(s, 8).marks.filter((m) => m.group === "gallier").length, 0, "the dead stay gone");
  assert.equal(momentOf(s, 8).marks.filter((m) => m.group === "punier").length, 2);
});

test("Fight: only the named die; the others keep half their cracks", () => {
  const s = resolve(scene({ fights: [{ a: "punier", b: "gallier", from: "eins", to: "eins.end", loser: "gallier", dies: [1], assume: "test" }] }), script, null);
  const left = momentOf(s, 6.6).marks.filter((m) => m.group === "gallier");
  assert.deepEqual(left.map((m) => m.index), [0]);
});

test("Fight and volley: refused without facts or assume, or with unknown groups", () => {
  assert.throws(() => resolve(scene({ fights: [{ a: "punier", b: "gallier", from: "eins", to: "eins.end", loser: "gallier" }] }), script, null), /assume/);
  assert.throws(() => resolve(scene({ fights: [{ a: "punier", b: "gallier", from: "eins", to: "eins.end", loser: "rom", facts: ["x"] }] }), script, null), /loser/);
  assert.throws(() => resolve(scene({ volleys: [{ at: "eins", shooters: "punier", facts: ["x"] }] }), script, null), /target/);
  assert.throws(() => resolve(scene({ volleys: [{ at: "eins", shooters: "bogen", target: "gallier", facts: ["x"] }] }), script, null), /no group/);
});

test("Volley: each leaves once, flies, sticks and goes; the same second gives the same", () => {
  const s = resolve(scene({ fights: [], volleys: [{ at: "eins +1", shooters: "punier", target: "gallier", count: 6, stuck: 1, assume: "test" }] }), script, null);
  const now = (t: number) => (momentOf(s, t).effects.volleys as VolleyNow[])[0];
  assert.equal(now(1), undefined);
  const last = 1 + VOLLEY.over + 0.2;
  const all = now(last)!.shots;
  assert.equal(all.length, 6);
  assert.deepEqual(now(last), now(last));
  assert.ok(all.every((a) => a.leaves >= 1 && a.leaves <= last && Math.abs(a.strikes - a.leaves - VOLLEY.flight) < 0.4));
  assert.equal(now(last + VOLLEY.flight + 1 + VOLLEY.goes + 0.6), undefined);
  for (const [more, says] of [[{ weapon: "stone" }, /weapon/], [{ count: 9999 }, /count/], [{ over: 0 }, /over/], [{ target: "punier" }, /own group/]] as const)
    assert.throws(() => resolve(scene({ volleys: [{ at: "eins", shooters: "punier", target: "gallier", assume: "test", ...more } as never] }), script, null), says);
});

test("Highlight: runs along its line, breathes, fades by its end; needs a why", () => {
  const hl = { points: [[0, 0], [1000, 0], [2000, 500]] as [number, number][], from: "eins +1", to: "eins.end", seconds: 2, why: "test" };
  const s = resolve(scene({ fights: [], highlights: [hl] }), script, null);
  assert.equal(momentOf(s, 0.5).effects.highlights.length, 0);
  const half = momentOf(s, 2).effects.highlights[0]!;
  assert.ok(half.grow > 0 && half.grow < 1);
  assert.equal(momentOf(s, 4).effects.highlights[0]!.grow, 1);
  assert.equal(momentOf(s, 6.6).effects.highlights.length, 0);
  assert.throws(() => resolve(scene({ fights: [], highlights: [{ ...hl, why: "" }] }), script, null), /why/);
});

test("Fight: a loser's survivors keep their cracks into a later fight", () => {
  const s = resolve(scene({ fights: [
    { a: "punier", b: "gallier", from: "eins", to: "eins +3", loser: "gallier", dies: [], assume: "test" },
    { a: "punier", b: "gallier", from: "eins +3.2", to: "eins.end", loser: "gallier", dies: [1], assume: "test" },
  ] }), script, null);
  const between = momentOf(s, 3.1).marks.filter((m) => m.group === "gallier");
  assert.ok(between.every((m) => m.crack === 0.5), "half cracked after the first");
  const early = momentOf(s, 3.3).marks.find((m) => m.group === "gallier" && m.index === 0)!;
  assert.ok((early.crack ?? 0) >= 0.5, "the second starts from there");
});
