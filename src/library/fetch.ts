/**
 * Free documents are rebuilt from their meta.json: download (into data/cache, outside git), verify the hash,
 * extract the passages. So anybody can see where every word in library/free came from, and get the same words.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Chapters, type Unit, articlePages, gutenbergDio, gutenbergNumbered, lacusCurtius, perseusTei } from "./extract.ts";

export interface Download {
  url: string;
  sha256?: string;
  format: "lacuscurtius" | "perseus-tei" | "gutenberg-dio" | "gutenberg-numbered" | "pdf-article";
  /** The book of `chapters`; 0 for a work without books (Appian's Iberica), whose passages are named by chapter alone. */
  book: number;
  chapters: [number, number];
  /** Perseus only: what `chapters` counts where the work has no chapters: `letter` (Cicero) or `fragment` (Appian's Gallic History). */
  unit?: Unit;
  /** PDF articles only: the printed page of the first PDF page, and the height of the body's type, which sets it apart from the notes. */
  pdf?: { first: number; size: number };
  /** More stretches of the same download, each a book and a range of its chapters (#107: Polybius 3, 7–11, 14–15). */
  more?: { book: number; chapters: [number, number] }[];
}
export interface Meta {
  author: string;
  title: string;
  translator: string;
  edition: string;
  licence: string;
  url: string;
  language: string;
  download?: Download;
  notes?: string[];
}

const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");

/** Same URL, same file in the cache. Downloads are data, never run. */
export const cachePath = (root: string, url: string): string => join(root, "data", "cache", "downloads", `${sha256(url).slice(0, 16)}.${/\.(xml|pdf)$/.exec(url)?.[1] ?? "html"}`);

export function extract(d: Download, body: string, book = d.book, chapters = d.chapters): Chapters {
  const [from, to] = chapters;
  if (d.format === "gutenberg-dio") return gutenbergDio(body, book, from, to);
  if (d.format === "gutenberg-numbered") return gutenbergNumbered(body, from, to);
  return d.format === "lacuscurtius" ? lacusCurtius(body, from, to) : perseusTei(body, book, from, to, d.unit);
}

/** An article's pages, read from its PDF. pdfjs is loaded only here: the other formats work without the packages. */
async function article(d: Download, file: string, [from, to]: [number, number]): Promise<Chapters> {
  if (!d.pdf) throw new Error(`${d.url}: a pdf-article needs "pdf": { "first", "size" }`);
  const { pdfLayout } = await import("./pdf.ts");
  return articlePages(await pdfLayout(file), d.pdf.first, d.pdf.size, from, to);
}

/** A passage is named book.chapter, or chapter alone in a work without books (book 0). */
const passageId = (book: number, chapter: number): string => (book === 0 ? `${chapter}` : `${book}.${chapter}`);

/** Every stretch a download names: its first book and range, then any `more`. */
const stretches = (d: Download): { book: number; chapters: [number, number] }[] => [{ book: d.book, chapters: d.chapters }, ...(d.more ?? [])];

/** Writes the passages of one free document. Returns what it did, for the command line. */
export async function rebuild(root: string, doc: string, opts: { offline?: boolean } = {}): Promise<string> {
  const dir = join(root, "library", "free", doc);
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta;
  const d = meta.download;
  if (!d) return `${doc}: no download in meta.json, nothing to rebuild`;
  const file = cachePath(root, d.url);
  if (!existsSync(file)) {
    if (opts.offline) throw new Error(`${doc}: ${d.url} is not in the cache, and this run is offline`);
    const res = await fetch(d.url);
    if (!res.ok) throw new Error(`${doc}: ${d.url} answered ${res.status}`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const bytes = readFileSync(file);
  const hash = sha256(bytes);
  if (d.sha256 && d.sha256 !== hash)
    throw new Error(`${doc}: the download has changed since it was recorded (sha256 ${hash}, expected ${d.sha256}). Compare the two before accepting it.`);
  if (d.more?.length && d.format === "lacuscurtius") throw new Error(`${doc}: "more" works only where one file holds every book, not for lacuscurtius pages`);
  const text = bytes.toString("utf8");
  const passages = new Map<string, string>();
  for (const { book, chapters: [from, to] } of stretches(d)) {
    const chapters = d.format === "pdf-article" ? await article(d, file, [from, to]) : extract(d, text, book, [from, to]);
    const missing = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => !chapters.get(n)?.trim());
    if (missing.length) throw new Error(`${doc}: chapters ${missing.map((n) => (d.more?.length ? `${book}.${n}` : n)).join(", ")} were not found in the download`);
    for (const [n, t] of chapters) passages.set(`${d.format === "pdf-article" ? "p" : ""}${passageId(book, n)}`, t);
  }
  // Passages are only ever what the download gives: old ones that it no longer gives are removed.
  for (const f of readdirSync(dir)) if (f.endsWith(".txt")) rmSync(join(dir, f));
  for (const [id, t] of passages) writeFileSync(join(dir, `${id}.txt`), t);
  const said = stretches(d).map(({ book, chapters: [from, to] }) => `${passageId(book, from)}–${passageId(book, to)}`).join(", ");
  return `${doc}: ${passages.size} passages, ${said}${d.sha256 ? "" : `\n  record in meta.json: "sha256": "${hash}"`}`;
}
