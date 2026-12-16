/**
 * No sound starts inside a word (#324, the mix's finding of 16 Dec): a cue or a change of music that would start while
 * the voice is speaking is moved to the nearest pause, before or after the word. The voice is the plan's own (the
 * studio's voice files, or the placeholder murmur), so the cues move again when the voice changes.
 */
import { FRAME, speaking } from "./measure.ts";
import { compressVoice } from "./mix.ts";
import type { Clip } from "./plan.ts";
import { clipSamples } from "./render.ts";

/**
 * How close to speech a start may be, on both sides, in seconds. The mix calls a start mid-word when there is speech in
 * every frame within 0.04 s of it; a start with no speech within 0.03 s sits in a pause between words, with room to spare.
 */
export const CLEAR = 0.03;
/** How far a start may move to find a pause, in seconds. */
export const REACH = 1.5;

/** Where the voice speaks, per FRAME, from the plan's voice clips, heard as the mix hears it (after its narrator's compression). */
export function voiceActivity(root: string, clips: Clip[], seconds: number, rate: number): Uint8Array {
  const voice = new Float32Array(Math.ceil(seconds * rate));
  for (const c of clips.filter((x) => x.track === "voice")) {
    const x = clipSamples(root, c, rate), a = Math.round(c.start * rate);
    for (let i = 0; i < x.length && a + i < voice.length; i++) if (a + i >= 0) voice[a + i]! += x[i]!;
  }
  compressVoice(voice, rate);
  return speaking(voice, rate);
}

/** Whether second `t` has speech within `clear` seconds on either side. */
export function nearSpeech(active: Uint8Array, t: number, clear = CLEAR): boolean {
  const f = Math.round(t / FRAME), m = Math.max(1, Math.round(clear / FRAME));
  for (let g = Math.max(0, f - m); g <= Math.min(active.length - 1, f + m); g++) if (active[g]) return true;
  return false;
}

/**
 * The nearest second to `t` that starts in a pause: `t` itself when no speech is within CLEAR of it, else the
 * closest frame within REACH with no speech within CLEAR; `t` when there is none. `later` looks only after `t` (a sound
 * that comes in with a cut may not start before the picture), and nothing moves to `floor` or before (where its scene
 * comes on screen).
 */
export function outOfWord(active: Uint8Array, t: number, later = false, floor = 0): number {
  if (!nearSpeech(active, t)) return t;
  for (let d = 1; d * FRAME <= REACH; d++)
    for (const s of later ? [t + d * FRAME] : [t - d * FRAME, t + d * FRAME]) if (s > floor && !nearSpeech(active, s)) return Math.round(s * 1000) / 1000;
  return t;
}

/** Moves every sound cue's start, and every change of music, out of the words; says which moved. */
export function startsOutOfWords(root: string, clips: Clip[], seconds: number, rate: number): string[] {
  const firstMusic = clips.find((c) => c.track === "music");
  const movable = clips.filter((c) => (c.track === "sound" || (c.track === "music" && c !== firstMusic)) && c.start > 0);
  if (!movable.length) return [];
  const active = voiceActivity(root, clips, seconds, rate);
  const moved: string[] = [];
  for (const c of movable) {
    const t = outOfWord(active, c.start, c.cue?.enters === true, c.cue?.screen ?? 0);
    if (t === c.start || t >= c.end) continue;
    moved.push(`${c.id}: ${c.start} → ${t} s`);
    c.start = t;
  }
  return moved;
}
