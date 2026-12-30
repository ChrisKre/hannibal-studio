/**
 * The small men of the campaign map (#417): one for 500, each on a way of his own; nobody jumps, nobody stands in the
 * sea; the same second gives the same men; a leader's banner goes with them.
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import style from "../data/block-style.json" with { type: "json" };
import { readGround } from "../src/map/ground-pack.ts";
import { blockGround, footing, type Footing } from "../src/scene/block-ground.ts";
import { marching, notInBlocks, planAt } from "../src/scene/blocks.ts";
import type { Men } from "../src/scene/counts.ts";
import { FLAG, flagAt, PIECES } from "../src/kits/banner/cloth.ts";
import { bannerFoot, COMMANDERS, swingOf } from "../src/kits/banner/index.ts";
import { gustAt } from "../src/kits/wind.ts";
import { outline, sharesAt, standing } from "../src/scene/host.ts";
import { type Group, momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const WIDE = 1e6;
const open: Footing = { map: true, height: () => 0, shore: () => 12800 };
/** The sea lies south of a coast that runs just below the army's way, with a bay in it; as on the real map its distance ends at 12.8 km. */
const coast: Footing = { map: true, height: () => 0, shore: (x, y) => Math.max(-12800, Math.min(12800, y + 25000 - 20000 * Math.exp(-((x / 60000) ** 2)))) };
const script: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(80).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
const file = (men: Men[], more: Partial<Group> = {}, keys?: unknown[]): SceneFile =>
  ({
    format: 1, title: "T", script: "t", stage: "campaign", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" },
    places: { hanno: { at: [-200000, 90000], why: "…" } },
    camera: [{ at: "a", look: [0, 0], width_km: WIDE / 1000 }], moods: [], texts: [], falls: [], flashes: [], arrows: [],
    troops: [{ at: "a", look: "men" }],
    groups: [{ id: "h", element: "counter.column", side: "carthage", for: "x", count: 1, basis: "invented", men, keys: keys ?? [{ at: "a", line: [[-300000, 0], [-300000, 0]], alpha: 1 }, { at: "a +3", seconds: 20, line: [[250000, 0], [250000, 0]] }], ...more }],
  }) as unknown as SceneFile;
const army = (...a: Parameters<typeof file>) => resolve(file(...a), script, null);
type S = ReturnType<typeof army>;
const men = (s: S, t: number, on = open) => marching(s, s.file.groups[0]!, momentOf(s, t).marks[0]!, t, WIDE, on);
const MEN: Men[] = [{ at: "a", foot: 40000, horse: 6000, assume: "test" }];
const LOSE: Men[] = [{ at: "a", foot: 40000, horse: 6000, elephants: true, assume: "test" }, { at: "a +8", seconds: 3, foot: 30000, horse: 5000, elephants: true, assume: "test", leave: [{ foot: 5000, to: "hanno", stay: true, why: "test" }] }];
const all = (["column", "loose", "closed"] as const).map((order) => ({ orders: [{ at: "a", order }] }));

test("Men on the map: one for 500, in every order; a handful for few; a band where nobody knows how many", () => {
  for (const o of all) {
    const m = men(army(MEN, o), 1).filter((q) => !q.pack);
    assert.deepEqual([m.filter((q) => !q.horse).length, m.filter((q) => q.horse).length], [80, 12]);
  }
  assert.equal(men(army([{ at: "a", few: true, assume: "test" }]), 1).length, 5);
  const some = men(army([{ at: "a", unknown: true, assume: "test" }]), 1).filter((q) => !q.pack);
  assert.deepEqual([some.length, some.filter((q) => q.horse).length], [17, 0], "an army of small men even without a number (decided 29 Dec 2026, 20:55)");
  const p = planAt(army(MEN), open, 1);
  assert.equal(p.blocks.filter((b) => b.act?.tall && b.act.kind !== "horse").length, 92);
  assert.ok(p.units.length < 200, "woods keep clear of some of them, not of all");
});

test("Men on the map: nobody jumps, and all of them walk no faster than about twice the army", () => {
  for (const o of [...all, { orders: [{ at: "a +8", order: "closed" as const }] }]) {
    const s = army(MEN, o);
    const pace = 550000 / 20 * 1.5;
    let last = new Map(men(s, 0).map((q) => [q.id, q]));
    const fast = new Set<number>();
    for (let t = 0.1; t < 39; t += 0.1) {
      const now = new Map(men(s, t).map((q) => [q.id, q]));
      for (const [id, q] of now) {
        const v = Math.hypot(q.x - last.get(id)!.x, q.y - last.get(id)!.y) / 0.1;
        assert.ok(v < 3 * pace, `man ${id} at ${t.toFixed(1)}: ${(v / pace).toFixed(1)} times the army's fastest`);
        if (v > 2 * pace) fast.add(id);
      }
      last = now;
    }
    assert.ok(fast.size < 0.1 * 184, `${fast.size} men hurry`);
  }
});

