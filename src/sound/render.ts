/**
 * A sound plan (src/sound/plan.ts) as samples: one stem per track, each the sum of its clips at their gains, the music
 * ducked under the voice. The stems are what the preview, the editor and the Episode pages play, and what the master
 * mix (#326) will add up; the same plan gives the same samples on the same setup (no clock, no chance: placeholders
 * come from their seed).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { type Clip, type Placeholder, type SoundPlan, type Track, TRACKS } from "./plan.ts";

export type Stems = Record<Track, Float32Array>;

/** A small fast generator: the same seed gives the same numbers. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
const SINE = new Float32Array(4096).map((_, i) => Math.sin((i / 4096) * TAU));
/** sin(2π·phase) for a phase in turns, from a table: fast and the same everywhere. */
const sin = (phase: number) => SINE[((phase - Math.floor(phase)) * 4096) | 0]!;
const dbToGain = (db: number) => Math.pow(10, db / 20);

/** Scales samples so their peak is `peak`. */
function normalize(x: Float32Array, peak: number): Float32Array {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] = (x[i]! / m) * peak;
  return x;
}

/** Vowels as their first two formants in Hz: a, e, i, o, u. */
const VOWELS: [number, number][] = [[750, 1200], [500, 1800], [320, 2300], [500, 900], [350, 750]];

/**
 * A placeholder voice: a murmur of syllables at the beat's pace, rising and falling like speech, that says nothing.
 * Words are runs of syllables with short gaps; a sentence falls in pitch towards its end.
 */
export function murmur(seconds: number, words: number, seed: number, rate: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * rate));
  const out = new Float32Array(n);
  const r = rng(seed);
  const syll = Math.max(1, Math.round(words * 1.7));
  const step = seconds / syll;
  let phase = 0;
  for (let s = 0; s < syll; s++) {
    const gapAfter = r() < 0.55 ? 0.35 : 0.12;
    const a = Math.floor(s * step * rate), z = Math.min(n, Math.floor((s + 1 - gapAfter) * step * rate));
    const [f1, f2] = VOWELS[Math.floor(r() * VOWELS.length)]!;
    const f0 = 118 + r() * 28 - (s / syll) * 18;
    // Each harmonic's weight: near a formant it is loud.
    const amps = Array.from({ length: 10 }, (_, k) => {
      const f = (k + 1) * f0;
      return Math.exp(-(((f - f1) / 160) ** 2)) + 0.6 * Math.exp(-(((f - f2) / 220) ** 2)) + 0.08 / (k + 1);
    });
    const len = Math.max(1, z - a);
    const consonant = r() < 0.6 ? Math.floor(rate * 0.03) : 0;
    for (let i = a; i < z; i++) {
      const u = (i - a) / len;
      const env = Math.sin(Math.PI * Math.min(1, u * 1.2)) ** 2;
      phase += (f0 * (1 + 0.04 * Math.sin(u * Math.PI))) / rate;
      let v = 0;
      for (let k = 0; k < amps.length; k++) v += amps[k]! * sin(phase * (k + 1));
      if (i - a < consonant) v += (r() * 2 - 1) * 0.6 * (1 - (i - a) / consonant);
      out[i] = v * env;
    }
  }
  return normalize(out, 0.7);
}

/** A placeholder clash: blows at an uneven pace, each a short noise with a ring of metal. */
export function clash(seconds: number, seed: number, rate: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * rate));
  const out = new Float32Array(n);
  const r = rng(seed);
  for (let at = r() * 0.2; at < seconds; at += 0.3 + r() * 0.45) {
    const a = Math.floor(at * rate), loud = 0.5 + r() * 0.5;
    const ring = [1180 + r() * 300, 2650 + r() * 400, 4100 + r() * 500];
    for (let i = a; i < Math.min(n, a + Math.floor(rate * 0.4)); i++) {
      const t = (i - a) / rate;
      const hit = (r() * 2 - 1) * Math.exp(-t / 0.025);
      const metal = (sin(ring[0]! * t) + 0.7 * sin(ring[1]! * t) + 0.4 * sin(ring[2]! * t)) * 0.25 * Math.exp(-t / 0.12);
      out[i]! += loud * (hit + metal);
    }
  }
  return normalize(out, 0.8);
}

