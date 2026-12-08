/**
 * The series plan check (#234). Invented episodes, people, facts and plans in temporary folders: held out from the
 * real plan, which the check was not fitted against.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { Project } from "../src/check/content.ts";
import { checkSeriesPlan, openSeriesComments, type SeriesPlan } from "../src/check/series.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const fact = (claim: string) => ({ claim, kind: "event", status: "from memory" });

/** Three episodes of a made-up war; the second in production, so 2 and 3 are firm. Episode 2 has two parts and a script. */
function project(plan?: SeriesPlan): string {
  const root = mkdtempSync(join(tmpdir(), "series-"));
  made.push(root);
  const put = (rel: string, v: unknown) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), JSON.stringify(v));
  };
  const ep = (number: number, more: Record<string, unknown> = {}) => ({ number, title: `Teil ${number}`, status: "outline", span: { from: "300" }, question: "Warum?", ...more });
  put("content/episodes/a.json", ep(1));
  put("content/episodes/b.json", ep(2, { script: "b-s", parts: [{ id: "anfang", title: "Anfang", minutes: 9, events: [], questions: [] }, { id: "ende", title: "Ende", minutes: 10, events: [], questions: [] }] }));
  put("content/episodes/c.json", ep(3));
  put("content/production.json", { episode: "b" });
  put("content/scripts/b-s.json", { title: "B", beats: [{ id: "eins", text: "Am Fluss wartet schon Marcus Varro." }] });
  for (const f of ["fleet-sails", "king-dies", "varro-elected"]) put(`content/facts/${f}.json`, fact(f));
  put("content/entities/varro.json", { kind: "person", name: "Marcus Varro", names: { annals: "Varro the Elder" } });
  put("content/entities/tullia.json", { kind: "person", name: "Tullia" });
  if (plan) put("content/series/plan.json", plan);
  return root;
}

const run = (plan?: SeriesPlan) => checkSeriesPlan(new Project(project(plan)));
const texts = (plan?: SeriesPlan, level?: string) => run(plan).filter((i) => !level || i.level === level).map((i) => `${i.where}: ${i.text}`);

/** A plan with nothing wrong in it. */
const good = (): SeriesPlan => ({
  run: "t",
  arcs: [{ id: "die-flotte", steps: [{ episode: "a", facts: ["fleet-sails"] }, { episode: "c", facts: ["fleet-sails"] }] }],
  introductions: [{ id: "varro", entity: "varro", episode: "b", keep: true, facts: ["varro-elected"] }],
  episodes: {
    b: { blocks: [{ id: "cold-open", kind: "cold-open", minutes: 1, part: "anfang", facts: ["king-dies"] }, { id: "callback", kind: "callback", recalls: ["a"], arc: "die-flotte", part: "ende" }] },
    c: { blocks: [{ id: "recap", kind: "recap", minutes: 1, recalls: ["a", "b"] }] },
  },
  ideas: [{ id: "i", episodes: ["c"], facts: ["king-dies"], state: "open" }],
  research: [{ id: "r", ask: "?", for: ["c"] }],
  replies: [{ comment: "series:b:cold-open", state: "answered", changed_in: "t" }],
});

test("series: a sound plan passes; without one, each firm episode is named", () => {
  assert.deepEqual(texts(good()), []);
  assert.deepEqual(texts(undefined), ["series/plan: episode 2 b is firm and has no series plan", "series/plan: episode 3 c is firm and has no series plan"]);
  const noC = good();
  delete noC.episodes!.c;
  assert.deepEqual(texts(noC), ["series/plan: episode 3 c is firm and has no series plan"]);
});

