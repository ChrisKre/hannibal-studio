/**
 * Nobody stands where nobody can stand (#631): the one placing rule for the armies of the campaign map, and the check of
 * every man, block and boat a scene draws. Invented ground: a coast, an island, a mountain; no built stage.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { packFile, packGround, readGround, unpackGround } from "../src/map/ground-pack.ts";
import { type Footing, MAP_FAR } from "../src/scene/block-ground.ts";
import { marching, planAt } from "../src/scene/blocks.ts";
import type { DrawnGround } from "../src/scene/ground-check.ts";
import { settled, standing } from "../src/scene/host.ts";
import { type Group, momentOf, type Pair, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { roomAt, sameBank } from "../src/scene/placing.ts";
import { faultsAt, flatFooting, movedProblems, placementProblems, standFaults, standProblems } from "../src/scene/stand-check.ts";
import { readWorld } from "../src/check/world.ts";
import { forward } from "../src/map/projection.ts";
import { loadScene, needsRoom } from "../src/scene/command.ts";
import { armiesAt, seenAt } from "../src/map/world.ts";
import { known } from "../src/studio/german.ts";

const far = (d: number) => Math.max(-MAP_FAR, Math.min(MAP_FAR, d));
const ground = (shore: (x: number, y: number) => number, high: (x: number, y: number) => boolean = () => false): Footing => ({ map: true, height: () => 0, shore: (x, y) => far(shore(x, y)), high });
/** Land in the west, sea in the east. */
const coast = ground((x) => -x);
const drawn = (water: (x: number, y: number) => boolean): DrawnGround => ({ cell: 20, wet: water, sea: water, riverCell: () => false, banks: true, river: () => null, km2Min: 1, slope: () => 0, fine: false });
const script: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(40).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
const army = (id: string, at: Pair, more: Partial<Group> = {}) => ({ id, element: "counter.column", side: "carthage", for: "x", count: 1, basis: "invented", men: [{ at: "a", foot: 40000, horse: 6000, assume: "test" }], keys: [{ at: "a", line: [at, at], alpha: 1 }], ...more }) as unknown as Group;
const scene = (km: number, groups: Group[], more: object = {}) =>
  resolve({ format: 1, title: "T", script: "t", stage: "campaign", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, places: {}, camera: [{ at: "a", look: [0, 0], width_km: km }], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [{ at: "a", look: "men" }], groups, ...more } as unknown as SceneFile, script, null);
const men = (s: ReturnType<typeof scene>, on: Footing, id = "h", t = 2) => {
  const m = momentOf(s, t);
  return marching(s, s.file.groups.find((g) => g.id === id)!, m.marks.find((k) => k.group === id)!, t, 1280 * m.view.mpu, on).filter((q) => !q.pack);
};

type Shown = ReturnType<typeof men>;

test("Placing: an army whose place slipped into the sea stands on the land beside it, all of it, not farther than a camp is wide", () => {
  for (const order of ["column", "loose", "closed"] as const) {
    const s = scene(1000, [army("h", [30000, 0], { orders: [{ at: "a", order }] })]);
    const list = men(s, coast);
    assert.equal(list.length, 92);
    assert.deepEqual(list.filter((q) => coast.shore(q.x, q.y) <= 0), [], order);
    assert.ok(list.every((q) => q.x > -500000), "it stays near its place");
    assert.match(movedProblems(s, coast).notes.join(), /^group h: the men stand \d+ km beside their place at/);
  }
});

test("Placing: on a picture wider than the ground knows distances, an army far inland still stands as a camp", () => {
  const inland = ground(() => MAP_FAR);
  const list = men(scene(2400, [army("h", [0, 0])]), inland);
  const wide = Math.max(...list.map((q) => q.x)) - Math.min(...list.map((q) => q.x));
  assert.ok(wide > 0.07 * 2.4e6, `${Math.round(wide / 1000)} km: a heap, not a camp`);
});

