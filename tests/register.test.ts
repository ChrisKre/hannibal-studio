/**
 * Registering a book (story #22), on invented books made here: PDFs written by hand, with invented words.
 * No real book is ever read by the tests.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { pdfPages } from "../src/library/pdf.ts";
import { type BookInfo, printedPage, problems, register } from "../src/library/register.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const temp = (): string => {
  const d = mkdtempSync(join(tmpdir(), "register-"));
  made.push(d);
  return d;
};

/** A minimal PDF: one page per entry, each line of text set in Helvetica. An empty entry is a page without text. */
function makePdf(pages: string[][]): Buffer {
  const objects: string[] = [];
  const add = (body: string): number => objects.push(body);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add(""); // pages, filled in below
  const font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const kids: number[] = [];
  for (const lines of pages) {
    const ops = lines.map((l, i) => `BT /F1 10 Tf 40 ${780 - i * 14} Td (${l.replace(/[()\\]/g, "\\$&")}) Tj ET`).join("\n");
    const content = add(`<< /Length ${Buffer.byteLength(ops)} >>\nstream\n${ops}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

/** A page of invented prose, different for every n, long enough to count as a text page. */
const prose = (n: number): string[] => Array.from({ length: 8 }, (_, i) => `Page ${n} line ${i}: the Fictians crossed the river Nemo with ${n * 7 + i} mules.`);

const INFO = (files: BookInfo["files"]): BookInfo => ({
  author: "Ada Invented",
  title: "The Fictian Wars",
  publisher: "Nowhere Press",
  place: "Utopia",
  year: 2001,
  isbn: ["0-000-00000-0"],
  language: "en",
  kind: "modern scholarship",
  licence: "in copyright",
  files,
});

test("a PDF's text layer is read page by page, and a page without text comes back empty", async () => {
  const dir = temp();
  writeFileSync(join(dir, "a.pdf"), makePdf([prose(1), [], prose(3)]));
  const pages = await pdfPages(join(dir, "a.pdf"));
  assert.equal(pages.length, 3);
  assert.match(pages[0], /Page 1 line 0: the Fictians crossed the river Nemo/);
  assert.equal(pages[1].trim(), "");
});

test("a book is registered with its details, every file hashed, printed pages mapped and splits found", async () => {
  const lib = temp();
  mkdirSync(join(lib, "inbox"));
  // The whole book: a cover without text, then six pages of text, printed 1 to 6.
  writeFileSync(join(lib, "inbox", "whole.pdf"), makePdf([[], ...[1, 2, 3, 4, 5, 6].map(prose)]));
  // A split of pages 4-6, as an owner's upload might be.
  writeFileSync(join(lib, "inbox", "part.pdf"), makePdf([4, 5, 6].map(prose)));
  writeFileSync(join(lib, "inbox", "whole.txt"), "Text from the PDF, without page breaks.");
  const meta = await register(
    lib,
    "ada-fictian-wars",
    INFO([
      { path: "inbox/whole.pdf", printed: [{ pdf: [2, 7], first: 1 }] },
      { path: join(lib, "inbox", "part.pdf"), printed: [{ pdf: [1, 3], first: 4 }] },
      { path: "inbox/whole.txt" },
    ]),
  );
  const written = JSON.parse(readFileSync(join(lib, "ada-fictian-wars", "meta.json"), "utf8"));
  assert.deepEqual(written, JSON.parse(JSON.stringify(meta)));
  assert.equal(written.title, "The Fictian Wars");
  const [whole, part, txt] = meta.files;
  assert.equal(whole.pdf_pages, 7);
  assert.deepEqual(whole.pages_without_text, [1]);
  assert.equal(whole.text, "layer");
  assert.match(whole.sha256, /^[0-9a-f]{64}$/);
  assert.equal(part.path, "inbox/part.pdf", "an absolute path inside the library is stored relative to it");
  assert.equal(printedPage(whole, 1), undefined, "the cover has no printed number");
  assert.equal(printedPage(whole, 2), 1);
  assert.equal(printedPage(part, 2), 5);
  assert.deepEqual(meta.duplicates, [{ file: "inbox/part.pdf", pdf: [1, 3], same_as: { file: "inbox/whole.pdf", pdf: [5, 7] } }]);
  assert.equal(txt.text, "extraction");
  assert.match(txt.note!, /no page breaks/);
  // The originals are untouched.
  assert.equal(readFileSync(join(lib, "inbox", "whole.txt"), "utf8"), "Text from the PDF, without page breaks.");
});

test("an image-only PDF is registered as having no text layer", async () => {
  const lib = temp();
  writeFileSync(join(lib, "scan.pdf"), makePdf([[], [], ["Page 3"]]));
  const meta = await register(lib, "ada-scan", INFO([{ path: "scan.pdf" }]));
  assert.equal(meta.files[0].text, "none");
  assert.deepEqual(meta.duplicates, []);
});

test("missing details, bad ranges and bad ids are refused, and nothing is written", async () => {
  const lib = temp();
  writeFileSync(join(lib, "a.pdf"), makePdf([prose(1)]));
  const bad = { ...INFO([{ path: "a.pdf", printed: [{ pdf: [3, 1], first: 1 }] }]), licence: "", kind: "novel" } as unknown as BookInfo;
  assert.deepEqual(problems(bad), ['"licence" is missing', '"kind" must be one of: modern scholarship, ancient text in translation, thesis, popular', 'a.pdf: a printed range needs "pdf": [first, last] and "first" as whole numbers']);
  await assert.rejects(register(lib, "ada", bad), /licence/);
  await assert.rejects(register(lib, "Ada Book", INFO([{ path: "a.pdf" }])), /lower case/);
  await assert.rejects(register(lib, "ada", INFO([{ path: "a.pdf", printed: [{ pdf: [1, 5], first: 1 }] }])), /has 1/);
  await assert.rejects(register(lib, "ada", INFO([{ path: "missing.pdf" }])), /no such file/);
  assert.equal(existsSync(join(lib, "ada")), false);
});

test("a registration is not changed silently", async () => {
  const lib = temp();
  writeFileSync(join(lib, "a.pdf"), makePdf([prose(1)]));
  await register(lib, "ada", INFO([{ path: "a.pdf" }]));
  await register(lib, "ada", INFO([{ path: "a.pdf" }])); // the same details again: fine
  await assert.rejects(register(lib, "ada", { ...INFO([{ path: "a.pdf" }]), year: 2002 }), /--replace/);
  await register(lib, "ada", { ...INFO([{ path: "a.pdf" }]), year: 2002 }, true);
  assert.equal(JSON.parse(readFileSync(join(lib, "ada", "meta.json"), "utf8")).year, 2002);
});
