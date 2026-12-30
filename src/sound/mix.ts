/**
 * The film's mix and its measures (#326): the sound of a whole script rendered from its scene files, its voice files and
 * its music, by fixed code, then measured as a viewer would hear it and fixed before the owner listens.
 *
 * **Rendering.** The script's scenes are cut as the film cuts them (src/film/cut.ts). Each scene's sound plan
 * (src/sound/plan.ts) is rendered at 48 kHz, and every shot takes its stretch of its scene's stems; at a cut the two
 * scenes cross over 20 ms, so a cut cannot click. The voice runs on the script's clock in every scene, so it is the same
 * on both sides of a cut. The same files give the same samples, and the same WAV bytes, on the same setup.
 *
 * **Fixes made by code** (each written into the report):
 * - a sentence where the music, or the music and the sounds together, sit too close to the voice: that track is
 *   lowered under the sentence until the margin holds (`TARGETS.music_under_voice`, `TARGETS.bed_under_voice`);
 * - loudness: the whole mix is brought to −14 LUFS, and a true-peak limiter holds it below −1 dBTP.
 *
 * **Found, for the agent to fix in the files**: silences nobody planned, clipping, a sound or a change of music that
 * starts mid-word, a voice file clipped where it was made, and loudness or peaks still out of range. The report says
 * which tracks are still placeholders: numbers measured on a placeholder say little about the real part.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { scriptCut } from "../film/film.ts";
import { type Gap, later } from "../film/timeline.ts";
import { loadScene } from "../scene/command.ts";
import type { Scene } from "../scene/model.ts";
import { type Clip, planOf, type SoundPlan, type Track, TRACKS } from "./plan.ts";
import { readSounds } from "./catalogue.ts";
import { FADE } from "./music.ts";
import { REACH } from "./words.ts";
import { readWav, renderStems, type Stems, wav } from "./render.ts";
import {
  clippedRuns, clipping, db, FRAME, gainOf, kEnergy, loudness, midWord, sentencesOf, silences, speaking, spokenLoudness,
  splitSentences, TARGETS, truePeak, truePeaks,
} from "./measure.ts";

/** The master's sample rate. */
export const MIX_RATE = 48000;
/** How long two scenes' sound cross over at a cut, in seconds. */
export const CROSS = 0.02;

/** A clip on the film's clock, with the scene it came from. */
export interface FilmClip extends Clip {
  scene: string;
  /** For voice: the beat's text. */
  text?: string;
}

export interface Sentence {
  beat: string;
  index: number;
  text: string;
  from: number;
  to: number;
  voice: number;
  /** LU the music sits below the voice, as rendered by the plan, and after the fix. */
  music_gap: number;
  bed_gap: number;
  music_gap_before: number;
  bed_gap_before: number;
}

export interface Finding {
  kind: "loudness" | "true-peak" | "music-over-voice" | "bed-over-voice" | "silence" | "clipping" | "mid-word" | "clipped-file" | "no-voice";
  at: number | null;
  what: string;
  /** What to change in the files. */
  fix: string;
}

export interface MixReport {
  script: string;
  from: number;
  to: number;
  seconds: number;
  rate: number;
  /** Mono, played on both channels; measured that way. */
  channels: "mono on both channels";
  wav_sha256: string;
  scenes: { scene: string; take: string; take_from: SoundPlan["take_from"]; shots: string[] }[];
  placeholders: Track[];
  targets: typeof TARGETS;
  loudness: { integrated: number; true_peak: number; true_peak_at: number; gain: number; limited_seconds: number; deepest_limiting: number; before: number };
  sentences: Sentence[];
  silences: [number, number][];
  clipping: { samples: number; first: number | null };
  sounds_per_minute: number;
  /** The sound as it was encoded under a film (AAC, decoded again by ffmpeg): what YouTube receives. */
  encoded?: { file: string; integrated: number; true_peak: number };
  fixed: string[];
  findings: Finding[];
  ok: boolean;
}

export interface Mix {
  samples: Float32Array;
  stems: Stems;
  clips: FilmClip[];
  report: MixReport;
}

const r2 = (v: number) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : v);
const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

