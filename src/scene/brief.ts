/**
 * The visual brief, the storyboard of one script (content/briefs/ID.json, docs/features/storyboard-and-elements/formats.md#briefs-contentbriefsidjson):
 * a header for the episode's look and a card per beat. Each card records the beat it was drawn from, so the page can
 * say when the script moved on.
 */
import { createHash } from "node:crypto";
import { ELEMENTS } from "./elements.ts";
import { SIDES } from "./settings.ts";
import type { Placement } from "./placement.ts";

export interface BriefSource {
  element: string;
  /** `fact`: rests on the facts named; `reckoned`: worked out by the studio from facts, said on screen; `assumed`: a time or light no fact gives; `invented`: for the picture only. */
  tag: "fact" | "reckoned" | "assumed" | "invented";
  facts?: string[];
  why?: string;
}
export interface BriefBeat {
  id: string;
  made_from: string;
  stage: string;
  /** The second of the scene drawn for the card. */
  still?: number;
  /** The scene the card's still is drawn from when not the brief's own (a beat told on another stage, v8). */
  scene?: string;
  /** A second picture for a beat that cuts to another stage: a second of another scene of the same script (v3). */
  also?: { scene: string; still: number; why: string };
  camera: { start: string; end: string; why: string };
  happens: string;
  layers: string[];
  /** The old free-text list of signs (storyboards v1 and v2); a cast list replaces it (#185). */
  units?: string[];
  /** What is on screen in this beat, one entry per thing, each an element of the catalogue (#185). */
  cast?: CastEntry[];
  /** The owner ticked the cast as right; the hash of the cast list then, so a change to it asks again. */
  cast_approved?: { hash: string; at: string };
  time: { light: string; hour: string; sure: "fact" | "assumed"; facts?: string[]; why?: string };
  effects: string[];
  words: string[];
  sound?: string;
  sources: BriefSource[];
  /** The version whose drawing this card last changed in (#158); the page shows "changed in vN" and the earlier still. */
  changed_in?: number;
  /** The owner said "keep it": the next versions leave the card as it is unless its beat changes. */
  kept?: boolean;
}
/** One thing on screen in a beat: what it is (an element), whose, how many, which body, what it does, where, and what it rests on. */
export interface CastEntry {
  id: string;
  element: string;
  side?: string;
  /** How many are drawn; for a counter (`one-body`) always 1: two bodies are two entries. Default 1. */
  count?: number;
  /** The body it stands for: an entity in content/entities/ or a name the sources give. */
  for?: string;
  params?: Record<string, number | string>;
  /** What it does in this beat: verbs of its element. Empty: it stands there. */
  do: string[];
  /** Where, in words: a named place, a bank, a relation to another entry ("downstream of boote"). The code turns it into coordinates later (#178). */
  where: string;
  /** The same place in words the code reads (#187): an anchor and relations, resolved on the stage by `npm run place`. */
  place?: Placement;
  facts?: string[];
  /** Without facts: `reckoned`, `assumed` or `invented`, and why. */
  tag?: "reckoned" | "assumed" | "invented";
  why?: string;
}
/** The proposed counter rule (docs/features/storyboard-and-elements/formats.md#cast-lists): at most this many counters on screen in a beat. */
export const MAX_COUNTERS = 8;

/** What a cast list was approved as: its entries in order. */
export function castHash(cast: CastEntry[]): string {
  return createHash("sha256").update(JSON.stringify(cast)).digest("hex").slice(0, 12);
}

/**
 * What is wrong with a brief's cast lists (#185): elements not in the catalogue, sides or verbs or params they do not
 * have, a counter counted as more than one body, an entry with neither facts nor a tag and a reason, a beat where
 * nothing does anything. `fact` says whether a fact exists. Warnings: more counters than the rule allows, parked
 * elements, a cast changed since the owner approved it.
 */
