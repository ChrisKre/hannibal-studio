/**
 * Armies of the campaign map in the editor (#246): their halts and ways, the pulls and choices as operations. The pure
 * parts first; the last test clicks a man, pulls the army and its way and sends it off in Chrome.
 */
import assert from "node:assert/strict";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { armyAt, arrival, bodyOf, haltsOf, helped, newHelp, tooFast, type Way, waysOf } from "../src/scene/army-hand.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { momentOf, type Pair, resolve, type SceneFile, timeOf } from "../src/scene/model.ts";
import { bendOps, canDrop, dropOps, haltOps, orderOps, placeOps, riverOps, sendOps, showOps, straightOps, whenOps } from "../src/studio/army-ops.ts";
import { handEditProblems } from "../src/studio/evidence.ts";
import { known } from "../src/studio/german.ts";
import { objects } from "../src/studio/inspect.ts";
import { Studio } from "../src/studio/journal.ts";
import type { Op } from "../src/studio/ops.ts";
import { startStudio } from "../src/studio/serve.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const spot = (x: number, y: number) => [[x, y], [x, y]];
/** 14 seconds of words and more: it stands, marches by an intention, stands, and moves on by a hand key. */
const long = { ...script, beats: [{ ...script.beats[0]!, id: "eins", text: Array(40).fill("Wort").join(" ") }] };
const file = {
  ...sceneFile, stage: "campaign", title: "Heer", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 1000 }], places: {}, texts: [], troops: [{ at: "eins", look: "men" }],
  groups: [{
    id: "heer", element: "counter.column", side: "carthage", count: 1, basis: "invented", facts: ["ein-fakt"], leader: { person: "hannibal" },
    men: [{ at: "eins", foot: 20000, horse: 4000, assume: "invented" }],
    keys: [{ at: "eins", line: spot(-200000, 0), alpha: 1 }, { at: "eins +12", seconds: 4, line: spot(100000, 90000) }],
  }],
  intents: [{ id: "hin", do: "march", group: "heer", from: "eins +3", to: "eins +9", start: [-200000, 0], via: [[-100000, 50000], [0, 0]], fade: 0, facts: ["ein-fakt"] }],
} as unknown as SceneFile;
const scene = (f: SceneFile = file) => resolve(f, long, null);
const flat: Footing = { map: true, height: () => 0, shore: () => 12800 };
const near = (p: readonly number[], q: readonly number[], by = 1) => assert.ok(Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!) < by, `${JSON.stringify(p)} is not near ${JSON.stringify(q)}`);
const mark = (f: SceneFile, t: number): Pair => ((m) => [m.x, m.y] as Pair)(momentOf(scene(f), t).marks[0]!);

function project(stage = file) {
  const dir = inventedProject(made);
  const path = join(dir, "content", "scenes", "h.json");
  writeFileSync(path, JSON.stringify(stage));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(long));
  for (const other of ["s", "elsewhere", "broken"]) rmSync(join(dir, "content", "scenes", `${other}.json`));
  const now = () => JSON.parse(readFileSync(path, "utf8")) as SceneFile;
  const studio = new Studio(dir);
  return { dir, now, studio, apply: (ops: Op[]) => studio.apply(ops, "owner") };
}

test("An army's halts and ways: from an intention and from a hand key, each with its lines of the file", () => {
  const s = scene();
  const [a, b] = waysOf(s, "heer") as [Way, Way];
  assert.deepEqual([a.target, a.from, a.to, a.points.length], ["intents/hin", 3, 9, 3]);
  assert.deepEqual([b.target, b.from, b.to, b.points], ["groups/heer/keys/1", 12, 16, [[0, 0], [100000, 90000]]]);
  assert.deepEqual(haltsOf(s, "heer").map((h) => [h.from, h.refs.map((r) => r.target)]), [[0, ["groups/heer/keys/0", "intents/hin/start"]], [9, ["intents/hin/via/1"]], [16, ["groups/heer/keys/1"]]]);
  assert.ok(armyAt(s, "heer", 1)!.halt, "it halts");
  assert.equal(armyAt(s, "heer", 5)!.way, a, "it is on its way");
  assert.equal(armyAt(s, "heer", 10)!.shown, a, "the way it came by");
  // The list and the timeline know only the keys that stand in the file.
  const o = objects(s).find((x) => x.target === "groups/heer")!;
  assert.deepEqual(o.times.map((w) => [w.field, w.second]), [["keys/0", 0], ["keys/1", 12]]);
  assert.deepEqual(o.deeds, [{ do: "march", from: 3, to: 9 }, { do: "march", from: 12, to: 16 }]);
});