/**
 * Brings peaks under `ceiling` (linear, true peak): the gain needed at each sample, reached 5 ms ahead in a straight
 * ramp, let go over 100 ms. Returns the limited samples, how long it took more than 1 dB off, and its deepest cut.
 */
export function limit(x: Float32Array, rate: number, ceiling: number): { y: Float32Array; seconds: number; deepest: number } {
  const tp = truePeaks(x, ceiling / 2);
  const n = x.length;
  const g = new Float32Array(n);
  const attack = Math.max(1, Math.round(rate * 0.005)), release = 1 - Math.exp(-1 / (rate * 0.1));
  for (let i = n - 1, next = 1; i >= 0; i--) {
    const need = tp[i]! > ceiling ? ceiling / tp[i]! : 1;
    next = Math.min(need, next + 1 / attack);
    g[i] = next;
  }
  const y = new Float32Array(n);
  let held = 0, low = 1;
  for (let i = 0, r = 1; i < n; i++) {
    r = Math.min(g[i]!, r + (1 - r) * release);
    if (r < 0.891) held++;
    if (r < low) low = r;
    y[i] = x[i]! * r;
  }
  return { y, seconds: held / rate, deepest: -db(low) };
}

/**
 * Evens out the voice as a narrator's chain does, so the limiter need not: above a threshold 6 dB under the voice's
 * loud frames (the 95th percentile of its 10 ms levels), the level rises a third as fast (3:1), the gain following
 * in 2 ms and letting go over 60 ms; then made up to its own loudness again, so the music sits where the plan put it.
 * Returns the deepest reduction in dB.
 */
export function compressVoice(x: Float32Array, rate: number): number {
  const per = Math.round(rate * FRAME), frames = Math.floor(x.length / per);
  const levels: number[] = [];
  for (let f = 0; f < frames; f++) {
    let e = 0;
    for (let i = f * per; i < (f + 1) * per; i++) e += x[i]! * x[i]!;
    if (e > 0) levels.push(10 * Math.log10(e / per));
  }
  if (!levels.length) return 0;
  levels.sort((a, b) => a - b);
  const threshold = levels[Math.floor(levels.length * 0.95)]! - 6, ratio = 3;
  const attack = 1 - Math.exp(-1 / (rate * 0.002)), release = 1 - Math.exp(-1 / (rate * 0.06)), rms = 1 - Math.exp(-1 / (rate * 0.002));
  const was = loudness(x, rate).integrated;
  let env = 0, gr = 0, deepest = 0;
  for (let i = 0; i < x.length; i++) {
    env += (x[i]! * x[i]! - env) * rms;
    const level = 10 * Math.log10(env + 1e-20);
    const want = level > threshold ? (level - threshold) * (1 - 1 / ratio) : 0;
    gr += (want - gr) * (want > gr ? attack : release);
    if (gr > deepest) deepest = gr;
    x[i]! *= gainOf(-gr);
  }
  const now = loudness(x, rate).integrated;
  if (Number.isFinite(was) && Number.isFinite(now)) for (let i = 0; i < x.length; i++) x[i]! *= gainOf(was - now);
  return deepest;
}

/** Lowers a stem by `decibels` from `from` to `to` seconds, ramped over 0.3 s outside the stretch. */
function lower(x: Float32Array, rate: number, from: number, to: number, decibels: number): void {
  const low = gainOf(-decibels), ramp = Math.round(0.3 * rate);
  const a = Math.round(from * rate), z = Math.round(to * rate);
  for (let i = Math.max(0, a - ramp); i < Math.min(x.length, z + ramp); i++) {
    const edge = i < a ? (a - i) / ramp : i > z ? (i - z) / ramp : 0;
    x[i]! *= low + (1 - low) * edge;
  }
}

/** A sound this close before a card, in seconds, belongs to what follows the card: it was moved out of a word into that pause. */
const LEAD = 0.7;
/**
 * A scene's plan with the film's cards put into its clock (src/film/timeline.ts): under a card there is music, the next
 * part's or, where the card `carries`, still the last part's; ambience runs through; voice and single sounds wait until the card is over.
 */