test("Men on the map: along a coast nobody walks or camps in the sea; the way itself may run close to it", () => {
  for (const o of all) {
    const s = army(MEN, o);
    for (let t = 0.5; t < 39; t += 0.5) {
      const wet = men(s, t, coast).filter((q) => coast.shore(q.x, q.y) < -1500);
      assert.equal(wet.length, 0, `${o.orders[0]!.order} at ${t}: ${wet.length} in the sea`);
    }
  }
});

test("Men on the map: the same second gives the same men, whatever was asked before", () => {
  const [a, b] = [army(LOSE), army(LOSE)];
  const seconds = [1, 7, 9, 14, 30];
  const first = seconds.map((t) => men(a, t));
  for (const [i, t] of [...seconds.entries()].reverse()) assert.deepEqual(men(b, t), first[i]);
});

test("Men on the map: some leave for their place and stay, the lost fall behind and vanish, one elephant is a sign", () => {
  const s = army(LOSE);
  const falling = men(s, 10).filter((q) => q.low > 0).length;
  assert.ok(falling > 0);
  const late = men(s, 35).filter((q) => !q.pack);
  assert.equal(late.filter((q) => q.id < 0).length, 1);
  assert.equal(late.filter((q) => q.low > 0).length, 0);
  assert.equal(late.filter((q) => q.id >= 0 && Math.hypot(q.x + 200000, q.y - 90000) < 60000).length, 10);
  assert.equal(late.filter((q) => q.id >= 0).length, 60 + 10 + 10);
});

test("Men on the map: an army goes as a column unless said, and changes over some seconds", () => {
  const s = army(MEN, { orders: [{ at: "a +10", order: "closed" }] });
  const g = s.file.groups[0]!;
  assert.deepEqual([sharesAt(s, g, 5), sharesAt(s, g, 20)], [{ column: 1, loose: 0, closed: 0 }, { column: 0, loose: 0, closed: 1 }]);
  const half = sharesAt(s, g, 12);
  assert.ok(half.closed > 0.2 && half.closed < 0.8 && Math.abs(half.column + half.closed - 1) < 1e-9);
  // As a column it keeps to the way, loose it is broad.
  const broad = (t: number, o: (typeof all)[number]) => Math.max(...men(army(MEN, o), t).map((q) => Math.abs(q.y)));
  assert.ok(broad(14, all[0]!) < 0.4 * broad(14, all[1]!));
});

test("Leaders: the banner goes with the army, large, small or not at all, with the men's number", () => {
  const s = army(LOSE, { leader: { person: "hannibal", keys: [{ at: "a +5", show: "small" }, { at: "a +25", show: "hidden" }] } });
  const at = (t: number) => planAt(s, open, t).leaders[0];
  assert.deepEqual([at(2)!.name, at(2)!.number, Math.round(at(2)!.side)], ["Hannibal", "46.000 Mann", 58000]);
  assert.deepEqual([Math.round(at(10)!.side), at(15)!.number], [34000, "35.000 Mann"]);
  assert.equal(at(27), undefined);
  assert.equal(at(12)!.x, momentOf(s, 12).marks[0]!.x);
  const box = outline(men(s, 2), at(2)!)!;
  assert.ok(box.x[0] < -300000 && box.x[1] > -300000 && box.y[1] >= 100000);
  // As counted blocks the army has its leader too.
  const f = file(MEN, { leader: { person: "hannibal" } });
  assert.equal(planAt(resolve({ ...f, troops: [] }, script, null), open, 2).leaders.length, 1);
});

test("Leaders: the banner moves only while the army goes, and one nobody has drawn yet leads by a letter", () => {
  const s = army(MEN, { element: "counter.foot", side: "rome", leader: { person: "fabius", number: false } });
  const at = (t: number) => planAt(s, open, t).leaders[0]!;
  assert.deepEqual([at(1).go, at(28).go, at(2).name, at(2).number], [0, 0, "Fabius", ""]);
  assert.ok(at(13).go > 0.5);
  for (const [who, { from }] of Object.entries(COMMANDERS)) {
    if (from) assert.ok(existsSync(new URL(`../data/portraits/${who}-face.webp`, import.meta.url)), `${who} has no face: python3 scratch/blocks/portrait.py ${who}`);
    assert.ok(existsSync(new URL(`../content/entities/${who}.json`, import.meta.url)), `${who} is no entity`);
  }
});