test("An army in the picture: its men with their commander, without those who left", () => {
  const f = structuredClone(file) as SceneFile;
  f.groups[0]!.men!.push({ at: "eins +0.5", seconds: 0.5, foot: 10000, horse: 4000, assume: "invented", leave: [{ foot: 10000, to: [-250000, 100000], stay: true, why: "invented" }] } as never);
  const b = bodyOf(scene(f), "heer", 11, 1e6, flat)!;
  assert.equal(b.leader?.person, "hannibal");
  assert.deepEqual([b.men.length > 25, b.others.length > 15], [true, true]);
  assert.ok(b.men.every((p) => p[0] < 60000));
});

test("Pulls: a halt takes along what meets there, a place moves alone, a way gets a bend and loses it", () => {
  const p = project();
  const s = () => scene(p.now());
  p.apply(haltOps("h", haltsOf(s(), "heer")[0]!, [10000, 20000]));
  near(mark(p.now(), 1), [-190000, 20000]);
  assert.deepEqual(p.now().intents![0]!.start, [-190000, 20000]);
  assert.equal(p.now().intents![0]!.locked, true, "the owner's hand is locked");
  near(mark(p.now(), 10), [0, 0]);
  p.apply(placeOps(s(), "h", "heer", waysOf(s(), "heer")[0]!, 1, [-90000, 60000]));
  assert.deepEqual(p.now().intents![0]!.via, [[-90000, 60000], [0, 0]]);
  p.apply(bendOps(s(), "h", waysOf(s(), "heer")[0]!, 2, [-40000, 70000], ""));
  assert.deepEqual(p.now().intents![0]!.via, [[-90000, 60000], [-40000, 70000], [0, 0]]);
  p.apply(straightOps(s(), "h", waysOf(s(), "heer")[0]!, 1));
  assert.deepEqual(p.now().intents![0]!.via, [[-40000, 70000], [0, 0]]);
  // A key has no room for a bend: it becomes a march, seen all the time.
  p.apply(bendOps(s(), "h", waysOf(s(), "heer")[1]!, 1, [60000, 0], "erfunden"));
  assert.equal(p.now().groups[0]!.keys.length, 1);
  assert.deepEqual([p.now().intents![1]!.id, p.now().intents![1]!.assume, p.now().intents![1]!.via!.length], ["marsch-1", "erfunden", 2]);
  for (let t = 0.1; t < 19; t += 0.1) assert.ok(momentOf(s(), t).marks[0]!.alpha > 0.99, `seen at ${t}`);
  near(mark(p.now(), 11.9), [0, 0]);
  near(mark(p.now(), 17), [100000, 90000]);
  assert.deepEqual(handEditProblems(p.now()), []);
});

test("A new march sends what sets off later from its end; it is taken out again without a jump", () => {
  const p = project();
  const s = () => scene(p.now());
  const mpu = momentOf(s(), 1).view.mpu;
  const h = haltsOf(s(), "heer")[0]!;
  // 3 seconds until the next march: too far is refused, near is in time.
  assert.equal(arrival(s(), "heer", 0.5, [h.at, [200000, 0]], mpu), null);
  const to: Pair = [-180000, -20000];
  const end = arrival(s(), "heer", 0.5, [h.at, to], mpu)!;
  assert.ok(end > 2 && end <= 3 && !tooFast([h.at, to], end - 0.5, mpu));
  p.apply(sendOps(s(), "h", "heer", h, 0.5, end, to, "erfunden"));
  near(mark(p.now(), 2.999), to);
  assert.deepEqual(p.now().intents!.find((x) => x.id === "hin")!.start, to);
  assert.equal(waysOf(s(), "heer").length, 3);
  const w = waysOf(s(), "heer")[0]!;
  assert.ok(canDrop(s(), "heer", w));
  p.apply(dropOps(s(), "h", "heer", w));
  near(mark(p.now(), 2.9), [-200000, 0]);
  assert.deepEqual(p.now().intents!.map((x) => [x.id, x.start]), [["hin", [-200000, 0]]]);
});