export function withGaps(plan: SoundPlan, gaps: readonly Gap[], ambience: ReadonlySet<string>): SoundPlan {
  if (!gaps.length) return plan;
  const total = plan.seconds + gaps.reduce((s, g) => s + g.seconds, 0);
  const clips = plan.clips.map((c): Clip => {
    if (c.track === "music") {
      // Two tracks cross over FADE seconds around a part's start, so that second decides for both; it may have been moved out of a word.
      const music = (part: number) => later(gaps.filter((g) => !g.carries), part - REACH) + later(gaps.filter((g) => g.carries), part + REACH);
      return { ...c, start: c.start && c.start + music(c.start + FADE / 2), end: c.end >= plan.seconds - 1e-6 ? total : c.end + music(c.end - FADE / 2) };
    }
    const start = c.start + later(gaps, c.track === "sound" ? c.start + LEAD : c.start, true);
    return { ...c, start, end: c.cue && ambience.has(c.cue.sound) ? Math.max(start + c.end - c.start, c.end + later(gaps, c.end)) : start + c.end - c.start };
  });
  return { ...plan, seconds: total, clips };
}

/** The script's scenes cut into one set of stems on the film's clock, from `from` to `to` seconds; `gaps`: the film's cards. */
export function filmStems(root: string, script: string, from = 0, to?: number, take?: string, gaps: readonly Gap[] = []): { stems: Stems; clips: FilmClip[]; scenes: MixReport["scenes"]; placeholders: Track[]; from: number; to: number } {
  const cut = scriptCut(root, script);
  // A card belongs to the shot that follows it, so that shot's music is heard under it; the end screen to the last shot.
  cut.shots = cut.shots.map((s) => ({ ...s, from: s.from + later(gaps, s.from), to: s.to + later(gaps, s.to, s.to >= cut.seconds - 1e-6) }));
  cut.seconds += later(gaps, cut.seconds, true);
  const ambience = new Set(readSounds(root).filter((x) => x.kind === "ambience").map((x) => x.id));
  const end = Math.min(cut.seconds, to ?? cut.seconds);
  if (!(end > from)) throw new Error(`nothing to mix from ${from} s to ${end} s`);
  const shots = cut.shots.filter((s) => s.to > from && s.from < end);
  const n = Math.round((end - from) * MIX_RATE);
  const stems = Object.fromEntries(TRACKS.map((t) => [t, new Float32Array(n)])) as Stems;
  const rendered = new Map<string, { scene: Scene; plan: SoundPlan; stems: Stems }>();
  const half = Math.round((CROSS / 2) * MIX_RATE);
  const clips: FilmClip[] = [];
  for (const [k, shot] of shots.entries()) {
    if (!rendered.has(shot.scene)) {
      const scene = loadScene(root, shot.scene);
      const plan = { ...withGaps(planOf(root, shot.scene, scene, take), gaps, ambience), rate: MIX_RATE };
      // Only the clips heard while the scene is on screen (a second's margin for the cuts and the ducking ramps).
      const mine = shots.filter((s) => s.scene === shot.scene).map((s) => [Math.max(from, s.from) - 1, Math.min(end, s.to) + 1]);
      const heard = { ...plan, clips: plan.clips.filter((c) => mine.some(([a, z]) => c.end > a! && c.start < z!)) };
      rendered.set(shot.scene, { scene, plan, stems: renderStems(root, heard) });
    }
    const { scene, plan, stems: src } = rendered.get(shot.scene)!;
    // The shot's weight: 1 inside, ramps of CROSS across each inner cut, so neighbours always add up to 1.
    const a = Math.round((Math.max(from, shot.from) - from) * MIX_RATE), z = Math.round((Math.min(end, shot.to) - from) * MIX_RATE);
    const lo = k > 0 ? a - half : a, hi = k < shots.length - 1 ? z + half : z;
    for (let i = Math.max(0, lo); i < Math.min(n, hi); i++) {
      const w = Math.min(1, k > 0 ? (i - lo + 0.5) / (2 * half) : 1, k < shots.length - 1 ? (hi - i - 0.5) / (2 * half) : 1);
      const at = i + Math.round(from * MIX_RATE);
      for (const t of TRACKS) stems[t][i]! += (src[t][at] ?? 0) * w;
    }
    const [sa, sz] = [Math.max(from, shot.from), Math.min(end, shot.to)];
    for (const c of plan.clips) {
      // Voice: the clip belongs to the shot it starts in. Sounds and music: every clip heard in the shot.
      const inShot = c.track === "voice" ? c.start >= sa && c.start < sz : c.end > sa && c.start < sz;
      if (!inShot) continue;
      const text = c.track === "voice" ? c.text ?? scene.beats.find((b) => b.id === c.id)?.text : undefined;
      clips.push({ ...c, scene: shot.scene, start: Math.max(c.start, c.track === "voice" ? c.start : sa) - from, end: Math.min(c.end, c.track === "voice" ? c.end : sz) - from, ...(text ? { text } : {}) });
    }
  }
  const scenes = [...rendered].map(([scene, r]) => ({ scene, take: r.plan.take, take_from: r.plan.take_from, shots: shots.filter((s) => s.scene === scene).map((s) => `${s.from.toFixed(2)}–${s.to.toFixed(2)}`) }));
  const placeholders = TRACKS.filter((t) => [...rendered.values()].some((r) => r.plan.placeholders.includes(t)));
  return { stems, clips: clips.sort((x, y) => x.start - y.start || x.track.localeCompare(y.track)), scenes, placeholders, from, to: end };
}

