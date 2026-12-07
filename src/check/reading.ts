/**
 * What the Read routine reads next, and what it has read (decided 6 Dec 2026, #79; built in #88).
 *
 * `content/queue.json` is the owner's: which books may be read (their gate is approved) and what to read first.
 * `content/reading/DOC.json` is the routine's: each passage it has read, its hash, and what came of it.
 * Neither holds a word of a book; the supporting words of facts stay in the private library.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Issue, type Project, sha256 } from "./content.ts";

export const TIERS = ["now", "next", "background"] as const;

export interface QueueEntry {
  tier: (typeof TIERS)[number];
  document: string;
  /** Passage names ("3.49", "p163"), or one printed-page range "p158-p170". */
  passages: string[] | string;
  campaign?: string;
  video?: string;
  why?: string;
}
export interface Queue {
  /** Books whose gate the owner approved, each with the gate's issue. Free documents need no gate. */
  readable: Record<string, string>;
  entries: QueueEntry[];
}
export interface ReadPassage {
  date: string;
  /** sha256 of the passage when it was read; a different text means it must be read again. */
  hash?: string;
  facts?: string[];
  /** Facts that already said what the passage says. */
  covered?: string[];
  note?: string;
}
export interface Reading {
  document: string;
  passages: Record<string, ReadPassage>;
}

const pageNo = (name: string): number | undefined => (/^p(\d+)$/.test(name) ? Number(name.slice(1)) : undefined);

/** A passage's hash, as the reading log stores it: line endings do not count. */
export const passageHash = (text: string): string => sha256(text.replace(/\r\n?/g, "\n"));

export function readQueue(root: string): Queue | undefined {
  const f = join(root, "content", "queue.json");
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Queue) : undefined;
}

/** The passages a document has where this run can see it, in reading order (pages by number). */
export function passagesOf(p: Project, doc: string): string[] | undefined {
  const dir = p.documentDir(doc);
  if (!dir || !existsSync(dir)) return undefined;
  const names = readdirSync(dir)
    .filter((f) => f.endsWith(".txt"))
    .map((f) => f.slice(0, -4));
  return names.sort((a, b) => (pageNo(a) ?? 0) - (pageNo(b) ?? 0) || a.localeCompare(b, "en", { numeric: true }));
}

function textOf(p: Project, doc: string, passage: string): string | undefined {
  const dir = p.documentDir(doc);
  const f = dir && join(dir, `${passage}.txt`);
  return f && existsSync(f) ? readFileSync(f, "utf8") : undefined;
}

/** The passages an entry names, in order. A range "p158-p170" counts pages; other names stand as given. */
export function entryPassages(e: QueueEntry): string[] {
  if (Array.isArray(e.passages)) return e.passages;
  const m = /^p(\d+)-p(\d+)$/.exec(e.passages ?? "");
  if (!m) return [];
  const out: string[] = [];
  for (let n = Number(m[1]); n <= Number(m[2]); n++) out.push(`p${n}`);
  return out;
}

/** Has this passage been read, and does the log still fit its text? */
export function isRead(p: Project, doc: string, passage: string): boolean {
  const r = p.read<Reading>("reading", doc)?.passages?.[passage];
  if (!r) return false;
  const text = textOf(p, doc, passage);
  return !(text !== undefined && r.hash && passageHash(text) !== r.hash);
}

export interface Next {
  tier: QueueEntry["tier"];
  document: string;
  passage: string;
  /** Why it cannot be read now, if it cannot. */
  blocked?: string;
  entry?: QueueEntry;
}

/**
 * What to read next, in the owner's order: `now`, then `next`; `background` (named entries, then every unread passage
 * of every readable book) only while `now` and `next` have nothing left. A passage that is missing, or whose book's
 * gate is not approved, is listed as blocked so the run can say what to bring in.
 */
