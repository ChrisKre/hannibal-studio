/**
 * The beat sheet check (17 Dec 2026). An invented war in temporary folders: held out from the real sheet, which the
 * check was not fitted against.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";
import { Project } from "../src/check/content.ts";
import { checkBeatSheets, storyState, type BeatSheet } from "../src/check/beatsheet.ts";
import { classify } from "../src/check/size.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

/** A sound sheet for episode b: a siege told in one block, with a turn and a hook. */
const sound = (more: Partial<BeatSheet> = {}): BeatSheet => ({
  episode: "b",
  version: 1,
  archetype: "siege",
  arcs: ["the-fleet"],
  blocks: [
    {
      id: "anfang",
      part: "anfang",
      chain: [
        { link: "start", what: "The fleet sails.", facts: ["fleet-sails"] },
        { link: "but", what: "The king dies.", facts: ["king-dies"] },
      ],
      hook: { what: "Who commands now?", without_fact: "question" },
    },
  ],
  ...more,
});

function project(sheets: Record<string, unknown>, more: Record<string, unknown> = {}): Project {
  const root = mkdtempSync(join(tmpdir(), "beatsheet-"));
  made.push(root);
  const put = (rel: string, v: unknown) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), JSON.stringify(v));
  };
  const ep = (number: number, x: Record<string, unknown> = {}) => ({ number, title: `Teil ${number}`, status: "outline", span: { from: "300" }, question: "Warum?", ...x });
  put("content/episodes/a.json", ep(1));
  put("content/episodes/b.json", ep(2, { parts: [{ id: "anfang", title: "Anfang", minutes: 9, events: [], questions: [] }], ...more }));
  put("content/facts/fleet-sails.json", { claim: "The fleet sails", kind: "event", status: "from memory" });
  put("content/facts/king-dies.json", { claim: "The king dies", kind: "event", status: "from memory", disputed_by: ["king-lives"] });
  put("content/facts/king-lives.json", { claim: "The king lives", kind: "event", status: "from memory", disputed_by: ["king-dies"] });
  put("content/series/plan.json", { arcs: [{ id: "the-fleet" }] });
  for (const [id, s] of Object.entries(sheets)) put(`content/beatsheets/${id}.json`, s);
  return new Project(root);
}
const texts = (p: Project, level: "error" | "warning") => checkBeatSheets(p).filter((i) => i.level === level).map((i) => i.text);

test("a sound sheet has no errors; its disputed fact asks how the disagreement is told", () => {
  const p = project({ b: sound() });
  assert.deepEqual(texts(p, "error"), []);
  assert.match(texts(p, "warning").join("\n"), /disputed fact "king-dies" \(rival: king-lives\)/);
  const told = sound();
  told.blocks![0].disputed = { facts: ["king-dies"], how: "Two tellings, each writer named." };
  assert.deepEqual(texts(project({ b: told }), "warning"), []);
});

test("errors: what the sheet names must exist, and every link rests on facts or says it does not", () => {
  const s = sound({ archetype: "musical", arcs: ["no-arc"], approved: { version: 3, at: "2026-12-17" } });
  s.blocks![0].part = "nowhere";
  s.blocks![0].chain = [
    { link: "start", what: "The fleet sails.", facts: ["no-fact"] },
    { link: "start", what: "Again.", facts: ["fleet-sails"] },
    { link: "and-then", what: "More.", facts: ["fleet-sails"] },
    { link: "but", what: "Nobody says so." },
    { link: "therefore", what: "", without_fact: "feeling" },
  ];
  const all = texts(project({ b: s, c: sound({ episode: "c" }) }), "error").join("\n");
  for (const want of [/archetype "musical"/, /arc "no-arc"/, /approved as version 3/, /part "nowhere"/, /fact "no-fact"/, /second "start"/, /"and-then" is not one of/, /link 4 names no facts and no "without_fact"/, /link 5 does not say what happens/, /without_fact "feeling"/, /no episode "c"/])
    assert.match(all, want);
});

