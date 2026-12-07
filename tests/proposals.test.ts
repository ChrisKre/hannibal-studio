/**
 * The nightly proposals and the outline-only size rule (#124). Invented episodes, events and facts in temporary folders.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkProject, Project } from "../src/check/content.ts";
import { homelessEvents, proposals } from "../src/check/proposals.ts";
import { type ChangedFile, classify, type ReadFile } from "../src/check/size.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const ep = (number: number, more: Record<string, unknown> = {}) => ({ number, title: `Folge ${number}`, status: "outline", span: { from: "300" }, question: "Warum?", events: [`ev-${number}`], gaps: ["nothing yet"], ...more });

/** A base and a head, as the size step reads them from git. */
function sides(base: Record<string, unknown>, head: Record<string, unknown>): ReadFile {
  const text = (v: unknown) => (v === undefined ? undefined : JSON.stringify(v));
  return (path, side) => text((side === "base" ? base : head)[path]);
}
const modified = (filename: string): ChangedFile => ({ filename, status: "modified", additions: 3, deletions: 1 });

/** Episodes 1 to 6 on the base; episode 2 in production, so 2 to 5 are firm and 1 and 6 are loose. */
function base(): Record<string, unknown> {
  const b: Record<string, unknown> = { "content/production.json": { episode: "e2" } };
  for (let n = 1; n <= 6; n++) b[`content/episodes/e${n}.json`] = ep(n);
  return b;
}

test("size: a loose outline episode whose events, gaps and seen change is small", () => {
  const b = base();
  const head = { ...b, "content/episodes/e6.json": ep(6, { events: ["ev-6", "ev-new"], gaps: [], seen: { outline: ["f1"] } }) };
  assert.deepEqual(classify([modified("content/episodes/e6.json")], sides(b, head)), { size: "small", reasons: [] });
  assert.equal(classify([modified("content/episodes/e6.json")]).size, "big", "without the files, an episode is big as before");
});

test("size: firm episodes, other keys, other statuses, new or removed episodes and no production wait for the owner", () => {
  const b = base();
  const cases: [string, Record<string, unknown>, ChangedFile, RegExp][] = [
    ["firm", { "content/episodes/e5.json": ep(5, { events: ["x"] }) }, modified("content/episodes/e5.json"), /firm: episode 5, within 2 to 5/],
    ["title", { "content/episodes/e6.json": ep(6, { title: "Neu" }) }, modified("content/episodes/e6.json"), /"title"/],
    ["question", { "content/episodes/e1.json": ep(1, { question: "Wie?" }) }, modified("content/episodes/e1.json"), /"question"/],
    ["order", { "content/episodes/e6.json": ep(7) }, modified("content/episodes/e6.json"), /"number"/],
    ["status", { "content/episodes/e6.json": ep(6, { status: "draft" }) }, modified("content/episodes/e6.json"), /not at outline/],
    ["added", { "content/episodes/e7.json": ep(7) }, { ...modified("content/episodes/e7.json"), status: "added" }, /new episode/],
    ["removed", {}, { ...modified("content/episodes/e6.json"), status: "removed" }, /removed/],
    ["no production", { "content/production.json": undefined, "content/episodes/e6.json": ep(6, { events: ["x"] }) }, modified("content/episodes/e6.json"), /no episode is named in production/],
  ];
  for (const [name, change, file, why] of cases) {
    const b2 = name === "no production" ? { ...b, "content/production.json": undefined } : b;
    const s = classify([file], sides(b2, { ...b2, ...change }));
    assert.equal(s.size, "big", name);
    assert.match(s.reasons.join("\n"), why, name);
  }
  // The pointer itself is the owner's.
  assert.equal(classify([modified("content/production.json")], sides(b, b)).size, "big");
});

test("size: the command reads both commits from git", () => {
  const root = mkdtempSync(join(tmpdir(), "hannibal-size-"));
  made.push(root);
  const git = (...a: string[]) => spawnSync("git", a, { cwd: root, encoding: "utf8" });
  const put = (rel: string, v: unknown) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), JSON.stringify(v));
  };
  git("init", "-q");
  for (const [k, v] of Object.entries(base())) put(k, v);
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base");
  const b = git("rev-parse", "HEAD").stdout.trim();
  put("content/episodes/e6.json", ep(6, { gaps: [] }));
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qam", "head");
  const h = git("rev-parse", "HEAD").stdout.trim();
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), "size", ...args], { input: JSON.stringify([modified("content/episodes/e6.json")]), encoding: "utf8", env: { ...process.env, HANNIBAL_ROOT: root } }).stdout.split("\n")[0];
  assert.equal(run("--base", b, "--head", h), "small");
  assert.equal(run(), "big");
});

function project() {
  const root = mkdtempSync(join(tmpdir(), "hannibal-proposals-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
  };
  for (const id of ["f1", "f2", "f3"]) put(`content/facts/${id}.json`, { claim: `Invented: ${id}`, kind: "event", status: "placeholder" });
  for (let n = 1; n <= 6; n++) put(`content/events/ev-${n}.json`, { title: `Event ${n}`, facts: n === 1 ? ["f1"] : [] });
  for (let n = 1; n <= 6; n++) put(`content/episodes/e${n}.json`, { ...ep(n), seen: { outline: n === 1 ? ["f1"] : [] } });
  put("content/production.json", { episode: "e2" });
  return { root, put, p: () => new Project(root) };
}

test("proposals: a loose episode merges itself, a firm one waits; an event no episode tells is listed and warned", () => {
  const t = project();
  assert.deepEqual(proposals(t.p()).proposals, []);
  t.put("content/events/ev-6.json", { title: "Event 6", facts: ["f2"] });
  t.put("content/events/ev-3.json", { title: "Event 3", facts: ["f3"] });
  const plan = proposals(t.p());
  assert.deepEqual(plan.firm, { from: 2, to: 5 });
  const [three, six] = plan.proposals;
  assert.equal(three.episode, "e3");
  assert.match(three.waits ?? "", /firm/);
  assert.equal(six.episode, "e6");
  assert.equal(six.waits, undefined);
  assert.deepEqual(six.facts, [{ id: "f2", claim: "Invented: f2", events: ["ev-6"] }]);

  t.put("content/events/ev-new.json", { title: "A new event from Read", facts: [] });
  assert.deepEqual(homelessEvents(t.p()), ["ev-new"]);
  assert.ok(checkProject(t.root).some((i) => i.where === "events/ev-new" && i.level === "warning"));
  t.put("content/production.json", { episode: "nope" });
  assert.ok(checkProject(t.root).some((i) => i.where === "production" && i.level === "error"));
});

test("proposals: without an episode in production every outline proposal waits; a draft script waits for the fact-checker", () => {
  const t = project();
  rmSync(join(t.root, "content/production.json"));
  t.put("content/events/ev-6.json", { title: "Event 6", facts: ["f2"] });
  assert.match(proposals(t.p()).proposals[0].waits ?? "", /no episode is named in production/);
  t.put("content/scripts/s6.json", { title: "x", beats: [] });
  t.put("content/episodes/e6.json", { ...ep(6), status: "draft", script: "s6", seen: { outline: ["f2"], script: [] } });
  const x = proposals(t.p()).proposals[0];
  assert.equal(x.kind, "script");
  assert.match(x.waits ?? "", /fact-checker/);
});
