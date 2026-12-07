/**
 * E-books without printed pages become passages by chapter and section (story #63). Invented books only, made in
 * temporary folders: the two Hoyos books were looked at to learn their marks, never used as test data.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { isHeading, markNotes, roman, splitChapters, writeChapters } from "../src/library/chapters.ts";
import { type BookInfo, problems, register } from "../src/library/register.ts";
import { makePdf } from "./pdf-maker.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const temp = (): string => {
  const d = mkdtempSync(join(tmpdir(), "chapters-"));
  made.push(d);
  return d;
};

const book = (files: BookInfo["files"]): BookInfo => ({ author: "Ada Invented", title: "The Fictian Wars", publisher: "Nowhere Press", year: 2009, language: "en", kind: "modern scholarship", licence: "in copyright", files });

test("Roman numerals", () => {
  assert.deepEqual([1, 4, 9, 14, 18, 40].map(roman), ["I", "IV", "IX", "XIV", "XVIII", "XL"]);
});

test("headings are lines in capitals, not captions or part titles", () => {
  assert.ok(isHeading("THE MULES OF NEMO"));
  assert.ok(isHeading("WAR AIMS: 219–218"));
  assert.equal(isHeading("The mules of Nemo"), false);
  assert.equal(isHeading("FIGURE 4.2"), false);
  assert.equal(isHeading("PART TWO"), false);
  assert.equal(isHeading("12"), false);
  assert.equal(isHeading("AD"), false);
});

test("note numbers are marked only where they follow the chapter's count", () => {
  const lines = ["The Fictians had 3,000 Gauls and left in 219.", "They crossed the Nemo.1 The rain fell for 12 days.", "Ada doubts it,2 citing Polyx 21.4 and the year 241.3", "The mules were lost.", "4", "The end came in 2,000 BC.5"];
  const m = markNotes(lines, 1);
  assert.deepEqual(m.lines, ["The Fictians had 3,000 Gauls and left in 219.", "They crossed the Nemo.[^1] The rain fell for 12 days.", "Ada doubts it,[^2] citing Polyx 21.4 and the year 241.[^3]", "The mules were lost.[^4]", "The end came in 2,000 BC.[^5]"]);
  assert.equal(m.next, 6);
  // A number far ahead of the count is the author's, not a note; so is one with a space, unless it is the next.
  assert.deepEqual(markNotes(["in the year 44.", "It rained.40", "the river. 7"], 1).lines, ["in the year 44.", "It rained.40", "the river. 7"]);
  assert.deepEqual(markNotes(["the river. 7"], 7).lines, ["the river.[^7]"]);
});

const romanBook = (): string[][] => [
  ["Cover"],
  ["INTRODUCTION", "The Fictians are remembered for one march.1", "Everybody knows the mules."],
  ["I", "THE MARCH OF THE", "MULES", "I", "The army left at dawn and crossed the Nemo.1", "Nobody counted the 3,000 mules."],
  ["They camped by the lake.2", "II", "Rain fell for nine days on the passes.3"],
  ["II", "THE LAKE", "I", "The lake was cold.1 V", "VI", "The mules swam across it."],
  ["NOTES TO THE TEXT", "I THE MARCH OF THE MULES", "1 Polyx 3.4."],
];

test("a book numbered in Roman numerals splits into chapters and sections, and a stray numeral stays text", () => {
  const s = splitChapters(romanBook().map((p) => p.join("\n")), { pdf: [3, 5], numbers: "roman", sections: "numerals" }, [{ name: "intro", pdf: [2, 2] }]);
  assert.deepEqual(
    s.passages.map((p) => [p.name, p.heading, p.pdf]),
    [
      ["intro", "INTRODUCTION", [2, 2]],
      ["c1.1", "I", [3, 4]],
      ["c1.2", "II", [4, 4]],
      ["c2.1", "I", [5, 5]],
    ],
  );
  assert.deepEqual(s.titles, { 1: "THE MARCH OF THE MULES", 2: "THE LAKE" });
  const c11 = s.passages[1].text;
  assert.equal(c11, "The army left at dawn and crossed the Nemo.[^1]\nNobody counted the 3,000 mules.\nThey camped by the lake.[^2]\n");
  assert.match(s.passages[1].raw, /^I\nTHE MARCH OF THE\nMULES\nI\n/);
  // "VI" is not section II, so it stays in the text; the notes count again from 1 in each chapter.
  assert.equal(s.passages[3].text, "The lake was cold.[^1] V\nVI\nThe mules swam across it.\n");
  assert.equal(s.passages[0].text, "The Fictians are remembered for one march.[^1]\nEverybody knows the mules.\n");
  assert.equal(s.notes, 5);
  assert.equal(s.unplaced, 0);
});

const arabicBook = (): string[][] => [
  ["1", "THE MULES", "The mules were counted twice.1", "WHO COUNTED", "Ada counted them, with a hyphen-", "ated word kept as the author set it."],
  ["FIGURE 1.1", "A mule, as a later painter saw it", "(detail).", "Then Ada counted again.2", "3", "The count stood at", "13"],
  ["PART TWO", "THE LAKE YEARS", "219–218"],
  ["2", "THE LAKE", "ON THE SHORE", "The army waited.1"],
];

test("a book numbered in Arabic numerals with headings: the opening is section 0, captions and part pages leave the text", () => {
  const s = splitChapters(arabicBook().map((p) => p.join("\n")), { pdf: [1, 4], numbers: "arabic", sections: "headings" });
  assert.deepEqual(
    s.passages.map((p) => [p.name, p.heading, p.pdf]),
    [
      ["c1.0", "THE MULES", [1, 1]],
      ["c1.1", "WHO COUNTED", [1, 2]],
      ["c2.1", "ON THE SHORE", [4, 4]],
    ],
  );
  // The hyphen at a line end is kept: in these books it belongs to the author.
  assert.equal(s.passages[1].text, "Ada counted them, with a hyphen-\nated word kept as the author set it.\nThen Ada counted again.[^2][^3]\nThe count stood at\n13\n");
  assert.deepEqual(s.figures, [{ pdf: 2, caption: "FIGURE 1.1 A mule, as a later painter saw it (detail)." }]);
  assert.deepEqual(s.skipped, [3]);
  assert.match(s.passages[1].raw, /FIGURE 1\.1/);
});

test("chapter marks are checked when a book is registered", () => {
  const bad = book([{ path: "b.pdf", printed: [{ pdf: [1, 2], first: 1 }], chapters: { pdf: [3, 1], numbers: "greek" as "roman", sections: "numerals" }, parts: [{ name: "c2", pdf: [1, 1] }] }]);
  const p = problems(bad).join("\n");
  assert.match(p, /by printed page or by chapter, not both/);
  assert.match(p, /"chapters" needs "pdf"/);
  assert.match(p, /"numbers" must be "roman" or "arabic"/);
  assert.match(p, /part "c2" needs a name of lower-case letters/);
  assert.deepEqual(problems(book([{ path: "b.pdf", chapters: { pdf: [1, 2], numbers: "arabic", sections: "headings" }, parts: [{ name: "intro", pdf: [1, 1] }] }])), []);
});

test("an e-book registered with chapter marks becomes passages named by chapter and section, with a report", async () => {
  const lib = temp();
  writeFileSync(join(lib, "ebook.pdf"), makePdf(romanBook()));
  await assert.rejects(register(lib, "ada-e", book([{ path: "ebook.pdf", chapters: { pdf: [3, 9], numbers: "roman", sections: "numerals" } }])), /ends at PDF page 9, but the file has 6/);
  await register(lib, "ada-e", book([{ path: "ebook.pdf", chapters: { pdf: [3, 5], numbers: "roman", sections: "numerals" }, parts: [{ name: "intro", pdf: [2, 2] }] }]));
  const r = await writeChapters(lib, "ada-e");
  assert.deepEqual(r.passages.map((p) => p.name), ["intro", "c1.1", "c1.2", "c2.1"]);
  assert.equal(r.cited_by, "chapter and section");
  assert.equal(readFileSync(join(lib, "ada-e", "c1.2.txt"), "utf8"), "Rain fell for nine days on the passes.[^3]\n");
  assert.match(readFileSync(join(lib, "ada-e", "raw", "c1.2.txt"), "utf8"), /^II\n/);
  assert.equal(existsSync(join(lib, "ada-e", "p1.txt")), false);
  assert.deepEqual(JSON.parse(readFileSync(join(lib, "ada-e", "passages.json"), "utf8")), JSON.parse(JSON.stringify(r)));

  // The command picks chapters for such a book by itself.
  const run = spawnSync(process.execPath, [join(import.meta.dirname, "..", "src", "cli", "studio.ts"), "library", "pages", "ada-e"], { env: { ...process.env, HANNIBAL_LIBRARY: lib }, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /ada-e: 4 passages by chapter and section \(intro … c2\.1\), 2 chapters/);

  writeFileSync(join(lib, "ebook.pdf"), makePdf(arabicBook()));
  await assert.rejects(writeChapters(lib, "ada-e"), /changed since it was registered/);
  await assert.rejects(writeChapters(lib, "nobody"), /not registered/);
});
