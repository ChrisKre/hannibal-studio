/**
 * What a scene sounds like, second by second (#334): the clips of its three tracks, voice, sound and music, laid on the
 * scene's beats. The plan is data; src/sound/render.ts turns it into samples, and the same plan gives the same bytes.
 *
 * Before the real parts exist the plan uses placeholders, and says so on every clip:
 * - **voice**: the studio's German voice per beat (#116) where `renders/voice/SCRIPT/BEAT.wav` exists, otherwise a
 *   placeholder murmur over the beat's spoken stretch (its words at the scene's pace, the pause left silent);
 * - **sound**: a placeholder clash for every fight, the only cue the scene file names today. Cues of their own come
 *   with #324, the sound catalogue with #323;
 * - **music**: one bed over the whole scene from a placeholder take, ducked under every voice clip. Takes from the
 *   music catalogue, cut at part boundaries, come with #325.
 *
 * The mix and its measures (#326, src/sound/mix.ts) and the release master (#327) grow out of this plan; the preview, the editor and the
 * Episode pages play it already, so what the owner hears while editing is what the master will be made of.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadScene } from "../scene/command.ts";
import { type Scene, timeOf } from "../scene/model.ts";
import { readCorrections } from "../studio/corrections.ts";

/** Samples a second: enough for speech and the placeholders, small enough for a phone. */
export const RATE = 24000;
export const TRACKS = ["voice", "sound", "music"] as const;
export type Track = (typeof TRACKS)[number];

/** A placeholder sound, made by code (src/sound/render.ts) from its kind and seed. */
export interface Placeholder {
  kind: "murmur" | "clash" | "music";
  /** The same seed gives the same samples. */
  seed: number;
  /** For music: the take's id. For a murmur: how many words it says. */
  take?: string;
  words?: number;
}
export interface Clip {
  track: Track;
  /** What it is, for people: the beat, the fight, the take. */
  id: string;
  start: number;
  end: number;
  /** Decibels against full scale before the mix. */
  gain: number;
  /** A file of the studio's (the real voice), or a placeholder. */
  source: { file: string; sha: string } | { placeholder: Placeholder };
}
export interface SoundPlan {
  scene: string;
  script: string;
  seconds: number;
  rate: number;
  /** The music take this plan plays, and why that one. */
  take: string;
  take_from: "asked" | "picked for this scene" | "picked most often" | "first";
  /** How far the music drops under the voice, in decibels, and how long the ramp takes. */
  duck: { db: number; ramp: number };
  /** Which tracks are still placeholders, said wherever the plan is played. */
  placeholders: Track[];
  clips: Clip[];
}

/** The placeholder music takes, until the music catalogue (#325) gives real ones. Three moods to pick between. */
export const MUSIC_TAKES: readonly { id: string; label: string; de: string; what: string }[] = [
  { id: "ruhig", label: "Calm", de: "ruhig", what: "Placeholder: a slow, low chord that breathes" },
  { id: "draengend", label: "Urgent", de: "drängend", what: "Placeholder: the same chord pulsing, with a low drum on every beat" },
  { id: "dunkel", label: "Dark", de: "dunkel", what: "Placeholder: a dark minor drone, slowly beating" },
];

/** Levels to start from (docs/design/finished-film.md, piece 5): voice on top, music well below, cues between. */
export const LEVELS = { voice: -3, sound: -14, music: -16, duck: -12, ramp: 0.3 } as const;

export const voiceFile = (root: string, script: string, beat: string) => join(root, "renders", "voice", script, `${beat}.wav`);

export const seedOf = (s: string) => createHash("sha256").update(s).digest().readUInt32LE(0);
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 16);

/** The length of a PCM WAV file in seconds, from its header; null if it is not one. */
export function wavSeconds(buf: Buffer): number | null {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") return null;
  let at = 12, rate = 0, block = 0;
  while (at + 8 <= buf.length) {
    const id = buf.toString("ascii", at, at + 4), size = buf.readUInt32LE(at + 4);
    if (id === "fmt ") [rate, block] = [buf.readUInt32LE(at + 12), buf.readUInt16LE(at + 20)];
    if (id === "data") return rate && block ? Math.min(size, buf.length - at - 8) / block / rate : null;
    at += 8 + size + (size % 2);
  }
  return null;
}

