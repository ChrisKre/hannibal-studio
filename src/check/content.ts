/**
 * The evidence rules, in one place. `studio check`, the editing hooks and the pre-commit hook all call these,
 * so a rule cannot be bypassed by editing through the shell instead of the editor.
 *
 * Formats: docs/content.md and the feature folders it names.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { checkContext } from "./context.ts";
import { checkDocs } from "./docs.ts";
import { checkEpisodes } from "./episodes.ts";
import { type Brief, castProblems, ideaProblems, type PlanIdea, replyProblems } from "../scene/brief.ts";
import { realmTrackProblems } from "../scene/realm-track.ts";
import { readStage } from "../map/ground-pack.ts";
import { filmBankProblems } from "../scene/banks.ts";
import { boardProblems, boardsBefore, isWide, readStops, stopFiles, stopProblems, stopsContext } from "../scene/stops.ts";
import { placementProblems } from "../scene/stand-check.ts";
import { nearFights, paceProblems, paceSpans } from "../scene/pace-check.ts";
import { marchProblems } from "../scene/intents.ts";
import { loadScene } from "../scene/command.ts";
import { momentOf, place, type Pos, type SceneFile, timeOf } from "../scene/model.ts";
import { TROOP_LOOK } from "../scene/settings.ts";
import { releaseProblems } from "../scene/release.ts";
import { soundProblems } from "../sound/catalogue.ts";
import { noteFileProblems } from "../studio/notes.ts";
import { handEditProblems } from "../studio/evidence.ts";
import { cueProblems } from "../sound/cues.ts";
import { readSounds } from "../sound/catalogue.ts";
import { musicPicks, musicProblems, type MusicFile } from "../sound/music.ts";
import { beatTimes, words } from "../scene/model.ts";
import { COMMANDERS } from "../kits/banner/index.ts";
import { leafProblems } from "../kits/book/index.ts";
import { numbersIn, signProblems } from "../kits/signs/index.ts";
import { countProblems } from "../scene/counts.ts";
import { MAP_CELL } from "../scene/block-ground.ts";
import { onTrial } from "../scene/troop-views.ts";
import { checkUnlinked } from "./outline.ts";
import { readWorld, worldProblems } from "./world.ts";
import { checkProposals } from "./proposals.ts";
import { checkSeriesPlan } from "./series.ts";
import { checkBeatSheets } from "./beatsheet.ts";
import { checkQueue, checkReading, type Reading, readQueue } from "./reading.ts";

export type Level = "error" | "warning";
export interface Issue {
  level: Level;
  where: string;
  text: string;
}

export const STATUSES = ["placeholder", "from memory", "imported", "compared"] as const;
export const KINDS = ["number", "event", "date", "place", "person", "disagreement", "open question"] as const;
export const WITHOUT_FACT = ["guess", "question", "transition", "label"] as const;

export interface SourceRef {
  source: string;
  words?: string;
}
export interface Fact {
  claim: string;
  kind: string;
  sources?: SourceRef[];
  status: string;
  compared?: { hash: string };
  disputed_by?: string[];
  ruling?: Ruling;
  [k: string]: unknown;
}
/** The owner's ruling that a video follows this fact over some of its rivals (#83). */
export interface Ruling {
  over: string[];
  by: string;
  decision: string;
}
export interface Source {
  document: string;
  passage: string;
}
export interface Check {
  fact: string;
  hash: string;
  date: string;
}

/** Where private documents live: never inside the repository. */
export const privateLibrary = (): string | undefined => process.env.HANNIBAL_LIBRARY || undefined;

export const sha256 = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");

/** Same words, whatever the line breaks, spacing, case or typographic quotes. */
export const normal = (s: string): string =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * The first run of `n` or more words that `said` copies from `text`, or undefined. Case and punctuation are ignored.
 * Used to keep the words of the owner's books out of git: a verifier's reason may name a page, not quote it.
 */
export function copiedRun(said: string, text: string, n = 10): string | undefined {
  const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, " ").split(/\s+/).filter(Boolean);
  const t = words(text);
  const runs = new Set<string>();
  for (let i = 0; i + n <= t.length; i++) runs.add(t.slice(i, i + n).join(" "));
  const w = words(said);
  for (let i = 0; i + n <= w.length; i++) if (runs.has(w.slice(i, i + n).join(" "))) return w.slice(i, i + n).join(" ");
  return undefined;
}

/** The private passages of a fact that a reason copies ten or more words in a row from, as "source: words". */
export function copiedFromPrivate(p: Project, f: Fact, reason: string): string[] {
  const out: string[] = [];
  for (const id of new Set((f.sources ?? []).map((s) => s.source))) {
    const src = p.read<Source>("sources", id);
    if (!src || p.documentPlace(src.document) !== "private") continue;
    const text = p.passageText(id);
    const run = text === undefined ? undefined : copiedRun(reason, text);
    if (run) out.push(`${id}: "${run}"`);
  }
  return out;
}

export class Project {
  readonly root: string;
  constructor(root: string) {
    this.root = root;
  }

  private dir(kind: string): string {
    return join(this.root, "content", kind);
  }

