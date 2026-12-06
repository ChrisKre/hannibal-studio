/**
 * Every input of the map is listed in data/provenance.json: where it came from, its sha256 and its licence.
 * `npm run map -- fetch` downloads what the cache lacks (data/cache/dem, outside git) and refuses a file whose bytes
 * differ from the recorded hash. Downloads are data, never run.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

export interface InputFile {
  /** What the build calls it, e.g. "dem/N45_00_E006_00". */
  id: string;
  url: string;
  sha256?: string;
  bytes?: number;
}
export interface Dataset {
  name: string;
  /** Who made it, and what it is, in the provider's words where possible. */
  about: string;
  licence: { name: string; url?: string; file?: string; sha256?: string };
  /** The notices the licence asks for, copied from the licence text. */
  attribution: string[];
  notes?: string[];
  files: InputFile[];
}
export interface Provenance {
  about: string;
  datasets: Record<string, Dataset>;
}

const sha256 = (b: Buffer) => createHash("sha256").update(b).digest("hex");

export const provenancePath = (root: string) => join(root, "data", "provenance.json");
export const readProvenance = (root: string): Provenance => JSON.parse(readFileSync(provenancePath(root), "utf8")) as Provenance;

/** Where a recorded file lives in the cache: the last part of its URL when that names a file, else its id. */
export function cached(root: string, f: InputFile): string {
  const last = basename(new URL(f.url).pathname);
  return join(root, "data", "cache", "dem", /\.\w+$/.test(last) ? last : `${f.id.replace(/\W+/g, "_")}.dat`);
}

export function findInput(p: Provenance, id: string): InputFile {
  for (const d of Object.values(p.datasets)) for (const f of d.files) if (f.id === id) return f;
  throw new Error(`data/provenance.json lists no input "${id}"`);
}

/** The bytes of a recorded input, checked against its hash. */
export function readInput(root: string, f: InputFile): Buffer {
  const file = cached(root, f);
  if (!existsSync(file)) throw new Error(`${f.id} is not in the cache. Run: npm run map -- fetch`);
  const bytes = readFileSync(file);
  if (!f.sha256) throw new Error(`${f.id} has no sha256 in data/provenance.json. Run: npm run map -- fetch --record`);
  const h = sha256(bytes);
  if (h !== f.sha256) throw new Error(`${f.id}: the cached file has sha256 ${h}, data/provenance.json says ${f.sha256}. Compare them before accepting either.`);
  return bytes;
}

/**
 * Downloads every missing input. With `record`, a file without a hash gets one written into data/provenance.json;
 * without it, such a file is an error. A file that has a hash is never re-recorded.
 */
export async function fetchInputs(root: string, opts: { record?: boolean; offline?: boolean } = {}): Promise<string[]> {
  const p = readProvenance(root);
  const out: string[] = [];
  let changed = false;
  for (const d of Object.values(p.datasets)) {
    for (const f of d.files) {
      const file = cached(root, f);
      if (!existsSync(file)) {
        if (opts.offline) throw new Error(`${f.id}: not in the cache, and this run is offline`);
        // OpenStreetMap's API turns away clients without a name of their own.
        const res = await fetch(f.url, { headers: { "User-Agent": "map-studio/0.1 (provenance fetch)" } });
        if (!res.ok) throw new Error(`${f.id}: ${f.url} answered ${res.status}`);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, Buffer.from(await res.arrayBuffer()));
        out.push(`downloaded ${f.id}`);
      }
      const bytes = readFileSync(file);
      const h = sha256(bytes);
      if (!f.sha256) {
        if (!opts.record) throw new Error(`${f.id} has no sha256 in data/provenance.json. Look at the file, then run: npm run map -- fetch --record`);
        f.sha256 = h;
        f.bytes = bytes.length;
        changed = true;
        out.push(`recorded ${f.id} ${h}`);
      } else if (h !== f.sha256) {
        throw new Error(`${f.id}: the download has sha256 ${h}, data/provenance.json says ${f.sha256}. Compare the two before accepting it.`);
      }
    }
  }
  if (changed) writeFileSync(provenancePath(root), `${JSON.stringify(p, null, 2)}\n`);
  out.push(`${Object.values(p.datasets).reduce((n, d) => n + d.files.length, 0)} inputs present and matching their hashes`);
  return out;
}
