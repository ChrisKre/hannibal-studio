/**
 * The nightly proposals (#124, decided by the owner on 7 December 2026 on #121): one proposal for every episode that new
 * facts have not reached (#123), made by a run of its own right after the nightly Read run (docs/routines.md, Propose).
 *
 *   outline, loose   its events and gaps updated; merges itself when only `events`, `gaps` and `seen` change (size rule)
 *   outline, firm    the same, but waits for the owner: the episode in production and the next three are firm
 *   draft, review    a new or changed beat, judged by the fact-checker; waits for the owner
 *   locked, published a correction warning; the files are not changed
 *
 * Events that no episode tells are listed too, so that a new event from Read finds its episode.
 * This file only lists the work. The run writes the proposals; the size rule decides what merges itself.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Fact, Issue, Project } from "./content.ts";
import { type Event, eventFacts } from "./context.ts";
import { checkEpisode, type Episode } from "./episodes.ts";
import { type Stale, staleness } from "./outline.ts";
import { FIRM_AFTER } from "./size.ts";

export const PRODUCTION = join("content", "production.json");

/** `content/production.json`: the episode in production. It and the next three by number are firm (owner's file). */
export interface Production {
  episode: string;
}

export function readProduction(root: string): Production | undefined {
  const f = join(root, PRODUCTION);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Production) : undefined;
}

/** The firm episode numbers, or undefined when no episode is in production (then every episode counts as firm). */
export function firmRange(p: Project): { from: number; to: number; episode: string } | undefined {
  let prod: Production | undefined;
  try {
    prod = readProduction(p.root);
  } catch {
    return undefined;
  }
  const n = typeof prod?.episode === "string" ? p.read<Episode>("episodes", prod.episode)?.number : undefined;
  return prod && Number.isInteger(n) ? { from: n!, to: n! + FIRM_AFTER, episode: prod.episode } : undefined;
}

export interface Proposal {
  episode: string;
  number: number;
  title: string;
  status: string;
  firm: boolean;
  kind: "outline" | "script" | "correction";
  /** Why the owner must see it, or undefined if it merges itself once only events, gaps and seen change. */
  waits?: string;
  stale: Stale[];
  /** The new facts, each with its claim and the episode's events (or their parts) that carry it. */
  facts: { id: string; claim: string; events: string[] }[];
  /** For a locked or published episode: the correction warnings of the check. */
  corrections: string[];
}

export interface Plan {
  production?: string;
  firm?: { from: number; to: number };
  proposals: Proposal[];
  /** Events that no episode tells, directly or as part of one of its events. */
  homeless: { event: string; title: string; when?: string }[];
}

/** The events an episode tells, with those that are part of them. */
function eventsWithParts(p: Project, roots: string[]): Set<string> {
  const out = new Set<string>();
  const all = p.ids("events").map((id) => [id, p.read<Event>("events", id)?.part_of] as const);
  const walk = (id: string) => {
    if (out.has(id)) return;
    out.add(id);
    for (const [c, parent] of all) if (parent === id) walk(c);
  };
  roots.forEach(walk);
  return out;
}

const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** Every event that no episode tells. */
export function homelessEvents(p: Project): string[] {
  const told = eventsWithParts(p, p.ids("episodes").flatMap((id) => {
    const e = p.read<Episode>("episodes", id);
    return strings(e?.events) ? e.events : [];
  }));
  return p.ids("events").filter((id) => !told.has(id));
}

