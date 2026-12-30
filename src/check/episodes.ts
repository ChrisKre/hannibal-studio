/**
 * Episodes: one video each, with its status (decided 7 December 2026 on #110; built in #112).
 *
 *   content/episodes/ID.json   number, title, span, question, threads, the script, brief and scene it uses, and a status
 *
 * The status lives here, not on the script: an episode has one status, even with several script drafts.
 * `outline` → `draft` → `review` → `locked` → `published`. `review` is reached when the checks allow it;
 * `locked` and `published` only through a pull request the owner approves (the size rule makes this folder big).
 * Formats are described in docs/features/series-story/formats.md.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Fact, type Issue, openRivals, type Project, type Review, type Script, scriptHash, type Source, toldAsPlain, type Verdict } from "./content.ts";
import { type Event, parseDate } from "./context.ts";
import { checkSeen, type Seen } from "./outline.ts";
import { PAGES } from "../scene/cards.ts";
import { packagingProblems } from "../app/packaging.ts";

export const EPISODE_STATUSES = ["outline", "draft", "review", "locked", "published"] as const;
/** About this many facts besides the questionable ones are signed by the owner before release (decided 6 December 2026). */
export const SAMPLE_SIZE = 10;

export interface Episode {
  number: number;
  title: string;
  status: string;
  span: { from: string; to?: string };
  question: string;
  events?: string[];
  threads?: string[];
  script?: string;
  brief?: string;
  scene?: string;
  /** The owner's random sample of facts to sign, besides the questionable ones. Needed for `locked`. */
  sample?: string[];
  /** Needed for `published`: when, where, and the facts the published video used, frozen at release. */
  published?: { date: string; url: string; facts: string[] };
  /** The facts on its events when its outline and its script were last looked at (#123). */
  seen?: Seen;
  /** The outline in parts (#28): what each part tells, its events, and the questions it needs answered. */
  parts?: Part[];
  [k: string]: unknown;
}

