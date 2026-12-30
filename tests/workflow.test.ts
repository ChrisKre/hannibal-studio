/**
 * The workflow rules: the size rule for pull requests, the guard against pushing to main or merging,
 * and the docs check. Docs are built in temporary folders; nothing here reads the real docs.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";
import { checkDocs } from "../src/check/docs.ts";
import { pushesToMain, refuseCommand } from "../src/check/guard.ts";
import { type ChangedFile, classify, MAX_CODE_LINES, MAX_FACTS, type ReadFile } from "../src/check/size.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const file = (filename: string, over: Partial<ChangedFile> = {}): ChangedFile => ({ filename, status: "modified", additions: 2, deletions: 1, ...over });

test("small: tests, one lane's code, routine fact fixes, non-binding docs", () => {
  assert.deepEqual(classify([file("tests/map.test.ts"), file("src/map/relief.ts"), file("content/facts/a.json"), file("docs/lanes.md")]), { size: "small", reasons: [] });
});

test("big: binding rules, guards, CI, scripts, scenes, the approved look", () => {
  for (const f of ["AGENTS.md", "CLAUDE.md", "docs/decisions.md", "docs/decisions/2026-12.md", "docs/evidence.md", "docs/routines.md", ".claude/hooks/hook.ts", ".claude/agents/x.md", ".githooks/pre-commit", ".github/workflows/check.yml", "src/check/size.ts", "package.json", "content/scripts/alps.json", "content/scenes/alps.json", "content/releases/horse.json", "series/caesar/content/releases/horse.json", "src/map/style.ts"]) {
    assert.equal(classify([file(f)]).size, "big", f);
  }
});

test("big: a ruling between rival facts added, changed or removed; small: a fact fixed without touching its ruling (#83)", () => {
  const ruling = { over: ["b"], by: "owner", decision: "decisions.md#x" };
  const sides = (base: object | undefined, head: object | undefined): ReadFile => (_path, side) => {
    const v = side === "base" ? base : head;
    return v === undefined ? undefined : JSON.stringify(v);
  };
  const size = (base: object | undefined, head: object | undefined) => classify([file("content/facts/a.json", { status: base ? "modified" : "added" })], sides(base, head));
  assert.match(size({ claim: "x" }, { claim: "x", ruling }).reasons.join(), /ruling between rival facts is the owner's/);
  assert.equal(size({ claim: "x", ruling }, { claim: "x" }).size, "big");
  assert.equal(size({ claim: "x", ruling }, { claim: "x", ruling: { ...ruling, over: ["c"] } }).size, "big");
  assert.equal(size(undefined, { claim: "x", ruling }).size, "big");
  assert.equal(size({ claim: "x", ruling }, { claim: "y", ruling }).size, "small");
  assert.equal(size(undefined, { claim: "x" }).size, "small");
});

test("big: an object the owner locked changes, is unlocked or goes, and the reason names it (#379)", () => {
  const key = (at: number, locked = true) => ({ id: "key-1", at, ...(locked ? { locked: true } : {}) });
  const reasons = (base: object | undefined, head: object | undefined, over: Partial<ChangedFile> = {}) => {
    const v = { base, head };
    return classify([file("content/briefs/s.json", over)], (_path, side) => (v[side] ? JSON.stringify(v[side]) : undefined)).reasons;
  };
  const named = ["content/briefs/s.json: changes or removes the locked object id:key-1, which is the owner's"];
  assert.deepEqual(reasons({ keys: [key(1)] }, { keys: [key(2)] }), named);
  assert.deepEqual(reasons({ keys: [key(1)] }, { keys: [key(1, false)] }), named);
  assert.deepEqual(reasons({ keys: [key(1)] }, { keys: [] }), named);
  assert.deepEqual(reasons({ keys: [key(1)] }, undefined, { status: "removed" }), named);
  assert.deepEqual(reasons({ keys: [key(1)] }, { keys: [key(1), { id: "new" }] }), []);
  assert.deepEqual(reasons({ keys: [key(1, false)] }, { keys: [key(1)] }), [], "the owner's new lock is no change to a locked object");
});

test("big: a fact withdrawn, a file renamed out of a guarded place, too many lines or facts", () => {
  assert.match(classify([file("content/facts/a.json", { status: "removed" })]).reasons[0], /withdrawn/);
  assert.equal(classify([file("src/x.ts", { status: "renamed", previous_filename: "src/check/guard.ts" })]).size, "big");
  assert.equal(classify([file("src/map/a.ts", { additions: MAX_CODE_LINES, deletions: 1 })]).size, "big");
  assert.equal(classify([file("library/free/x/1.txt", { additions: 5000 })]).size, "small", "library text is not code");
  const facts = Array.from({ length: MAX_FACTS + 1 }, (_, i) => file(`content/facts/f${i}.json`));
  assert.equal(classify(facts).size, "big");
  assert.equal(classify(facts.slice(1)).size, "small");
});

test("the guard refuses pushes to main and merges, and lets branches through", () => {
  for (const c of ["git push origin main", "git push -u origin main", "git push origin HEAD:main", "git push origin +x:refs/heads/main", "git add . && git push origin master"])
    assert.ok(pushesToMain(c), c);
  for (const c of ["git push -u origin claude/main-map", "git push origin feature", "git push origin main-fix", "git pull origin main", "git fetch origin main && git merge FETCH_HEAD"])
    assert.ok(!pushesToMain(c), c);
  assert.match(refuseCommand("git push origin main")!, /Never push to main/);
  assert.match(refuseCommand("gh pr merge 3 --squash")!, /owner merges/);
  assert.match(refuseCommand("gh api -X PUT repos/a/b/pulls/3/merge")!, /owner merges/);
  assert.match(refuseCommand("gh api repos/a/b/merges -f base=main -f head=x")!, /owner merges/);
  assert.equal(refuseCommand("gh api repos/a/b/pulls/3/files"), undefined);
});

function docs(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "hannibal-docs-"));
  made.push(root);
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  return root;
}

test("the docs check finds broken links and a command table out of step with package.json", () => {
  const pkg = JSON.stringify({ scripts: { check: "x", test: "y" } });
  const table = "| Command | Does |\n|---|---|\n| `npm run check` | a |\n| `npm test` | b |\n";
  assert.deepEqual(checkDocs(docs({ "AGENTS.md": "[plan](docs/plan.md) [web](https://x.y)", "docs/commands.md": table, "docs/plan.md": "[back](../AGENTS.md)", "package.json": pkg })), []);

  const broken = checkDocs(docs({ "AGENTS.md": "[gone](docs/gone.md)", "docs/commands.md": table, "package.json": pkg, "docs/history/old.md": "[old](nowhere.md)" }));
  assert.deepEqual(broken.map((i) => i.text), ["links to docs/gone.md, which does not exist"], "history is skipped");

  const drift = checkDocs(docs({ "docs/commands.md": "| `npm run check` | a |\n| `npm run old` | c |\n", "package.json": pkg }));
  assert.deepEqual(drift.map((i) => i.text).sort(), ["lists `npm run old`, which package.json does not have", "the command table lacks `npm run test` from package.json"]);
});

test("the docs check wants a start page for every series, with the same headings, and AGENTS.md leading to it", () => {
  const page = "# Goats\n\n## Story\n\n[told so](../../docs/storytelling.md)\n\n## Look\n\n## Units and map\n\n## Files\n\n## Not for this series\n";
  const good = { "AGENTS.md": "[g](series/goats/README.md) [s](series/sheep/README.md)", "data/series.json": '{"id":"sheep"}', "docs/storytelling.md": "14 to 18 words a sentence", "series/goats/README.md": page, "series/sheep/README.md": page };
  const found = (files: Record<string, string>) => checkDocs(docs(files)).map((i) => i.text);
  assert.deepEqual(found(good), []);
  const { "series/sheep/README.md": _, ...missing } = good;
  assert.match(found({ ...missing, "AGENTS.md": "[g](series/goats/README.md)" }).join(), /^the series has no start page/);
  assert.deepEqual(found({ ...good, "series/sheep/README.md": page.replace("## Look\n", "") }), ["the start page lacks: Look"]);
  assert.deepEqual(found({ ...good, "AGENTS.md": "[s](series/sheep/README.md)" }), ["does not lead to series/goats/README.md"]);
  assert.deepEqual(found({ ...good, "series/goats/README.md": `${page}[gone](no.md)\n` }), ["links to no.md, which does not exist"]);
});

test("the check catches series that got mixed up: the blueprint, how a script reads, a page that leads into another series", () => {
  const page = (blueprint: string) => `# X\n\n## Story\n\n${blueprint}\n\n## Look\n\n## Units and map\n\n## Files\n\n## Not for this series\n\n[theirs](../../docs/storytelling.md)\n`;
  const war = "[war](../../docs/storytelling.md)";
  const maps = "[maps](../maps/knowledge/storytelling.md)";
  const script = (words: number, n = 60) => JSON.stringify({ title: "S", beats: Array.from({ length: n }, (_, i) => ({ id: `b${i}`, text: `Er ${"geht ".repeat(words - 2)}los.`, see: "x", without_fact: "guess" })) });
  const good = {
    "AGENTS.md": "[a](series/sheep/README.md) [b](series/goats/README.md) [c](series/maps/README.md)",
    "data/series.json": '{"id":"sheep"}',
    "docs/storytelling.md": "Over a script 14 to 18 words a sentence on average.",
    "series/maps/knowledge/storytelling.md": "10 to 13 words a sentence on average. The others: 14 to 18 words a sentence.",
    "series/sheep/README.md": page(war),
    "series/goats/README.md": page(war),
    "series/maps/README.md": page("[ours](knowledge/storytelling.md)"),
    "content/scripts/s.json": script(14),
    "series/goats/content/scripts/g.json": script(17),
    "series/maps/content/scripts/m.json": script(11),
  };
  const found = (more: Record<string, string>) => checkDocs(docs({ ...good, ...more })).map((i) => `${i.level} ${i.where}: ${i.text}`);
  assert.deepEqual(found({}), []);
  assert.match(found({ "series/goats/README.md": page("As we like it.") }).join(), /^error series\/goats\/README.md: "Story" must link to one storytelling blueprint, and links to none/);
  assert.match(found({ "series/goats/README.md": page(`${war} ${maps}`) }).join(), /links to docs\/storytelling.md and series\/maps\/knowledge\/storytelling.md/);
  // A script told after the other blueprint, in a series' own folder and in the repository's own.
  assert.match(found({ "series/maps/content/scripts/m.json": script(17) }).join(), /^warning series\/maps\/content\/scripts\/m.json: has 17.0 words a sentence and reads like docs\/storytelling.md/);
  assert.match(found({ "content/scripts/s.json": script(10) }).join(), /^warning content\/scripts\/s.json: has 10.0 words/);
  assert.deepEqual(found({ "content/scripts/s.json": script(10, 20) }), [], "a trial is too short to judge");
  // Another series' start page and blueprint may be linked, its own files not.
  const link = (to: string) => found({ "series/goats/knowledge/plan.md": `[x](../../maps/${to})`, "series/maps/knowledge/ideas.md": "x" });
  assert.deepEqual(link("README.md"), []);
  assert.deepEqual(link("knowledge/storytelling.md"), []);
  assert.match(link("knowledge/ideas.md").join(), /^warning series\/goats\/knowledge\/plan.md: leads to series\/maps\/knowledge\/ideas.md/);
});

test("the docs check follows links to the section, as GitHub names it", () => {
  const plan = "# The plan\n\n## Films: `npm run film` (#15, #332)\n\n## Über den Fluss\n\n## Notes\n\n## Notes\n\n```\n## In code\n```\n";
  const ok = "# Top\n\n[a](docs/plan.md#films-npm-run-film-15-332) [b](docs/plan.md#über-den-fluss) [c](docs/plan.md#notes-1) [d](#top) [e][x]\n\n[x]: docs/plan.md#the-plan\n";
  assert.deepEqual(checkDocs(docs({ "AGENTS.md": ok, "docs/plan.md": plan })), []);
  const bad = "[a](docs/plan.md#film) [b](docs/plan.md#in-code) [c](#nowhere) [d](docs/history/old.md#gone)\n\n[x]: docs/plan.md#notes-2\n";
  assert.deepEqual(
    checkDocs(docs({ "AGENTS.md": bad, "docs/plan.md": plan, "docs/history/old.md": "# Old\n" })).map((i) => i.text),
    ["docs/plan.md#film", "docs/plan.md#in-code", "#nowhere", "docs/plan.md#notes-2"].map((l) => `links to ${l}, but that page has no such section`),
  );
});
