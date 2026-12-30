/**
 * The evidence rules and the guards. Every test builds its own project in a temporary folder.
 * The texts are invented and must never reach content/ or library/.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkProject, Project, type Fact, scriptHash } from "../src/check/content.ts";
import { refuseCommand, refuseEdit } from "../src/check/guard.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const PASSAGE = "Fictus, king of nowhere, crossed the invented river with nine hundred sheep, and lost forty to the cold.";

function project(): { root: string; put: (rel: string, data: unknown) => void } {
  const root = mkdtempSync(join(tmpdir(), "hannibal-test-"));
  made.push(root);
  const put = (rel: string, data: unknown) => {
    const p = join(root, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 2));
  };
  put("library/free/fictus/meta.json", { author: "Nobody", title: "Fictus", translator: "Nobody", edition: "none", licence: "invented", url: "about:blank" });
  put("library/free/fictus/3.54.txt", PASSAGE);
  put("content/sources/fictus-3-54.json", { document: "fictus", passage: "3.54" });
  put("content/sources/missing.json", { document: "lost-book", passage: "1.1" });
  return { root, put };
}

const errors = (root: string) => checkProject(root).filter((i) => i.level === "error").map((i) => `${i.where}: ${i.text}`);
const warnings = (root: string) => checkProject(root).filter((i) => i.level === "warning").map((i) => `${i.where}: ${i.text}`);
const fact = (over: Partial<Fact> = {}): Fact => ({ claim: "Fictus crossed the river with 900 sheep", kind: "number", sources: [{ source: "fictus-3-54", words: "crossed the invented river with nine hundred sheep" }], status: "from memory", ...over });
const hashOf = (root: string, f: Fact) => new Project(root).factHash(f)!;

test("compared is refused without a source text", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact({ status: "compared", sources: [{ source: "missing", words: "x" }] }));
  assert.match(errors(root).join("\n"), /"compared" is refused: the text of source "missing" is not in the library/);
});

test("compared stores a hash of claim, words and passage, and lapses when any changes", () => {
  const { root, put } = project();
  const f = fact({ status: "compared" });
  put("content/facts/a.json", { ...f, compared: { hash: hashOf(root, f) } });
  assert.deepEqual(errors(root), []);
  // Windows line endings in a passage do not lapse it.
  put("library/free/fictus/3.54.txt", `${PASSAGE}\nSecond line.\n`);
  const lf = hashOf(root, f);
  put("library/free/fictus/3.54.txt", `${PASSAGE}\r\nSecond line.\r\n`);
  assert.equal(hashOf(root, f), lf);
  put("library/free/fictus/3.54.txt", PASSAGE);
  put("content/facts/a.json", { ...f, claim: "Fictus crossed with 9,000 sheep", compared: { hash: hashOf(root, f) } });
  assert.match(errors(root).join("\n"), /compared has lapsed/);
  put("content/facts/a.json", { ...f, compared: { hash: hashOf(root, f) } });
  put("library/free/fictus/3.54.txt", PASSAGE.replace("forty", "fifty"));
  assert.match(errors(root).join("\n"), /compared has lapsed/);
  put("content/facts/a.json", f);
  assert.match(errors(root).join("\n"), /"compared" needs "compared": \{ "hash"/);
});

test("supporting words must stand in the passage", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact({ claim: "Ten thousand elephants reached London", sources: [{ source: "fictus-3-54", words: "ten thousand elephants reached London" }] }));
  assert.match(errors(root).join("\n"), /the words "ten thousand elephants reached London" are not in fictus 3.54/);
  // Line breaks, case and curly quotes do not matter.
  put("content/facts/a.json", fact({ sources: [{ source: "fictus-3-54", words: "Crossed the invented\n river" }] }));
  assert.deepEqual(errors(root), []);
  const f = fact({ status: "compared", sources: [{ source: "fictus-3-54" }] });
  put("content/facts/a.json", { ...f, compared: { hash: hashOf(root, f) } });
  assert.match(errors(root).join("\n"), /"compared" needs the supporting "words"/);
});

test("checked is never a status, only a signed check with a current hash", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact({ status: "checked" }));
  assert.match(errors(root).join("\n"), /"checked" is not a status/);
  const f = fact();
  put("content/facts/a.json", f);
  put("content/checks/a.json", { fact: "a", hash: hashOf(root, f), date: "2026-12-05" });
  assert.equal(new Project(root).isChecked("a"), true);
  assert.doesNotMatch(warnings(root).join("\n"), /checks\/a/);
  put("content/facts/a.json", { ...f, claim: "Fictus crossed with many sheep" });
  assert.equal(new Project(root).isChecked("a"), false);
  assert.match(warnings(root).join("\n"), /check has lapsed/);
  put("content/facts/b.json", fact({ sources: [{ source: "missing" }] }));
  put("content/checks/b.json", { fact: "b", hash: "0", date: "2026-12-05" });
  assert.match(errors(root).join("\n"), /checks\/b: a check without a source text is refused/);
});

test("words from a private document stay out of content", () => {
  const { root, put } = project();
  const lib = mkdtempSync(join(tmpdir(), "hannibal-private-"));
  made.push(lib);
  mkdirSync(join(lib, "modern"));
  writeFileSync(join(lib, "modern", "p12.txt"), "Invented modern words.");
  put("content/sources/modern-p12.json", { document: "modern", passage: "p12" });
  put("content/facts/a.json", fact({ sources: [{ source: "modern-p12", words: "Invented modern words" }] }));
  process.env.HANNIBAL_LIBRARY = lib;
  try {
    assert.match(errors(root).join("\n"), /"modern" is private, so its words stay in the private library/);
  } finally {
    delete process.env.HANNIBAL_LIBRARY;
  }
});

test("rivals name each other, and every free document says where it came from", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact({ disputed_by: ["b"] }));
  put("content/facts/b.json", fact({ kind: "disagreement" }));
  put("library/free/bare/1.txt", "x");
  const e = errors(root).join("\n");
  assert.match(e, /disputed_by names "b", which does not name this fact back/);
  assert.match(e, /library\/free\/bare: needs meta.json/);
});

test("a script rests on facts, shows something, and says when a fact is disputed", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact({ disputed_by: ["b"] }));
  put("content/facts/b.json", fact({ kind: "disagreement", disputed_by: ["a"] }));
  const script = (beats: object[]) => put("content/scripts/s.json", { title: "S", language: "de", beats });
  script([{ id: "one", text: "Er zieht über den Fluss.", see: "The flock crosses the river", facts: ["a"], says_disputed: true }]);
  assert.deepEqual(errors(root), []);
  assert.match(warnings(root).join("\n"), /rests on "a", which is from memory, not compared/);
  script([{ id: "one", text: "Er zieht über den Fluss.", see: "The flock crosses the river", facts: ["a"] }]);
  assert.match(warnings(root).join("\n"), /scripts\/s: uses 1 disputed fact without saying so: one \(a\)/);
  // The beat tells nothing of the disputed part: a reason settles it, for this fact only, and only while there is a dispute.
  const beat = (dispute_not_told: unknown) => script([{ id: "one", text: "Er zieht über den Fluss.", see: "The flock crosses the river", facts: ["a", "b"], dispute_not_told }]);
  beat({ a: "The beat gives no number." });
  assert.deepEqual(errors(root), []);
  assert.match(warnings(root).join("\n"), /uses 1 disputed fact without saying so: one \(b\)/);
  beat({ a: "The beat gives no number.", b: "The same." });
  assert.doesNotMatch(warnings(root).join("\n"), /without saying so/);
  beat({ a: " " });
  assert.match(errors(root).join("\n"), /gives no reason for "a"/);
  beat({ ghost: "x" });
  assert.match(errors(root).join("\n"), /names "ghost", which is not a disputed fact of this beat/);
  beat("no");
  assert.match(errors(root).join("\n"), /"dispute_not_told" must be/);
  script([{ id: "one", text: "…", see: "", facts: ["ghost"] }, { id: "two", text: "…", see: "x" }]);
  const e = errors(root).join("\n");
  assert.match(e, /one: needs "see"/);
  assert.match(e, /no fact called "ghost"/);
  assert.match(e, /two: rests on nothing/);
});

test("the owner's ruling between rival facts silences the script warning for the ruling side only (#83)", () => {
  const { root, put } = project();
  put("docs/decisions/2026-12.md", "# The log\n\n## 6 December 2026: Fictus's sheep, counted\n\n| Decision | Why |\n|---|---|\n| a rules | b is later |\n");
  const ruling = { over: ["b"], by: "owner", decision: "decisions.md#6-december-2026-fictuss-sheep-counted" };
  put("content/facts/a.json", fact({ disputed_by: ["b"], ruling }));
  put("content/facts/b.json", fact({ kind: "disagreement", disputed_by: ["a"] }));
  const script = (facts: string[]) => put("content/scripts/s.json", { title: "S", language: "de", beats: [{ id: "one", text: "Er zieht über den Fluss.", see: "The flock crosses the river", facts }] });
  script(["a"]);
  assert.deepEqual(errors(root), []);
  assert.doesNotMatch(warnings(root).join("\n"), /disputed fact/);
  script(["b"]);
  assert.match(warnings(root).join("\n"), /without saying so: \S+ \(b\)\./, "the overruled side still warns");
  // A third rival the ruling does not name still warns on the ruling side.
  put("content/facts/a.json", fact({ disputed_by: ["b", "c"], ruling }));
  put("content/facts/c.json", fact({ disputed_by: ["a"] }));
  script(["a"]);
  assert.match(warnings(root).join("\n"), /without saying so: \S+ \(a\)\./);
});

test("a series in series/NAME/ finds the owner's ruling in the repository's decisions (#722)", () => {
  const { root, put } = project();
  put("docs/decisions/2026-12.md", "# The log\n\n## 6 December 2026: sheep\n");
  const ruling = { over: ["b"], by: "owner", decision: "decisions.md#6-december-2026-sheep" };
  put("series/other/content/sources/missing.json", { document: "lost-book", passage: "1.1" });
  put("series/other/content/facts/a.json", fact({ sources: [{ source: "missing", words: "x" }], disputed_by: ["b"], ruling }));
  put("series/other/content/facts/b.json", fact({ sources: [{ source: "missing", words: "x" }], disputed_by: ["a"] }));
  assert.doesNotMatch(errors(join(root, "series", "other")).join("\n"), /ruling/);
});

test("a ruling is refused unless it is the owner's, names a decision that exists, and rules over a rival", () => {
  const { root, put } = project();
  put("docs/decisions.md", "# Decisions\n\n## 6 December 2026: sheep\n");
  put("content/facts/b.json", fact({ disputed_by: ["a"], ruling: { over: ["a"], by: "owner", decision: "decisions.md#6-december-2026-sheep" } }));
  put("content/facts/a.json", fact({ disputed_by: ["b"], ruling: { over: ["b", "z"], by: "assistant", decision: "decisions.md#7-december-2026-goats" } }));
  const e = errors(root).join("\n");
  assert.match(e, /facts\/a: ruling is over "z", which is not in this fact's disputed_by/);
  assert.match(e, /facts\/a: ruling is over "b", which rules over this fact too/);
  assert.match(e, /facts\/a: ruling needs "by": "owner"/);
  assert.match(e, /facts\/a: ruling names "decisions.md#7-december-2026-goats", but neither docs\/decisions.md nor its log has such a heading/);
  put("content/facts/a.json", fact({ disputed_by: ["b"], ruling: "a wins" as never }));
  assert.match(errors(root).join("\n"), /facts\/a: "ruling" must be/);
});

test("an assistant may not touch checks, set checked, or change locked objects", () => {
  assert.match(refuseEdit("content/checks/a.json", undefined, "{}")!, /belongs to the owner/);
  assert.match(refuseEdit("content/facts/a.json", '{"status":"compared"}', '{"status": "checked"}')!, /Only the owner sets "checked"/);
  assert.equal(refuseEdit("content/facts/a.json", '{"status":"from memory"}', '{"status":"compared"}'), undefined);
  const scene = (x: number, locked = true) => JSON.stringify({ buildings: [{ id: "farm", at: [x, 0], locked }, { id: "barn", at: [x, 5] }] });
  assert.equal(refuseEdit("content/scenes/s.json", scene(1), scene(1).replace('"barn","at":[1,5]', '"barn","at":[9,9]')), undefined);
  assert.match(refuseEdit("content/scenes/s.json", scene(1), scene(2))!, /locked object id:farm would change/);
  assert.match(refuseEdit("content/scenes/s.json", scene(1), scene(1, false))!, /removed or unlocked/);
  assert.match(refuseEdit("content/scenes/s.json", scene(1), "{ broken")!, /unreadable/);
  assert.equal(refuseEdit("docs/plan.md", "a", '"status": "checked"'), undefined);
  assert.match(refuseCommand("echo {} > content/checks/a.json")!, /owner/);
  assert.match(refuseCommand("npm run sign -- a")!, /owner's command/);
  assert.match(refuseCommand("git commit --no-verify -m x")!, /Do not skip/);
  assert.equal(refuseCommand("npm run check"), undefined);
});

const run = (args: string[], env: Record<string, string>, input = "") =>
  spawnSync(process.execPath, args, { cwd: REPO, input, encoding: "utf8", env: { ...process.env, ...env } });

test("the editing hook blocks what the guard refuses, and reports what the check finds", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact());
  const hook = (mode: string, tool: object) => run([".claude/hooks/hook.ts", mode], { CLAUDE_PROJECT_DIR: root }, JSON.stringify(tool));
  const write = (file: string, content: string) => ({ tool_name: "Write", tool_input: { file_path: join(root, file), content } });
  let r = hook("before-edit", write("content/checks/a.json", "{}"));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /belongs to the owner/);
  r = hook("before-edit", { tool_name: "Edit", tool_input: { file_path: join(root, "content/facts/a.json"), old_string: '"from memory"', new_string: '"checked"' } });
  assert.equal(r.status, 2);
  assert.equal(hook("before-edit", write("content/facts/b.json", JSON.stringify(fact()))).status, 0);
  put("content/facts/a.json", fact({ status: "compared" }));
  r = hook("after-edit", write("content/facts/a.json", ""));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /needs "compared"/);
  assert.equal(hook("before-bash", { tool_name: "Bash", tool_input: { command: "rm content/checks/a.json" } }).status, 2);
});

test("compare refuses words that are not in the passage, and writes the hash when they are", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact({ claim: "Ten thousand elephants reached London", sources: [{ source: "fictus-3-54", words: "ten thousand elephants reached London" }] }));
  let r = run(["src/cli/studio.ts", "compare", "a"], { HANNIBAL_ROOT: root });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /a: not compared\n {2}sources\/1: the words "ten thousand elephants reached London" are not in fictus 3.54/);
  put("content/facts/b.json", fact({ sources: [{ source: "missing", words: "x" }] }));
  r = run(["src/cli/studio.ts", "compare", "b"], { HANNIBAL_ROOT: root });
  assert.equal(r.status, 1);
  put("content/facts/c.json", fact());
  r = run(["src/cli/studio.ts", "compare", "c"], { HANNIBAL_ROOT: root });
  assert.equal(r.status, 0, r.stderr);
  const c = new Project(root).read<Fact>("facts", "c")!;
  assert.equal(c.status, "compared");
  assert.equal(c.compared!.hash, hashOf(root, c));
  assert.deepEqual(errors(root).filter((e) => e.startsWith("facts/c")), []);
});

test("sign refuses to run without the owner's terminal", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact());
  const r = run(["src/cli/studio.ts", "sign", "a"], { HANNIBAL_ROOT: root }, "a\n");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /needs the owner's own terminal/);
});

test("status prints the current step, open questions and what is not checked", () => {
  const { root, put } = project();
  put("docs/plan.md", "# Plan\n\n**Current step:** 1, a test\n");
  put("docs/handover.md", "# Handover\n\n## Open questions\n\n- Which pass?\n\n## Next\n");
  put("content/facts/a.json", fact());
  const r = run(["src/cli/studio.ts", "status"], { HANNIBAL_ROOT: root });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Current step: 1, a test/);
  assert.match(r.stdout, /- Which pass\?/);
  assert.doesNotMatch(r.stdout, /## Next/);
  assert.match(r.stdout, /Facts: 1, verified: 0, checked by the owner: 0/);
  assert.match(r.stdout, /from memory: 1 \(a\)/);
  assert.match(r.stdout, /Sources without their text: missing/);
});

test("script reviews come only from the checker's report on the current script, and an unsupported sentence blocks", () => {
  const { root, put } = project();
  put("content/facts/a.json", fact());
  const beats = [{ id: "one", text: "Fictus zieht über den Fluss. Vierzig Schafe sterben.", see: "The flock crosses the river", facts: ["a"] }];
  put("content/scripts/s.json", { title: "Secret title", language: "de", beats });
  put("copy.json", { title: "Another", language: "de", beats: [{ ...beats[0], text: "Fictus zieht über den Fluss. Fünfzig Schafe sterben." }] });
  const packetOf = (arg: string) => JSON.parse(run(["src/cli/studio.ts", "script-packet", arg], { HANNIBAL_ROOT: root }).stdout);
  const said = packetOf("s");
  assert.deepEqual(said.beats[0].sentences, [{ n: 1, text: "Fictus zieht über den Fluss." }, { n: 2, text: "Vierzig Schafe sterben." }]);
  assert.equal(said.passages["fictus-3-54"].text, PASSAGE);
  const text = JSON.stringify(said);
  for (const hidden of ["Secret title", '"s"', '"words":', '"facts":', "Fictus crossed the river with 900 sheep", "The flock"])
    assert.equal(text.includes(hidden), false, `the checker must not see ${hidden}`);
  const copy = packetOf(join(root, "copy.json"));
  assert.notEqual(copy.hash, said.hash);
  assert.deepEqual(Object.keys(copy), Object.keys(said), "a test copy's packet looks like the real one");
  const report = (hash: string, sentences: object[]) => {
    put("report.json", { hash, sentences });
    return run(["src/cli/studio.ts", "review", join(root, "report.json")], { HANNIBAL_ROOT: root });
  };
  const ok = (n: number, verdict = "supported") => ({ beat: "one", n, verdict, reason: "3.54 says so." });
  assert.match(report(copy.hash, [ok(1), ok(2)]).stderr, /no script in content\/scripts has this hash/);
  assert.match(report(said.hash, [ok(1)]).stderr, /does not judge one #2/);
  assert.equal(report(said.hash, [ok(1), ok(2)]).status, 0);
  assert.deepEqual(errors(root), []);
  assert.equal(report(said.hash, [ok(1), ok(2, "unsupported")]).status, 0);
  assert.match(errors(root).join("\n"), /reviews\/s\/one#2: the fact-checker found "Vierzig Schafe sterben." unsupported/);
  // A changed sentence is a new script: the review lapses.
  put("content/scripts/s.json", { title: "Secret title", language: "de", beats: [{ ...beats[0], text: "Fictus zieht über den Fluss." }] });
  assert.match(warnings(root).join("\n"), /review has lapsed/);
  assert.match(run(["src/cli/studio.ts", "status"], { HANNIBAL_ROOT: root }).stdout, /s: review has lapsed/);
  const reviews = ["content", "reviews", "s.json"].join("/");
  assert.match(refuseEdit(reviews, undefined, "{}")!, /Only `npm run review`/);
  assert.match(refuseCommand(`echo x > ${reviews}`)!, /npm run review/);
});

test("verdicts come only from the verifier's report, lapse with the fact, and an unsupported one blocks", () => {
  const { root, put } = project();
  const f = fact({ status: "compared", hook: "Sheep matter" });
  put("content/facts/a.json", { ...f, compared: { hash: hashOf(root, f) } });
  const p = new Project(root);
  const said = JSON.parse(run(["src/cli/studio.ts", "packet", "--unverified"], { HANNIBAL_ROOT: root }).stdout);
  assert.equal(said.facts[0].fact, "a");
  assert.equal(said.facts[0].hook, "Sheep matter");
  assert.equal(said.passages["fictus-3-54"].text, PASSAGE);
  assert.equal("sources" in said.facts[0], false, "the verifier gets the passages, but not the quoted words");
  const report = (verdict: string, hash = said.facts[0].hash) => {
    put("report.json", [{ fact: "a", hash, verdict, reason: "The passage says so." }]);
    return run(["src/cli/studio.ts", "verdict", join(root, "report.json")], { HANNIBAL_ROOT: root });
  };
  assert.equal(report("supported", "stale").status, 1);
  assert.equal(p.isVerified("a"), false);
  assert.equal(report("supported").status, 0);
  assert.equal(p.isVerified("a"), true);
  assert.equal(run(["src/cli/studio.ts", "packet", "--unverified"], { HANNIBAL_ROOT: root }).stdout.includes('"fact": "a"'), false);
  // A new hook is a new claim: the verdict lapses.
  put("content/facts/a.json", { ...f, hook: "Sheep matter a lot", compared: { hash: hashOf(root, f) } });
  assert.equal(p.isVerified("a"), false);
  assert.match(warnings(root).join("\n"), /verdict has lapsed/);
  put("content/facts/a.json", { ...f, compared: { hash: hashOf(root, f) } });
  assert.equal(report("unsupported").status, 0);
  assert.match(errors(root).join("\n"), /verdicts\/a: the verifier found the fact unsupported/);
  assert.match(refuseEdit(["content", "verdicts", "a.json"].join("/"), undefined, "{}")!, /Only `npm run verdict`/);
  assert.match(refuseCommand(`echo x > ${["content", "verdicts", "a.json"].join("/")}`)!, /npm run verdict/);
});

/** A fact from one of the owner's books, compared where the library is, then checked where it is not (GitHub). */
function privateFact(): { root: string; put: (rel: string, data: unknown) => void; lib: string; f: Fact } {
  const { root, put } = project();
  const lib = mkdtempSync(join(tmpdir(), "hannibal-private-"));
  made.push(lib);
  mkdirSync(join(lib, "modern"));
  writeFileSync(join(lib, "modern", "meta.json"), "{}");
  writeFileSync(join(lib, "modern", "p12.txt"), "Invented modern words about nine hundred sheep.");
  mkdirSync(join(lib, "words"));
  writeFileSync(join(lib, "words", "a.json"), JSON.stringify({ fact: "a", words: { "modern-p12": ["nine hundred sheep"] } }));
  put("library/private.json", { documents: { modern: { author: "Ada Invented", title: "Modern", year: 2001 } } });
  put("content/sources/modern-p12.json", { document: "modern", passage: "p12" });
  const f = fact({ status: "compared", sources: [{ source: "modern-p12" }] });
  process.env.HANNIBAL_LIBRARY = lib;
  try {
    put("content/facts/a.json", { ...f, compared: { hash: new Project(root).factHash(f, "a") } });
  } finally {
    delete process.env.HANNIBAL_LIBRARY;
  }
  return { root, put, lib, f };
}