/** One part of an episode's outline: a stretch of the video, the events it tells, and its questions with the facts that answer them or what is still missing. */
export interface Part {
  id: string;
  title: string;
  minutes: number;
  tells?: string;
  events: string[];
  questions: { ask: string; facts?: string[]; missing?: string }[];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** Every fact id named under a `facts` key anywhere in a JSON value: a scene's groups, flashes, snow, texts, arrows. */
function factsIn(v: unknown, out: Set<string>): void {
  if (Array.isArray(v)) for (const x of v) factsIn(x, out);
  else if (isObj(v)) for (const [k, x] of Object.entries(v)) k === "facts" && strings(x) ? x.forEach((f) => out.add(f)) : factsIn(x, out);
}

/** The facts an episode uses now: every fact its script's beats name, and every fact its scene names. */
export function episodeFacts(p: Project, e: Episode): string[] {
  const out = new Set<string>();
  const s = typeof e.script === "string" ? p.read<Script>("scripts", e.script) : undefined;
  for (const b of s?.beats ?? []) for (const f of b.facts ?? []) out.add(f);
  if (typeof e.scene === "string") factsIn(p.read("scenes", e.scene), out);
  return [...out].sort();
}

/** The printed pages a passage like `p162` or `p162-163` covers. */
function printedPages(passage: string): number[] {
  const m = passage.match(/^p(\d+)(?:-(\d+))?$/);
  if (!m) return [];
  const a = Number(m[1]);
  const b = Number(m[2] ?? m[1]);
  return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
}

/** Was any page of this source read by text recognition? Known only where the book's `pages.json` can be read. */
function readByRecognition(p: Project, sourceId: string): boolean {
  const s = p.read<Source>("sources", sourceId);
  const dir = s && p.documentDir(s.document);
  if (!dir || !existsSync(join(dir, "pages.json"))) return false;
  const report = JSON.parse(readFileSync(join(dir, "pages.json"), "utf8")) as { pages?: { printed: number; read?: string }[] };
  const pages = new Set(printedPages(s.passage));
  return (report.pages ?? []).some((x) => pages.has(x.printed) && x.read === "recognition");
}

/**
 * Why a fact is questionable, or [] if it is not (decided 6 December 2026): a rival; one modern book alone (every source
 * is one of the owner's books, the same one); the verifier ever found it `partly` or `unsupported`; read by text
 * recognition. Interpretations are not marked in the format yet (#46), so they are not found here.
 */
export function questionable(p: Project, id: string): string[] {
  const f = p.read<Fact>("facts", id);
  if (!f) return [];
  const out: string[] = [];
  if ((f.disputed_by ?? []).length) out.push("has a rival");
  const docs = [...new Set((f.sources ?? []).map((s) => p.read<Source>("sources", s.source)?.document).filter((d): d is string => !!d))];
  if (docs.length === 1 && p.documentPlace(docs[0]) !== "free") out.push("rests on one modern book alone");
  const v = p.read<Verdict & { doubted?: boolean }>("verdicts", id);
  if (v && (v.verdict !== "supported" || v.doubted)) out.push("the verifier found it partly or unsupported");
  if ((f.sources ?? []).some((s) => readByRecognition(p, s.source))) out.push("read by text recognition");
  return out;
}

/** The script's review, if it is current: made by the fact-checker for the script as it is now. */
function currentReview(p: Project, scriptId: string): Review | undefined {
  const s = p.read<Script>("scripts", scriptId);
  const r = p.read<Review>("reviews", scriptId);
  return s && r && scriptHash(p, s) === r.hash ? r : undefined;
}

/** Facts this check cannot judge here, because their passages lie in a private library it cannot see. */
function unseenFacts(p: Project, ids: string[]): string[] {
  return ids.filter((id) => p.unseen((p.read<Fact>("facts", id)?.sources ?? []).map((s) => s.source)).length);
}

/**
 * What an episode still needs to reach the next status, as plain sentences. [] means it may move on
 * (`draft` → `review` is then due; `review` → `locked` is then the owner's to approve).
 */
export function episodeNeeds(p: Project, e: Episode): { next?: string; needs: string[] } {
  const i = EPISODE_STATUSES.indexOf(e.status as never);
  const next = EPISODE_STATUSES[i + 1];
  if (!next) return { needs: [] };
  return { next, needs: needsFor(p, e, next) };
}

/** What `status` asks for that the episode does not have yet. Each status asks for everything the ones before it ask. */
function needsFor(p: Project, e: Episode, status: string): string[] {
  const out: string[] = [];
  const at = EPISODE_STATUSES.indexOf(status as never);
  const script = typeof e.script === "string" ? p.read<Script>("scripts", e.script) : undefined;
  if (at >= 1 && !script) out.push(typeof e.script === "string" ? `the script "${e.script}" in content/scripts/` : 'a script: name it in "script"');
  if (at >= 2 && at <= 3 && script) {
    const r = currentReview(p, e.script!);
    const beatsUnseen = script.beats.some((b) => p.unseen((b.facts ?? []).flatMap((f) => (p.read<Fact>("facts", f)?.sources ?? []).map((s) => s.source))).length);
    if (!r && !beatsUnseen) out.push(p.read<Review>("reviews", e.script!) ? "a new review by the fact-checker: the script or its passages changed" : "a review by the fact-checker");
    const bad = r?.sentences.filter((x) => x.verdict === "unsupported") ?? [];
    if (bad.length) out.push(`${bad.length} unsupported sentence${bad.length > 1 ? "s" : ""} rewritten (${bad.map((x) => `${x.beat} #${x.n}`).join(", ")})`);
  }
  if (at === 3) {
    // Only before release: while an episode is being developed, a disputed fact is a warning and holds nothing back.
    const plain = (script?.beats ?? []).flatMap((b) => toldAsPlain(p, b)).length;
    if (plain) out.push(`${plain} disputed fact${plain > 1 ? "s" : ""} in the script told as disputed, or marked with a reason (npm run check -- content/scripts/${e.script}.json)`);
    const used = episodeFacts(p, e);
    const unseen = new Set(unseenFacts(p, used));
    const q = used.filter((f) => !unseen.has(f) && questionable(p, f).length && !p.isChecked(f));
    if (q.length) out.push(`the owner's signature on ${q.length} questionable fact${q.length > 1 ? "s" : ""} (${q.join(", ")})`);
    const others = used.filter((f) => !questionable(p, f).length);
    const sample = strings(e.sample) ? e.sample : [];
    const want = Math.min(SAMPLE_SIZE, others.length);
    if (sample.length < want) out.push(`a "sample" of ${want} facts the episode uses, picked at random, for the owner to sign (has ${sample.length})`);
    const strange = sample.filter((f) => !used.includes(f));
    if (strange.length) out.push(`a sample of facts the episode uses: it does not use ${strange.join(", ")}`);
    const unsigned = sample.filter((f) => used.includes(f) && !unseen.has(f) && !p.isChecked(f));
    if (unsigned.length) out.push(`the owner's signature on ${unsigned.length} sample fact${unsigned.length > 1 ? "s" : ""} (${unsigned.join(", ")})`);
    if (unseen.size) out.push(`a check where the private library is: ${unseen.size} fact${unseen.size > 1 ? "s" : ""} rest on the owner's books (${[...unseen].join(", ")})`);
  }
  if (at === 4) {
    const pub = e.published;
    if (!isObj(pub) || !parseIso(pub.date)) out.push('"published.date": the release day, as 2027-01-31');
    if (!isObj(pub) || typeof pub.url !== "string" || !/^https:\/\/\S+$/.test(pub.url)) out.push('"published.url": the link to the video');
    if (!isObj(pub) || !strings(pub.facts) || !pub.facts.length) out.push('"published.facts": every fact the published video used');
  }
  return out;
}

const parseIso = (s: unknown): boolean => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** A view of the map for a card (src/scene/cards.ts), or none. */
const opensWell = (v: unknown): boolean =>
  v === undefined || (isObj(v) && Array.isArray(v.look) && v.look.length === 2 && v.look.every(Number.isFinite) && typeof v.width_km === "number" && v.width_km > 0);
const OPENS = 'is the land a card shows: { "look": [x, y], "width_km": 430 }, in metres on the stage of the series\' cards';

/** Checks one episode: its form, what it names, and that its status is one it has reached. */
export function checkEpisode(p: Project, id: string, e: Episode): Issue[] {
  const out: Issue[] = [];
  const where = `episodes/${id}`;
  const err = (text: string) => out.push({ level: "error", where, text });
  const warn = (text: string) => out.push({ level: "warning", where, text });
  if (!Number.isInteger(e.number) || e.number < 0) err('needs a "number": its place in the series, from 0');
  if (typeof e.title !== "string" || !e.title.trim()) err('needs a "title"');
  if (typeof e.question !== "string" || !e.question.trim()) err('needs a "question": the one question the viewer takes into the episode');
  if (!isObj(e.span) || !parseDate(e.span.from) || (e.span.to !== undefined && !parseDate(e.span.to)))
    err('needs a "span" on the timeline: { "from": "218-09", "to": "218-11" }, years before Christ');
  for (const k of ["events", "threads", "sample"] as const) if (e[k] !== undefined && !strings(e[k])) err(`"${k}" must be a list of ids`);
  for (const ev of strings(e.events) ? e.events : []) if (!p.read<Event>("events", ev)) err(`events names "${ev}", which is not an event`);
  for (const [k, kind] of [["script", "scripts"], ["brief", "briefs"], ["scene", "scenes"]] as const) {
    const v = e[k];
    if (v === undefined) continue;
    if (typeof v !== "string" || !p.read(kind, v)) err(`"${k}" names "${String(v)}", which is not in content/${kind}/`);
  }
  if (!EPISODE_STATUSES.includes(e.status as never)) {
    err(`"status" must be one of: ${EPISODE_STATUSES.join(", ")}`);
    return out;
  }
  if (e.published !== undefined && e.status !== "published") err('has "published" but its status is not published');
  for (const n of needsFor(p, e, e.status)) {
    // Facts behind the owner's books are judged only where the library is, as for facts and checks.
    if (n.startsWith("a check where the private library is")) warn(`${e.status}, but judged only where HANNIBAL_LIBRARY is: ${n.slice("a check where the private library is: ".length)}`);
    else err(`is ${e.status}, but lacks ${n}`);
  }
  if (e.status === "published" && isObj(e.published) && strings(e.published.facts)) {
    const listed = new Set(e.published.facts);
    for (const f of e.published.facts) if (!p.read<Fact>("facts", f)) warn(`published.facts names "${f}", which is no longer a fact: the video needs a correction note`);
    const unseen = new Set(unseenFacts(p, e.published.facts));
    const changed = e.published.facts.filter((f) => p.read<Fact>("facts", f) && !unseen.has(f) && p.read("checks", f) && !p.isChecked(f));
    if (changed.length) warn(`facts the published video used have changed since the owner signed them: ${changed.join(", ")}. Does the video need a correction note?`);
    const missing = episodeFacts(p, e).filter((f) => !listed.has(f));
    if (missing.length) warn(`its script or scene names facts that published.facts does not list: ${missing.join(", ")}`);
  }
  if (!opensWell(e.opens)) err(`"opens" ${OPENS}`);
  checkParts(p, e, err, warn);
  for (const x of packagingProblems(p, e)) (x.level === "error" ? err : warn)(x.text);
  if (e.status === "draft" && currentReview(p, e.script ?? "") && !needsFor(p, e, "review").length) warn("the fact-checker finds no unsupported sentence: ready for review, which comes with the owner's yes to the Film");
  out.push(...checkSeen(p, id, e));
  return out;
}

/**
 * The outline's parts (#28): every event a part tells is one of the episode's events or part of one; every fact a question
 * names exists; a question is answered by facts or says what is missing. A part that names a disputed fact without its
 * rival is a warning, as for scripts: the video must say that the sources disagree.
 */
function checkParts(p: Project, e: Episode, err: (t: string) => void, warn: (t: string) => void): void {
  if (e.parts === undefined) return;
  if (!Array.isArray(e.parts)) {
    err('"parts" must be a list of parts');
    return;
  }
  const own = new Set(strings(e.events) ? e.events : []);
  const inEpisode = (id: string): boolean => {
    for (let at: string | undefined = id, n = 0; at && n < 50; at = p.read<Event>("events", at)?.part_of, n++) if (own.has(at)) return true;
    return false;
  };
  const ids = new Set<string>();
  for (const [i, part] of (e.parts as unknown[]).entries()) {
    if (!isObj(part) || typeof part.id !== "string" || !part.id) {
      err(`parts[${i}] needs an "id"`);
      continue;
    }
    const at = `part "${part.id}"`;
    if (ids.has(part.id)) err(`${at} appears twice`);
    ids.add(part.id);
    if (typeof part.title !== "string" || !part.title.trim()) err(`${at} needs a "title"`);
    if (!opensWell(part.opens)) err(`${at}: "opens" ${OPENS}`);
    if (part.page !== undefined && !PAGES.includes(part.page as never)) err(`${at}: its chapter card has no "page" called "${String(part.page)}" (${PAGES.join(", ")})`);
    if (typeof part.minutes !== "number" || !(part.minutes > 0)) err(`${at} needs "minutes": its length, more than 0`);
    if (!strings(part.events)) err(`${at} needs "events": a list of event ids`);
    for (const ev of strings(part.events) ? part.events : []) {
      if (!p.read<Event>("events", ev)) err(`${at} names "${ev}", which is not an event`);
      else if (!inEpisode(ev)) err(`${at} names "${ev}", which is neither one of the episode's events nor part of one`);
    }
    if (!Array.isArray(part.questions)) {
      err(`${at} needs "questions": what it must answer`);
      continue;
    }
    const named = new Set<string>();
    for (const [n, q] of part.questions.entries()) {
      if (!isObj(q) || typeof q.ask !== "string" || !q.ask.trim()) {
        err(`${at}, question ${n + 1} needs "ask"`);
        continue;
      }
      if (q.facts !== undefined && !strings(q.facts)) err(`${at}, question ${n + 1}: "facts" must be a list of ids`);
      const facts = strings(q.facts) ? q.facts : [];
      if (!facts.length && (typeof q.missing !== "string" || !q.missing.trim())) err(`${at}, "${q.ask}": names no facts; say what is "missing"`);
      for (const f of facts) {
        if (!p.read<Fact>("facts", f)) err(`${at} names "${f}", which is not a fact`);
        named.add(f);
      }
    }
    for (const f of named) {
      const fact = p.read<Fact>("facts", f);
      const rivals = fact ? openRivals(fact) : [];
      if (rivals.length && !rivals.some((r) => named.has(r))) warn(`${at} uses the disputed fact "${f}" without its rival (${rivals.join(", ")}): name both, so the video says the sources disagree`);
    }
  }
}

/** Every episode, and that no two share a number. */
export function checkEpisodes(p: Project): Issue[] {
  const out: Issue[] = [];
  const numbers = new Map<number, string>();
  for (const id of p.ids("episodes")) {
    let e: Episode | undefined;
    try {
      e = p.read<Episode>("episodes", id);
    } catch (x) {
      out.push({ level: "error", where: `episodes/${id}`, text: `is not valid JSON: ${(x as Error).message}` });
      continue;
    }
    if (!e) continue;
    out.push(...checkEpisode(p, id, e));
    if (Number.isInteger(e.number)) {
      const other = numbers.get(e.number);
      if (other) out.push({ level: "error", where: `episodes/${id}`, text: `has the same number (${e.number}) as "${other}"` });
      else numbers.set(e.number, id);
    }
  }
  return out;
}
