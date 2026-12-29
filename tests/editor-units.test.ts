/**
 * The editor's second step (#456, #457): taking hold of a unit of a fight, its way, its shape and its times. The pure
 * parts first; the last test pulls the handles, a way and a bar in Chrome.
 */
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { type Battle, battleFilms, filmOf, filmsMissing, keepFilm, type Runs } from "../src/scene/battle.ts";
import { battleDeeds } from "../src/scene/deeds.ts";
import { resolve, type SceneFile, timeOf } from "../src/scene/model.ts";
import { battleProblems } from "../src/scene/battle.ts";
import { blocksOf, crowded, marchesOf, marchOf, passes, sizeOf, sourceOf, standing } from "../src/scene/unit-hand.ts";
import { handEditProblems } from "../src/studio/evidence.ts";
import { german, known } from "../src/studio/german.ts";
import { Studio } from "../src/studio/journal.ts";
import type { Op } from "../src/studio/ops.ts";
import { startStudio } from "../src/studio/serve.ts";
import { aloneOps, endOps, giveOps, marchOps, moveOps, removeOps, shiftOps, splitWay, timeOps, turnOps, unitField, wayOps } from "../src/studio/unit-ops.ts";
import { together } from "../src/web/editor-deeds.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const stand = (id: string, side: string, y: number) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", assume: "invented", keys: [{ at: "eins", points: [[0, y]], alpha: 1 }] });
/** Ahead is east: a unit's own right is south. Two of the Gauls march together, one of them is met by the Romans. */
const file = {
  ...sceneFile,
  title: "Gefecht",
  camera: [{ at: "eins", look: [0, 0], width_km: 4.5 }],
  places: {},
  groups: [stand("nord", "gauls", 300), stand("sued", "rome", -300)],
  battles: [{
    id: "treffen", from: "eins", at: [0, 0], ahead: 90, version: 1, assume: "all of it is invented",
    units: [
      { id: "a", group: "nord", blocks: 9, files: 3, at: [-500, 0] },
      { id: "b", group: "nord", blocks: 9, files: 3, at: [-300, 0] },
      { id: "r", group: "sued", blocks: 9, files: 3, at: [500, 60], facing: 180 },
      { id: "s", group: "sued", blocks: 9, files: 3, at: [500, -60], facing: 0 },
    ],
    steps: [{ at: "eins +1", units: ["a", "b"], do: "march", to: [[-400, 60], [-300, 110]] }],
    meet: [{ units: ["s"], on: ["r"], contact: "zwei" }],
    ends: [{ units: ["r"], at: "zwei +3", how: "withdraw", why: "invented" }],
  }],
} as unknown as SceneFile;
const scene = (f: SceneFile = file) => resolve(f, script, null);
const near = (p: readonly number[], q: readonly number[], by: number) => assert.ok(Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!) < by, `${JSON.stringify(p)} is not near ${JSON.stringify(q)}`);

/** The invented project with the fight, and the owner's hand on it. */
function project() {
  const dir = inventedProject(made);
  const path = join(dir, "content", "scenes", "f.json");
  writeFileSync(path, JSON.stringify(file));
  for (const other of ["elsewhere", "broken"]) rmSync(join(dir, "content", "scenes", `${other}.json`));
  const now = () => JSON.parse(readFileSync(path, "utf8")) as SceneFile;
  return { dir, now, fight: (): Battle => now().battles![0]!, studio: new Studio(dir) };
}

