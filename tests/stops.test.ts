/**
 * Where every army stops (#894): the four things of a stop, the ground as the map has it, no silent moves, and what the film
 * before hands over. Invented land: a plain in the west, a river along x = 50 km, hills, a steep slope, a high mountain, the sea.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { landAt, landFile, landOf, LANDS, packLand, readLand, SQUARE, unpackLand } from "../src/map/land.ts";
import type { World } from "../src/map/world.ts";
import type { Brief } from "../src/scene/brief.ts";
import { type Pair, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { boardHash, boardProblems, boardsBefore, type Drawing, isWide, type Stop, stopFiles, stopProblems, type Stops, type StopsContext } from "../src/scene/stops.ts";
import { stopsMaps } from "../src/scene/stops-map.ts";
import type { Rivers } from "../src/web/ground.ts";

const root = join(import.meta.dirname, "..");
const W = 200;
const kind = Uint8Array.from({ length: W * 100 }, (_, i) => LANDS.indexOf(i % W < 80 ? "plain" : i % W < 100 ? "hills" : i % W < 120 ? "steep" : i % W < 140 ? "high" : "water"));
/** A river from north to south along x = 50 km: its left bank, looking downstream, is the east. */
const rivers = { lines: [{ points: [[50000, 100000], [50000, 50000], [50000, 0]], km2: [9000, 9000, 9000] }] } as unknown as Rivers;
const steps = ["one", "two", "three"].map((id) => ({ id, title: id, facts: [], episodes: [] }));
const places = { town: { name: "Town", at: [20, 50] }, spot: { name: "Spot", at: [20, 50], guess: "chosen" } } as unknown as World["places"];
const brief = { beats: [{ id: "a", cast: [{ id: "heer", element: "counter.column" }] }, { id: "b", cast: [{ id: "heer", element: "counter.column" }, { id: "rauch", element: "fire" }] }] } as unknown as Brief;
const context = (more: Partial<StopsContext> = {}): StopsContext => ({ land: { from: "", west: 0, north: 100000, w: W, h: 100, kind }, rivers, world: { steps, places }, metres: ([x, y]) => [1000 * x, 1000 * y] as Pair, fact: (id) => id === "known", before: () => null, scene: () => { throw new Error("no scene"); }, brief: () => brief, ...more });
const stop = (more: Partial<Stop> = {}): Stop => ({ id: "s1", army: "army", on: { card: "a", cast: "heer" }, event: "one", place: { near: "town" }, ground: "plain", doing: "camp", facts: ["known"], ...more });
const file = (stops: Stop[], more: Partial<Stops> = {}): Stops => ({ format: 1, script: "x", stage: "toy", covers: stops.length > 1 ? ["a", "b"] : ["a"], rivers: [{ id: "r", name: "River", through: [50, 50] }], stops, ...(more.after ? {} : { begins: "the first film" }), ...more });
const said = (stops: Stop[], more: Partial<Stops> = {}, c: Partial<StopsContext> = {}) => stopProblems(file(stops, more), context(c));

test("Stops: one that says where, on what ground, what the men do and what it rests on passes; without any of them it is refused", () => {
  assert.deepEqual(said([stop()]), []);
  for (const k of ["place", "ground", "doing"] as const) assert.match(said([stop({ [k]: undefined } as never)]).join(), new RegExp(`stop s1: say in "${k}"`));
  assert.match(said([stop({ facts: undefined })]).join(), /name the facts it rests on, or say in "assume"/);
  assert.match(said([stop({ facts: ["nobody-wrote-it"] })]).join(), /no fact "nobody-wrote-it"/);
  assert.match(said([stop({ place: { near: "spot" } })]).join(), /the spot of "spot" is itself a guess/);
  assert.deepEqual(said([stop({ place: { near: "spot" }, assume: "chosen" })]), []);
});