/** Adds the stems up. */
const sum = (stems: Stems, only: readonly Track[] = TRACKS) => {
  const out = new Float32Array(stems.voice.length);
  for (const t of only) for (let i = 0; i < out.length; i++) out[i]! += stems[t][i]!;
  return out;
};

/** The script's mix, measured, with what code can fix fixed and the rest found. */
export function mix(root: string, script: string, opts: { from?: number; to?: number; take?: string; gaps?: readonly Gap[] } = {}): Mix {
  const { stems, clips, scenes, placeholders, from, to } = filmStems(root, script, opts.from ?? 0, opts.to, opts.take, opts.gaps);
  const rate = MIX_RATE;
  const fixed: string[] = [];
  const findings: Finding[] = [];

  const squeezed = compressVoice(stems.voice, rate);
  if (squeezed > 0) fixed.push(`voice evened out (3:1 above 6 dB under its loud frames), at most ${r2(squeezed)} dB`);
  // Sentences: where the voice speaks, and how far music and sounds sit below it.
  const active = speaking(stems.voice, rate);
  const voiceE = kEnergy(stems.voice, rate);
  const voiceClips = clips.filter((c) => c.track === "voice");
  const spans = voiceClips.flatMap((c) => {
    const texts = sentencesOf(c.text ?? "");
    const parts = splitSentences(active, Math.max(0, c.start), Math.min(to - from, c.end), Math.max(1, texts.length), texts.map((x) => x.length));
    if (!parts.length) findings.push({ kind: "no-voice", at: r2(c.start + from), what: `beat ${c.id}: no speech heard in its clip`, fix: "make the beat's voice again (npm run voice -- beats SCRIPT)" });
    return parts.map(([a, z], i) => ({ beat: c.id, index: i + 1, text: texts.length === parts.length ? texts[i]! : `(${i + 1} of ${parts.length})`, from: a, to: z }));
  });
  const gapsOf = () => {
    const musicE = kEnergy(stems.music, rate), bedE = kEnergy(sum(stems, ["sound", "music"]), rate);
    return spans.map((s) => {
      const v = spokenLoudness(voiceE, active, rate, s.from, s.to);
      return { voice: v, music: v - spokenLoudness(musicE, active, rate, s.from, s.to), bed: v - spokenLoudness(bedE, active, rate, s.from, s.to) };
    });
  };
  // Measured once before, and the fixes made sentence by sentence on the stems.
  const before = gapsOf();
  for (const [i, s] of spans.entries()) {
    const b = before[i]!;
    if (b.music < TARGETS.music_under_voice) {
      const by = Math.ceil((TARGETS.music_under_voice - b.music + 0.5) * 2) / 2;
      lower(stems.music, rate, s.from, s.to, by);
      fixed.push(`${fmt(s.from + from)} ${s.beat} sentence ${s.index}: music ${r2(b.music)} LU under the voice; lowered ${by} dB under the sentence`);
    }
  }
  const bedE1 = kEnergy(sum(stems, ["sound", "music"]), rate);
  for (const s of spans) {
    const v = spokenLoudness(voiceE, active, rate, s.from, s.to);
    const bed = v - spokenLoudness(bedE1, active, rate, s.from, s.to);
    if (bed < TARGETS.bed_under_voice) {
      const by = Math.ceil((TARGETS.bed_under_voice - bed + 0.5) * 2) / 2;
      lower(stems.sound, rate, s.from, s.to, by);
      lower(stems.music, rate, s.from, s.to, by);
      fixed.push(`${fmt(s.from + from)} ${s.beat} sentence ${s.index}: sounds and music ${r2(bed)} LU under the voice; both lowered ${by} dB under the sentence`);
    }
  }
  const after = gapsOf();
  const sentences: Sentence[] = spans.map((s, i) => {
    const g = after[i]!;
    const b = before[i]!;
    if (g.music < TARGETS.music_under_voice - 0.05) findings.push({ kind: "music-over-voice", at: r2(s.from + from), what: `${s.beat} sentence ${s.index}: music only ${r2(g.music)} LU under the voice after the fix`, fix: "lower the music take's gain or pick a quieter take" });
    if (g.bed < TARGETS.bed_under_voice - 0.05) findings.push({ kind: "bed-over-voice", at: r2(s.from + from), what: `${s.beat} sentence ${s.index}: sounds and music only ${r2(g.bed)} LU under the voice after the fix`, fix: "move the cue out of the sentence or lower its gain" });
    return { beat: s.beat, index: s.index, text: s.text, from: r2(s.from + from), to: r2(s.to + from), voice: r2(g.voice), music_gap: r2(g.music), bed_gap: r2(g.bed), music_gap_before: r2(b.music), bed_gap_before: r2(b.bed) };
  });

  // Loudness: to the target, peaks held by the limiter; again until both hold.
  const raw = sum(stems);
  const first = loudness(raw, rate).integrated;
  let gain = Number.isFinite(first) ? TARGETS.lufs - first : 0;
  // The AAC encoder raised the Rhône half's peak by 0.95 dB: the WAV keeps 1.5 dB in hand, and the encoded film is measured.
  let ceiling = TARGETS.true_peak - TARGETS.encoder_margin;
  let out = raw, limited = 0, deepest = 0, measured = first;
  for (let round = 0; round < 5; round++) {
    const g = gainOf(gain);
    const lifted = raw.map((v) => v * g);
    const l = limit(lifted, rate, gainOf(ceiling));
    out = l.y;
    limited = l.seconds;
    deepest = l.deepest;
    measured = loudness(out, rate).integrated;
    const peak = truePeak(out, rate).dbtp;
    const offTarget = Number.isFinite(measured) ? TARGETS.lufs - measured : 0;
    if (Math.abs(offTarget) <= 0.1 && peak <= TARGETS.true_peak - TARGETS.encoder_margin) break;
    if (peak > TARGETS.true_peak - TARGETS.encoder_margin) ceiling -= peak - (TARGETS.true_peak - TARGETS.encoder_margin) + 0.1;
    gain += offTarget;
  }
  // The same gain on the stems, so what they show matches the mix (the limiter aside).
  for (const t of TRACKS) for (let i = 0; i < stems[t].length; i++) stems[t][i]! *= gainOf(gain);
  if (Number.isFinite(first)) fixed.push(`loudness ${r2(first)} LUFS before; ${gain >= 0 ? "raised" : "lowered"} ${r2(Math.abs(gain))} dB to ${r2(measured)} LUFS${deepest > 0.01 ? `, the limiter holding peaks (at most ${r2(deepest)} dB)` : ""}`);

  const tp = truePeak(out, rate);
  const lu = loudness(out, rate);
  if (!(Math.abs(lu.integrated - TARGETS.lufs) <= TARGETS.lufs_tolerance)) findings.push({ kind: "loudness", at: null, what: `integrated loudness ${r2(lu.integrated)} LUFS, not ${TARGETS.lufs} ± ${TARGETS.lufs_tolerance}`, fix: "too much limiting: lower the loudest sounds" });
  if (deepest > TARGETS.limiting) findings.push({ kind: "true-peak", at: null, what: `the limiter takes peaks down ${r2(deepest)} dB, more than ${TARGETS.limiting}`, fix: "lower the loudest sounds so the limiter works less" });
  if (tp.dbtp > TARGETS.true_peak - TARGETS.encoder_margin + 0.05) findings.push({ kind: "true-peak", at: r2(tp.at + from), what: `true peak ${r2(tp.dbtp)} dBTP, above ${TARGETS.true_peak - TARGETS.encoder_margin} (room for the encoder)`, fix: "lower the sound at that second" });
  const clip = clipping(out, rate);
  if (clip.samples) findings.push({ kind: "clipping", at: clip.first === null ? null : r2(clip.first + from), what: `${clip.samples} samples at full scale`, fix: "lower the loudest track there" });
  const quiet = silences(lu.momentary).map(([a, z]) => [r2(a + from), r2(z + from)] as [number, number]);
  for (const [a, z] of quiet) findings.push({ kind: "silence", at: a, what: `silence from ${fmt(a)} to ${fmt(z)} (${r2(z - a)} s); no silence is planned`, fix: "close the gap in the beats, or let the music run through it" });
  // Sounds and changes of music that start inside a word.
  const music = clips.filter((c) => c.track === "music");
  const starts = [
    ...clips.filter((c) => c.track === "sound").map((c) => ({ t: c.start, what: `sound ${c.id} (${c.scene})` })),
    ...music.filter((c, i) => c.start > 0.001 && music[i - 1]?.id !== c.id).map((c) => ({ t: c.start, what: `music ${c.id} (${c.scene})` })),
  ];
  for (const s of starts) if (s.t > 0 && midWord(active, s.t)) findings.push({ kind: "mid-word", at: r2(s.t + from), what: `${s.what} starts mid-word`, fix: "move its start to the pause before or after the word" });
  // Voice files clipped where they were made.
  for (const c of voiceClips.filter((x) => "file" in x.source)) {
    const buf = readFileSync(join(root, (c.source as { file: string }).file));
    const runs = clippedRuns(readWav(buf, buf.readUInt32LE(24)));
    if (runs) findings.push({ kind: "clipped-file", at: r2(c.start + from), what: `voice file of ${c.id}: ${runs} clipped runs`, fix: "make the beat's voice again, quieter" });
  }
  const minutes = (to - from) / 60;
  const sounds = clips.filter((c) => c.track === "sound").length;
  const bytes = wav(out, rate);
  const report: MixReport = {
    script, from: r2(from), to: r2(to), seconds: r2(to - from), rate, channels: "mono on both channels",
    wav_sha256: createHash("sha256").update(bytes).digest("hex"),
    scenes, placeholders, targets: TARGETS,
    loudness: { integrated: r2(lu.integrated), true_peak: r2(tp.dbtp), true_peak_at: r2(tp.at + from), gain: r2(gain), limited_seconds: r2(limited), deepest_limiting: r2(deepest), before: r2(first) },
    sentences, silences: quiet, clipping: clip, sounds_per_minute: r2(sounds / minutes), fixed,
    findings: findings.sort((a, b) => (a.at ?? -1) - (b.at ?? -1)),
    ok: !findings.length,
  };
  return { samples: out, stems, clips, report };
}