test("Armies: what cannot be read is refused", () => {
  const no = (more: Partial<Group>, why: RegExp, m: Men[] = MEN) => assert.throws(() => army(m, more), why);
  no({ leader: { person: "nobody" } }, /no banner of "nobody"/);
  no({ leader: { person: "publius-scipio" } }, /on side "rome"/);
  no({ leader: { person: "hannibal", keys: [{ at: "a", show: "huge" as "large" }] } }, /cannot be "huge"/);
  no({ orders: [{ at: "a", order: "neat" as "loose" }] }, /no order "neat"/);
  no({ orders: [{ at: "a +2", order: "closed" }, { at: "a +1", order: "loose" }] }, /comes after the one before it/);
  assert.throws(() => resolve({ ...file(MEN), groups: [{ ...file(MEN).groups[0]!, men: undefined, leader: { person: "hannibal" } }] } as unknown as SceneFile, script, null), /says its "men"/);
  assert.match(notInBlocks(file(MEN, { leader: { person: "hannibal" } }), 25)!, /campaign map only/);
  assert.equal(notInBlocks(file(MEN, { leader: { person: "hannibal" } }), 500), null);
});

test("Host: on the map over time each army stands closed beside its spot, on land, and two at one place apart", () => {
  const at: [number, number] = [0, 0];
  const two = [{ foot: 80000, horse: 6000, at, side: -1 as const }, { foot: 40000, horse: 10000, at, side: 1 as const }];
  const [rome, carthage] = standing(two, WIDE, open).map((q) => q.men);
  assert.deepEqual([rome!.length, rome!.filter((m) => m.horse).length, carthage!.length], [86, 6, 50], "one man for a thousand");
  assert.ok(Math.max(...rome!.map((m) => m.x)) < 0 && Math.min(...carthage!.map((m) => m.x)) > 0, "each on the side of its banner");
  assert.deepEqual(standing(two, WIDE, open).map((q) => q.men), [rome, carthage]);
  // Sea to the west: Rome's men go where there is land, and not into the others.
  const east: Footing = { map: true, height: () => 0, shore: (x) => Math.max(-12800, Math.min(12800, x)) };
  const [a, b] = standing(two, WIDE, east).map((q) => q.men);
  assert.deepEqual([a!.length, b!.length], [86, 50], "nobody is left out");
  assert.ok([...a!, ...b!].every((m) => east.shore(m.x, m.y) > 0), "nobody in the sea");
  const box = (l: typeof a) => [Math.min(...l!.map((m) => m.x)), Math.max(...l!.map((m) => m.x)), Math.min(...l!.map((m) => m.y)), Math.max(...l!.map((m) => m.y))] as const;
  const [p, q] = [box(a), box(b)];
  assert.ok(p[1] < q[0] || q[1] < p[0] || p[3] < q[2] || q[3] < p[2], "the two do not cross");
});

test("Banner: the cloth keeps its length in every wind, the portrait hardly moves, and the free end waves", () => {
  const [nu, nv] = PIECES;
  for (const wind of [0.25, 0.5, 1]) for (const swing of [[0, 0], [-0.6, 0], [0.8, 0.3]] as const) {
    const ends: number[] = [];
    for (let t = 0; t < 12; t += 0.25) {
      const p = flagAt({ t, wind, gust: gustAt(t, 5), swing, seed: 5 });
      const at = (i: number, j: number) => p.slice(3 * (i * (nv + 1) + j), 3 * (i * (nv + 1) + j) + 3);
      const far = (a: Float32Array, b: Float32Array) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
      // Along the middle, where nothing is taken in: as long as it was woven.
      let long = 0;
      for (let i = 0; i < nu; i++) long += far(at(i, nv / 2), at(i + 1, nv / 2));
      assert.ok(Math.abs(long - FLAG.long) < 1e-3, `${long}`);
      // The field with the portrait, beside the pole, stays as high as it is and nearly as wide.
      assert.ok(Math.abs(far(at(14, 0), at(14, nv)) - FLAG.tall) < 0.12);
      assert.ok(at(26, nv / 2)[0]! - at(2, nv / 2)[0]! > 0.85 * 24 * (FLAG.long / nu), "the portrait is seen from the front");
      ends.push(at(nu, nv / 2)[2]!);
    }
    assert.ok(Math.max(...ends) - Math.min(...ends) > 0.05, "the free end waves");
  }
  assert.deepEqual(flagAt({ t: 3, wind: 0.5, gust: 0.4, swing: [0, 0], seed: 1 }), flagAt({ t: 3, wind: 0.5, gust: 0.4, swing: [0, 0], seed: 1 }));
});

