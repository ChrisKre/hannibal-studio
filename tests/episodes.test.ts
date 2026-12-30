/**
 * Episodes and their status (#112). Every test builds its own project in a temporary folder, with invented texts,
 * facts and episodes that must never reach content/ or library/.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkProject, type Fact, Project, type Script, scriptHash } from "../src/check/content.ts";
import { checkEpisodes, episodeFacts, episodeNeeds, questionable } from "../src/check/episodes.ts";
import { classify } from "../src/check/size.ts";
import { Index } from "../src/check/query.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const PASSAGES: Record<string, string> = {
  "1.1": "[1] Fictus, king of nowhere, left the salt lake at dawn with nine hundred sheep. [2] On the third day he reached the reed town.",
  "1.2": "[1] By evening Fictus had taken the reed town. [2] Some say it was the glass town instead.",
};
const FACTS: Record<string, [string, string, string]> = {
  "sheep-leave": ["Fictus left the salt lake with 900 sheep", "1.1", "left the salt lake at dawn with nine hundred sheep"],
  "third-day": ["Fictus reached the reed town on the third day", "1.1", "On the third day he reached the reed town"],
  "town-falls": ["Fictus took the reed town by evening", "1.2", "By evening Fictus had taken the reed town"],
  "glass-town": ["Some say Fictus took the glass town", "1.2", "Some say it was the glass town instead"],
};

/** A project with four compared facts (two rivals), all verified, one script, a current review, and an episode at `outline`. */
function project() {
  const root = mkdtempSync(join(tmpdir(), "hannibal-episodes-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    const p = join(root, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 2));
  };
  const read = (rel: string) => JSON.parse(readFileSync(join(root, rel), "utf8"));
  put("library/free/fictus/meta.json", { author: "Nobody", title: "Fictus", translator: "Nobody", edition: "none", licence: "invented", url: "about:blank", language: "en" });
  for (const [n, t] of Object.entries(PASSAGES)) {
    put(`library/free/fictus/${n}.txt`, t);
    put(`content/sources/fictus-${n.replace(".", "-")}.json`, { document: "fictus", passage: n });
  }
  const p = new Project(root);
  for (const [id, [claim, n, words]] of Object.entries(FACTS)) {
    const f: Fact = { claim, kind: "event", sources: [{ source: `fictus-${n.replace(".", "-")}`, words }], status: "compared" };
    if (id === "town-falls") f.disputed_by = ["glass-town"];
    if (id === "glass-town") f.disputed_by = ["town-falls"];
    f.compared = { hash: p.factHash(f, id)! };
    put(`content/facts/${id}.json`, f);
    put(`content/verdicts/${id}.json`, { fact: id, hash: p.verdictHash(f, id), verdict: "supported", reason: "It says so.", by: "fact-verifier", date: "2026-12-07" });
  }
  const script: Script = {
    title: "Test",
    language: "de",
    beats: [
      { id: "b1", text: "Fictus zieht mit Schafen los.", see: "Sheep leave the lake", facts: ["sheep-leave"] },
      { id: "b2", text: "Am dritten Tag nimmt er die Stadt. Andere sagen: die Glasstadt.", see: "The town's mark turns", facts: ["third-day", "town-falls", "glass-town"], says_disputed: true },
    ],
  };
  put("content/scripts/s.json", script);
  const review = (verdict = "supported") =>
    put("content/reviews/s.json", {
      script: "s",
      hash: scriptHash(p, read("content/scripts/s.json")),
      by: "fact-checker",
      date: "2026-12-07",
      sentences: [
        { beat: "b1", n: 1, text: "Fictus zieht mit Schafen los.", verdict: "supported", reason: "1.1" },
        { beat: "b2", n: 1, text: "Am dritten Tag nimmt er die Stadt.", verdict, reason: "1.1, 1.2" },
        { beat: "b2", n: 2, text: "Andere sagen: die Glasstadt.", verdict: "supported", reason: "1.2" },
      ],
    });
  review();
  const sign = (id: string) => put(`content/checks/${id}.json`, { fact: id, hash: p.factHash(read(`content/facts/${id}.json`), id), date: "2026-12-07" });
  const episode = (e: Record<string, unknown>) => put("content/episodes/fictus.json", { number: 1, title: "Fictus zieht los", span: { from: "300-03", to: "300-04" }, question: "Why the sheep?", threads: ["sheep"], status: "outline", ...e });
  episode({});
  const errors = () => checkProject(root).filter((i) => i.level === "error" && i.where.startsWith("episodes/"));
  return { root, p, put, read, review, sign, episode, errors };
}

test("an outline needs a number, title, span and question; nothing else", () => {
  const t = project();
  assert.deepEqual(t.errors(), []);
  t.put("content/episodes/fictus.json", { status: "outline" });
  const texts = t.errors().map((i) => i.text).join("\n");
  for (const w of ["number", "title", "question", "span"]) assert.match(texts, new RegExp(`"${w}"`));
  t.episode({ status: "finished" });
  assert.match(t.errors()[0].text, /must be one of: outline, draft, review, locked, published/);
});

test("names must exist: events, script, brief, scene; numbers are unique", () => {
  const t = project();
  t.episode({ events: ["nowhere"], script: "missing", brief: "b", scene: "x" });
  const texts = t.errors().map((i) => i.text).join("\n");
  assert.match(texts, /events names "nowhere"/);
  assert.match(texts, /"script" names "missing"/);
  assert.match(texts, /"brief" names "b", which is not in content\/briefs\//);
  assert.match(texts, /"scene" names "x"/);
  t.episode({});
  t.put("content/episodes/other.json", { ...t.read("content/episodes/fictus.json") });
  assert.match(t.errors().map((i) => i.text).join("\n"), /same number \(1\)/);
});

test("draft needs a script; it may rest on unverified facts", () => {
  const t = project();
  t.episode({ status: "draft" });
  assert.match(t.errors()[0].text, /lacks a script/);
  t.episode({ status: "draft", script: "s" });
  t.put("content/reviews/s.json", "{}");
  rmSync(join(t.root, "content/reviews/s.json"));
  rmSync(join(t.root, "content/verdicts/sheep-leave.json"));
  assert.deepEqual(t.errors(), []);
});

test("a disputed fact told as plain holds back the release, not the film", () => {
  const t = project();
  const s = t.read("content/scripts/s.json");
  delete s.beats[1].says_disputed;
  t.put("content/scripts/s.json", s);
  const open = /2 disputed facts in the script told as disputed, or marked with a reason/;
  const texts = () => t.errors().map((i) => i.text).join("\n");
  for (const status of ["draft", "review"]) {
    t.episode({ status, script: "s" });
    assert.deepEqual(t.errors(), [], status);
  }
  t.episode({ status: "locked", script: "s" });
  assert.match(texts(), open);
  s.beats[1].dispute_not_told = { "town-falls": "Said in the beat itself.", "glass-town": "Said in the beat itself." };
  t.put("content/scripts/s.json", s);
  assert.doesNotMatch(texts(), open);
});

test("review needs a current review without unsupported sentences; draft says when it is due", () => {
  const t = project();
  t.episode({ status: "draft", script: "s" });
  const due = checkProject(t.root).filter((i) => i.where === "episodes/fictus");
  assert.match(due[0].text, /ready for review/);
  t.episode({ status: "review", script: "s" });
  assert.deepEqual(t.errors(), []);
  t.review("unsupported");
  assert.match(t.errors()[0].text, /lacks 1 unsupported sentence rewritten \(b2 #1\)/);
  t.review();
  const s = t.read("content/scripts/s.json");
  s.beats[0].text = "Fictus zieht mit vielen Schafen los.";
  t.put("content/scripts/s.json", s);
  assert.match(t.errors()[0].text, /new review by the fact-checker/);
});

test("questionable: a rival, one modern book alone, ever doubted by the verifier", () => {
  const t = project();
  assert.deepEqual(questionable(t.p, "sheep-leave"), []);
  assert.deepEqual(questionable(t.p, "town-falls"), ["has a rival"]);
  const v = t.read("content/verdicts/sheep-leave.json");
  t.put("content/verdicts/sheep-leave.json", { ...v, doubted: true });
  assert.deepEqual(questionable(t.p, "sheep-leave"), ["the verifier found it partly or unsupported"]);
  t.put("library/private.json", { documents: { "modern-book": { author: "A", title: "B", year: 2000 } } });
  t.put("content/sources/modern-book-p12.json", { document: "modern-book", passage: "p12" });
  t.put("content/facts/modern.json", { claim: "A historian thinks so", kind: "event", sources: [{ source: "modern-book-p12" }], status: "from memory" });
  assert.deepEqual(questionable(t.p, "modern"), ["rests on one modern book alone"]);
});

test("questionable: a page of the owner's book read by text recognition", () => {
  const t = project();
  const lib = mkdtempSync(join(tmpdir(), "hannibal-episodes-lib-"));
  made.push(lib);
  mkdirSync(join(lib, "modern-book"), { recursive: true });
  writeFileSync(join(lib, "modern-book", "p12.txt"), "An invented page.");
  writeFileSync(join(lib, "modern-book", "pages.json"), JSON.stringify({ pages: [{ printed: 12, pdf: 14, read: "recognition" }, { printed: 13, pdf: 15, read: "text layer" }] }));
  t.put("content/sources/modern-book-p12.json", { document: "modern-book", passage: "p12" });
  t.put("content/sources/fictus-ocr.json", { document: "modern-book", passage: "p13" });
  t.put("content/facts/ocr.json", { claim: "x", kind: "event", sources: [{ source: "modern-book-p12" }, { source: "fictus-1-1" }], status: "from memory" });
  t.put("content/facts/clean.json", { claim: "y", kind: "event", sources: [{ source: "fictus-ocr" }, { source: "fictus-1-1" }], status: "from memory" });
  const was = process.env.HANNIBAL_LIBRARY;
  process.env.HANNIBAL_LIBRARY = lib;
  try {
    assert.deepEqual(questionable(t.p, "ocr"), ["read by text recognition"]);
    assert.deepEqual(questionable(t.p, "clean"), []);
  } finally {
    if (was === undefined) delete process.env.HANNIBAL_LIBRARY;
    else process.env.HANNIBAL_LIBRARY = was;
  }
});

test("locked needs every questionable fact signed and a signed sample", () => {
  const t = project();
  t.episode({ status: "locked", script: "s" });
  const texts = t.errors().map((i) => i.text).join("\n");
  assert.match(texts, /2 questionable facts \(glass-town, town-falls\)/);
  assert.match(texts, /"sample" of 2 facts/);
  t.sign("town-falls");
  t.sign("glass-town");
  t.episode({ status: "locked", script: "s", sample: ["sheep-leave", "nowhere"] });
  const now = t.errors().map((i) => i.text).join("\n");
  assert.match(now, /does not use nowhere/);
  assert.match(now, /signature on 1 sample fact \(sheep-leave\)/);
  t.episode({ status: "locked", script: "s", sample: ["sheep-leave", "third-day"] });
  t.sign("sheep-leave");
  t.sign("third-day");
  assert.deepEqual(t.errors(), []);
  // A change to the script lapses its review: a locked episode is back to needing review.
  const s = t.read("content/scripts/s.json");
  s.beats[0].text = "Fictus zieht los.";
  t.put("content/scripts/s.json", s);
  assert.match(t.errors()[0].text, /is locked, but lacks a new review/);
});

test("published needs a date, a link and the facts it used; a later change asks for a correction note", () => {
  const t = project();
  for (const f of Object.keys(FACTS)) t.sign(f);
  t.episode({ status: "published", script: "s", sample: ["sheep-leave", "third-day"] });
  const texts = t.errors().map((i) => i.text).join("\n");
  for (const w of ["published.date", "published.url", "published.facts"]) assert.match(texts, new RegExp(w.replace(".", "\\.")));
  const facts = episodeFacts(t.p, t.read("content/episodes/fictus.json"));
  assert.deepEqual(facts, ["glass-town", "sheep-leave", "third-day", "town-falls"]);
  t.episode({ status: "published", script: "s", published: { date: "2027-01-31", url: "https://example.invalid/v", facts } });
  assert.deepEqual(t.errors(), []);
  const f = t.read("content/facts/third-day.json");
  t.put("content/facts/third-day.json", { ...f, claim: "Fictus reached the reed town on day three" });
  const warned = checkProject(t.root).filter((i) => i.where === "episodes/fictus").map((i) => i.text).join("\n");
  assert.match(warned, /changed since the owner signed them: third-day\. Does the video need a correction note/);
  t.episode({ status: "draft", script: "s", published: { date: "2027-01-31", url: "https://example.invalid/v", facts } });
  assert.match(t.errors()[0].text, /has "published" but its status is not published/);
});

test("uses names published episodes by the facts they listed; status says what each episode still needs", () => {
  const t = project();
  t.episode({ status: "published", script: "s", published: { date: "2027-01-31", url: "https://example.invalid/v", facts: ["sheep-leave", "old-fact"] } });
  const ix = new Index(t.root);
  assert.deepEqual(ix.uses("sheep-leave").episodes, [{ episode: "fictus", status: "published", published: "2027-01-31" }]);
  assert.deepEqual(ix.episodesOf.get("old-fact"), [{ episode: "fictus", status: "published", published: "2027-01-31" }]);
  t.episode({ status: "draft", script: "s" });
  assert.deepEqual(new Index(t.root).uses("sheep-leave").episodes, [{ episode: "fictus", status: "draft" }]);
  assert.deepEqual(episodeNeeds(t.p, t.read("content/episodes/fictus.json")), { next: "review", needs: [] });
  t.episode({ status: "outline" });
  assert.deepEqual(episodeNeeds(t.p, t.read("content/episodes/fictus.json")).needs, ['a script: name it in "script"']);
  const r = spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), "status"], { env: { ...process.env, HANNIBAL_ROOT: t.root }, encoding: "utf8" });
  assert.match(r.stdout, /Episodes:\n {3}1 fictus \(Fictus zieht los\): outline; for draft it needs a script/);
  const u = spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), "uses", "sheep-leave"], { env: { ...process.env, HANNIBAL_ROOT: t.root }, encoding: "utf8" });
  assert.match(u.stdout, /script {2}s \/ b1/);
  assert.equal(checkEpisodes(t.p).length, 0);
});

