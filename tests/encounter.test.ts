/**
 * Units that go together and fights given as a short order (#539): a line turns as one, march and attack are one movement,
 * the first touch falls on its second, a version changes how a fight looks and never who wins; without one nothing changes.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import tempo from "../data/battle-tempo.json" with { type: "json" };
import { type Battle, battleFilms, battleProblems, type Fighter, fighters, LENGTH } from "../src/scene/battle.ts";
import { stepsOf } from "../src/scene/encounter.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";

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

const [P, U] = [
  (a: number, d: number): [number, number] => [Math.round(a * LENGTH), Math.round(d * LENGTH)],
  (id: string, group: string, a: number, d: number, facing = 0, blocks = 25, files = 5) => ({ id, group, blocks, files, at: P(a, d), facing }),
];
const long = { ...script, beats: [{ ...script.beats[0]!, pace: { seconds: 70, sentences: [0, 30] } }, script.beats[1]!] } as Script;
/** On a wide plain, looking north. */
const field = (battle: Partial<Battle>): SceneFile => {
  const f = scene({ ahead: 0, version: 1, steps: [], ...battle });
  f.groups.push(...(["reiter", "numidier"] as const).map((id) => ({ id, element: "counter.horse", side: id === "reiter" ? "rome" : "carthage", count: 1, basis: "source" as const, keys: [{ at: "kampf", points: [[0, 0]] as [number, number][], alpha: 1 }] })));
  return f;
};
const run = (battle: Partial<Battle>) => resolve(field(battle), long, null);
const three = [0, 1, 2].map((i) => U(`k${i}`, "rom", (i - 1) * 6, -14));
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

test("Going together: a line takes a bend as one, nobody overlaps, nobody runs, and it ends square", () => {
  const s = run({ units: three, steps: [{ at: "kampf", units: ["k0", "k1", "k2"], do: "march", to: [P(0, -2), P(6, 9), P(24, 9)], facing: 90 }] });
  for (let t = 1; t < 69; t += 2) {
    const up = fighters(s, t);
    for (const q of up) assert.ok(q.speed < 1.75 * tempo.walk, `${q.speed} at ${t}`);
    up.forEach((p, i) => up.slice(i + 1).forEach((q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 0.75 * LENGTH, `${p.id} and ${q.id} at ${t}`)));
    // Its first ranks stay one straight line: the first of the left unit and of the right one look the same way.
    const [a, b] = [up[2]!, up[52]!];
    assert.ok(Math.cos(a.h - b.h) > 0.93, `${a.h} and ${b.h} at ${t}`);
  }
  assert.ok(fighters(s, 69).every((q) => Math.cos(q.h) > 0.98), "all look east");
  assert.deepEqual(battleProblems(s), []);
});

test("Going together: one behind the other, without turning, each for itself; about on the spot", () => {
  const go = (bends: "file" | "front" | "each", t: number) => fighters(run({ units: three, steps: [{ at: "kampf", units: ["k0", "k1", "k2"], do: "march", to: [P(0, -2), P(6, 7), P(22, 7)], bends }] }), t);
  const wide = (l: ReturnType<typeof fighters>) => Math.max(...l.map((q) => q.x)) - Math.min(...l.map((q) => q.x));
  assert.ok(wide(go("file", 26)) < 0.8 * wide(go("file", 0)), "one behind the other they need less room");
  assert.ok(go("file", 78).every((q) => Math.cos(q.h) > 0.97), "in line again, looking the way they went");
  for (const t of [15, 30, 60]) assert.ok(go("front", t).every((q) => Math.sin(q.h) < -0.97), `they still look north at ${t}`);
  const [a, b] = [go("each", 0), go("each", 69)];
  assert.ok(Math.abs(mean(b.slice(25, 50).map((q) => q.x)) - mean(b.slice(0, 25).map((q) => q.x)) - mean(a.slice(25, 50).map((q) => q.x)) + mean(a.slice(0, 25).map((q) => q.x))) < LENGTH, "their places to each other stay");
  const back = run({ units: [three[1]!], steps: [{ at: "kampf", units: ["k1"], do: "march", to: [P(0, -40)] }] });
  assert.ok(fighters(back, 5).every((q) => Math.sin(q.h) > 0.9 && Math.abs(q.x) < 3 * LENGTH), "every block has turned where it stood");
});

test("Going together: a line too wide for its bend is named", () => {
  const s = run({ units: three, steps: [{ at: "kampf", units: ["k0", "k1", "k2"], do: "march", to: [P(2, -10), P(9, -11)] }] });
  assert.match(battleProblems(s).join(), /too wide a line for their way/);
});

const duel: Partial<Battle> = {
  units: [U("r", "rom", 0, -10), U("g", "gallier", 0, 4, 180)],
  meet: [{ units: ["r"], on: ["g"], contact: "kampf +22" }],
  ends: [{ units: ["g"], at: "kampf +50", how: "flee" }],
};
const front = (s: ReturnType<typeof run>, t: number) => {
  const l = fighters(s, t).filter((q) => q.of[0] === "r" && !q.fallen);
  return [-2, -1, 0, 1, 2].map((f) => Math.max(...l.filter((q) => Math.abs(q.x / LENGTH / 1.12 - f) < 0.6).map((q) => q.y)) / LENGTH);
};

