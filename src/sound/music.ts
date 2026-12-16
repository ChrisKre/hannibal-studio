/**
 * Music per part (#325): a script's music is cut at its episode's parts, two or three tracks of the catalogue proposed
 * for each part as takes, and the owner's pick recorded on the episode.
 *
 * - `content/music/SCRIPT.json` is the agent's proposal: `sections`, each `{ part, from, mood, takes, mark? }`. A section
 *   starts at the beat `from` and lasts until the next one. The first section of a part starts the part; any further
 *   section of the same part is a **marked beat** where the music may change inside the part, and says why in `mark`.
 *   Music changes nowhere else. `mood` is the part's mood in words, from the series brief and the episode's tone;
 *   `takes` are music sounds of the catalogue (content/sounds/, kind `music`), the best first.
 * - Take A plays every section's first track, take B the second, take C the third (the last a section has, where it
 *   has fewer), so the owner hears the takes side by side at the same second.
 * - The owner's picks are on the episode (`content/episodes/ID.json`, `music.picks`: `{ section, sound, at, why? }`,
 *   the last per section wins). Without a take asked for, each section plays its pick, else its first track.
 *
 * Between sections the tracks cross-fade over FADE seconds; a section longer than its track loops it with a crossfade
 * (src/sound/render.ts `fitCue`); the music ducks under every sentence of the voice and comes up in the pauses
 * (src/sound/render.ts `duckCurve`).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type BeatTime, timeOf } from "../scene/model.ts";
import type { Sound } from "./catalogue.ts";

/** Seconds the music takes to cross from one section's track to the next, and to fade in at the start and out at the end. */
export const FADE = 2;
export const TAKE_IDS = ["a", "b", "c"] as const;

export interface MusicSection {
  /** The episode's part (content/episodes/ID.json `parts[].id`). */
  part: string;
  /** The beat of the script where the section starts. */
  from: string;
  /** Why the music changes here, inside the part: only a section that does not start its part has one. */
  mark?: string;
  mood: string;
  /** Music sounds of the catalogue, the best first: two or three. */
  takes: string[];
}
export interface MusicFile {
  format: 1;
  script: string;
  episode: string;
  /** How the moods were chosen, in a line or two (the series brief, the episode's tone). */
  why: string;
  sections: MusicSection[];
}
export interface MusicPick {
  section: string;
  sound: string;
  at: string;
  why?: string;
}

export const musicPath = (root: string, script: string) => join(root, "content", "music", `${script}.json`);
export function readMusic(root: string, script: string): MusicFile | undefined {
  const f = musicPath(root, script);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as MusicFile) : undefined;
}
/** A section's id: its part, or `part@beat` for a marked beat inside the part. */
export const sectionId = (s: MusicSection) => (s.mark ? `${s.part}@${s.from}` : s.part);

const episodeFile = (root: string, episode: string) => join(root, "content", "episodes", `${episode}.json`);
/** The owner's picks on the episode, the last per section. */
export function musicPicks(root: string, episode: string): Map<string, MusicPick> {
  const f = episodeFile(root, episode);
  const picks = existsSync(f) ? ((JSON.parse(readFileSync(f, "utf8")) as { music?: { picks?: MusicPick[] } }).music?.picks ?? []) : [];
  return new Map([...picks].sort((a, b) => a.at.localeCompare(b.at)).map((p) => [p.section, p]));
}

/** The takes a script's music offers: A, B, C, as many as its richest section has. */
export function takesOf(m: MusicFile): { id: string; label: string; de: string; what: string }[] {
  const n = Math.max(...m.sections.map((s) => s.takes.length));
  return TAKE_IDS.slice(0, n).map((id, i) => ({ id, label: `Take ${id.toUpperCase()}`, de: `Take ${id.toUpperCase()}`, what: m.sections.map((s) => `${sectionId(s)}: ${s.takes[Math.min(i, s.takes.length - 1)]}`).join("; ") }));
}

export interface Played {
  section: string;
  part: string;
  sound: string;
  start: number;
  end: number;
  from: "asked" | "picked" | "first";
}
/** Each section with the track it plays and its seconds: `take` asks for A, B or C; without it (or `picked`), the picks. */
export function sectionsPlayed(m: MusicFile, beats: BeatTime[], seconds: number, take?: string, picks: Map<string, MusicPick> = new Map()): Played[] {
  const k = take === undefined || take === "picked" ? -1 : TAKE_IDS.indexOf(take as (typeof TAKE_IDS)[number]);
  if (take !== undefined && take !== "picked" && k < 0) throw new Error(`no music take "${take}": ${takesOf(m).map((t) => t.id).join(", ")}`);
  const starts = m.sections.map((s) => timeOf(s.from, beats));
  return m.sections.map((s, i) => {
    const pick = picks.get(sectionId(s));
    const sound = k >= 0 ? s.takes[Math.min(k, s.takes.length - 1)]! : (pick?.sound ?? s.takes[0]!);
    return { section: sectionId(s), part: s.part, sound, start: starts[i]!, end: starts[i + 1] ?? seconds, from: k >= 0 ? "asked" : pick ? "picked" : "first" };
  });
}

/**
 * The music as clips: neighbouring sections that play the same track are one clip (the music does not restart), and
 * each clip reaches FADE/2 into its neighbours, so that two tracks cross over FADE seconds at the boundary.
 */