test("without the private library, a compared fact from a registered book is reported, not refused", () => {
  const { root, put } = privateFact();
  put("content/verdicts/a.json", { fact: "a", hash: "made where the library is", verdict: "supported", reason: "Invented.", by: "fact-verifier", date: "2026-12-06" });
  put("content/checks/a.json", { fact: "a", hash: "made where the library is", date: "2026-12-06" });
  assert.deepEqual(errors(root), []);
  const w = warnings(root).join("\n");
  assert.match(w, /facts: 1 not judged here: they rest on the owner's books, and the private library is missing \(HANNIBAL_LIBRARY\)/);
  assert.doesNotMatch(w, /lapsed|"modern" is not in the library/);
});

test("a missing library is never blamed on the work: verdicts and reviews are not judged here (#377)", () => {
  const { root, put, lib, f } = privateFact();
  const second = { ...f, claim: "Another invented claim" };
  const env = (HANNIBAL_LIBRARY: string) => ({ HANNIBAL_ROOT: root, HANNIBAL_LIBRARY });
  const status = (library: string) => run(["src/cli/studio.ts", "status"], env(library)).stdout;
  const script = { title: "S", beats: [{ id: "one", text: "Ein Satz.", see: "Someone walks.", facts: ["a"] }] };
  put("content/scripts/s.json", script);
  process.env.HANNIBAL_LIBRARY = lib;
  try {
    const p = new Project(root);
    put("content/verdicts/a.json", { fact: "a", hash: p.verdictHash(p.read<Fact>("facts", "a")!, "a"), verdict: "supported", reason: "Invented.", by: "fact-verifier", date: "2026-12-30" });
    put("content/reviews/s.json", { script: "s", hash: scriptHash(p, script), by: "fact-checker", date: "2026-12-30", sentences: [{ beat: "one", n: 1, text: "Ein Satz.", verdict: "supported", reason: "Invented." }] });
  } finally {
    delete process.env.HANNIBAL_LIBRARY;
  }
  const here = status(lib);
  assert.ok(here.startsWith(`Private library: found, ${lib}\n`), here);
  assert.match(here, /Facts: 1, verified: 1/);
  assert.match(here, /s: reviewed, 1 sentences supported/);
  const away = status("");
  assert.match(away, /^Private library: missing \(HANNIBAL_LIBRARY is not set\)/);
  assert.match(away, /judged by the verifier, not judged here \(library missing\): 1 \(a\)/);
  assert.match(away, /s: reviewed, not judged here \(library missing\)/);
  assert.doesNotMatch(away, /not yet verified|lapsed/);
  assert.doesNotMatch(warnings(root).join("\n"), /rests on|lapsed/);
  const packed = run(["src/cli/studio.ts", "packet", "--unverified"], env(""));
  assert.notEqual(packed.status, 0);
  assert.match(packed.stderr, /The private library is missing \(HANNIBAL_LIBRARY\): 1 of 1 facts/);
  assert.match(run(["src/cli/studio.ts", "script-packet", "s"], env("")).stderr, /The private library is missing/);
  // Strict where it matters: a doubt on record, and a fact nobody has judged, still warn without the library.
  put("content/verdicts/a.json", { ...new Project(root).read("verdicts", "a")!, verdict: "partly" });
  assert.match(warnings(root).join("\n"), /rests on "a", which the verifier has not found supported yet/);
  put("content/facts/b.json", { ...second, compared: { hash: "x" } });
  assert.match(status(""), /compared, not yet verified: 1 \(b\)/);
  // And with the library a change still lapses both.
  writeFileSync(join(lib, "modern", "p12.txt"), "Other words.");
  assert.match(status(lib), /compared, not yet verified: 2/);
  assert.match(status(lib), /s: review has lapsed/);
});

test("with the private library, the same fact gets the full check", () => {
  const { root, put, lib, f } = privateFact();
  process.env.HANNIBAL_LIBRARY = lib;
  try {
    assert.deepEqual(errors(root), []);
    assert.doesNotMatch(warnings(root).join("\n"), /not judged here/);
    // A changed page lapses it, as for any fact.
    writeFileSync(join(lib, "modern", "p12.txt"), "Other words.");
    assert.match(errors(root).join("\n"), /compared has lapsed/);
    put("content/facts/a.json", { ...f, compared: { hash: "0".repeat(64) } });
    assert.match(errors(root).join("\n"), /compared has lapsed/);
  } finally {
    delete process.env.HANNIBAL_LIBRARY;
  }
});

test("a book that is not registered, or words quoted from a registered one, are still refused without the library", () => {
  const { root, put } = privateFact();
  put("content/sources/unknown-p1.json", { document: "unknown-book", passage: "p1" });
  put("content/facts/b.json", fact({ status: "compared", sources: [{ source: "unknown-p1" }], compared: { hash: "x" } }));
  put("content/facts/c.json", fact({ sources: [{ source: "modern-p12", words: "Invented modern words" }] }));
  const e = errors(root).join("\n");
  assert.match(e, /facts\/b: "compared" is refused: the text of source "unknown-p1" is not in the library/);
  assert.match(e, /facts\/c: sources\/1: "modern" is private, so its words stay in the private library/);
});

test("a verifier's reason may name a page of the owner's book, never quote it", () => {
  const { root, put, lib } = privateFact();
  process.env.HANNIBAL_LIBRARY = lib;
  try {
    writeFileSync(join(lib, "modern", "p12.txt"), "Invented modern words about nine hundred sheep crossing a river that nobody ever named.");
    const f = JSON.parse(JSON.stringify(new Project(root).read<Fact>("facts", "a")));
    put("content/facts/a.json", { ...f, compared: { hash: new Project(root).factHash(f, "a") } });
    const env = { HANNIBAL_ROOT: root, HANNIBAL_LIBRARY: lib };
    const said = JSON.parse(run(["src/cli/studio.ts", "packet", "a"], env).stdout);
    assert.equal(said.passages["modern-p12"].access, "private");
    assert.equal(said.passages["fictus-3-54"], undefined);
    const report = (reason: string) => {
      put("report.json", [{ fact: "a", hash: said.facts[0].hash, verdict: "supported", reason }]);
      return run(["src/cli/studio.ts", "verdict", join(root, "report.json")], env);
    };
    // Ten words in a row from the book: refused, and nothing is written.
    const quoted = report("p12 says: 'modern words about nine hundred sheep crossing a river that nobody'.");
    assert.notEqual(quoted.status, 0);
    assert.match(quoted.stderr, /refused, the reason quotes the owner's book/);
    assert.equal(new Project(root).read("verdicts", "a"), undefined);
    // Named, with a short phrase: recorded.
    const told = report("p12 says: 'about nine hundred sheep crossing a river' that had no name.");
    assert.equal(told.status, 0, told.stderr);
    assert.deepEqual(errors(root), []);
    // A quoting verdict that got in some other way is an error where the library is.
    put("content/verdicts/a.json", { ...new Project(root).read("verdicts", "a")!, reason: "Invented MODERN words, about nine hundred sheep crossing a river that!" });
    assert.match(errors(root).join("\n"), /verdicts\/a: the reason quotes the owner's book/);
  } finally {
    delete process.env.HANNIBAL_LIBRARY;
  }
});

test("a free passage may be quoted in a reason", () => {
  const { root, put } = project();
  const f = fact({ status: "compared" });
  put("content/facts/a.json", { ...f, compared: { hash: hashOf(root, f) } });
  const said = JSON.parse(run(["src/cli/studio.ts", "packet", "a"], { HANNIBAL_ROOT: root }).stdout);
  assert.equal(said.passages["fictus-3-54"].access, "free");
  put("report.json", [{ fact: "a", hash: said.facts[0].hash, verdict: "supported", reason: "3.54: 'crossed the invented river with nine hundred sheep, and lost forty'." }]);
  assert.equal(run(["src/cli/studio.ts", "verdict", join(root, "report.json")], { HANNIBAL_ROOT: root }).status, 0);
});

test("a fact from the owner's book is compared against words kept in the private library", () => {
  const { root, put, lib, f } = privateFact();
  process.env.HANNIBAL_LIBRARY = lib;
  const words = (list: string[] | undefined) => {
    const file = join(lib, "words", "a.json");
    if (list) writeFileSync(file, JSON.stringify({ fact: "a", words: { "modern-p12": list } }));
    else rmSync(file);
  };
  const env = { HANNIBAL_ROOT: root, HANNIBAL_LIBRARY: lib };
  try {
    assert.deepEqual(errors(root), []);
    // Words that are not on the page: an error, and compare refuses.
    words(["nine thousand sheep"]);
    assert.match(errors(root).join("\n"), /words kept in the private library for "modern-p12" are not on modern p12/);
    put("content/facts/a.json", { ...f, status: "placeholder" });
    const refused = run(["src/cli/studio.ts", "compare", "a"], env);
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /not on modern p12/);
    // No words at all: compare refuses, naming where they go.
    words(undefined);
    assert.match(run(["src/cli/studio.ts", "compare", "a"], env).stderr, /needs the supporting words from "modern-p12" in the private library: HANNIBAL_LIBRARY\/words\/a\.json/);
    // Words on the page: compared, and the hash covers them.
    words(["nine hundred sheep"]);
    assert.equal(run(["src/cli/studio.ts", "compare", "a"], env).status, 0);
    assert.deepEqual(errors(root), []);
    words(["Invented modern words"]);
    assert.match(errors(root).join("\n"), /compared has lapsed/);
  } finally {
    delete process.env.HANNIBAL_LIBRARY;
  }
  // Where the library is not, nothing changes: a warning.
  assert.deepEqual(errors(root), []);
  assert.match(warnings(root).join("\n"), /1 not judged here/);
});
