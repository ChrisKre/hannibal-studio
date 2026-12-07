/**
 * E-books without printed pages are cited by chapter and section (story #63, decided in #49): `c7.3` is chapter 7,
 * section 3; `c7.0` is the chapter's opening before its first section. The PDF page stays a pointer in the report,
 * never a name.
 *
 * Chapter and section starts are found from the book's own marks, which the owner names when registering the book
 * (`chapters` in a file entry): chapters numbered in Roman (`XII`) or Arabic (`12`) numerals alone on a line, with the
 * title in capitals below; sections numbered in Roman numerals alone on a line, or headed by a line in capitals.
 * Numbers must come in order, so a stray "13" in the text is not taken for chapter 13. Parts outside the numbered
 * chapters (an introduction, conclusions) are named by PDF page range (`parts`).
 *
 * Cleaning keeps the author's words: hyphens at line ends stay (in these e-books they are the author's, as in
 * "co-operation"), note numbers are marked `[^35]` only when they follow the chapter's count, and figure captions are
 * moved out of the text into the report.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { LOW_QUALITY, quality } from "./pages.ts";
import { pdfPages } from "./pdf.ts";
import type { ChapterMarks, Meta, NamedPart, RegisteredFile } from "./register.ts";

export interface Passage {
  /** `c7.3`, `c7.0`, or a part's name. */
  name: string;
  chapter?: number;
  section?: number;
  /** The section's heading or numeral, or the chapter's title for its opening, as the book prints them. */
  heading: string;
  /** First and last PDF page the passage stands on: a pointer, never cited. */
  pdf: [number, number];
  /** The author's words. */
  text: string;
  /** What the PDF said, headings and captions included. */
  raw: string;
}

