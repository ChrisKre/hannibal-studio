/**
 * The text layer of a PDF, page by page, with pdfjs-dist (decided in #49). Pages without a text layer come back
 * empty; text recognition for them is a separate story (#25).
 */
import { readFileSync } from "node:fs";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createRequire } from "node:module";

GlobalWorkerOptions.workerSrc = createRequire(import.meta.url).resolve("pdfjs-dist/legacy/build/pdf.worker.mjs");

export interface PdfInfo {
  pages: number;
  /** Title, author and the like as the file states them. Often wrong: book details come from the title page. */
  info: Record<string, string>;
}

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

export async function pdfInfo(path: string): Promise<PdfInfo> {
  const { doc, close } = await open(path);
  try {
    const meta = await doc.getMetadata();
    const info: Record<string, string> = {};
    for (const [k, v] of Object.entries((meta.info ?? {}) as Record<string, unknown>)) if (typeof v === "string" && v.trim()) info[k] = v.trim();
    return { pages: doc.numPages, info };
  } finally {
    await close();
  }
}

/** The text of every page, in reading order as the file gives it, lines ended with "\n". */
export async function pdfPages(path: string): Promise<string[]> {
  return (await pdfLayout(path)).map(pageString);
}

/** A page's text exactly as `pdfPages` gives it: its lines, each ended with "\n" but the last as the file ends it. */
export const pageString = (layout: Layout): string => layout.lines.map((l) => l.text).join("");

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
      out.push({ width: x1 - x0, height: y1 - y0, lines });
      page.cleanup();
    }
    return out;
  } finally {
    await close();
  }
}
