/**
 * The episode pages (#114). Every test builds its own project in a temporary folder, with invented texts, facts and
 * episodes that must never reach content/ or library/.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";
import { type Fact, Project, type Script, scriptHash } from "../src/check/content.ts";
import { boardsOf, keepPictures, packBoards, type PackedPicture, pagesData, pagesSeries, writePages } from "../src/app/pages.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const PASSAGE = "[1] Fictus, king of nowhere, left the salt lake at dawn with nine hundred sheep. [2] Some say it was eight hundred.";

function project() {
  const root = mkdtempSync(join(tmpdir(), "hannibal-pages-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    const p = join(root, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 2));
  };
  put("library/free/fictus/meta.json", { author: "Nobody", title: "Fictus", language: "en" });
  put("library/free/fictus/1.1.txt", PASSAGE);
  put("content/sources/fictus-1-1.json", { document: "fictus", passage: "1.1" });
  const p = new Project(root);
  const facts: Record<string, [string, string]> = {
    "sheep-900": ["Fictus left with 900 sheep", "left the salt lake at dawn with nine hundred sheep"],
    "sheep-800": ["Some say 800 sheep", "Some say it was eight hundred"],
  };
  for (const [id, [claim, words]] of Object.entries(facts)) {
    const f: Fact = { claim, kind: "number", sources: [{ source: "fictus-1-1", words }], status: "compared", disputed_by: [id === "sheep-900" ? "sheep-800" : "sheep-900"] };
    f.compared = { hash: p.factHash(f, id)! };
    put(`content/facts/${id}.json`, f);
    if (id === "sheep-900") put(`content/verdicts/${id}.json`, { fact: id, hash: p.verdictHash(f, id), verdict: "supported", reason: "It says so.", by: "fact-verifier", date: "2026-12-07" });
  }
  put("content/entities/salt-lake.json", { kind: "place", name: "The salt lake" });
  put("content/events/sheep-leave.json", { title: "Fictus leaves the lake", facts: ["sheep-900", "sheep-800"], where: { place: "salt-lake", sure: "certain" } });
  const script: Script = { title: "T", language: "de", beats: [{ id: "b1", text: "Fictus zieht los. Mit neunhundert Schafen.", see: "Sheep leave", facts: ["sheep-900"] }] };
  put("content/scripts/s.json", script);
  put("content/reviews/s.json", {
    script: "s", hash: scriptHash(p, script), by: "fact-checker", date: "2026-12-07",
    sentences: [
      { beat: "b1", n: 1, text: "Fictus zieht los.", verdict: "supported", reason: "1.1" },
      { beat: "b1", n: 2, text: "Mit neunhundert Schafen.", verdict: "partly", reason: "1.1 gives 900, 1.2 gives 800" },
    ],
  });
  const base = { span: { from: "300" }, question: "Why?", threads: ["sheep"], status: "outline" };
  put("content/episodes/one.json", {
    ...base, number: 1, title: "Eins", events: ["sheep-leave"], gaps: ["The return (#9)"],
    sets_up: [{ thread: "sheep", events: ["sheep-leave"] }, { thread: "lake", events: ["sheep-leave"] }],
    parts: [{ id: "p1", title: "Los", minutes: 2.5, tells: "He leaves.", events: ["sheep-leave"], questions: [{ ask: "How many?", facts: ["sheep-900", "sheep-800"] }, { ask: "Why?", missing: "Fictus 2.1 (#7)" }] }],
  });
  put("content/episodes/two.json", { ...base, number: 2, title: "Zwei", status: "draft", script: "s", pays_off: [{ thread: "sheep", events: [], recalls: ["one"] }] });
  return { root, p, put };
}

test("a listening page: its link, both scripts it reads, and a mark when it reads an older script", () => {
  const t = project();
  t.put("content/scripts/s-two.json", { title: "T2", language: "de", beats: [{ id: "c1", text: "Er kommt an.", see: "A lake", facts: ["sheep-800"] }] });
  const url = "https://claude.ai/artifact/invented";
  t.put("content/listening.json", { two: { url, scripts: ["s", "s-two"] } });
  const at = (id: string) => pagesData(new Project(t.root), "2026-12-07T00:00:00Z").episodes.find((e) => e.id === id)!;
  const two = at("two");
  assert.deepEqual(two.listen, { url, old: false });
  assert.deepEqual([two.script!.id, ...two.more.map((x) => x.id)], ["s", "s-two"]);
  assert.equal(two.counts.beats, 2);
  assert.ok(two.facts.includes("sheep-800"));
  assert.ok(two.links.some((l) => l.url === url));
  assert.equal(at("one").listen, undefined);
  t.put("content/listening.json", { two: { url, scripts: ["s-before", "s-two"] } });
  assert.deepEqual(at("two").listen, { url, old: true });
  assert.deepEqual(at("two").more, []);
});

test("every episode of the series has a listening page that reads its script of today", () => {
  const d = pagesData(new Project(join(import.meta.dirname, "..")), "2026-12-30T00:00:00Z", []);
  assert.deepEqual(d.episodes.filter((e) => e.script && (!e.listen || e.listen.old)).map((e) => e.id), []);
});

test("an outline episode: parts, counts, open questions, setups paid off or not, links", () => {
  const t = project();
  const d = pagesData(t.p, "2026-12-07T00:00:00Z");
  const one = d.episodes.find((e) => e.id === "one")!;
  assert.deepEqual(d.episodes.map((e) => e.number), [1, 2]);
  assert.equal(one.minutes, 2.5);
  assert.equal(one.lengthFrom, "parts");
  assert.deepEqual(one.counts, { beats: 1, facts: 2, unverified: 1, questionable: 2, open: 1 });
  assert.deepEqual(one.toApprove, ["sheep-800", "sheep-900"]);
  assert.match(one.open[0].ask, /Missing: Fictus 2\.1 \(#7\)/);
  assert.deepEqual(one.setsUp.map((s) => [s.thread, s.paidBy]), [["sheep", ["two"]], ["lake", []]]);
  assert.deepEqual(one.links.filter((l) => l.label.startsWith("#")).map((l) => l.label), ["#7", "#9"]);
  assert.equal(d.facts["sheep-900"].status, "verified");
  assert.equal(d.facts["sheep-800"].status, "compared");
  assert.deepEqual(d.facts["sheep-800"].questionable, ["has a rival"]);
  assert.equal(d.events["sheep-leave"].where, "The salt lake (certain)");
  assert.deepEqual(one.needs, ['a script: name it in "script"']);
});

test("a draft episode: beats with the fact-checker's verdict per sentence, and its lapse", () => {
  const t = project();
  let two = pagesData(t.p, "x").episodes.find((e) => e.id === "two")!;
  assert.equal(two.script!.reviewed, "current");
  assert.deepEqual(two.script!.beats[0].sentences.map((s) => s.verdict), ["supported", "partly"]);
  assert.equal(two.script!.beats[0].sentences[1].reason, "1.1 gives 900, 1.2 gives 800");
  assert.deepEqual(two.script!.beats[0].warnings, ["uses a disputed fact without saying so"]);
  assert.equal(two.lengthFrom, "script");
  assert.deepEqual(two.paysOff, [{ thread: "sheep", events: [], recalls: ["one"] }]);
  t.put("content/scripts/s.json", { title: "T", beats: [{ id: "b1", text: "Fictus zieht weit los.", facts: ["sheep-900"], says_disputed: true }] });
  two = pagesData(t.p, "x").episodes.find((e) => e.id === "two")!;
  assert.equal(two.script!.reviewed, "lapsed");
  assert.equal(two.script!.beats[0].sentences[0].verdict, undefined);
  assert.deepEqual(two.script!.beats[0].warnings, []);
});

test("the data carries no passage text and no quoted words; pages writes the page and its data", () => {
  const t = project();
  const out = join(t.root, "out");
  const log = console.log;
  console.log = () => {};
  try {
    assert.equal(writePages(t.root, [out]), 0);
  } finally {
    console.log = log;
  }
  assert.ok(existsSync(join(out, "index.html")));
  const json = readFileSync(join(out, "data", "pages.json"), "utf8");
  for (const w of ["salt lake at dawn", "Some say it was eight hundred"]) assert.ok(!json.includes(w), w);
  assert.equal(JSON.parse(json).episodes.length, 2);
});

test("a series with a folder of its own: its own page, links into its folder, the shared look named once", () => {
  const repo = join(import.meta.dirname, "..");
  assert.deepEqual(pagesSeries(repo).folder, "");
  assert.equal(pagesSeries(repo).nightly, true);
  const own = pagesSeries(join(repo, "series", "stuttgart"));
  assert.equal(own.folder, "series/stuttgart/");
  assert.equal(own.nightly, false, "no run picks its comments up unless its settings say so");
  assert.notEqual(own.page, pagesSeries(repo).page, "never the page of another series");
  const d = pagesData(new Project(join(repo, "series", "stuttgart")), "x", []);
  assert.equal(d.elements, null);
  assert.match(d.shared_elements!, /#elements$/);
  for (const e of d.episodes) assert.match(e.links[0]!.url, /\/series\/stuttgart\/content\/episodes\//);
  assert.equal(pagesData(project().p, "x").shared_elements, undefined);
});

test("a storyboard without a scene shows its drawn pictures", () => {
  const t = project();
  t.put("content/briefs/s.json", { script: "s", episode: "two", version: 2, beats: [{ id: "b1", sources: [] }, { id: "b2", sources: [] }] });
  t.put("renders/boards/s/v1/b2.jpg", "old");
  t.put("renders/boards/s/v2/b1.jpg", "one");
  t.put("renders/boards/s/v2/b1-2.png", "two");
  const [b1, b2] = boardsOf(t.root, "two")[0]!.beats;
  assert.equal(b1!.still_file, "stills/two/v2/b1.jpg");
  assert.equal(b1!.also_file, "stills/two/v2/b1-2.png");
  assert.equal(b2!.still_file, null, "never the picture of another version");
});

test("a storyboard's pictures go into one file; other files stay", () => {
  const t = project();
  t.put("content/briefs/s.json", { script: "s", episode: "two", version: 2, beats: [{ id: "b1", sources: [] }, { id: "b2", sources: [] }] });
  for (const f of ["stills/two/v2/b1.jpg", "stills/two/v2/b1-2.png", "stills/blocks/ram.jpg"]) t.put(`out/${f}`, `picture ${f}`);
  t.put("renders/boards/s/v2/b1.jpg", "one");
  t.put("renders/boards/s/v2/b1-2.png", "two");
  const boards = boardsOf(t.root, "two");
  const dir = join(t.root, "out");
  assert.equal(packBoards(dir, { episodes: [{ id: "two", boards }] as unknown as ReturnType<typeof pagesData>["episodes"] }), 1);
  assert.equal(boards[0]!.pack, "stills/two/s-v2.json");
  const pictures = JSON.parse(readFileSync(join(dir, boards[0]!.pack!), "utf8")) as PackedPicture[];
  assert.deepEqual(pictures.map((x) => [x.file, x.type]), [["stills/two/v2/b1.jpg", "image/jpeg"], ["stills/two/v2/b1-2.png", "image/png"]]);
  assert.match(Buffer.from(pictures[0]!.base64, "base64").toString(), /picture stills\/two\/v2\/b1\.jpg/, "what ffmpeg cannot read stays as it is");
  assert.ok(!existsSync(join(dir, "stills/two/v2/b1.jpg")));
  assert.ok(existsSync(join(dir, "stills/blocks/ram.jpg")));
});

test("a build without pictures keeps those of the live page, of the same version only", () => {
  const board = (version: number, more = {}) => ({ episodes: [{ id: "two", boards: [{ id: "s", version, beats: [{ id: "b1", still_file: null, ...more }] }] }] }) as unknown as Parameters<typeof keepPictures>[0];
  const live = board(2, { still_file: "stills/two/v2/b1.jpg" });
  live.episodes[0]!.boards[0]!.pack = "stills/two/s-v2.json";
  const same = board(2), newer = board(3);
  assert.equal(keepPictures(same, live), 1);
  assert.equal(same.episodes[0]!.boards[0]!.pack, "stills/two/s-v2.json");
  assert.equal(same.episodes[0]!.boards[0]!.beats[0]!.still_file, "stills/two/v2/b1.jpg");
  assert.equal(keepPictures(newer, live), 0);
});