/** The placeholder takes' chords, in Hz, and how they move. */
const TAKES: Record<string, { notes: number[]; pulse: number; drum: boolean; detune: number }> = {
  ruhig: { notes: [110, 164.81, 220, 261.63], pulse: 0, drum: false, detune: 0.002 },
  draengend: { notes: [110, 164.81, 220, 261.63], pulse: 2, drum: true, detune: 0.002 },
  dunkel: { notes: [73.42, 110, 174.61, 220], pulse: 0, drum: false, detune: 0.006 },
};

/** A placeholder music bed: a chord that breathes, fading in and out over two seconds. */
export function music(take: string, seconds: number, seed: number, rate: number): Float32Array {
  const spec = TAKES[take];
  if (!spec) throw new Error(`no placeholder music take "${take}"`);
  const n = Math.max(1, Math.round(seconds * rate));
  const out = new Float32Array(n);
  const r = rng(seed);
  const voices = spec.notes.flatMap((f, k) => [-1, 0, 1].map((d) => ({ f: f * (1 + d * spec.detune), lfo: 0.05 + r() * 0.08, off: r(), amp: 1 / (k + 1.5) })));
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let v = 0;
    for (const x of voices) v += x.amp * sin(x.f * t + x.off) * (0.7 + 0.3 * sin(x.lfo * t + x.off));
    if (spec.pulse) v *= 0.55 + 0.45 * Math.max(0, sin(spec.pulse * t)) ** 2;
    if (spec.drum) {
      const u = (t * spec.pulse) % 1 / spec.pulse;
      v += 2.2 * sin(55 * u - 40 * u * u) * Math.exp(-u / 0.12);
    }
    const fade = Math.min(1, t / 2, (seconds - t) / 2);
    out[i] = v * Math.max(0, fade);
  }
  return normalize(out, 0.8);
}

/** 16-bit PCM WAV, mono: the samples clamped to −1 … 1. */
export function wav(x: Float32Array, rate: number): Buffer {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write("RIFF", 0, "ascii");
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write("WAVEfmt ", 8, "ascii");
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36, "ascii");
  b.writeUInt32LE(x.length * 2, 40);
  const pcm = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) pcm[i] = Math.round(Math.max(-1, Math.min(1, x[i]!)) * 32767);
  // WAV is little-endian; so is every machine the studio runs on, and the test holds it.
  Buffer.from(pcm.buffer).copy(b, 44);
  return b;
}

/**
 * Samples at another rate, by windowed sinc (a Blackman window, 16 zero crossings either side, the cut-off below the
 * lower of the two rates' Nyquist): no images of the voice above its own band, which linear steps would leave in a
 * 48 kHz master. Fixed code and fixed taps, so the same samples give the same result.
 */
export function resample(x: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return x;
  const out = new Float32Array(Math.round((x.length * to) / from));
  const ratio = from / to, cut = Math.min(1, to / from) * 0.97, zeros = 16, half = Math.ceil(zeros / cut);
  // The kernel tabulated at 1/512 of a sample, read with linear steps between entries.
  const STEPS = 512, table = new Float64Array(half * STEPS + 2);
  for (let k = 0; k < table.length; k++) {
    const d = k / STEPS, u = d / half;
    table[k] = u >= 1 ? 0 : (d === 0 ? cut : Math.sin(Math.PI * cut * d) / (Math.PI * d)) * (0.42 + 0.5 * Math.cos(Math.PI * u) + 0.08 * Math.cos(2 * Math.PI * u));
  }
  for (let i = 0; i < out.length; i++) {
    const p = i * ratio, k = Math.floor(p);
    let v = 0, w = 0;
    for (let j = k - half + 1; j <= k + half; j++) {
      const q = Math.abs(p - j) * STEPS, e = Math.floor(q);
      if (e >= half * STEPS) continue;
      const t = table[e]! + (table[e + 1]! - table[e]!) * (q - e);
      w += t;
      if (j >= 0 && j < x.length) v += x[j]! * t;
    }
    out[i] = w ? v / w : 0;
  }
  return out;
}