export function nextToRead(p: Project, q: Queue, limit = 30): Next[] {
  const out: Next[] = [];
  const seen = new Set<string>();
  const gate = (doc: string): string | undefined => {
    const place = p.documentPlace(doc);
    if (place === undefined) return `"${doc}" is not in the library`;
    if (place === "free") return undefined;
    if (!q.readable?.[doc]) return `the gate of "${doc}" is not approved (content/queue.json "readable")`;
    if (place === "elsewhere") return "the private library cannot be read here";
    return undefined;
  };
  const add = (tier: Next["tier"], doc: string, passage: string, entry?: QueueEntry) => {
    const key = `${doc}/${passage}`;
    if (seen.has(key) || out.filter((n) => !n.blocked).length >= limit) return;
    seen.add(key);
    if (isRead(p, doc, passage)) return;
    const blocked = gate(doc) ?? (textOf(p, doc, passage) === undefined ? `${doc} ${passage} is not in the library: bring it in first` : undefined);
    out.push({ tier, document: doc, passage, blocked, entry });
  };
  for (const tier of ["now", "next"] as const) for (const e of q.entries.filter((x) => x.tier === tier)) for (const ps of entryPassages(e)) add(tier, e.document, ps, e);
  if (out.some((n) => !n.blocked)) return out;
  for (const e of q.entries.filter((x) => x.tier === "background")) for (const ps of entryPassages(e)) add("background", e.document, ps, e);
  for (const doc of Object.keys(q.readable ?? {})) for (const ps of passagesOf(p, doc) ?? []) add("background", doc, ps);
  return out;
}

/** Pages read of pages there are, per readable book (where the library is) and per logged document. */
export function coverage(p: Project, q: Queue | undefined): { document: string; read: number; total?: number }[] {
  const docs = new Set([...Object.keys(q?.readable ?? {}), ...p.ids("reading")]);
  return [...docs].sort().map((doc) => {
    const all = passagesOf(p, doc);
    const read = Object.keys(p.read<Reading>("reading", doc)?.passages ?? {}).filter((ps) => isRead(p, doc, ps)).length;
    return { document: doc, read, total: all?.length };
  });
}

export function checkQueue(p: Project, q: Queue): Issue[] {
  const out: Issue[] = [];
  const where = "queue";
  const err = (text: string) => out.push({ level: "error", where, text });
  if (typeof q.readable !== "object" || q.readable === null || Array.isArray(q.readable)) err('needs "readable": { "BOOK": "gate issue" }');
  if (!Array.isArray(q.entries)) {
    err('needs "entries": a list');
    return out;
  }
  for (const doc of Object.keys(q.readable ?? {})) if (p.documentPlace(doc) === undefined) err(`readable names "${doc}", which is not a registered book`);
  for (const [i, e] of q.entries.entries()) {
    const at = `entries/${i + 1}`;
    if (!TIERS.includes(e.tier)) err(`${at}: "tier" must be one of: ${TIERS.join(", ")}`);
    if (!e.document || p.documentPlace(e.document) === undefined) out.push({ level: "warning", where, text: `${at}: "${e.document}" is not in the library yet: bring it in before it can be read` });
    if (!entryPassages(e).length) err(`${at}: "passages" must be a list of passage names or one range like "p158-p170"`);
  }
  return out;
}

export function checkReading(p: Project, id: string, r: Reading): Issue[] {
  const out: Issue[] = [];
  const where = `reading/${id}`;
  if (r.document !== id) out.push({ level: "error", where, text: `names document "${r.document}" but is the file for "${id}"` });
  for (const [ps, x] of Object.entries(r.passages ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date ?? "")) out.push({ level: "error", where, text: `${ps}: needs "date" (YYYY-MM-DD)` });
    for (const f of [...(x.facts ?? []), ...(x.covered ?? [])]) if (!p.read("facts", f)) out.push({ level: "error", where, text: `${ps}: names fact "${f}", which does not exist` });
    const text = textOf(p, id, ps);
    if (text !== undefined && x.hash && passageHash(text) !== x.hash) out.push({ level: "warning", where, text: `${ps}: the passage changed since it was read; it goes back into the queue` });
  }
  return out;
}