test("Placing: on tight land men stand closer, then each stands for more soldiers; without land there is no place, and the check says so", () => {
  const island = (r: number) => ground((x, y) => r - Math.hypot(x, y));
  const small = men(scene(1000, [army("h", [0, 0])]), island(34000));
  assert.ok(small.length === 46 || small.length === 23, `${small.length} men`);
  assert.ok(small.every((q) => Math.hypot(q.x, q.y) < 34000));
  const none = movedProblems(scene(1000, [army("h", [0, 0])]), ground(() => -5000));
  assert.match(none.problems.join(), /^group h: no room for the army at 0\.0 s within the width of its camp/);
  assert.match(known(none.problems[0]!)!, /kein Platz für das Heer/);
});

/** A river from north to south at x = 0, its bed 1,500 m to each side; on a wide picture it is a mere thread. */
const banks = (bed = 1500): Footing => ({ ...ground(() => MAP_FAR), river: (x, _y, wide) => (wide > 460000 ? Infinity : Math.abs(x) - bed) });

test("Placing: a camp beside a river keeps out of it and on the bank of its place, whatever its order", () => {
  for (const order of ["column", "loose", "closed"] as const)
    for (const side of [-1, 1]) {
      const s = scene(205, [army("h", [side * 4000, 0], { orders: [{ at: "a", order }] })]);
      const before = men(s, ground(() => MAP_FAR));
      assert.ok(before.some((q) => q.x * side < 1500), `${order}: without the rule some would stand in it`);
      const list = men(scene(205, [army("h", [side * 4000, 0], { orders: [{ at: "a", order }] })]), banks());
      assert.equal(list.length, 92);
      assert.deepEqual(list.filter((q) => q.x * side < 1500), [], order);
    }
  // Seen from far away a camp covers whole valleys: there a river is no border.
  assert.ok(men(scene(1000, [army("h", [4000, 0])]), banks()).some((q) => q.x < 0));
});

test("Placing: after a short move towards a river the camp stands beside its place as it was, and on the slow way its men look where they go", () => {
  // From the north to the river's bank, slowly, in sixteen seconds.
  const s = scene(205, [army("h", [-10500, 12000], { keys: [{ at: "a", line: [[-10500, 12000], [-10500, 12000]], alpha: 1 }, { at: "a +1", until: "a +17", line: [[-7000, 1000], [-7000, 1000]] }], men: [{ at: "a", unknown: true, assume: "test" }] } as unknown as Partial<Group>)]);
  const [before, way, next, after] = [0.1, 9, 9.5, 19.9].map((t) => men(s, banks(), "h", t)) as [Shown, Shown, Shown, Shown];
  assert.deepEqual(after.filter((q) => q.x > -1500), []);
  const from = (l: Shown) => l.map((q) => [Math.round((q.x - l[0]!.x) / 100), Math.round((q.y - l[0]!.y) / 100)]);
  assert.deepEqual(from(after), from(before), "the same camp, moved as a whole");
  way.forEach((q, i) => {
    const goes = Math.atan2(q.y - next[i]!.y, next[i]!.x - q.x);
    const off = (Math.abs(Math.atan2(Math.sin(q.h - goes), Math.cos(q.h - goes))) * 180) / Math.PI;
    assert.ok(off < 12, `man ${q.id} looks ${Math.round(off)} degrees beside his way`);
  });
});

test("Placing: men in a river or on its other bank are refused, but not on the march or where the scene says why", () => {
  const at = (more: Partial<Group> = {}) => {
    const s = scene(205, [army("h", [4000, 0], more)]);
    const m = momentOf(s, 2);
    // The men as an older rule placed them, looked at with the river there.
    return { s, found: faultsAt(s, { drawn: drawn(() => false), on: banks() }, 2, m, planAt(s, ground(() => MAP_FAR), 2, undefined, m)) };
  };
  const { s, found } = at();
  assert.deepEqual(found.map((f) => f.what), ["river"]);
  const [said] = standProblems(s, found.map((f) => ({ ...f, from: 0, to: 4 })));
  assert.match(said!, /^group h: up to \d+ of \d+ stand in a river or on its other bank at/);
  assert.match(known(said!)!, /im Fluss oder auf dem anderen Ufer/);
  assert.deepEqual(at({ stands: [{ from: "a", to: "a.end", in: "river", why: "half of them are over" }] }).found, []);
});