test("the size rule makes every episode change big, so status changes wait for the owner", () => {
  const s = classify([{ filename: "content/episodes/alps.json", status: "modified", additions: 1, deletions: 1 }]);
  assert.equal(s.size, "big");
  assert.match(s.reasons[0], /owner's/);
});

test("the verdict command keeps that a fact was once doubted", () => {
  const t = project();
  const f = t.read("content/facts/sheep-leave.json");
  const hash = t.p.verdictHash(f, "sheep-leave");
  const run = (verdict: string) => {
    const file = join(t.root, "report.json");
    writeFileSync(file, JSON.stringify([{ fact: "sheep-leave", hash, verdict, reason: "Judged again." }]));
    return spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), "verdict", file], { env: { ...process.env, HANNIBAL_ROOT: t.root }, encoding: "utf8" });
  };
  assert.equal(run("supported").status, 0);
  assert.equal(t.read("content/verdicts/sheep-leave.json").doubted, undefined);
  run("partly");
  run("supported");
  assert.equal(t.read("content/verdicts/sheep-leave.json").doubted, true);
  assert.ok(questionable(t.p, "sheep-leave").length);
});

test("an outline's parts name the episode's events and real facts, and rivals together (#28)", () => {
  const t = project();
  t.put("content/events/sheep-march.json", { title: "Fictus leaves the salt lake", facts: ["sheep-leave"] });
  t.put("content/events/reed-town.json", { title: "The reed town falls", facts: ["town-falls", "glass-town"], part_of: "sheep-march" });
  t.put("content/events/elsewhere.json", { title: "Somewhere else", facts: ["third-day"] });
  const part = (q: unknown[], events = ["reed-town"]) => ({ id: "a", title: "Die Stadt", minutes: 1, events, questions: q });
  const warnings = () => checkProject(t.root).filter((i) => i.level === "warning" && i.where === "episodes/fictus").map((i) => i.text);
  t.episode({ events: ["sheep-march"], parts: [part([{ ask: "Which town?", facts: ["town-falls", "glass-town"] }, { ask: "Why?", missing: "1.3" }])] });
  assert.deepEqual(t.errors(), []);
  assert.deepEqual(warnings().filter((w) => w.includes("part")), []);
  t.episode({ events: ["sheep-march"], parts: [part([{ ask: "Which town?", facts: ["town-falls", "nope"] }, { ask: "Why?" }], ["elsewhere", "nowhere"])] });
  const texts = t.errors().map((i) => i.text).join("\n");
  assert.match(texts, /names "elsewhere", which is neither one of the episode's events nor part of one/);
  assert.match(texts, /names "nowhere", which is not an event/);
  assert.match(texts, /names "nope", which is not a fact/);
  assert.match(texts, /"Why\?": names no facts; say what is "missing"/);
  t.episode({ events: ["sheep-march"], parts: [part([{ ask: "Which town?", facts: ["town-falls"] }]), { ...part([]), minutes: 0 }] });
  assert.match(warnings().join("\n"), /disputed fact "town-falls" without its rival \(glass-town\)/);
  assert.match(t.errors().map((i) => i.text).join("\n"), /part "a" appears twice[\s\S]*needs "minutes"/);
});
