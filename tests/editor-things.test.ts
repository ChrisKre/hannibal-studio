/**
 * What the owner does to a whole thing in the editor (#392): change its words, delete it with what hangs on it, lock it
 * and give it back. The pure parts first; the last test does it by hand in Chrome.
 */
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import type { SceneFile } from "../src/scene/model.ts";
import { handEditProblems } from "../src/studio/evidence.ts";
import { known } from "../src/studio/german.ts";
import { Studio } from "../src/studio/journal.ts";
import { problemTarget } from "../src/studio/names.ts";
import { startStudio } from "../src/studio/serve.ts";
import { deletable, deleteOps, hangsOn, lockOps, locksOf, saysTheSame, unbacked, unlockOps, wordings, wordOps } from "../src/studio/thing-ops.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const group = (id: string, y: number) => ({ id, element: "counter.foot", side: "gauls", count: 1, basis: "invented", assume: "invented", keys: [{ at: "eins", points: [[0, y]], alpha: 1 }] });
const file = {
  ...sceneFile,
  title: "Dinge",
  camera: [{ at: "eins", look: [0, 0], width_km: 8 }],
  places: { furt: { at: [500, 500], why: "invented" }, frei: { at: [900, 0], why: "invented" }, eins: { at: [0, 0], why: "named like a beat" } },
  groups: [group("nord", 800), group("sued", -800), group("ruhe", -1500)],
  intents: [
    { id: "hin", do: "march", group: "nord", from: "eins +1", to: "eins +3", via: ["furt"], assume: "invented" },
    { id: "ruht", do: "hold", group: "sued", from: "eins +1", at: { place: "furt", shift: [0, -1200] }, assume: "invented" },
  ],
  texts: [
    { text: "Tag 9", kind: "counter", from: "eins", to: "zwei.end", screen: [0.1, 0.1], without_fact: "label" },
    { text: "Furt", kind: "label", from: "eins", to: "zwei.end", on: "furt", facts: ["a-fact"] },
  ],
  signs: [
    { id: "leute", sign: "word", from: "eins", to: "zwei.end", on: { group: "nord" }, words: "Volcae", note: "wohnen hier", facts: ["a-fact"] },
    { id: "mann", sign: "intro", from: "eins", to: "zwei.end", screen: [0.8, 0.3], words: "Hanno", lines: [{ words: "Sohn des Bomilkar", facts: ["b-fact"] }], facts: ["a-fact"] },
    { id: "frage", sign: "question", from: "eins", to: "zwei.end", words: "Kommt er durch?" },
  ],
} as unknown as SceneFile;

function project() {
  const dir = inventedProject(made);
  const path = join(dir, "content", "scenes", "f.json");
  writeFileSync(path, JSON.stringify(file));
  for (const other of ["elsewhere", "broken"]) rmSync(join(dir, "content", "scenes", `${other}.json`));
  return { dir, now: () => JSON.parse(readFileSync(path, "utf8")) as SceneFile, studio: new Studio(dir) };
}

test("Words: a text has one wording, a sign its words, its note and its lines with their facts; number and source stay the fact's", () => {
  assert.deepEqual(wordings(file, "texts/1").map((w) => [w.field, w.text]), [["text", "Furt"]]);
  assert.deepEqual(wordings(file, "signs/leute").map((w) => w.text), ["Volcae", "wohnen hier"]);
  assert.deepEqual(wordings(file, "signs/mann").map((w) => [w.target, w.text, w.facts]), [["signs/mann", "Hanno", undefined], ["signs/mann/lines/0", "Sohn des Bomilkar", ["b-fact"]]]);
  assert.deepEqual(wordings(file, "groups/nord"), []);
  const { studio, now } = project();
  studio.apply(wordOps("f", [{ target: "signs/mann/lines/0", field: "words", text: " Ein Sohn des Bomilkar " }, { target: "signs/leute", field: "note", text: "" }]), "owner");
  const [leute, mann] = now().signs!;
  assert.equal(mann!.lines![0]!.words, "Ein Sohn des Bomilkar");
  assert.equal(mann!.locked, true, "the whole sign is the owner's, not one line of it");
  assert.equal("locked" in mann!.lines![0]!, false);
  assert.equal("note" in leute!, false);
  assert.throws(() => studio.apply(wordOps("f", [{ target: "signs/mann", field: "words", text: "Hannibal" }]), "agent"), /locked by the owner/);
});

test("Words: a comma or a capital put right says nothing new; a number, a question mark or a word does", () => {
  for (const [a, b] of [["Livius: ein Floß", "Livius, ein Floß"], ["tag 9", "Tag 9."], ["200 zu Fuß · 50 Reiter", "200 zu Fuß, 50 Reiter"]]) assert.ok(saysTheSame(a!, b!), `${a} | ${b}`);
  for (const [a, b] of [["8.000", "80.00"], ["1,5 km", "15 km"], ["200 Reiter", "200+ Reiter"], ["übertrieben?", "übertrieben"], ["~140 Römer", "140 Römer"], ["Volcae", "Boier"], ["Er kam.", "„Er kam.“"]]) assert.ok(!saysTheSame(a!, b!), `${a} | ${b}`);
});