test("Placing: the river of a stage is as wide for the men as it is drawn, and none on a wide picture", () => {
  const files = readGround(join(import.meta.dirname, ".."), "campaign")!;
  const on = flatFooting(files);
  // The Rhône between its two bends, and land 12 km west of it.
  assert.ok(on.river!(54000, 315000, 205000) <= 0);
  assert.ok(on.river!(42000, 325000, 205000) > 3000);
  assert.equal(on.river!(54000, 315000, 1000000), Infinity);
  assert.equal(sameBank(on, 205000, [42000, 325000], [75000, 325000]), false);
  assert.equal(sameBank(on, 205000, [42000, 325000], [30000, 325000]), true);
});

test("Placing: nobody camps in high mountains, on a city or in another army, unless the scene says so with its reason", () => {
  const alps = ground(() => MAP_FAR, (x) => x > -40000);
  const high = (more: Partial<Group>) => men(scene(1000, [army("h", [0, 0], more)]), alps).filter((q) => alps.high!(q.x, q.y)).length;
  assert.equal(high({}), 0);
  assert.ok(high({ stands: [{ from: "a", to: "a.end", in: "mountains", why: "the story has them there" }] }) > 0);
  const room = roomAt(coast, [-200000, 0], [{ wide: 1e6, cities: [{ x: -200000, y: 0, reach: 15000 }], others: [[-100000, 0]] }]);
  assert.deepEqual([room(0, 0), room(0.1, 0), room(0.05, 0)], [false, false, true]);
  const s = scene(1000, [army("h", [-300000, 0]), army("r", [-290000, 10000])]);
  const [a, b] = [men(s, coast, "h"), men(s, coast, "r")];
  assert.ok(Math.min(...a.flatMap((p) => b.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))) > 3600, "they do not stand in one another");
  assert.throws(() => scene(1000, [army("h", [0, 0], { stands: [{ from: "a", to: "a.end", in: "city", why: " " }] })]), /needs a why/);
  assert.throws(() => scene(1000, [army("h", [0, 0], { stands: [{ from: "a", to: "a.end", in: "sea" as "city", why: "x" }] })]), /say `afloat`/);
});

test("Placing: an army carried over the water stays where its scene puts it", () => {
  const f = settled(coast, [40000, 0], [{ wide: 1e6 }], { order: "closed", foot: 40, horse: 0 }, new Set(["water"]));
  assert.deepEqual([f!.dx, f!.dy, f!.close], [0, 0, 1]);
});

test("Placing: on the map over time nobody is left out silently; two armies at one spot of a narrow land both find room, or it says why", () => {
  const italy = ground((x) => 150000 - Math.abs(x));
  const two = [{ foot: 80000, horse: 6000, at: [0, 0] as const, side: -1 as const }, { foot: 40000, horse: 10000, at: [0, 0] as const, side: 1 as const }];
  const got = standing(two, 2.5e6, italy);
  assert.equal(got[0]!.per, got[1]!.per, "one measure for both");
  for (const [i, q] of got.entries()) {
    const { foot, horse } = two[i]!;
    assert.equal(q.men.length, Math.round(foot / q.per) + Math.round(horse / q.per));
    assert.ok(q.men.every((m) => italy.shore(m.x, m.y) > 0));
  }
  const seen = [-4e5, 90000] as const;
  const [, cut] = standing(two.map((a) => ({ ...a, seen })), 1e6, ground(() => MAP_FAR));
  assert.ok(cut!.men.length === 50 && cut!.men.every((m) => m.x < seen[1]), "the picture's edge does not cut an army that has room inside it");
  assert.match(standing(two, 2.5e6, ground(() => -9000))[0]!.why!, /no land beside it/);
});

