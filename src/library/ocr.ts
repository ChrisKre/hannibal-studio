/**
 * Text recognition for PDF pages that are only images (story #25): scans, photos, pages printed from a web reader.
 * Each page is drawn with pdfjs-dist on @napi-rs/canvas and read with tesseract.js and its English model, both
 * pinned in package.json, so the same file gives the same text on the same setup.
 *
 * Results are kept per PDF page in `DOC/ocr/`, named with the file's hash, because a whole book takes about half
 * an hour. A changed file, engine or model is read again.
 */
import { cpus } from "node:os";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

interface Page {
  confidence: number;
  blocks: { paragraphs: { lines: { words: { text: string; confidence: number; bbox: { x0: number; x1: number } }[] }[] }[] }[] | null;
}

/**
 * The rendering: 4.2 × the PDF's points, about 300 dots per inch on a book page. Tried on The Fall of Carthage,
 * whose scans are 180 dpi: drawn at their own size, "e" was often read as "c" ("arca", "socicties"); at 300 dpi
 * those misreads went, at about the same speed.
 */
const SCALE = 4.2;

/** Pages whose mean word confidence (0-100) falls below this are listed for a look before facts rest on them. */
export const LOW_CONFIDENCE = 85;

/** A word as read: its text, confidence (0-100), and left and right edge in pixels. */
export type Word = [text: string, confidence: number, x0: number, x1: number];

export interface Recognised {
  /** The page's lines as read, word by word, so edge marks can be judged by place without reading again. */
  lines: Word[][];
  /** Tesseract's mean word confidence, 0-100. */
  confidence: number;
}

/** A word this far (pixels) outside the page's text column is a mark at the edge, not the author's. */
const MARGIN = 5 * SCALE;
/** A gap between words wider than this (pixels, about two spaces at book size) parts a mark from the line. */
const GAP = 8 * SCALE;

/**
 * The page's text: its lines with the marks a scan picks up beside the text column (the gutter's shadow read as
 * "|", "[", "f") left out. The column runs from the usual start of a line to the usual end; a short word wholly
 * left of it, or right of it and far from its line, is dropped. Lines left empty are dropped.
 */
export function pageText(r: Recognised): string {
  const lines = r.lines.filter((l) => l.length);
  const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
  // Measured on words longer than a mark: on many pages most lines end in a mark, which would move the edge.
  const long = lines.map((l) => l.filter((w) => w[0].length > 3)).filter((l) => l.length);
  const left = median(long.map((l) => l[0][2]));
  const right = median(long.map((l) => l.at(-1)![3]));
  // Right of the column, a word counts only when a wide gap parts it from the line: ragged lines end further out.
  const outside = (w: Word, i: number, l: Word[]): boolean =>
    w[0].length <= 3 && (w[3] < left - MARGIN || (w[2] > right + MARGIN && (i === 0 || w[2] - l[i - 1][3] > GAP)));
  return lines
    .map((l) => l.filter((w, i) => !outside(w, i, l)).map((w) => w[0]).join(" "))
    .filter((l) => l.trim())
    .join("\n");
}

/** What read the page: recorded with every result and in the page report. */
export function engine(): string {
  const v = (name: string): string => JSON.parse(readFileSync(require.resolve(`${name}/package.json`), "utf8")).version;
  return `tesseract.js ${v("tesseract.js")}, eng ${v("@tesseract.js-data/eng")} (4.0.0_best_int), scale ${SCALE}`;
}

/**
 * Reads the given PDF pages (1-based) of `path`, using and filling the cache in `cacheDir`. `sha256` is the file's
 * registered hash. `progress` is called after each page.
 */