test("Room: what the placing rule does for an army is known before a change is written; a second alone is nothing new", () => {
  const p = project();
  const coast: Footing = { ...flat, shore: (x) => Math.max(-12800, Math.min(12800, 60000 - x)) };
  const was = helped(scene(p.now()), "heer", coast);
  assert.deepEqual(was.map((q) => q.what), ["moved"], "its last halt lies in the sea");
  p.apply(haltOps("h", haltsOf(scene(p.now()), "heer")[2]!, [30000, 0]));
  assert.deepEqual(newHelp(was, helped(scene(p.now()), "heer", coast)).map((q) => [q.what, q.t]), [["moved", 16]]);
  p.apply(haltOps("h", haltsOf(scene(p.now()), "heer")[2]!, [700000, 0]));
  assert.equal(newHelp(was, helped(scene(p.now()), "heer", coast))[0]!.what, "none");
  assert.deepEqual(newHelp(was, was.map((q) => ({ ...q, t: q.t + 1 }))), []);
  assert.deepEqual(helped(scene(), "heer", { ...coast, map: false }), [], "only on the campaign map");
});

test("Times stay between what comes before and after; rivers on the way are written down once", () => {
  const p = project();
  const s = () => scene(p.now());
  const at = () => waysOf(s(), "heer").map((w) => [w.from, w.to].map((v) => Math.round(v * 10) / 10));
  p.apply(whenOps(s(), "h", "heer", waysOf(s(), "heer")[0]!, 4, 10));
  p.apply(whenOps(s(), "h", "heer", waysOf(s(), "heer")[1]!, 13, 18));
  assert.deepEqual(at(), [[4, 10], [13, 18]]);
  p.apply(whenOps(s(), "h", "heer", waysOf(s(), "heer")[0]!, 4, 15));
  assert.deepEqual(at(), [[4, 13], [13, 18]], "not into the next march");
  assert.deepEqual(whenOps(s(), "h", "heer", waysOf(s(), "heer")[0]!, 4, 14), []);
  p.apply(riverOps(s(), "h", "heer", 4, 13));
  assert.deepEqual(p.now().groups[0]!.afloat!.map((a) => [a.from, a.to]), [["eins +4", "eins +13"]]);
  assert.deepEqual(riverOps(s(), "h", "heer", 5, 12), []);
});

test("Order and commander change from a second on; choosing what holds already takes the change away; the agent has the same words", () => {
  const p = project();
  const s = () => scene(p.now());
  const army = () => p.now().groups[0]!;
  p.apply(orderOps(s(), "h", "heer", 5, "closed"));
  p.apply(showOps(s(), "h", "heer", 7, "small"));
  p.apply(showOps(s(), "h", "heer", 2, "hidden"));
  assert.deepEqual([army().orders!.map((k) => [k.at, k.order]), army().leader!.keys!.map((k) => [k.at, k.show])], [[["eins +5", "closed"]], [["eins +2", "hidden"], ["eins +7", "small"]]]);
  assert.deepEqual(orderOps(s(), "h", "heer", 3, "column"), []);
  p.apply(orderOps(s(), "h", "heer", 5.02, "column"));
  assert.deepEqual(army().orders, []);
  p.studio.apply([{ op: "key", scene: "h", target: "groups/heer/orders", key: { at: "eins +8", order: "closed" } }], "agent");
  assert.throws(() => p.studio.apply([{ op: "move", scene: "h", target: "intents/hin/via/0", by: [1, 1] }, { op: "key", scene: "h", target: "groups/heer/leader/keys", key: { at: "eins +2", show: "large" } }], "agent"), /locked by the owner/);
  const bare = { ...file, intents: [{ ...file.intents![0]!, facts: undefined, locked: true }] } as SceneFile;
  const [problem] = handEditProblems(bare);
  assert.match(problem!, /^intents\/hin: changed by hand/);
  assert.ok(known(problem!), "said in German");
});