test("Placing: on the real map over time every army with a number finds room, on land and whole, also at spots in the water", () => {
  const root = new URL("..", import.meta.url).pathname;
  const [files, world] = [unpackGround(readFileSync(packFile(root, "campaign"))), readWorld(root)];
  const on = flatFooting(files);
  const spot = (id: string): Pair | null => {
    const [p, site] = [files.stage.places?.find((q) => q.id === id), world.places[id]?.at];
    return p ? [p.x, p.y] : site ? forward(files.stage.projection!, ...site) : null;
  };
  let seen = 0;
  for (const [i, e] of world.steps.entries()) {
    const [now, where] = [armiesAt(world, i), seenAt(world, i)];
    const list = Object.entries(now).flatMap(([who, a]) => {
      const at = spot(where[who]!.place);
      return at && world.armies!.some((q) => q.who === who && q.at === e.id) ? [{ foot: a.foot, horse: a.horse, at, side: who === "hannibal" ? 1 as const : -1 as const }] : [];
    });
    for (const wide of list.length ? [1.06e6, 2.4e6] : [])
      for (const [k, q] of standing(list, wide, on).entries()) {
        const { foot = 0, horse = 0 } = list[k]!;
        assert.equal(q.why, undefined, `${e.id} at ${wide / 1000} km`);
        assert.equal(q.men.length, Math.round(foot / q.per) + Math.round(horse / q.per), e.id);
        assert.deepEqual(q.men.filter((m) => on.shore(m.x, m.y) <= 0), [], e.id);
        seen++;
      }
  }
  assert.ok(seen >= 16, `${seen} armies looked at`);
});

const STREAM = (x: number) => x > 0 && x < 2000;
const counter = (id: string, at: Pair, more: Partial<Group> = {}) => ({ id, element: "counter.foot", side: "carthage", for: "x", count: 1, basis: "invented", keys: [{ at: "a", points: [at], alpha: 1 }], ...more }) as unknown as Group;
const close = { drawn: drawn(STREAM), on: { height: () => 0, shore: (x: number) => (STREAM(x) ? -100 : 100) } };
const near = (groups: Group[], more: object = {}) => scene(12, groups, { stage: "toy", troops: [], ...more });

test("Stand check: the blocks of a unit count, not only its middle; a boat under them carries them, a crossing says how", () => {
  const wet = standFaults(near([counter("h", [-60, 0])]), close);
  assert.deepEqual(wet.map((f) => [f.what, f.group]), [["water", "h"]]);
  assert.ok(wet[0]!.most > 0 && wet[0]!.most < wet[0]!.of);
  assert.match(known(standProblems(near([counter("h", [-60, 0])]), wet)[0]!)!, /stehen im Wasser/);
  assert.deepEqual(standFaults(near([counter("h", [-900, 0])]), close), []);
  const cross = (how?: string) => near([counter("h", [0, 0], { keys: [] })], { intents: [{ id: "over", do: "cross", group: "h", from: "a", to: "a +15", via: [[-900, 0], [3000, 0]], ...(how ? { how } : {}) }] });
  assert.deepEqual(standFaults(cross(), close).map((f) => f.what), ["water"], "a unit does not walk over a river");
  assert.deepEqual(standFaults(cross("They swim."), close), []);
});

test("Stand check: two units or two boats in one another are named, a word with its reason excuses them", () => {
  const units = (more: Partial<Group> = {}) => near([counter("a1", [-3000, 0]), counter("b1", [-2950, 0], more)]);
  assert.deepEqual(standFaults(units(), close).map((f) => [f.what, f.group, f.with]), [["others", "a1", "b1/0"]]);
  assert.deepEqual(standFaults(units({ stands: [{ from: "a", to: "a.end", in: "others", why: "they set out from it" }] }), close), []);
  const boats = (gap: number) => near([{ id: "b", element: "boat", side: "carthage", count: 2, basis: "invented", keys: [{ at: "a", points: [[1000, 0], [1000, gap]], alpha: 1, facing: 90 }] } as unknown as Group]);
  assert.equal(standFaults(boats(20), close).length, 1);
  assert.equal(standFaults(boats(400), close).length, 0);
  assert.equal(faultsAt(boats(20), close, 1).length, 1, "one second alone, as before a still");
});

