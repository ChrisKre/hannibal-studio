/**
 * Packaging (#335): title and thumbnail options, and the public sources page. Every test builds its own project in a
 * temporary folder, with invented texts, facts and a book that must never reach content/ or library/.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";
import { type Fact, Project, type Script, scriptHash } from "../src/check/content.ts";
import { type Episode } from "../src/check/episodes.ts";
import { packagingProblems, sourcesData, sourcesLine, sourcesPage, thumbnailHtml } from "../src/app/packaging.ts";

const made: string[] = [];
const libraryBefore = process.env.HANNIBAL_LIBRARY;
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
  if (libraryBefore === undefined) delete process.env.HANNIBAL_LIBRARY;
  else process.env.HANNIBAL_LIBRARY = libraryBefore;
});

const BOOK_PAGE = "Fictus marched his sheep along the salt road for three whole days because the grass there was sweeter than anywhere else in the land.";

/** A free text with two passages, a book of the owner's (page 12), four facts, a script with a guess, and an episode. */
function project(opts: { bookVisible?: boolean; bookClaim?: string } = {}) {
  const root = mkdtempSync(join(tmpdir(), "hannibal-packaging-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    const p = join(root, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 2));
  };
  put("library/free/fictus/meta.json", { author: "Polybius", title: "Fictus", translator: "A. Nobody", language: "en", url: "https://example.org/fictus", licence: "invented" });
  put("library/free/fictus/1.1.txt", "[1] Fictus, king of nowhere, left the salt lake at dawn with nine hundred sheep.");
  put("library/free/fictus/1.2.txt", "[1] By evening Fictus had taken the reed town. [2] Some say it was the glass town instead.");
  put("content/sources/fictus-1-1.json", { document: "fictus", passage: "1.1" });
  put("content/sources/fictus-1-2.json", { document: "fictus", passage: "1.2" });
  put("library/private.json", { documents: { "doe-sheep-2020": { author: "Jane Doe", title: "Sheep of Nowhere", year: 2020 } } });
  put("content/sources/doe-sheep-2020-p12.json", { document: "doe-sheep-2020", passage: "p12" });
  if (opts.bookVisible) {
    const lib = join(root, "private-library");
    mkdirSync(join(lib, "doe-sheep-2020"), { recursive: true });
    writeFileSync(join(lib, "doe-sheep-2020", "meta.json"), JSON.stringify({ language: "en" }));
    writeFileSync(join(lib, "doe-sheep-2020", "p12.txt"), BOOK_PAGE);
    process.env.HANNIBAL_LIBRARY = lib;
  } else delete process.env.HANNIBAL_LIBRARY;
  const p = new Project(root);
  const fact = (id: string, f: Fact, verified = true) => {
    if (f.status === "compared" && p.factHash(f, id)) f.compared = { hash: p.factHash(f, id)! };
    put(`content/facts/${id}.json`, f);
    if (verified) put(`content/verdicts/${id}.json`, { fact: id, hash: p.verdictHash(f, id), verdict: "supported", reason: "It says so.", by: "fact-verifier", date: "2026-12-15" });
  };
  fact("sheep-leave", { claim: "Fictus left the salt lake with 900 sheep", kind: "event", sources: [{ source: "fictus-1-1", words: "left the salt lake at dawn with nine hundred sheep" }], status: "compared" });
  fact("town-falls", { claim: "Fictus took the reed town", kind: "event", sources: [{ source: "fictus-1-2", words: "By evening Fictus had taken the reed town" }], status: "compared", disputed_by: ["glass-town"] });
  fact("glass-town", { claim: "Some say it was the glass town", kind: "event", sources: [{ source: "fictus-1-2", words: "Some say it was the glass town instead" }], status: "compared", disputed_by: ["town-falls"] });
  fact("doe-sweet-grass", { claim: opts.bookClaim ?? "Doe thinks Fictus chose the road for its grass", kind: "event", sources: [{ source: "doe-sheep-2020-p12" }], status: "compared" }, !!opts.bookVisible);
  const script: Script = {
    title: "Test",
    beats: [
      { id: "b1", text: "Fictus zieht mit Schafen los. Neunhundert sind es.", see: "Sheep leave the lake", facts: ["sheep-leave"] },
      { id: "b2", text: "Am Abend fällt die Stadt. Andere sagen: die Glasstadt.", see: "The town's mark turns", facts: ["town-falls", "glass-town"], says_disputed: true },
      { id: "b3", text: "Vielleicht hatte er Hunger.", see: "A sheep looks up", without_fact: "guess" },
      { id: "b4", text: "Wegen des Grases, meint Doe.", see: "The road turns green", facts: ["doe-sweet-grass"] },
    ],
  };
  put("content/scripts/s.json", script);
  const review = () =>
    put("content/reviews/s.json", {
      script: "s",
      hash: scriptHash(p, script),
      by: "fact-checker",
      date: "2026-12-15",
      sentences: script.beats.flatMap((b) => (b.text ?? "").split(/(?<=\.)\s+/).map((text, i) => ({ beat: b.id, n: i + 1, text, verdict: "supported", reason: "ok" }))),
    });
  const episode = (e: Record<string, unknown> = {}) => put("content/episodes/fictus.json", { number: 1, title: "Fictus zieht los", span: { from: "300" }, question: "Why?", status: "draft", script: "s", ...e });
  put("content/scenes/fictus-scene.json", { stage: "nowhere", script: "s" });
  episode();
  return { root, p, put, review, episode };
}

const OPTIONS = {
  titles: [
    { id: "a", text: "900 Schafe verlassen den See", facts: ["sheep-leave"] },
    { id: "b", text: "Warum Schafe?", without_fact: "question" },
    { id: "c", text: "Fictus zieht los", without_fact: "label" },
  ],
  thumbnails: [
    { id: "a", scene: "fictus-scene", at: 3, words: "900 Schafe", facts: ["sheep-leave"] },
    { id: "b", scene: "fictus-scene", at: 5, zoom: 2, focus: [0.9, 0.1], words: "Warum?", without_fact: "question" },
    { id: "c", scene: "fictus-scene", at: 7, words: "Fictus", without_fact: "label" },
  ],
};

const problems = (t: ReturnType<typeof project>) => packagingProblems(t.p, t.p.read<Episode>("episodes", "fictus")!);

test("an episode without packaging has nothing to say about it", () => {
  const t = project();
  assert.deepEqual(problems(t), []);
});

test("three titles and three thumbnails, each resting on facts or claiming nothing, pass", () => {
  const t = project();
  t.episode({ packaging: OPTIONS });
  assert.deepEqual(problems(t), []);
});

test("a title or thumbnail that rests on nothing, or on a missing fact, is an error", () => {
  const t = project();
  const titles = [{ id: "a", text: "Ohne Grund" }, { id: "b", text: "Erfunden", facts: ["no-such-fact"] }, OPTIONS.titles[2]];
  const thumbnails = [{ ...OPTIONS.thumbnails[0], facts: [] }, OPTIONS.thumbnails[1], { ...OPTIONS.thumbnails[2], scene: "no-such-scene" }];
  t.episode({ packaging: { titles, thumbnails } });
  const errors = problems(t).filter((x) => x.level === "error").map((x) => x.text);
  assert.ok(errors.some((x) => x.startsWith('title "a" rests on nothing')));
  assert.ok(errors.some((x) => x.includes('"no-such-fact"')));
  assert.ok(errors.some((x) => x.startsWith('thumbnail "a" rests on nothing')));
  assert.ok(errors.some((x) => x.includes('"no-such-scene"')));
});

test("YouTube's limits: a title over 100 characters is refused, over 60 warned; a disputed fact and too many words are warned", () => {
  const t = project();
  const long = "Fictus ".repeat(15).trim();
  const medium = "Fictus zieht los und nimmt die Stadt am Abend, sagen manche, oder die Glasstadt";
  t.episode({ packaging: { ...OPTIONS, titles: [{ ...OPTIONS.titles[0], text: long }, { id: "b", text: medium, facts: ["town-falls"] }, OPTIONS.titles[2]], thumbnails: [{ ...OPTIONS.thumbnails[0], words: "Neunhundert Schafe gehen heute los" }, ...OPTIONS.thumbnails.slice(1)] } });
  const all = problems(t);
  assert.ok(all.some((x) => x.level === "error" && x.text.includes("YouTube allows 100")));
  assert.ok(all.some((x) => x.level === "warning" && x.text.includes("search shows about 60")));
  assert.ok(all.some((x) => x.level === "warning" && x.text.includes('disputed fact "town-falls"')));
  assert.ok(all.some((x) => x.level === "warning" && x.text.includes("read in a glance")));
});

test("the owner's pick must name an option; two options instead of three is a warning", () => {
  const t = project();
  t.episode({ packaging: { ...OPTIONS, titles: OPTIONS.titles.slice(0, 2), picked: { title: "z", thumbnail: "a" } } });
  const all = problems(t);
  assert.ok(all.some((x) => x.level === "error" && x.text.includes('title "z"')));
  assert.ok(all.some((x) => x.level === "warning" && x.text.includes("has 2 titles")));
  assert.ok(!all.some((x) => x.text.includes('thumbnail "a", which')));
});

test("the sources page quotes the free text, cites the owner's book by page without its words, and marks the guess and the dispute", () => {
  const t = project({ bookVisible: true });
  t.review();
  const d = sourcesData(t.p, "fictus");
  assert.deepEqual(d.draft, []);
  const html = sourcesPage(d);
  assert.ok(html.includes("„left the salt lake at dawn with nine hundred sheep“"));
  assert.ok(html.includes('<a href="https://example.org/fictus">Polybios 1.1, übersetzt von A. Nobody</a>'));
  assert.ok(html.includes("Jane Doe, Sheep of Nowhere (2020), S. 12"));
  assert.ok(html.includes("Doe thinks Fictus chose the road for its grass"), "the claim stands as the paraphrase");
  assert.ok(!html.includes("salt road for three whole days"), "never the book's words");
  assert.ok(html.includes("Vermutung"));
  assert.ok(html.includes("Quellen widersprechen sich"));
  assert.ok(html.includes("Hier sagen die Quellen Verschiedenes"));
  assert.ok(!html.includes("ENTWURF"));
  for (const s of ["Fictus zieht mit Schafen los.", "Neunhundert sind es.", "Vielleicht hatte er Hunger."]) assert.ok(html.includes(`<p class="satz">${s}</p>`));
});

test("a paraphrase that copies ten words of the book's page is left out of the page and named", () => {
  const t = project({ bookVisible: true, bookClaim: "Doe says Fictus marched his sheep along the salt road for three whole days" });
  t.review();
  const d = sourcesData(t.p, "fictus");
  assert.deepEqual(d.withheld, ["doe-sweet-grass"]);
  assert.ok(!sourcesPage(d).includes("salt road"));
  assert.ok(sourcesPage(d).includes("S. 12"), "the page is still cited");
});

test("the page is a draft while the review is missing, a fact is unverified, or the book cannot be compared", () => {
  const t = project();
  const d = sourcesData(t.p, "fictus");
  assert.ok(d.draft.includes("the fact-checker has not read the script"));
  assert.ok(d.draft.includes("1 facts are not verified yet"));
  assert.ok(d.draft.some((x) => x.includes("HANNIBAL_LIBRARY")));
  assert.ok(sourcesPage(d).includes("ENTWURF, nicht veröffentlichen."));
});

test("the description line appears once the page has an address", () => {
  const t = project();
  assert.equal(sourcesLine(t.p.read<Episode>("episodes", "fictus")!), undefined);
  t.episode({ packaging: { ...OPTIONS, sources_url: "https://example.org/quellen/fictus" } });
  assert.deepEqual(problems(t), []);
  assert.equal(sourcesLine(t.p.read<Episode>("episodes", "fictus")!), "Quellen zu jedem Satz dieser Folge: https://example.org/quellen/fictus");
  t.episode({ packaging: { ...OPTIONS, sources_url: "http://insecure" } });
  assert.ok(problems(t).some((x) => x.text.includes("https")));
});

test("a thumbnail's crop never shows past the still's edge, and long words get smaller", () => {
  const edge = thumbnailHtml({ id: "b", scene: "s", at: 1, zoom: 2, focus: [1, 0], words: "Warum?" }, "file:///still.png", "file:///Cinzel.ttf");
  // At zoom 2 the picture is 2560 × 1440; the furthest right and top it may go is left −1280, top 0.
  assert.ok(edge.includes("left:-1280.0px;top:0.0px;width:2560px;height:1440px"));
  const short = thumbnailHtml({ id: "a", scene: "s", at: 1, words: "Rom" }, "f", "g");
  const long = thumbnailHtml({ id: "a", scene: "s", at: 1, words: "Drei Tage zu spät" }, "f", "g");
  const size = (h: string) => Number(/font:900 (\d+)px/.exec(h)![1]);
  assert.equal(size(short), 118);
  assert.ok(size(long) < 118 && size(long) >= 72);
  assert.ok(long.includes("DREI TAGE ZU SPÄT"));
});
