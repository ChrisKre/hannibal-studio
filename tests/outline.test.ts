/**
 * Keeping the outline current (#122, #123). Every test builds its own project in a temporary folder, with invented
 * facts, events and episodes that must never reach content/ or library/.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkProject, Project } from "../src/check/content.ts";
import { episodeEventFacts, factsWithoutEvent, staleness } from "../src/check/outline.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

/** Five invented facts: two tell the march, one its first day, one is about a place, one about the writer himself. */
function project() {
  const root = mkdtempSync(join(tmpdir(), "hannibal-outline-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    const p = join(root, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof data === "string" ? data : `${JSON.stringify(data, null, 2)}\n`);
  };
  const read = (rel: string) => JSON.parse(readFileSync(join(root, rel), "utf8"));
  for (const id of ["goats-leave", "goats-count", "day-one-rain", "reed-town-site", "writer-was-there"])
    put(`content/facts/${id}.json`, { claim: `Invented: ${id}`, kind: "event", status: "placeholder" });
  put("content/events/goat-march.json", { title: "The goat march", facts: ["goats-leave", "goats-count"] });
  put("content/events/goat-march-day-one.json", { title: "Rain on the first day", facts: ["day-one-rain"], part_of: "goat-march" });
  put("content/entities/reed-town.json", { kind: "place", name: "Reed town", facts: ["reed-town-site"] });
  const episode = (e: Record<string, unknown>) =>
    put("content/episodes/goats.json", { number: 1, title: "Die Ziegen", span: { from: "300-03" }, question: "Wohin?", events: ["goat-march"], status: "outline", ...e });
  const mine = () =>
    checkProject(root).filter((i) => i.where === "unlinked" || (i.where.startsWith("facts/") && /no event names it/.test(i.text)) || (i.where.startsWith("episodes/") && /seen/.test(i.text)));
  return { root, put, read, episode, mine, p: new Project(root) };
}

const studio = (root: string, ...args: string[]) =>
  spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), ...args], { encoding: "utf8", env: { ...process.env, HANNIBAL_ROOT: root } });

test("#122: a fact no event or entity names is a warning, until it is linked or says why it fits none", () => {
  const t = project();
  assert.deepEqual(factsWithoutEvent(t.p), ["writer-was-there"]);
  const w = t.mine();
  assert.equal(w.length, 1);
  assert.equal(w[0].level, "warning");
  assert.equal(w[0].where, "facts/writer-was-there");
  t.put("content/unlinked.json", { outside: { "writer-was-there": "About the writer, not about the march" } });
  assert.deepEqual(t.mine(), []);
  t.put("content/unlinked.json", { outside: { "writer-was-there": "" } });
  assert.equal(t.mine()[0].level, "error");
});

test("#122: the backfill list silences old facts once; a linked or unknown one on it is named", () => {
  const t = project();
  t.put("content/unlinked.json", { backfill: ["writer-was-there", "nobody"] });
  const texts = t.mine().map((i) => `${i.level} ${i.text}`);
  assert.deepEqual(texts, ['error names "nobody", which is not a fact']);
  t.put("content/unlinked.json", { backfill: ["writer-was-there"] });
  t.put("content/events/goat-march.json", { title: "The goat march", facts: ["goats-leave", "goats-count", "writer-was-there"] });
  assert.match(t.mine()[0].text, /"writer-was-there" is named by an event or entity now: take it off the list/);
  // A new fact is not covered by the backfill.
  t.put("content/facts/new-one.json", { claim: "Invented: new", kind: "event", status: "placeholder" });
  assert.deepEqual(t.mine().filter((i) => i.where.startsWith("facts/")).map((i) => i.where), ["facts/new-one"]);
  // Checking only the new fact's file still finds it.
  assert.ok(checkProject(t.root, ["content/facts/new-one.json"]).some((i) => i.where === "facts/new-one"));
});

test("#123: an episode's facts include the events that are part of its events", () => {
  const t = project();
  assert.deepEqual(episodeEventFacts(t.p, ["goat-march"]), ["day-one-rain", "goats-count", "goats-leave"]);
});

test("#123: an outline is stale until it records the facts on its events; new facts are named", () => {
  const t = project();
  t.put("content/unlinked.json", { backfill: ["writer-was-there"] });
  t.episode({});
  assert.match(t.mine()[0].text, /its outline has not seen 3 new facts on its events \(day-one-rain, goats-count, goats-leave\): it records nothing seen yet/);
  const r = studio(t.root, "seen", "goats");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(t.read("content/episodes/goats.json").seen, { outline: ["day-one-rain", "goats-count", "goats-leave"] });
  assert.deepEqual(t.mine(), []);
  // The Read run adds a fact to a day of the march: the outline has not seen it.
  t.put("content/facts/day-one-mud.json", { claim: "Invented: mud", kind: "event", status: "placeholder" });
  t.put("content/events/goat-march-day-one.json", { title: "Rain on the first day", facts: ["day-one-rain", "day-one-mud"], part_of: "goat-march" });
  const w = t.mine();
  assert.equal(w.length, 1);
  assert.match(w[0].text, /its outline has not seen 1 new fact on its events \(day-one-mud\)\. Once a pull request has handled them: npm run seen -- goats outline/);
  // Checking only the changed event still finds it.
  assert.ok(checkProject(t.root, ["content/events/goat-march-day-one.json"]).some((i) => i.where === "episodes/goats" && /day-one-mud/.test(i.text)));
  // A fact taken off an event is named too.
  t.put("content/events/goat-march.json", { title: "The goat march", facts: ["goats-leave"] });
  assert.match(t.mine()[0].text, /1 fact no longer on its events \(goats-count\)/);
});

test("#123: a script is stale on its own; status names both; locked and published are left to correction warnings", () => {
  const t = project();
  t.put("content/unlinked.json", { backfill: ["writer-was-there"] });
  t.put("content/scripts/goats.json", { title: "Ziegen", language: "de", beats: [] });
  t.episode({ status: "draft", script: "goats", seen: { outline: ["day-one-rain", "goats-count", "goats-leave"] } });
  const s = staleness(t.p, t.read("content/episodes/goats.json"));
  assert.deepEqual(s.map((x) => x.part), ["script"]);
  const out = studio(t.root, "status").stdout;
  assert.match(out, /stale: its script has not seen 3 new facts/);
  assert.equal(studio(t.root, "seen", "goats", "script").status, 0);
  assert.deepEqual(staleness(t.p, t.read("content/episodes/goats.json")), []);
  t.episode({ status: "locked", script: "goats" });
  assert.deepEqual(staleness(t.p, t.read("content/episodes/goats.json")), []);
  assert.notEqual(studio(t.root, "seen", "goats").status, 0);
});

test("#123: a malformed seen is an error", () => {
  const t = project();
  t.episode({ seen: { outline: "all" } });
  assert.equal(t.mine().filter((i) => i.level === "error").length, 1);
});