test("Small map of a stage: the same flags, names and high land as the built one, and made from the ground in use", () => {
  const [w, h] = [40, 30];
  const relief = new Uint8Array(4 * w * h);
  for (let i = 0; i < w * h; i++) [relief[4 * i + 1], relief[4 * i + 2]] = [i % w > 30 ? 255 : 0, [0, 1, 2, 4][i % 4]!];
  const stage = { box: { west: 0, east: 40, south: 0, north: 30, cell: 1 }, width: w, height: h, relief: { flat: 0, top: 4000 }, saddle: null, marks: [{ id: "m", label: "M", grade: "chosen" as const, x: 1, y: 2 }] };
  const back = unpackGround(packGround(stage, relief, { km2Min: 1, lines: [] }, "abc"));
  for (let i = 0; i < w * h; i++) assert.equal(back.relief[4 * i + 2], relief[4 * i + 2]);
  assert.deepEqual([back.stage.marks![0]!.id, back.from, back.built, back.high[39], back.high[5]], ["m", "abc", false, 1, 0]);
  const root = mkdtempSync(join(tmpdir(), "pack-"));
  try {
    assert.equal(readGround(root, "none"), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  // A stage built anew writes its small map too: one that was forgotten is found here.
  for (const id of ["alps", "campaign", "rhone", "rhone-crossing"]) {
    const data = new URL(`../data/map/${id}`, import.meta.url).pathname;
    const { from } = unpackGround(readFileSync(`${data}.ground.br`));
    assert.equal(from, (JSON.parse(readFileSync(`${data}.build.json`, "utf8")) as { outputs: Record<string, string> }).outputs["relief.bin"], `${id}: run npm run map -- build ${id}`);
  }
});

test("Stand check: a second the check forgives can be drawn: a man passing a ditch does not stop a film", () => {
  const root = join(import.meta.dirname, "..");
  const film = loadScene(root, "rhone-feldzug");
  const script = JSON.parse(readFileSync(join(root, `content/scripts/${film.file.script}.json`), "utf8")) as Script;
  // An army marches past an arm of the Durance, on the Rhône stage; one of these seconds catches men in it. (Before #746 it was a basin at the Rhône's mouth.)
  const place = (x: number, y: number): [Pair, Pair] => [[x, y], [x, y]];
  const army = { id: "rom", element: "counter.foot", side: "rome", count: 1, basis: "invented", keys: [{ at: "entscheidung-abzug", line: place(24950, -35300), alpha: 1 }, { at: "entscheidung-abzug +6.73", seconds: 0.98, line: place(24700, -34900) }, { at: "entscheidung-abzug +8.17", seconds: 5.3, line: place(23700, -31000) }] } as unknown as Group;
  const file = { format: film.file.format, title: "Ditch", script: film.file.script, stage: "rhone", status: "draft", timing: film.file.timing, camera: [{ at: "entscheidung-abzug", look: [19000, -14000], width_km: 80 }], rivers: [{ id: "durance", name: "Durance", through: [82118, -39315], either: "The test is about the ditch." }], groups: [army], texts: [], on_screen: [{ from: "entscheidung-abzug", to: "entscheidung-abzug.end", why: "test" }] } as unknown as SceneFile;
  const s = resolve(file, script, null, Object.fromEntries(film.beats.map((b) => [b.id, b.end - b.start])));
  const from = s.beats.find((b) => b.id === "entscheidung-abzug")!;
  const seconds = Array.from({ length: Math.floor((from.end - from.start) * 4) }, (_, i) => from.start + i / 4);
  assert.ok(placementProblems(root, s, seconds).problems.length, "one second alone is a fault");
  assert.doesNotThrow(() => needsRoom(root, "ditch", s, seconds));
});

test("Placing: `afloat` carries an army only while its middle is out on the water; where it halts on land all its men are ashore", () => {
  // The whole time is said to be afloat, as for a march over rivers: one second on land, one out at sea.
  const at = (x: number, more: Partial<Group> = {}) => scene(1000, [army("h", [x, 0], { afloat: [{ from: "a", to: "a.end", why: "it passes over rivers" }], ...more })]);
  const land = at(-15000);
  assert.deepEqual(men(land, coast).filter((q) => coast.shore(q.x, q.y) <= 0), []);
  assert.ok(men(at(200000), coast).every((q) => coast.shore(q.x, q.y) < 0), "out at sea they are carried");
  const g = { drawn: drawn((x) => x > 0), on: coast };
  assert.deepEqual([standFaults(land, g), standFaults(at(200000), g)], [[], []]);
});
