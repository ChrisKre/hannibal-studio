/**
 * A registered book becomes one passage per printed page (story #24). Invented books only, made in temporary folders.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { cleanPage, quality, runningHeads, writePages } from "../src/library/pages.ts";
import { type BookInfo, register } from "../src/library/register.ts";
import { makePdf } from "./pdf-maker.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const temp = (): string => {
  const d = mkdtempSync(join(tmpdir(), "pages-"));
  made.push(d);
  return d;
};

test("a page loses its running head, its page number and line-end splits, and keeps note numbers marked", () => {
  const heads = new Set(["THE FICTIAN WARS"]);
  const raw = ["THE FICTIAN WARS", "The Fictians marched for", "nine days over the moun-", "tains of Nemo, as their gen-", "eral had sworn. 12", "Then the snow came.", "5°", ""].join("\n");
  assert.equal(cleanPage(raw, 50, heads), "The Fictians marched for\nnine days over the mountains\nof Nemo, as their general\nhad sworn.[^12]\nThen the snow came.\n");
  // A head that is not in the set, and a number that is not this page's, stay: they may be the author's.
  assert.equal(cleanPage("CHAPTER ONE\nIn 218 the Fictians left.\n7", 8, heads), "CHAPTER ONE\nIn 218 the Fictians left.\n7\n");
  // A hyphen between two words is the author's, and stays.
  assert.equal(cleanPage("a well-\nTrained army", 1, heads), "a well-\nTrained army\n");
});

test("running heads are lines that open many pages", () => {
  const pages = ["THE FICTIAN WARS\na", "THE FICTIAN WARS\nb", "INVASION\nc", "THE FICTIAN WARS\nd", "Only once\ne"];
  assert.deepEqual([...runningHeads(pages)], ["THE FICTIAN WARS"]);
});

test("a page full of words nobody else used scores low", () => {
  const good = "the army crossed the river and the army rested by the river";
  const q = quality([good, good, `${good} xqzv blorf trunk`, "zzkq wvvp qqxr"]);
  assert.equal(q[0], 1);
  assert.ok(q[2] < 1 && q[2] > 0.7);
  assert.equal(q[3], 0);
});

test("a registered book becomes passages named by printed page, with its raw pages and a report", async () => {
  const lib = temp();
  const body = (n: number): string[] => ["THE FICTIAN WARS", ...Array.from({ length: 6 }, (_, i) => `Page ${n} line ${i}: the Fictians crossed the river Nemo with mules.`), String(n)];
  // A cover, then printed pages 1 to 4, of which 3 is a map without text.
  writeFileSync(join(lib, "book.pdf"), makePdf([[], body(1), body(2), [], body(4)]));
  const info: BookInfo = { author: "Ada Invented", title: "The Fictian Wars", publisher: "Nowhere Press", year: 2001, language: "en", kind: "modern scholarship", licence: "in copyright", files: [{ path: "book.pdf", printed: [{ pdf: [2, 5], first: 1 }] }] };
  await register(lib, "ada", info);
  const r = await writePages(lib, "ada");
  assert.deepEqual(r.pages.map((p) => [p.printed, p.pdf]), [[1, 2], [2, 3], [4, 5]]);
  assert.deepEqual(r.without_text, [3]);
  assert.equal(existsSync(join(lib, "ada", "p3.txt")), false);
  const p2 = readFileSync(join(lib, "ada", "p2.txt"), "utf8");
  assert.match(p2, /^Page 2 line 0: the Fictians crossed/);
  assert.doesNotMatch(p2, /FICTIAN WARS|\n2\n/);
  assert.match(readFileSync(join(lib, "ada", "raw", "p2.txt"), "utf8"), /THE FICTIAN WARS/);
  assert.deepEqual(JSON.parse(readFileSync(join(lib, "ada", "pages.json"), "utf8")), JSON.parse(JSON.stringify(r)));
  // A file changed after registering is refused.
  writeFileSync(join(lib, "book.pdf"), makePdf([[], body(1)]));
  await assert.rejects(writePages(lib, "ada"), /changed since it was registered/);
  await assert.rejects(writePages(lib, "nobody"), /not registered/);
});

test("a book without any text layer is reported as needing text recognition, not as empty page numbers", async () => {
  const lib = temp();
  writeFileSync(join(lib, "scan.pdf"), makePdf([[], [], []]));
  const info: BookInfo = { author: "Ada Invented", title: "Scanned", publisher: "Nowhere Press", year: 2001, language: "en", kind: "modern scholarship", licence: "in copyright", files: [{ path: "scan.pdf", printed: [{ pdf: [1, 3], first: 1 }] }] };
  await register(lib, "ada-scan", info);
  const run = spawnSync(process.execPath, [join(import.meta.dirname, "..", "src", "cli", "studio.ts"), "library", "pages", "ada-scan"], { env: { ...process.env, HANNIBAL_LIBRARY: lib }, encoding: "utf8" });
  assert.equal(run.status, 0);
  assert.match(run.stdout, /no passages\. None of its 3 pages has a text layer: it needs text recognition/);
  assert.doesNotMatch(run.stdout, /undefined/);
});