/** The work for tonight's run. */
export function proposals(p: Project): Plan {
  const firm = firmRange(p);
  const out: Proposal[] = [];
  for (const id of p.ids("episodes")) {
    const e = p.read<Episode>("episodes", id);
    if (!e) continue;
    const base = { episode: id, number: e.number, title: e.title, status: e.status };
    const isFirm = !firm || (e.number >= firm.from && e.number <= firm.to);
    if (e.status === "locked" || e.status === "published") {
      const corrections = checkEpisode(p, id, e).filter((i) => i.level === "warning" && /correction/.test(i.text)).map((i) => i.text);
      if (corrections.length) out.push({ ...base, firm: isFirm, kind: "correction", waits: "a correction to a locked or published episode is the owner's", stale: [], facts: [], corrections });
      continue;
    }
    const stale = staleness(p, e);
    if (!stale.length) continue;
    const own = strings(e.events) ? e.events : [];
    const added = [...new Set(stale.flatMap((s) => s.added))].sort();
    const facts = added.map((f) => ({
      id: f,
      claim: p.read<Fact>("facts", f)?.claim ?? "",
      events: [...eventsWithParts(p, own)].filter((ev) => {
        const x = p.read<Event>("events", ev);
        return !!x && eventFacts(x).includes(f);
      }),
    }));
    const script = stale.some((s) => s.part === "script");
    const waits =
      script ? "a script beat: judged by the fact-checker, then the owner's"
      : e.status !== "outline" ? `the episode is at ${e.status}`
      : !firm ? `no episode is named in production (${PRODUCTION.replaceAll("\\", "/")}), so every episode counts as firm`
      : isFirm ? `firm: episode ${e.number}, within ${firm.from} to ${firm.to} (${firm.episode} in production and the next ${FIRM_AFTER})`
      : undefined;
    out.push({ ...base, firm: isFirm, kind: script ? "script" : "outline", waits, stale, facts, corrections: [] });
  }
  out.sort((a, b) => a.number - b.number);
  const homeless = homelessEvents(p).map((id) => {
    const ev = p.read<Event>("events", id);
    const d = ev?.when?.date;
    const when = d && typeof d.from === "string" ? `${d.from}${typeof d.to === "string" ? `–${d.to}` : ""}` : undefined;
    return { event: id, title: ev?.title ?? "", ...(when ? { when } : {}) };
  });
  return { ...(firm ? { production: firm.episode, firm: { from: firm.from, to: firm.to } } : {}), proposals: out, homeless };
}

/** The plan as lines for a person or for the run's pull request. */
export function planText(plan: Plan): string[] {
  const lines: string[] = [];
  lines.push(plan.production ? `In production: ${plan.production}; firm: episodes ${plan.firm!.from} to ${plan.firm!.to}.` : `No episode in production (${PRODUCTION.replaceAll("\\", "/")}): every outline change waits for the owner.`);
  if (!plan.proposals.length && !plan.homeless.length) return [...lines, "Nothing to propose: every episode has seen the facts on its events, and every event has an episode."];
  for (const x of plan.proposals) {
    lines.push("");
    lines.push(`${x.number}. ${x.title} (${x.episode}, ${x.status}${x.firm ? ", firm" : ""}): ${x.kind}, ${x.waits ? `waits (${x.waits})` : "merges itself if only events, gaps and seen change"}`);
    for (const s of x.stale) {
      if (s.never) lines.push(`   its ${s.part} records nothing seen yet`);
      if (s.dropped.length) lines.push(`   its ${s.part}: no longer on its events: ${s.dropped.join(", ")}`);
    }
    for (const f of x.facts) lines.push(`   new: ${f.id} (on ${f.events.join(", ") || "?"}): ${f.claim}`);
    for (const c of x.corrections) lines.push(`   correction: ${c}`);
  }
  if (plan.homeless.length) {
    lines.push("");
    lines.push("Events no episode tells (add each to the episode whose span holds it, as a part_of an event there, or say why in the pull request):");
    for (const h of plan.homeless) lines.push(`   ${h.event}${h.when ? ` (${h.when})` : ""}: ${h.title}`);
  }
  return lines;
}

/** `content/production.json` names an episode; an event that no episode tells is a warning (#124). */
export function checkProposals(p: Project): Issue[] {
  const out: Issue[] = [];
  let prod: Production | undefined;
  try {
    prod = readProduction(p.root);
  } catch (e) {
    return [{ level: "error", where: "production", text: `is not valid JSON: ${(e as Error).message}` }];
  }
  if (prod && (typeof prod.episode !== "string" || !p.read<Episode>("episodes", prod.episode)))
    out.push({ level: "error", where: "production", text: `"episode" must name an episode in content/episodes/ (has ${JSON.stringify(prod.episode)})` });
  for (const id of homelessEvents(p))
    out.push({ level: "warning", where: `events/${id}`, text: "no episode tells it, so its facts reach no outline: the nightly proposals add it to an episode's events (npm run proposals)" });
  return out;
}