  ids(kind: string): string[] {
    const d = this.dir(kind);
    if (!existsSync(d)) return [];
    return readdirSync(d)
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.slice(0, -5))
      .sort();
  }

  read<T>(kind: string, id: string): T | undefined {
    const p = join(this.dir(kind), `${id}.json`);
    if (!existsSync(p)) return undefined;
    return JSON.parse(readFileSync(p, "utf8")) as T;
  }

  /**
   * The owner's registered books, by id: `library/private.json`, written by `library add`. Names only, never words.
   * It lets a check without the private library (GitHub's) tell a book it cannot see from a book that does not exist.
   */
  privateDocuments(): Record<string, { author?: string; title?: string; year?: number }> {
    const f = join(this.root, "library", "private.json");
    return existsSync(f) ? ((JSON.parse(readFileSync(f, "utf8")) as { documents?: Record<string, { author?: string; title?: string; year?: number }> }).documents ?? {}) : {};
  }

  /**
   * Is the document free (in git) or private (outside it)? "elsewhere" is a registered private book whose library
   * this check cannot see; undefined is a document that is in neither.
   */
  documentPlace(doc: string): "free" | "private" | "elsewhere" | undefined {
    if (existsSync(join(this.root, "library", "free", doc))) return "free";
    const lib = privateLibrary();
    if (lib && existsSync(join(lib, doc))) return "private";
    if (Object.hasOwn(this.privateDocuments(), doc)) return "elsewhere";
    return undefined;
  }

  /** The folder a document's passages and meta.json are in, where this check can see it. */
  documentDir(doc: string): string | undefined {
    const place = this.documentPlace(doc);
    return place === "free" ? join(this.root, "library", "free", doc) : place === "private" ? join(privateLibrary()!, doc) : undefined;
  }

  /** Sources whose text lies in a private library this check cannot see: they are compared only where it is. */
  unseen(sourceIds: string[]): string[] {
    return sourceIds.filter((id) => {
      const s = this.read<Source>("sources", id);
      return s !== undefined && this.documentPlace(s.document) === "elsewhere";
    });
  }

  /** The words of a passage, or undefined while the text is missing. */
  passageText(sourceId: string): string | undefined {
    const s = this.read<Source>("sources", sourceId);
    if (!s) return undefined;
    const dir = this.documentDir(s.document);
    if (!dir) return undefined;
    const p = join(dir, `${s.passage}.txt`);
    // Line endings differ between systems and must not lapse a hash.
    return existsSync(p) ? readFileSync(p, "utf8").replace(/\r\n?/g, "\n") : undefined;
  }

  /**
   * The hash that `compared` and a check store: the claim, each source's supporting words, and each passage's text.
   * undefined while any text is missing, which is why neither can be set without one.
   */
  /**
   * The words that support a fact from one of the owner's books. They stay in the private library, in
   * `HANNIBAL_LIBRARY/words/FACT.json`: `{ "fact": "FACT", "words": { "SOURCE": ["…", "…"] } }`. undefined where none are kept.
   */
  privateWords(factId: string | undefined, sourceId: string): string[] | undefined {
    const lib = privateLibrary();
    if (!factId || !lib) return undefined;
    const f = join(lib, "words", `${factId}.json`);
    if (!existsSync(f)) return undefined;
    const w = (JSON.parse(readFileSync(f, "utf8")) as { words?: Record<string, unknown> }).words?.[sourceId];
    return Array.isArray(w) && w.every((x) => typeof x === "string") ? (w as string[]) : undefined;
  }

  /** What `compared` covers: the claim, each source's id, words and full passage. A private book's words come from the library. */
  factHash(f: Fact, id?: string): string | undefined {
    const parts = [f.claim];
    for (const s of f.sources ?? []) {
      const text = this.passageText(s.source);
      if (text === undefined) return undefined;
      const src = this.read<Source>("sources", s.source);
      const kept = src && this.documentPlace(src.document) === "private" ? this.privateWords(id, s.source) : undefined;
      parts.push(s.source, kept ? kept.join("\n") : (s.words ?? ""), text);
    }
    if (parts.length === 1) return undefined;
    return sha256(parts.join("\n\u0000\n"));
  }

  /** A fact is checked only while a check file holds its current hash. */
  isChecked(id: string): boolean {
    const f = this.read<Fact>("facts", id);
    const c = this.read<Check>("checks", id);
    if (!f || !c) return false;
    const h = this.factHash(f, id);
    return h !== undefined && h === c.hash;
  }

  /** What a verdict covers: everything `compared` covers, and the hook, which the verifier judges too. */
  verdictHash(f: Fact, id?: string): string | undefined {
    const h = this.factHash(f, id);
    return h === undefined ? undefined : sha256(`${h}\n${typeof f.hook === "string" ? f.hook : ""}`);
  }

  /** The verifier's current verdict on a fact, or undefined if there is none or it has lapsed. */
  verdictOf(id: string): Verdict | undefined {
    const f = this.read<Fact>("facts", id);
    const v = this.read<Verdict>("verdicts", id);
    if (!f || !v || f.status !== "compared") return undefined;
    return this.verdictHash(f, id) === v.hash ? v : undefined;
  }

  /** A fact on one of the owner's books, where this check cannot see them. */
  factUnseen(id: string): boolean {
    return this.unseen((this.read<Fact>("facts", id)?.sources ?? []).map((s) => s.source)).length > 0;
  }

  /** The verifier has judged the fact, but whether that still holds shows only where the private library is (#377). */
  notJudgedHere(id: string): boolean {
    return this.read<Fact>("facts", id)?.status === "compared" && this.read<Verdict>("verdicts", id) !== undefined && this.factUnseen(id);
  }

  /** Verified: compared by the researcher, and found supported by the independent verifier, for the fact as it is now. */
  isVerified(id: string): boolean {
    return this.verdictOf(id)?.verdict === "supported";
  }
}

export const VERDICTS = ["supported", "partly", "unsupported"] as const;
/** Written only by `npm run verdict`, from the fact-verifier agent's report. */
export interface Verdict {
  fact: string;
  hash: string;
  verdict: (typeof VERDICTS)[number];
  reason: string;
  by: string;
  date: string;
}

