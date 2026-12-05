/**
 * Free documents are rebuilt from their meta.json: download (into data/cache, outside git), verify the hash,
 * extract the passages. So anybody can see where every word in library/free came from, and get the same words.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Chapters, lacusCurtius, perseusTei } from "./extract.ts";

export interface Download {
  url: string;
  sha256?: string;
  format: "lacuscurtius" | "perseus-tei";
  book: number;
  chapters: [number, number];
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
export const cachePath = (root: string, url: string): string => join(root, "data", "cache", "downloads", `${sha256(url).slice(0, 16)}.${url.endsWith(".xml") ? "xml" : "html"}`);

export function extract(d: Download, body: string): Chapters {
  const [from, to] = d.chapters;
  return d.format === "lacuscurtius" ? lacusCurtius(body, from, to) : perseusTei(body, d.book, from, to);
}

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
  const chapters = extract(d, bytes.toString("utf8"));
  const [from, to] = d.chapters;
  const missing = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => !chapters.get(n)?.trim());
  if (missing.length) throw new Error(`${doc}: chapters ${missing.join(", ")} were not found in the download`);
  // Passages are only ever what the download gives: old ones that it no longer gives are removed.
  for (const f of readdirSync(dir)) if (f.endsWith(".txt")) rmSync(join(dir, f));
  for (const [n, text] of chapters) writeFileSync(join(dir, `${d.book}.${n}.txt`), text);
  return `${doc}: ${chapters.size} passages, ${d.book}.${from}–${d.book}.${to}${d.sha256 ? "" : `\n  record in meta.json: "sha256": "${hash}"`}`;
}