/** A 16-bit PCM WAV file's samples, its channels averaged, at `rate` (resampled by windowed sinc). */
export function readWav(buf: Buffer, rate: number): Float32Array {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error("not a WAV file");
  let at = 12, src = 0, channels = 1, bits = 16;
  while (at + 8 <= buf.length) {
    const id = buf.toString("ascii", at, at + 4), size = buf.readUInt32LE(at + 4);
    if (id === "fmt ") {
      if (buf.readUInt16LE(at + 8) !== 1) throw new Error("only PCM WAV is read");
      [channels, src, bits] = [buf.readUInt16LE(at + 10), buf.readUInt32LE(at + 12), buf.readUInt16LE(at + 22)];
    }
    if (id === "data") {
      if (bits !== 16) throw new Error(`only 16-bit WAV is read, not ${bits}-bit`);
      const frames = Math.floor(Math.min(size, buf.length - at - 8) / (2 * channels));
      const mono = new Float32Array(frames);
      for (let i = 0; i < frames; i++) {
        let v = 0;
        for (let c = 0; c < channels; c++) v += buf.readInt16LE(at + 8 + (i * channels + c) * 2);
        mono[i] = v / channels / 32768;
      }
      return resample(mono, src, rate);
    }
    at += 8 + size + (size % 2);
  }
  throw new Error("WAV file without data");
}

/** A placeholder cue: a soft swell of noise, so the cue is heard where its sound has no file yet. */
export function cueNoise(seconds: number, seed: number, rate: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * rate));
  const out = new Float32Array(n);
  const r = rng(seed);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    lp += 0.08 * ((r() * 2 - 1) - lp);
    out[i] = lp * (0.6 + 0.4 * sin((i / rate) * 0.7));
  }
  return normalize(out, 0.5);
}

function placeholder(p: Placeholder, seconds: number, rate: number): Float32Array {
  if (p.kind === "murmur") return murmur(seconds, p.words ?? 1, p.seed, rate);
  if (p.kind === "clash") return clash(seconds, p.seed, rate);
  if (p.kind === "cue") return cueNoise(seconds, p.seed, rate);
  return music(p.take ?? "ruhig", seconds, p.seed, rate);
}

/** Voice files already read, by their hash and the rate. */
const read = new Map<string, Float32Array>();

const decoded = new Map<string, Float32Array>();
/**
 * A sound file's samples at `rate`, mono: a 16-bit WAV read here, anything else (the catalogue's Ogg Vorbis) decoded
 * by ffmpeg with one thread and bit-exact flags, so the same file gives the same samples. Each file is decoded once.
 */
export function readAudio(path: string, rate: number): Float32Array {
  const key = `${path}@${rate}`;
  const was = decoded.get(key);
  if (was) return was;
  let x: Float32Array;
  if (path.toLowerCase().endsWith(".wav")) x = readWav(readFileSync(path), rate);
  else {
    const pcm = execFileSync("ffmpeg", ["-v", "error", "-threads", "1", "-i", path, "-map", "0:a:0", "-ac", "1", "-ar", String(rate), "-fflags", "+bitexact", "-flags:a", "+bitexact", "-f", "s16le", "pipe:1"], { maxBuffer: 1 << 30 });
    x = new Float32Array(pcm.length >> 1);
    for (let i = 0; i < x.length; i++) x[i] = pcm.readInt16LE(i * 2) / 32768;
  }
  decoded.set(key, x);
  return x;
}

/**
 * A cue's sound fitted to its clip (#324): as loud at its peak as every other sound (the gain then means the same for
 * all), looped with a crossfade when the clip is longer than the file, cut when shorter, faded in and out.
 */
