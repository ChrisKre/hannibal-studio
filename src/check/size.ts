/**
 * The size rule: is a pull request small (merges itself when the check passes) or big (waits for the owner)?
 * Decided by the paths and numbers a pull request changes, so that no agent judges its own pull request.
 * CI runs this file from the base branch, never from the pull request, so a pull request cannot loosen it.
 * See docs/lanes.md and docs/decisions.md (6 December 2026).
 *
 * One exception reads the files themselves (decided by the owner on 7 December 2026, #121; built in #124): a change to an
 * episode that is at `outline` in both versions, is not firm, and touches only `events`, `gaps` and `seen` is small.
 * A second one: a beat sheet the owner has not said yes to is small (30 December 2026, #762). His yes comes with its script.
 * Another series' files (series/NAME/) follow the same rules, but for this exception: their episodes always wait.
 * "Firm" is the episode in production (`content/production.json`) and the next three by number, judged on the base.
 */

import { inSeries, lockedObjects } from "./guard.ts";

/** One changed file, as GitHub's "list pull request files" gives it. */
export interface ChangedFile {
  filename: string;
  status: string; // added | removed | modified | renamed | copied | changed | unchanged
  additions: number;
  deletions: number;
  previous_filename?: string;
}

export interface Size {
  size: "small" | "big";
  reasons: string[];
}

