/** Pages (#773): what is planned, feared, remembered or only told is on the page and nowhere else, and the page keeps its rules. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Page, page, upTo } from "../src/kits/pages/index.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { faultsAt } from "../src/scene/stand-check.ts";
import { momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const script: Script = { title: "Invented", beats: [{ id: "a", text: "wort ".repeat(20).trim(), see: "-" }] };
const at = (x: number, y = 0) => [{ at: "a", points: [[x, y]], alpha: 1 }];
const group = (id: string, x: number, more: object = {}) => ({ id, element: "counter.foot", side: "rome", count: 1, basis: "invented", keys: at(x), ...more });
const P: Page = { from: "a +2", to: "a +10", on: [[0, 0]], km: 1, groups: ["plan"], why: "the test's plan" };
const scene = (pages: Partial<Page>[], groups = [group("real", 0), group("plan", 0)], more: object = {}) =>
  resolve({ format: 1, title: "T", script: "s", stage: "t", timing: { words_per_minute: 60, pause: 0, tail: 0, how: "t" }, camera: [{ at: "a", look: [0, 0], width_km: 5 }], groups, texts: [], places: {}, pages: pages.map((p) => ({ ...P, ...p })), ...more } as unknown as SceneFile, script, null);
const who = (s: ReturnType<typeof scene>, t: number) => Object.fromEntries(momentOf(s, t).marks.map((n) => [n.group, n.page ?? "real"]));

test("Who is on a page is seen only on it, and only while it is open", () => {
  const s = scene([{}]);
  assert.deepEqual(who(s, 1), { real: "real" });
  assert.deepEqual(who(s, 6), { real: "real", plan: { page: 1, land: 0 } });
  assert.deepEqual(who(s, 10), { real: "real" });
});

test("A story that turns out to be doubtful stands there as real until the page takes it, and does not come back", () => {
  const s = scene([{ takes: true }]);
  assert.equal(who(s, 1).plan, "real");
  const { page: on, land } = who(s, 2.3).plan as { page: number; land: number };
  assert.ok(on > 0 && on < 1 && land > 0 && land < 1);
  assert.deepEqual(who(s, 6).plan, { page: 1, land: 0 });
  assert.equal((who(s, 9.5).plan as { land: number }).land, 0);
  assert.equal(who(s, 11).plan, undefined);
});

test("A page along a line opens from its first place on, and closes as a whole", () => {
  const told = { at: Number, place: (p: unknown) => p as [number, number] };
  const x = { ...P, from: "0", to: "20", on: [[0, 0], [100, 0], [100, 100]] as [number, number][], opens: 10 };
  assert.deepEqual(page.now(x, 5, told, 0)!.line, [[0, 0], [100, 0]]);
  assert.deepEqual(page.now(x, 7.5, told, 0)!.line.at(-1), [100, 50]);
  assert.deepEqual(page.now(x, 19, told, 0)!.line, x.on);
  assert.ok(page.now(x, 19, told, 0)!.open < 1);
  assert.deepEqual(upTo([[3, 4]], 0.5), [[3, 4]]);
});

test("Refused: a page without a reason, two at once, a banner on it, somebody on it who falls, or too little time", () => {
  assert.throws(() => scene([{ why: " " }]), /whose plan/);
  assert.throws(() => scene([{ groups: ["nobody"] }]), /no group "nobody"/);
  assert.throws(() => scene([{}, { from: "a +9", to: "a +15" }]), /one page at a time/);
  assert.doesNotThrow(() => scene([{}, { from: "a +10", to: "a +15" }]));
  assert.throws(() => scene([{ to: "a +4" }]), /longer to open/);
  assert.throws(() => scene([{}], [group("real", 0), group("plan", 0, { side: "carthage", men: [{ at: "a", foot: 5000, assume: "test" }], leader: { person: "hannibal" } })]), /banner/);
  assert.throws(() => scene([{}], undefined, { falls: [{ at: "a +5", group: "plan", mark: 0 }] }), /fights, falls or makes camp/);
});

test("Who is on a page may stand where somebody real stands; two real units may not", () => {
  const land: Footing = { height: () => 0, shore: () => 1000 };
  const ground = { drawn: { cell: 20, wet: () => false, sea: () => false, riverCell: () => false, banks: true, river: () => null, km2Min: 1, slope: () => 0, fine: false }, on: land };
  const others = (s: ReturnType<typeof scene>) => faultsAt(s, ground, 6).filter((f) => f.what === "others").length;
  assert.equal(others(scene([{}])), 0);
  assert.ok(others(scene([], [group("real", 0), group("plan", 0)])) > 0);
});