export function fitCue(x: Float32Array, seconds: number, fade: number, rate: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * rate));
  const out = new Float32Array(n);
  if (!x.length) return out;
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const scale = peak > 0 ? 0.9 / peak : 0;
  const xf = Math.min(Math.round(rate * 0.5), Math.floor(x.length / 4));
  // Each pass starts xf samples before the last one ended and fades in over them, while the last fades out.
  const stride = Math.max(1, x.length - xf);
  for (let start = 0; start < n; start += stride) {
    const first = start === 0;
    for (let i = 0; i < x.length && start + i < n; i++) {
      let g = 1;
      if (!first && i < xf) g = i / xf;
      if (start + stride < n && i >= stride) g *= (x.length - i) / xf;
      out[start + i]! += x[i]! * scale * g;
    }
  }
  const f = Math.max(1, Math.round(fade * rate));
  for (let i = 0; i < Math.min(f, n); i++) {
    out[i]! *= i / f;
    out[n - 1 - i]! *= i / f;
  }
  return out;
}

/** One clip's samples, from its file or its placeholder; a cue fitted to its length. */
export function clipSamples(root: string, c: Clip, rate: number): Float32Array {
  if (!("file" in c.source)) {
    const x = placeholder(c.source.placeholder, c.end - c.start, rate);
    return c.cue ? fitCue(x, c.end - c.start, c.cue.fade, rate) : x;
  }
  const path = isAbsolute(c.source.file) ? c.source.file : join(root, c.source.file);
  if (c.cue) return fitCue(readAudio(path, rate), c.end - c.start, c.cue.fade, rate);
  // A voice file: read once per hash and rate, as a script's scenes share the same voice. Kept small.
  const key = `${c.source.file}#${c.source.sha}@${rate}`;
  let x = read.get(key);
  if (!x) {
    x = readWav(readFileSync(path), rate);
    if (read.size >= 64) read.delete(read.keys().next().value!);
    read.set(key, x);
  }
  return x;
}

/** The music's gain over time: down by `duck.db` under every voice clip, with ramps either side. */
export function duckCurve(plan: SoundPlan): Float32Array {
  const n = Math.ceil(plan.seconds * plan.rate);
  const g = new Float32Array(n).fill(1);
  const low = dbToGain(plan.duck.db), ramp = Math.max(1, Math.round(plan.duck.ramp * plan.rate));
  for (const c of plan.clips.filter((x) => x.track === "voice")) {
    const a = Math.round(c.start * plan.rate), z = Math.round(c.end * plan.rate);
    for (let i = Math.max(0, a - ramp); i < Math.min(n, z + ramp); i++) {
      const edge = i < a ? (a - i) / ramp : i > z ? (i - z) / ramp : 0;
      g[i] = Math.min(g[i]!, low + (1 - low) * edge);
    }
  }
  return g;
}

/** The plan's three stems, each as long as the scene. */
export function renderStems(root: string, plan: SoundPlan): Stems {
  const n = Math.ceil(plan.seconds * plan.rate);
  const stems = Object.fromEntries(TRACKS.map((t) => [t, new Float32Array(n)])) as Stems;
  for (const c of plan.clips) {
    const x = clipSamples(root, c, plan.rate), g = dbToGain(c.gain), a = Math.round(c.start * plan.rate);
    const into = stems[c.track];
    for (let i = 0; i < x.length && a + i < n; i++) if (a + i >= 0) into[a + i]! += x[i]! * g;
  }
  const duck = duckCurve(plan);
  for (let i = 0; i < n; i++) stems.music[i]! *= duck[i]!;
  return stems;
}

/** The stems added up, leaving out the muted ones: the mix the master will be made from. */
export function mixdown(stems: Stems, muted: Track[] = []): Float32Array {
  const n = stems.voice.length;
  const out = new Float32Array(n);
  for (const t of TRACKS) if (!muted.includes(t)) for (let i = 0; i < n; i++) out[i]! += stems[t][i]!;
  return out;
}

/** Whether ffmpeg is here to encode the mixes for the Episode pages. */
export const canEncode = () => spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;

/**
 * Samples as AAC in an .mp4 (audio only), small enough for a phone (mono, 48 kbit/s): one thread, no metadata, bit-exact flags,
 * so the same samples give the same file on the same setup.
 */
export function encodeAac(x: Float32Array, rate: number, out: string): void {
  mkdirSync(dirname(out), { recursive: true });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "wav", "-i", "pipe:0", "-threads", "1", "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", "-movflags", "+faststart", out], { input: wav(x, rate), maxBuffer: 1 << 28 });
}
