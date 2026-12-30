/**
 * The finished film's clock (#327): a script's film with the episode's cards placed between its beats, and what follows
 * from that clock: chapters, subtitles, the description. Pure TypeScript, no browser and no Node.
 *
 * A card is a **gap** in the script's clock: everything after it comes that much later. Picture and sound both use the
 * gaps, so they stay together; the music plays on under a card, voice and sounds wait until it is over.
 */
import type { Card } from "../scene/cards.ts";
import { type Chunk, chunksOf, frameCount, type Shot } from "./cut.ts";

/** A stretch put into the script's clock at second `at`, `seconds` long. */
export interface Gap {
  at: number;
  seconds: number;
  /** The music of the part before plays on under it, and the next part's begins after it; otherwise the next part's begins with it. */
  carries?: boolean;
}
export interface Placed extends Gap {
  card: Card;
}
/** What the timeline needs of an episode's part, with the second of the script it starts at; null: the script does not tell it. */
export interface PartStart {
  id: string;
  title: string;
  block?: string;
  at: number | null;
}

const EPS = 1e-6;
/** How much later second `t` of the script comes in the film. A gap exactly at `t` lies after it, unless `with` it. */
export const later = (gaps: readonly Gap[], t: number, withGap = false): number =>
  gaps.reduce((s, g) => ((withGap ? g.at <= t + EPS : g.at < t - EPS) ? s + g.seconds : s), 0);

/**
 * Where the cards go: the intro before the part that says the title (after the cold open), a chapter card before each
 * part the script tells, the end screen after the last beat. The title card only where no beat says the title: a script
 * that does brings its own picture for it.
 */
export function placeCards(cards: Card[], parts: PartStart[], seconds: number): Placed[] {
  const title = parts.find((p) => p.block === "title" && p.at !== null);
  const opening = title?.at ?? parts.find((p) => p.block !== "cold-open" && p.at !== null)?.at ?? 0;
  const out: Placed[] = [];
  for (const card of cards) {
    const at = card.kind === "intro" ? opening : card.kind === "title" ? (title ? null : opening) : card.kind === "end" ? seconds : parts.find((p) => card.id === `chapter-${p.id}`)?.at ?? null;
    // A chapter card is short and many tracks begin softly: it would be silent. The intro is long enough for its own.
    if (at !== null) out.push({ at, seconds: card.seconds, card, ...(card.kind === "chapter" && !out.some((p) => p.at === at) ? { carries: true } : {}) });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** A run of frames of the finished film: of a scene, on the script's clock, or of a card, on its own. */
export type MasterJob = Chunk | { index: number; card: Card; first: number; count: number };
/** The film's frames in order: the script's, cut open at every card. */
export function masterJobs(shots: Shot[], placed: Placed[], fps: number, chunk: number): MasterJob[] {
  const end = frameCount(shots[shots.length - 1]!.to, fps);
  const out: MasterJob[] = [];
  let at = 0;
  const scenes = (to: number) => {
    if (to > at) out.push(...chunksOf(shots, fps, chunk, at, to));
    at = to;
  };
  for (const p of placed) {
    // The first frame at or after the card's second is the first one after the card.
    scenes(Math.min(end, frameCount(p.at, fps)));
    const n = frameCount(p.seconds, fps);
    for (let first = 0; first < n; first += chunk) out.push({ index: 0, card: p.card, first, count: Math.min(chunk, n - first) });
  }
  scenes(end);
  return out.map((j, index) => ({ ...j, index }));
}

// ── Chapters ─────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Chapter {
  at: number;
  title: string;
}
/** YouTube's rules for chapters (support.google.com/youtube/answer/9884579, read 30 Dec 2026): the first at 00:00, at least three, each at least 10 s. */
export const CHAPTERS = { least: 3, seconds: 10 } as const;

/** A chapter per part the script tells, from its card on. The title is no chapter; the first one begins at 0. */
export function chaptersOf(parts: PartStart[], gaps: readonly Gap[]): Chapter[] {
  const told = parts.filter((p) => p.at !== null && p.block !== "title").map((p) => ({ at: Math.floor(p.at! + later(gaps, p.at!) + EPS), title: p.title }));
  return told.map((c, i) => (i ? c : { ...c, at: 0 }));
}
/** Why YouTube would not show these chapters; [] when it would. */
export function chapterProblems(chapters: Chapter[], seconds: number): string[] {
  const out = chapters.length < CHAPTERS.least ? [`${chapters.length} chapters; YouTube shows them from ${CHAPTERS.least} on`] : [];
  chapters.forEach((c, i) => {
    const long = (chapters[i + 1]?.at ?? seconds) - c.at;
    if (long < CHAPTERS.seconds) out.push(`chapter "${c.title}" lasts ${long.toFixed(0)} s; YouTube asks for ${CHAPTERS.seconds}`);
  });
  return out;
}
const two = (n: number) => String(n).padStart(2, "0");
/** 00:00, and 1:00:00 from an hour on. */
export const stamp = (t: number) => (t >= 3600 ? `${Math.floor(t / 3600)}:` : "") + `${two(Math.floor(t / 60) % 60)}:${two(Math.floor(t) % 60)}`;

// ── Subtitles ────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Cue {
  from: number;
  to: number;
  text: string;
}
/** At most two lines of 42 characters, and shown a little longer than spoken where there is room. */
export const SUBTITLE = { line: 42, lines: 2, linger: 0.5, gap: 0.05 } as const;