export function checkVerdict(p: Project, id: string, v: Verdict): Issue[] {
  const where = `verdicts/${id}`;
  const f = p.read<Fact>("facts", id);
  if (!f) return [{ level: "error", where, text: `there is no fact called "${id}"` }];
  if (!VERDICTS.includes(v.verdict)) return [{ level: "error", where, text: `"verdict" must be one of: ${VERDICTS.join(", ")}` }];
  if (!v.reason?.trim()) return [{ level: "error", where, text: 'needs a "reason"' }];
  const seen = !p.unseen((f.sources ?? []).map((s) => s.source)).length;
  if (seen && (p.verdictHash(f, id) !== v.hash || f.status !== "compared"))
    return [{ level: "warning", where, text: "verdict has lapsed: the fact or its passages changed. The verifier must judge it again" }];
  const copied = copiedFromPrivate(p, f, v.reason);
  if (copied.length) return [{ level: "error", where, text: `the reason quotes the owner's book, whose words stay out of git: ${copied.join("; ")}. Run the verifier again; it must name the page and paraphrase` }];
  if (v.verdict === "unsupported") return [{ level: "error", where, text: `the verifier found the fact unsupported: ${v.reason} Narrow the claim, research again, or withdraw it` }];
  if (v.verdict === "partly") return [{ level: "warning", where, text: `the verifier found the fact only partly supported: ${v.reason}` }];
  return [];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function checkFact(p: Project, id: string, f: Fact): Issue[] {
  const out: Issue[] = [];
  const where = `facts/${id}`;
  const err = (text: string) => out.push({ level: "error", where, text });
  const warn = (text: string) => out.push({ level: "warning", where, text });
  if (typeof f.claim !== "string" || !f.claim.trim()) err('needs a "claim": one sentence');
  if (!KINDS.includes(f.kind as never)) err(`"kind" must be one of: ${KINDS.join(", ")}`);
  if ((f.status as string) === "checked") err('"checked" is not a status. Only the owner sets it, with `npm run sign`, which writes content/checks/');
  else if (!STATUSES.includes(f.status as never)) err(`"status" must be one of: ${STATUSES.join(", ")}`);
  const sources = f.sources ?? [];
  if (!Array.isArray(sources)) err('"sources" must be a list');
  for (const [i, s] of sources.entries()) {
    if (!isObj(s) || typeof s.source !== "string") {
      err(`sources/${i + 1} needs "source"`);
      continue;
    }
    const src = p.read<Source>("sources", s.source);
    if (!src) {
      err(`there is no source called "${s.source}"`);
      continue;
    }
    const place = p.documentPlace(src.document);
    if ((place === "private" || place === "elsewhere") && s.words !== undefined)
      err(`sources/${i + 1}: "${src.document}" is private, so its words stay in the private library and not in content/`);
    const text = p.passageText(s.source);
    if (text !== undefined && place === "free" && typeof s.words === "string" && !normal(text).includes(normal(s.words)))
      err(`sources/${i + 1}: the words "${s.words}" are not in ${src.document} ${src.passage}`);
    const kept = place === "private" ? p.privateWords(id, s.source) : undefined;
    if (text !== undefined && kept) for (const w of kept) if (!normal(text).includes(normal(w))) err(`sources/${i + 1}: words kept in the private library for "${s.source}" are not on ${src.document} ${src.passage}`);
  }
  const unseen = p.unseen(sources.filter((s) => isObj(s) && typeof s.source === "string").map((s) => s.source));
  if (f.status === "compared" && unseen.length) {
    // GitHub cannot see the owner's books. The full check runs where the library is: in the owner's sessions and hooks.
    // checkProject says how many these are, in one line.
  } else if (f.status === "compared") {
    if (!sources.length) err('"compared" needs at least one source');
    for (const s of sources) {
      if (!isObj(s) || typeof s.source !== "string") continue;
      if (p.passageText(s.source) === undefined) err(`"compared" is refused: the text of source "${s.source}" is not in the library`);
      const src = p.read<Source>("sources", s.source);
      if (src && p.documentPlace(src.document) === "free" && !s.words) err(`"compared" needs the supporting "words" from source "${s.source}"`);
      if (src && p.documentPlace(src.document) === "private" && !p.privateWords(id, s.source)?.length)
        err(`"compared" needs the supporting words from "${s.source}" in the private library: HANNIBAL_LIBRARY/words/${id}.json`);
    }
    const h = p.factHash(f, id);
    if (h !== undefined) {
      if (!f.compared?.hash) err(`"compared" needs "compared": { "hash": "${h}" }`);
      else if (f.compared.hash !== h) err("compared has lapsed: the claim, its words or its passage changed since. Compare again, or set the status back");
    }
  } else if (f.compared) warn('has a "compared" hash but its status is not "compared"');
  for (const r of f.disputed_by ?? []) {
    const other = p.read<Fact>("facts", r);
    if (!other) err(`disputed_by names "${r}", which does not exist`);
    else if (!(other.disputed_by ?? []).includes(id)) err(`disputed_by names "${r}", which does not name this fact back`);
  }
  if (f.ruling !== undefined) for (const t of checkRuling(p, id, f)) err(t);
  return out;
}

/** GitHub's anchor for a Markdown heading: lower case, punctuation dropped, spaces to hyphens. */
export const headingAnchor = (h: string): string =>
  h
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");

/** The anchors of the headings in docs/decisions.md and in the full log, docs/decisions/. A series in series/NAME/ shares the repository's. */
function decisionAnchors(p: Project): Set<string> {
  const root = resolve(p.root);
  const docs = basename(dirname(root)) === "series" ? join(root, "..", "..", "docs") : join(root, "docs");
  const log = join(docs, "decisions");
  const files = [join(docs, "decisions.md"), ...(existsSync(log) ? readdirSync(log).map((f) => join(log, f)) : [])];
  const text = files.filter((f) => f.endsWith(".md") && existsSync(f)).map((f) => readFileSync(f, "utf8"));
  return new Set(text.flatMap((t) => [...t.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => headingAnchor(m[1]))));
}

/**
 * A ruling is the owner's: `by` is "owner", `decision` names a heading in docs/decisions.md or its log (which only the owner's
 * approval changes), and `over` names rivals of this fact that do not rule back over it.
 */
function checkRuling(p: Project, id: string, f: Fact): string[] {
  const r = f.ruling as unknown;
  if (!isObj(r)) return ['"ruling" must be { "over": [...], "by": "owner", "decision": "decisions.md#..." }'];
  const out: string[] = [];
  const over = Array.isArray(r.over) && r.over.every((x) => typeof x === "string") ? (r.over as string[]) : undefined;
  if (!over?.length) out.push('ruling needs "over": the rivals this fact rules over');
  for (const o of over ?? []) {
    if (!(f.disputed_by ?? []).includes(o)) out.push(`ruling is over "${o}", which is not in this fact's disputed_by`);
    else if ((p.read<Fact>("facts", o)?.ruling?.over ?? []).includes(id)) out.push(`ruling is over "${o}", which rules over this fact too: only one side can rule`);
  }
  if (r.by !== "owner") out.push('ruling needs "by": "owner". Only the owner rules between rival facts');
  const m = typeof r.decision === "string" ? /^decisions\.md#(.+)$/.exec(r.decision) : null;
  if (!m) out.push('ruling needs "decision": "decisions.md#<heading>", the owner\'s decision it records');
  else if (!decisionAnchors(p).has(m[1])) out.push(`ruling names "${r.decision}", but neither docs/decisions.md nor its log has such a heading`);
  return out;
}

/** The rivals of a fact that the owner has not ruled it over: a video using it must still say the sources disagree. */
export function openRivals(f: Fact): string[] {
  const over = new Set(Array.isArray(f.ruling?.over) ? f.ruling.over : []);
  return (f.disputed_by ?? []).filter((r) => !over.has(r));
}

export function checkCheck(p: Project, id: string, c: Check): Issue[] {
  const where = `checks/${id}`;
  const f = p.read<Fact>("facts", id);
  if (!f) return [{ level: "error", where, text: `there is no fact called "${id}"` }];
  if (c.fact !== id) return [{ level: "error", where, text: `names fact "${c.fact}" but is the file for "${id}"` }];
  if (p.unseen((f.sources ?? []).map((s) => s.source)).length) return [];
  const h = p.factHash(f, id);
  if (h === undefined) return [{ level: "error", where, text: "a check without a source text is refused" }];
  if (h !== c.hash) return [{ level: "warning", where, text: "check has lapsed: the claim, its words or its passage changed. The owner must check it again" }];
  return [];
}

export interface Beat {
  id: string;
  text?: string;
  see?: string;
  facts?: string[];
  without_fact?: string;
  says_disputed?: boolean;
  /** Disputed facts whose dispute this beat need not tell, each with the reason: the viewer hears nothing of the disputed part here. */
  dispute_not_told?: Record<string, string>;
  /** Longer than its words (#510): its seconds, and when each sentence begins. */
  pace?: { seconds: number; sentences: number[] };
}
export interface Script {
  title: string;
  language?: string;
  beats: Beat[];
}

/** The disputed facts a beat tells as plain: no ruling of the owner, no `says_disputed`, no reason why nothing needs saying. */
export function toldAsPlain(p: Project, b: Beat): string[] {
  if (b.says_disputed) return [];
  return (b.facts ?? []).filter((id) => {
    const f = p.read<Fact>("facts", id);
    return f !== undefined && openRivals(f).length > 0 && !(isObj(b.dispute_not_told) && b.dispute_not_told[id]);
  });
}

/** The sentences of a beat, as the fact-checker judges them: split after . ! ? before a capital letter or a quote. */
export const sentences = (text: string | undefined): string[] =>
  (text ?? "")
    .split(/(?<=[.!?…])\s+(?=[A-ZÄÖÜ„"«»(])/u)
    .map((s) => s.trim())
    .filter(Boolean);

/** The sources a beat rests on: every source of every fact it names, in order, once. */
export function beatSources(p: Project, b: Beat): string[] {
  const out: string[] = [];
  for (const fid of b.facts ?? []) for (const s of p.read<Fact>("facts", fid)?.sources ?? []) if (!out.includes(s.source)) out.push(s.source);
  return out;
}

/**
 * What a script review covers: every beat's id, sentences and kind, the sources it rests on and their full text.
 * undefined while a fact is missing or a passage has no text, because then there is nothing to check against.
 */
export function scriptHash(p: Project, s: Script): string | undefined {
  const parts: string[] = [];
  for (const b of s.beats ?? []) {
    parts.push(b.id, ...sentences(b.text), b.without_fact ?? "");
    for (const fid of b.facts ?? []) if (!p.read<Fact>("facts", fid)) return undefined;
    for (const src of beatSources(p, b)) {
      const text = p.passageText(src);
      if (text === undefined) return undefined;
      parts.push(src, text);
    }
  }
  return parts.length ? sha256(parts.join("\n\u0000\n")) : undefined;
}

/** Written only by `npm run review`, from the fact-checker agent's report on one script. */
export interface Review {
  script: string;
  hash: string;
  by: string;
  date: string;
  sentences: { beat: string; n: number; text: string; verdict: (typeof VERDICTS)[number]; reason: string }[];
}

/** How a script stands with the fact-checker. "unseen": reviewed, but whether that still holds shows only where the private library is. */
export function reviewState(p: Project, id: string): "none" | "current" | "lapsed" | "unseen" {
  const s = p.read<Script>("scripts", id);
  const r = p.read<Review>("reviews", id);
  if (!s || !r) return "none";
  if ((s.beats ?? []).some((b) => p.unseen(beatSources(p, b)).length)) return "unseen";
  return scriptHash(p, s) === r.hash ? "current" : "lapsed";
}

export function checkReview(p: Project, id: string, r: Review): Issue[] {
  const where = `reviews/${id}`;
  const s = p.read<Script>("scripts", id);
  if (!s) return [{ level: "error", where, text: `there is no script called "${id}"` }];
  if (reviewState(p, id) === "lapsed") return [{ level: "warning", where, text: "review has lapsed: the script or its passages changed. The fact-checker must read it again" }];
  const out: Issue[] = [];
  for (const x of r.sentences ?? []) {
    const at = `${where}/${x.beat}#${x.n}`;
    if (x.verdict === "unsupported") out.push({ level: "error", where: at, text: `the fact-checker found "${x.text}" unsupported: ${x.reason} Rewrite it, or go back to the source` });
    else if (x.verdict === "partly") out.push({ level: "warning", where: at, text: `the fact-checker found "${x.text}" only partly supported: ${x.reason}` });
  }
  return out;
}

export function checkScript(p: Project, id: string, s: Script): Issue[] {
  const out: Issue[] = [];
  const at = (b: string) => `scripts/${id}/${b}`;
  if (!Array.isArray(s.beats) || !s.beats.length) return [{ level: "error", where: `scripts/${id}`, text: "needs at least one beat" }];
  const seen = new Set<string>();
  for (const b of s.beats) {
    const w = at(b.id ?? "?");
    if (!b.id || seen.has(b.id)) out.push({ level: "error", where: w, text: "every beat needs its own id" });
    seen.add(b.id);
    if (!b.see?.trim()) out.push({ level: "error", where: w, text: 'needs "see": something visible that happens. A camera move alone does not count' });
    if (b.pace) {
      // A beat longer than its words (#510): every sentence has its second, and is spoken before the next one begins.
      const [said, { seconds, sentences: at }] = [sentences(b.text), b.pace];
      if (at.length !== said.length) out.push({ level: "error", where: w, text: `"pace" gives ${at.length} beginnings for ${said.length} sentences` });
      else
        said.forEach((q, i) => {
          const [from, next] = [at[i]!, at[i + 1] ?? seconds];
          const need = (words(q) / 130) * 60;
          if (!(from >= 0 && from + need <= next)) out.push({ level: "error", where: w, text: `"pace": sentence ${i + 1} needs about ${need.toFixed(1)} s from ${from} s on, but ${i + 1 < at.length ? "the next begins" : "the beat ends"} at ${next} s` });
        });
    }
    const facts = b.facts ?? [];
    if (!facts.length && !WITHOUT_FACT.includes(b.without_fact as never))
      out.push({ level: "error", where: w, text: `rests on nothing: name its "facts", or set "without_fact" to ${WITHOUT_FACT.join(", ")}` });
    for (const fid of facts) {
      const f = p.read<Fact>("facts", fid);
      if (!f) {
        out.push({ level: "error", where: w, text: `there is no fact called "${fid}"` });
        continue;
      }
      if (f.status !== "compared") out.push({ level: "warning", where: w, text: `rests on "${fid}", which is ${f.status}, not compared` });
      else if (!p.isVerified(fid) && !(p.notJudgedHere(fid) && p.read<Verdict>("verdicts", fid)!.verdict === "supported")) out.push({ level: "warning", where: w, text: `rests on "${fid}", which the verifier has not found supported yet` });
    }
    if (b.dispute_not_told !== undefined && !isObj(b.dispute_not_told)) out.push({ level: "error", where: w, text: '"dispute_not_told" must be { "FACT": "why the disputed part is not told here" }' });
    else
      for (const [fid, why] of Object.entries(b.dispute_not_told ?? {})) {
        const f = facts.includes(fid) ? p.read<Fact>("facts", fid) : undefined;
        if (!f || !openRivals(f).length) out.push({ level: "error", where: w, text: `"dispute_not_told" names "${fid}", which is not a disputed fact of this beat` });
        else if (typeof why !== "string" || !why.trim()) out.push({ level: "error", where: w, text: `"dispute_not_told" gives no reason for "${fid}"` });
      }
  }
  const plain = s.beats.flatMap((b) => toldAsPlain(p, b).map((f) => `${b.id} (${f})`));
  if (plain.length)
    out.push({ level: "warning", where: `scripts/${id}`, text: `uses ${plain.length} disputed fact${plain.length > 1 ? "s" : ""} without saying so: ${plain.join(", ")}. Say that the sources differ and set "says_disputed", or give the reason in "dispute_not_told"` });
  return out;
}

/** Every content file, or the given ones. Paths may be absolute or relative to the root. */
export function checkProject(root: string, only?: string[]): Issue[] {
  const p = new Project(root);
  const out: Issue[] = [];
  const wanted = only?.map((f) => relative(root, join(root, f)).split(sep).join("/"));
  // A changed fact can lapse its check, so checking a fact also checks its check; a changed script, its review.
  const want = (kind: string, id: string) =>
    !wanted ||
    wanted.some(
      (w) =>
        w === `content/${kind}/${id}.json` ||
        w.startsWith("library/") ||
        ((kind === "checks" || kind === "verdicts") && w === `content/facts/${id}.json`) ||
        (kind === "reviews" && (w === `content/scripts/${id}.json` || w.startsWith("content/facts/"))),
    );
  const each = <T>(kind: string, fn: (id: string, v: T) => Issue[]) => {
    for (const id of p.ids(kind)) {
      if (!want(kind, id)) continue;
      let v: T;
      try {
        v = p.read<T>(kind, id)!;
      } catch (e) {
        out.push({ level: "error", where: `${kind}/${id}`, text: `is not valid JSON: ${(e as Error).message}` });
        continue;
      }
      out.push(...fn(id, v));
    }
  };
  each<Source>("sources", (id, s) => {
    const o: Issue[] = [];
    if (!s.document || !s.passage) o.push({ level: "error", where: `sources/${id}`, text: 'needs "document" and "passage"' });
    else if (p.documentPlace(s.document) === "elsewhere") return o;
    else if (!p.documentPlace(s.document)) o.push({ level: "warning", where: `sources/${id}`, text: `document "${s.document}" is not in the library yet` });
    else if (p.passageText(id) === undefined) o.push({ level: "warning", where: `sources/${id}`, text: `passage ${s.passage} is not in ${s.document} yet` });
    return o;
  });
  each<Fact>("facts", (id, f) => checkFact(p, id, f));
  const unseen = p.ids("facts").filter((id) => want("facts", id) && !out.some((i) => i.where === `facts/${id}` && i.text.startsWith("is not valid JSON")) && p.read<Fact>("facts", id)!.status === "compared" && p.factUnseen(id));
  if (unseen.length) out.push({ level: "warning", where: "facts", text: `${unseen.length} not judged here: they rest on the owner's books, and the private library is missing (HANNIBAL_LIBRARY)` });
  each<Check>("checks", (id, c) => checkCheck(p, id, c));
  each<Verdict>("verdicts", (id, v) => checkVerdict(p, id, v));
  each<Script>("scripts", (id, s) => checkScript(p, id, s));
  each<Review>("reviews", (id, r) => checkReview(p, id, r));
  each<Reading>("reading", (id, r) => checkReading(p, id, r));
  // A storyboard's answers to the owner's comments (#158); the rest of a brief's check is #113.
  // Element releases (#184): lapsed ones, canvases older than the drawing code, films with unreleased elements.
  if (!wanted || wanted.some((w) => /^(content\/(releases|elements|scenes)|src\/(web|scene))\//.test(w))) out.push(...releaseProblems(p.root));
  // The sound catalogue (#323): a licence that allows monetized videos, files as they were hashed, the owner's releases.
  if (!wanted || wanted.some((w) => /^content\/(sounds|releases)\//.test(w))) out.push(...soundProblems(p.root));
  const factIds = new Set(p.ids("facts"));
  // The open ideas of the series plan, which every storyboard answers (#844). A plan that is no JSON is reported by checkSeriesPlan.
  let ideas: PlanIdea[] | undefined;
  try { ideas = p.read<{ ideas?: PlanIdea[] }>("series", "plan")?.ideas; } catch { ideas = undefined; }
  each<Brief>("briefs", (id, b) => [
    ...ideaProblems(b, ideas).map((text) => ({ level: "error" as const, where: `briefs/${id}`, text })),
    ...replyProblems(b).map((text) => ({ level: "error" as const, where: `briefs/${id}`, text })),
    // Its cast lists against the element catalogue and the counter rule (#185).
    ...castProblems(b, (f) => factIds.has(f)).map((x) => ({ ...x, where: `briefs/${id}` })),
  ]);
  // A scene's realms (#213): realm files, the areas that grow and the events that drive them, what a spotlight lifts.
  if (!wanted || wanted.some((w) => /^(content\/(scenes|events)\/|data\/(map\/realms\/|block-style\.json))/.test(w))) {
    const realmFile = (c: string) => {
      const f = join(p.root, "data", "map", "realms", `${c}.json`);
      return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
    };
    const world = readWorld(p.root);
    // One empire, one colour (the owner's rule, 8 Dec 2026): a realm's ground and border take its side's colour from the block style.
    const sides = JSON.parse(readFileSync(new URL("../../data/block-style.json", import.meta.url), "utf8")).sides as Record<string, unknown>;
    const dir = join(p.root, "data", "map", "realms");
    for (const f of existsSync(dir) ? readdirSync(dir).filter((x) => x.endsWith(".json")) : [])
      for (const [realm, side] of Object.entries((realmFile(f.slice(0, -5)).sides ?? {}) as Record<string, string>))
        if (!(side in sides)) out.push({ level: "error", where: `data/map/realms/${f}`, text: `${realm}: no side "${side}" in data/block-style.json` });
    each<SceneFile>("scenes", (id, f) => realmTrackProblems(f, realmFile, world).map((text) => ({ level: "error" as const, where: `scenes/${id}`, text })));
  }
  // Who held what follows from the events (#522): each change with its facts, no two answers.
  if (!wanted || wanted.some((w) => /^(content\/(events|entities|facts)\/|data\/map\/realms\/)/.test(w))) out.push(...worldProblems(p));
  // Notes for the agent (docs/features/scene-editor/formats.md).
  if (!wanted || wanted.some((w) => /^content\/notes\//.test(w))) out.push(...noteFileProblems(p.root));
  // Hand edits keep their evidence (#254): a locked thing says what backs it.
  if (!wanted || wanted.some((w) => /^content\/scenes\//.test(w))) each<SceneFile>("scenes", (id, f) => handEditProblems(f).map((text) => ({ level: "error" as const, where: `scenes/${id}`, text })));
  // The series says how its troops look (#899); a scene that says otherwise is a trial, and must not slip into a film.
  if (!wanted || wanted.some((w) => /^(content\/scenes\/|data\/series\.json)/.test(w)))
    each<SceneFile>("scenes", (id, f) => {
      const other = [...new Set((f.troops ?? []).map((k) => k.look).filter((l) => l !== TROOP_LOOK))];
      return other.length ? [{ level: "warning", where: `scenes/${id}`, text: `shows its troops as ${other.join(", ")}, its series as ${TROOP_LOOK} ("troops" in data/series.json): take the line out before it goes into a film` }] : [];
    });
  // The signs of one film are in one style (#616).
  if (!wanted || wanted.some((w) => /^content\/scenes\//.test(w))) {
    const styles = new Map<string, Map<string, string>>();
    each<SceneFile>("scenes", (id, f) => {
      const of = styles.get(f.script) ?? styles.set(f.script, new Map()).get(f.script)!;
      of.set(f.sign_style ?? "", id);
      return [];
    });
    for (const [script, of] of styles) if (of.size > 1) out.push({ level: "warning", where: `scripts/${script}`, text: `its scenes show their signs in different styles: ${[...of].map(([s, id]) => `${s || "the usual one"} (${id})`).join(", ")}` });
  }
  // Troops at a pace the eye can follow (the owner's feedback on film cut 1, 9 Dec 2026): needs no built stage.
  if (!wanted || wanted.some((w) => /^content\/(scenes|scripts)\//.test(w))) {
    // Two scenes of one film say the same bank where it cuts from one to the other (src/scene/banks.ts).
    const films = Map.groupBy(p.ids("scenes").flatMap((id) => {
      try {
        const s = loadScene(p.root, id);
        return s.file.rivers?.length && s.file.on_screen?.length ? [{ id, s }] : [];
      } catch {
        return []; // Said below.
      }
    }), ({ s }) => s.file.script);
    for (const [film, scenes] of films) for (const text of filmBankProblems(scenes)) out.push({ level: "error", where: `scripts/${film}`, text });
    for (const id of p.ids("scenes")) {
      try {
        const s = loadScene(p.root, id);
        out.push(...paceProblems(s, paceSpans(s)).map((text) => ({ level: "error" as const, where: `scenes/${id}`, text })));
        // Signs over the map (#616): facts behind each, numbers only from facts, one a sentence.
        out.push(...signProblems(s, (f) => p.read<{ claim: string }>("facts", f)?.claim ?? null).map((x) => ({ level: x.level, where: `scenes/${id}`, text: x.text })));
        // Pages of the book over the whole picture (#773): facts behind each, and what they point at stands still.
        out.push(...leafProblems(s, (f) => p.read<{ claim: string }>("facts", f)?.claim ?? null, {
          at: (w) => timeOf(w, s.beats),
          still: (a, b) => { const v = [a, (a + b) / 2, b - 0.001].map((t) => momentOf(s, t).view); return v.every((q) => Math.hypot(q.x - v[0]!.x, q.y - v[0]!.y) < q.mpu && Math.abs(q.mpu / v[0]!.mpu - 1) < 0.001); },
          numbers: numbersIn,
          leader: (id) => id in COMMANDERS,
        }).map((x) => ({ level: x.level, where: `scenes/${id}`, text: x.text })));
        out.push(...nearFights(s).map((text) => ({ level: "error" as const, where: `scenes/${id}`, text })));
        // One block for 1,000 men on the campaign map, and only there (the owner, 27 Dec 2026, #502).
        const stage = JSON.parse(readFileSync(join(p.root, "data", "map", `${s.file.stage}.json`), "utf8"));
        const cells = Math.min(...Object.values(stage.grids ?? stage).flatMap((q) => (q && typeof q === "object" && typeof (q as { cell?: number }).cell === "number" ? [(q as { cell: number }).cell] : [])));
        if (!onTrial(s.file)) out.push(...countProblems(s.file.groups, cells > MAP_CELL).map((text) => ({ level: "error" as const, where: `scenes/${id}`, text })));
        // Intentions that name their story days: no army marches 50 km a day (the old march check).
        const ctx = { time: (w: string) => timeOf(w, s.beats), place: (q: Pos) => place(s.route, q, s.named) };
        out.push(...marchProblems(s.file.intents, s.file.groups, ctx).map((text) => ({ level: "error" as const, where: `scenes/${id}`, text })));
      } catch {
        // A scene that does not load is named by the scene checks above.
      }
    }
  }
  // Where every army stops, and what the film before handed over (#894): each new or changed storyboard says it.
  if (!wanted || wanted.some((w) => /^(content\/(stops|briefs|sketches|scenes|scripts|events|entities|facts)|data\/(map|sites))\//.test(w))) {
    const before = boardsBefore(p.root);
    for (const id of p.ids("briefs")) {
      try {
        for (const text of boardProblems(id, p.read<Brief>("briefs", id)!, readStops(p.root, id), before, (s) => isWide(p.root, s))) out.push({ level: "error", where: `briefs/${id}`, text });
      } catch {
        // A brief or a file of stops that is no JSON is named by its own check.
      }
    }
    const world = stopFiles(p.root).length ? readWorld(p.root) : null;
    for (const id of stopFiles(p.root)) {
      const where = `stops/${id}`;
      try {
        const f = readStops(p.root, id)!;
        if (f.script !== id) out.push({ level: "error", where, text: `"script" is the file's name, ${id}` });
        for (const text of stopProblems(f, stopsContext(p.root, f.stage, { world: world!, fact: (x) => factIds.has(x), scene: (x, folder) => loadScene(p.root, x, folder) }))) out.push({ level: "error", where, text });
      } catch (e) {
        out.push({ level: "error", where, text: `cannot be read: ${(e as Error).message}` });
      }
    }
  }
  // Sound cues (#324): every sound in the catalogue and taken, a gesture sound with its why.
  if (!wanted || wanted.some((w) => /^content\/(scenes|scripts|sounds)\//.test(w))) {
    const sounds = readSounds(p.root);
    for (const id of p.ids("scenes")) {
      try {
        out.push(...cueProblems(loadScene(p.root, id), sounds).map((x) => ({ level: x.level, where: `scenes/${id}`, text: x.text })));
      } catch {
        // A scene that does not load is named by the scene checks above.
      }
    }
  }
  // Music per part (#325): sections on the script's beats and the episode's parts, takes from the catalogue, the picks.
  if (!wanted || wanted.some((w) => /^content\/(music|scripts|sounds|episodes)\//.test(w))) {
    const dir = join(p.root, "content", "music");
    const sounds = readSounds(p.root);
    for (const f of existsSync(dir) ? readdirSync(dir).filter((x) => x.endsWith(".json")).sort() : []) {
      const where = `music/${f.slice(0, -5)}`;
      try {
        const m = JSON.parse(readFileSync(join(dir, f), "utf8")) as MusicFile;
        if (m.script !== f.slice(0, -5)) out.push({ level: "error", where, text: `"script" is the file's name, ${f.slice(0, -5)}` });
        const script = p.read<Script>("scripts", m.script);
        if (!script) {
          out.push({ level: "error", where, text: `no script content/scripts/${m.script}.json` });
          continue;
        }
        const ep = p.read<{ parts?: { id: string }[] }>("episodes", m.episode);
        if (!ep) {
          out.push({ level: "error", where, text: `no episode content/episodes/${m.episode}.json` });
          continue;
        }
        const beats = beatTimes(script as never, { words_per_minute: 130, pause: 0, tail: 0, how: "check" });
        for (const text of musicProblems(m, beats, (ep.parts ?? []).map((x) => x.id), sounds, musicPicks(p.root, m.episode))) out.push({ level: "error", where, text });
      } catch (e) {
        out.push({ level: "error", where, text: `cannot be read: ${(e as Error).message}` });
      }
    }
  }
  // Ships on water, troops on land and with room of their own, along the whole of what a scene shows (8 and 29 Dec 2026), on the
  // built stage or its small map in git (data/map/STAGE.ground.br). Where both are missing the scene is named as not checked.
  if (!wanted || wanted.some((w) => /^content\/(scenes|scripts)\//.test(w))) {
    for (const id of p.ids("scenes")) {
      try {
        const s = loadScene(p.root, id);
        if (!readStage(p.root, s.file.stage)) {
          out.push({ level: "warning", where: `scenes/${id}`, text: `ground not checked: stage ${s.file.stage} is not built here (npm run map -- build ${s.file.stage}, then npm run scene -- ground ${id})` });
          continue;
        }
        out.push(...placementProblems(p.root, s).problems.map((text) => ({ level: "error" as const, where: `scenes/${id}`, text })));
      } catch (e) {
        out.push({ level: "warning", where: `scenes/${id}`, text: `ground not checked: ${(e as Error).message}` });
      }
    }
  }
  // An episode's status depends on its script, review, scene, facts and the owner's checks, so any of them checks every episode.
  if (!wanted || wanted.some((w) => /^(content\/(episodes|scripts|scenes|reviews|facts|checks|verdicts|events)|library)\//.test(w))) out.push(...checkEpisodes(p));
  // Events, entities and sites point at each other and at facts, so a change to any of them is checked as a whole.
  if (!wanted || wanted.some((w) => /^(content\/(events|entities|facts|verdicts\/events)|data\/sites|library)\//.test(w))) out.push(...checkContext(p));
  // Every fact reaches an event, or says why not (#122).
  if (!wanted || wanted.some((w) => /^content\/(events|entities|facts)\//.test(w) || w === "content/unlinked.json")) out.push(...checkUnlinked(p));
  // Every event reaches an episode, and the episode in production exists (#124).
  if (!wanted || wanted.some((w) => /^content\/(events|episodes)\//.test(w) || w === "content/production.json")) out.push(...checkProposals(p));
  // The series plan (#234): what it names exists, introductions, setups and payoffs, minutes, firm episodes without a plan.
  if (!wanted || wanted.some((w) => /^content\/(series|facts|entities|events|episodes|scripts)\//.test(w) || w === "content/production.json")) out.push(...checkSeriesPlan(p));
  // Beat sheets (17 Dec 2026): how each episode is told, link by link on its facts, before its script is written.
  if (!wanted || wanted.some((w) => /^content\/(beatsheets|series|facts|episodes|scripts)\//.test(w))) out.push(...checkBeatSheets(p));
  if (!wanted || wanted.includes("content/queue.json")) {
    try {
      const q = readQueue(root);
      if (q) out.push(...checkQueue(p, q));
    } catch (e) {
      out.push({ level: "error", where: "queue", text: `is not valid JSON: ${(e as Error).message}` });
    }
  }
  // Every free document says where it came from and who allows what.
  const free = join(root, "library", "free");
  if (existsSync(free) && (!wanted || wanted.some((w) => w.startsWith("library/")))) {
    for (const d of readdirSync(free, { withFileTypes: true }).filter((e) => e.isDirectory())) {
      const meta = join(free, d.name, "meta.json");
      if (!existsSync(meta)) {
        out.push({ level: "error", where: `library/free/${d.name}`, text: "needs meta.json: author, title, translator, edition, licence, url" });
        continue;
      }
      const m = JSON.parse(readFileSync(meta, "utf8")) as Record<string, unknown>;
      for (const k of ["author", "title", "translator", "edition", "licence", "url"])
        if (!m[k]) out.push({ level: "error", where: `library/free/${d.name}`, text: `meta.json needs "${k}"` });
    }
  }
  // Docs and repo agree: only on a full check, since no single content file can break them.
  if (!wanted) out.push(...checkDocs(root));
  return out;
}
