/**
 * The editor's third step (#539): a way that ends on a foe becomes a fight, and its versions are seen side by side. The
 * pure parts first; the last test does it by hand in Chrome.
 */
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { type Battle, battleFilms } from "../src/scene/battle.ts";
import { battleDeeds } from "../src/scene/deeds.ts";
import { type Foe, foeAt, foesOf, latest, pairsOf, reaches, sideFrom, struck } from "../src/scene/foe-hand.ts";
import { type Pair, resolve, type SceneFile, timeOf } from "../src/scene/model.ts";
import { secondsFor, sizeOf, standing } from "../src/scene/unit-hand.ts";
import { Studio } from "../src/studio/journal.ts";
import { startStudio } from "../src/studio/serve.ts";
import { endOps, marchOps, meetOps, versionOps } from "../src/studio/unit-ops.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const long = { ...script, beats: script.beats.map((b, i) => (i ? b : { ...b, text: Array(90).fill("Wort").join(" ") })) };
const stand = (id: string, side: string, y: number) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", assume: "invented", keys: [{ at: "eins", points: [[0, y]], alpha: 1 }] });
/** Ahead is east, so [right, ahead] is [south, east]. Three Gauls in a line look east; three Romans, 500 m off, look at them. */
const file = {
  ...sceneFile,
  title: "Angriff",
  camera: [{ at: "eins", look: [0, 0], width_km: 4.5 }],
  places: {},
  groups: [stand("nord", "gauls", 300), stand("sued", "rome", -300)],
  battles: [{
    id: "treffen", from: "eins", at: [0, 0], ahead: 90, version: 1, assume: "all of it is invented",
    units: [
      ...["a", "b", "c"].map((id, i) => ({ id, group: "nord", blocks: 9, files: 3, at: [(i - 1) * 200, -250] })),
      ...["r", "s", "t"].map((id, i) => ({ id, group: "sued", blocks: 9, files: 3, at: [(i - 1) * 200, 250], facing: 180 })),
    ],
    steps: [],
  }],
} as unknown as SceneFile;
const scene = (f: SceneFile = file) => resolve(f, long, null);
/** When two units first touch. */
const touch = (s: ReturnType<typeof scene>, a: string, b: string) => Math.min(...battleFilms(s)[0]!.touched.filter((q) => (q.unit === a && q.foe === b) || (q.unit === b && q.foe === a)).map((q) => q.t));
const taken = (s: ReturnType<typeof scene>, ids: string[], t = 0.5) => ids.map((id) => ({ id, on: standing(s, 0, id, t)! }));

function project() {
  const dir = inventedProject(made);
  const path = join(dir, "content", "scenes", "f.json");
  writeFileSync(path, JSON.stringify(file));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(long));
  for (const other of ["elsewhere", "broken"]) rmSync(join(dir, "content", "scenes", `${other}.json`));
  const now = () => JSON.parse(readFileSync(path, "utf8")) as SceneFile;
  return { dir, now, fight: (): Battle => now().battles![0]!, studio: new Studio(dir) };
}

test("A foe is found where he stands, never one's own; from where he is reached decides the side", () => {
  const s = scene();
  const foes = foesOf(s, 0, ["a"], 0.5);
  assert.deepEqual(foes.map((q) => q.id), ["r", "s", "t"]);
  const { on } = foes[1]!;
  const { deep, L } = sizeOf(on);
  assert.equal(foeAt(foes, on.at)?.id, "s");
  assert.equal(foeAt(foes, [on.at[0] - 3 * L, on.at[1]]), null, "in front of him is no foe");
  assert.equal(foeAt(foes, [-250, 0]), null, "one's own is no foe");
  // He looks west: north is on his right.
  const from = (x: number, y: number) => sideFrom(on, [on.at[0] + deep / 2 + x, on.at[1] + y]);
  assert.deepEqual([from(-400, 0), from(0, 400), from(0, -400), from(400, 0)], [undefined, "right", "left", "rear"]);
});

test("Several take on the foes who stand in one line, nobody crosses his neighbour; from the side all go at the one", () => {
  const s = scene();
  const foes = foesOf(s, 0, ["a"], 0.5);
  const foe = (id: string): Foe => foes.find((q) => q.id === id)!;
  // West looks at east: a is the northernmost of the Gauls, r of the Romans; the Roman's left is south.
  const m = pairsOf(taken(s, ["a", "b", "c"]), foe("s"), foes, undefined);
  assert.deepEqual(m.units.map((u, i) => [u, m.on[i]]).sort(), [["a", "r"], ["b", "s"], ["c", "t"]]);
  assert.deepEqual(pairsOf(taken(s, ["b"]), foe("r"), foes, undefined), { units: ["b"], on: ["r"] });
  assert.deepEqual(pairsOf(taken(s, ["a", "b"]), foe("r"), foes, "right").on, ["r"]);
  // Where they will stand: before his front and looking at him.
  const [g] = struck(taken(s, ["b"]), { units: ["b"], on: ["s"] }, foes);
  assert.ok(Math.cos(g!.h - foe("s").on.h) < -0.99);
  assert.ok(g!.at[0] < foe("s").on.at[0]);
});