test("Stops: the ground is the map's: other ground, water, and slopes or high mountains without a reason are refused", () => {
  const at = (east_km: number, more: Partial<Stop> = {}) => said([stop({ place: { near: "town", east_km }, ...more })]).join();
  assert.match(at(70), /says "plain", but the map has "hills"/);
  assert.equal(at(70, { ground: "hills" }), "");
  assert.match(at(90, { ground: "steep" }), /stands on steep slopes\. Say in "why"/);
  assert.equal(at(90, { ground: "steep", why: "they watch from above" }), "");
  assert.match(at(110, { ground: "high" }), /stands on high mountains/);
  assert.match(at(150, { ground: "water" }), /the men stand in the water/);
  assert.equal(at(150, { ground: "water", doing: "aboard" }), "");
  assert.match(at(0, { doing: "aboard" }), /are aboard, but the map has plain/);
});

test("Stops: beside a large river the bank is said, and it is the right one; a place up the river lies on its bank", () => {
  const near = (more: Partial<Stop>) => said([stop({ place: { near: "town", east_km: 25 }, ...more })]).join();
  assert.match(near({}), /lies 5 km beside the River and does not say on which bank\. The map has it on the right one/);
  assert.match(near({ banks: [{ river: "r", bank: "left" }] }), /belongs on the left bank of the River, but the map has it on the right one/);
  assert.equal(near({ banks: [{ river: "r", bank: "right" }] }), "");
  assert.match(said([stop({ place: { near: "town", east_km: 25 } })], { rivers: [] }).join(), /lies beside a river at .+ that "rivers" does not name/);
  for (const bank of ["left", "right"] as const) assert.deepEqual(said([stop({ place: { river: "r", up_km: 30, off_km: 3 }, banks: [{ river: "r", bank }] })]), []);
  assert.match(said([stop({ place: { river: "r", up_km: 300 }, banks: [{ river: "r", bank: "left" }] })]).join(), /lies beyond it/);
});

test("Stops: nobody moves in silence from card to card; a named march passes, but not faster than an army goes", () => {
  const second = (more: Partial<Stop> = {}) => stop({ id: "s2", on: { card: "b", cast: "heer" }, place: { near: "town", north_km: 40 }, ...more });
  assert.match(said([stop(), second()]).join(), /stop s2: army stands 40 km from where stop s1 left it\. Name the march/);
  assert.deepEqual(said([stop(), second({ came: { how: "march", days: 2, facts: ["known"] } })]), []);
  assert.match(said([stop(), second({ came: { how: "march", days: 0.5, assume: "fast" } })]).join(), /40 km in 0\.5 days is more than an army marches/);
  assert.match(said([stop(), second({ came: { how: "march" } })]).join(), /stop s2, "came": name the facts/);
  assert.match(said([stop({ event: "two" }), second({ place: { near: "town" } })]).join(), /its event one comes before that of stop s1, two/);
});

test("Stops: the next film opens where the last one left each army, or says how it came there, or why it is not shown", () => {
  const old: Stops = file([stop({ id: "last", place: { near: "town", north_km: 43 } }), stop({ id: "fleet", army: "fleet", place: { near: "town", east_km: 150 }, ground: "water", doing: "aboard" })]);
  const before = { before: () => old };
  const gone = { leaves: [{ army: "fleet", why: "sails home" }] };
  assert.match(said([stop()], { after: "old", ...gone }, before).join(), /army stands 43 km from where the film before \(old, last\) left it/);
  assert.deepEqual(said([stop({ came: { how: "time", assume: "winter" } })], { after: "old", ...gone }, before), []);
  assert.deepEqual(said([stop({ place: { near: "town", north_km: 43 } })], { after: "old", ...gone }, before), []);
  assert.match(said([stop({ place: { near: "town", north_km: 43 } })], { after: "old" }, before).join(), /fleet stood in the film before and has no stop here/);
  assert.match(said([stop()], { after: "old" }).join(), /the film before, old, has no stops/);
});

test("Stops: everybody on a card has a stop, or never stands", () => {
  const both = { covers: ["a", "b"] };
  assert.match(said([stop()], both).join(), /^card b: heer has no stop/);
  assert.deepEqual(said([stop()], { ...both, passing: [{ card: "b", cast: "heer", why: "rides by" }] }), []);
  assert.match(said([stop({ on: { card: "a", cast: "nobody" } })]).join(), /the storyboard has no "nobody" on the card a/);
});

