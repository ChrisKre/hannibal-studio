/**
 * The text layer of a PDF, page by page, with pdfjs-dist (decided in #49). Pages without a text layer come back
 * empty; text recognition for them is a separate story (#25).
 */
import { readFileSync } from "node:fs";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createRequire } from "node:module";

GlobalWorkerOptions.workerSrc = createRequire(import.meta.url).resolve("pdfjs-dist/legacy/build/pdf.worker.mjs");

interface TextItem {
  str: string;
  hasEOL?: boolean;
  /** The text matrix: [a, b, c, d, x, y]; the type's height is the length of (c, d). */
  transform?: number[];
  width?: number;
}

/** A piece of text where the page sets it, in PDF points from the bottom left. */
export interface Placed {
  str: string;
  x0: number;
  x1: number;
  y: number;
  /** The height of its type. */
  size: number;
}

/** A line as the file gives it (ended where pdfjs reports an end of line): its text and its pieces with their places. */
export interface Line {
  text: string;
  words: Placed[];
}

export interface Layout {
  width: number;
  height: number;
  lines: Line[];
}

async function open(path: string) {
  const data = new Uint8Array(readFileSync(path));
  const task = getDocument({ data, verbosity: 0, isEvalSupported: false, useSystemFonts: false });
  const doc = await task.promise;
  return { doc, close: () => task.destroy() };
}

/** The text of every page, in reading order as the file gives it, lines ended with "\n". */
export async function pdfPages(path: string): Promise<string[]> {
  return (await pdfLayout(path)).map(pageString);
}

/** A page's text exactly as `pdfPages` gives it: its lines, each ended with "\n" but the last as the file ends it. */
export const pageString = (layout: Layout): string => layout.lines.map((l) => l.text).join("");

/** A page is only touched when at least this many single words follow another one on the same baseline. */
const WORD_LINES = 20;

/**
 * Some recognised text layers (Walbank's Commentary, vol. 3) end a line after every word, on whole pages or in a
 * paragraph. On such a page, pieces that follow each other to the right on one baseline are one line again. Other
 * pages come back as they are, so passages already cited do not change.
 */
export function joinWords(lines: Line[]): Line[] {
  // Scanned lines lean a little and words differ in height: half the larger type is still the same line.
  const follows = (l: Line, last?: Line): boolean => {
    const a = last?.words.at(-1);
    const b = l.words[0];
    if (!a || !b) return false;
    const size = Math.max(a.size, b.size);
    return Math.abs(a.y - b.y) < 0.5 * size && b.x0 > a.x1 - 0.5 * size && b.x0 < a.x1 + 2 * size;
  };
  const single = (l: Line): boolean => l.words.length > 0 && !/\s/.test(l.text.trim());
  const broken = lines.filter((l, i) => i > 0 && single(l) && single(lines[i - 1]) && follows(l, lines[i - 1])).length;
  if (broken < WORD_LINES) return lines;
  const out: Line[] = [];
  for (const l of lines) {
    const last = out.at(-1);
    if (last && follows(l, last)) {
      last.text = `${last.text.trimEnd()} ${l.text}`;
      last.words.push(...l.words);
    } else out.push({ text: l.text, words: [...l.words] });
  }
  return out;
}

/**
 * Every page's lines with where each piece of text stands and how large it is set (story #62): enough to tell a
 * plan's labels or a table's cells from the lines of the text column.
 */
export async function pdfLayout(path: string): Promise<Layout[]> {
  const { doc, close } = await open(path);
  try {
    const out: Layout[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const [x0, y0, x1, y1] = page.view;
      const content = await page.getTextContent();
      const lines: Line[] = [];
      let line: Line = { text: "", words: [] };
      for (const item of content.items as TextItem[]) {
        if (typeof item.str !== "string") continue;
        line.text += item.str;
        const t = item.transform;
        if (item.str.trim() && t) line.words.push({ str: item.str, x0: t[4], x1: t[4] + (item.width ?? 0), y: t[5], size: Math.hypot(t[2], t[3]) });
        if (item.hasEOL) {
          line.text += "\n";
          lines.push(line);
          line = { text: "", words: [] };
        }
      }
      if (line.text) lines.push(line);
      out.push({ width: x1 - x0, height: y1 - y0, lines: joinWords(lines) });
      page.cleanup();
    }
    return out;
  } finally {
    await close();
  }
}