test("Standing: a unit is where its start or its march put it; in the fight it has no handle, and the last second for one is named", () => {
  const s = scene();
  const a = standing(s, 0, "a", 0.5)!;
  assert.deepEqual([a.anchor, a.files, a.blocks, a.piece], [{ kind: "start" }, 3, 9, "block.gauls"]);
  // 500 m to the left of a battle that looks east is north.
  near(a.at, [0, 500], 3);
  assert.ok(Math.abs(a.h) < 0.02, "it looks east");
  assert.equal(standing(s, 0, "a", 2)!.anchor, null, "it is on its way");
  assert.equal(standing(s, 0, "s", 1)!.anchor?.kind, "start");
  const fighting = standing(s, 0, "s", 5.5)!;
  assert.equal(fighting.anchor, null);
  assert.equal(standing(s, 0, "s", fighting.last!)!.anchor?.kind, "start");
  // The ghost has the unit's blocks, as wide as the unit is.
  const { wide } = sizeOf(a);
  const corners = blocksOf(a).flat().map((p) => p[1]);
  assert.equal(blocksOf(a).length, 9);
  assert.ok(Math.max(...corners) - Math.min(...corners) <= wide && Math.max(...corners) - Math.min(...corners) > 0.8 * wide);
});

test("Marches and sources: a way has the places of the file; each deed names the line it follows from", () => {
  const s = scene();
  const m = marchesOf(s, 0, "a")[0]!;
  assert.deepEqual([m.step, m.units, m.from, m.points.length], [0, ["a", "b"], 1, 3]);
  near(m.points.at(-1)!, [110, 300], 0.1);
  assert.ok(m.to > m.from + 1);
  assert.ok(passes(s, 0, m, m.points[1]!) > m.from);
  const deeds = (id: string) => battleDeeds(s, 0).get(id)!;
  assert.deepEqual([sourceOf(s, 0, "a", deeds("a").find((d) => d.do === "march")!)].map((q) => [q.target, q.units, q.start!.field]), [["battles/0/steps/0", ["a", "b"], "at"]]);
  const fight = sourceOf(s, 0, "r", deeds("r").find((d) => d.do === "fight")!);
  assert.deepEqual([fight.target, fight.start!.field, fight.end!.target], ["battles/0/meet/0", "contact", "battles/0/ends/0"]);
  assert.equal(sourceOf(s, 0, "a", { do: "stand", from: 0, to: 1 }).target, null);
});

test("Every pull is one step: it moves, turns, widens, sends off and retimes; it locks what it changed, and one undo takes it back", () => {
  const { studio, fight, now } = project();
  const before = fight();
  const step = (make: () => Op[]) => {
    const was = fight();
    studio.apply(make(), "owner", { note: "invented" });
    const is = fight();
    studio.undo();
    assert.deepEqual(fight(), was, "one undo brings back the fight as it was");
    studio.redo();
    return is;
  };
  const s = () => scene(now());
  assert.deepEqual(step(() => moveOps("f", 0, "a", standing(s(), 0, "a", 0.5)!, [30, 10])).units[0], { ...before.units[0], at: [-510, 30], locked: true });
  // A quarter turn clockwise: from east to south.
  assert.equal(step(() => turnOps(s(), "f", 0, "a", standing(s(), 0, "a", 0.5)!, Math.PI / 2)).units[0]!.facing, 90);
  assert.equal(step(() => unitField("f", 0, "a", "files", 5)).units[0]!.files, 5);
  assert.equal(step(() => unitField("f", 0, "b", "piece", "block.slingers")).units[1]!.piece, "block.slingers");
  // A new march stands in time order among the steps; its places are metres of the battle.
  const sent = step(() => marchOps(s(), "f", 0, ["s"], 0.5, [[-100, -500]]));
  assert.deepEqual(sent.steps.map((q) => [q.units, (q as { to: unknown }).to, q.locked]), [[["s"], [[500, -100]], true], [["a", "b"], [[-400, 60], [-300, 110]], undefined]]);
  const joint = marchOf(s(), 0, 1)!;
  assert.deepEqual((step(() => wayOps(s(), "f", 0, 1, [...joint.points.slice(1), [200, 200]])).steps[1] as { to: unknown[] }).to, [[-400, 60], [-300, 110], [-200, 200]]);
  // From the second place on another way: two marches, one after the other.
  const split = step(() => splitWay(s(), "f", 0, marchOf(s(), 0, 1)!, 2, 3, "file")).steps.slice(1) as { to: unknown[]; bends?: string; units: string[] }[];
  assert.deepEqual(split.map((q) => [q.units, q.to.length, q.bends]), [[["a", "b"], 2, undefined], [["a", "b"], 1, "file"]]);
  const from = () => sourceOf(s(), 0, "a", battleDeeds(s(), 0).get("a")!.find((d) => d.do === "march")!);
  assert.equal(timeOf(step(() => shiftOps("f", from(), 0.4)).steps[1]!.at, s().beats), 1.4);
  assert.equal(timeOf(step(() => timeOps(s(), "f", from().start!, 0.9)).steps[1]!.at, s().beats), 0.9);
  assert.deepEqual(step(() => aloneOps(fight(), "f", 0, from(), "a")).steps.slice(1, 3).map((q) => q.units), [["b"], ["a"]]);
  assert.equal(step(() => removeOps(fight(), "f", 0, from())).steps.length, 3);
  // Who breaks: an earlier word on the same unit goes.
  assert.deepEqual(step(() => endOps(s(), "f", 0, ["r"], 6, "flee", "erfunden")).ends!.map((e) => [e.units, e.how, e.why]), [[["r"], "flee", "erfunden"]]);
  assert.equal(step(() => giveOps(s(), "f", 0, ["r"], 5, 2, "erfunden")).steps.at(-1)!.do, "give");
  // The agent leaves alone what the hand set.
  assert.throws(() => studio.apply([{ op: "set", scene: "f", target: "battles/0/units/a", field: "files", value: 3 }], "agent"), /locked by the owner/);
});

