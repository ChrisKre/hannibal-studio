/**
 * The editor's first step (#246: #389, #390, #391, #394, #398, #399, #400): finding things, playing what the film shows,
 * notes for the agent, comparing, and handing in with a reason. The last test walks one whole correction in Chrome.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { battleDeeds } from "../src/scene/deeds.ts";
import { resolve as resolveScene, type SceneFile } from "../src/scene/model.ts";
import { shownFrom, shownSpans } from "../src/scene/shown.ts";
import { boxesOf } from "../src/studio/corrections.ts";
import { firstSecond, objects, spots } from "../src/studio/inspect.ts";
import { Studio } from "../src/studio/journal.ts";
import { groupName, partName } from "../src/studio/names.ts";
import { answerNote, readNotes } from "../src/studio/notes.ts";
import type { Op } from "../src/studio/ops.ts";
import { sceneList, startStudio } from "../src/studio/serve.ts";
import { momentOf } from "../src/scene/model.ts";
import { KEYS, keyOf } from "../src/web/editor-keys.ts";
import { tracks } from "../src/web/timeline.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** Two units that meet and one that runs; the film shows the scene from 1 s to 4.5 s. */
const stand = (id: string, side: string, y: number) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", assume: "invented", keys: [{ at: "eins", points: [[0, y]], alpha: 1 }] });
const fight = {
  ...sceneFile,
  title: "Gefecht",
  camera: [{ at: "eins", look: [0, 0], width_km: 4.5 }],
  places: { fern: { at: [5500, 3000], why: "invented, far outside the picture" } },
  groups: [stand("nord", "gauls", 300), stand("sued", "rome", -300)],
  battles: [{
    id: "treffen", from: "eins", at: [0, 0], ahead: 0, version: 1, assume: "all of it is invented",
    units: [{ id: "n", group: "nord", blocks: 9, files: 3, at: [0, 60], facing: 180 }, { id: "s", group: "sued", blocks: 9, files: 3, at: [0, -60], facing: 0 }],
    steps: [{ at: "eins +0.5", units: ["n"], do: "attack", on: ["s"] }, { at: "zwei +2", units: ["n"], do: "flee", ways: [[[0, 3000]]] }],
  }],
  on_screen: [{ from: "eins +1", to: "zwei +1", why: "invented" }],
} as unknown as SceneFile;
const resolved = (file: SceneFile = fight) => resolveScene(file, script, null);

test("Names: what a thing is and whose, in German; a count only where it can be counted; the id stays beside it", () => {
  assert.equal(groupName({ element: "boat", side: "carthage", count: 3 }), "3 Boote der Karthager");
  assert.equal(groupName({ element: "counter.foot", side: "gauls", for: "volcae", count: 3 }), "Fußvolk der Volker");
  assert.equal(groupName({ element: "counter.hero", side: "rome", for: "publius-scipio", count: 1 }), "Publius Scipio");
  assert.equal(groupName({ element: "blaze", side: "neutral", count: 1 }), "Brand");
  assert.equal(partName("groups/sued", fight.groups), "Fußvolk der Römer");
  assert.equal(partName("camera"), "Kamera");
  const all = objects(resolved());
  assert.deepEqual(all.filter((o) => o.layer !== "camera" && o.layer !== "texts").map((o) => [o.target, o.label, o.id]), [
    ["places/fern", "Fern", "fern"],
    ["groups/nord", "Fußvolk der Gallier", "nord"],
    ["groups/sued", "Fußvolk der Römer", "sued"],
    ["battles/0", "Gefecht: Gallier gegen Römer", "treffen"],
    ["battles/0/units/n", "Fußvolk der Gallier", "n"],
    ["battles/0/units/s", "Fußvolk der Römer", "s"],
  ]);
  // Two of one group are told apart.
  const two = { ...fight, battles: [{ ...fight.battles![0]!, units: [...fight.battles![0]!.units, { id: "n2", group: "nord", blocks: 4, files: 2, at: [400, 60] }] }] } as SceneFile;
  assert.deepEqual(objects(resolved(two)).filter((o) => o.of === "groups/nord").map((o) => o.label), ["Fußvolk der Gallier, 1. von 2", "Fußvolk der Gallier, 2. von 2"]);
});