export async function recognise(
  path: string,
  sha256: string,
  pdfPages: number[],
  cacheDir: string,
  progress: (done: number, of: number) => void = () => {},
): Promise<Map<number, Recognised>> {
  const name = engine();
  const out = new Map<number, Recognised>();
  const cached = (n: number): string => join(cacheDir, `p${n}.json`);
  const todo: number[] = [];
  for (const n of pdfPages) {
    if (existsSync(cached(n))) {
      const c = JSON.parse(readFileSync(cached(n), "utf8"));
      if (c.sha256 === sha256 && c.engine === name && Array.isArray(c.lines)) {
        out.set(n, { lines: c.lines, confidence: c.confidence });
        continue;
      }
    }
    todo.push(n);
  }
  if (!todo.length) return out;
  mkdirSync(cacheDir, { recursive: true });

  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  GlobalWorkerOptions.workerSrc = require.resolve("pdfjs-dist/legacy/build/pdf.worker.mjs");
  const { createCanvas } = await import("@napi-rs/canvas");
  const Tesseract = (await import("tesseract.js")).default;
  const langPath = join(dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");

  const task = getDocument({ data: new Uint8Array(readFileSync(path)), verbosity: 0, isEvalSupported: false });
  const doc = await task.promise;
  const scheduler = Tesseract.createScheduler();
  const workers = Math.max(1, Math.min(4, cpus().length));
  for (let i = 0; i < workers; i++) scheduler.addWorker(await Tesseract.createWorker("eng", 1, { langPath, cacheMethod: "none", gzip: true }));
  try {
    let done = 0;
    const pending: Promise<void>[] = [];
    for (const n of todo) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: SCALE });
      const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
      // biome-ignore lint: pdfjs wants a DOM canvas; @napi-rs/canvas is one in all it uses.
      await page.render({ canvas: canvas as any, canvasContext: canvas.getContext("2d") as any, viewport }).promise;
      const png = canvas.toBuffer("image/png");
      page.cleanup();
      pending.push(
        scheduler.addJob("recognize", png, {}, { text: false, blocks: true }).then((r: { data: Page }) => {
          const lines: Word[][] = [];
          for (const b of r.data.blocks ?? [])
            for (const p of b.paragraphs)
              for (const l of p.lines) lines.push(l.words.map((w) => [w.text, Math.round(w.confidence), w.bbox.x0, w.bbox.x1]));
          const result: Recognised = { lines, confidence: r.data.confidence };
          writeFileSync(cached(n), `${JSON.stringify({ pdf: n, sha256, engine: name, ...result })}\n`);
          out.set(n, result);
          progress(++done, todo.length);
        }),
      );
      // Keep a few pages ahead of the readers, not the whole book in memory.
      if (pending.length >= workers * 2) await pending.shift();
    }
    await Promise.all(pending);
  } finally {
    await scheduler.terminate();
    await task.destroy();
  }
  return out;
}

/**
 * Removes what a browser printed around a page read in a web reader: a first line naming the browser or a web
 * address, and last lines like "166 von 412 23.12.2025, 22:54" or "Page 3 of 9". The book's own text never
 * holds them.
 */
export function stripBrowser(raw: string): string {
  const lines = raw.split("\n");
  const blank = (l: string | undefined): boolean => l !== undefined && !l.trim();
  while (blank(lines[0])) lines.shift();
  while (blank(lines.at(-1))) lines.pop();
  if (lines.length && /https?:\/\/|www\.|^(Firefox|Chrome|Safari|Edge)\b/i.test(lines[0])) lines.shift();
  // "166 von 412 23.12.2025, 22:54", also with "von 412" misread; "Page 3 of 9"; a web address.
  const footer = /\d{1,2}[./]\d{1,2}[./]\d{2,4},?\s+\d{1,2}:\d{2}\s*$|^\s*(Seite|Page)\s+\d+\s+(von|of)\s+\d+\s*$|https?:\/\//i;
  // The footer can sit above a stray mark or two: look at the last three lines.
  for (let i = lines.length - 1; i >= Math.max(0, lines.length - 3); i--) {
    if (footer.test(lines[i])) {
      lines.splice(i);
      break;
    }
  }
  return lines.join("\n");
}