test("series: what the plan names must exist, block kinds come from the list, ids are unique", () => {
  const p = good();
  p.arcs![0].steps!.push({ episode: "zz", facts: ["no-fact"] });
  p.introductions!.push({ id: "ghost", entity: "ghost", episode: "c" }, { id: "nameless", name: "Gisco", episode: "c" });
  p.episodes!.b.blocks!.push({ id: "callback", kind: "teaser", part: "mitte", arc: "nope", recalls: ["c"] }, { id: "setup", kind: "setup", part: "mitte", new_part: true, arc: "die-flotte" });
  p.ideas!.push({ id: "i", episodes: ["q"] });
  p.replies!.push({ comment: "series:c:recap", state: "declined" }, { comment: "series:b:cold-open", state: "maybe" });
  const errors = texts(p, "error").join("\n");
  for (const want of [
    /arc die-flotte step 3: names episode "zz"/,
    /arc die-flotte step 3: names fact "no-fact"/,
    /introduction ghost: names entity "ghost"/,
    /introduction nameless: names "Gisco" without an entity and says no "gap"/,
    /episode b: uses the id "callback" twice/,
    /b:callback: kind "teaser" is not one of/,
    /b:callback: names arc "nope"/,
    /b:callback: names part "mitte", which episode b does not have/,
    /ideas: uses the id "i" twice/,
    /idea i: names episode "q"/,
    /reply series:c:recap: is declined without "why"/,
    /reply series:b:cold-open: answers a comment a second time/,
    /state "maybe" is not one of/,
  ])
    assert.match(errors, want);
  assert.match(texts(p, "warning").join("\n"), /b:callback: recalls episode 3 c, which does not come before episode 2/);
});

test("series: a person introduced twice, or named in a script before their introduction", () => {
  const twice = good();
  twice.episodes!.c.blocks!.push({ id: "introduction", kind: "introduction", entity: "varro" });
  assert.deepEqual(texts(twice), ["series/plan introductions: varro is introduced in 2 episodes: 2 b, 3 c"]);

  const late = good();
  late.introductions![0].episode = "c";
  assert.deepEqual(texts(late), ['series/plan introductions: varro is named ("Marcus Varro") in script b-s beat eins, episode 2 b, before episode 3 introduces them']);
  // A person the script does not name is no warning.
  late.introductions![0] = { id: "tullia", entity: "tullia", episode: "c" };
  assert.deepEqual(texts(late), []);
});

test("series: a setup needs an arc that a later episode carries", () => {
  const p = good();
  p.episodes!.b.blocks!.push({ id: "setup", kind: "setup", part: "ende", arc: "die-flotte" }, { id: "setup-2", kind: "setup", part: "ende" });
  p.arcs!.push({ id: "der-koenig", steps: [{ episode: "b", facts: ["king-dies"] }] });
  p.episodes!.c.blocks!.push({ id: "setup", kind: "setup", arc: "der-koenig" });
  assert.deepEqual(texts(p), [
    "series/plan b:setup-2: is a setup with no arc, so no later episode can pay it off",
    "series/plan c:setup: is a setup of arc der-koenig that no later episode pays off",
  ]);
  // A later block of the same arc pays it off.
  p.episodes!.c.blocks!.push({ id: "callback", kind: "callback", arc: "der-koenig" });
  p.arcs![1].steps!.push({ episode: "c" });
  assert.equal(texts(p).filter((t) => t.includes("der-koenig")).length, 1, "c's own setup still waits");
});

test("series: blocks past a part's minutes, and an episode past about 20 minutes", () => {
  const p = good();
  p.episodes!.b.blocks!.push({ id: "cliffhanger", kind: "cliffhanger", minutes: 9.5, part: "anfang" });
  assert.deepEqual(texts(p), ["series/plan episode b: blocks in part anfang take 10.5 minutes; the part has 9"]);
  const q = good();
  q.episodes!.b.blocks!.push({ id: "title", kind: "title", minutes: 0.5, part: "vorspann", new_part: true }, { id: "recap", kind: "recap", minutes: 2.75, part: "rueckblick", new_part: true });
  assert.deepEqual(texts(q), ["series/plan episode b: runs 22.25 minutes (parts 19, frame blocks outside them 3.25), past about 20"]);
  q.episodes!.b.blocks!.pop();
  assert.deepEqual(texts(q), [], "19.5 minutes is about 20");
});

test("series: open owner's comments by episode, and status shows the plan", () => {
  const p = good();
  p.replies!.push({ comment: "series:c:recap", state: "open" }, { comment: "series:c:title", state: "open" }, { comment: "series:idea:i", state: "open" });
  const open = openSeriesComments(p);
  assert.equal(open.get("c"), 2);
  assert.equal(open.get("b"), undefined);
  const root = project(p);
  const r = spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), "status"], { cwd: root, encoding: "utf8", env: { ...process.env, HANNIBAL_ROOT: root } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 c \(Teil 3\): outline[^\n]*\n(?:[^\n]*stale[^\n]*\n)*\s+series plan: yes; 2 series comments of the owner open/);
  assert.match(r.stdout, /1 a \(Teil 1\): outline[^\n]*\n\s+series plan: none\n/);
});