export function musicClips(played: Played[], seconds: number): (Played & { sections: string[]; play: [number, number] })[] {
  const merged: (Played & { sections: string[] })[] = [];
  for (const p of played) {
    const last = merged[merged.length - 1];
    if (last && last.sound === p.sound) {
      last.end = p.end;
      last.sections.push(p.section);
    } else merged.push({ ...p, sections: [p.section] });
  }
  return merged.map((c, i) => ({ ...c, play: [i ? Math.max(0, c.start - FADE / 2) : 0, i < merged.length - 1 ? Math.min(seconds, c.end + FADE / 2) : seconds] as [number, number] }));
}

/**
 * What is wrong with a music file: sections out of order or not on the script's beats, parts not the episode's or out
 * of its order, a marked beat without its why or a part's first section with one, fewer than two or more than three
 * takes, a take not a music sound of the catalogue (or still wanted), a pick on the episode for no section.
 */
export function musicProblems(m: MusicFile, beats: BeatTime[], parts: string[], sounds: Sound[], picks: Map<string, MusicPick> = new Map()): string[] {
  const out: string[] = [];
  const of = new Map(sounds.map((x) => [x.id, x]));
  if (m.format !== 1) out.push('"format" is 1');
  if (!m.why?.trim()) out.push('say in "why" how the moods were chosen (the series brief, the episode\'s tone)');
  if (!m.sections?.length) return [...out, "no sections: a section per part of the episode the script tells"];
  if (m.sections[0]!.from !== beats[0]?.id) out.push(`the first section starts at the script's first beat, "${beats[0]?.id}", not "${m.sections[0]!.from}"`);
  let last = -Infinity, lastPart = -1;
  const seen = new Set<string>();
  for (const s of m.sections) {
    const name = `section ${sectionId(s)}`;
    const b = beats.find((x) => x.id === s.from);
    if (!b) out.push(`${name}: "${s.from}" is not a beat of the script; music changes only on a beat`);
    else if (b.start <= last) out.push(`${name}: starts at or before the section above it`);
    if (b) last = b.start;
    const pi = parts.indexOf(s.part);
    if (pi < 0) out.push(`${name}: "${s.part}" is not a part of episode ${m.episode}`);
    else if (pi < lastPart) out.push(`${name}: the part comes before the part above it in the episode`);
    const first = !seen.has(s.part);
    if (first && s.mark) out.push(`${name}: the first section of a part starts the part; "mark" is for a beat inside it`);
    if (!first && !s.mark?.trim()) out.push(`${name}: the music may change inside part ${s.part} only on a marked beat: say why in "mark"`);
    if (first && pi >= 0 && pi !== lastPart + 1 && lastPart >= 0) out.push(`${name}: a part between ${parts[lastPart]} and ${s.part} has no section`);
    seen.add(s.part);
    if (pi >= 0) lastPart = Math.max(lastPart, pi);
    if (!s.mood?.trim()) out.push(`${name}: needs a "mood" in words`);
    if (!Array.isArray(s.takes) || s.takes.length < 2 || s.takes.length > 3) out.push(`${name}: two or three takes for the owner to pick from`);
    if (new Set(s.takes).size !== s.takes?.length) out.push(`${name}: a track is proposed twice`);
    for (const t of s.takes ?? []) {
      const x = of.get(t);
      if (!x) out.push(`${name}: no sound "${t}" in the catalogue`);
      else if (x.kind !== "music") out.push(`${name}: "${t}" is ${x.kind}, not music`);
      else if (x.status === "wanted" || !x.file) out.push(`${name}: "${t}" is wanted, not taken yet`);
    }
  }
  const ids = new Set(m.sections.map(sectionId));
  for (const [section, p] of picks) {
    if (!ids.has(section)) out.push(`the episode's pick for "${section}" names no section of the music`);
    else if (!m.sections.find((s) => sectionId(s) === section)!.takes.includes(p.sound)) out.push(`the episode's pick for "${section}", ${p.sound}, is not one of its takes`);
  }
  return out;
}

/**
 * Records the owner's pick on the episode: for each section named (every section when none), the track that take
 * plays there. The same pick twice is kept once.
 */
export function recordPick(root: string, m: MusicFile, take: string, sections: string[] = [], why?: string, at = new Date().toISOString()): MusicPick[] {
  const k = TAKE_IDS.indexOf(take as (typeof TAKE_IDS)[number]);
  if (k < 0) throw new Error(`no music take "${take}": ${takesOf(m).map((t) => t.id).join(", ")}`);
  const all = m.sections.map(sectionId);
  for (const s of sections) if (!all.includes(s)) throw new Error(`no section "${s}" in the music of ${m.script}: ${all.join(", ")}`);
  const file = episodeFile(root, m.episode);
  if (!existsSync(file)) throw new Error(`no episode content/episodes/${m.episode}.json`);
  const ep = JSON.parse(readFileSync(file, "utf8")) as { music?: { picks: MusicPick[] } };
  const was = musicPicks(root, m.episode);
  const made: MusicPick[] = [];
  for (const s of m.sections.filter((x) => !sections.length || sections.includes(sectionId(x)))) {
    const sound = s.takes[Math.min(k, s.takes.length - 1)]!;
    if (was.get(sectionId(s))?.sound === sound) continue;
    made.push({ section: sectionId(s), sound, at, ...(why ? { why } : {}) });
  }
  if (made.length) {
    ep.music = { picks: [...(ep.music?.picks ?? []), ...made] };
    writeFileSync(file, JSON.stringify(ep, null, 2) + "\n");
  }
  return made;
}