/** The report for people: the review cut shows it beside the film. */
export function reportText(r: MixReport): string {
  const L = r.loudness;
  const lines = [
    `# Mix of ${r.script}, ${fmt(r.from)}–${fmt(r.to)}`,
    "",
    r.ok ? "**Nothing left to fix.**" : `**${r.findings.length} thing${r.findings.length === 1 ? "" : "s"} left to fix** (below).`,
    r.placeholders.length ? `Still placeholders: ${r.placeholders.join(", ")}. Numbers measured on a placeholder say little about the real part.` : "Every track is real.",
    "",
    "## Measures",
    "",
    `| Measure | Target | Mix |`,
    `|---|---|---|`,
    `| Integrated loudness | ${r.targets.lufs} ± ${r.targets.lufs_tolerance} LUFS | ${L.integrated} LUFS (was ${L.before}; ${L.gain >= 0 ? "+" : ""}${L.gain} dB) |`,
    `| True peak (WAV) | below ${r.targets.true_peak - r.targets.encoder_margin} dBTP, room for the encoder | ${L.true_peak} dBTP at ${fmt(L.true_peak_at)}${L.limited_seconds ? `; limiter at most ${L.deepest_limiting} dB deep, more than 1 dB for ${L.limited_seconds} s` : ""} |`,
    `| Music under the voice, every sentence | at least ${r.targets.music_under_voice} LU | lowest ${r2(Math.min(...r.sentences.map((s) => s.music_gap)))} LU |`,
    `| Music and sounds under the voice | at least ${r.targets.bed_under_voice} LU | lowest ${r2(Math.min(...r.sentences.map((s) => s.bed_gap)))} LU |`,
    `| Silences nobody planned | none longer than ${r.targets.silence_seconds} s below ${r.targets.silence_lufs} LUFS | ${r.silences.length} |`,
    ...(r.encoded ? [`| Encoded (AAC, ${r.encoded.file}) | ${r.targets.lufs} LUFS, below ${r.targets.true_peak} dBTP | ${r.encoded.integrated} LUFS, ${r.encoded.true_peak} dBTP |`] : []),
    `| Clipping | none | ${r.clipping.samples} samples |`,
    `| Sounds starting mid-word | none | ${r.findings.filter((f) => f.kind === "mid-word").length} |`,
    `| Sounds per minute | (the owner's picks will set this) | ${r.sounds_per_minute} |`,
    "",
    `Measured as YouTube plays it: mono on both loudspeakers, ITU-R BS.1770-4 gating, true peak 4× oversampled. WAV sha256 \`${r.wav_sha256.slice(0, 16)}\`.`,
    "",
  ];
  if (r.findings.length) lines.push("## Left to fix", "", ...r.findings.map((f) => `- ${f.at === null ? "" : `**${fmt(f.at)}** `}${f.what}. *Fix:* ${f.fix}.`), "");
  if (r.fixed.length) lines.push("## Fixed by the mix", "", ...r.fixed.map((f) => `- ${f}`), "");
  lines.push("## Scenes and music", "", ...r.scenes.map((s) => `- ${s.scene}: take ${s.take} (${s.take_from}), on screen ${s.shots.join(", ")}`), "");
  return lines.join("\n");
}

