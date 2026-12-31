/** From the list of stops to a camp on the map (src/scene/camps.ts), and the camp an army on the campaign map makes (src/kits/halt/). */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Footing } from "../src/scene/block-ground.ts";
import { planAt } from "../src/scene/blocks.ts";
import { figures } from "../src/scene/figures.ts";
import { campsOf } from "../src/scene/camps.ts";
import { resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import type { Stop, Stops } from "../src/scene/stops.ts";

const open: Footing = { map: true, height: () => 0, shore: () => 12800 };
const script: Script = { title: "T", language: "de", beats: ["a", "b"].map((id) => ({ id, text: Array(60).fill("Wort").join(" "), see: "…", without_fact: "label" })) };
/** An army that marches in to second 12, rests to second 45 and marches on. */
const scene = (halts: unknown[] = [], leave?: unknown[], camera: unknown[] = []) => resolve({
  format: 1, title: "T", script: "t", stage: "campaign", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, places: {},
  camera: [{ at: "a", look: [0, 0], width_km: 1000 }, ...camera], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [{ at: "a", look: "men" }],
  groups: [{ id: "heer", element: "counter.column", side: "carthage", for: "army", count: 1, basis: "invented", men: [{ at: "a", foot: 40000, horse: 6000, assume: "test" }, ...(leave ? [{ at: "a +6", seconds: 2, foot: 30000, horse: 6000, assume: "test", leave }] : [])], keys: [] }],
  intents: [
    { id: "kommt", do: "march", group: "heer", from: "a", to: "a +12", start: [-200000, 0], via: [[0, 0]], assume: "test" },
    { id: "geht", do: "march", group: "heer", from: "b +15", to: "b.end", start: [0, 0], via: [[200000, 0]], assume: "test" },
  ],
  halts,
} as unknown as SceneFile, script, null);
const stop = (more: Partial<Stop> = {}): Stop => ({ id: "s", army: "army", on: { scene: "t", group: "heer", at: "b" }, event: "e", place: { near: "town" }, ground: "plain", doing: "camp", facts: ["walled"], ...more });
const list = (...stops: Stop[]) => ({ format: 1, script: "t", stage: "campaign", covers: [], rivers: [], stops }) as unknown as Stops;
const rest = (f: Stops | null, s = scene()) => campsOf("t", s, f, (id) => id === "walled").find((q) => q.from > 11 && q.from < 13)!;

test("Camps: a stop marked as a camp gives an entry the scene takes; any other stop says why there is none", () => {
  const { entry } = rest(list(stop()));
  assert.ok(entry && entry.palisade && !entry.built);
  assert.deepEqual([entry.groups, entry.facts], [["heer"], ["walled"]]);
  assert.match(entry.assume!, /are guesses/);
  assert.equal(rest(list(stop({ facts: ["open"] }))).entry!.palisade, false, "a palisade only where a fact names one");
  assert.equal(rest(list(stop({ on: { card: "b", cast: "heer" } }))).entry!.from, entry.from, "a stop on a card of the storyboard counts too");
  assert.match(rest(list(stop({ doing: "wait" }))).why!, /says "wait", no camp/);
  assert.match(rest(null).why!, /no stop in the list/);
  assert.match(rest(list(stop()), scene([entry])).why!, /has a camp already/);
});

test("Camps: on the campaign map the army marches in, builds, leaves the camp behind and marches on, man by man", () => {
  const s = scene([rest(list(stop())).entry]);
  const at = (t: number) => planAt(s, open, t).camps;
  assert.equal(at(5).parts.length, 0, "nothing stands before the army comes");
  const work = new Set([18, 20, 22, 24].flatMap((t) => [...at(t).busy!.values()].map((q) => q.work)));
  for (const w of ["dig", "bend", "stand"] as const) assert.ok(work.has(w), w);
  assert.ok(at(30).parts.some((q) => q.shape === "tent") && at(30).flames.length > 0);
  const left = at(55);
  assert.ok(left.parts.some((q) => q.shape === "stake") && !left.parts.some((q) => q.shape === "tent") && !left.flames.length, "the palisade stays, the tents do not");
  assert.ok([...left.busy!.values()].every((q) => q.back));
});

test("Camps: a band that stays behind far away does not pull the camp to it", () => {
  const lies = (leave?: unknown[]) => planAt(scene([rest(list(stop())).entry], leave), open, 30).camps.soil[0]!;
  const [plain, some] = [lies(), lies([{ foot: 10000, to: [-100000, 200000], stay: true, why: "test" }])];
  // The band stands more than 200 km away; a camp is some 130 km across in so wide a picture.
  assert.ok(Math.hypot(some.x - plain.x, some.y - plain.y) < 20000, `the camp lies at ${some.x}, ${some.y}, without the band at ${plain.x}, ${plain.y}`);
});

test("Camps: a camp keeps its ground when the picture grows wider later", () => {
  const s = scene([rest(list(stop())).entry], undefined, [{ at: "b +20", seconds: 0, look: [0, 0], width_km: 2000 }]);
  const [near, wide] = [40, 52].map((t) => planAt(s, open, t).camps.soil[0]!);
  assert.deepEqual([wide!.x, wide!.y, wide!.k], [near!.x, near!.y, near!.k]);
});

test("Camps: on the campaign map the camp and its men are smaller than the army on the march, and the men grow again", () => {
  const { entry } = rest(list(stop()));
  const [large, small] = [1, undefined].map((scale) => scene([{ ...entry, ...(scale ? { scale } : {}) }]));
  const wide = (s: typeof small) => planAt(s!, open, 30).camps.soil[0]!.k;
  assert.ok(Math.abs(wide(small) / wide(large) - 0.6) < 0.01);
  const tall = (t: number) => { const p = planAt(small!, open, t); return Math.max(...figures(p.blocks.filter((q) => q.side !== "trodden"), t, p.camps.busy).map((f) => f.tall)); };
  assert.ok(tall(30) < 0.7 * tall(5), "small in the camp");
  assert.ok(Math.abs(tall(58) / tall(5) - 1) < 0.02, "as large as before on the march");
});