test("Units in a fight: every block still up is its unit's spot; its deeds follow one another without a gap", () => {
  const s = resolved();
  const px = ([x, y]: readonly [number, number]): [number, number] => [640 + x / 3, 360 - y / 3];
  const at = (t: number) => spots(s, momentOf(s, t), 1280, 720, px).filter((p) => p.target.startsWith("battles/"));
  assert.deepEqual([...Map.groupBy(at(1), (p) => p.target)].map(([k, v]) => [k, v.length]), [["battles/0/units/n", 9], ["battles/0/units/s", 9]]);
  const deeds = battleDeeds(s, 0);
  const n = deeds.get("n")!;
  assert.deepEqual([n[0]!.do, n.at(-1)!.do], ["stand", "flee"]);
  assert.ok(n.some((d) => d.do === "attack") && n.some((d) => d.do === "fight"), JSON.stringify(n));
  for (const list of deeds.values()) {
    assert.deepEqual([list[0]!.from, list.at(-1)!.to], [0, s.seconds]);
    list.slice(1).forEach((d, i) => assert.equal(d.from, list[i]!.to));
  }
  // The other stands alone once its only foe has run.
  assert.equal(deeds.get("s")!.at(-1)!.do, "stand");
});

test("Timeline: folds by whose it is, a unit below its group, with its deeds", () => {
  const list = tracks(objects(resolved()));
  assert.deepEqual(list.map((t) => [t.fold, t.target]), [
    ["", "camera/0"],
    ["gauls", "groups/nord"], ["gauls", "battles/0/units/n"],
    ["rome", "groups/sued"], ["rome", "battles/0/units/s"],
    ["battles", "battles/0"], ["texts", "texts/0"],
  ]);
  assert.ok(list[2]!.deeds.length > 2);
});

test("What the film shows: the spans in order, the next second shown, the scene list says which scenes make one film and when each is seen", () => {
  const spans = shownSpans(resolved({ ...fight, on_screen: [{ from: "zwei", to: "zwei +1", why: "b" }, { from: "eins +1", to: "eins +2", why: "a" }] }));
  assert.deepEqual(spans, [[1, 2], [3.5, 4.5]]);
  assert.deepEqual([0, 1.5, 2, 4, 5].map((t) => shownFrom(spans, t)), [1, 1.5, 3.5, 4, null]);
  assert.deepEqual(shownSpans(resolved({ ...fight, on_screen: undefined })), [[0, 8.5]]);
  assert.equal(firstSecond(spans, (t) => t > 3), 3.51);
  assert.equal(firstSecond(spans, () => false), null);
  const dir = inventedProject(made);
  writeFileSync(join(dir, "content", "scenes", "f.json"), JSON.stringify(fight));
  const list = () => Object.fromEntries(sceneList(dir).map((s) => [s.id, s.shown]));
  // s and elsewhere would both fill the rest: no cut, and the list says nothing instead of something wrong.
  assert.deepEqual(list(), { broken: null, elsewhere: null, f: null, s: null });
  rmSync(join(dir, "content", "scenes", "elsewhere.json"));
  assert.deepEqual(list(), { broken: null, f: [[1, 4.5]], s: [[0, 1], [4.5, 8.5]] });
});

test("Keys: every key in the table is found by its press, no two are the same, and Alt or another modifier means none", () => {
  const press = (k: (typeof KEYS)[number], more = {}) => ({ key: k.key.length === 1 ? k.key : `${k.key[0]!.toUpperCase()}${k.key.slice(1)}`, ctrlKey: "ctrl" in k, metaKey: false, altKey: false, shiftKey: "shift" in k && k.shift === true, ...more });
  for (const k of KEYS) assert.equal(keyOf(press(k)), k.id, k.label);
  assert.equal(new Set(KEYS.map((k) => k.id)).size, KEYS.length);
  assert.equal(new Set(KEYS.map((k) => k.label)).size, KEYS.length);
  assert.equal(keyOf({ key: "S", ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }), null, "the browser's own saving stays");
  assert.equal(keyOf(press(KEYS[2], { altKey: true })), null);
});

test("Corrections: added and removed things get a feedback box; what the owner refuses or picks in the editor is no edit by hand", () => {
  assert.deepEqual(boxesOf({ op: "add", scene: "s", target: "arrows", value: {} } as unknown as Op, "arrows"), ["mismatch"]);
  assert.deepEqual(boxesOf({ op: "remove", scene: "s", target: "groups/g" } as Op, "groups/g"), ["mismatch"]);
  assert.deepEqual(boxesOf({ op: "remove", scene: "s", target: "texts/0" } as Op, "texts"), ["read-time"]);
});

