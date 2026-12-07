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
}
export interface Brief {
  format: 1;
  script: string;
  episode: string;
  version: number;
  fidelity: "board" | "animatic" | "film";
  scene?: string;
  changes: { version: number; what: string; answers: number[] }[];
  approved: { version: number; at: string } | null;
  header: { stages: { stage: string; beats: string; why: string }[]; theme: string; light: string; counters: string; standards: string; effects: string; needs: string[]; open: string[] };
  beats: BriefBeat[];
}

/** What a card was drawn from: the beat's words, what it should show and what it rests on. */
export function beatHash(b: { text: string; see?: string; facts?: string[]; without_fact?: string }): string {
  return createHash("sha256").update(JSON.stringify([b.text, b.see ?? null, b.facts ?? [], b.without_fact ?? null])).digest("hex").slice(0, 12);
}
