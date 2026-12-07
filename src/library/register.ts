/**
 * Registering a book in the private library (story #22). The owner's details of the book, and every file it came
 * in, go into DOC/meta.json in HANNIBAL_LIBRARY, never into git. The files themselves are never changed: they are
 * hashed, measured, and compared page by page, so splits and duplicates are listed rather than trusted or deleted.
 *
 * Design: docs/design/book-ingest-and-fact-labels.md; decisions in docs/decisions.md (#49).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, isAbsolute, join, relative, resolve } from "node:path";
import { pdfPages } from "./pdf.ts";

export const KINDS = ["modern scholarship", "ancient text in translation", "thesis", "popular"] as const;
const REQUIRED = ["author", "title", "publisher", "year", "language", "kind", "licence"] as const;

/** A page with fewer letters than this has no usable text layer (a map, a plate, a blank, or a scan). */
export const TEXT_PAGE = 200;

export interface PrintedRange {
  /** First and last page of the file, counted from 1, as a PDF reader shows them. */
  pdf: [number, number];
  /** The printed page number of the first page in the range. */
  first: number;
}

/** Where an e-book's chapters are and how it marks them (story #63): for a book without printed pages. */
export interface ChapterMarks {
  /** First and last PDF page of the numbered chapters. */
  pdf: [number, number];
  /** Chapter numbers alone on a line: "XII" or "12". */
  numbers: "roman" | "arabic";
  /** Sections: a Roman numeral alone on a line, or a heading in capitals. */
  sections: "numerals" | "headings";
}

/** A part outside the numbered chapters, cited by its name: an introduction, conclusions. */
export interface NamedPart {
  name: string;
  pdf: [number, number];
}

export interface FileEntry {
  path: string;
  printed?: PrintedRange[];
  chapters?: ChapterMarks;
  parts?: NamedPart[];
  note?: string;
}

/** What the owner states about the book: from its title and copyright pages, not from the file. */
export interface BookInfo {
  author: string;
  title: string;
  subtitle?: string;
  publisher: string;
  place?: string;
  year: number;
  edition?: string;
  isbn?: string[];
  series?: string;
  language: string;
  kind: (typeof KINDS)[number];
  licence: string;
  /** The same text under another title or in another printing, with what is known about its pages. */
  editions?: { title: string; year?: number; isbn?: string[]; note?: string }[];
  files: FileEntry[];
}

export interface RegisteredFile extends FileEntry {
  sha256: string;
  bytes: number;
  format: "pdf" | "text" | "image" | "other";
  /** "layer": most pages carry text; "none": an image-only file; "extraction": a text file made from a PDF. */
  text: "layer" | "none" | "extraction" | "unknown";
  pdf_pages?: number;
  /** PDF pages with fewer than TEXT_PAGE letters. */
  pages_without_text?: number[];
}

export interface Duplicate {
  file: string;
  pdf: [number, number];
  same_as: { file: string; pdf: [number, number] };
}

export interface Meta extends Omit<BookInfo, "files"> {
  files: RegisteredFile[];
  duplicates: Duplicate[];
}

const IMAGE = new Set([".png", ".jpg", ".jpeg", ".tif", ".tiff", ".webp", ".avif", ".gif", ".svg"]);
const TEXT = new Set([".txt", ".md"]);

const sha256File = (p: string): string => createHash("sha256").update(readFileSync(p)).digest("hex");

/** The same page whatever its spacing or case: what makes two scans of one page compare equal. */
const pageKey = (s: string): string => createHash("sha256").update(s.replace(/\s+/g, "").toLowerCase(), "utf8").digest("hex");
const letters = (s: string): number => s.replace(/\s+/g, "").length;

/** Everything wrong with the owner's details, in words; empty when they can be registered. */
export function problems(info: BookInfo): string[] {
  const out: string[] = [];
  for (const k of REQUIRED) {
    const v = (info as unknown as Record<string, unknown>)[k];
    if (v === undefined || v === null || (typeof v === "string" && !v.trim())) out.push(`"${k}" is missing`);
  }
  if (info.year !== undefined && !Number.isInteger(info.year)) out.push(`"year" must be a whole number`);
  if (info.kind && !(KINDS as readonly string[]).includes(info.kind)) out.push(`"kind" must be one of: ${KINDS.join(", ")}`);
  if (!Array.isArray(info.files) || info.files.length === 0) out.push(`"files" must list at least one file`);
  for (const f of info.files ?? []) {
    if (!f.path) out.push("a file has no path");
    for (const r of f.printed ?? []) {
      const [a, b] = r.pdf ?? [];
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || !Number.isInteger(r.first))
        out.push(`${f.path}: a printed range needs "pdf": [first, last] and "first" as whole numbers`);
    }
    const range = (r: unknown): boolean => Array.isArray(r) && r.length === 2 && r.every((n) => Number.isInteger(n) && n >= 1) && r[0] <= r[1];
    if (f.chapters) {
      if (f.printed?.length) out.push(`${f.path}: a file is cited by printed page or by chapter, not both`);
      if (!range(f.chapters.pdf)) out.push(`${f.path}: "chapters" needs "pdf": [first, last] as whole numbers`);
      if (!["roman", "arabic"].includes(f.chapters.numbers)) out.push(`${f.path}: chapter "numbers" must be "roman" or "arabic"`);
      if (!["numerals", "headings"].includes(f.chapters.sections)) out.push(`${f.path}: chapter "sections" must be "numerals" or "headings"`);
    }
    for (const p of f.parts ?? []) {
      if (!f.chapters) out.push(`${f.path}: "parts" go with "chapters"`);
      // A part's name must not look like a chapter or a page: "c3.1" and "p12" are taken.
      if (!/^[a-z]+$/.test(p.name ?? "") || /^[cp]$/.test(p.name)) out.push(`${f.path}: part "${p.name}" needs a name of lower-case letters, such as "intro"`);
      if (!range(p.pdf)) out.push(`${f.path}: part "${p.name}" needs "pdf": [first, last] as whole numbers`);
    }
  }
  return out;
}