test("In Chrome: a click on a man takes the army; it, its way and its order are changed by hand", { skip: !hasChrome() && "no Chrome" }, async () => {
  // The invented stage made ten times as wide, so that its cells are the campaign map's: 120 km, and the army a tenth of its way.
  const k = 0.1;
  const small = (p: unknown): unknown => (typeof p === "number" ? p * k : Array.isArray(p) ? p.map(small) : p);
  const f = structuredClone(file) as SceneFile;
  f.camera[0]!.width_km = 100;
  for (const key of f.groups[0]!.keys) key.line = small(key.line) as never;
  for (const x of f.intents!) [x.start, x.via] = [small(x.start) as never, small(x.via) as never];
  const { dir, now } = project(f);
  const map = join(dir, "data", "cache", "map", "campaign");
  cpSync(join(dir, "data", "cache", "map", "test"), map, { recursive: true });
  const larger = (name: string, change: (x: Record<string, never>) => object) => writeFileSync(join(map, name), JSON.stringify(change(JSON.parse(readFileSync(join(map, name), "utf8")))));
  larger("stage.json", (x) => ({ ...x, box: Object.fromEntries(Object.entries(x.box!).map(([side, v]) => [side, 10 * (v as number)])) }));
  larger("rivers.json", (x) => ({ ...x, lines: [] }));
  // High mountains in the north: nobody camps there.
  const { width, height } = JSON.parse(readFileSync(join(map, "stage.json"), "utf8")) as { width: number; height: number };
  const relief = readFileSync(join(map, "relief.bin"));
  for (let i = 0; i < width * Math.floor(0.3 * height); i++) relief[4 * i + 1] = 255;
  writeFileSync(join(map, "relief.bin"), relief);
  cpSync(join(import.meta.dirname, "..", "data", "portraits"), join(dir, "data", "portraits"), { recursive: true });
  const site = await startStudio(dir);
  servers.push(site.server);
  const p = await drive(`${site.url}?scene=h`, { made, servers });
  /** Where something of the page is, in its middle. */
  const middle = (sel: string) => p.until(sel, () => p.value<{ x: number; y: number } | null>(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(sel)})].at(-1)?.getBoundingClientRect(); return r?.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`)) as Promise<{ x: number; y: number }>;
  const army = () => p.value<{ x: number; y: number }>("(() => { const c = document.querySelector('#wrap canvas'); const r = c.getBoundingClientRect(); const q = studio.at('groups/heer')[0]; return { x: r.x + q.x * r.width / c.width, y: r.y + q.y * r.width / c.width }; })()");
  const pull = async (from: { x: number; y: number }, dx: number, dy: number) => {
    await p.mouse("mouseMoved", from.x, from.y);
    await p.mouse("mousePressed", from.x, from.y);
    for (const u of [0.5, 1]) await p.mouse("mouseMoved", from.x + dx * u, from.y + dy * u);
    await p.mouse("mouseReleased", from.x + dx, from.y + dy);
  };
  const seek = (s: number) => p.value(`(() => { const s = document.querySelector('#film input'); s.value = ${s}; s.dispatchEvent(new Event('input')); })()`);
  const press = (what: string) => p.until(what, () => p.value<boolean>(`(() => { const b = [...document.querySelectorAll('#inspector button')].find((x) => x.textContent === ${JSON.stringify(what)}); b?.click(); return !!b; })()`));
  const choose = (title: string, value: string) => p.until(title, () => p.value<boolean>(`(() => { const s = [...document.querySelectorAll('#inspector select')].find((x) => x.title === ${JSON.stringify(title)}); if (!s) return false; s.value = '${value}'; s.dispatchEvent(new Event('change')); return true; })()`));
  /** The file says it, and the page has read it again: a hand waits for that too. */
  const seen = (what: string, f: () => boolean) =>
    p.until(what, async () => {
      const said = (x: SceneFile) => JSON.stringify([x.intents, x.groups[0]!.orders, x.groups[0]!.leader]);
      return f() && said(await p.value("studio.scene().file")) === said(now());
    });
  const via = () => now().intents![0]!.via as number[][];
  try {
    await seek(1);
    // His portrait stands above the place of the army: a click on it takes the army.
    const at = await army();
    await p.mouse("mousePressed", at.x, at.y - 25);
    await p.mouse("mouseReleased", at.x, at.y - 25);
    assert.equal(await p.value("studio.selected()"), "groups/heer");
    await middle("#army-grips .end");

    // Up in the mountains nobody camps: where the men go instead is said before the question, and "Abbrechen" changes nothing.
    const before = JSON.stringify(now());
    const notices = () => p.value<string>("document.querySelector('#notices').innerText");
    // Where the land gets tight depends on the size of the window: farther and farther up, until there is no room for all.
    const beside = async () => /lagern die Männer rund \d+ km neben dem Ort/.test(await notices());
    const asks = () => p.value<boolean>("[...document.querySelectorAll('#inspector button')].some((b) => b.textContent === 'Abbrechen')");
    for (let up = 80; up <= 260; up += 12) {
      await pull({ x: at.x, y: at.y - 25 }, 0, -up);
      await p.until("an answer", async () => (await asks()) || /nichts geändert/.test(await notices()));
      if (await beside()) break;
      if (await asks()) await press("Abbrechen");
      await p.until("the question gone", async () => !(await asks()));
    }
    assert.ok(await beside(), "where the men go");
    await press("Abbrechen");
    await p.until("the word gone", async () => !/lagern/.test(await notices()));
    assert.equal(JSON.stringify(now()), before);

    await pull({ x: at.x, y: at.y - 25 }, 30, 0);
    await press("Die Fakten gelten noch");
    await seen("the army moved", () => (now().intents![0]!.start as number[])[0]! > -19500);
    assert.deepEqual(via(), [[-10000, 5000], [0, 0]], "its way ends where it did");

    // On its way: a place of it, a bend, and the time it arrives.
    await seek(5);
    await pull(await middle("#army-grips button[title*='Doppelklick']"), 0, -20);
    await press("Die Fakten gelten noch");
    await seen("the place moved", () => via()[0]![1]! > 5100);
    await pull(await middle("#army-grips .more"), 0, -20);
    await seen("the bend, without another question", () => via().length === 3);
    await press("+0,5");
    await seen("off later", () => timeOf(now().intents![0]!.from, scene(now()).beats) === 3.5);
    // The checks answer while the bar is held, as they do on a slow computer: the pull is not lost.
    await p.value("(() => { const f = window.fetch; window.fetch = (u, o) => (String(u).startsWith('/checks') ? new Promise((ok) => { window.answer = () => ((window.fetch = f), ok(f(u, o))); }) : f(u, o)); })()");
    await press("+0,5");
    await seen("off later still", () => timeOf(now().intents![0]!.from, scene(now()).beats) === 4);
    await p.until("the checks asked", () => p.value<boolean>("!!window.answer"));
    const last = await middle("[data-track='groups/heer'] .deed .grip.last");
    await p.mouse("mousePressed", last.x, last.y);
    await p.mouse("mouseMoved", last.x + 6, last.y);
    await p.value("window.answer()");
    await p.until("the checks answered", () => p.value<boolean>("!document.querySelector('#side').textContent.includes('laufen …')"));
    await p.mouse("mouseMoved", last.x + 12, last.y);
    await p.mouse("mouseReleased", last.x + 12, last.y);
    await seen("there later", () => waysOf(scene(now()), "heer").at(-1)!.to > 16.02);

    await choose("Wie es geht und lagert", "closed");
    await seen("the order", () => now().groups[0]!.orders?.[0]?.order === "closed");
    await choose("Wie groß er bei seinem Heer steht", "small");
    await seen("the commander", () => now().groups[0]!.leader!.keys?.[0]?.show === "small");

    // From its last halt it is sent off, with a reason; a short way, the film ends soon.
    await seek(17);
    const go = await middle("#army-grips .go");
    const here = await army();
    await pull(go, here.x + 15 - go.x, here.y + 15 - go.y);
    await p.until("the question", () => p.value<boolean>("!!document.querySelector('#why input')"));
    await p.value("(() => { document.querySelector('#why input').value = 'erfunden'; document.querySelector('#why button').click(); })()");
    await seen("the new march", () => now().intents!.length === 2 && now().intents![1]!.assume === "erfunden");
    await seek(18);
    await p.until("the new march at the right", () => p.value<boolean>("document.querySelector('#inspector').innerText.includes('erfunden')"));
    await press("Diesen Marsch löschen");
    await seen("the march gone", () => now().intents!.length === 1);
  } finally {
    p.close();
  }
});
