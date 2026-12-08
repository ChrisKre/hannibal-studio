/**
 * The visual brief, the storyboard of one script (content/briefs/ID.json, docs/content.md#briefs-contentbriefsidjson):
 * a header for the episode's look and a card per beat. Each card records the beat it was drawn from, so the page can
 * say when the script moved on.
 */
import { createHash } from "node:crypto";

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
  camera: { start: string; end: string; why: string };
  happens: string;
  layers: string[];
  units: string[];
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
/** How a version answers one of the owner's storyboard comments (by the page's comment id). */
export interface BriefReply {
  comment: string;
  state: "answered" | "declined" | "open";
  /** Required for `declined`: why the designer did not follow it. */
  why?: string;
}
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
  header: { stages: { stage: string; beats: string; why: string }[]; theme: string; light: string; counters: string; standards: string; effects: string; needs: string[]; open: string[] };
  beats: BriefBeat[];
}

/** What a card was drawn from: the beat's words, what it should show and what it rests on. */
export function beatHash(b: { text: string; see?: string; facts?: string[]; without_fact?: string }): string {
  return createHash("sha256").update(JSON.stringify([b.text, b.see ?? null, b.facts ?? [], b.without_fact ?? null])).digest("hex").slice(0, 12);
}

/** What is wrong with a brief's answers to the owner (#158): a decline without a reason, a reply to an unknown state. */
export function replyProblems(b: Brief): string[] {
  const out: string[] = [];
  for (const c of b.changes)
    for (const r of c.replies ?? []) {
      if (!["answered", "declined", "open"].includes(r.state)) out.push(`v${c.version}: comment ${r.comment} has the state "${r.state}" (answered, declined or open)`);
      if (r.state === "declined" && !r.why?.trim()) out.push(`v${c.version}: comment ${r.comment} is declined without saying why`);
    }
  for (const x of b.beats) if (x.changed_in !== undefined && (x.changed_in < 1 || x.changed_in > b.version)) out.push(`beat ${x.id}: changed_in ${x.changed_in} is not a version of this brief`);
  return out;
}