test("A meeting taken away takes its end along; a whole fight is moved and retimed with everything in it", () => {
  const { studio, fight, now } = project();
  studio.apply([{ op: "retime", scene: "f", target: "battles/0", by: 0.3 }, { op: "move", scene: "f", target: "battles/0", by: [100, 50] }], "owner");
  const s = scene(now());
  assert.deepEqual([fight().at, ...[fight().from, fight().steps[0]!.at, fight().meet![0]!.contact, fight().ends![0]!.at].map((w) => Math.round(timeOf(w, s.beats) * 10) / 10)], [[100, 50], 0.3, 1.3, 3.8, 6.8]);
  studio.apply(removeOps(fight(), "f", 0, sourceOf(s, 0, "r", battleDeeds(s, 0).get("r")!.find((d) => d.do === "fight")!)), "owner");
  assert.deepEqual([fight().meet ?? [], fight().ends], [[], undefined]);
});

test("Several units are named by their line, not one by one", () => {
  const of = (...n: number[]) => n.map((i) => `Fußvolk der Volker, ${i}. von 3`);
  assert.equal(together(of(2, 1, 3)), "Fußvolk der Volker, alle 3");
  assert.equal(together([...of(3, 1), "Lager der Volker"]), "Fußvolk der Volker, 1. und 3. von 3; Lager der Volker");
});

test("Checks: who gives way or breaks by hand says why; units that stand in one another are named; the owner reads both in German", () => {
  const f = structuredClone(file);
  const b = f.battles![0]!;
  assert.deepEqual([handEditProblems(f), crowded(scene(f))], [[], []]);
  b.ends = [{ ...b.ends![0]!, locked: true }];
  delete b.ends[0]!.why;
  b.units[1]!.at = [-460, 0];
  const said = [...handEditProblems(f), ...crowded(scene(f)), ...battleProblems(scene(f))];
  assert.match(said[0]!, /^battles\/0: r at "zwei \+3" \(ends\) set by hand; say in one line why/);
  assert.match(said[1]!, /^battle treffen: a and b stand in one another/);
  for (const x of said) assert.notEqual(known(x), null, `no German for: ${x}`);
  assert.match(german(said[1]!), /a und b stehen ineinander/);
});