test("An attack by hand is one step: they set off at once, touch when it was said, and a march before it runs on into it", () => {
  const { studio, fight, now } = project();
  const s0 = scene(now());
  const foes = foesOf(s0, 0, ["b"], 1);
  const units = taken(s0, ["b"], 1);
  const strike = (from: Pair, m: { units: string[]; on: string[] }, us = units) => reaches([from, struck(us, m, foes)[0]!.at], "block.gauls", "block.foot");
  const contact = 1 + strike(units[0]!.on.at, { units: ["b"], on: ["s"] });
  assert.ok(contact < latest(s0, 0, ["b", "s"]));
  studio.apply(meetOps(s0, "f", 0, { units: ["b"], on: ["s"] }, contact, "erfunden"), "owner");
  assert.deepEqual(fight().meet!.map((m) => [m.units, m.on, m.from, m.why, m.locked]), [[["b"], ["s"], undefined, "erfunden", true]]);
  const s1 = scene(now());
  assert.ok(Math.abs(touch(s1, "b", "s") - contact) < 0.5, `${touch(s1, "b", "s")} is not ${contact}`);
  const attack = battleDeeds(s1, 0).get("b")!.find((d) => d.do === "attack")!;
  assert.ok(Math.abs(attack.from - 1) < 2, `it sets off at ${attack.from}`);
  studio.apply(endOps(s1, "f", 0, ["s"], contact + 12, "flee", "erfunden"), "owner");
  studio.apply(versionOps("f", 0, 2), "owner");
  assert.equal(fight().version, 2);
  const s2 = scene(now());
  assert.ok(Math.abs(touch(s2, "b", "s") - contact) < 0.5, "another version touches at the same second");
  for (let i = 0; i < 3; i++) studio.undo();
  assert.deepEqual(fight(), file.battles![0]);

  // By a bend to the north: the march stays, its last stretch becomes the attack.
  studio.apply(marchOps(s0, "f", 0, ["a"], 1, [[-100, 420], [250, 200]]), "owner");
  const s3 = scene(now());
  const bend: Pair = [-100, 420];
  const us = taken(s3, ["a"], 0.5);
  const late = 1 + secondsFor([us[0]!.on.at, bend], "block.gauls") - 1 + strike(bend, { units: ["a"], on: ["r"] }, us);
  studio.apply(meetOps(s3, "f", 0, { units: ["a"], on: ["r"] }, late, "erfunden", { step: 0, points: [bend] }), "owner");
  assert.deepEqual((fight().steps[0] as { to: unknown }).to, [[-420, -100]]);
  const s4 = scene(now());
  const first = touch(s4, "a", "r");
  assert.ok(Math.abs(first - late) < 1.5, `${first} is not ${late}`);
  assert.ok(!battleDeeds(s4, 0).get("a")!.some((d) => d.do === "stand" && d.from > 1.5 && d.to < first && d.to - d.from > 1), "no halt between the march and the attack");
});

test("Who marches past the foe he goes at turns about and comes back; he does not stand beside him for good", () => {
  const f = structuredClone(file);
  f.battles![0]!.steps = [{ at: "eins +1", units: ["a"], do: "march", to: [[-420, -100]] }, { at: "eins +9", units: ["a"], do: "attack", on: ["r"], pace: "walk" }];
  const longer = { ...long, beats: long.beats.map((b, i) => (i ? b : { ...b, text: Array(200).fill("Wort").join(" ") })) };
  const film = battleFilms(resolve(f, longer, null))[0]!;
  assert.deepEqual(film.problems, []);
  assert.ok(film.touched.some((q) => q.unit === "a" && q.foe === "r"));
});

