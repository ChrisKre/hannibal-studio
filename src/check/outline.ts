/**
 * Keeping the outline current (decided 7 December 2026 on #121; built in #122 and #123).
 *
 *   #122  Every fact is named by an event, so that it can reach the episodes that tell the event. A fact that fits
 *         no event says why in `content/unlinked.json`; facts that had no event when this was built are listed there
 *         once, for a backfill.
 *   #123  An episode records the facts on its events when its outline and its script were last looked at
 *         (`seen.outline`, `seen.script`). Facts added to its events since are new to it: the check and the status
 *         name them until a pull request handles them and records the list again (`npm run seen`).
 *
 * New facts never rewrite the story silently: these checks only mark. The proposals come from #124.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Fact, Issue, Project } from "./content.ts";
import { type Entity, entityFactId, type Event, eventFacts } from "./context.ts";

/** `content/unlinked.json`: facts that no event names, and why. */
export interface Unlinked {
  /** Facts without an event when #122 was built. Link each to an event, then take it off. */
  backfill?: string[];
  /** Facts that fit no event, each with the reason in words (before or after the war, about the sources, …). */
  outside?: Record<string, string>;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

export const UNLINKED = join("content", "unlinked.json");

export function readUnlinked(root: string): Unlinked {
  const f = join(root, UNLINKED);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Unlinked) : {};
}

/** Every fact some event names (its facts, and those its place and time are reckoned from). */
function factsOnEvents(p: Project): Set<string> {
  const out = new Set<string>();
  for (const id of p.ids("events")) for (const f of eventFacts(p.read<Event>("events", id) ?? ({} as Event))) out.add(f);
  return out;
}

/** Every fact an entity names: about itself, or behind where it is on today's map. */
function factsOnEntities(p: Project): Set<string> {
  const out = new Set<string>();
  for (const id of p.ids("entities")) {
    const e = p.read<Entity>("entities", id);
    for (const x of Array.isArray(e?.facts) ? e.facts : []) {
      const f = entityFactId(x);
      if (f) out.add(f);
    }
    for (const i of Array.isArray(e?.identified_as) ? e.identified_as : []) if (typeof i?.fact === "string") out.add(i.fact);
  }
  return out;
}

/**
 * Facts that neither an event nor an entity names. A fact about a place or a person (where it is, what it was called)
 * belongs to its entity, not to an event, so an entity counts as a home.
 */
export function factsWithoutEvent(p: Project): string[] {
  const named = factsOnEvents(p);
  for (const f of factsOnEntities(p)) named.add(f);
  return p.ids("facts").filter((id) => !named.has(id));
}

/** #122: a warning for each fact without an event that `content/unlinked.json` does not account for. */
export function checkUnlinked(p: Project): Issue[] {
  const out: Issue[] = [];
  const where = "unlinked";
  let u: Unlinked;
  try {
    u = readUnlinked(p.root);
  } catch (e) {
    return [{ level: "error", where, text: `is not valid JSON: ${(e as Error).message}` }];
  }
  if (!isObj(u) || (u.backfill !== undefined && !strings(u.backfill)) || (u.outside !== undefined && (!isObj(u.outside) || !Object.values(u.outside).every((r) => typeof r === "string" && r.trim()))))
    return [{ level: "error", where, text: '"backfill" must be a list of fact ids, "outside" a map from fact id to the reason in words' }];
  const backfill = new Set(u.backfill ?? []);
  const outside = new Map(Object.entries(u.outside ?? {}));
  const without = new Set(factsWithoutEvent(p));
  for (const id of [...backfill, ...outside.keys()]) {
    if (!p.read<Fact>("facts", id)) out.push({ level: "error", where, text: `names "${id}", which is not a fact` });
    else if (!without.has(id)) out.push({ level: "warning", where, text: `"${id}" is named by an event or entity now: take it off the list` });
  }
  for (const id of without) {
    if (backfill.has(id) || outside.has(id)) continue;
    out.push({
      level: "warning",
      where: `facts/${id}`,
      text: `no event names it, so it reaches no episode: add it to the "facts" of the event it tells, write a new event, or say in ${UNLINKED.replaceAll("\\", "/")} ("outside") why it fits none`,
    });
  }
  return out;
}

