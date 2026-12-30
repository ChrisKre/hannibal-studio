/**
 * Intentions compiled to motion (#299), eases per key (#258), keys that stretch with their beat and the editor's key
 * functions (#256, #257). Invented scenes with known answers; no stage, no browser.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { marchProblems, type Intent } from "../src/scene/intents.ts";
import { opener } from "../src/scene/open.ts";
import { arriving, beatTimeOf, keyHere, whatMoves, withKey } from "../src/scene/keys.ts";
import { beatTimes, ease, eased, type Group, momentOf, type Pair, resolve, type SceneFile, type Script, timeOf } from "../src/scene/model.ts";

// Three beats of 10 s each: 18 words at 120 a minute is 9 s, plus a pause of 1 s.
const eighteen = Array.from({ length: 18 }, (_, i) => `w${i}`).join(" ");
const script: Script = {
  title: "Invented",
  beats: [
    { id: "a", text: eighteen, see: "x" },
    { id: "b", text: eighteen, see: "x" },
    { id: "c", text: eighteen, see: "x" },
  ],
};
const timing = { words_per_minute: 120, pause: 1, tail: 0, how: "test" };
const foot = (id: string, count = 1, side: "carthage" | "gauls" = "carthage"): Group => ({ id, element: "counter.foot", side, count, basis: "invented", keys: [] }) as unknown as Group;
const scene = (over: Partial<SceneFile>): SceneFile => ({ format: 1, title: "t", script: "s", stage: "none", timing, camera: [{ at: "a", look: [0, 0], width_km: 10 }], groups: [], texts: [], ...over });
const marks = (f: SceneFile, t: number, seconds: Record<string, number> = {}) => momentOf(resolve(f, script, null, seconds), t).marks;
const xy = (f: SceneFile, id: string, t: number): Pair => {
  const m = marks(f, t).filter((x) => x.group === id);
  return [m[0]!.x, m[0]!.y];
};
const near = (a: Pair, b: Pair, eps = 0.5) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= eps, `${a} is not near ${b}`);

test("Eases: in-out is what every change did before; linear, in, out and hold", () => {
  for (const u of [0, 0.25, 0.5, 0.9, 1]) assert.equal(eased(undefined, u), ease(u));
  assert.equal(eased("linear", 0.25), 0.25);
  assert.equal(eased("in", 0.5), 0.25);
  assert.equal(eased("out", 0.5), 0.75);
  assert.deepEqual([eased("hold", 0.99), eased("hold", 1)], [0, 1]);
  const f = scene({ groups: [{ ...foot("x"), keys: [{ at: "a", points: [[0, 0]], alpha: 1 }, { at: "a +2", seconds: 4, points: [[400, 0]], ease: "linear" }] }] });
  near(xy(f, "x", 3), [100, 0]);
  const hold = scene({ groups: [{ ...foot("x"), keys: [{ at: "a", points: [[0, 0]], alpha: 1 }, { at: "a +2", seconds: 4, points: [[400, 0]], ease: "hold" }] }] });
  near(xy(hold, "x", 5.9), [0, 0]);
  near(xy(hold, "x", 6), [400, 0]);
  assert.throws(() => resolve(scene({ camera: [{ at: "a", look: [0, 0], width_km: 1, ease: "bounce" as never }] }), script, null), /no ease "bounce"/);
});

test("Keys inside a beat stretch with it when a real voice makes it longer; until ends a change at a time", () => {
  const planned = beatTimes(script, timing);
  const real = beatTimes(script, timing, { a: 20 });
  assert.equal(timeOf("a +5", planned), 5);
  assert.equal(timeOf("a +5", real), 10);
  assert.equal(timeOf("a.end -1", real), 18);
  assert.equal(timeOf("b +5", real), 25, "a beat that keeps its length keeps its offsets");
  const f = scene({ groups: [{ ...foot("x"), keys: [{ at: "a", points: [[0, 0]], alpha: 1 }, { at: "a +2", until: "b", points: [[800, 0]], ease: "linear" }] }] });
  near(xy(f, "x", 6), [400, 0]);
  near(xy(f, "x", 12, ), [800, 0]);
  // With the first beat twice as long, the move starts at 4 s and ends at the new start of b, 20 s.
  const m = marks(f, 12, { a: 20 }).find((x) => x.group === "x")!;
  near([m.x, m.y], [400, 0]);
  assert.throws(() => resolve(scene({ camera: [{ at: "b", until: "a", look: [0, 0], width_km: 1 }] }), script, null), /"until" comes before it/);
});

test("Texts fade in and out over their own seconds; 0 is a cut", () => {
  const f = scene({ texts: [{ text: "Hier", from: "a +2", to: "a +6", kind: "caption", screen: [0.5, 0.9], fade_in: 0, fade_out: 2 }] });
  const alpha = (t: number) => momentOf(resolve(f, script, null), t).texts[0]?.alpha ?? 0;
  assert.equal(alpha(2), 1);
  assert.equal(alpha(1.99), 0);
  assert.ok(alpha(5) > 0.4 && alpha(5) < 0.6);
});

test("A march goes through its places at one speed and arrives on time", () => {
  const intents: Intent[] = [
    { id: "da", do: "hold", group: "x", from: "a", at: [0, 0], fade: 0 },
    { id: "los", do: "march", group: "x", from: "a +2", to: "b", via: [[1000, 0], [2000, 0], [3000, 0], [4000, 0]] },
  ];
  const f = scene({ groups: [foot("x")], intents });
  near(xy(f, "x", 1), [0, 0]);
  near(xy(f, "x", 10), [4000, 0]);
  // In the middle legs it keeps one speed: the gentle first and last legs take twice the time a metre, so the four
  // legs of 1 km weigh 2 + 1 + 1 + 2, and a middle leg takes 8 s / 6: 750 m a second.
  const speed = (t: number) => (xy(f, "x", t + 0.05)[0] - xy(f, "x", t - 0.05)[0]) / 0.1;
  for (const t of [5, 5.5, 6.5]) assert.ok(Math.abs(speed(t) - 750) < 1, `speed at ${t}: ${speed(t)}`);
  // The joins are smooth: no jump in speed where the first leg meets the second.
  const join = 2 + (8 * 2) / 6;
  assert.ok(Math.abs(speed(join - 0.1) - speed(join + 0.1)) < 30);
  // The file keeps its intents and no keys: nothing compiled is written back.
  assert.deepEqual(f.groups[0]!.keys, []);
  assert.equal(f.intents!.length, 2);
});

test("A group fades in where it first stands, retreats and thins away; a multi-mark group keeps its line", () => {
  const intents: Intent[] = [
    { id: "steht", do: "hold", group: "g", from: "a +1", at: { line: [[0, 0], [0, 200]] } },
    { id: "geht", do: "march", group: "g", from: "a +3", to: "a +7", via: [[1000, 100]] },
    { id: "flieht", do: "retreat", group: "g", from: "b", to: "b +4", via: [[3000, 100]] },
  ];
  const f = scene({ groups: [foot("g", 3, "gauls")], intents });
  const at = (t: number) => marks(f, t).filter((m) => m.group === "g");
  assert.equal(at(0.5).length, 0);
  assert.ok(at(1.4)[0]!.alpha > 0 && at(1.4)[0]!.alpha < 1, "fades in over 0.8 s");
  assert.deepEqual(at(8).map((m) => [Math.round(m.x), Math.round(m.y)]), [[1000, 0], [1000, 100], [1000, 200]]);
  assert.ok(at(12)[0]!.alpha < 1 && at(12)[0]!.alpha > 0);
  assert.equal(at(14.5).length, 0);
});

test("A crossing is afloat, goes back and forth for its trips, and props turn their bows", () => {
  const boat = { id: "b", element: "boat", side: "carthage", count: 1, basis: "invented", keys: [] } as unknown as Group;
  const intents: Intent[] = [
    { id: "faehrt", do: "cross", group: "b", from: "a", to: "a +8", via: [[0, 0], [0, 1000]], trips: 2, facing: 0 },
    { id: "hanno", do: "cross", group: "h", from: "b", to: "b +4", via: [[0, 0], [1000, 0]] },
  ];
  const f = scene({ groups: [boat, foot("h")], intents });
  const s = resolve(f, script, null);
  near(xy(f, "b", 4), [0, 1000]);
  near(xy(f, "b", 8), [0, 0]);
  const m = (t: number) => momentOf(s, t).marks.find((x) => x.group === "b")!;
  assert.equal(m(0.5).facing, 0);
  assert.equal(Math.round(m(6).facing), 180, "turned round for the way back");
  assert.deepEqual(s.file.groups.find((g) => g.id === "h")!.afloat, [{ from: "b", to: "b +4", why: "Crossing the water (intent hanno)." }]);
  assert.equal(s.file.groups.find((g) => g.id === "b")!.afloat, undefined, "a boat is wet anyway");
});

test("Boats that go back and forth turn over some seconds and the short way round (#506)", () => {
  const boat = (id: string) => ({ id, element: "boat", side: "carthage", count: 1, basis: "invented", keys: [] }) as unknown as Group;
  const f = scene({
    groups: [boat("b"), { ...boat("k"), keys: [{ at: "a", points: [[0, 500]], alpha: 1, facing: 350 }, { at: "a +2", seconds: 2, facing: 10 }] }],
    intents: [{ id: "faehrt", do: "cross", group: "b", from: "a +1", to: "a +9", via: [[0, 0], [0, 1000]], trips: 2, facing: 0 }],
  });
  const s = resolve(f, script, null);
  const facing = (id: string, t: number) => momentOf(s, t).marks.find((x) => x.group === id)!.facing;
  let most = 0;
  for (let t = 1.2; t < 8.9; t += 1 / 30) most = Math.max(most, Math.abs(facing("b", t + 1 / 30) - facing("b", t)));
  assert.ok(most < 5, `${most} degrees in one picture`);
  assert.equal(Math.round(facing("k", 3)) % 360, 0, "from 350 to 10 over north");
});

test("An attack marches to the foe and makes the fight; its errors name the intent", () => {
  const intents: Intent[] = [
    { id: "wartet", do: "hold", group: "gallier", from: "a", at: [2000, 0] },
    { id: "da", do: "hold", group: "hanno", from: "a", at: [0, 0] },
    { id: "angriff", do: "attack", group: "hanno", target: "gallier", from: "a +2", via: [[1900, 0]], contact: "a +6", to: "b", dies: [0], facts: ["f"] },
  ];
  const f = scene({ groups: [foot("hanno"), foot("gallier", 1, "gauls")], intents });
  const s = resolve(f, script, null);
  assert.deepEqual(s.file.fights, [{ a: "hanno", b: "gallier", from: "a +6", to: "b", loser: "gallier", dies: [0], facts: ["f"], intent: "angriff" }]);
  near(xy(f, "hanno", 6), [1900, 0]);
  const bad = (x: Partial<Intent>, why: RegExp) => assert.throws(() => resolve(scene({ groups: [foot("hanno"), foot("gallier", 1, "gauls")], intents: [intents[0]!, intents[1]!, { ...intents[2]!, ...x } as Intent] }), script, null), why);
  bad({ facts: undefined }, /intent angriff: name the facts/);
  bad({ contact: undefined }, /intent angriff: an attack that marches \(via\) says when it meets the foe/);
  bad({ target: "nobody" }, /names no target group "nobody"/);
  assert.throws(() => resolve(scene({ groups: [foot("x")], intents: [{ id: "m1", do: "march", group: "x", from: "a", to: "a +5", start: [0, 0], via: [[9, 0]] }, { id: "m2", do: "march", group: "x", from: "a +2", to: "b", via: [[0, 0]] }] }), script, null), /intent m2 begins before m1 of the same group ends/);
  assert.throws(() => resolve(scene({ groups: [foot("x")], intents: [{ id: "c", do: "camp", group: "x", from: "a", at: [0, 0] }] }), script, null), /a camp is pitched by a camp sign/);
  assert.throws(() => resolve(scene({ groups: [foot("x")], intents: [{ id: "m", do: "march", group: "y", from: "a", to: "b", via: [[0, 0]] }] }), script, null), /intent m names no group "y"/);
});

test("Hand keys override the compiled motion only where they are set", () => {
  const intents: Intent[] = [
    { id: "da", do: "hold", group: "x", from: "a", at: [0, 0], fade: 0 },
    { id: "los", do: "march", group: "x", from: "a +2", to: "a +6", via: [[4000, 0]] },
    { id: "weiter", do: "march", group: "x", from: "b", to: "b +4", via: [[4000, 4000]] },
  ];
  const plain = scene({ groups: [foot("x")], intents });
  // A key that only dims the group leaves its path alone.
  const dimmed = scene({ groups: [{ ...foot("x"), keys: [{ at: "a +3", seconds: 1, alpha: 0.5 }] }], intents });
  for (const t of [1, 3.5, 5, 12]) near(xy(dimmed, "x", t), xy(plain, "x", t));
  assert.equal(marks(dimmed, 5)[0]!.alpha, 0.5);
  // A key that places it wins from its time until the next compiled move, which starts from where the key left it.
  const moved = scene({ groups: [{ ...foot("x"), keys: [{ at: "a +7", seconds: 1, points: [[4000, -1000]], locked: true }] }], intents });
  near(xy(moved, "x", 5), xy(plain, "x", 5));
  near(xy(moved, "x", 9), [4000, -1000]);
  near(xy(moved, "x", 14), [4000, 4000]);
  const s = resolve(moved, script, null);
  assert.equal(whatMoves(s, "x", 5), "intent los (from 2)");
  assert.equal(whatMoves(s, "x", 9), "key at a +7, locked");
  assert.equal(whatMoves(s, "x", 11), "intent weiter (from 10)");
});

test("The same intents give the same moments, in any order of asking", () => {
  const intents: Intent[] = [
    { id: "da", do: "hold", group: "x", from: "a", at: [0, 0] },
    { id: "los", do: "march", group: "x", from: "a +2", to: "c", via: [[1234.5678, 9], [-50, 3000.25]] },
  ];
  const f = scene({ groups: [foot("x")], intents });
  const s1 = resolve(structuredClone(f), script, null);
  const s2 = resolve(structuredClone(f), script, null);
  const times = [25, 3, 17.3, 0, 9.9];
  assert.deepEqual(times.map((t) => momentOf(s1, t)), [...times].reverse().map((t) => momentOf(s2, t)).reverse());
  assert.deepEqual(s1.file.groups, s2.file.groups);
});

test("The old march check: 50 km a day or more is named", () => {
  const groups = [foot("x")];
  const ctx = { time: (w: string) => timeOf(w, beatTimes(script, timing)), place: (p: unknown) => p as Pair };
  const march = (days: number): Intent[] => [
    { id: "da", do: "hold", group: "x", from: "a", at: [0, 0] },
    { id: "los", do: "march", group: "x", from: "a +1", to: "b", via: [[100000, 0]], days },
  ];
  assert.deepEqual(marchProblems(march(5), groups, ctx as never), []);
  assert.match(marchProblems(march(2), groups, ctx as never)[0]!, /intent los: 100 km in 2 days is 50 km a day/);
});

test("Key here: the picture as it stands, as its beat and an offset that stretches", () => {
  const b = beatTimes(script, timing);
  assert.equal(beatTimeOf(12.5, b), "b +2.5");
  assert.equal(beatTimeOf(10, b), "b");
  assert.equal(beatTimeOf(5, beatTimes(script, timing, { a: 20 })), "a +2.5");
  const k = keyHere(12.5, b, { x: 100.4, y: -3.6, width_km: 12.345 }, "out", 2);
  assert.deepEqual(k, { at: "b +2.5", seconds: 2, look: [100, -4], width_km: 12.35, ease: "out" });
  const cam = withKey([{ at: "a", look: [0, 0] as Pair, width_km: 10 }, { at: "c", look: [0, 0] as Pair, width_km: 5 }], k, b);
  assert.deepEqual(cam.map((x) => x.at), ["a", "b +2.5", "c"]);
  assert.deepEqual(withKey(cam, { ...k, width_km: 3 }, b).map((x) => x.width_km), [10, 3, 5]);
  // Play goes through it.
  const s = resolve(scene({ camera: cam }), script, null);
  assert.ok(Math.abs(momentOf(s, 14.5).view.mpu - (12.35 * 1000) / 1280) < 1e-9);
});

test("The operations layer changes intents like any other part of the file; the owner's locked key stays", async () => {
  const { applyOp, Refused } = await import("../src/studio/ops.ts");
  const intents: Intent[] = [
    { id: "da", do: "hold", group: "x", from: "a", at: [0, 0] },
    { id: "los", do: "march", group: "x", from: "a +2", to: "a +6", via: [[4000, 0]] },
  ];
  const files = { s: scene({ groups: [{ ...foot("x"), keys: [{ at: "b", points: [[0, 500]], locked: true }] }], intents }) };
  const ctx = { script: () => script };
  applyOp(files, { scene: "s", op: "set", target: "intents/los", field: "to", value: "a +8" }, "agent", ctx);
  assert.equal(files.s.intents![1]!.to, "a +8");
  near(xy(files.s, "x", 8), [4000, 0]);
  near(xy(files.s, "x", 15), [0, 500]);
  assert.throws(() => applyOp(files, { scene: "s", op: "remove", target: "groups/x/keys/0" }, "agent", ctx), Refused);
  assert.throws(() => applyOp(files, { scene: "s", op: "set", target: "intents/los", field: "via", value: [] }, "agent", ctx), /would not hold: intent los: a march names the places/);
});

test("A page opens with its whole address, also on Windows (#156)", () => {
  const url = "http://127.0.0.1:4000/?scene=a&light=day";
  for (const p of ["win32", "darwin", "linux"]) {
    const [cmd, args] = opener(p, url);
    assert.notEqual(cmd, "cmd");
    assert.equal(args.at(-1), url);
  }
});

test("A picture set by hand is reached at the second it was set in: the move there begins before it, never inside another move", () => {
  const beats = [{ id: "a", start: 0, end: 20, length: 20 }] as never;
  const key = (at: string, seconds?: number) => ({ at, look: [0, 0] as [number, number], width_km: 8, ...(seconds ? { seconds } : {}) });
  const camera = [key("a"), key("a +5", 3)];
  assert.deepEqual(arriving(camera, beats, 12, 2), { at: 10, seconds: 2 });
  assert.deepEqual(arriving(camera, beats, 12, 0), { at: 12, seconds: 0 }, "a cut");
  assert.deepEqual(arriving(camera, beats, 9, 2), { at: 8, seconds: 1 }, "the move before it arrives at 8");
  assert.deepEqual(arriving(camera, beats, 8, 2), { at: 5, seconds: 3 }, "where a move arrives, that move is meant");
  assert.deepEqual(arriving(camera, beats, 5, 2), { at: 5, seconds: 3 });
  assert.deepEqual(arriving([], beats, 4, 2), { at: 4, seconds: 0 }, "nothing to come from");
});

test("A group that stays in the picture and gets another facing turns over some seconds; the same facing gives no key (#800)", () => {
  const f = scene({ groups: [{ ...foot("x"), element: "boat" } as Group], intents: [
    { id: "da", do: "hold", group: "x", from: "a", at: [0, 0], facing: 90, fade: 0 },
    { id: "dreht", do: "hold", group: "x", from: "b", facing: 270 },
  ] as Intent[] });
  const facing = (t: number) => marks(f, t)[0]!.facing;
  assert.equal(facing(9.9), 90);
  let most = 0;
  for (let t = 9.9; t < 15; t += 0.1) most = Math.max(most, Math.abs(((facing(t + 0.1) - facing(t) + 540) % 360) - 180) / 0.1);
  assert.ok(most > 0 && most < 150, `turns ${most} degrees a second`);
  assert.equal(((facing(15) % 360) + 360) % 360, 270);
});
