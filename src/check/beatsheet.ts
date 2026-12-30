/**
 * The beat sheet: `content/beatsheets/EPISODE.json`, the dramaturg's plan of how one episode is told, written before
 * any sentence of its script (decided by the owner on 17 Dec 2026, docs/decisions.md; format in docs/features/series-story/formats.md,
 * "Beat sheets"). It holds no spoken words: per block a chain of links, each resting on facts, joined by "but" and
 * "therefore", and the hook the block ends on.
 *
 *   errors     an episode, part, fact or arc it names does not exist; an archetype or a link not in the list; a link
 *              with neither facts nor `without_fact`; an id used twice; an approval of a version that does not exist
 *   warnings   a block that is a protocol (no "but" and no "therefore"); a block without a hook; a disputed fact whose
 *              block does not say how the disagreement is told; a countdown without a clock; the same archetype as the
 *              episode before; a sheet, or the script the owner heard with it, changed for another since his yes
 *
 * It judges only what the sheet names. Whether a link's facts carry what it says is the fact-checker's work, once the
 * script tells it; whether the sheet is exciting is the owner's.
 */
import { type Fact, type Issue, openRivals, type Project } from "./content.ts";
import type { Episode } from "./episodes.ts";
import { readSeriesPlan } from "./series.ts";

/** The shapes an episode can take. One per episode, so that no two in a row are told the same way. */
export const ARCHETYPES = ["origin", "siege", "political-thriller", "countdown", "duel", "trap", "fog", "aftermath"] as const;
/** How a link follows from the one before. "then" only comes next: allowed, but a block of nothing else is a protocol. */
export const LINKS = ["start", "but", "therefore", "meanwhile", "then"] as const;
export const WITHOUT_FACT = ["guess", "question", "transition"] as const;

export interface Link {
  link: string;
  what: string;
  facts?: string[];
  without_fact?: string;
}
export interface SheetBlock {
  id: string;
  part?: string;
  place?: string;
  chain?: Link[];
  /** How a disagreement between sources is told in this block: as a riddle or two tellings, never hidden. */
  disputed?: { facts?: string[]; how?: string };
  hook?: { what?: string; facts?: string[]; without_fact?: string };
}
export interface BeatSheet {
  episode: string;
  version: number;
  date?: string;
  /** The language its words are written in: the episode's, so the owner judges them as they will sound. */
  language?: string;
  covers?: string;
  /** Set only in the pull request the owner merges as his yes to the Story: the version, and the script he heard with it. Without `script` the yes is from before 30 Dec 2026, to the sheet alone. */
  approved?: { version: number; script?: string; at: string } | null;
  archetype: string;
  why?: string;
  stakes?: string;
  clock?: { what?: string; facts?: string[] };
  viewer_knows?: { what?: string; facts?: string[]; until?: string }[];
  arcs?: string[];
  blocks?: SheetBlock[];
}

export function readBeatSheet(p: Project, episode: string): BeatSheet | undefined {
  return p.read<BeatSheet>("beatsheets", episode);
}

/**
 * Where an episode's story, its sheet with the script written from it, stands for the owner (one yes for both, 30 Dec 2026):
 * none; planned, a sheet nobody has written a script from; waiting for his yes; changed since it; or approved as it is.
 */
export function storyState(s: BeatSheet | undefined, script: string | undefined): "none" | "planned" | "waiting" | "changed" | "approved" {
  if (!s) return "none";
  if (!s.approved) return script ? "waiting" : "planned";
  return s.approved.version === s.version && (!s.approved.script || s.approved.script === script) ? "approved" : "changed";
}