test("A film worked out beside the page is the same one, and a reason or a lock does not ask for a new one", () => {
  const f = structuredClone(file);
  f.battles![0]!.units[0]!.at = [-505, 3];
  const s = scene(f);
  assert.deepEqual(filmsMissing(s), [0]);
  const beside = filmOf(structuredClone(s), 0);
  keepFilm(s, 0, structuredClone(beside));
  assert.deepEqual(filmsMissing(s), []);
  assert.deepEqual(battleFilms(s)[0]!.frames.at(-1), filmOf(s, 0).frames.at(-1));
  const g = structuredClone(f);
  Object.assign(g.battles![0]!.units[0]!, { locked: true });
  Object.assign(g.battles![0]!.ends![0]!, { why: "another" });
  assert.deepEqual(filmsMissing(scene(g)), []);
  g.battles![0]!.units[0]!.files = 4;
  assert.deepEqual(filmsMissing(scene(g)), [0]);
});

test("A changed fight goes on from what was worked out before, and is the same to the last bit as worked out alone", () => {
  const runs: Runs = [];
  const change = (what: string, f: (b: Battle) => void) => {
    const g = structuredClone(file);
    f(g.battles![0]!);
    const s = scene(g);
    const [kept, alone] = [filmOf(s, 0, runs), filmOf(s, 0)];
    // Men read from the finished film whom their unit met, when it broke and when they fell (#539).
    const bare = (x: ReturnType<typeof filmOf>) => ({ ...x, men: x.men.map((m) => [m.id, m.born, m.died, m.flees, m.u.id, m.u.met, m.u.broke]) });
    assert.deepEqual(bare(kept), bare(alone), what);
  };
  change("as it is", () => {});
  const went = () => runs.at(-1)!.states.at(-1)!;
  const kept = went();
  const first = new Set(runs.flatMap((r) => r.states));
  change("a later end", (b) => (b.ends![0]!.at = "zwei +3.4"));
  assert.ok(runs.at(-1)!.states.some((x) => first.has(x)), "it did not begin again from the start");
  change("another march", (b) => b.steps.push({ at: "eins +2", units: ["a"], do: "march", to: [[-450, 200]] }));
  change("nobody breaks any more", (b) => (b.ends = []));
  change("the same as at first", () => {});
  assert.equal(went().k, kept.k);
  change("another unit", (b) => (b.units[0]!.files = 4));
  change("fewer fall", (b) => (b.losses = { r: 1 }));
  change("another version", (b) => (b.version = 2));
});

