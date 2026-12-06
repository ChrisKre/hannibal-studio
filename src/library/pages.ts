/**
 * A registered book's text layer becomes one passage per printed page (story #24): `p162.txt`, cited by printed
 * page as decided in #49. The raw text of each page is kept beside it, so the cleaning can always be checked.
 *
 * Cleaning removes what the printer added, never the author's words: running heads, the page number, and line-end
 * splits of words. Note numbers stay, marked as `[^35]`, so a passage still says where a note was called.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { pdfPages } from "./pdf.ts";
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
    const first = p.split("\n").find((l) => l.trim())?.trim();
    if (first) count.set(first, (count.get(first) ?? 0) + 1);
  }
  return new Set([...count].filter(([, n]) => n >= min).map(([l]) => l));
}

/** A line that is only the page number, also as recognition misreads it ("5°" for 50). */
function isPageNumber(line: string, printed: number): boolean {
  const t = line.trim();
  if (t === String(printed)) return true;
  return t.length <= 4 && /^[0-9°oOlIS]+$/.test(t) && t.replace(/[°oO]/g, "0").replace(/[lI]/g, "1").replace(/S/g, "5") === String(printed);
}

/** The author's words of one page: no running head, no page number, words split at line ends joined, note numbers marked. */
export function cleanPage(raw: string, printed: number, heads: Set<string>): string {
  const lines = raw.split("\n").map((l) => l.replace(/\s+$/, ""));
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  if (lines.length && heads.has(lines[0].trim())) lines.shift();
  if (lines.length && isPageNumber(lines[0], printed)) lines.shift();
  if (lines.length && isPageNumber(lines.at(-1)!, printed)) lines.pop();
  const out: string[] = [];
  for (const line of lines) {
    // A note number: one to three digits after the end of a sentence, at the end of a line or before the next sentence.
    const marked = line.replace(/([.,;:!?'"’”)])\s?(\d{1,3})(?=\s+\p{Lu}|\s*$)/gu, "$1[^$2]");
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
  pages: { printed: number; pdf: number; letters: number; quality: number }[];
  /** Printed pages below LOW_QUALITY, worst first: look at these before facts rest on them. */
  low: number[];
  /** Printed pages in the file's ranges without a text layer (maps, plates, blanks): not written. */
  without_text: number[];
}

const round = (x: number): number => Math.round(x * 1000) / 1000;

/**
 * Writes `p<printed>.txt` (clean) and `raw/p<printed>.txt` for every printed page of the book's cited file:
 * the first PDF in its `files` that has printed ranges. Refuses when the file is not the one registered.
 */
export async function writePages(lib: string, doc: string): Promise<PageReport> {
  const dir = join(lib, doc);
  const metaPath = join(dir, "meta.json");
  if (!existsSync(metaPath)) throw new Error(`${doc} is not registered. Run: npm run library -- add ${doc} INFO.json`);
  const meta = JSON.parse(readFileSync(metaPath, "utf8")) as Meta;
  const file = meta.files.find((f: RegisteredFile) => f.format === "pdf" && f.printed?.length);
  if (!file) throw new Error(`${doc}: no PDF with printed page ranges is registered`);
  const abs = isAbsolute(file.path) ? file.path : resolve(lib, file.path);
  const hash = createHash("sha256").update(readFileSync(abs)).digest("hex");
  if (hash !== file.sha256) throw new Error(`${file.path} has changed since it was registered. Register it again before reading it.`);

  const all = await pdfPages(abs);
  const numbered: { printed: number; pdf: number; raw: string }[] = [];
  const withoutText: number[] = [];
  all.forEach((raw, i) => {
    const printed = printedPage(file, i + 1);
    if (printed === undefined) return;
    if (raw.replace(/\s+/g, "").length < TEXT_PAGE) withoutText.push(printed);
    else numbered.push({ printed, pdf: i + 1, raw });
  });
  const heads = runningHeads(numbered.map((p) => p.raw));
  const clean = numbered.map((p) => cleanPage(p.raw, p.printed, heads));
  const q = quality(clean);

  mkdirSync(join(dir, "raw"), { recursive: true });
  numbered.forEach((p, i) => {
    writeFileSync(join(dir, "raw", `p${p.printed}.txt`), p.raw);
    writeFileSync(join(dir, `p${p.printed}.txt`), clean[i]);
  });
  const pages = numbered.map((p, i) => ({ printed: p.printed, pdf: p.pdf, letters: clean[i].replace(/\s+/g, "").length, quality: round(q[i]) }));
  const report: PageReport = {
    document: doc,
    file: file.path,
    sha256: file.sha256,
    pages,
    low: pages.filter((p) => p.quality < LOW_QUALITY).sort((a, b) => a.quality - b.quality).map((p) => p.printed),
    without_text: withoutText,
  };
  writeFileSync(join(dir, "pages.json"), `${JSON.stringify(report, null, 1)}\n`);
  return report;
}