test("Deleting: a group takes along what is told to it and hangs on it; what a place carries is named and holds it", () => {
  assert.deepEqual(hangsOn(file, "groups/nord"), { goes: ["intents/hin", "signs/leute"], holds: [] });
  assert.deepEqual(hangsOn(file, "places/furt").holds.sort(), ["intents/hin", "intents/ruht", "texts/1"]);
  assert.deepEqual(hangsOn(file, "places/frei").holds, []);
  assert.deepEqual(hangsOn(file, "places/eins").holds, [], "a time is no place");
  const fought = { ...file, battles: [{ id: "t", from: "eins", at: "frei", ahead: 0, units: [{ id: "n", group: "nord", blocks: 4, files: 2, at: [0, 0] }], steps: [] }] } as unknown as SceneFile;
  assert.deepEqual(hangsOn(fought, "groups/nord").holds, ["battles/0"]);
  assert.deepEqual(hangsOn(fought, "places/frei").holds, ["battles/0"]);
  assert.equal(deletable(file, "camera/0"), false, "a scene needs a picture");
  assert.equal(deletable(fought, "battles/0/units/n"), false);
  // The later ones of a list go first.
  const many = { ...file, fights: [{ a: "nord", b: "sued" }, { a: "sued", b: "ruhe" }, { a: "ruhe", b: "nord" }] } as unknown as SceneFile;
  assert.deepEqual(deleteOps(many, "f", "groups/nord").map((o) => (o as { target: string }).target).filter((t) => t.startsWith("fights")), ["fights/2", "fights/0"]);
  // So do the later intentions: one may rest on where the one before it leaves the group.
  const twice = { ...file, intents: [{ id: "da", group: "nord" }, { id: "weg", group: "nord" }] } as unknown as SceneFile;
  assert.deepEqual(deleteOps(twice, "f", "groups/nord").map((o) => (o as { target: string }).target).filter((t) => t.startsWith("intents")), ["intents/weg", "intents/da"]);
  const landed = { ...fought, battles: [{ ...fought.battles![0]!, units: [], steps: [{ do: "land", from: ["nord"], units: [] }] }] } as unknown as SceneFile;
  assert.deepEqual(hangsOn(landed, "groups/nord").holds, ["battles/0"], "its boats land troops there");
  const { studio, now } = project();
  studio.apply(deleteOps(now(), "f", "groups/nord"), "owner");
  assert.deepEqual([now().groups.map((g) => g.id), now().intents!.map((x) => x.id), now().signs!.map((x) => x.id)], [["sued", "ruhe"], ["ruht"], ["mann", "frage"]]);
  studio.undo();
  assert.deepEqual(now(), file);
});

test("Locks: a group is locked with what it is told, each with a reason; freeing it frees every part, and only the owner may", () => {
  const { studio, now } = project();
  assert.deepEqual(unbacked(file, "groups/nord"), []);
  studio.apply(lockOps(now(), "f", "groups/nord"), "owner");
  assert.deepEqual(locksOf(now(), "groups/nord"), ["groups/nord", "intents/hin"]);
  assert.throws(() => studio.apply(unlockOps(now(), "f", "groups/nord"), "agent"), /only the owner/);
  studio.apply([{ op: "move", scene: "f", target: "groups/nord/keys/0", by: [10, 0] }], "owner");
  assert.deepEqual(locksOf(now(), "groups/nord"), ["groups/nord", "groups/nord/keys/0", "intents/hin"]);
  studio.apply(unlockOps(now(), "f", "groups/nord"), "owner");
  assert.deepEqual(locksOf(now(), "groups/nord"), []);
  studio.apply([{ op: "move", scene: "f", target: "groups/nord", by: [10, 0] }], "agent");
  // Without anything behind it, a lock brings its why; a question claims nothing.
  const bare = { ...file, texts: [{ ...file.texts[0]!, without_fact: undefined }] } as unknown as SceneFile;
  assert.deepEqual(unbacked(bare, "texts/0"), ["texts/0"]);
  assert.deepEqual(lockOps(bare, "f", "texts/0", "so ist es").map((o) => o.op), ["set", "lock"]);
  assert.deepEqual(unbacked(file, "signs/frage"), []);
  assert.deepEqual(handEditProblems({ ...file, signs: file.signs!.map((x) => ({ ...x, locked: true })) }), []);
});

test("What the check says of a sign is said in German and belongs to the sign", () => {
  const text = "sign leute: stays 2.4 s after its sentence (eins, sentence 1): a sign leaves with it";
  assert.equal(problemTarget(text), "signs/leute");
  assert.match(known(text)!, /2,4 s/);
});