test("Encounter: they touch at the second the story names, without a halt before it; as many fall as said, none before a foe has reached him", () => {
  const s = run({ ...duel, losses: { r: 3, g: 9 } });
  assert.deepEqual(battleProblems(s), []);
  const film = battleFilms(s)[0]!;
  assert.ok(Math.abs(film.touched[0]!.t - 22) < 0.5, `${film.touched[0]!.t}`);
  const pace = [10, 14, 18, 21].map((t) => mean(fighters(s, t).filter((q) => q.of[0] === "r").map((q) => q.speed)));
  assert.ok(pace.every((v) => v > 0.6) && pace[3]! > pace[0]!, `${pace}`);
  const fell = (side: string) => film.men.filter((m) => m.of.startsWith(side) && m.died < Infinity);
  assert.deepEqual([fell("rom").length, fell("gallier").length], [3, 9]);
  assert.ok([...fell("rom"), ...fell("gallier")].every((m) => m.died > 23 && m.died <= 50));
  assert.ok(fighters(s, 60).filter((q) => q.of[0] === "g" && !q.fallen).every((q) => q.y > 4 * LENGTH), "they flee away from him");
});

test("Encounter: the same version gives the same fight, another one a different line; who wins and how many fall stay", () => {
  const [a, b, c] = [run({ ...duel, version: 1 }), run({ ...duel, version: 1 }), run({ ...duel, version: 2 })];
  assert.deepEqual(fighters(a, 41.3), fighters(b, 41.3));
  const apart = (p: typeof a, q: typeof a) => mean([32, 36, 40, 44, 48].flatMap((t) => front(p, t).map((v, i) => Math.abs(v - front(q, t)[i]!))));
  assert.ok(apart(a, c) > 0.5, `${apart(a, c)}`);
  const down = (s: typeof a) => fighters(s, 60).filter((q) => q.fallen === 1).length;
  assert.equal(down(a), down(c));
  assert.ok(Math.abs(battleFilms(a)[0]!.touched[0]!.t - battleFilms(c)[0]!.touched[0]!.t) < 0.6);
});

test("Encounter: horse comes round to the flank or the rear, not through its foe, and strikes again", () => {
  for (const [from, x] of [["left", 18], ["rear", 16]] as const) {
    const s = run({ units: [...duel.units!, U("n", "reiter", x, from === "rear" ? 10 : -8, 0, 12, 4)], meet: [...duel.meet!, { units: ["n"], on: ["g"], from, contact: "kampf +30" }], ends: duel.ends! });
    assert.deepEqual(battleProblems(s), [], from);
    const hits = battleFilms(s)[0]!.touched.filter((q) => q.unit === "n").map((q) => q.t);
    assert.ok(Math.abs(hits[0]! - 30) < 0.6 && hits.length <= 2, `${from}: ${hits}`);
    const middle = (t: number) => { const l = fighters(s, t).filter((q) => q.of.startsWith("reiter")); return [mean(l.map((q) => q.x)) / LENGTH, mean(l.map((q) => q.y)) / LENGTH]; };
    // The foe looks south, so his left is the east.
    assert.ok(from === "left" ? middle(31)[0]! > 4 : middle(31)[1]! > 11, `${from}: ${middle(31)}`);
  }
  const horse = { units: [U("r", "reiter", 0, -16, 0, 12, 4), U("n", "numidier", 0, 16, 180, 12, 4)], meet: [{ units: ["r"], on: ["n"], contact: "kampf +12" }], ends: [{ units: ["n"], at: "kampf +46", how: "flee" as const }] };
  const s = run(horse);
  assert.deepEqual(battleProblems(s), []);
  assert.deepEqual(battleFilms(s)[0]!.touched.map((q) => q.unit).sort(), ["n", "n", "r", "r"], "they ride off and meet again");
  assert.equal(battleFilms(run({ ...horse, meet: [{ ...horse.meet[0]!, stays: true }] }))[0]!.touched.length, 2, "unless a fact says that they stayed");
});

test("Encounter: struck by horse in the rear first, a line still sways, and whatever the version as many fall", () => {
  for (const [version, horse, foot] of [[1, 26, 30], [4, 34, 30]] as const) {
    const s = run({ version, units: [...duel.units!, U("n", "reiter", 16, 10, 0, 12, 4)], meet: [{ units: ["n"], on: ["g"], from: "rear", contact: `kampf +${horse}` }, { units: ["r"], on: ["g"], contact: `kampf +${foot}` }], ends: [{ units: ["g"], at: "kampf +55", how: "flee" }] });
    assert.deepEqual(battleProblems(s), []);
    assert.ok(stepsOf(s, s.file.battles![0]!).steps.some((q) => q.do === "give"), `it sways in version ${version}`);
    assert.deepEqual(["rom", "gallier", "reiter"].map((g) => battleFilms(s)[0]!.men.filter((m) => m.of.startsWith(g) && m.died < Infinity).length), [4, 11, 2]);
  }
});