/** The space nearest the middle, one after a comma or a colon preferred; -1 without a space. */
function middle(s: string): number {
  let best = -1, cost = Infinity;
  for (let i = s.indexOf(" "); i >= 0; i = s.indexOf(" ", i + 1)) {
    const c = Math.abs(i - s.length / 2) - (/[,;:]/.test(s[i - 1] ?? "") ? s.length / 5 : 0);
    if (c < cost) [best, cost] = [i, c];
  }
  return best;
}
/** Words filled into lines of at most 42 characters; two lines are broken near their middle where both fit. */
function linesOf(s: string): string[] {
  if (s.length <= SUBTITLE.line) return [s];
  const m = middle(s);
  if (m > 0 && m <= SUBTITLE.line && s.length - m - 1 <= SUBTITLE.line) return [s.slice(0, m), s.slice(m + 1)];
  const out: string[] = [];
  for (const w of s.split(" ")) {
    const last = out[out.length - 1];
    if (last !== undefined && last.length + 1 + w.length <= SUBTITLE.line) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  return out;
}
function pieces(s: string): string[] {
  const m = middle(s);
  return linesOf(s).length <= SUBTITLE.lines || m < 0 ? [s] : [...pieces(s.slice(0, m)), ...pieces(s.slice(m + 1))];
}

/** Subtitles from the sentences as they are heard: a long one in several, each as long as its share of the letters. */
export function subtitles(said: Cue[]): Cue[] {
  const cues = said.flatMap((s) => {
    const parts = pieces(s.text.trim().replace(/\s+/g, " "));
    const all = parts.reduce((n, p) => n + p.length, 0);
    let done = 0;
    return parts.map((p): Cue => {
      const from = s.from + ((s.to - s.from) * done) / all;
      done += p.length;
      return { from, to: s.from + ((s.to - s.from) * done) / all, text: linesOf(p).join("\n") };
    });
  });
  return cues.map((c, i) => ({ ...c, to: Math.max(c.from + SUBTITLE.gap, Math.min(c.to + SUBTITLE.linger, (cues[i + 1]?.from ?? Infinity) - SUBTITLE.gap)) }));
}
const srtTime = (t: number) => {
  const ms = Math.round(t * 1000);
  return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, "0")}`;
};
export const srt = (cues: Cue[]): string => cues.map((c, i) => `${i + 1}\n${srtTime(c.from)} --> ${srtTime(c.to)}\n${c.text}\n`).join("\n");

// ── The description ──────────────────────────────────────────────────────────────────────────────────────────────

/** YouTube's limit for a description, in characters. */
export const DESCRIPTION_MAX = 5000;
/** The text under the video: the episode's question, the sources, the chapters, the credits the licences ask for. */
export function description(d: { question: string; sources?: string; chapters: Chapter[]; credits: string[] }): string {
  const blocks = [d.question, d.sources ?? "", d.chapters.length ? ["Kapitel", ...d.chapters.map((c) => `${stamp(c.at)} ${c.title}`)].join("\n") : "", d.credits.length ? ["Musik, Klänge und Kartendaten", ...d.credits].join("\n") : ""];
  return `${blocks.filter(Boolean).join("\n\n")}\n`;
}
