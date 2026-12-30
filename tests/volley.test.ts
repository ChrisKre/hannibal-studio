/**
 * Volleys on the ground (#804): javelins leave the men who stand there, come down on the men of the other body, and stay with
 * them; a battle's blocks, a ring of wagons and a boat count as bodies; the same second gives the same picture.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { VolleyNow } from "../src/kits/volley/index.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { notInBlocks, planAt, type Plan, soldiersOf } from "../src/scene/blocks.ts";
import { lensOf } from "../src/scene/lens.ts";
import { momentOf, type Pair, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const flat: Footing = { height: () => 0, shore: () => 3000 };
const script = { title: "T", language: "de", beats: [{ id: "a", text: Array(80).fill("wort").join(" "), see: "…", without_fact: "label" }] } as unknown as Script;
const group = (id: string, element: string, side: string, p: Pair, facing: number, to?: Pair) => ({ id, element, side, count: 1, basis: "invented", keys: [{ at: "a", line: [p, p], alpha: 1, facing }, ...(to ? [{ at: "a", seconds: 30, line: [to, to], ease: "linear" }] : [])] });
const PAIR = [group("r", "counter.foot", "rome", [-400, 0], 90), group("g", "counter.foot", "gauls", [400, 0], 270)];
const scene = (volley: object, groups: object[] = PAIR, more: object = {}) =>
  resolve({ format: 1, title: "T", script: "t", stage: "s", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, camera: [{ at: "a", look: [0, 0], width_km: 4 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], groups, volleys: [{ at: "a +2", shooters: "r", target: "g", weapon: "javelin", count: 40, assume: "test", ...volley }], ...more } as unknown as SceneFile, script, null);
type S = ReturnType<typeof scene>;
/** The shafts in the picture. */
const shafts = (p: Plan) => p.camps.parts.filter((q) => q.shape === "pole");
const men = (s: S, group: string, t: number, on = flat) => soldiersOf(planAt(s, on, t).blocks.filter((b) => b.of.startsWith(`${group}/`)), on, t);
const mean = (l: { x: number }[]) => l.reduce((a, q) => a + q.x, 0) / l.length;
const last = (s: S) => Math.max(...(momentOf(s, 4).effects.volleys as VolleyNow[])[0]!.shots.map((q) => q.strikes));

test("Volley: it leaves the men, flies high over the ground and comes down among the others", () => {
  const s = scene({});
  assert.equal(shafts(planAt(s, flat, 2)).length, 0);
  const lifted = shafts(planAt(s, flat, 2.7));
  assert.ok(lifted.length > 5);
  const [r, g] = [men(s, "r", 2.7), men(s, "g", 2.7)];
  assert.ok(lifted.every((q) => r.some((m) => Math.hypot(m.x - q.x, m.y - q.y) < 1.6 * m.tall)), "in the hands of its men");
  assert.ok(shafts(planAt(s, flat, 4.5)).some((q) => q.z > 2.5 * r[0]!.tall), "high in the air");
  const down = shafts(planAt(s, flat, last(s) + 1));
  assert.equal(down.length, 40);
  assert.ok(down.every((q) => g.some((m) => Math.hypot(m.x - q.x, m.y - q.y) < 5 * m.tall)), "among the foes");
});

test("Volley: the same second gives the same picture, whatever was drawn before", () => {
  const [a, b] = [scene({}), scene({})];
  for (const t of [2.5, 9, 3.3]) planAt(a, flat, t);
  assert.deepEqual(planAt(a, flat, 4.5).camps, planAt(b, flat, 4.5).camps);
});

test("Volley: no javelin jumps from one frame to the next", () => {
  const s = scene({ seconds: 1.5 }, [PAIR[0]!, group("g", "counter.foot", "gauls", [400, 0], 270, [250, 0])]);
  const most = (4 * 800) / 1.5 / 30;
  const key = (p: Plan) => shafts(p).map((q): Pair => [q.x, q.y]);
  for (let f = 90; f < 8 * 30; f++) {
    const [p, q] = [key(planAt(s, flat, f / 30)), key(planAt(s, flat, (f + 1) / 30))];
    if (p.length === q.length) p.forEach((a, i) => assert.ok(Math.hypot(a[0] - q[i]![0], a[1] - q[i]![1]) < most, `second ${f / 30}, number ${i}`));
  }
});

