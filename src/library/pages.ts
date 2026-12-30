/**
 * A registered book's text layer becomes one passage per printed page (story #24): `p162.txt`, cited by printed
 * page as decided in #49. The raw text of each page is kept beside it, so the cleaning can always be checked.
 *
 * Cleaning removes what the printer added, never the author's words: running heads, the page number, and line-end
 * splits of words. Note numbers stay, marked as `[^35]`, so a passage still says where a note was called.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { engine, LOW_CONFIDENCE, pageText, recognise, stripBrowser } from "./ocr.ts";
import { splitFigures } from "./figures.ts";
import { type Layout, pageString, pdfLayout } from "./pdf.ts";
import { type Meta, printedPage, type RegisteredFile, TEXT_PAGE } from "./register.ts";

/** Pages whose share of known words falls below this are listed for a look before facts rest on them. */
export const LOW_QUALITY = 0.95;

const words = (s: string): string[] => s.toLowerCase().match(/\p{L}+/gu) ?? [];

/**
 * Lines that stand at the top of many pages: the book's running heads ("THE PUNIC WARS", chapter titles).
 * A line counts when it is the first line of at least `min` pages.
 */
export function runningHeads(pages: string[], min = 3): Set<string> {
  const count = new Map<string, number>();
  for (const p of pages) {
    const first = headKey(p.split("\n").find((l) => l.trim()) ?? "");
    if (first) count.set(first, (count.get(first) ?? 0) + 1);
  }
  return new Set([...count].filter(([, n]) => n >= min).map(([l]) => l));
}

/**
 * A head as compared: letters and spaces only, without specks of one or two letters at either end, so
 * "THE FALL OF CARTHAGE |", "rr F THE FALL OF CARTHAGE" and "THE FALL OF CARTHAGE" match.
 */
const headKey = (line: string): string => {
  const parts = line
    .toUpperCase()
    .replace(/[^\p{L}\s]/gu, "")
    .split(/\s+/)
    .filter((p) => p);
  while (parts.length > 1 && parts[0].length <= 2) parts.shift();
  while (parts.length > 1 && parts.at(-1)!.length <= 2) parts.pop();
  return parts.join(" ");
};

/** A line that is only the page number, also as recognition misreads it ("5°" for 50). */
function isPageNumber(line: string, printed: number): boolean {
  const number = (t: string): boolean =>
    t === String(printed) || (t.length <= 4 && /^[0-9°oOlIS]+$/.test(t) && t.replace(/[°oO]/g, "0").replace(/[lI]/g, "1").replace(/S/g, "5") === String(printed));
  const parts = line.trim().split(/\s+/);
  // Recognition may add a stray mark beside the number ("166 4", "100 J"): at most one, of one character.
  return parts.some(number) && parts.length <= 2 && parts.every((p) => number(p) || p.length === 1);
}

/** A line at the edge of a page with no letter or digit in it: a speck that recognition read ("¥", "|"). */
const speck = (line: string): boolean => !/[\p{L}\p{N}]/u.test(line);

/**
 * The lines that stay in the text whatever their place, because cleaning removes them later and must find them:
 * the page's first line when it is a running head, and the page number.
 */
const keepLine =
  (layout: Layout, printed: number, heads: Set<string>) =>
  (text: string, index: number): boolean => {
    const first = layout.lines.findIndex((l) => l.text.trim());
    return (index === first && heads.has(headKey(text.trim()))) || isPageNumber(text.trim(), printed);
  };