/**
 * Lays a mix under a film: the picture copied as it is, the sound as AAC (stereo, 192 kbit/s; one thread, bit-exact
 * flags), the mono mix on both channels at full level (ffmpeg's own upmix would lower it 3 dB), cut to the film's length, so the same film and mix give the same file on the same setup.
 */
export function muxArgs(film: string, mixWav: string, out: string): string[] {
  return ["-hide_banner", "-loglevel", "error", "-y", "-i", film, "-i", mixWav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-threads", "1", "-af", "pan=stereo|c0=c0|c1=c0", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", "-movflags", "+faststart", out];
}

/**
 * Measures the sound of an encoded film as ffmpeg decodes it (left channel; both carry the mix), and adds it to the
 * report, with a finding when it is out of range: the encoder can raise peaks the WAV did not have.
 */
export function measureEncoded(r: MixReport, file: string, name: string): MixReport {
  const raw = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", file, "-map", "0:a:0", "-af", "pan=mono|c0=c0", "-f", "f32le", "-ar", String(MIX_RATE), "pipe:1"], { maxBuffer: 2 ** 31 });
  const x = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const integrated = r2(loudness(x, MIX_RATE).integrated), tp = truePeak(x, MIX_RATE);
  const findings = [...r.findings];
  if (!(Math.abs(integrated - TARGETS.lufs) <= TARGETS.lufs_tolerance)) findings.push({ kind: "loudness", at: null, what: `encoded, the film plays at ${integrated} LUFS`, fix: "check the encoder settings (muxArgs)" });
  if (tp.dbtp > TARGETS.true_peak) findings.push({ kind: "true-peak", at: r2(tp.at + r.from), what: `encoded, the true peak is ${r2(tp.dbtp)} dBTP`, fix: "raise TARGETS.encoder_margin or lower the sound at that second" });
  return { ...r, encoded: { file: name, integrated, true_peak: r2(tp.dbtp) }, findings, ok: !findings.length };
}
