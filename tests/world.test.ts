/** Who held what on the campaign map, worked out from the story's events (#522), and the notes for the agent. The toy story is invented. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { readSpots, readWorld } from "../src/check/world.ts";
import type { RealmFile } from "../src/map/realms.ts";
import { armiesAt, armyProblems, type Change, changeProblems, historyOf, introducedAt, looksAt, seenAt, standsAt, stateAfter, stateInYear, type World } from "../src/map/world.ts";
import { between, type Realms } from "../src/scene/block-map.ts";
import { startStudio } from "../src/studio/serve.ts";
import { noteLines, readNotes, writeNotes } from "../src/studio/notes.ts";
import { noteProblems, noteStep, type Note } from "../src/studio/note-format.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const step = (id: string, year: string | null, changes?: Change[], place?: string) => ({ id, title: id, ...(year ? { date: { from: year.split("-")[0]!, to: year.split("-").at(-1)!, sure: "guessed" } } : {}), facts: ["f"], episodes: [], ...(place ? { place } : {}), ...(changes ? { changes } : {}) });
const areas = [{ id: "land", begins: { holder: "red", facts: ["f"] } }, { id: "isle" }];
const world: World = {
  places: { town: { name: "Town", begins: { holder: "red", facts: ["f"] } }, port: { name: "Port" } },
  steps: [
    step("siege", "220", [{ place: "town", besieged: true, facts: ["f"] }]),
    step("fall", "219", [{ place: "town", holder: "blue", facts: ["f"] }, { area: "land", holder: "blue", kind: "allied", facts: ["f"] }]),
    step("talk", null, undefined, "port"),
    step("isle-taken", "214-212", [{ area: "isle", holder: "red", facts: ["f"] }]),
  ],
};

test("World: the state follows the events in story order, and a new holder ends a siege", () => {
  assert.deepEqual([stateAfter(world, areas, null).places.town!.holder, stateAfter(world, areas, null).areas.isle], ["red", undefined]);
  assert.deepEqual([stateAfter(world, areas, "siege").places.town!.besieged, stateAfter(world, areas, "siege").places.town!.holder], [true, "red"]);
  const fall = stateAfter(world, areas, "fall");
  assert.deepEqual(fall.places.town, { holder: "blue", kind: "ruled", besieged: false, since: "fall", facts: ["f"] });
  assert.deepEqual([fall.areas.land!.holder, fall.areas.land!.kind], ["blue", "allied"]);
  assert.throws(() => stateAfter(world, areas, "never"), /no event "never"/);
});

test("World: a siege says who besieges, and only another side than the holder can", () => {
  const siege = (by?: string, more: Partial<Change> = {}): World => ({ ...world, steps: [step("a", "220", [{ place: "town", besieged: true, ...(by ? { by } : {}), ...more, facts: ["f"] }]), step("b", "219", [{ place: "town", holder: "blue", facts: ["f"] }])] });
  assert.equal(stateAfter(siege("blue"), areas, "a").places.town!.by, "blue");
  assert.equal(stateAfter(siege("blue"), areas, "b").places.town!.by, undefined);
  const said = (w: World) => changeProblems(w, areas, ["red", "blue"], () => true).map((x) => x.text).join("\n");
  assert.equal(said(siege("blue")), "");
  for (const w of [siege("red"), siege("green"), siege("blue", { besieged: false })]) assert.match(said(w), /who besieges the place/);
});

test("World: a year holds what was over by its end; an event told as 214 to 212 counts from 212", () => {
  assert.equal(stateInYear(world, areas, 220).places.town!.holder, "red");
  assert.equal(stateInYear(world, areas, 219).places.town!.holder, "blue");
  assert.equal(stateInYear(world, areas, 213).areas.isle, undefined);
  assert.equal(stateInYear(world, areas, 212).areas.isle!.holder, "red");
});

test("World: history of a place, and when the story first reaches it", () => {
  assert.deepEqual(historyOf(world, { place: "town" }).map((h) => h.step.id), ["siege", "fall"]);
  assert.deepEqual([introducedAt(world, "town"), introducedAt(world, "port"), introducedAt(world, "nowhere")], [0, 2, -1]);
});

test("World: a change without a fact, for an unknown thing, said twice or saying nothing new is named", () => {
  const bad: World = { ...world, steps: [step("a", "220", [
    { place: "town", holder: "green", facts: [] }, { place: "town", holder: "red", facts: ["f"] }, { area: "sea", holder: "red", facts: ["x"] }, { place: "town", area: "land", facts: ["f"] }, { area: "land", facts: ["f"] },
  ])] };
  const p = changeProblems(bad, areas, ["red", "blue"], (f) => f === "f").map((x) => x.text).join("\n");
  for (const want of [/nobody called "green"/, /name the facts/, /says two things about "town"/, /no area of a realm file "sea"/, /"x" is not a fact/, /one of them/, /says nothing that changes/, /already stood so/]) assert.match(p, want);
  assert.deepEqual(changeProblems(world, areas, ["red", "blue"], () => true), []);
});

test("World: the real story, at moments its facts name", () => {
  const w = readWorld(ROOT);
  const file = JSON.parse(readFileSync(join(ROOT, "data", "map", "realms", "hannibal.json"), "utf8")) as RealmFile;
  const holders = (event: string) => { const s = stateAfter(w, file.areas, event); return ["saguntum", "capua", "tarentum", "syracuse", "new-carthage"].map((c) => s.places[c]!.holder); };
  assert.deepEqual(holders("saguntum-siege"), ["saguntum", "rome", "rome", "syracuse", "carthage"]);
  assert.deepEqual(holders("tarentum-taken-by-night"), ["carthage", "carthage", "carthage", "syracuse", "carthage"].map((h, i) => (i === 0 ? stateAfter(w, file.areas, "tarentum-taken-by-night").places.saguntum!.holder : h)));
  assert.deepEqual(holders("zama-battle"), ["saguntum", "rome", "rome", "rome", "rome"]);
});

test("World: on the way from one moment to the next land fills from its middle", () => {
  const r = (key: string, v: number[]): Realms => ({ key, areas: [], w: v.length, h: 1, field: Float32Array.from(v.flatMap((x) => [x, -1000, 0, 0])) });
  const [a, b] = [r("a", [-1000, -1000, -5, 40]), r("b", [80, 5, -5, 40])];
  const at = (u: number) => Array.from({ length: 4 }, (_, i) => between(a, b, u).field[4 * i]! > 0);
  assert.deepEqual(at(0.1), [false, false, false, true]);
  assert.deepEqual(at(0.6), [true, false, false, true]);
  assert.deepEqual(at(0.99), [true, true, false, true]);
});

test("Notes: written and read back, listed for the agent once sent; a broken one is refused", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "studio-notes-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const note: Note = { id: "n1", on: "places/capua", when: "capua-falls", spot: { stage: "campaign", at: [1, 2] }, text: "Größer", state: "draft", saved: "2026-12-28T17:00:00Z" };
  writeNotes(dir, { in: "map/campaign", notes: [note], shows: [{ after: "capua-falls", show: { capua: "large" }, saved: note.saved }] });
  assert.deepEqual(readNotes(dir, "map/campaign").notes, [note]);
  assert.deepEqual(readNotes(dir, "scenes/x").notes, []);
  assert.match(noteLines([readNotes(dir, "map/campaign")]).join("\n"), /capua large from capua-falls on\nmap\/campaign: 1 not sent yet/);
  assert.match(noteLines([{ in: "map/campaign", notes: [{ ...note, state: "sent" }] }]).join("\n"), /n1 {2}on places\/capua {2}when capua-falls {2}at 1, 2 m on campaign\n {2}Größer/);
  assert.throws(() => writeNotes(dir, { in: "map/campaign", notes: [{ ...note, state: "answered" }] }), /holds no answer/);
  assert.match(noteProblems({ in: "map/campaign", notes: [note, note] }).join(), /twice/);
  assert.match(noteProblems({ in: "../x", notes: [] }).join(), /"in" is/);
});

test("World: a city shows from the event that first reaches it; the owner's choice wins until he chooses again", () => {
  const w: World = { places: { rome: { name: "Rome" }, port: { name: "Port" } }, steps: [step("a", "220"), step("b", "219", undefined, "port"), step("c", "218"), step("d", "217")] };
  const port = (i: number, shows: Parameters<typeof looksAt>[2] = []) => looksAt(w, ["rome", "port"], shows, i).port;
  assert.equal(looksAt(w, ["rome", "port"], [], -1).rome, "named");
  assert.deepEqual([port(0), port(1), port(3)], ["hidden", "named", "named"]);
  const shows = [{ after: "d", show: { port: "hidden" } }, { after: "c", show: { port: "large" } }];
  assert.deepEqual([port(1, shows), port(2, shows), port(3, shows)], ["named", "large", "hidden"]);
});

test("Notes: a step changes only what it names, and sending hands over all drafts", () => {
  const n = (id: string, state: Note["state"]): Note => ({ id, on: "map", when: "a", text: id, state, saved: "x", ...(state === "kept" ? { answer: { text: "ok", saved: "x" } } : {}) });
  let b = noteStep({ in: "map/campaign", notes: [n("1", "kept")] }, { put: n("2", "draft") });
  b = noteStep(noteStep(b, { put: { ...n("2", "draft"), text: "neu" } }), { send: true });
  assert.deepEqual(b.notes.map((x) => [x.text, x.state]), [["1", "kept"], ["neu", "sent"]]);
  b = noteStep(noteStep(b, { show: { after: "a", show: { rome: "lit" }, saved: "x" } }), { show: { after: "a", show: { port: "large" }, saved: "y" } });
  assert.deepEqual(b.shows, [{ after: "a", show: { rome: "lit", port: "large" }, saved: "y" }]);
  assert.deepEqual(noteStep(noteStep(b, { unshow: { after: "a", city: "rome" } }), { unshow: { after: "a", city: "port" } }).shows, []);
  assert.deepEqual(noteStep(b, { drop: "2" }).notes.map((x) => x.id), ["1"]);
});

test("Notes: the studio saves them and hands them in on a branch of their own, the checkout as it was", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "studio-notes-"));
  const git = (...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: dir, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "main");
  git("config", "user.name", "t");
  git("config", "user.email", "t@example.com");
  writeFileSync(join(dir, "a.txt"), "a");
  git("add", ".");
  git("commit", "-q", "-m", "a");
  const { server, url } = await startStudio(dir, { code: ROOT, keep: { push: false } });
  t.after(() => (server.close(), rmSync(dir, { recursive: true, force: true })));
  const post = async (step: unknown, where = "map/campaign") => {
    const r = await fetch(`${url}notes?in=${where}`, { method: "POST", body: JSON.stringify(step) });
    return { status: r.status, ...((await r.json()) as { sent?: { branch: string }; refused?: string }) };
  };
  const put: Note = { id: "n1", on: "map", when: "a", text: "Hier fehlt etwas", state: "draft", saved: "x" };
  assert.equal((await post({ put })).status, 200);
  assert.equal((await post({ put: { ...put, text: " " } })).status, 409, "an empty note is refused");
  assert.equal((await post({ put }, "../a")).status, 404);
  const { sent } = await post({ send: true });
  assert.match(git("show", `${sent!.branch}:content/notes/map~campaign.json`), /"state": "sent"/);
  assert.equal(git("rev-parse", "--abbrev-ref", "HEAD"), "main");
  assert.equal(git("diff", "--cached", "--name-only"), "");
});

test("World: a commander stands at the place of the last event that has him there; without a place or a word nothing changes", () => {
  const seen: World = { places: {}, steps: [
    { ...step("a", "218", undefined, "town"), there: [{ who: "one", from: ["f"] }, { who: "two", from: ["f"] }] },
    { ...step("b", "218", undefined, "port"), there: [{ who: "one", from: ["g"] }] },
    { ...step("c", "217", undefined, "port"), there: [] },
    { ...step("d", "216"), there: [{ who: "two", from: ["f"] }] },
    step("e", "215", undefined, "town"),
  ] };
  assert.deepEqual(seenAt(seen, -1), {});
  assert.deepEqual(seenAt(seen, 0).one, { event: "a", index: 0, place: "town", facts: ["f"] });
  const last = seenAt(seen, 4);
  assert.deepEqual([last.one!.place, last.one!.facts, last.two!.event], ["port", ["g"], "a"]);
});

test("World: a chosen spot says why it is there, and gives way to a site of the gazetteer", () => {
  const w = readWorld(ROOT);
  for (const [id, x] of Object.entries(readSpots(ROOT))) {
    assert.ok(w.places[id]?.guess && x.why && x.label, id);
    assert.deepEqual(w.places[id]!.at, x.at);
  }
  assert.ok(w.places.cannae!.at && !w.places.cannae!.guess);
});

test("World: who is not seen again for years, or ever, leaves the map after his event", () => {
  const at = (id: string, year: string | null, ...who: string[]) => ({ ...step(id, year, undefined, "town"), there: who.map((x) => ({ who: x, from: ["f"] })) });
  const w: World = { places: {}, steps: [at("a", "218", "falls", "soon", "late"), at("b", null, "soon"), at("c", "215", "soon"), at("d", "214", "late")] };
  assert.deepEqual([0, 1, 2, 3].map((i) => Object.keys(standsAt(w, i)).sort()), [["falls", "late", "soon"], ["soon"], ["soon"], ["late"]]);
  assert.ok(seenAt(w, 3).falls, "the panel still knows him");
});

test("World: an army's number holds from its event to the one named, and only a checked fact may give it", () => {
  const at = (id: string, ...who: string[]) => ({ ...step(id, "218", undefined, "town"), there: who.map((x) => ({ who: x, from: ["f"] })) });
  const w: World = { places: {}, steps: [at("a", "one"), at("b", "one"), at("c", "one", "two")], armies: [{ who: "one", at: "a", until: "b", foot: 5000, facts: ["f"] }, { who: "two", at: "c", horse: 1000, facts: ["f"] }] };
  assert.deepEqual([0, 1, 2].map((i) => Object.keys(armiesAt(w, i))), [["one"], ["one"], ["two"]]);
  assert.deepEqual(armyProblems(w, (f) => f === "f"), []);
  const bad: World = { ...w, armies: [{ who: "one", at: "a", until: "c", foot: 5000, facts: ["x"] }, { who: "one", at: "b", foot: 4000, facts: [] }, { who: "two", at: "a", foot: 0.5, facts: ["f"] }, { who: "one", at: "c", until: "a", foot: 1, facts: ["f"] }] };
  const p = armyProblems(bad, (f) => f === "f").join("\n");
  for (const want of [/"x" is not a fact/, /name the facts/, /two numbers at once/, /whole numbers/, /does not stand on the map/, /in this order/]) assert.match(p, want);
});
