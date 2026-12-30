/**
 * A people on the move, its ring of wagons and a series' own colours: the train goes the way it came and turns wagon after wagon,
 * the wagons keep attackers out until they are stormed, and the same second gives the same picture.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ringReach } from "../src/kits/wagon-ring/index.ts";
import { type Battle, fighters, LENGTH } from "../src/scene/battle.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { manOf, planAt } from "../src/scene/blocks.ts";
import { type Group, resolve, type SceneFile, type Script } from "../src/scene/model.ts";

const ROOT = join(import.meta.dirname, "..");
const flat: Footing = { height: () => 0, shore: () => 3000 };
const script = { title: "T", language: "de", beats: [{ id: "a", text: Array(120).fill("wort").join(" "), see: "…", without_fact: "label" }] } as unknown as Script;
const scene = (groups: unknown[], battles: unknown[] = []) =>
  resolve({ format: 1, title: "T", script: "t", stage: "s", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "…" }, camera: [{ at: "a", look: [0, 0], width_km: 4 }], moods: [], texts: [], falls: [], flashes: [], arrows: [], groups, battles } as unknown as SceneFile, script, null);
const at = (t: string, x: number, y: number, seconds = 0) => ({ at: t, seconds, line: [[x, y], [x, y]], ease: "linear", alpha: 1, facing: 270 });
const trek = (more: Partial<Group> = {}) => ({ id: "zug", element: "trek", side: "gauls", count: 1, basis: "invented", keys: [at("a", 1000, 0), at("a", -1000, 0, 20), at("a +20", -1000, -600, 6), at("a +26", 1000, -600, 20)], ...more });
const wagons = (s: ReturnType<typeof scene>, t: number) => planAt(s, flat, t).camps.parts.filter((p) => p.shape === "wheel");

test("Trek: the head turns first, the wagons follow on its way, and it draws the same again", () => {
  const s = scene([trek()]);
  const early = planAt(s, flat, 26).blocks;
  // The head goes back already, the rear still comes.
  assert.ok(early.some((b) => b.y < -400) && early.some((b) => b.y > -200));
  const late = wagons(s, 45);
  assert.ok(late.length > 0 && late.every((p) => p.y < -400), "all have come round");
  // Nobody spins or jumps: between two frames nobody goes further than a few steps.
  for (let t = 18; t < 30; t += 0.5) {
    const [a, b] = [planAt(s, flat, t).blocks, planAt(s, flat, t + 0.1).blocks];
    a.forEach((p, i) => assert.ok(Math.hypot(p.x - b[i]!.x, p.y - b[i]!.y) < 60, `${t}: ${i}`));
  }
  assert.deepEqual(planAt(scene([trek()]), flat, 26).camps.parts, planAt(s, flat, 26).camps.parts);
});

test("Trek: beside water it closes up, a slow train keeps its whole length, and people on foot have no wagons", () => {
  const shore: Footing = { height: () => 0, shore: (_, y) => y + 60 };
  const spread = (on: Footing) => Math.min(...planAt(scene([trek({ keys: [at("a", 1000, 0), at("a", -1000, 0, 40)] as Group["keys"] })]), on, 30).blocks.map((b) => b.y));
  assert.ok(spread(flat) < -60 && spread(shore) > -60, "nobody walks in the water");
  assert.equal(wagons(scene([trek({ element: "people" })]), 10).length, 0);
  const kinds = new Set(planAt(scene([trek()]), flat, 5).blocks.map((b) => b.act!.folk ?? "armed"));
  assert.deepEqual([...kinds].sort(), ["armed", "child", "man", "woman"]);
});

const ring = (more = {}) => ({ id: "burg", element: "wagon-ring", side: "gauls", count: 1, basis: "invented", keys: [{ ...at("a", 0, 0), facing: 270 }], ...more });
const R = ringReach() * manOf(LENGTH);
const fight = (walls?: Battle["walls"], version: number | undefined = 1) => ({
  id: "b", from: "a", at: [0, 0], ahead: 270, ...(version ? { version } : {}), assume: "test", ...(walls ? { walls } : {}),
  units: [{ id: "in", group: "g", blocks: 18, files: 6, at: [0, R - 60], facing: 0 }, { id: "out", group: "r", blocks: 18, files: 6, at: [0, R + 500], facing: 180 }],
  steps: [{ at: "a +1", do: "attack", units: ["out"], on: ["in"], pace: "charge" }, { at: "a +30", do: "give", units: ["in"], lengths: 6, until: "a +45" }],
});
const foot = (id: string, side: string, x: number) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", keys: [at("a", x, 0)] });
const besieged = (walls?: Battle["walls"], version?: number) => scene([ring(), foot("g", "gauls", 0), foot("r", "rome", -1500)], [fight(walls, version)]);

test("Ring of wagons: nobody gets in while it holds, and they fight across it; once stormed they pour in and wagons lie broken", () => {
  const s = besieged([{ group: "burg", until: "a +28" }]);
  const foes = (t: number) => fighters(s, t).filter((q) => q.unit.side === "rome").map((q) => Math.hypot(q.x, q.y));
  for (let t = 0; t < 28; t += 1) assert.ok(Math.min(...foes(t)) > R + 0.85 * LENGTH, `inside at ${t}`);
  const mine = fighters(s, 24).filter((q) => q.unit.side === "gauls");
  assert.ok(mine.every((q) => Math.hypot(q.x, q.y) < R));
  assert.ok(mine[0]!.war > 0.9 && Math.min(...foes(24)) < R + 1.3 * LENGTH, "they stand at the wagons and fight");
  assert.ok(foes(50).filter((d) => d < R - LENGTH).length > 9, "stormed");
  const broken = (t: number) => planAt(s, flat, t).camps.parts.filter((p) => p.shape === "wheel" && p.up).length;
  assert.deepEqual([broken(27), broken(50) > 0], [0, true]);
  // Without a wall the same fight goes through the wagons at once, as every battle before it.
  assert.ok(Math.min(...fighters(besieged(), 24).filter((q) => q.unit.side === "rome").map((q) => Math.hypot(q.x, q.y))) < R + 0.6 * LENGTH);
});

test("Ring of wagons: they drive together while it gathers; what cannot be is refused", () => {
  const s = scene([ring({ gathers: { from: "a +1", to: "a +11" } })]);
  assert.deepEqual([wagons(s, 0.5).length, wagons(s, 5).length > 20, wagons(s, 12).length], [0, true, 96]);
  assert.throws(() => scene([{ ...foot("r", "rome", 0), gathers: { from: "a", to: "a +3" } }]), /only a wagon-ring gathers/);
  assert.throws(() => besieged([{ group: "g" }]), /a wall is a group of one wagon-ring/);
  assert.throws(() => besieged([{ group: "burg" }], 0), /needs a battle with a version/);
  assert.throws(() => besieged([{ group: "burg", until: "a" }]), /stormed while the battle lasts/);
});

test("Sides of a series: the settings of Caesar's give its peoples colours, a stripe and leaders of their own; Hannibal's stay as the style has them", () => {
  const ask = (root?: string) =>
    JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", `const s = await import(${JSON.stringify(new URL("../src/scene/settings.ts", import.meta.url).href)}); const { COMMANDERS } = await import(${JSON.stringify(new URL("../src/kits/banner/index.ts", import.meta.url).href)}); console.log(JSON.stringify({ sides: s.OWNERS, colours: s.COLOURS, leaders: COMMANDERS }))`], { encoding: "utf8", env: { ...process.env, HANNIBAL_ROOT: root ?? "" }, stdio: ["ignore", "pipe", "ignore"] }));
  const style = JSON.parse(readFileSync(join(ROOT, "data", "block-style.json"), "utf8"));
  assert.deepEqual(ask().colours, style.sides);
  const c = ask(join(ROOT, "series", "caesar"));
  assert.deepEqual(c.sides, ["rome", "helvetii", "aedui", "gauls", "germans"]);
  assert.notEqual(c.colours.germans.top, c.colours.gauls.top);
  assert.deepEqual([c.colours.helvetii.top, c.colours.helvetii.stripe, c.colours.aedui.top, c.colours.aedui.stripe], [style.sides.gauls.top, undefined, style.sides.gauls.top, style.sides.rome.top]);
  for (const [who, l] of Object.entries<{ side: string }>(c.leaders)) {
    assert.ok(c.sides.includes(l.side), who);
    assert.ok(existsSync(join(ROOT, "data", "portraits", `${who}-banner.webp`)), `${who} has no cloth: python3 scratch/blocks/portrait.py --series caesar ${who}`);
    assert.ok(existsSync(join(ROOT, "series", "caesar", "content", "entities", `${who}.json`)), `${who} is no entity`);
  }
});