test("Encounter: a step the scene writes wins; what cannot be in time or cannot be read is named", () => {
  const s = run({ ...duel, steps: [{ at: "kampf +30", units: ["g"], do: "lose", blocks: 2, until: "kampf +40" }] });
  assert.equal(battleFilms(s)[0]!.men.filter((m) => m.of.startsWith("gallier") && m.died < Infinity).length, 2);
  assert.match(battleProblems(run({ ...duel, meet: [{ ...duel.meet![0]!, contact: "kampf +5" }] })).join(), /should touch g at 5\.0 s, but do so at/);
  const bad = (b: Partial<Battle>, why: RegExp) => assert.throws(() => run({ ...duel, ...b }), why);
  bad({ meet: [{ units: ["r"], on: ["x"], contact: "kampf +20" }] }, /no unit "x"/);
  bad({ meet: [{ units: ["r"], on: ["g"], contact: "kampf +60" }] }, /before the meeting/);
  bad({ version: 0 }, /whole number above 0/);
  assert.throws(() => load(scene({ meet: duel.meet!, units: duel.units! })), /needs a version/);
  assert.throws(() => load(scene({ steps: [{ at: "kampf", units: ["r"], do: "attack", on: ["g"], side: "rear" }] })), /needs a battle with a version/);
});

test("Without a version a battle stays block for block as it was before versions came", () => {
  const s = load(scene());
  const h = createHash("sha256");
  for (let t = 0; t <= 40; t += 2.5) h.update(JSON.stringify(fighters(s, t).map((q) => [q.id, Math.round(q.x), Math.round(q.y), Math.round(q.fallen * 10)])));
  assert.equal(h.digest("hex").slice(0, 16), "3e14e313743871d9");
});

test("Who is struck from behind or from the side turns to his foe, in quarter turns, so the rows stay (#551)", () => {
  /** Of the Gauls at blows, the share whose nearest foe is not before them. */
  const astray = (foe: Record<string, unknown>, from: string, contact: string) => {
    const s = run({
      units: [U("g", "gallier", 0, 4, 180), foe],
      meet: [{ units: [foe.id], on: ["g"], from, stays: true, contact }],
      ends: [{ units: ["g"], at: "kampf +55", how: "flee" }],
    });
    let [back, all] = [0, 0];
    for (let t = 38; t < 54; t++) {
      const up = fighters(s, t).filter((q) => !q.fallen);
      for (const q of up.filter((w) => w.unit.id === "g")) {
        const [d, x] = up.filter((w) => w.unit.id !== "g").map((w) => [Math.hypot(w.x - q.x, w.y - q.y), w] as const).sort((a, b) => a[0] - b[0])[0]!;
        if (d > 1.7 * LENGTH) continue;
        all++;
        if (((x.x - q.x) * Math.cos(q.h) - (x.y - q.y) * Math.sin(q.h)) / d < 0.3) back++;
      }
    }
    assert.ok(all > 10, `only ${all} at blows`);
    return back / all;
  };
  const rear = astray(U("n", "reiter", 16, 10, 0, 12, 4), "rear", "kampf +26");
  const left = astray(U("r", "rom", 20, -6), "left", "kampf +34");
  assert.ok(rear < 0.3, `behind: ${rear}`);
  assert.ok(left < 0.3, `left: ${left}`);
});

test("Tidy blocks: in a fight no block stands in another, corners and all, and the front row is known (#551)", () => {
  const s = run({
    units: [U("r", "rom", 0, -10), U("g", "gallier", 0, 4, 180), U("n", "reiter", 16, 10, 0, 12, 4)],
    meet: [{ units: ["r"], on: ["g"], contact: "kampf +22" }, { units: ["n"], on: ["g"], from: "rear", contact: "kampf +34" }],
    ends: [{ units: ["g"], at: "kampf +55", how: "flee" }], losses: { r: 3, g: 9 },
  });
  /** How deep two squares of foot stand in one another, in blocks: 0 when some line parts them. */
  const deep = (p: Fighter, q: Fighter) =>
    Math.min(...[p.h, p.h + Math.PI / 2, q.h, q.h + Math.PI / 2].map((h) => {
      const reach = (m: Fighter) => (m.unit.L * (Math.abs(Math.cos(m.h - h)) + Math.abs(Math.sin(m.h - h)))) / 2;
      return Math.max(0, reach(p) + reach(q) - Math.abs((q.x - p.x) * Math.cos(h) - (q.y - p.y) * Math.sin(h))) / LENGTH;
    }));
  for (let t = 1; t < 69; t += 0.5) {
    const up = fighters(s, t).filter((q) => !q.fallen && q.unit.id !== "n");
    up.forEach((p, i) => up.slice(i + 1).forEach((q) => assert.ok(deep(p, q) < 0.05, `${p.id} and ${q.id} at ${t}: ${deep(p, q)}`)));
  }
  assert.equal(fighters(s, 5).filter((q) => q.unit.id === "r" && q.front > 0.9).length, 5);
  assert.ok(fighters(s, 60).filter((q) => q.of[0] === "g").every((q) => q.front < 0.2), "who runs has no front row");
});