const git = (dir: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
/** The invented project under git, with the fight and a storyboard for it. */
function project(): string {
  const dir = inventedProject(made);
  writeFileSync(join(dir, "content", "scenes", "f.json"), JSON.stringify(fight));
  for (const other of ["elsewhere", "broken"]) rmSync(join(dir, "content", "scenes", `${other}.json`));
  mkdirSync(join(dir, "content", "briefs"), { recursive: true });
  writeFileSync(join(dir, "content", "briefs", "b.json"), JSON.stringify({ format: 1, script: "s", episode: "ep", scene: "f", version: 2, fidelity: "animatic", changes: [], approved: null, header: {}, beats: [] }));
  writeFileSync(join(dir, ".gitignore"), "src\nnode_modules\n.studio/\ndata/cache/\nrenders/\n");
  git(dir, "init", "-q", "-b", "main");
  for (const [k, v] of [["user.name", "Test"], ["user.email", "test@example.invalid"], ["commit.gpgsign", "false"]]) git(dir, "config", k!, v!);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "start");
  return dir;
}
const sceneOf = (dir: string) => JSON.parse(readFileSync(join(dir, "content", "scenes", "f.json"), "utf8")) as SceneFile;
const moved = [{ op: "move", scene: "f", target: "groups/nord", by: [100, 0] }] as Op[];

test("Before and after: the server gives a thing as it was; refusing it puts it back as the owner's reject, and one undo brings it again", async () => {
  const dir = project();
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  const get = async (path: string) => (await (await fetch(`${url}${path}`)).json()) as never;
  const post = async (path: string, body?: unknown) => {
    const r = await fetch(`${url}${path}`, { method: "POST", body: JSON.stringify(body ?? {}) });
    return { status: r.status, ...((await r.json()) as { refused?: string; kept?: { branch: string } }) };
  };
  assert.deepEqual(await get("session/changes"), { changes: [] });
  const st = new Studio(dir);
  st.apply([...moved, { op: "set", scene: "f", target: "camera/0", field: "width_km", value: 5 }] as Op[], "agent", { note: "weiter weg" });
  const { changes } = (await get("session/changes")) as { changes: { object: string; by: string[]; how: string }[] };
  assert.deepEqual(changes.map((c) => [c.object, c.how, c.by]), [["camera", "changed", ["agent"]], ["groups/nord", "changed", ["agent"]]]);
  // Only the one thing is as it was: the camera stays as the agent left it.
  const before = (await get("session/before?scene=f&object=groups/nord")) as SceneFile;
  assert.deepEqual([before.groups[0]!.keys, before.camera[0]!.width_km], [fight.groups[0]!.keys, 5]);
  assert.equal((await post("session/reject", { keys: ["f:groups/nord"] })).status, 200);
  assert.deepEqual(sceneOf(dir).groups[0], fight.groups[0]);
  assert.equal((await post("session/undo")).status, 200);
  assert.notDeepEqual(sceneOf(dir).groups[0]!.keys, fight.groups[0]!.keys);
  await post("session/reject", { keys: ["f:groups/nord"] });
  const kept = await post("session/keep", { why: "  Sie standen richtig. " });
  assert.equal(kept.status, 200, kept.refused);
  const { corrections } = JSON.parse(git(dir, "show", `${kept.kept!.branch}:content/corrections/b.json`)) as { corrections: { object: string; how: string; why?: string }[] };
  assert.deepEqual(corrections.map((c) => [c.object, c.how, c.why]), [["groups/nord", "reject", "Sie standen richtig."]]);
});

