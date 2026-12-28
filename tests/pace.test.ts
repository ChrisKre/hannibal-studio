/**
 * Pace (the owner's feedback on film cut 1, 9 Dec 2026, #271): a mark the eye can see moves at most PACE.max layout
 * units a second over the ground; a long march fades out and in instead of racing.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { nearShot } from "../src/scene/near-shot.ts";
import { nearFights, PACE, paceProblems, paceSpans } from "../src/scene/pace-check.ts";

const script = {
  title: "t",
  beats: [{ id: "eins", text: "Ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf.", see: "They march" }],
} as Script;
// A 12.8 km picture: 10 m a layout unit (1280 units across). 12 words at 120 a minute: the beat runs 6 s.
const scene = (keys: SceneFile["groups"][number]["keys"]): SceneFile => ({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 12.8 }], texts: [], fights: [],
  groups: [{ id: "heer", element: "counter.foot", side: "carthage", count: 1, basis: "invented", keys }],
}) as SceneFile;

test("Pace: a march of 1 km in 5 s at 10 m a unit is fine; 4 km in 2 s is named with its beat", () => {
  const slow = resolve(scene([{ at: "eins", line: [[-500, 0], [-500, 0]], alpha: 1 }, { at: "eins +0.5", seconds: 5, line: [[500, 0], [500, 0]] }]), script, null);
  assert.deepEqual(paceSpans(slow), []);
  const fast = resolve(scene([{ at: "eins", line: [[-2000, 0], [-2000, 0]], alpha: 1 }, { at: "eins +1", seconds: 2, line: [[2000, 0], [2000, 0]] }]), script, null);
  const spans = paceSpans(fast);
  assert.equal(spans.length, 1);
  assert.ok(spans[0]!.top > PACE.max * 5, `top ${spans[0]!.top}`);
  assert.match(paceProblems(fast, spans)[0]!, /group heer moves too fast.*\(eins\)/);
});

test("Pace: a jump while faded out, or a move outside the picture, is not counted", () => {
  const jump = resolve(scene([
    { at: "eins", line: [[-2000, 0], [-2000, 0]], alpha: 1 },
    { at: "eins +1", seconds: 0.5, alpha: 0 },
    { at: "eins +1.6", seconds: 0.5, line: [[2000, 0], [2000, 0]] },
    { at: "eins +2.2", seconds: 0.5, alpha: 1 },
  ]), script, null);
  assert.deepEqual(paceSpans(jump), []);
  const away = resolve(scene([{ at: "eins", line: [[20000, 0], [20000, 0]], alpha: 1 }, { at: "eins +1", seconds: 1, line: [[40000, 0], [40000, 0]] }]), script, null);
  assert.deepEqual(paceSpans(away), []);
});

test("Pace: a fight seen from nearer than 4 km is named, one from 4 km is not", () => {
  const fight = (width_km: number, more: object = {}, look = "blocks") => resolve({ ...scene([{ at: "eins", line: [[0, 0], [0, 0]], alpha: 1 }]), camera: [{ at: "eins", look: [0, 0], width_km, ...more }], troops: [{ at: "eins", look }],
    battles: [{ id: "b", from: "eins", at: [0, 0], ahead: 0, assume: "test", units: [{ id: "u", group: "heer", blocks: 4, files: 2, at: [0, 0] }], steps: [] }] } as SceneFile, script, null);
  assert.match(nearFights(fight(1.9)).join(), /battle b is seen from too near: the picture is 1.9 km wide/);
  assert.deepEqual(nearFights(fight(4)), []);
  assert.deepEqual(nearFights(fight(1.9, { nearer: "test" }, "men")), [], "real men, and somebody allowed it");
  assert.equal(nearFights(fight(1.9, { nearer: "test" })).length, 1, "only for real men");
  assert.equal(nearFights(fight(1.9, {}, "men")).length, 1, "only where somebody allowed it");
});

test("Pace: before a near shot is written it is known whether the owner must be asked, whether men are missing, and whether the next key must cut", () => {
  const shot = (keys: object[], look = "men") => resolve({ ...scene([{ at: "eins", line: [[0, 0], [0, 0]], alpha: 1 }]), camera: keys, troops: [{ at: "eins", look }],
    battles: [{ id: "b", from: "eins", at: [0, 0], ahead: 0, assume: "test", units: [{ id: "u", group: "heer", blocks: 4, files: 2, at: [0, 0] }], steps: [] }] } as unknown as SceneFile, script, null);
  const [wide, near, out] = [{ at: "eins", look: [0, 0], width_km: 5 }, { at: "eins +1", look: [0, 0], width_km: 2 }, { at: "eins +3", look: [0, 0], width_km: 5 }];
  const said = (s: ReturnType<typeof shot>) => { const n = nearShot(s, 1); return [n.ask && Number(n.ask.t.toFixed(1)), Boolean(n.other), n.cut]; };
  assert.deepEqual(said(shot([wide, near, out])), [1, false, false]);
  assert.deepEqual(said(shot([wide, near, { ...out, seconds: 2 }])), [1, false, true]);
  assert.deepEqual(said(shot([wide, { ...near, nearer: "yes" }, out])), [null, false, false]);
  assert.deepEqual(said(shot([wide, near, out], "mass")), [1, true, false]);
  assert.deepEqual(said(shot([wide, { ...near, width_km: 4 }, out])), [null, false, false]);
  // With the yes and the cut the check has nothing left to say.
  assert.deepEqual(nearFights(shot([wide, { ...near, nearer: "yes" }, out])), []);
  assert.equal(nearFights(shot([wide, { ...near, nearer: "yes" }, { ...out, seconds: 2 }])).length, 1);
});