/** Turns consecutive matching pages into ranges, so a split file reads as one line. */
function runs(pairs: { page: number; file: string; other: number }[], file: string): Duplicate[] {
  const out: Duplicate[] = [];
  for (const p of pairs) {
    const last = out.at(-1);
    if (last && last.same_as.file === p.file && last.pdf[1] === p.page - 1 && last.same_as.pdf[1] === p.other - 1) {
      last.pdf[1] = p.page;
      last.same_as.pdf[1] = p.other;
    } else out.push({ file, pdf: [p.page, p.page], same_as: { file: p.file, pdf: [p.other, p.other] } });
  }
  return out;
}

/**
 * Registers DOC in the library at `lib`. Paths in `info.files` are relative to the library, or absolute.
 * Refuses to change an existing registration unless `replace` is set. Returns the meta written.
 */
export async function register(lib: string, doc: string, info: BookInfo, replace = false): Promise<Meta> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(doc)) throw new Error(`"${doc}": a document id is lower case words joined by "-"`);
  const wrong = problems(info);
  if (wrong.length) throw new Error(`Cannot register ${doc}:\n- ${wrong.join("\n- ")}`);

  const seen = new Map<string, { file: string; page: number }>();
  const files: RegisteredFile[] = [];
  const duplicates: Duplicate[] = [];
  for (const f of info.files) {
    const abs = isAbsolute(f.path) ? f.path : resolve(lib, f.path);
    if (!existsSync(abs)) throw new Error(`${f.path}: no such file`);
    const path = isAbsolute(f.path) && !relative(lib, abs).startsWith("..") ? relative(lib, abs) : f.path;
    const ext = extname(abs).toLowerCase();
    const entry: RegisteredFile = {
      path,
      sha256: sha256File(abs),
      bytes: statSync(abs).size,
      format: ext === ".pdf" ? "pdf" : TEXT.has(ext) ? "text" : IMAGE.has(ext) ? "image" : "other",
      text: "unknown",
    };
    if (entry.format === "pdf") {
      const pages = await pdfPages(abs);
      entry.pdf_pages = pages.length;
      entry.pages_without_text = pages.flatMap((t, i) => (letters(t) < TEXT_PAGE ? [i + 1] : []));
      entry.text = entry.pages_without_text.length > pages.length / 2 ? "none" : "layer";
      const pairs: { page: number; file: string; other: number }[] = [];
      pages.forEach((t, i) => {
        if (letters(t) < TEXT_PAGE) return;
        const key = pageKey(t);
        const first = seen.get(key);
        if (first) pairs.push({ page: i + 1, file: first.file, other: first.page });
        else seen.set(key, { file: path, page: i + 1 });
      });
      duplicates.push(...runs(pairs, path));
      for (const r of [...(f.printed ?? []), ...(f.chapters ? [f.chapters] : []), ...(f.parts ?? [])])
        if (r.pdf[1] > pages.length) throw new Error(`${f.path}: a range ends at PDF page ${r.pdf[1]}, but the file has ${pages.length}`);
    } else if (entry.format === "text") {
      entry.text = "extraction";
      if (!readFileSync(abs, "utf8").includes("\f") && !f.note) entry.note = "no page breaks: a search aid only, never cited";
    }
    if (f.printed) entry.printed = f.printed;
    if (f.chapters) entry.chapters = f.chapters;
    if (f.parts) entry.parts = f.parts;
    if (f.note) entry.note = f.note;
    files.push(entry);
  }

  const { files: _, ...details } = info;
  const meta: Meta = { ...details, files, duplicates };
  const dir = join(lib, doc);
  const out = join(dir, "meta.json");
  const text = `${JSON.stringify(meta, null, 2)}\n`;
  if (existsSync(out) && readFileSync(out, "utf8") !== text && !replace)
    throw new Error(`${doc} is registered already with other details. Use --replace to write them anyway.`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(out, text);
  return meta;
}

/** A PDF page's printed number, or undefined where the file's ranges do not cover it (covers, front matter, plates). */
export function printedPage(file: RegisteredFile, pdfPage: number): number | undefined {
  for (const r of file.printed ?? []) if (pdfPage >= r.pdf[0] && pdfPage <= r.pdf[1]) return r.first + (pdfPage - r.pdf[0]);
  return undefined;
}