test("warnings: a protocol, a block without a hook, a countdown without a clock, the same shape twice in a row", () => {
  const flat = sound({ archetype: "countdown" });
  flat.blocks![0].chain = [
    { link: "start", what: "The fleet sails.", facts: ["fleet-sails"] },
    { link: "then", what: "It sails on.", facts: ["fleet-sails"] },
  ];
  delete flat.blocks![0].hook;
  const first = sound({ episode: "a", archetype: "countdown", clock: { what: "The tide", facts: ["fleet-sails"] } });
  delete first.blocks![0].part;
  const all = texts(project({ a: first, b: flat }), "warning").join("\n");
  for (const want of [/no "but" and no "therefore"/, /ends on no hook/, /countdown without a clock/, /as the episode before it/]) assert.match(all, want);
});

test("the owner's yes: one for the sheet and its script together, and it lapses when either is another one", () => {
  const yes = (script?: string) => ({ version: 1, at: "2026-12-30", ...(script ? { script } : {}) });
  assert.equal(storyState(undefined, "b-s"), "none");
  assert.equal(storyState(sound(), undefined), "planned");
  assert.equal(storyState(sound(), "b-s"), "waiting");
  assert.equal(storyState(sound({ approved: yes("b-s") }), "b-s"), "approved");
  assert.equal(storyState(sound({ approved: yes("b-s") }), "b-t"), "changed");
  assert.equal(storyState(sound({ version: 2, approved: yes("b-s") }), "b-s"), "changed");
  assert.equal(storyState(sound({ approved: yes() }), "b-s"), "approved", "a yes to the sheet alone, from before");
  const told = sound();
  told.blocks![0].disputed = { facts: ["king-dies"], how: "Two tellings." };
  const warnings = (over: Partial<BeatSheet>) => texts(project({ b: { ...told, ...over } }, { script: "b-s", status: "draft" }), "warning");
  assert.deepEqual(warnings({}), [], "waiting for a first yes is no fault");
  assert.deepEqual(warnings({ approved: yes("b-s") }), []);
  assert.match(warnings({ approved: yes("b-old") }).join(), /said yes to version 1 with the script "b-old".*needs his yes again/);
  assert.match(warnings({ version: 2, approved: yes("b-s") }).join(), /at version 2/);
});

test("the size rule: a beat sheet merges itself until the owner's yes is on it", () => {
  const size = (base: object | undefined, head: object | undefined, over = {}, name = "content/beatsheets/b.json") =>
    classify([{ filename: name, status: base ? "modified" : "added", additions: 1, deletions: 1, ...over }], (_, side) => ((side === "base" ? base : head) ? JSON.stringify(side === "base" ? base : head) : undefined)).size;
  const yes = { version: 1, at: "x" };
  assert.equal(size(undefined, { version: 1 }), "small");
  assert.equal(size({ version: 1 }, { version: 2 }), "small");
  assert.equal(size({ version: 1 }, { version: 2 }, {}, "series/goats/content/beatsheets/b.json"), "small");
  assert.equal(size({ version: 1 }, { version: 1, approved: yes }), "big", "his yes");
  assert.equal(size({ version: 1, approved: yes }, { version: 2, approved: yes }), "big", "a story he said yes to");
  assert.equal(size({ version: 1, approved: yes }, { version: 2 }), "big", "his yes taken away");
  assert.equal(size({ version: 1 }, undefined, { status: "removed" }), "big");
  assert.equal(size({ version: 1 }, { version: 1 }, { status: "renamed", previous_filename: "content/beatsheets/a.json" }), "big");
  assert.equal(size({ version: 1 }, undefined), "big", "unreadable");
  assert.equal(classify([{ filename: "content/beatsheets/b.json", status: "modified", additions: 1, deletions: 1 }]).size, "big", "without the files");
});