// ── #123: what an episode has seen ───────────────────────────────────────────────────────────────────────────

/** What the outline and the script were last looked at against: the facts on the episode's events then. */
export interface Seen {
  outline?: string[];
  script?: string[];
}

/**
 * The facts on an episode's events now: every fact each event names, and those of the events that are part of it
 * (the Alps crossing holds its days), sorted.
 */
export function episodeEventFacts(p: Project, events: string[]): string[] {
  const children = new Map<string, string[]>();
  for (const id of p.ids("events")) {
    const parent = p.read<Event>("events", id)?.part_of;
    if (typeof parent === "string") children.set(parent, [...(children.get(parent) ?? []), id]);
  }
  const out = new Set<string>();
  const done = new Set<string>();
  const walk = (id: string) => {
    if (done.has(id)) return;
    done.add(id);
    const e = p.read<Event>("events", id);
    if (e) for (const f of eventFacts(e)) out.add(f);
    for (const c of children.get(id) ?? []) walk(c);
  };
  for (const id of events) walk(id);
  return [...out].sort();
}

export interface Stale {
  part: "outline" | "script";
  /** Facts on its events now that it has not seen. */
  added: string[];
  /** Facts it saw that are no longer on its events. */
  dropped: string[];
  /** It has never recorded what it saw. */
  never: boolean;
}

/**
 * What new facts have not reached an episode's outline and script yet. The script counts only once the episode has
 * one. Locked and published episodes are left to the correction warnings they already have.
 */
export function staleness(p: Project, e: { events?: unknown; script?: unknown; status?: unknown; seen?: unknown }): Stale[] {
  if (e.status === "locked" || e.status === "published") return [];
  const now = episodeEventFacts(p, strings(e.events) ? e.events : []);
  const seen = (isObj(e.seen) ? e.seen : {}) as Record<string, unknown>;
  const parts: Stale["part"][] = typeof e.script === "string" ? ["outline", "script"] : ["outline"];
  const out: Stale[] = [];
  for (const part of parts) {
    const had = strings(seen[part]) ? (seen[part] as string[]) : undefined;
    const before = new Set(had ?? []);
    const added = now.filter((f) => !before.has(f));
    const dropped = (had ?? []).filter((f) => !now.includes(f));
    if (added.length || dropped.length || (!had && now.length)) out.push({ part, added, dropped, never: !had });
  }
  return out;
}

const list = (xs: string[], n = 12) => `${xs.slice(0, n).join(", ")}${xs.length > n ? ` and ${xs.length - n} more` : ""}`;

/** One line about what an outline or a script has not seen, for the check and the status. */
export function staleText(s: Stale): string {
  const parts: string[] = [];
  if (s.added.length) parts.push(`${s.added.length} new fact${s.added.length > 1 ? "s" : ""} on its events (${list(s.added)})`);
  if (s.dropped.length) parts.push(`${s.dropped.length} fact${s.dropped.length > 1 ? "s" : ""} no longer on its events (${list(s.dropped)})`);
  return `its ${s.part} has not seen ${parts.join(" and ")}${s.never ? `: it records nothing seen yet` : ""}`;
}

/** Checks the form of `seen`, and warns about every part of the episode that new facts have not reached. */
export function checkSeen(p: Project, id: string, e: { events?: unknown; script?: unknown; status?: unknown; seen?: unknown }): Issue[] {
  const where = `episodes/${id}`;
  if (e.seen !== undefined && (!isObj(e.seen) || Object.entries(e.seen).some(([k, v]) => !["outline", "script"].includes(k) || !strings(v))))
    return [{ level: "error", where, text: '"seen" holds "outline" and "script", each a list of fact ids' }];
  return staleness(p, e).map((s) => ({
    level: "warning" as const,
    where,
    text: `${staleText(s)}. Once a pull request has handled them: npm run seen -- ${id} ${s.part}`,
  }));
}