test("Takes in the editor: the server lists what each changes and gives the scene as the take leaves it; the owner's pick is applied", async () => {
  const dir = project();
  const { createHash } = await import("node:crypto");
  mkdirSync(join(dir, "content", "takes"));
  const take = (label: string, by: number) => writeFileSync(join(dir, "content", "takes", `t-${label.toLowerCase()}.json`), JSON.stringify({ format: 1, scene: "f", set: "t", label, note: `um ${by} m`, answers: [], seconds: [1.5], base: createHash("sha256").update(readFileSync(join(dir, "content", "scenes", "f.json"))).digest("hex"), by: "agent", made: "2026-12-28", ops: [{ op: "move", scene: "f", target: "groups/nord", by: [by, 0] }] }));
  take("A", 100);
  take("B", 200);
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const { sets } = (await (await fetch(`${url}takes?scene=f`)).json()) as { sets: { set: string; takes: { label: string; errors: string[]; objects: { object: string }[] }[] }[] };
  assert.deepEqual(sets.map((s) => [s.set, s.takes.map((t) => [t.label, t.errors, t.objects.map((o) => o.object)])]), [["t", [["A", [], ["groups/nord"]], ["B", [], ["groups/nord"]]]]]);
  const b = (await (await fetch(`${url}takes/scene?scene=f&set=t&label=B`)).json()) as SceneFile;
  assert.deepEqual(b.groups[0]!.keys[0]!.points, [[200, 300]]);
  assert.equal((await fetch(`${url}takes/scene?scene=f&set=t&label=C`)).status, 404);
  assert.deepEqual(sceneOf(dir).groups[0]!.keys[0]!.points, [[0, 300]], "looking changes nothing");
  const r = await fetch(`${url}session/pick`, { method: "POST", body: JSON.stringify({ set: "t", picks: { "f:groups/nord": "A" } }) });
  assert.equal(r.status, 200, await r.text());
  assert.deepEqual(sceneOf(dir).groups[0]!.keys[0]!.points, [[100, 300]]);
});

test("Notes: the agent answers what was sent, not a draft, and `inspect` names what waits", async () => {
  const dir = project();
  const { inspect } = await import("../src/studio/tools.ts");
  const { writeNotes } = await import("../src/studio/notes.ts");
  const n = { id: "n1", on: "groups/nord", when: "eins +1", text: "Zu früh.", state: "draft" as const, saved: "2026-12-28" };
  writeNotes(dir, { in: "scenes/f", notes: [n] });
  assert.throws(() => answerNote(dir, "scenes/f", "n1", "Später."), /draft/);
  writeNotes(dir, { in: "scenes/f", notes: [{ ...n, state: "sent" }] });
  assert.match(inspect(dir, "f").outline!.join("\n"), /n1 {2}on groups\/nord {2}when eins \+1\n {2}Zu früh\./);
  assert.throws(() => answerNote(dir, "scenes/f", "n1", " "), /sentence/);
  answerNote(dir, "scenes/f", "n1", "Zwei Sekunden später.", "batch 3");
  const [got] = readNotes(dir, "scenes/f").notes;
  assert.deepEqual([got!.state, got!.answer!.text, got!.answer!.what], ["answered", "Zwei Sekunden später.", "batch 3"]);
});