test("Volley: what sticks in a shield goes with the man", () => {
  const s = scene({ stuck: 12 }, [PAIR[0]!, group("g", "counter.foot", "gauls", [400, 0], 270, [2400, 0])]);
  const t = last(s) + 1;
  const [p, q] = [shafts(planAt(s, flat, t)), shafts(planAt(s, flat, t + 6))];
  const went = p.map((a, i) => q[i]!.x - a.x);
  const walked = mean(men(s, "g", t + 6)) - mean(men(s, "g", t));
  assert.ok(went.filter((d) => Math.abs(d - walked) < 40).length > 10, "in shields");
  assert.ok(went.filter((d) => Math.abs(d) < 1).length > 5, "in the ground");
});

test("Volley: the blocks of a battle throw, and wagons, boats and places can be thrown from and at", () => {
  const unit = (id: string, group: string, y: number, facing: number) => ({ id, group, blocks: 20, files: 5, at: [0, y], facing });
  const battle = scene({}, PAIR, { battles: [{ id: "b", from: "a", at: [0, 0], ahead: 90, version: 1, assume: "test", units: [unit("r", "r", -350, 0), unit("g", "g", 350, 180)], steps: [] }] });
  assert.equal(shafts(planAt(battle, flat, last(battle) + 1)).length, 40);
  const ring = scene({ shooters: "w", target: "r" }, [PAIR[0]!, group("w", "wagon-ring", "gauls", [900, 0], 270)]);
  const bare = shafts(planAt(scene({ target: "w", count: 1, at: "a +39" }, [PAIR[0]!, group("w", "wagon-ring", "gauls", [900, 0], 270)]), flat, 5)).length;
  assert.equal(shafts(planAt(ring, flat, last(ring) + 1)).length - bare, 40);
  const place = scene({ target: undefined, on: [300, 0] });
  assert.ok(Math.abs(mean(shafts(planAt(place, flat, last(place) + 1))) - 300) < 60);
  // What misses a boat is gone in the water.
  const river: Footing = { height: () => 0, shore: (x) => (x > 0 ? -50 : 50) };
  const boat = scene({}, [PAIR[0]!, group("g", "boat", "gauls", [400, 0], 270)]);
  const left = shafts(planAt(boat, river, last(boat) + 1)).length;
  assert.ok(left > 0 && left <= 12, String(left));
});

test("Volley: refused on a campaign map, drawn close up, and the lens says that it is a guess", () => {
  const s = scene({});
  assert.match(notInBlocks(s.file, 500) ?? "", /close ground only/);
  assert.equal(notInBlocks(s.file, 10), null);
  assert.equal(lensOf(s, 4).find((x) => x.id === "volleys/0")?.sure, "assumed");
});

/** A volley that pins, long enough after it for every shield to lie. */
const PINS = { pins: 1, holds: 2 };
const lies = (s: S) => last(s) + 2 * 1.3 + 1.5;

test("Pinned shields: two hang on one javelin, then lie on the ground, and their men have none", () => {
  const s = scene(PINS);
  assert.equal(planAt(s, flat, 3).camps.shields, undefined);
  const [held, down] = [planAt(s, flat, last(s) + 0.2).camps, planAt(s, flat, lies(s)).camps];
  assert.ok(down.bare!.size > 20, String(down.bare!.size));
  assert.equal(down.shields!.length, down.bare!.size, "one shield for each man without");
  assert.equal(held.bare!.size, down.bare!.size);
  assert.ok(held.shields!.some((q) => q.z > 0.3 * q.tall), "first they hold them up");
  assert.ok(down.shields!.every((q) => q.z < 0.15 * q.tall && q.out[2] > 0.9 && q.side === "gauls"), "then they lie flat");
  const g = men(s, "g", lies(s));
  assert.ok([...down.bare!].every((id) => g.some((m) => m.id === id)), "all of them men of the group");
  // Far later, when every other javelin is gone, they lie as they lay.
  assert.deepEqual(planAt(s, flat, lies(s) + 15).camps.shields, down.shields);
});