test("In Chrome: the arrow pulled onto a foe makes a fight; three versions stand side by side and one is taken", { skip: !hasChrome() && "no Chrome" }, async () => {
  const { dir, fight, now } = project();
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  const p = await drive(`${url}?scene=f`, { made, servers });
  type At = { x: number; y: number };
  const middle = (of: string) => p.until(of, () => p.value<At | null>(`(() => { const r = document.querySelector(${JSON.stringify(of)})?.getBoundingClientRect(); return r?.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`));
  const block = (unit: string) => p.value<At>(`(() => { const q = studio.at("battles/0/units/${unit}"), c = document.querySelector("#stage canvas"), r = c.getBoundingClientRect(), k = r.width / c.width; return { x: r.x + q[4].x * k, y: r.y + q[4].y * k }; })()`);
  const drawn = () => p.value("new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(true))))");
  const seen = async (what: string, f: () => boolean) => {
    await p.until(what, async () => f() && (await p.value<boolean>(`JSON.stringify(studio.scene().file.battles) === ${JSON.stringify(JSON.stringify(now().battles))} && !document.querySelector("[data-subject=work]")`)));
    await drawn();
  };
  const seek = (s: number) => p.value(`(() => { const s = document.querySelector('#film input'); s.value = ${s}; s.dispatchEvent(new Event('input')); })()`);
  const press = (what: string, where = "#inspector") => p.until(what, () => p.value<boolean>(`(() => { const b = [...document.querySelectorAll('${where} button')].find((x) => x.textContent === ${JSON.stringify(what)}); b?.click(); return !!b; })()`));
  try {
    await seek(1);
    await p.value("studio.select('battles/0/units/b')");
    await drawn();
    const [go, foe] = [await middle("#units-grips .go"), await block("s")];
    await p.mouse("mousePressed", go.x, go.y);
    for (const k of [0.5, 1]) await p.mouse("mouseMoved", go.x + (foe.x - go.x) * k, go.y + (foe.y - go.y) * k, { buttons: 1 });
    assert.match(await p.value<string>("document.querySelector('#units-grips output').textContent"), /^greift an: .+ von vorn · Berührung etwa 0:/);
    assert.equal(await p.value("document.querySelectorAll('#units .ghost.foe').length"), 9);
    await p.mouse("mouseReleased", foe.x, foe.y);
    await p.until("the question", () => p.value<boolean>("!!document.querySelector('#why input')"));
    await p.value("(() => { document.querySelector('#why input').value = 'erfunden'; document.querySelector('#why button').click(); })()");
    await seen("the fight", () => fight().meet?.[0]?.why === "erfunden" && fight().meet![0]!.on[0] === "s");

    // In the fight the panel says who meets whom, and that nobody gives way yet.
    await seek(timeOf(fight().meet![0]!.contact, scene(now()).beats) + 4);
    await p.until("the panel", () => p.value<boolean>("/Greift an/.test(document.querySelector('#inspector').innerText) && /noch gibt niemand auf/.test(document.querySelector('#inspector').innerText)"));
    await press("Drei vergleichen");
    await p.until("three pictures", () => p.value<boolean>("[...document.querySelectorAll('#versions canvas')].filter((c) => c.width > 300).length === 3 && !/berechnet/.test(document.querySelector('#versions').innerText)"));
    assert.equal(fight().version, 1, "looking changes nothing");
    await p.value("document.querySelector('#versions [data-version=\"3\"] button').click()");
    await seen("the version", () => fight().version === 3);
    assert.equal(await p.value("document.querySelector('#versions').hidden"), true);
    // One undo each.
    await p.key("z", "KeyZ", 90, 2);
    await seen("undo the version", () => fight().version === 1);

    // What is wrong anew is told from what was wrong before, so one answer of the checks has to be there; on a slow computer it comes late.
    await p.until("the checks answered", () => p.value<boolean>("!document.querySelector('#side').textContent.includes('laufen …')"));

    // Pulled farther away, he comes later than the scene says: that is said at once, with names, and one click puts it right.
    await seek(0.5);
    await p.value("studio.select('battles/0/units/b')");
    await drawn();
    const b = await block("b");
    const [dx, dy] = [b.x - foe.x, b.y - foe.y].map((d) => (d / Math.hypot(b.x - foe.x, b.y - foe.y)) * 45) as [number, number];
    await p.mouse("mousePressed", b.x, b.y);
    for (const k of [0.5, 1]) await p.mouse("mouseMoved", b.x + dx * k, b.y + dy * k, { buttons: 1 });
    await p.mouse("mouseReleased", b.x + dx, b.y + dy);
    const says = await p.until("what does not fit", () => p.value<string>("[...document.querySelectorAll('#notices > *')].map((n) => n.innerText).find((x) => /Das passt noch nicht/.test(x)) ?? ''"));
    assert.match(says, /Laut Szene berühren sie sich um 0:/);
    const before = fight().meet![0]!.contact;
    await p.value("[...document.querySelectorAll('#notices button')].find((x) => /^Berührung auf 0:.* legen$/.test(x.textContent)).click()");
    await seen("the touch as it is", () => fight().meet![0]!.contact !== before);
    await p.until("no word of it left", () => p.value<boolean>("!/Das passt noch nicht/.test(document.querySelector('#notices').innerText)"));
    for (const left of ["the touch", "the place"]) {
      const now = JSON.stringify(fight());
      await p.key("z", "KeyZ", 90, 2);
      await seen(`undo ${left}`, () => JSON.stringify(fight()) !== now);
    }
    await p.key("z", "KeyZ", 90, 2);
    await seen("undo the fight", () => !fight().meet?.length);
  } finally {
    p.close();
  }
});