test("Editor in Chrome: one whole correction, from finding a unit in a fight to handing in with a reason", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = project();
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  const p = await drive(`${url}?scene=f`, { made, servers });
  const text = (of: string) => p.value<string>(`document.querySelector(${JSON.stringify(of)})?.innerText ?? ""`);
  /** The page draws its buttons after the server's answer, so one may still be on its way. */
  const press = (label: string, within = "body") => p.until(`a button "${label}"`, () => p.value<boolean>(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(`${within} button`)})].find((x) => x.textContent.startsWith(${JSON.stringify(label)}) && x.offsetParent); b?.click(); return !!b; })()`));
  const write = (of: string, what: string) => p.value(`(() => { const x = document.querySelector(${JSON.stringify(of)}); x.value = ${JSON.stringify(what)}; x.dispatchEvent(new Event("input")); return 1; })()`);
  const time = () => p.value<number>("studio.time()");
  /** Where a unit's middle block stands on the page. */
  const place = (target: string) => p.value<{ x: number; y: number }>(`(() => { const q = studio.at(${JSON.stringify(target)}), c = document.querySelector("#stage canvas"), r = c.getBoundingClientRect(), k = r.width / c.width; return { x: r.x + q[4].x * k, y: r.y + q[4].y * k }; })()`);
  const click = async ({ x, y }: { x: number; y: number }) => {
    await p.mouse("mousePressed", x, y);
    await p.mouse("mouseReleased", x, y);
  };
  try {
    // It opens where the film first shows it, says what helps, and names what is under the pointer.
    assert.equal(await time(), 1.01);
    assert.equal(await p.value("document.querySelectorAll('.next button').length"), 3);
    const n = await place("battles/0/units/n");
    await p.mouse("mouseMoved", n.x, n.y, { button: "none" });
    await p.until("the name", async () => /Fußvolk der Gallier · Klick wählt es aus/.test(await text("#tip")));
    await click(n);
    assert.equal(await p.value("studio.selected()"), "battles/0/units/n");
    assert.match(await text("#inspector"), /Fußvolk der Gallier[\s\S]*Tut jetzt/);

    // This sentence again: from where the film shows it, to its end. Play stops where the film leaves the scene.
    await p.key("s", "KeyS", 83);
    await p.until("the sentence's end", async () => (await time()) > 3.4 && /Abspielen/.test(await text("#play")));
    assert.ok((await time()) < 3.5);
    await p.key(" ", "Space", 32);
    await p.until("the end of what is shown", async () => (await time()) > 4.4 && /Abspielen/.test(await text("#play")));
    assert.ok((await time()) <= 4.5);

    // The help lists every key of the table.
    await p.key("?", "Slash", 191, 8);
    assert.deepEqual(await p.value("[...document.querySelectorAll('#help[open] [data-key]')].map((x) => x.dataset.key)"), KEYS.map((k) => k.id));
    await press("Schließen", "#help");

    // The list finds by name; what the camera never shows is offered in the free view.
    await press("Liste", "#tabs");
    await write("#find input[type=search]", "fern");
    assert.deepEqual(await p.value("[...document.querySelectorAll('#layers .o')].map((x) => x.dataset.target)"), ["places/fern"]);
    await p.value("document.querySelector('#layers .o').click()");
    assert.match(await text("[data-subject=where]"), /nie im Bild der Filmkamera/);
    await press("In der freien Ansicht zeigen");
    assert.equal(await p.value("studio.free()"), true);
    await p.key("c", "KeyC", 67);

    // A note at the unit, sent, answered by the agent, accepted.
    await p.key("n", "KeyN", 78);
    await click(await place("battles/0/units/s"));
    await write("#note textarea", "Sie stehen zu nah.");
    await p.value("document.querySelector('#note textarea').focus()");
    await p.key("Enter", "Enter", 13);
    await p.until("the draft", () => readNotes(dir, "scenes/f").notes.length === 1);
    await press("1 Notiz an den Agenten schicken");
    await p.until("the sent note", () => readNotes(dir, "scenes/f").notes[0]!.state === "sent");
    const note = readNotes(dir, "scenes/f").notes[0]!;
    assert.deepEqual([note.on, note.text, note.spot!.stage], ["battles/0/units/s", "Sie stehen zu nah.", "test"]);
    assert.match(note.when, /^zwei/);
    new Studio(dir).apply(moved, "agent", { note: "weiter nach Osten" });
    answerNote(dir, "scenes/f", note.id, "Ich habe sie nach Osten gerückt.", "batch 1");
    await p.until("the answer", async () => /Agent: Ich habe sie/.test(await text("[data-note]")));
    await press("Änderungen ansehen");

    // Before and after at the same second; refused, it is as it was.
    const second = await time();
    await p.until("the change", async () => /Fußvolk der Gallier/.test(await text("[data-change='f:groups/nord']")));
    await press("Vorher zeigen");
    await p.until("the version before", async () => /^Vorher: Fußvolk der Gallier/.test(await text("#view .pill")));
    assert.equal(await time(), second);
    await press("Ablehnen");
    await p.until("the thing put back", () => JSON.stringify(sceneOf(dir).groups[0]) === JSON.stringify(fight.groups[0]));
    await press("Notizen", "#tabs");
    await press("Passt nicht");
    await p.until("the note refused", () => readNotes(dir, "scenes/f").notes[0]!.state === "refused");

    // Handing in asks for one sentence, and it goes to the agent with the corrections.
    await p.until("the page after the change", () => p.value<boolean>("!document.querySelector('#head .go').disabled"));
    await press("Fertig, abgeben");
    await write("#reason", "Sie standen richtig.");
    await press("Abgeben");
    await p.until("the branch", () => git(dir, "branch", "--list", "edit/f-*") !== "");
    await p.until("the word", async () => /Abgegeben/.test(await text("[data-subject=change]")));
    const file = JSON.parse(readFileSync(join(dir, "content", "corrections", "b.json"), "utf8")) as { corrections: { how: string; why: string }[] };
    assert.deepEqual(file.corrections.map((c) => [c.how, c.why]), [["reject", "Sie standen richtig."]]);
  } finally {
    p.close();
  }
});
