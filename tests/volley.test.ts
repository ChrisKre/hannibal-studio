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