test("Units in Chrome: pulled, turned, widened, sent on a way with a bend, a bar moved, each one step to undo", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const { dir, fight, now } = project();
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  const p = await drive(`${url}?scene=f`, { made, servers });
  type At = { x: number; y: number };
  const middle = (of: string) => p.until(of, () => p.value<At | null>(`(() => { const r = document.querySelector(${JSON.stringify(of)})?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`));
  const block = (unit: string) => p.value<At>(`(() => { const q = studio.at("battles/0/units/${unit}"), c = document.querySelector("#stage canvas"), r = c.getBoundingClientRect(), k = r.width / c.width; return { x: r.x + q[4].x * k, y: r.y + q[4].y * k }; })()`);
  const pull = async (from: At, dx: number, dy: number, look?: () => Promise<void>) => {
    await p.mouse("mousePressed", from.x, from.y);
    for (const k of [0.4, 0.8, 1]) await p.mouse("mouseMoved", from.x + dx * k, from.y + dy * k, { buttons: 1 });
    await look?.();
    await p.mouse("mouseReleased", from.x + dx, from.y + dy);
  };
  /** The next picture, with its handles: until then the ones of the picture before still stand there. */
  const drawn = () => p.value("new Promise((ok) => requestAnimationFrame(() => ok(true)))");
  /** The change is in the file, and the page shows it. */
  const seen = async (what: string, f: () => boolean) => {
    await p.until(what, async () => f() && (await p.value<boolean>(`JSON.stringify(studio.scene().file.battles) === ${JSON.stringify(JSON.stringify(now().battles))} && !document.querySelector("[data-subject=work]")`)));
    await drawn();
  };
  const choose = async (unit: string) => {
    await p.value(`studio.select("battles/0/units/${unit}")`);
    await drawn();
  };
  const undone = async (steps: number) => {
    await p.key("z", "KeyZ", 90, 2);
    await seen(`undo ${steps}`, () => !JSON.stringify(fight()).includes("locked"));
  };
  try {
    await p.value("(() => { const s = document.querySelector('#film input'); s.value = 0.5; s.dispatchEvent(new Event('input')); })()");
    const a = await block("a");
    await p.mouse("mousePressed", a.x, a.y);
    await p.mouse("mouseReleased", a.x, a.y);
    assert.equal(await p.value("studio.selected()"), "battles/0/units/a");
    await middle("#units-grips .turn");

    await pull(a, 40, 0, async () => {
      assert.match(await p.value<string>("document.querySelector('#units-grips output').textContent"), /m nach Osten/);
      assert.equal(await p.value("document.querySelectorAll('#units .ghost').length"), 9);
    });
    await seen("the unit moved", () => fight().units[0]!.locked === true);
    assert.ok((fight().units[0]!.at as number[])[1]! > 100, JSON.stringify(fight().units[0]!.at));
    await undone(1);

    const turn = await middle("#units-grips .turn");
    const at = await block("a");
    // The handle behind it goes to its right: it looks north then.
    await pull(turn, at.x - turn.x, 60);
    await seen("the unit turned", () => fight().units[0]!.locked === true);
    assert.ok(Math.abs(fight().units[0]!.facing! - 270) < 25, String(fight().units[0]!.facing));
    await undone(2);

    await pull(await middle("#units-grips .wide"), 0, -40);
    await seen("the front wider", () => fight().units[0]!.files > 3);
    await undone(3);

    // Its march with the other one is there to be pulled: a place between two others makes a bend.
    await pull(await middle("#units-grips .end"), 60, 0);
    await seen("the end of the way moved", () => (fight().steps[0] as { to: number[][] }).to[1]![1]! > 150);
    assert.equal((fight().steps[0] as { to: number[][] }).to.length, 2);
    await undone(4);

    // s has none: the arrow gives it one.
    await choose("s");
    await pull(await middle("#units-grips .go"), 60, 30, async () => assert.match(await p.value<string>("document.querySelector('#units-grips output').textContent"), /m · kommt etwa 0:/));
    await seen("the new march", () => fight().steps.length === 2 && fight().steps[0]!.units[0] === "s");
    await undone(5);

    // The bar of the march, pulled to the right: later, for both.
    await choose("a");
    const bar = await middle("[data-track='battles/0/units/a'] .deed.march");
    await pull(bar, 30, 0);
    await seen("the march later", () => timeOf(fight().steps[0]!.at, scene(now()).beats) > 1.05);
    // The first click after a pull counts, also on a bar that cannot be pulled.
    const other = await middle("[data-track='battles/0/units/s'] .deed.stand");
    await p.mouse("mousePressed", other.x, other.y);
    await p.mouse("mouseReleased", other.x, other.y);
    assert.equal(await p.value("studio.selected()"), "battles/0/units/s");
    await choose("a");
    await undone(6);

    // How it takes the bends, from the menu.
    await p.value("(() => { const s = document.querySelector('#film input'); s.value = 1.5; s.dispatchEvent(new Event('input')); })()");
    await p.until("the menu", () => p.value<boolean>("(() => { const s = [...document.querySelectorAll('#inspector select')].find((x) => /Kurve/.test(x.title)); if (!s) return false; s.value = 'file'; s.dispatchEvent(new Event('change')); return true; })()"));
    await seen("the bends", () => (fight().steps[0] as { bends?: string }).bends === "file");

    // Fleeing asks for a reason first.
    await p.value("(() => { studio.select('battles/0/units/r'); const s = document.querySelector('#film input'); s.value = 5; s.dispatchEvent(new Event('input')); })()");
    await p.until("the button", () => p.value<boolean>("(() => { const b = [...document.querySelectorAll('#inspector button')].find((x) => x.textContent === 'Fliehen'); b?.click(); return !!b; })()"));
    await p.value("(() => { document.querySelector('#why input').value = 'erfunden'; document.querySelector('#why button').click(); })()");
    await seen("the flight", () => fight().ends![0]!.how === "flee" && fight().ends![0]!.why === "erfunden");
  } finally {
    p.close();
  }
});
