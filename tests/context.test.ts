/**
 * Events, entities, sites and the query index. Every test builds its own project in a temporary folder,
 * with invented texts, people and places that must never reach content/, data/ or library/.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkProject } from "../src/check/content.ts";
import { dateKey } from "../src/check/context.ts";
import { Index } from "../src/check/query.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const PASSAGES: Record<string, string> = {
  "1.1": "[1] Fictus, king of nowhere, left the salt lake at dawn with nine hundred sheep. [2] On the third day of the march he reached the reed town of the Umbrae.",
  "1.2": "[1] The Umbrae shut their gates, but by evening Fictus had taken the reed town and its granaries. [2] Five days later he stood on the glass ridge.",
};

function project() {
  const root = mkdtempSync(join(tmpdir(), "hannibal-context-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    const p = join(root, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 2));
  };
  put("library/free/fictus/meta.json", { author: "Nobody", title: "Fictus", translator: "Nobody", edition: "none", licence: "invented", url: "about:blank", language: "en" });
  for (const [n, t] of Object.entries(PASSAGES)) {
    put(`library/free/fictus/${n}.txt`, t);
    put(`content/sources/fictus-${n.replace(".", "-")}.json`, { document: "fictus", passage: n });
  }
  const fact = (id: string, claim: string, source: string, words: string, kind = "event") => put(`content/facts/${id}.json`, { claim, kind, sources: [{ source, words }], status: "from memory" });
  fact("sheep-leave", "Fictus left the salt lake at dawn with 900 sheep", "fictus-1-1", "left the salt lake at dawn with nine hundred sheep");
  fact("third-day", "Fictus reached the reed town on the third day", "fictus-1-1", "On the third day of the march he reached the reed town");
  fact("town-falls", "Fictus took the reed town by evening", "fictus-1-2", "by evening Fictus had taken the reed town");
  fact("ridge-five-days", "Fictus stood on the glass ridge five days after the town fell", "fictus-1-2", "Five days later he stood on the glass ridge");
  fact("fictus-king", "Fictus was king of nowhere", "fictus-1-1", "Fictus, king of nowhere", "person");
  fact("reed-town-is-marsh", "The reed town stood where Marsh Bay is today (an invented identification)", "fictus-1-1", "the reed town of the Umbrae", "place");
  put("data/sites/marsh-bay.json", { name: "Marsh Bay", point: [10.5, 44.2], from: { gazetteer: "invented", id: "0", licence: "none, test data" } });
  put("content/entities/fictus.json", { kind: "person", name: "Fictus", facts: [{ fact: "fictus-king", from: "301", to: "299" }] });
  put("content/entities/umbrae.json", { kind: "people", name: "the Umbrae" });
  put("content/entities/reed-town.json", { kind: "place", name: "reed town", names: { fictus: "the reed town of the Umbrae" }, identified_as: [{ site: "marsh-bay", fact: "reed-town-is-marsh", sure: "guessed" }] });
  put("content/events/march.json", { title: "Fictus's march", facts: ["sheep-leave"], who: ["fictus"], when: { date: { from: "300-03", to: "300-04", sure: "guessed" } } });
  put("content/events/leave-lake.json", {
    title: "Fictus leaves the salt lake",
    facts: ["sheep-leave"],
    who: ["fictus"],
    when: { clock: { campaign: "march", day: 1, of: 9, sure: "stated" }, date: { from: "300-03-01", to: "300-03-10", sure: "guessed" }, part: "dawn", from: ["sheep-leave"] },
    part_of: "march",
    before: ["town-taken"],
    topics: ["supply"],
  });
  put("content/events/town-taken.json", {
    title: "Fictus takes the reed town",
    facts: ["town-falls"],
    who: ["fictus", "umbrae"],
    where: { place: "reed-town", sure: "stated", from: ["third-day"] },
    when: { clock: { campaign: "march", day: 3, of: 9, sure: "stated" }, part: "evening", from: ["third-day", "town-falls"] },
    part_of: "march",
    topics: ["sieges"],
  });
  put("content/events/on-the-ridge.json", {
    title: "Fictus on the glass ridge",
    facts: ["ridge-five-days"],
    who: ["fictus"],
    when: { clock: { campaign: "march", day: 8, of: 9, sure: "reckoned" }, from: ["third-day", "ridge-five-days"] },
    after: ["town-taken"],
    part_of: "march",
  });
  put("content/scripts/s.json", { title: "Test", language: "de", beats: [{ id: "b1", text: "Fictus nimmt die Stadt.", see: "The town's mark turns", facts: ["town-falls"] }] });
  return { root, put, read: (rel: string) => JSON.parse(readFileSync(join(root, rel), "utf8")) };
}

const errors = (root: string) => checkProject(root).filter((i) => i.level === "error").map((i) => `${i.where}: ${i.text}`).join("\n");
const warnings = (root: string) => checkProject(root).filter((i) => i.level === "warning").map((i) => `${i.where}: ${i.text}`).join("\n");
const studio = (root: string, ...args: string[]) => spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), ...args], { encoding: "utf8", env: { ...process.env, HANNIBAL_ROOT: root, HANNIBAL_LIBRARY: "" } });

test("invented events, entities and a site pass the check", () => {
  const { root } = project();
  assert.equal(errors(root), "");
});

test("every fact an event or entity names must exist", () => {
  const { root, put, read } = project();
  put("content/events/town-taken.json", { ...read("content/events/town-taken.json"), facts: ["town-falls", "no-such-fact"] });
  put("content/entities/fictus.json", { kind: "person", name: "Fictus", facts: ["also-missing"] });
  const e = errors(root);
  assert.match(e, /events\/town-taken: facts names "no-such-fact", which is not a fact/);
  assert.match(e, /entities\/fictus: facts\/1 names "also-missing", which is not a fact/);
});

test("when.from and where.from name facts, and a stated or reckoned time needs them", () => {
  const { root, put, read } = project();
  const e = read("content/events/on-the-ridge.json");
  put("content/events/on-the-ridge.json", { ...e, when: { ...e.when, from: ["ghost"] } });
  assert.match(errors(root), /when\.from names "ghost", which is not a fact/);
  put("content/events/on-the-ridge.json", { ...e, when: { clock: e.when.clock } });
  assert.match(errors(root), /when\.clock is reckoned, so it needs "from"/);
  // A guess may rest on nothing: it is told as a guess.
  put("content/events/on-the-ridge.json", { ...e, when: { clock: { ...e.when.clock, sure: "guessed" } } });
  assert.equal(errors(root), "");
});

test("there names people of the event, at its place, by facts of the event; an empty list is an answer too", () => {
  const { root, put, read } = project();
  const e = read("content/events/town-taken.json");
  const there = (list: unknown, more: object = {}) => (put("content/events/town-taken.json", { ...e, ...more, there: list }), errors(root));
  assert.equal(there([{ who: "fictus", from: ["third-day"] }]), "");
  assert.equal(there([]), "");
  assert.match(there([{ who: "reed-town", from: ["third-day"] }]), /there\/1 names "reed-town", who is not in the event's "who"/);
  assert.match(there([{ who: "fictus", from: ["ridge-five-days"] }]), /there\/1\.from names "ridge-five-days", which is not among the event's facts/);
  assert.match(there([{ who: "fictus" }]), /there\/1 needs "from"/);
  assert.match(there([{ who: "fictus", from: ["third-day"] }, { who: "fictus", from: ["town-falls"] }]), /there\/2 names "fictus" twice/);
  assert.match(there("fictus"), /"there" must be a list/);
  assert.match(there([], { where: undefined }), /"there" says who stood at the event's place, so it needs "where"/);
});

test("sure is stated, reckoned or guessed for times; certain, likely, guessed or disputed for identifications", () => {
  const { root, put, read } = project();
  const e = read("content/events/town-taken.json");
  put("content/events/town-taken.json", { ...e, when: { ...e.when, clock: { ...e.when.clock, sure: "certain" } }, where: { ...e.where, sure: "probably" } });
  put("content/entities/reed-town.json", { ...read("content/entities/reed-town.json"), identified_as: [{ site: "marsh-bay", fact: "reed-town-is-marsh", sure: "reckoned" }] });
  const out = errors(root);
  assert.match(out, /when\.clock\.sure must be one of: stated, reckoned, guessed/);
  assert.match(out, /where\.sure must be one of: stated, reckoned, guessed/);
  assert.match(out, /identified_as\/1: "sure" must be one of: certain, likely, guessed, disputed/);
});

test("after and before must not go round in a circle, nor part_of", () => {
  const { root, put, read } = project();
  put("content/events/on-the-ridge.json", { ...read("content/events/on-the-ridge.json"), before: ["leave-lake"] });
  assert.match(errors(root), /"after" and "before" go round in a circle: .*leave-lake.*town-taken.*on-the-ridge/);
  const { root: r2, put: put2, read: read2 } = project();
  put2("content/events/march.json", { ...read2("content/events/march.json"), part_of: "town-taken" });
  assert.match(errors(r2), /"part_of" goes round in a circle/);
});

test("order and time must agree, and dates run in years before Christ", () => {
  assert.ok(dateKey("219") < dateKey("218-01-01"), "219 BC comes before 218 BC");
  assert.ok(dateKey("218-10") < dateKey("218-10", true));
  const { root, put, read } = project();
  put("content/events/on-the-ridge.json", { ...read("content/events/on-the-ridge.json"), when: { clock: { campaign: "march", day: 2, sure: "guessed" } } });
  assert.match(errors(root), /on-the-ridge: is after "town-taken", but its day on the march clock says otherwise/);
  put("content/events/march.json", { ...read("content/events/march.json"), when: { date: { from: "299", to: "300", sure: "guessed" } } });
  assert.match(errors(root), /when\.date runs backwards/);
});

test("an identification rests on a fact and a site with its licence; only places are identified", () => {
  const { root, put, read } = project();
  put("data/sites/marsh-bay.json", { name: "Marsh Bay", point: [10.5, 44.2], from: { gazetteer: "invented", id: "0" } });
  put("content/entities/umbrae.json", { kind: "people", name: "the Umbrae", identified_as: [{ site: "nowhere", sure: "certain" }] });
  put("content/entities/reed-town.json", { ...read("content/entities/reed-town.json"), identified_as: [{ site: "marsh-bay", fact: "reed-town-is-marsh", sure: "disputed" }] });
  const out = errors(root);
  assert.match(out, /data\/sites\/marsh-bay: needs "from": \{ "gazetteer", "id" or "url", "licence" \}/);
  assert.match(out, /entities\/umbrae: "identified_as" is only for places/);
  assert.match(out, /entities\/umbrae: identified_as\/1: "site" names "nowhere"/);
  assert.match(out, /entities\/umbrae: identified_as\/1 needs "fact"/);
  assert.match(warnings(root), /one identification is "disputed", but no rival is listed beside it/);
});

test("where.place must be a place, and an event's id must not be a fact's", () => {
  const { root, put, read } = project();
  put("content/events/town-taken.json", { ...read("content/events/town-taken.json"), where: { place: "umbrae", sure: "guessed" } });
  put("content/events/third-day.json", { title: "Clash", facts: ["third-day"] });
  const out = errors(root);
  assert.match(out, /where\.place names "umbrae", which is a people, not a place/);
  assert.match(out, /events\/third-day: has the same id as a fact/);
});

test("the index orders events and finds them by place, person, topic, campaign, day and date", () => {
  const { root } = project();
  const ix = new Index(root);
  assert.deepEqual(ix.order, ["march", "leave-lake", "town-taken", "on-the-ridge"]);
  assert.deepEqual(ix.find({ place: "reed-town" }), ["town-taken"]);
  assert.deepEqual(ix.find({ who: "umbrae" }), ["town-taken"]);
  assert.deepEqual(ix.find({ topic: "supply" }), ["leave-lake"]);
  assert.deepEqual(ix.find({ campaign: "march", day: [2, 9] }), ["town-taken", "on-the-ridge"]);
  assert.deepEqual(ix.find({ campaign: "march" }), ["leave-lake", "town-taken", "on-the-ridge"]);
  assert.deepEqual(ix.find({ from: "300-03-05", to: "300-03" }), ["march", "leave-lake"]);
  assert.deepEqual(ix.find({ from: "299" }), []);
  const d = ix.describe("town-taken");
  assert.equal(d.where?.identified_as[0].site, "marsh-bay");
  assert.deepEqual(d.where?.identified_as[0].point, [10.5, 44.2]);
  assert.deepEqual(d.reckoned_from.map((f) => f.fact), ["third-day"]);
});

test("uses names every event, entity and script beat that rests on a fact", () => {
  const { root } = project();
  const ix = new Index(root);
  const u = ix.uses("town-falls");
  assert.deepEqual(u.events.map((e) => `${e.event}/${e.as}`).sort(), ["town-taken/tells", "town-taken/when.from"]);
  assert.deepEqual(u.scripts, [{ script: "s", beat: "b1" }]);
  assert.equal(u.state, "from memory");
  assert.deepEqual(ix.uses("third-day").events.map((e) => `${e.event}/${e.as}`).sort(), ["on-the-ridge/when.from", "town-taken/when.from", "town-taken/where.from"]);
  assert.deepEqual(ix.uses("reed-town-is-marsh").entities, [{ entity: "reed-town", as: "identification" }]);
  const r = studio(root, "uses", "town-falls");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /script {2}s \/ b1/);
});

test("find, timeline and uses run from the command line, and refuse what they cannot read", () => {
  const { root } = project();
  const f = studio(root, "find", "--place", "reed-town");
  assert.equal(f.status, 0, f.stderr);
  assert.match(f.stdout, /reed-town \(place\): reed town/);
  assert.match(f.stdout, /town-taken: Fictus takes the reed town/);
  assert.match(f.stdout, /march day 3 of 9, evening/);
  const j = JSON.parse(studio(root, "find", "--who", "fictus", "--json").stdout);
  assert.deepEqual(j.events.map((e: { event: string }) => e.event), ["march", "leave-lake", "town-taken", "on-the-ridge"]);
  assert.equal(j.about[0].facts[0].fact, "fictus-king");
  const t = studio(root, "timeline", "--campaign", "march");
  assert.equal(t.status, 0, t.stderr);
  assert.deepEqual(t.stdout.trim().split("\n").map((l) => l.match(/ (\S+): /)?.[1]), ["leave-lake", "town-taken", "on-the-ridge"]);
  assert.equal(studio(root, "find", "--place", "atlantis").status, 1);
  assert.equal(studio(root, "timeline", "--from", "March").status, 1);
  assert.equal(studio(root, "uses", "no-such-fact").status, 1);
  // The index is built in memory: nothing is written.
  assert.equal(existsSync(join(root, "content", "index")), false);
});

test("the verifier's packet gives an event's place and time with its facts' passages; its verdict lapses when the event changes", () => {
  const { root, put, read } = project();
  const r = studio(root, "packet", "town-taken");
  assert.equal(r.status, 0, r.stderr);
  const pk = JSON.parse(r.stdout);
  assert.deepEqual(pk.facts, []);
  const ev = pk.events[0];
  assert.equal(ev.event, "town-taken");
  assert.deepEqual(ev.where, { place: { name: "reed town", called: { fictus: "the reed town of the Umbrae" } }, sure: "stated", from_passages: ["fictus-1-1"] });
  assert.equal(ev.when.clock.day, 3);
  assert.equal(ev.when.part, "evening");
  assert.deepEqual(ev.passages.sort(), ["fictus-1-1", "fictus-1-2"]);
  assert.equal(pk.passages["fictus-1-2"].text, PASSAGES["1.2"]);
  // No quoted words, no claims.
  assert.doesNotMatch(r.stdout, /"words"|"claim"/);
  const all = JSON.parse(studio(root, "packet", "--unverified").stdout);
  assert.deepEqual(all.events.map((e: { event: string }) => e.event).sort(), ["leave-lake", "march", "on-the-ridge", "town-taken"]);

  const report = join(root, "report.json");
  writeFileSync(report, JSON.stringify([{ event: "town-taken", hash: ev.hash, verdict: "supported", reason: "1.1 [2] gives the third day and the town; 1.2 [1] the evening." }]));
  const v = studio(root, "verdict", report);
  assert.equal(v.status, 0, v.stderr);
  assert.equal(read("content/verdicts/events/town-taken.json").verdict, "supported");
  assert.equal(errors(root), "");
  assert.ok(!JSON.parse(studio(root, "packet", "--unverified").stdout).events.some((e: { event: string }) => e.event === "town-taken"));
  // Who stood there is judged with the rest: naming somebody lapses the verdict, and the packet gives the passages for it.
  assert.ok(!("there" in ev));
  put("content/events/town-taken.json", { ...read("content/events/town-taken.json"), there: [{ who: "fictus", from: ["third-day"] }] });
  assert.match(warnings(root), /verdicts\/events\/town-taken: verdict has lapsed/);
  assert.deepEqual(JSON.parse(studio(root, "packet", "town-taken").stdout).events[0].there, [{ who: "Fictus", from_passages: ["fictus-1-1"] }]);
  put("content/events/town-taken.json", { ...read("content/events/town-taken.json"), there: undefined });
  assert.equal(warnings(root).includes("lapsed"), false);
  // The place is now said to be reckoned: the verdict lapses, and a report for the old event is refused.
  put("content/events/town-taken.json", { ...read("content/events/town-taken.json"), where: { place: "reed-town", sure: "reckoned", from: ["third-day"] } });
  assert.match(warnings(root), /verdicts\/events\/town-taken: verdict has lapsed/);
  assert.equal(studio(root, "verdict", report).status, 1);
});