export function castProblems(b: Brief, fact: (id: string) => boolean = () => true): { level: "error" | "warning"; text: string }[] {
  const out: { level: "error" | "warning"; text: string }[] = [];
  const err = (text: string) => out.push({ level: "error", text });
  const warn = (text: string) => out.push({ level: "warning", text });
  for (const x of b.beats) {
    if (!x.cast) continue;
    const at = `beat ${x.id}`;
    const ids = new Set<string>();
    let counters = 0;
    for (const c of x.cast) {
      const w = `${at}, ${c.id}`;
      if (ids.has(c.id)) err(`${w}: the id is used twice in the beat`);
      ids.add(c.id);
      const e = ELEMENTS.find((y) => y.id === c.element);
      if (!e) { err(`${w}: no element "${c.element}" in the catalogue (npm run elements)`); continue; }
      if (e.status === "parked") warn(`${w}: "${e.id}" is parked`);
      const sides = e.sides === "any" ? [...SIDES] : e.sides;
      if (c.side === undefined ? sides.length > 1 && e.sides !== "any" : !sides.includes(c.side as never)) err(`${w}: "${e.id}" needs a side of ${sides.join(", ")}${c.side ? `, not "${c.side}"` : ""}`);
      const n = c.count ?? 1;
      if (!Number.isInteger(n) || n < 1) err(`${w}: count ${n} is not a whole number of 1 or more`);
      if (e.count_means === "one-body" && n !== 1) err(`${w}: a counter stands for one body; ${n} bodies are ${n} entries, each with what the sources call it`);
      if (e.family === "counter") counters += n;
      for (const v of c.do ?? []) if (!e.verbs.includes(v)) err(`${w}: "${e.id}" cannot "${v}" (${e.verbs.join(", ")})`);
      if (!Array.isArray(c.do)) err(`${w}: say in "do" what it does (an empty list: it stands there)`);
      for (const [k, v] of Object.entries(c.params ?? {})) {
        const p = e.params.find((y) => y.name === k);
        if (!p) err(`${w}: "${e.id}" has no param "${k}"${e.params.length ? ` (${e.params.map((y) => y.name).join(", ")})` : ""}`);
        else if (p.range && (typeof v !== "number" || v < p.range[0] || v > p.range[1])) err(`${w}: ${k} ${v} is outside ${p.range[0]}–${p.range[1]}`);
        else if (p.values && !p.values.includes(String(v))) err(`${w}: ${k} "${v}" is not one of ${p.values.join(", ")}`);
      }
      if (!c.where?.trim()) err(`${w}: say in "where" where it is, in words`);
      if (c.place) {
        if (!c.place.at?.trim()) err(`${w}: a placement needs an anchor ("at")`);
        if (c.place.side && !["east-bank", "west-bank", "on-water", "at-sea"].includes(c.place.side)) err(`${w}: no side "${c.place.side}" (east-bank, west-bank, on-water, at-sea)`);
        if (c.place.shift && !c.place.shift.why?.trim()) err(`${w}: a shift in metres needs a reason`);
        if (c.place.line && (!Number.isInteger(c.place.line.n) || c.place.line.n < 1 || !(c.place.line.spacing_m > 0))) err(`${w}: a line needs a whole n and a spacing in metres`);
      }
      if (c.facts?.length) for (const f of c.facts) { if (!fact(f)) err(`${w}: no fact "${f}"`); }
      else if (!c.tag || !["reckoned", "assumed", "invented"].includes(c.tag) || !c.why?.trim()) err(`${w}: name the facts it rests on, or tag it reckoned, assumed or invented and say why`);
    }
    if (x.cast.length && !x.cast.some((c) => c.do?.length)) err(`${at}: nothing in the cast does anything; a beat needs something visible that happens`);
    if (counters > MAX_COUNTERS) warn(`${at}: ${counters} counters on screen, more than ${MAX_COUNTERS} (the counter rule, a proposal)`);
    if (x.cast_approved && x.cast_approved.hash !== castHash(x.cast)) warn(`${at}: the cast changed since the owner approved it on ${x.cast_approved.at.slice(0, 10)}`);
  }
  return out;
}

