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
  const { doc, close } = await open(path);
  try {
    const out: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      let text = "";
      for (const item of content.items as TextItem[]) {
        if (typeof item.str !== "string") continue;
        text += item.str;
        if (item.hasEOL) text += "\n";
      }
      out.push(text);
      page.cleanup();
    }
    return out;
  } finally {
    await close();
  }
}
