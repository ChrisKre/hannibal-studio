/**
 * The series plan on the Episode pages (#233): the page data carries the showrunner's plan, open setups and unknown
 * episodes; the owner's comments on it become one issue a night for the showrunner. Invented episodes, facts and
 * comments only, in temporary folders.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";
import { Project } from "../src/check/content.ts";
import { pagesData } from "../src/app/pages.ts";
import { anchor, namesOf, seriesIssue, target } from "../src/app/series.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const URL = "https://example.invalid/page";

function project(plan?: unknown) {
  const root = mkdtempSync(join(tmpdir(), "hannibal-series-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), JSON.stringify(data, null, 2));
  };
  put("content/facts/goat-count.json", { claim: "Nine goats", kind: "number", sources: [], status: "draft" });
  put("content/entities/fictus.json", { kind: "person", name: "Fictus of Nowhere" });
  const base = { span: { from: "300" }, question: "Why?", threads: ["goats"], status: "outline" };
  put("content/episodes/one.json", { ...base, number: 1, title: "Eins", sets_up: [{ thread: "goats", events: [] }] });
  put("content/episodes/two.json", { ...base, number: 2, title: "Zwei" });
  if (plan) put("content/series/plan.json", plan);
  return { root, p: new Project(root), put };
}

const PLAN = {
  run: "hand-1", date: "2026-12-08",
  arcs: [
    { id: "goats", title: "Die Ziegen", tells: "They come back", steps: [{ episode: "two", what: "nine goats", facts: ["goat-count"] }, { episode: "one", what: "first goat", facts: [] }] },
    { id: "lost", title: "Verloren", steps: [{ episode: "one", what: "a loose end", facts: [] }] },
  ],
  introductions: [{ id: "fictus", entity: "fictus", episode: "one", keep: true, facts: [] }, { id: "nemo", name: "Nemo", episode: "two", keep: false, facts: [], gap: "no entity" }],
  episodes: {
    one: { blocks: [{ id: "recap", kind: "recap", minutes: 1, what: "w", facts: ["goat-count"] }, { id: "setup", kind: "setup", what: "a loose end", arc: "lost", facts: [] }, { id: "setup-2", kind: "setup", what: "first goat", arc: "goats", facts: [] }] },
    gone: { blocks: [] },
  },
  ideas: [{ id: "bell", what: "A goat bell in every recap", episodes: ["one", "two"], facts: [] }],
  research: [{ id: "r", ask: "Where the goats came from", for: ["one"] }],
  replies: [{ comment: "c1", state: "declined", why: "No source" }],
};

test("Series: the page data carries the plan in series order, names, facts, open setups and unknown episodes", () => {
  const d = pagesData(project(PLAN).p, "x");
  const s = d.series!;
  assert.deepEqual(s.order, ["one", "two"]);
  assert.deepEqual(s.unknown, ["gone"]);
  assert.deepEqual(s.introductions.map((x) => x.name), ["Fictus of Nowhere", "Nemo"]);
  assert.equal(d.facts["goat-count"]!.claim, "Nine goats", "facts the plan names reach the page's facts");
  assert.deepEqual(s.openSetups, [
    { episode: "one", what: "goats", from: "outline" },
    { episode: "one", what: "Verloren: a loose end", from: "plan" },
  ], "the goats setup is paid off by a later step of its arc; the loose end is not");
  assert.equal(s.replies[0]!.state, "declined");
});

test("Series: without a plan file the page has no Series tab", () => {
  assert.equal(pagesData(project().p, "x").series, null);
});

test("Series: comments on arcs, blocks and ideas become one showrunner issue; filed ones and the overview's are left out", () => {
  const t = project(PLAN);
  const c = (id: string, on: string, text: string) => ({ id, on, text, at: `2026-12-08T22:0${id.slice(1)}:00Z` });
  const store = {
    notes: { comments: [c("c1", "series:goats", "Mehr Ziegen"), c("c2", "series", "Merge 1 and 2")] },
    items: [
      { page: "series", kind: "comment" as const, item: c("c3", "series:one:recap", "Kürzer") },
      { page: "series", kind: "comment" as const, item: c("c4", "series:idea:bell", "Ja\nunbedingt") },
      { page: "series", kind: "tick" as const, on: "series:lost", item: { ok: true, at: "2026-12-08T22:09:00Z" } },
      { page: "one", kind: "comment" as const, item: c("c5", "series:goats", "on another page: not the series page") },
    ],
  };
  const i = seriesIssue(store, URL, "2026-12-09", namesOf(t.root))!;
  assert.equal(i.title, "Showrunner: the owner's series plan comments of 2026-12-09");
  assert.deepEqual(i.labels, ["story", "lane:script"]);
  assert.deepEqual(i.comments, ["c1", "c3", "c4"]);
  assert.deepEqual(i.ticks, [{ on: "series:lost", at: "2026-12-08T22:09:00Z" }]);
  assert.match(i.body, /### Arcs\n\n- \[ \] Arc `goats` \(Die Ziegen\), \[on the page\]\(https:\/\/example\.invalid\/page#series\)[^\n]*\n  > Mehr Ziegen/);
  assert.match(i.body, /Block `one:recap` \(one, recap, 1 min\), \[on the page\]\(https:\/\/example\.invalid\/page#one\/series\)/);
  assert.match(i.body, /> Ja\n  > unbedingt/);
  assert.match(i.body, /Ticked "Agree"[^]*Arc `lost` \(Verloren\)/);
  assert.match(i.body, /`replies`/);
  // Written back: nothing new until the owner writes again; a later tick is listed again.
  const back = { ...store, issues: { comments: { c1: { issue: 9 }, c3: { issue: 9 }, c4: { issue: 9 } }, ticks: { "series:lost": { issue: 9, at: "2026-12-08T22:09:00Z" } } } };
  assert.equal(seriesIssue(back, URL, "2026-12-10"), null);
  back.items.push({ page: "series", kind: "tick", on: "series:lost", item: { ok: false, at: "2026-12-09T08:00:00Z" } });
  assert.match(seriesIssue(back, URL, "2026-12-10")!.body, /Tick taken back[^]*Arc `lost`/);
});

test("Series: what a comment is on, and where it links", () => {
  assert.deepEqual(target("series:goats"), { kind: "arc", id: "goats" });
  assert.deepEqual(target("series:idea:bell"), { kind: "idea", id: "bell" });
  assert.deepEqual(target("series:one:setup-2"), { kind: "block", id: "setup-2", episode: "one" });
  assert.equal(anchor("series:one:setup-2", URL), `${URL}#one/series`);
});