/** How a version answers one of the owner's storyboard comments (by the page's comment id). */
export interface BriefReply {
  comment: string;
  state: "answered" | "declined" | "open";
  /** Required for `declined`: why the designer did not follow it. */
  why?: string;
}
/** How a storyboard answers one open idea of the series plan for its episode (#844). */
export interface BriefIdea {
  /** The idea's id in `ideas` of content/series/plan.json. */
  id: string;
  state: "used" | "declined";
  /** Required for `used`: the cards that show it. */
  beats?: string[];
  /** Required for `declined`: why not, in a sentence the owner reads. */
  why?: string;
}
/** An idea of the series plan, as far as a storyboard needs it. */
export interface PlanIdea { id: string; what?: string; episodes?: string[]; state?: string; issue?: number }
export interface Brief {
  format: 1;
  script: string;
  episode: string;
  version: number;
  fidelity: "board" | "animatic" | "film";
  scene?: string;
  /** Per version: what changed, the issues it answers, and the owner's comments it answers one by one (#158). */
  changes: { version: number; what: string; answers: number[]; replies?: BriefReply[] }[];
  approved: { version: number; at: string } | null;
  /** An answer to every open idea for the episode. */
  ideas?: BriefIdea[];
  header: { stages: { stage: string; beats: string; why: string }[]; theme: string; light: string; counters: string; standards: string; effects: string; needs: string[]; open: string[] };
  beats: BriefBeat[];
}

/** The ideas a storyboard of this episode has to answer: those that name it and are `open` (or have no state). */
export function openIdeas(ideas: PlanIdea[] | undefined, episode: string): PlanIdea[] {
  return (ideas ?? []).filter((x) => (x.episodes ?? []).includes(episode) && (x.state ?? "open") === "open");
}

/**
 * What is wrong with a brief's answers to the open ideas (#844). A version the owner said yes to is left alone: an idea
 * that comes later is answered by the next version.
 */
export function ideaProblems(b: Brief, ideas: PlanIdea[] | undefined): string[] {
  if (b.approved?.version === b.version) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  const beats = new Set(b.beats.map((x) => x.id));
  for (const a of b.ideas ?? []) {
    const at = `idea ${a.id}`;
    if (seen.has(a.id)) out.push(`${at}: is answered twice`);
    seen.add(a.id);
    if (!(ideas ?? []).some((x) => x.id === a.id)) out.push(`${at}: is not in the series plan`);
    if (a.state === "used") {
      if (!a.beats?.length) out.push(`${at}: is used without naming the cards that show it ("beats")`);
      for (const x of a.beats ?? []) if (!beats.has(x)) out.push(`${at}: names card "${x}", which this storyboard does not have`);
    } else if (a.state === "declined") {
      if (!a.why?.trim()) out.push(`${at}: is declined without saying why`);
    } else out.push(`${at}: has the state "${a.state}" (used or declined)`);
  }
  for (const x of openIdeas(ideas, b.episode))
    if (!seen.has(x.id)) out.push(`leaves the open idea ${x.id}${x.issue ? ` (#${x.issue})` : ""} unanswered: use it on a card, or say why not, in "ideas" (npm run storyboard -- ideas ${b.episode})`);
  return out;
}

/** What a card was drawn from: the beat's words, what it should show and what it rests on. */
export function beatHash(b: { text: string; see?: string; facts?: string[]; without_fact?: string }): string {
  return createHash("sha256").update(JSON.stringify([b.text, b.see ?? null, b.facts ?? [], b.without_fact ?? null])).digest("hex").slice(0, 12);
}

/** What is wrong with a brief's answers to the owner (#158): a decline without a reason, a reply to an unknown state. */
export function replyProblems(b: Brief): string[] {
  const out: string[] = [];
  for (const c of b.changes) if (!Array.isArray(c.answers)) out.push(`v${c.version}: a change lists the issues it answers in "answers" ([] for none); the page cannot draw it without`);
  for (const c of b.changes)
    for (const r of c.replies ?? []) {
      if (!["answered", "declined", "open"].includes(r.state)) out.push(`v${c.version}: comment ${r.comment} has the state "${r.state}" (answered, declined or open)`);
      if (r.state === "declined" && !r.why?.trim()) out.push(`v${c.version}: comment ${r.comment} is declined without saying why`);
    }
  for (const x of b.beats) if (x.changed_in !== undefined && (x.changed_in < 1 || x.changed_in > b.version)) out.push(`beat ${x.id}: changed_in ${x.changed_in} is not a version of this brief`);
  return out;
}