const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function checkBeatSheets(p: Project): Issue[] {
  const out: Issue[] = [];
  const facts = new Set(p.ids("facts"));
  const episodes = new Map<string, Episode>();
  for (const id of p.ids("episodes")) {
    try {
      episodes.set(id, p.read<Episode>("episodes", id)!);
    } catch {
      // checkEpisodes reports it.
    }
  }
  let arcs: Set<string> | undefined;
  try {
    const plan = readSeriesPlan(p);
    if (plan) arcs = new Set((plan.arcs ?? []).map((a) => a.id));
  } catch {
    // checkSeriesPlan reports it.
  }
  const sheets = new Map<string, BeatSheet>();
  for (const id of p.ids("beatsheets")) {
    const where = `beatsheets/${id}`;
    const error = (text: string) => out.push({ level: "error", where, text });
    const warn = (text: string) => out.push({ level: "warning", where, text });
    let s: BeatSheet | undefined;
    try {
      s = readBeatSheet(p, id);
    } catch (e) {
      error(`is not valid JSON: ${(e as Error).message}`);
      continue;
    }
    if (!s) continue;
    sheets.set(id, s);
    const e = episodes.get(id);
    if (s.episode !== id) error(`names episode "${String(s.episode)}"; the file is the episode's, so it must say "${id}"`);
    if (!e) error(`there is no episode "${id}" in content/episodes/`);
    if (!Number.isInteger(s.version) || s.version < 1) error('needs "version", a whole number from 1');
    if (!(ARCHETYPES as readonly string[]).includes(s.archetype)) error(`archetype "${String(s.archetype)}" is not one of ${ARCHETYPES.join(", ")}`);
    if (s.approved && (!Number.isInteger(s.approved.version) || s.approved.version > s.version || s.approved.version < 1))
      error(`is approved as version ${String(s.approved.version)}, which does not exist (the sheet is at version ${s.version})`);
    const needFacts = (at: string, v: unknown) => {
      for (const f of list(v)) if (!facts.has(f)) error(`${at} names fact "${f}", which does not exist`);
    };
    /** A thing the sheet says rests on facts, or says openly that it does not. */
    const grounded = (at: string, x: { facts?: string[]; without_fact?: string }) => {
      needFacts(at, x.facts);
      const has = list(x.facts).length > 0;
      if (x.without_fact !== undefined && !(WITHOUT_FACT as readonly string[]).includes(x.without_fact)) error(`${at}: without_fact "${x.without_fact}" is not one of ${WITHOUT_FACT.join(", ")}`);
      else if (!has && x.without_fact === undefined) error(`${at} names no facts and no "without_fact" (${WITHOUT_FACT.join(", ")}): the script could not tell it`);
    };
    if (s.clock) needFacts("the clock", s.clock.facts);
    if (s.archetype === "countdown" && !s.clock?.what) warn("is a countdown without a clock: say what runs out, and the facts it rests on");
    for (const a of list(s.arcs)) if (arcs && !arcs.has(a)) error(`names arc "${a}", which the series plan does not have`);

    const parts = new Set((e?.parts ?? []).map((x) => x.id));
    const ids = new Set<string>();
    for (const b of s.blocks ?? []) {
      const at = `block ${b.id}`;
      if (typeof b.id !== "string" || !b.id) error("has a block without an id");
      else if (ids.has(b.id)) error(`uses the block id "${b.id}" twice; the owner's comments attach to it`);
      else ids.add(b.id);
      if (b.part !== undefined && e?.parts && !parts.has(b.part)) error(`${at} names part "${b.part}", which episode ${id} does not have`);
      const chain = b.chain ?? [];
      const named = new Set<string>();
      for (const [i, l] of chain.entries()) {
        const la = `${at} link ${i + 1}`;
        if (!(LINKS as readonly string[]).includes(l.link)) error(`${la}: "${String(l.link)}" is not one of ${LINKS.join(", ")}`);
        else if (i === 0 && l.link !== "start" && l.link !== "meanwhile") warn(`${la} opens the block with "${l.link}"; a block opens with "start" or "meanwhile"`);
        else if (i > 0 && l.link === "start") error(`${la} is a second "start": say how it follows, with ${LINKS.slice(1).join(", ")}`);
        if (!l.what) error(`${la} does not say what happens`);
        grounded(la, l);
        for (const f of list(l.facts)) named.add(f);
      }
      if (!chain.some((l) => l.link === "but" || l.link === "therefore")) warn(`${at} has no "but" and no "therefore": it lists what happened instead of telling why`);
      if (!b.hook?.what) warn(`${at} ends on no hook: say the danger or the question it leaves open`);
      else {
        grounded(`${at} hook`, b.hook);
        for (const f of list(b.hook.facts)) named.add(f);
      }
      needFacts(`${at} disputed`, b.disputed?.facts);
      // A disputed fact is told as disputed (evidence rules): the block says how, and names the fact.
      const told = new Set(list(b.disputed?.facts));
      for (const f of named) {
        if (!facts.has(f)) continue;
        const fact = p.read<Fact>("facts", f);
        const rivals = fact ? openRivals(fact) : [];
        if (rivals.length && !(b.disputed?.how && told.has(f))) warn(`${at} uses the disputed fact "${f}" (rival: ${rivals.join(", ")}) and does not say in "disputed" how the disagreement is told`);
      }
    }
    for (const [i, k] of (s.viewer_knows ?? []).entries()) {
      needFacts(`viewer_knows ${i + 1}`, k.facts);
      if (k.until !== undefined && !ids.has(k.until)) error(`viewer_knows ${i + 1} lasts until block "${k.until}", which the sheet does not have`);
    }
    // What waits for a first yes is no fault: `status` lists it. A story that is no longer the one he said yes to is.
    if (e && s.approved && e.status !== "locked" && e.status !== "published" && storyState(s, typeof e.script === "string" ? e.script : undefined) === "changed")
      warn(`the owner said yes to version ${s.approved.version}${s.approved.script ? ` with the script "${s.approved.script}"` : ""}; the sheet is at version ${s.version}${e.script ? `, the script is "${e.script}"` : ""}, and needs his yes again`);
  }
  // Two episodes in a row told the same way.
  const byNumber = new Map([...episodes].map(([id, e]) => [e.number, id]));
  for (const [id, s] of sheets) {
    const e = episodes.get(id);
    const before = e ? sheets.get(byNumber.get(e.number - 1) ?? "") : undefined;
    if (before && before.archetype === s.archetype) out.push({ level: "warning", where: `beatsheets/${id}`, text: `is a "${s.archetype}", as the episode before it: vary the shape` });
  }
  return out;
}