export interface Split {
  passages: Passage[];
  /** Chapter titles by number, as printed. */
  titles: Record<number, string>;
  /** Figure captions taken out of the text. */
  figures: { pdf: number; caption: string }[];
  /** PDF pages left out: part title pages ("PART TWO"). */
  skipped: number[];
  /** Lines in the chapter range before chapter 1 was found: should be none. */
  unplaced: number;
  /** Note numbers marked. */
  notes: number;
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function roman(n: number): string {
  let out = "";
  for (const [v, s] of ROMAN) while (n >= v) (out += s), (n -= v);
  return out;
}

/** A line in capitals that the book uses as a heading: three letters or more, none in lower case, not a caption mark. */
export function isHeading(line: string): boolean {
  const s = line.trim();
  return (s.match(/\p{L}/gu)?.length ?? 0) >= 3 && !/\p{Ll}/u.test(s) && !FIGURE.test(s) && !PART.test(s);
}

const FIGURE = /^(FIGURE|MAP|TABLE|PLATE)\s+[\dA-Z]+(\.\d+)?\.?$/;
const PART = /^PART [A-Z]+$/;
/** A line with no letter or digit in it: a speck, not a word. */
const speck = (line: string): boolean => !/[\p{L}\p{N}]/u.test(line);

interface Line {
  text: string;
  pdf: number;
}

/**
 * Marks note numbers in one passage, counting on from `next`: a number of one to three digits right after a word and
 * its closing punctuation, or alone on a line, is a note only if it is the next note, or at most two further on.
 * Numbers in the text ("3,000 Gauls", "in 218.") are left alone because they do not fit the count.
 */
export function markNotes(lines: string[], next: number): { lines: string[]; next: number } {
  const fits = (n: number): boolean => n >= next && n <= next + 2;
  const out: string[] = [];
  for (const line of lines) {
    const alone = /^(\d{1,3})$/.exec(line.trim());
    if (alone && out.length && fits(Number(alone[1])) && /[.,;:!?’”)\]]$/.test(out.at(-1)!)) {
      out[out.length - 1] += `[^${alone[1]}]`;
      next = Number(alone[1]) + 1;
      continue;
    }
    // Right after punctuation that follows a word, with no space: "fairly level ground.4", "‘Barca’.12".
    const marked = line.replace(/(?<=[\p{L}’”'")\]][.,;:!?’”'")]{1,3})(\d{1,3})(?=\s|$)/gu, (m, d: string) => {
      const n = Number(d);
      if (!fits(n)) return m;
      next = n + 1;
      return `[^${d}]`;
    });
    // After a year and a full stop ("in 241.4"), only the very next note, at the end of a line or before a new
    // sentence: "21.4" inside a reference is left alone.
    const atYear = marked.replace(/(?<=\d{2,4}\.)(\d{1,3})(?=$|\s+\p{Lu})/gu, (m, d: string) => {
      if (Number(d) !== next) return m;
      next++;
      return `[^${d}]`;
    });
    // With a space, only the very next note, at the end of a line: "not to cross the Ebro. 12".
    const spaced = atYear.replace(/(?<=[\p{L}’”'")][.,;:!?’”'")]{1,3})\s(\d{1,3})$/u, (m, d: string) => {
      if (Number(d) !== next) return m;
      next++;
      return `[^${d}]`;
    });
    out.push(spaced);
  }
  return { lines: out, next };
}

/** Splits the chapter range of a book's pages into passages by chapter and section. `pages` holds every PDF page. */
export function splitChapters(pages: string[], marks: ChapterMarks, parts: NamedPart[] = []): Split {
  const figures: Split["figures"] = [];
  const skipped: number[] = [];
  const lines: Line[] = [];
  for (let n = marks.pdf[0]; n <= marks.pdf[1]; n++) {
    const page = pages[n - 1].split("\n").map((l) => l.trim());
    if (PART.test(page.find((l) => l) ?? "")) {
      skipped.push(n);
      continue;
    }
    for (const text of page) if (text && !speck(text)) lines.push({ text, pdf: n });
  }

  const passages: Passage[] = [];
  const titles: Record<number, string> = {};
  let unplaced = 0;
  let notes = 0;
  let chapter = 0;
  let section = -1;
  let current: { name: string; chapter: number; section: number; lines: Line[]; raw: Line[]; heading: string } | undefined;
  let nextNote = 1;
  const close = (): void => {
    if (!current) return;
    const body = current.lines.map((l) => l.text);
    if (body.length) {
      const m = markNotes(body, nextNote);
      notes += m.next - nextNote;
      nextNote = m.next;
      const pdfs = current.raw.map((l) => l.pdf);
      passages.push({
        name: current.name,
        chapter: current.chapter,
        section: current.section,
        heading: current.heading,
        pdf: [Math.min(...pdfs), Math.max(...pdfs)],
        text: `${m.lines.join("\n")}\n`,
        raw: `${current.raw.map((l) => l.text).join("\n")}\n`,
      });
    }
    // A chapter's number and title with no words under them yet go into the raw text of the first section.
    else carried = current.raw;
    current = undefined;
  };
  let carried: Line[] = [];
  /** Opens the passage that starts at `at`, under the chapter and section now counted. */
  const open = (heading: string, at: Line[]): void => {
    current = { name: `c${chapter}.${section}`, chapter, section, lines: [], raw: [...carried, ...at], heading };
    carried = [];
  };
  const chapterNumber = (n: number): string => (marks.numbers === "roman" ? roman(n) : String(n));

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const following = lines[i + 1]?.text ?? "";
    if (l.text === chapterNumber(chapter + 1) && isHeading(following)) {
      // A new chapter: its number, then its title in capitals (one line under Arabic numbers, where a section
      // heading may follow at once; up to the first section numeral under Roman ones).
      const title: Line[] = [lines[++i]];
      if (marks.numbers === "roman") while (lines[i + 1] && lines[i + 1].text !== "I" && isHeading(lines[i + 1].text)) title.push(lines[++i]);
      close();
      chapter++;
      section = 0;
      nextNote = 1;
      titles[chapter] = title.map((t) => t.text).join(" ");
      open(titles[chapter], [l, ...title]);
      continue;
    }
    if (!chapter) {
      unplaced++;
      continue;
    }
    if (marks.sections === "numerals" && l.text === roman(section + 1)) {
      close();
      section++;
      open(l.text, [l]);
      continue;
    }
    if (marks.sections === "headings" && isHeading(l.text)) {
      const heading: Line[] = [l];
      while (lines[i + 1] && isHeading(lines[i + 1].text)) heading.push(lines[++i]);
      close();
      section++;
      open(heading.map((h) => h.text).join(" "), heading);
      continue;
    }
    if (FIGURE.test(l.text)) {
      // A caption: the mark, then its lines up to the first that ends a sentence.
      const caption: Line[] = [];
      while (lines[i + 1] && caption.length < 4) {
        caption.push(lines[++i]);
        if (/[.)]$/.test(lines[i].text)) break;
      }
      figures.push({ pdf: l.pdf, caption: `${l.text} ${caption.map((c) => c.text).join(" ")}` });
      current?.raw.push(l, ...caption);
      continue;
    }
    current!.lines.push(l);
    current!.raw.push(l);
  }
  close();

  const before: Passage[] = [];
  const after: Passage[] = [];
  for (const part of parts) {
    const own: Line[] = [];
    for (let n = part.pdf[0]; n <= part.pdf[1]; n++) for (const text of pages[n - 1].split("\n").map((t) => t.trim())) if (text && !speck(text)) own.push({ text, pdf: n });
    const heading: string[] = [];
    while (own.length && isHeading(own[0].text)) heading.push(own.shift()!.text);
    if (!own.length) continue;
    const m = markNotes(
      own.map((l) => l.text),
      1,
    );
    notes += m.next - 1;
    (part.pdf[0] < marks.pdf[0] ? before : after).push({
      name: part.name,
      heading: heading.join(" "),
      pdf: [part.pdf[0], part.pdf[1]],
      text: `${m.lines.join("\n")}\n`,
      raw: `${[...heading, ...own.map((l) => l.text)].join("\n")}\n`,
    });
  }
  return { passages: [...before, ...passages, ...after], titles, figures, skipped, unplaced, notes };
}