/** Paths whose change always needs the owner: binding rules, the guards and checks, what viewers see. */
const BIG_PATHS: [RegExp, string][] = [
  [/^(AGENTS|CLAUDE)\.md$/, "binding rules"],
  [/^docs\/((decisions|evidence|storytelling|vision)\.md$|decisions\/)/, "binding docs"],
  [/^docs\/routines\.md$/, "what the scheduled runs do while nobody watches"],
  [/^\.claude\//, "agents, hooks, skills or settings"],
  [/^\.githooks\//, "git hooks"],
  [/^\.github\//, "CI, templates or workflows"],
  [/^src\/check\//, "the checks and guards"],
  [/^package(-lock)?\.json$/, "commands or dependencies"],
  [/^content\/(scripts|scenes|checks|releases)\//, "what viewers hear and see, or the owner's checks and releases"],
  [/^content\/beatsheets\//, "how an episode is told: the owner said yes to it, or this is his yes"],
  [/^content\/episodes\//, "an episode's status: locked and published are the owner's"],
  [/^content\/production\.json$/, "which episode is in production: the owner's"],
  [/(^|\/)(style|moods)\.ts$/, "the approved map look and moods"],
];

/** More changed lines than this outside content/ and library/ is too large to review well. */
export const MAX_CODE_LINES = 400;
/** More changed facts than this is too large to review well. */
export const MAX_FACTS = 30;

/** Reads a file as it is on the base branch or in the pull request; undefined if it is not there. */
export type ReadFile = (path: string, side: "base" | "head") => string | undefined;

/** What an outline-only change may touch (#121): the events an episode tells, its gaps, and what it has seen (#123). */
export const OUTLINE_ONLY_KEYS = ["events", "gaps", "seen"] as const;
/** The episode in production and this many after it are firm: a change to them needs the owner (#121). */
export const FIRM_AFTER = 3;

const PRODUCTION = "content/production.json";
const EPISODE = /^content\/episodes\/([^/]+)\.json$/;

function json(text: string | undefined): Record<string, unknown> | undefined {
  if (text === undefined) return undefined;
  try {
    const v = JSON.parse(text) as unknown;
    return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/** The numbers of the firm episodes on the base branch, or undefined if no episode is named in production there. */
export function firmNumbers(read: ReadFile): { from: number; to: number; episode: string } | undefined {
  const id = json(read(PRODUCTION, "base"))?.episode;
  if (typeof id !== "string" || !/^[\w-]+$/.test(id)) return undefined;
  const n = json(read(`content/episodes/${id}.json`, "base"))?.number;
  return Number.isInteger(n) ? { from: n as number, to: (n as number) + FIRM_AFTER, episode: id } : undefined;
}

/**
 * Why a change to an episode file is not outline-only, or undefined if it is: modified in place, at `outline` before and
 * after, not firm, and nothing but `events`, `gaps` and `seen` differs.
 */
export function notOutlineOnly(f: ChangedFile, read: ReadFile): string | undefined {
  if (f.status !== "modified") return `${f.status === "added" ? "a new episode" : f.status === "removed" ? "an episode removed" : "an episode renamed"}: the order is the owner's`;
  const before = json(read(f.filename, "base"));
  const after = json(read(f.filename, "head"));
  if (!before || !after) return "could not read both versions";
  if (before.status !== "outline" || after.status !== "outline") return "not at outline in both versions";
  const firm = firmNumbers(read);
  if (!firm) return `no episode is named in production on the base (${PRODUCTION}), so every episode counts as firm`;
  const n = before.number as number;
  if (Number.isInteger(n) && n >= firm.from && n <= firm.to) return `firm: episode ${n}, within ${firm.from} to ${firm.to} (${firm.episode} in production and the next ${FIRM_AFTER})`;
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed = [...keys].filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]) && !(OUTLINE_ONLY_KEYS as readonly string[]).includes(k));
  return changed.length ? `changes ${changed.map((k) => `"${k}"`).join(", ")}, not only events, gaps and seen` : undefined;
}

/** Whether a fact's `ruling` (#83) differs between the base and the pull request; a fact that cannot be read counts. */
export function rulingChanged(f: ChangedFile, read: ReadFile): boolean {
  const ruling = (side: "base" | "head", path: string) => {
    const text = read(path, side);
    if (text === undefined) return "";
    const v = json(text);
    return v ? JSON.stringify(v.ruling ?? null) : "unreadable";
  };
  const before = ruling("base", f.previous_filename ?? f.filename);
  const after = ruling("head", f.filename);
  return before === "unreadable" || after === "unreadable" || (before || "null") !== (after || "null");
}

/** The objects the owner locked on the base that the pull request changes, unlocks or removes. The editing hook does not run in every thread. */
export function lockedChanged(f: ChangedFile, read: ReadFile): string[] {
  const base = json(read(f.previous_filename ?? f.filename, "base"));
  const was = lockedObjects(base);
  const now = lockedObjects(json(read(f.filename, "head")));
  return [...was].filter(([key, value]) => now.get(key) !== value).map(([key]) => key);
}

const SHEET = /^content\/beatsheets\/[^/]+\.json$/;

/** Whether a beat sheet, written or changed in place, carries no yes of the owner before or after (#762): it waits for its script. */
export function sheetWithoutYes(f: ChangedFile, read: ReadFile): boolean {
  if (f.status !== "added" && f.status !== "modified") return false;
  const after = json(read(f.filename, "head"));
  const before = f.status === "added" ? {} : json(read(f.filename, "base"));
  return !!before && !!after && !before.approved && !after.approved;
}

/**
 * `read`, when given, lets an outline-only episode or a beat sheet without the owner's yes be small (see the top of this file).
 * Without it, every change to content/episodes/ and content/beatsheets/ is big.
 */
export function classify(files: ChangedFile[], read?: ReadFile): Size {
  const reasons = new Set<string>();
  let codeLines = 0;
  let facts = 0;
  for (const f of files) {
    const outlineOnly = !!read && EPISODE.test(f.filename) && !f.previous_filename && notOutlineOnly(f, read) === undefined;
    const planOnly = !!read && SHEET.test(inSeries(f.filename)) && sheetWithoutYes(f, read);
    for (const path of [f.filename, f.previous_filename].filter((x): x is string => !!x)) {
      if ((outlineOnly || planOnly) && path === f.filename) continue;
      for (const [re, why] of BIG_PATHS) if (re.test(inSeries(path))) reasons.add(`${path}: ${why}${read && EPISODE.test(path) ? ` (${notOutlineOnly(f, read)})` : ""}`);
    }
    if (read && /^content\/.*\.json$/.test(inSeries(f.previous_filename ?? f.filename)))
      for (const key of lockedChanged(f, read)) reasons.add(`${f.filename}: changes or removes the locked object ${key}, which is the owner's`);
    if (/^content\/facts\//.test(inSeries(f.filename))) {
      facts++;
      if (f.status === "removed") reasons.add(`${f.filename}: a fact is withdrawn`);
      else if (read && rulingChanged(f, read)) reasons.add(`${f.filename}: a ruling between rival facts is the owner's`);
    }
    if (!/^(content|library)\//.test(inSeries(f.filename))) codeLines += f.additions + f.deletions;
  }
  if (codeLines > MAX_CODE_LINES) reasons.add(`${codeLines} changed lines outside content/ and library/ (more than ${MAX_CODE_LINES}): split it`);
  if (facts > MAX_FACTS) reasons.add(`${facts} facts changed (more than ${MAX_FACTS}): split it`);
  return { size: reasons.size ? "big" : "small", reasons: [...reasons] };
}