test("In Chrome: words changed by a double click, a sign moved and deleted, a group deleted after a question, locked and freed", { skip: !hasChrome() && "no Chrome" }, async () => {
  const { dir, now } = project();
  const { server, url } = await startStudio(dir, { keep: { push: false } });
  servers.push(server);
  const p = await drive(`${url}?scene=f`, { made, servers });
  type At = { x: number; y: number };
  const seen = (what: string, f: (s: SceneFile) => boolean) => p.until(what, async () => f(now()) && (await p.value<boolean>(`JSON.stringify(studio.scene().file.signs) === ${JSON.stringify(JSON.stringify(now().signs))} && studio.scene().file.groups.length === ${now().groups.length} && studio.scene().file.texts[0].text === ${JSON.stringify(now().texts[0]!.text)}`)));
  const press = (what: string, where = "#inspector") => p.until(what, () => p.value<boolean>(`(() => { const b = [...document.querySelectorAll('${where} button')].find((x) => x.textContent === ${JSON.stringify(what)}); b?.click(); return !!b; })()`));
  const spot = (target: string) => p.value<At>(`(() => { const q = studio.at(${JSON.stringify(target)})[0], c = document.querySelector("#stage canvas"), r = c.getBoundingClientRect(), k = r.width / c.width; return { x: r.x + q.x * k, y: r.y + q.y * k }; })()`);
  const write = (text: string, n = 0) => p.until("the box", () => p.value<boolean>(`(() => { const i = document.querySelectorAll('#words textarea')[${n}]; if (i) i.value = ${JSON.stringify(text)}; return !!i; })()`));
  try {
    await p.value("(() => { const s = document.querySelector('#film input'); s.value = 1; s.dispatchEvent(new Event('input')); })()");
    // A question stands in the middle: twice on it, and its words are open. It claims nothing, so nothing is asked.
    const middle = await spot("signs/frage");
    for (const n of [1, 2]) {
      await p.mouse("mousePressed", middle.x, middle.y, { clickCount: n });
      await p.mouse("mouseReleased", middle.x, middle.y, { clickCount: n });
    }
    await write("Schafft er es?");
    await press("Übernehmen");
    await seen("the question", (s) => s.signs![2]!.words === "Schafft er es?" && s.signs![2]!.locked === true);

    // It is pulled aside: it had no place of its own and gets one.
    await p.mouse("mousePressed", middle.x, middle.y);
    for (const k of [20, 60]) await p.mouse("mouseMoved", middle.x, middle.y + k, { buttons: 1 });
    await p.mouse("mouseReleased", middle.x, middle.y + 60);
    await seen("its place", (s) => (s.signs![2]!.screen?.[1] ?? 0) > 0.5);

    // What rests on a fact asks whether the fact carries the new words.
    await p.value("studio.select('texts/0')");
    await press("Worte ändern …");
    await write("Tag 10");
    await press("Übernehmen");
    await press("Er behauptet nichts Neues");
    await seen("the day", (s) => s.texts[0]!.text === "Tag 10");

    // Writing is taken hold of anywhere on it, not only in its middle.
    await p.value("studio.select('texts/0')");
    await press("Worte ändern …");
    await write("Der zehnte Tag am großen Fluss");
    await press("Übernehmen");
    await press("Er behauptet nichts Neues");
    await seen("the long writing", (s) => s.texts[0]!.text.startsWith("Der zehnte"));
    const writing = await spot("texts/0");
    await p.value("studio.select(null)");
    await p.mouse("mousePressed", writing.x + 70, writing.y);
    await p.mouse("mouseReleased", writing.x + 70, writing.y);
    assert.equal(await p.value("studio.selected()"), "texts/0");

    // Freed again, by one click. The server's answer is held back: it comes only when the next question stands (#658).
    await p.value("(() => { const f = window.fetch; window.fetch = async (...a) => { const r = await f(...a); if (String(a[0]).startsWith('/session/apply')) { window.fetch = f; await new Promise((ok) => (window.answer = ok)); } return r; }; })()");
    await press("Freigeben");
    await p.until("freed", () => p.value<boolean>("!!window.answer").then((held) => held && !now().texts[0]!.locked));

    // A place that things stand on is not deleted; a group says what goes with it first.
    await p.value("studio.select('places/furt')");
    await press("Löschen");
    await p.until("why not", () => p.value<boolean>("/wird gebraucht von: .*Furt/.test(document.querySelector('#notices').innerText)"));
    assert.ok(now().places!.furt);
    await p.value("studio.select('groups/nord')");
    await p.key("Delete", "Delete", 46);
    await p.until("the question", () => p.value<boolean>("/geht mit weg: .*Volcae/.test(document.querySelector('#notices').innerText)"));
    assert.equal(now().groups.length, 3, "nothing goes before the yes");
    await p.value("window.answer()");
    await p.until("the late answer", () => p.value<boolean>("!studio.scene().file.texts[0].locked"));
    await press("Ja, löschen", "#notices");
    await seen("deleted", (s) => s.groups.length === 2 && s.signs!.length === 2);
    assert.equal(await p.value("studio.selected()"), null);
    await p.key("z", "KeyZ", 90, 2);
    await seen("undo", (s) => s.groups.length === 3 && s.signs!.length === 3);
  } finally {
    p.close();
  }
});
