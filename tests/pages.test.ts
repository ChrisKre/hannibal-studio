/**
 * A registered book becomes one passage per printed page (story #24). Invented books only, made in temporary folders.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { pageText, stripBrowser } from "../src/library/ocr.ts";
import { cleanPage, quality, runningHeads, writePages } from "../src/library/pages.ts";
import { type BookInfo, register } from "../src/library/register.ts";
import { makePdf, makeScanPdf } from "./pdf-maker.ts";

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
  // Specks and a stray mark beside the page number, as recognition reads them, go too; a lone "7" on page 8 stays.
  assert.equal(cleanPage("¥\nTHE FICTIAN WARS\nThe snow came.\n166 4\n|", 166, heads), "The snow came.\n");
  assert.equal(cleanPage("The snow came.\n100 J", 100, heads), "The snow came.\n");
  assert.equal(cleanPage("The snow came.\nIn 166 BC", 166, heads), "The snow came.\nIn 166 BC\n");
  // A hyphen between two words is the author's, and stays.
  assert.equal(cleanPage("a well-\nTrained army", 1, heads), "a well-\nTrained army\n");
});

test("running heads are lines that open many pages", () => {
  const pages = ["THE FICTIAN WARS\na", "THE FICTIAN WARS\nb", "INVASION\nc", "THE FICTIAN WARS\nd", "Only once\ne"];
  assert.deepEqual([...runningHeads(pages)], ["THE FICTIAN WARS"]);
  // Recognition adds marks around a head ("THE FICTIAN WARS |"): it is still the same head.
  const read = ["THE FICTIAN WARS |\na", "rr F THE FICTIAN WARS\nb", "THE FICTIAN WARS.\nc"];
  assert.deepEqual([...runningHeads(read)], ["THE FICTIAN WARS"]);
  assert.equal(cleanPage("THE FICTIAN WARS |\nThe snow came.", 9, runningHeads(read)), "The snow came.\n");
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
  assert.match(run.stdout, /no passages\. None of its 3 pages has a text layer\. Add --ocr/);
  assert.doesNotMatch(run.stdout, /undefined/);
});

test("what a browser printed around a page from a web reader is removed, the book's words are not", () => {
  const page = ["Firefox https://reader.example/fictian/", "THE FICTIAN WARS |", "The Fictians crossed in 218.", "Of 9 mules, 3 were lost.", "166", "166 von 412 23.12.2025, 22:54", "4"].join("\n");
  assert.equal(stripBrowser(page), ["THE FICTIAN WARS |", "The Fictians crossed in 218.", "Of 9 mules, 3 were lost.", "166"].join("\n"));
  assert.equal(stripBrowser("Page 3 of 9 marched on.\nThe end."), "Page 3 of 9 marched on.\nThe end.");
  assert.equal(stripBrowser("a\nb\nPage 2 of 9"), "a\nb");
  assert.equal(stripBrowser("a\nb\n120 E 23.12.2025, 22:54"), "a\nb");
  assert.equal(stripBrowser("a\nOn 23.12.218 at 22:54 the army left."), "a\nOn 23.12.218 at 22:54 the army left.");
});

test("marks beside the text column are left out, the author's words are not", () => {
  const line = (...ws: [string, number, number][]): [string, number, number, number][] => ws.map(([t, x0, x1]) => [t, 90, x0, x1]);
  const lines = [
    line(["[", 20, 30], ["kb", 40, 70]),
    line(["The", 100, 150], ["snow", 160, 230], ["came", 240, 320], ["down", 330, 900]),
    line(["|", 70, 80], ["and", 100, 150], ["the", 160, 210], ["mules", 220, 300], ["slid.", 310, 900]),
    line(["The", 100, 150], ["army", 160, 230], ["waited", 240, 330], ["until", 340, 900]),
    line(["day", 100, 150], ["3.", 160, 920]),
    line(["Then", 100, 150], ["it", 160, 900], ["|", 990, 1000]),
  ];
  assert.equal(pageText({ lines, confidence: 90 }), "The snow came down\nand the mules slid.\nThe army waited until\nday 3.\nThen it");
});

test("a scanned book becomes passages through text recognition, with a confidence per page and a cache", { timeout: 180_000 }, async () => {
  const lib = temp();
  const text = (n: number): string[] => [
    "THE FICTIAN WARS",
    "The army crossed the river at dawn and marched",
    "north along the valley for nine days, while the",
    "cavalry watched the passes and the mules carried",
    "grain, salt and wine for the long road ahead.",
    `They camped by the lake on the evening of day ${n}.`,
    String(n),
  ];
  writeFileSync(join(lib, "scan.pdf"), await makeScanPdf([text(1), [], text(3)]));
  const info: BookInfo = { author: "Ada Invented", title: "Scanned", publisher: "Nowhere Press", year: 2001, language: "en", kind: "modern scholarship", licence: "in copyright", files: [{ path: "scan.pdf", printed: [{ pdf: [1, 3], first: 1 }] }] };
  await register(lib, "ada-scan", info);
  const r = await writePages(lib, "ada-scan", { ocr: true });
  assert.deepEqual(r.pages.map((p) => [p.printed, p.read]), [[1, "recognition"], [3, "recognition"]]);
  assert.deepEqual(r.without_text, [2]);
  assert.match(r.engine!, /^tesseract\.js /);
  for (const p of r.pages) assert.ok(p.confidence! > 80, `confidence ${p.confidence}`);
  const p3 = readFileSync(join(lib, "ada-scan", "p3.txt"), "utf8");
  assert.match(p3, /The army crossed the river at dawn/);
  assert.match(p3, /evening of day 3\./);
  assert.doesNotMatch(p3, /\n3\n/);
  // A second run takes the cached pages: same report, no new reading.
  const again = await writePages(lib, "ada-scan", { ocr: true });
  assert.deepEqual(again, r);
});