const words: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(40).fill("Wort").join(" "), see: "…", without_fact: "label" }, { id: "b", text: Array(40).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
const drawnAt = (x: number, y: number, who = "army") => resolve({ format: 1, title: "T", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, places: {}, camera: [{ at: "a", look: [20000, 50000], width_km: 200 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [], groups: [{ id: "h", element: "counter.foot", side: "carthage", for: who, count: 1, basis: "invented", keys: [{ at: "a", points: [[x, y]], alpha: 1 }] }] } as unknown as SceneFile, words);
const sketch = (scene: ReturnType<typeof drawnAt>, here: Drawing["here"] = (p) => p): Partial<StopsContext> => ({ drawings: () => [{ name: "the sketch s", scene, here, at: (card) => scene.beats.filter((b) => b.id === card).map((b) => b.end - 1) }] });

test("Stops: a storyboard's picture has the army at its stop or on the way there; elsewhere is refused, also on another map", () => {
  assert.deepEqual(said([stop()], {}, sketch(drawnAt(20000, 50000))), []);
  assert.match(said([stop()], {}, sketch(drawnAt(20000, 7000))).join(), /card a: the sketch s draws army \(h\) at 20000, 7000, 43 km from its stop and not on the way there/);
  assert.deepEqual(said([stop()], {}, sketch(drawnAt(0, 0), ([x, y]) => [x + 20000, y + 50000])), []);
  assert.match(said([stop()], {}, sketch(drawnAt(20000, 50000, "other"))).join(), /card a: the sketch s shows nobody who is army/);
  const marched = [stop(), stop({ id: "s2", on: { card: "b", cast: "heer" }, place: { near: "town", north_km: 40 }, came: { how: "march", facts: ["known"] } })];
  assert.deepEqual(said(marched, {}, sketch(drawnAt(20000, 50000))), [], "it still stands where it sets off");
  assert.match(said(marched, {}, sketch(drawnAt(65000, 70000))).join(), /card b: .+ not on the way there/);
});

test("Stops: a card without a cast still says who stands there; a first film says why it takes nothing over", () => {
  const bare = { brief: () => ({ beats: [{ id: "a" }] }) as unknown as Brief };
  assert.deepEqual(said([stop({ on: { card: "a" } })], {}, bare), []);
  assert.match(said([], { stops: [stop({ on: { card: "b" } })], covers: ["a"] }, bare).join(), /card a: has no stop/);
  assert.match(said([stop()], { begins: undefined }).join(), /name in "after" the script of the film before/);
});

test("The rule: a new or changed storyboard needs stops on its wide cards; one from before the rule stays as it is until it changes", () => {
  const wide = (s: string) => s === "map";
  const board = (where: string) => ({ beats: [{ id: "a", stage: "map", cast: [{ id: "heer", element: "counter.foot", do: [], where }] }, { id: "b", stage: "close", cast: [{ id: "x", element: "counter.foot", do: [], where: "" }] }, { id: "c", stage: "map", cast: [{ id: "f", element: "fire", do: [], where: "" }] }] }) as unknown as Brief;
  const old = board("north");
  assert.match(boardProblems("x", old, null, {}, wide).join(), /^is new and does not say where its armies stand on the wide map \(1 of 1 cards: a\)\. Write content\/stops\/x\.json/);
  assert.deepEqual(boardProblems("x", old, null, { x: boardHash(old, wide) }, wide), []);
  assert.match(boardProblems("x", board("south"), null, { x: boardHash(old, wide) }, wide).join(), /^changed since the rule/);
  assert.deepEqual(boardProblems("x", board("south"), file([stop()]), {}, wide), []);
  assert.deepEqual(boardProblems("x", { beats: [old.beats[1]!] }, null, {}, wide), [], "no wide card, nothing to say");
});

test("The rule: every series has the land of its widest map, and the list of old storyboards names real ones", () => {
  for (const [at, stage] of [[root, "campaign"], [join(root, "series", "caesar"), "gaul"]] as const) {
    assert.ok(isWide(at, stage));
    assert.ok(existsSync(landFile(at, stage)), `${stage} has its land`);
    for (const id of Object.keys(boardsBefore(at))) assert.ok(existsSync(join(at, "content", "briefs", `${id}.json`)), id);
  }
  assert.equal(isWide(root, "rhone"), false);
});

test("Stops: a scene that draws the army elsewhere than the stop says is refused, and so is one it shows without a stop", () => {
  const script: Script = { title: "T", language: "de", beats: [{ id: "a", text: Array(40).fill("Wort").join(" "), see: "…", without_fact: "label" }] };
  const scene = (x: number) => () => resolve({ format: 1, title: "T", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, places: {}, camera: [{ at: "a", look: [20000, 50000], width_km: 200 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], troops: [], groups: [{ id: "h", element: "counter.foot", side: "carthage", for: "army", count: 1, basis: "invented", keys: [{ at: "a", points: [[x, 50000]], alpha: 1 }] }] } as unknown as SceneFile, script);
  const on = { scene: "s", group: "h", at: "a.end -0.5" };
  assert.deepEqual(said([stop({ on })], {}, { scene: scene(20000) }), []);
  assert.match(said([stop({ on })], {}, { scene: scene(60000) }).join(), /the scene draws h at 60000, 50000, 40 km from the place written here/);
  assert.match(said([stop({ on, army: "other" })], {}, { scene: scene(20000) }).join(), /the group h is army, not other/);
  assert.match(said([stop({ on: { ...on, group: "x" } })], {}, { scene: scene(20000) }).join(), /has no group "x".*h is in the picture at its end and has no stop/);
});

test("Stops: the map of the owner shows each stop, marks guesses and the place the last film left", () => {
  const old = file([stop({ id: "last", place: { near: "town", north_km: 43 } })]);
  const f = file([stop({ came: { how: "march", facts: ["known"] }, assume: "chosen" })], { after: "old" });
  const [map, ...rest] = stopsMaps(f, context({ before: () => old }));
  assert.equal(rest.length, 0);
  assert.equal(map!.of, "army");
  assert.match(map!.svg, /end of the last film/);
  assert.match(map!.svg, /Place is our guess/);
  assert.match(map!.svg, /By the facts/);
});

test("Land: slopes, valleys, plains and water come out of heights, and the packed map is the same map", () => {
  // 80 km of 500 m cells: a plain, then walls either side of a flat valley floor, then a lake.
  const [w, h] = [160, 40];
  const z = Float32Array.from({ length: w * h }, (_, i) => {
    const x = i % w;
    return x < 60 ? 100 : x < 75 ? 100 + 80 * (x - 60) : x < 90 ? Math.max(200, 1300 - 180 * (x - 74)) : x < 100 ? 200 + 120 * (x - 89) : 1400;
  });
  const l = landOf({ west: 0, north: 20000, w, h, cell: 500 }, z, (i) => i % w >= 140, "x");
  const at = (cell: number) => landAt(l, cell * 500 + 250, 10000);
  assert.equal(at(20), "plain");
  assert.equal(at(68), "steep");
  assert.equal(at(84), "valley");
  assert.equal(at(150), "water");
  assert.equal(landAt(l, -1, 0), null);
  assert.deepEqual(unpackLand(packLand(l)), l);
});

test("Land: the campaign map in git was made from the stage its record names, and knows a few places", () => {
  const l = readLand(root, "campaign")!;
  const record = JSON.parse(readFileSync(join(root, "data", "map", "campaign.build.json"), "utf8")) as { outputs: Record<string, string> };
  assert.equal(l.from, record.outputs["relief.bin"]);
  assert.equal(l.w * SQUARE, 2_400_000);
  // Valence on its plain, the high Alps at the Mont Cenis, the sea off Pisa.
  assert.equal(landAt(l, 74460, 428023), "plain");
  assert.equal(landAt(l, 225837, 472438), "high");
  assert.equal(landAt(l, 489663, 317450), "water");
  const gaul = readLand(join(root, "series", "caesar"), "gaul")!;
  assert.equal(gaul.from, (JSON.parse(readFileSync(join(root, "series", "caesar", "data", "map", "gaul.build.json"), "utf8")) as typeof record).outputs["relief.bin"]);
  for (const id of stopFiles(root)) assert.ok(existsSync(landFile(root, (JSON.parse(readFileSync(join(root, "content", "stops", `${id}.json`), "utf8")) as Stops).stage)));
});
