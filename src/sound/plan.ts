/**
 * What a scene sounds like, second by second (#334): the clips of its three tracks, voice, sound and music, laid on the
 * scene's beats. The plan is data; src/sound/render.ts turns it into samples, and the same plan gives the same bytes.
 *
 * Before the real parts exist the plan uses placeholders, and says so on every clip:
 * - **voice**: the studio's German voice per beat (#116) where `renders/voice/SCRIPT/BEAT.wav` exists, otherwise a
 *   placeholder murmur over the beat's spoken stretch (its words at the scene's pace, the pause left silent);
 * - **sound**: the scene's cues (#324, src/sound/cues.ts): the elements' defaults and the hand cues, each from its file
 *   in the sound catalogue (#323); a cue whose sound has no usable file yet plays a placeholder (a clash for a fight);
 * - **music**: one bed over the whole scene from a placeholder take, ducked under every voice clip. Takes from the
 *   music catalogue, cut at part boundaries, come with #325.
 *
 * The mix and its measures (#326, src/sound/mix.ts) and the finished film (src/film/master.ts) grow out of this plan; the preview, the editor and the
 * Episode pages play it already, so what the owner hears while editing is what the master will be made of.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadScene } from "../scene/command.ts";
import { type Scene, words } from "../scene/model.ts";
import { readCorrections } from "../studio/corrections.ts";
import { readSounds, type Sound, soundPath, usable } from "./catalogue.ts";
import { sceneCues } from "./cues.ts";
import { sentencesOf } from "./measure.ts";
import { startsOutOfWords } from "./words.ts";
import { FADE, musicClips, musicPicks, readMusic, sectionsPlayed, takesOf } from "./music.ts";

/** Samples a second: enough for speech and the placeholders, small enough for a phone. */
export const RATE = 24000;
export const TRACKS = ["voice", "sound", "music"] as const;
export type Track = (typeof TRACKS)[number];