test("Banner: what hangs loose stays back when the army sets off, swings past when it halts, and comes to rest", () => {
  const wide = 480000;
  /** Stands, goes east from second 5 to 10 at the pace of a march, stands. */
  const x = (t: number) => 0.014 * wide * Math.max(0, Math.min(5, t - 5));
  const at = (t: number) => swingOf((ago) => [x(t - ago), 0], wide);
  assert.deepEqual(at(4).map(Math.abs), [0, 0]);
  assert.ok(at(5.5)[0] < -0.2, "back when it sets off");
  assert.ok(at(10.5)[0] > 0.2, "on when it halts");
  assert.ok(Math.abs(at(14.5)[0]) < 0.1, "at rest again");
  for (let t = 4; t < 15; t += 1 / 24) assert.ok(Math.abs(at(t + 1 / 24)[0] - at(t)[0]) < 0.12, `no jump at ${t}`);
});

test("Banner: the foot does not hop from summit to summit", () => {
  // Over the hills between the Ebro and the Pyrenees: how far it rises and sinks on the way, in widths of the cloth.
  const land = readGround(new URL("..", import.meta.url).pathname, "campaign")!;
  const on = footing(blockGround(land.stage, land.relief, land.rivers));
  const foot = Array.from({ length: 400 }, (_, i) => bannerFoot(on, -316000 + 533 * i, -26000 + 355 * i, 58000) / 58000);
  assert.ok(foot.reduce((sum, z, i) => sum + (i ? Math.abs(z - foot[i - 1]!) : 0), 0) < 0.75);
});

test("A column: riders, the banner, horse, foot, pack animals, foot, horse; one pace; the first unit goes first", () => {
  const s = army([{ at: "a", foot: 40000, horse: 6000, elephants: true, assume: "test" }]);
  // In the middle of the march, 14 s after the start, all of it is on the road.
  const line = men(s, 16).sort((p, q) => q.x - p.x);
  const banner = momentOf(s, 16).marks[0]!.x;
  assert.ok(line.slice(0, 4).every((q) => q.horse && !q.pack && q.x > banner));
  const kinds = line.filter((q) => q.id >= 0).map((q) => (q.pack ? "p" : q.horse ? "h" : "f")).join("");
  assert.match(kinds, /^h+f+p+f+h+$/);
  assert.ok(line.find((q) => q.id < 0)!.x < banner);
  assert.ok(Math.max(...line.map((q) => Math.abs(q.y))) < 0.02 * WIDE, "nobody walks beside the road");
  // It is short against its way, so that it arrives with its banner: from the first to the last a sixth of the picture.
  for (const t of [16, 20]) assert.ok(momentOf(s, t).marks[0]!.x - Math.min(...men(s, t).map((q) => q.x)) < 0.17 * WIDE, `the end of the line at ${t}`);
  // One pace: whoever walks at all in the middle of the march goes as fast as the banner, or a little faster to catch up with it.
  const next = new Map(men(s, 16.5).map((q) => [q.id, q]));
  const v = momentOf(s, 16.5).marks[0]!.x - banner;
  const paces = line.map((q) => (next.get(q.id)!.x - q.x) / v);
  assert.ok(Math.min(...paces) > 0.95 && Math.max(...paces) < 1.5 && Math.max(...paces) - Math.min(...paces) < 0.05, `${Math.min(...paces)} to ${Math.max(...paces)}`);
  // The head sets off before the end, and comes in before it.
  const gone = (t: number, id: number) => { const [a, b] = [men(s, 0), men(s, t)].map((l) => l.find((q) => q.id === id)!); return Math.hypot(a!.x - b!.x, a!.y - b!.y); };
  const [van, rear] = [gone(7, line[8]!.id), gone(7, line.at(-1)!.id)];
  assert.ok(van > 0.02 * WIDE && rear < 0.8 * van, `${van} and ${rear}`);
});

test("A column: the places of the lost stay empty until it sets off, then the line closes up; a camp stands in plots", () => {
  const two = [{ at: "a", line: [[-300000, 0], [-300000, 0]], alpha: 1 }, { at: "a +8", seconds: 20, line: [[250000, 0], [250000, 0]] }];
  const s = army([{ at: "a", foot: 40000, horse: 6000, assume: "test" }, { at: "a +2", seconds: 2, foot: 20000, horse: 6000, assume: "test" }], {}, two);
  const [a, b] = [men(s, 1), men(s, 4.4)];
  for (const q of b) assert.ok(Math.hypot(q.x - a.find((p) => p.id === q.id)!.x, q.y - a.find((p) => p.id === q.id)!.y) < 1, "nobody moves up in the camp");
  const line = men(s, 22).filter((q) => !q.pack).map((q) => q.x).sort((p, q) => q - p);
  assert.equal(line.length, 52);
  assert.ok(Math.max(...line.map((x, i) => (i ? line[i - 1]! - x : 0)).slice(1)) < 0.06 * WIDE, "no hole in the line");
  const near = a.map((p) => Math.min(...a.filter((q) => q !== p).map((q) => Math.hypot(p.x - q.x, p.y - q.y))));
  assert.ok(Math.min(...near) > 0.5 * style.campaign.men.gap * WIDE, "nobody stands in another");
});