/**
 * The music take the owner picked (#328): a pick recorded for this scene wins, else the take picked most often on any
 * scene (what he chose before is the default for later episodes), else the first.
 */
export function pickedTake(root: string, scene: string): { take: string; from: SoundPlan["take_from"] } {
  const dir = join(root, "content", "corrections");
  const picks = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => readCorrections(root, f.slice(0, -5)).corrections)
        .filter((c) => c.object === "music" && c.how === "pick").sort((a, b) => a.at.localeCompare(b.at))
    : [];
  const takeOf = (what: string[]) => MUSIC_TAKES.find((t) => what.some((w) => w === `music take ${t.id}`))?.id;
  const mine = picks.filter((c) => c.scene === scene).map((c) => takeOf(c.what)).filter(Boolean);
  if (mine.length) return { take: mine[mine.length - 1]!, from: "picked for this scene" };
  const count = new Map<string, number>();
  for (const c of picks) {
    const t = takeOf(c.what);
    if (t) count.set(t, (count.get(t) ?? 0) + 1);
  }
  const best = [...count].sort((a, b) => b[1] - a[1] || MUSIC_TAKES.findIndex((t) => t.id === a[0]) - MUSIC_TAKES.findIndex((t) => t.id === b[0]))[0];
  return best ? { take: best[0], from: "picked most often" } : { take: MUSIC_TAKES[0]!.id, from: "first" };
}

/** The plan of a scene already loaded. */
export function planOf(root: string, name: string, s: Scene, take?: string): SoundPlan {
  if (take !== undefined && !MUSIC_TAKES.some((t) => t.id === take)) throw new Error(`no music take "${take}": ${MUSIC_TAKES.map((t) => t.id).join(", ")}`);
  const clips: Clip[] = [];
  let realVoice = 0;
  for (const b of s.beats) {
    const f = voiceFile(root, s.file.script, b.id);
    const len = existsSync(f) ? wavSeconds(readFileSync(f)) : null;
    if (len !== null) {
      realVoice++;
      clips.push({ track: "voice", id: b.id, start: b.start, end: Math.round((b.start + len) * 1000) / 1000, gain: LEVELS.voice, source: { file: f.slice(root.length + 1), sha: sha(f) } });
    } else {
      // The spoken stretch: the beat less its pause, at the scene's pace.
      const speak = Math.max(0.2, b.end - b.start - s.file.timing.pause * ((b.end - b.start) / (b.planned || 1)));
      clips.push({ track: "voice", id: b.id, start: b.start, end: Math.round((b.start + speak) * 1000) / 1000, gain: LEVELS.voice, source: { placeholder: { kind: "murmur", seed: seedOf(`${s.file.script}/${b.id}/${b.text}`), words: b.words } } });
    }
  }
  for (const [i, f] of s.file.fights.entries()) {
    const [a, z] = [timeOf(f.from, s.beats), timeOf(f.to, s.beats)];
    if (z > a) clips.push({ track: "sound", id: `fight ${f.a}–${f.b}`, start: a, end: z, gain: LEVELS.sound, source: { placeholder: { kind: "clash", seed: seedOf(`${name}/fight/${i}/${f.a}/${f.b}`) } } });
  }
  const chosen = take !== undefined ? { take, from: "asked" as const } : pickedTake(root, name);
  clips.push({ track: "music", id: `take ${chosen.take}`, start: 0, end: s.seconds, gain: LEVELS.music, source: { placeholder: { kind: "music", seed: seedOf(`music/${chosen.take}`), take: chosen.take } } });
  return {
    scene: name, script: s.file.script, seconds: s.seconds, rate: RATE, take: chosen.take, take_from: chosen.from,
    duck: { db: LEVELS.duck, ramp: LEVELS.ramp },
    placeholders: [...(realVoice < s.beats.length ? ["voice" as const] : []), "sound", "music"],
    clips,
  };
}

/** The plan of a scene in content/scenes/. */
export const soundPlan = (root: string, name: string, take?: string): SoundPlan => planOf(root, name, loadScene(root, name), take);