test("Pinned shields: they stay behind when the men go on, and nothing jumps on the way down", () => {
  const s = scene(PINS, [PAIR[0]!, group("g", "counter.foot", "gauls", [400, 0], 270, [1600, 0])]);
  const [a, b] = [planAt(s, flat, lies(s)).camps.shields!, planAt(s, flat, lies(s) + 6).camps.shields!];
  assert.deepEqual(a, b);
  const from = Math.floor(last(s) * 30);
  for (let f = from; f < from + 5 * 30; f++) {
    const [p, q] = [planAt(s, flat, f / 30).camps.shields!, planAt(s, flat, (f + 1) / 30).camps.shields!];
    if (p.length === q.length) p.forEach((o, i) => assert.ok(Math.hypot(o.x - q[i]!.x, o.y - q[i]!.y, o.z - q[i]!.z) < 0.35 * o.tall, `second ${f / 30}, shield ${i}`));
  }
});

test("Pinned shields: nobody loses his twice, whichever volley the scene names first", () => {
  const one = (at: string) => ({ at, shooters: "r", target: "g", weapon: "javelin", count: 60, assume: "test", ...PINS });
  const s = scene({}, PAIR, { volleys: [one("a +6"), one("a +2")] });
  const early = planAt(s, flat, 5.9).camps.bare!;
  const end = planAt(s, flat, 20).camps;
  assert.ok(early.size > 20 && end.bare!.size > early.size);
  assert.ok([...early].every((id) => end.bare!.has(id)), "who has thrown it away stays without");
  assert.equal(end.shields!.length, end.bare!.size);
});

test("Pinned shields: the same men, however wide the picture is", () => {
  const zoom = (width_km: number) => ({ camera: [{ at: "a", look: [0, 0], width_km: 4 }, { at: "a", seconds: 14, look: [0, 0], width_km }] });
  const s = scene(PINS, PAIR, zoom(6));
  const [a, b] = [planAt(s, flat, lies(s)).camps.bare!, planAt(s, flat, 30).camps.bare!];
  assert.ok(a.size > 20);
  assert.deepEqual([...a].sort(), [...b].sort());
});

test("Pinned shields: any side, riders and a ring of wagons too; a boat keeps its own", () => {
  const bare = (groups: object[], more: object = {}) => planAt(scene({ ...PINS, ...more }, groups), flat, 12).camps;
  const horse = bare([PAIR[0]!, group("g", "counter.horse", "carthage", [400, 0], 270)]);
  assert.ok(horse.bare!.size > 0 && horse.shields!.every((q) => q.side === "carthage"));
  assert.ok(bare([PAIR[1]!, group("r", "wagon-ring", "gauls", [-400, 0], 90)], { shooters: "g", target: "r" }).bare!.size > 0);
  assert.equal(bare([PAIR[0]!, group("g", "boat", "gauls", [400, 0], 270)]).bare, undefined);
});

test("Pinned shields: refused for arrows, onto a place and beyond a share", () => {
  assert.throws(() => scene({ pins: 1.5 }), /share from 0 to 1/);
  assert.throws(() => scene({ pins: 1, weapon: "arrow" }), /no shields/);
  assert.throws(() => scene({ pins: 1, target: undefined, on: [0, 0] }), /target/);
  assert.throws(() => scene({ holds: 0 }), /above 0/);
});

test("Volley: a javelin keeps its man when another volley of the scene ends", () => {
  const one = (at: string, more: object) => ({ at, shooters: "r", target: "g", weapon: "javelin", count: 10, assume: "test", ...more });
  const later = one("a +8", { stuck: 20 });
  const s = scene({}, PAIR, { volleys: [one("a +2", { stuck: 6 }), later] });
  const [a, b] = [planAt(s, flat, 12.4).camps.parts, planAt(s, flat, 20).camps.parts];
  const at = (l: typeof a) => l.filter((q) => q.shape === "pole").map((q) => `${q.x.toFixed(3)} ${q.y.toFixed(3)}`);
  assert.equal((momentOf(s, 20).effects.volleys as VolleyNow[]).length, 1);
  // The first volley is gone; those of the second in the ground stand where they stood.
  assert.ok(at(b).filter((p) => at(a).includes(p)).length >= 3);
});
