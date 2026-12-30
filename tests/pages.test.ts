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
import { splitFigures } from "../src/library/figures.ts";
import { joinWords, type Layout, type Line } from "../src/library/pdf.ts";
import { makePdf, makeScanPdf, type Placed } from "./pdf-maker.ts";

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

/** Lines of the text column, each about as wide as the next, as a justified page sets them. */
const column = (n: number, from = 0): string[] => Array.from({ length: n }, (_, i) => `Line ${String(from + i).padStart(2, "0")}: the Fictians crossed the river Nemo with mules.`);

test("a plan's labels, its caption and a table's cells leave the passage for fig/, the text column stays (#62)", async () => {
  const lib = temp();
  const at = (text: string, x: number, y: number, size = 10): Placed => ({ text, x, y, size });
  const body = column(9);
  const plan: Placed[] = [
    at("THE FICTIAN WARS", 40, 800),
    // The plan: small labels scattered over the top of the page, a caption beside the column, a scale.
    at("FICTIAN FOOT", 60, 740, 6),
    at("Nemo camp", 300, 730, 6),
    at("CAVALRY", 80, 712, 6),
    at("MULES", 250, 712, 6),
    at("The Battle of Nemo, 218 BC", 380, 700, 9),
    // A label as large as the text, but alone in the middle of the column.
    at("Lake Nemo", 200, 670),
    at("2 km", 330, 650, 6),
    // The text: full lines, a paragraph's short last line, an indented first line, more full lines.
    ...body.slice(0, 4).map((l, i) => at(l, 40, 600 - i * 14)),
    at("and rested by the lake.", 40, 600 - 4 * 14),
    ...body.slice(4).map((l, i) => at(l, i ? 40 : 52, 600 - (5 + i) * 14)),
    // A table: cells at the text's size, wide gaps between them.
    at("Legion", 40, 400),
    at("Men", 180, 400),
    at("Mules", 300, 400),
    at("First", 40, 386),
    at("4,200", 180, 386),
    at("300", 300, 386),
    at("50", 200, 60),
  ];
  // The notes: a whole page set small, with one-line notes, stays whole.
  const notes: Placed[] = [
    at("THE FICTIAN WARS", 40, 800),
    ...[
      "1 Nemo, see the Fictian chronicle of Ada Invented, book 3, pages 15-35.",
      "2 Mules, chronicle 4. 12; the count of mules differs in the second copy.",
      "3 Lake, 5. 1.",
      "4 The camp by the lake, chronicle 6. 2-7, and the later reading in book 9.",
      "5 Rivers of the north, chronicle 7. 1-3; the ford is lost in both copies.",
    ].map((l, i) => at(l, 40, 760 - i * 11, 7)),
    at("51", 200, 60),
  ];
  // A third page with the running head, so that it is known as one and stays for cleaning to remove.
  writeFileSync(join(lib, "book.pdf"), makePdf([plan, notes, ["THE FICTIAN WARS", ...column(6, 20)]]));
  const info: BookInfo = { author: "Ada Invented", title: "The Fictian Wars", publisher: "Nowhere Press", year: 2001, language: "en", kind: "modern scholarship", licence: "in copyright", files: [{ path: "book.pdf", printed: [{ pdf: [1, 3], first: 50 }] }] };
  await register(lib, "ada-plan", info);
  const r = await writePages(lib, "ada-plan");
  assert.deepEqual(r.figures, [50]);
  const passage = readFileSync(join(lib, "ada-plan", "p50.txt"), "utf8");
  assert.equal(passage, `${[...body.slice(0, 4), "and rested by the lake.", ...body.slice(4)].join("\n")}\n`);
  const figure = readFileSync(join(lib, "ada-plan", "fig", "p50.txt"), "utf8");
  assert.doesNotMatch(figure, /FICTIAN WARS|50/);
  for (const label of ["FICTIAN FOOT", "Nemo camp", "CAVALRY", "MULES", "The Battle of Nemo, 218 BC", "Lake Nemo", "2 km", "Legion", "4,200"]) assert.ok(figure.includes(label), label);
  // The raw page still holds everything the file said.
  assert.match(readFileSync(join(lib, "ada-plan", "raw", "p50.txt"), "utf8"), /FICTIAN FOOT[\s\S]*and rested by the lake/);
  // The notes page is all small type: it is the column, and nothing leaves it.
  assert.match(readFileSync(join(lib, "ada-plan", "p51.txt"), "utf8"), /^1 Nemo[\s\S]*3 Lake, 5\. 1\.\n[\s\S]*ford is lost in both copies\.\n$/);
  assert.equal(existsSync(join(lib, "ada-plan", "fig", "p51.txt")), false);
});

test("a page with no text column to measure keeps all its lines", () => {
  const page: Layout = { width: 595, height: 842, lines: ["Fictia", "Nemo"].map((t, i) => ({ text: `${t}\n`, words: [{ str: t, x0: 100 + i * 50, x1: 130 + i * 50, y: 500 - i * 30, size: 6 }] })) };
  assert.deepEqual(splitFigures(page), { text: "Fictia\nNemo\n", figure: "" });
});

test("a text layer that ends a line after every word gets its lines back; other pages stay as they are", () => {
  // Every word its own line, baselines a little off as in a scan; a label far below stands alone.
  const word = (str: string, x: number, y: number): Line => ({ text: `${str}\n`, words: [{ str, x0: x, x1: x + 5 * str.length, y, size: 10 }] });
  const lines: Line[] = [];
  for (let r = 0; r < 10; r++) [["Nemo", 50], ["crossed", 75], ["the", 115], ["ford", 135]].forEach(([w, x], i) => lines.push(word(w as string, x as number, 700 - 12 * r + (i % 2))));
  lines.push(word("Fictia", 50, 400));
  const joined = joinWords(lines);
  assert.deepEqual(joined.map((l) => l.text), [...Array(10).fill("Nemo crossed the ford\n"), "Fictia\n"]);
  assert.equal(joined[0].words.length, 4);
  // A page of whole lines, and a map with a few labels, come back untouched.
  const whole = Array.from({ length: 50 }, (_, r): Line => ({ text: "Nemo crossed the ford\n", words: [{ str: "Nemo crossed the ford", x0: 50, x1: 200, y: 700 - 12 * r, size: 10 }] }));
  assert.equal(joinWords(whole), whole);
  const labels = [word("Nemo", 50, 700), word("Fictia", 90, 700)];
  assert.equal(joinWords(labels), labels);
});

test("a year before BC or a day before its month is not a note number, nor the end of a thousand", () => {
  const raw = "The first campaigns, 58 BC, were won.12 The Gauls came.\nCicero, 15 March 60 BC. He left.7\nIt fell in the war, 264 B.C. All was over.\nThe 32,000 Boii stayed.\n1.25\nHe fought.\nStrabo (born c. 64 B.C.E.).\n";
  const text = cleanPage(raw, 205, new Set());
  assert.match(text, /campaigns, 58 BC, were won\.\[\^12\] The Gauls/);
  assert.match(text, /Cicero, 15 March 60 BC\. He left\.\[\^7\]/);
  assert.match(text, /The 32,000 Boii stayed\.\n1\.25\nHe fought/);
  assert.match(text, /c\. 64 B\.C\.E\./);
  assert.match(text, /war, 264 B\.C\. All/);
});
