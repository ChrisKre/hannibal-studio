/**
 * The Read routine's queue and reading log (#88), on invented documents in temporary folders.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";
import { checkProject, Project } from "../src/check/content.ts";
import { coverage, nextToRead, passageHash, type Queue } from "../src/check/reading.ts";

const made: string[] = [];
afterEach(() => {
  delete process.env.HANNIBAL_LIBRARY;
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

function setup() {
  const root = mkdtempSync(join(tmpdir(), "hannibal-read-"));
  const lib = mkdtempSync(join(tmpdir(), "hannibal-read-lib-"));
  made.push(root, lib);
  const put = (base: string, rel: string, data: unknown) => {
    const p = join(base, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 2));
  };
  put(root, "library/free/fictus/meta.json", { author: "Nobody", title: "Fictus", translator: "Nobody", edition: "none", licence: "invented", url: "about:blank" });
  put(root, "library/free/fictus/1.1.txt", "An invented ancient passage.");
  for (const n of [10, 11, 12, 13]) put(lib, `modern/p${n}.txt`, `Invented modern page ${n}.`);
  put(lib, "modern/meta.json", {});
  put(lib, "unchecked/p1.txt", "A book whose gate is not approved.");
  put(lib, "unchecked/meta.json", {});
  put(root, "library/private.json", { documents: { modern: { author: "A", title: "Modern", year: 2001 }, unchecked: { author: "B", title: "Unchecked", year: 2002 } } });
  put(root, "content/facts/f.json", { claim: "Invented", kind: "event", sources: [], status: "from memory" });
  process.env.HANNIBAL_LIBRARY = lib;
  return { root, lib, put };
}

const queue = (entries: Queue["entries"]): Queue => ({ readable: { modern: "#1" }, entries });
const names = (p: Project, q: Queue) => nextToRead(p, q).map((n) => `${n.tier}:${n.document}/${n.passage}${n.blocked ? "!" : ""}`);

test("the queue gives now, then next; background only once both are read", () => {
  const { root, put } = setup();
  const q = queue([
    { tier: "next", document: "modern", passages: ["p13"] },
    { tier: "now", document: "modern", passages: "p11-p12" },
    { tier: "background", document: "fictus", passages: ["1.1"] },
  ]);
  const p = () => new Project(root);
  assert.deepEqual(names(p(), q), ["now:modern/p11", "now:modern/p12", "next:modern/p13"]);
  put(root, "content/reading/modern.json", {
    document: "modern",
    passages: Object.fromEntries(["p11", "p12", "p13"].map((ps) => [ps, { date: "2026-12-07", hash: passageHash(`Invented modern page ${ps.slice(1)}.`) }])),
  });
  // Now and next are read: the named background entry, then every unread page of every readable book.
  assert.deepEqual(names(p(), q), ["background:fictus/1.1", "background:modern/p10"]);
  assert.deepEqual(coverage(p(), q), [{ document: "modern", read: 3, total: 4 }]);
});

test("a book without an approved gate and a missing passage are blocked, with the reason", () => {
  const { root } = setup();
  const next = nextToRead(new Project(root), queue([{ tier: "now", document: "unchecked", passages: ["p1"] }, { tier: "now", document: "fictus", passages: ["1.2"] }]));
  assert.match(next[0].blocked!, /gate of "unchecked" is not approved/);
  assert.match(next[1].blocked!, /fictus 1\.2 is not in the library: bring it in first/);
});

test("a page whose text changed since it was read is read again, and the check says so", () => {
  const { root, lib, put } = setup();
  put(root, "content/reading/modern.json", { document: "modern", passages: { p11: { date: "2026-12-07", hash: passageHash("Invented modern page 11."), facts: ["f"] } } });
  const q = queue([{ tier: "now", document: "modern", passages: ["p11"] }]);
  assert.equal(names(new Project(root), q).includes("now:modern/p11"), false);
  writeFileSync(join(lib, "modern", "p11.txt"), "A better reading of page 11.");
  assert.deepEqual(names(new Project(root), q)[0], "now:modern/p11");
  assert.match(checkProject(root).map((i) => `${i.where}: ${i.text}`).join("\n"), /reading\/modern: p11: the passage changed since it was read/);
});

test("the check refuses a bad queue and a log that names facts that do not exist", () => {
  const { root, put } = setup();
  put(root, "content/queue.json", { readable: { nowhere: "#9" }, entries: [{ tier: "soon", document: "modern", passages: "pages 1 to 3" }] });
  put(root, "content/reading/modern.json", { document: "modern", passages: { p10: { date: "today", facts: ["ghost"] } } });
  const errs = checkProject(root).filter((i) => i.level === "error").map((i) => `${i.where}: ${i.text}`).join("\n");
  assert.match(errs, /queue: readable names "nowhere", which is not a registered book/);
  assert.match(errs, /queue: entries\/1: "tier" must be one of: now, next, background/);
  assert.match(errs, /queue: entries\/1: "passages" must be a list/);
  assert.match(errs, /reading\/modern: p10: needs "date"/);
  assert.match(errs, /reading\/modern: p10: names fact "ghost", which does not exist/);
});
