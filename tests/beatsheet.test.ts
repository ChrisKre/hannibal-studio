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
import { checkBeatSheets, sheetState, type BeatSheet } from "../src/check/beatsheet.ts";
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

test("the owner's yes: a script waits for the sheet as it is now, and a change to a sheet is a big pull request", () => {
  assert.equal(sheetState(undefined), "none");
  assert.equal(sheetState(sound()), "waiting");
  assert.equal(sheetState(sound({ version: 2, approved: { version: 1, at: "x" } })), "changed");
  assert.equal(sheetState(sound({ approved: { version: 1, at: "x" } })), "approved");
  const told = sound();
  told.blocks![0].disputed = { facts: ["king-dies"], how: "Two tellings." };
  assert.match(texts(project({ b: told }, { script: "b-s", status: "draft" }), "warning").join("\n"), /not approved by the owner yet/);
  assert.deepEqual(texts(project({ b: { ...told, approved: { version: 1, at: "2026-12-17" } } }, { script: "b-s", status: "draft" }), "warning"), []);
  assert.equal(classify([{ filename: "content/beatsheets/b.json", status: "modified", additions: 1, deletions: 1 }]).size, "big");
});