export interface ChapterReport {
  document: string;
  file: string;
  sha256: string;
  cited_by: "chapter and section";
  titles: Record<number, string>;
  passages: { name: string; heading: string; pdf: [number, number]; letters: number; quality: number }[];
  /** Passages below LOW_QUALITY, worst first. */
  low: string[];
  figures: { pdf: number; caption: string }[];
  skipped_pages: number[];
  unplaced_lines: number;
  notes_marked: number;
}

const round = (x: number): number => Math.round(x * 1000) / 1000;

/** The file a book without printed pages is cited from: the first PDF whose entry names its chapter marks. */
export const chapterFile = (meta: Meta): RegisteredFile | undefined => meta.files.find((f) => f.format === "pdf" && f.chapters);

/**
 * Writes `c<chapter>.<section>.txt` (clean) and `raw/…` for every passage of the book's cited file, and
 * `passages.json`. Refuses when the file is not the one registered.
 */
export async function writeChapters(lib: string, doc: string): Promise<ChapterReport> {
  const dir = join(lib, doc);
  const metaPath = join(dir, "meta.json");
  if (!existsSync(metaPath)) throw new Error(`${doc} is not registered. Run: npm run library -- add ${doc} INFO.json`);
  const meta = JSON.parse(readFileSync(metaPath, "utf8")) as Meta;
  const file = chapterFile(meta);
  if (!file) throw new Error(`${doc}: no PDF with chapter marks is registered`);
  const abs = isAbsolute(file.path) ? file.path : resolve(lib, file.path);
  const hash = createHash("sha256").update(readFileSync(abs)).digest("hex");
  if (hash !== file.sha256) throw new Error(`${file.path} has changed since it was registered. Register it again before reading it.`);

  const split = splitChapters(await pdfPages(abs), file.chapters!, file.parts);
  if (!split.passages.length) throw new Error(`${doc}: no chapter marks found in PDF pages ${file.chapters!.pdf.join("-")}`);
  const q = quality(split.passages.map((p) => p.text));
  mkdirSync(join(dir, "raw"), { recursive: true });
  for (const p of split.passages) {
    writeFileSync(join(dir, `${p.name}.txt`), p.text);
    writeFileSync(join(dir, "raw", `${p.name}.txt`), p.raw);
  }
  const passages = split.passages.map((p, i) => ({ name: p.name, heading: p.heading, pdf: p.pdf, letters: p.text.replace(/\s+/g, "").length, quality: round(q[i]) }));
  const report: ChapterReport = {
    document: doc,
    file: file.path,
    sha256: file.sha256,
    cited_by: "chapter and section",
    titles: split.titles,
    passages,
    low: passages.filter((p) => p.quality < LOW_QUALITY).sort((a, b) => a.quality - b.quality).map((p) => p.name),
    figures: split.figures,
    skipped_pages: split.skipped,
    unplaced_lines: split.unplaced,
    notes_marked: split.notes,
  };
  writeFileSync(join(dir, "passages.json"), `${JSON.stringify(report, null, 1)}\n`);
  return report;
}