/** A placeholder sound, made by code (src/sound/render.ts) from its kind and seed. */
export interface Placeholder {
  kind: "murmur" | "clash" | "music" | "cue";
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
  /** For a sentence of a beat with a pace of its own: its words. */
  text?: string;
  /** A file of the studio's (the real voice, a sound of the catalogue), or a placeholder. */
  source: { file: string; sha: string } | { placeholder: Placeholder };
  /** A sound cue (#324): its sound, the cue ids it stands for, how long it fades in and out, and, for a gesture, why. */
  cue?: { sound: string; ids: string[]; fade: number; from: "element" | "hand"; cause: string; gesture?: string; enters?: boolean; screen?: number };
}
export interface SoundPlan {
  scene: string;
  script: string;
  seconds: number;
  rate: number;
  /** The music take this plan plays, and why that one. */
  take: string;
  take_from: "asked" | "picked for this scene" | "picked most often" | "first" | "picked on the episode";
  /** How far the music drops under the voice, in decibels, and how long the ramp takes. */
  duck: { db: number; ramp: number };
  /** Cues and changes of music moved out of a word into the nearest pause (src/sound/words.ts). */
  moved?: string[];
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

/**
 * The music takes a scene offers: from its script's music (content/music/SCRIPT.json, #325) take A, B, C, and
 * `picked` once the owner has picked on the episode; else the placeholder takes.
 */
export function musicTakes(root: string, script: string): readonly { id: string; label: string; de: string; what: string }[] {
  const m = readMusic(root, script);
  if (!m) return MUSIC_TAKES;
  const picks = musicPicks(root, m.episode);
  return [...(picks.size ? [{ id: "picked", label: "Picked", de: "Gewählt", what: "The owner's pick per part, the first take where none" }] : []), ...takesOf(m)];
}

/** Levels to start from (docs/features/voice-and-sound/): voice on top, music well below, cues between. */
export const LEVELS = { voice: -3, sound: -14, ambience: -24, sting: -12, music: -16, duck: -12, ramp: 0.3 } as const;
/** How long a cue fades in and out: short for a sound, long for a bed of ambience. */
const FADES = { effect: 0.05, sting: 0.02, ambience: 1.5, music: 1 } as const;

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
  const music = readMusic(root, s.file.script);
  const takes = musicTakes(root, s.file.script);
  if (take !== undefined && !takes.some((t) => t.id === take)) throw new Error(`no music take "${take}": ${takes.map((t) => t.id).join(", ")}`);
  const clips: Clip[] = [];
  let realVoice = 0;
  for (const b of s.beats) {
    if (b.sentences) {
      // A beat with a pace of its own (#510): each sentence is a clip at its own second, the rest is the picture's.
      const texts = sentencesOf(b.text);
      let real = 0;
      b.sentences.forEach((from, i) => {
        const f = voiceFile(root, s.file.script, `${b.id}.${i + 1}`);
        const len = existsSync(f) ? wavSeconds(readFileSync(f)) : null;
        if (len !== null) real++;
        const n = words(texts[i] ?? "");
        const [start, long] = [b.start + from, len ?? Math.max(0.2, (n / s.file.timing.words_per_minute) * 60)];
        clips.push({ track: "voice", id: `${b.id}.${i + 1}`, start: Math.round(start * 1000) / 1000, end: Math.round((start + long) * 1000) / 1000, gain: LEVELS.voice, text: texts[i] ?? "", source: len !== null ? { file: f.slice(root.length + 1), sha: sha(f) } : { placeholder: { kind: "murmur", seed: seedOf(`${s.file.script}/${b.id}.${i + 1}/${texts[i]}`), words: n } } });
      });
      if (real === b.sentences.length) realVoice++;
      continue;
    }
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
  const sounds = new Map(readSounds(root).map((x) => [x.id, x]));
  let placeholderCues = 0;
  for (const c of sceneCues(s, (id) => sounds.get(id)?.seconds)) {
    const x: Sound | undefined = sounds.get(c.sound);
    const path = x && usable(x) ? soundPath(root, x) : undefined;
    const real = path !== undefined && existsSync(path);
    if (!real) placeholderCues++;
    const kind = x?.kind ?? "effect";
    const gain = c.gain ?? (kind === "ambience" ? LEVELS.ambience : kind === "sting" ? LEVELS.sting : LEVELS.sound);
    const fade = Math.min(FADES[kind], (c.end - c.start) / 4);
    clips.push({
      track: "sound", id: c.ids.length > 1 ? `${c.sound} (${c.ids.length} cues)` : c.id, start: c.start, end: c.end, gain,
      source: real ? { file: path.startsWith(root + "/") ? path.slice(root.length + 1) : path, sha: (x!.sha256 ?? "").slice(0, 16) } : { placeholder: { kind: c.sound === "fight-clash" ? "clash" : "cue", seed: seedOf(`${name}/${c.id}`) } },
      cue: { sound: c.sound, ids: c.ids, fade, from: c.from, cause: c.cause, ...(x?.gesture ? { gesture: c.why ?? "" } : {}), ...(c.enters ? { enters: true } : {}), ...(c.screen ? { screen: c.screen } : {}) },
    });
  }
  let chosen: { take: string; from: SoundPlan["take_from"] };
  let placeholderMusic = true;
  if (music) {
    // Music per part (#325): each section's track, crossing at the boundaries.
    const picks = musicPicks(root, music.episode);
    const asked = take ?? (picks.size ? "picked" : "a");
    const played = sectionsPlayed(music, s.beats, s.seconds, asked, picks);
    placeholderMusic = false;
    for (const c of musicClips(played, s.seconds)) {
      const x = sounds.get(c.sound);
      const path = x && usable(x) ? soundPath(root, x) : undefined;
      const real = path !== undefined && existsSync(path);
      if (!real) placeholderMusic = true;
      clips.push({
        track: "music", id: `${c.sections.join(" + ")}: ${c.sound}`, start: c.play[0], end: c.play[1], gain: LEVELS.music,
        source: real ? { file: path.startsWith(root + "/") ? path.slice(root.length + 1) : path, sha: (x!.sha256 ?? "").slice(0, 16) } : { placeholder: { kind: "music", seed: seedOf(`music/${c.sound}`), take: "ruhig" } },
        cue: { sound: c.sound, ids: c.sections, fade: FADE, from: "hand", cause: `${c.sections.join(", ")} (${c.from})` },
      });
    }
    chosen = { take: asked, from: take !== undefined ? "asked" : picks.size ? "picked on the episode" : "first" };
  } else {
    chosen = take !== undefined ? { take, from: "asked" as const } : pickedTake(root, name);
    clips.push({ track: "music", id: `take ${chosen.take}`, start: 0, end: s.seconds, gain: LEVELS.music, source: { placeholder: { kind: "music", seed: seedOf(`music/${chosen.take}`), take: chosen.take } } });
  }
  const moved = startsOutOfWords(root, clips, s.seconds, RATE);
  return {
    scene: name, script: s.file.script, seconds: s.seconds, rate: RATE, take: chosen.take, take_from: chosen.from,
    duck: { db: LEVELS.duck, ramp: LEVELS.ramp },
    ...(moved.length ? { moved } : {}),
    placeholders: [...(realVoice < s.beats.length ? ["voice" as const] : []), ...(placeholderCues ? ["sound" as const] : []), ...(placeholderMusic ? ["music" as const] : [])],
    clips,
  };
}

/** The plan of a scene in content/scenes/. */
export const soundPlan = (root: string, name: string, take?: string): SoundPlan => planOf(root, name, loadScene(root, name), take);