/** The author's words of one page: no running head, no page number, words split at line ends joined, note numbers marked. */
export function cleanPage(raw: string, printed: number, heads: Set<string>): string {
  const lines = raw.split("\n").map((l) => l.replace(/\s+$/, ""));
  while (lines.length && speck(lines[0])) lines.shift();
  while (lines.length && speck(lines.at(-1)!)) lines.pop();
  if (lines.length && heads.has(headKey(lines[0]))) lines.shift();
  if (lines.length && isPageNumber(lines[0], printed)) lines.shift();
  if (lines.length && isPageNumber(lines.at(-1)!, printed)) lines.pop();
  const out: string[] = [];
  for (const line of lines) {
    // A note number: one to three digits after the end of a sentence, at the end of a line or before the next sentence.
    // Not a year or a day: "the first campaigns, 58 BC", "Cicero, 15 March 60 BC". Nor the end of "32,000".
    // A line that is only a section number ("1.25", in the margin of an edition) holds none either.
    const marked = /^\s*\d{1,2}\.\d{1,3}$/.test(line) ? line : line.replace(/([.,;:!?'"’”)])(?!(?<=\d,)\d{3})\s?(\d{1,3})(?!\s+(?:BCE?|AD|CE|B\.\s?C\.(?:\s?E\.?)?|A\.\s?D\.|January|February|March|April|May|June|July|August|September|October|November|December)(?!\p{L}))(?=\s+\p{Lu}|\s*$)/gu, "$1[^$2]");
    const prev = out.at(-1);
    if (prev !== undefined && /\p{Ll}-$/u.test(prev) && /^\p{Ll}/u.test(marked.trim())) {
      // "thir-" + "ties" is one word split by the printer.
      const [head, ...rest] = marked.trim().split(/(\s+)/);
      out[out.length - 1] = prev.slice(0, -1) + head;
      const tail = rest.join("").trim();
      if (tail) out.push(tail);
    } else out.push(marked.trim());
  }
  return out.filter((l) => l).join("\n") + "\n";
}

/**
 * Known-word share of each page: a word is known when the book uses it on at least two pages. Recognition errors
 * ("Funic" for "Punic", "gn atest") are mostly words nobody else wrote. A measure, not a spelling check.
 */
export function quality(pages: string[]): number[] {
  const pagesOf = new Map<string, number>();
  for (const p of pages) for (const w of new Set(words(p))) pagesOf.set(w, (pagesOf.get(w) ?? 0) + 1);
  return pages.map((p) => {
    const ws = words(p).filter((w) => w.length > 1);
    if (!ws.length) return 1;
    return ws.filter((w) => (pagesOf.get(w) ?? 0) >= 2).length / ws.length;
  });
}

export interface PageReport {
  document: string;
  file: string;
  sha256: string;
  /** What read pages without a text layer, when text recognition was asked for. */
  engine?: string;
  pages: { printed: number; pdf: number; letters: number; quality: number; read: "text layer" | "recognition"; confidence?: number }[];
  /** Printed pages below LOW_QUALITY, worst first: look at these before facts rest on them. */
  low: number[];
  /** Recognised pages below LOW_CONFIDENCE, worst first. */
  low_confidence: number[];
  /** Printed pages whose plan, map, table or caption lines were taken out of the passage into `fig/p<printed>.txt`. */
  figures: number[];
  /** Printed pages in the file's ranges without text, even after recognition if asked (maps, plates, blanks): not written. */
  without_text: number[];
}

const round = (x: number): number => Math.round(x * 1000) / 1000;

/**
 * Writes `p<printed>.txt` (clean) and `raw/p<printed>.txt` for every printed page of the book's cited file:
 * the first PDF in its `files` that has printed ranges. Refuses when the file is not the one registered.
 */
export interface PageOptions {
  /** Read pages without a text layer with text recognition (#25). */
  ocr?: boolean;
  progress?: (done: number, of: number) => void;
}

export async function writePages(lib: string, doc: string, options: PageOptions = {}): Promise<PageReport> {
  const dir = join(lib, doc);
  const metaPath = join(dir, "meta.json");
  if (!existsSync(metaPath)) throw new Error(`${doc} is not registered. Run: npm run library -- add ${doc} INFO.json`);
  const meta = JSON.parse(readFileSync(metaPath, "utf8")) as Meta;
  const file = meta.files.find((f: RegisteredFile) => f.format === "pdf" && f.printed?.length);
  if (!file) throw new Error(`${doc}: no PDF with printed page ranges is registered`);
  const abs = isAbsolute(file.path) ? file.path : resolve(lib, file.path);
  const hash = createHash("sha256").update(readFileSync(abs)).digest("hex");
  if (hash !== file.sha256) throw new Error(`${file.path} has changed since it was registered. Register it again before reading it.`);

  const layouts = await pdfLayout(abs);
  const all = layouts.map(pageString);
  const letters = (t: string): number => t.replace(/\s+/g, "").length;
  const inRange = all.map((_, i) => i + 1).filter((n) => printedPage(file, n) !== undefined);
  const recognised = options.ocr
    ? await recognise(abs, file.sha256, inRange.filter((n) => letters(all[n - 1]) < TEXT_PAGE), join(dir, "ocr"), options.progress)
    : new Map();
  const numbered: { printed: number; pdf: number; raw: string; layout?: Layout; confidence?: number }[] = [];
  const withoutText: number[] = [];
  for (const n of inRange) {
    const printed = printedPage(file, n)!;
    const r = recognised.get(n);
    const raw = r ? `${stripBrowser(pageText(r))}\n` : all[n - 1];
    if (letters(raw) < TEXT_PAGE) withoutText.push(printed);
    else numbered.push({ printed, pdf: n, raw, layout: r ? undefined : layouts[n - 1], confidence: r ? round(r.confidence) : undefined });
  }
  const heads = runningHeads(numbered.map((p) => p.raw));
  // Recognised pages have no sizes to judge by: they stay whole.
  const split = numbered.map((p) => (p.layout ? splitFigures(p.layout, keepLine(p.layout, p.printed, heads)) : { text: p.raw, figure: "" }));
  const clean = numbered.map((p, i) => cleanPage(split[i].text, p.printed, heads));
  const q = quality(clean);

  mkdirSync(join(dir, "raw"), { recursive: true });
  mkdirSync(join(dir, "fig"), { recursive: true });
  numbered.forEach((p, i) => {
    writeFileSync(join(dir, "raw", `p${p.printed}.txt`), p.raw);
    writeFileSync(join(dir, `p${p.printed}.txt`), clean[i]);
    const fig = join(dir, "fig", `p${p.printed}.txt`);
    if (split[i].figure) writeFileSync(fig, split[i].figure);
    else rmSync(fig, { force: true });
  });
  const pages = numbered.map((p, i) => ({
    printed: p.printed,
    pdf: p.pdf,
    letters: letters(clean[i]),
    quality: round(q[i]),
    read: p.confidence === undefined ? ("text layer" as const) : ("recognition" as const),
    ...(p.confidence === undefined ? {} : { confidence: p.confidence }),
  }));
  const report: PageReport = {
    document: doc,
    file: file.path,
    sha256: file.sha256,
    ...(recognised.size ? { engine: engine() } : {}),
    pages,
    low: pages.filter((p) => p.quality < LOW_QUALITY).sort((a, b) => a.quality - b.quality).map((p) => p.printed),
    low_confidence: pages
      .filter((p) => p.confidence !== undefined && p.confidence < LOW_CONFIDENCE)
      .sort((a, b) => a.confidence! - b.confidence!)
      .map((p) => p.printed),
    figures: numbered.filter((_, i) => split[i].figure).map((p) => p.printed),
    without_text: withoutText,
  };
  writeFileSync(join(dir, "pages.json"), `${JSON.stringify(report, null, 1)}\n`);
  return report;
}
