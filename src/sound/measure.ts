/**
 * Ears for the agent (#326): what a viewer would hear in a mix, measured by fixed code, as pace and ground are measured
 * for the picture. Pure TypeScript on samples; no ffmpeg, no clock.
 *
 * - **Loudness** after ITU-R BS.1770-4 / EBU R128: the K-weighting filter, 400 ms blocks every 100 ms, the absolute
 *   gate at −70 LUFS and the relative gate 10 LU below. A mono mix is measured as it is played, on both channels.
 * - **True peak**: the samples and three points between each pair, by a windowed-sinc interpolator (4× oversampling,
 *   as BS.1770-4 annex 2 asks).
 * - **Speech**: where the voice stem is speaking, in 10 ms frames; a beat's clip split into its sentences at its
 *   longest pauses, one pause fewer than it has sentences.
 */

/** The numbers the mix aims at; docs/features/voice-and-sound/, set on the Rhône half. */
export const TARGETS = {
  /** YouTube plays everything at about −14 LUFS: a louder master is turned down, a quieter one is not turned up. */
  lufs: -14,
  /** How far the integrated loudness may lie from the target. */
  lufs_tolerance: 1,
  /** True peak at most, in dBTP: room for the AAC encoder's overshoot. */
  true_peak: -1,
  /** The mix's WAV stays this far below `true_peak`, for the AAC encoder's overshoot; the encoded file is measured too. */
  encoder_margin: 1.5,
  /** The limiter may take peaks down this far at most, in dB; deeper, it is heard pumping, and the loud part should be lowered. */
  limiting: 6,
  /** How far the music sits below the voice in every sentence, at least, in LU (both measured over the speech). */
  music_under_voice: 15,
  /** How far all that is not voice (music and sounds) sits below it in every sentence, at least, in LU. */
  bed_under_voice: 10,
  /** Momentary loudness below this, in LUFS, is silence. */
  silence_lufs: -45,
  /** A silence longer than this, in seconds, that nobody planned, is a gap. */
  silence_seconds: 1,
  /** A sound that starts this close to speech on both sides (seconds) starts mid-word. */
  mid_word: 0.04,
} as const;

/** One biquad: b0 b1 b2 a1 a2 (a0 = 1). */
type Biquad = [number, number, number, number, number];

/** The two stages of the K-weighting filter at any sample rate (the analytic form of BS.1770's 48 kHz coefficients). */
export function kWeighting(rate: number): [Biquad, Biquad] {
  let f0 = 1681.974450955533, q = 0.7071752369554196;
  let k = Math.tan((Math.PI * f0) / rate);
  const vh = Math.pow(10, 3.999843853973347 / 20), vb = Math.pow(vh, 0.4996667741545416);
  let a0 = 1 + k / q + k * k;
  const shelf: Biquad = [(vh + (vb * k) / q + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0];
  f0 = 38.13547087602444;
  q = 0.5003270373238773;
  k = Math.tan((Math.PI * f0) / rate);
  a0 = 1 + k / q + k * k;
  const highpass: Biquad = [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0];
  return [shelf, highpass];
}

/** The samples through the K-weighting filter, squared: the energy a loudness meter adds up. */
export function kEnergy(x: Float32Array, rate: number): Float64Array {
  const out = new Float64Array(x.length);
  const stages = kWeighting(rate);
  let s1 = 0, s2 = 0, h1 = 0, h2 = 0;
  const [[b0, b1, b2, a1, a2], [c0, c1, c2, d1, d2]] = stages;
  for (let i = 0; i < x.length; i++) {
    // Transposed direct form II, both stages.
    const u = x[i]!;
    const y = b0 * u + s1;
    s1 = b1 * u - a1 * y + s2;
    s2 = b2 * u - a2 * y;
    const z = c0 * y + h1;
    h1 = c1 * y - d1 * z + h2;
    h2 = c2 * y - d2 * z;
    out[i] = z * z;
  }
  return out;
}

/** Loudness of a mean K-weighted energy, for a mono mix played on `channels` loudspeakers. */
export const lufsOf = (energy: number, channels = 2) => (energy > 0 ? -0.691 + 10 * Math.log10(energy * channels) : -Infinity);

/** Running sums of the energy, so any stretch's mean comes in two lookups. */
function prefix(e: Float64Array): Float64Array {
  const p = new Float64Array(e.length + 1);
  for (let i = 0; i < e.length; i++) p[i + 1] = p[i]! + e[i]!;
  return p;
}

export interface Loudness {
  /** Integrated loudness, gated, in LUFS. */
  integrated: number;
  /** Momentary loudness (400 ms) every 100 ms, in LUFS; block i ends at (i + 4) × 100 ms. */
  momentary: number[];
}

/** Integrated and momentary loudness of a mono mix played on `channels` loudspeakers. */
export function loudness(x: Float32Array, rate: number, channels = 2): Loudness {
  const p = prefix(kEnergy(x, rate));
  const block = Math.round(rate * 0.4), step = Math.round(rate * 0.1);
  const energies: number[] = [];
  for (let a = 0; a + block <= x.length; a += step) energies.push((p[a + block]! - p[a]!) / block);
  const momentary = energies.map((e) => lufsOf(e, channels));
  const above = energies.filter((_, i) => momentary[i]! > -70);
  if (!above.length) return { integrated: -Infinity, momentary };
  const rel = lufsOf(above.reduce((a, b) => a + b, 0) / above.length, channels) - 10;
  const kept = energies.filter((_, i) => momentary[i]! > -70 && momentary[i]! > rel);
  return { integrated: kept.length ? lufsOf(kept.reduce((a, b) => a + b, 0) / kept.length, channels) : -Infinity, momentary };
}

const PHASES = 4, HALF = 12;
/** The interpolator's taps for the points ¼, ½ and ¾ between two samples: a Kaiser-like windowed sinc, 24 taps each. */
const TAPS: Float64Array[] = Array.from({ length: PHASES - 1 }, (_, p) => {
  const f = (p + 1) / PHASES, t = new Float64Array(2 * HALF);
  for (let j = 0; j < 2 * HALF; j++) {
    const d = j - HALF + 1 - f, u = d / HALF;
    const sinc = Math.sin(Math.PI * d) / (Math.PI * d);
    t[j] = sinc * (0.42 + 0.5 * Math.cos(Math.PI * u) + 0.08 * Math.cos(2 * Math.PI * u));
  }
  return t;
});

/**
 * The largest magnitude at each sample and the three points after it (4× oversampled), as a linear value. Points
 * between two samples both quieter than `above` are not interpolated (a peak between them stays far below it), which
 * keeps a long mix fast; 0 interpolates everywhere.
 */
export function truePeaks(x: Float32Array, above = 0): Float32Array {
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    let m = Math.abs(x[i]!);
    if (m < above && Math.abs(x[i + 1] ?? 0) < above) {
      out[i] = m;
      continue;
    }
    for (const t of TAPS) {
      let v = 0;
      for (let j = 0; j < t.length; j++) {
        const k = i - HALF + 1 + j;
        if (k >= 0 && k < x.length) v += x[k]! * t[j]!;
      }
      if (Math.abs(v) > m) m = Math.abs(v);
    }
    out[i] = m;
  }
  return out;
}

export const db = (v: number) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
export const gainOf = (decibels: number) => Math.pow(10, decibels / 20);

/** True peak of a mix in dBTP, and where it is. */
export function truePeak(x: Float32Array, rate: number): { dbtp: number; at: number } {
  let sample = 0;
  for (const v of x) sample = Math.max(sample, Math.abs(v));
  // A peak between samples lies within a few dB of its neighbours; a quarter of the sample peak leaves wide room.
  const tp = truePeaks(x, sample / 4);
  let m = 0, at = 0;
  for (let i = 0; i < tp.length; i++) if (tp[i]! > m) [m, at] = [tp[i]!, i];
  return { dbtp: db(m), at: at / rate };
}

/** Samples at or beyond full scale, before the 16-bit file clamps them: how many, and the first second. */
export function clipping(x: Float32Array, rate: number): { samples: number; first: number | null } {
  let n = 0, first: number | null = null;
  for (let i = 0; i < x.length; i++)
    if (Math.abs(x[i]!) >= 1) {
      n++;
      first ??= i / rate;
    }
  return { samples: n, first };
}

/** Runs of three or more samples stuck at full scale in a 16-bit file's samples: clipped where it was made. */
export function clippedRuns(x: Float32Array): number {
  let runs = 0, len = 0;
  for (let i = 0; i < x.length; i++) {
    if (Math.abs(x[i]!) >= 32767 / 32768) len++;
    else {
      if (len >= 3) runs++;
      len = 0;
    }
  }
  return runs + (len >= 3 ? 1 : 0);
}

/** 10 ms frames. */
export const FRAME = 0.01;

/**
 * Where a voice stem speaks: per 10 ms frame, whether its level is within 30 dB of the stem's loud frames (the 95th
 * percentile), and above −60 dBFS. A word's consonants and soft endings count as speech, the breath between words not.
 */
export function speaking(voice: Float32Array, rate: number): Uint8Array {
  const n = Math.floor(voice.length / (rate * FRAME));
  const per = Math.round(rate * FRAME);
  const level = new Float64Array(n);
  for (let f = 0; f < n; f++) {
    let s = 0;
    for (let i = f * per; i < (f + 1) * per; i++) s += voice[i]! * voice[i]!;
    level[f] = 10 * Math.log10(s / per + 1e-20);
  }
  const sorted = [...level].filter((v) => v > -100).sort((a, b) => a - b);
  const loud = sorted.length ? sorted[Math.floor(sorted.length * 0.95)]! : 0;
  const floor = Math.max(-60, loud - 30);
  return Uint8Array.from(level, (v) => (v > floor ? 1 : 0));
}

/** The sentences of a text: split after . ! ? and before the next word. */
export const sentencesOf = (text: string) => text.split(/(?<=[.!?…])\s+(?=\S)/).map((s) => s.trim()).filter(Boolean);

/** How many seconds from its reckoned place a pause may lie for each second it is long. */
const PAUSE_WEIGHT = 5;
/** Without a pause within about this many seconds, a sentence ends at its reckoned place. */
const NO_PAUSE = 1;
/** The pauses, in order, that fit best as the ends of sentences this many letters long: near their reckoned place, and long. */
function likeliest(gaps: { from: number; to: number }[], letters: number[], first: number, last: number): { from: number; to: number }[] {
  const all = letters.reduce((n, x) => n + x, 0);
  // In seconds; the reckoned places stand among the pauses, as pauses of no length.
  let sum = 0;
  const places = letters.slice(0, -1).map((n) => Math.round(first + ((last - first) * (sum += n)) / all));
  gaps = [...gaps, ...places.map((p) => ({ from: p, to: p }))].sort((x, y) => x.from - y.from);
  // best[g]: the cheapest choice for the sentences so far whose last pause is gaps[g].
  let best: { cost: number; cuts: { from: number; to: number }[] }[] = [];
  for (const [k, at] of places.entries()) {
    let before = k ? { cost: Infinity, cuts: [] as typeof gaps } : { cost: 0, cuts: [] as typeof gaps };
    best = gaps.map((g, i) => {
      if (k && i && best[i - 1]!.cost < before.cost) before = best[i - 1]!;
      return { cost: before.cost + (g.to > g.from ? (Math.abs((g.from + g.to) / 2 - at) - PAUSE_WEIGHT * (g.to - g.from)) * FRAME : NO_PAUSE + Math.abs(g.from - at) * FRAME), cuts: [...before.cuts, g] };
    });
  }
  return best.length ? best.reduce((x, y) => (y.cost < x.cost ? y : x)).cuts : [];
}

/**
 * A clip of speech split into its sentences: the `count - 1` longest pauses inside it (at least 80 ms) are where one
 * sentence ends and the next begins. Each sentence runs from its first spoken frame to its last; seconds of the stem.
 * With the sentences' `letters` a pause also has to lie where their share of the letters puts it: a pause at a comma can
 * be longer than the one at a full stop.
 */
export function splitSentences(active: Uint8Array, start: number, end: number, count: number, letters?: number[]): [number, number][] {
  const a = Math.max(0, Math.floor(start / FRAME)), z = Math.min(active.length, Math.ceil(end / FRAME));
  const gaps: { from: number; to: number }[] = [];
  let first = -1, last = -1;
  for (let f = a; f < z; f++) {
    if (!active[f]) continue;
    if (first < 0) first = f;
    else if (f - last > 8) gaps.push({ from: last + 1, to: f });
    last = f;
  }
  if (first < 0) return [];
  const cuts = letters?.length === count ? likeliest(gaps, letters, first, last) : gaps.sort((x, y) => (y.to - y.from) - (x.to - x.from) || x.from - y.from).slice(0, Math.max(0, count - 1)).sort((x, y) => x.from - y.from);
  const out: [number, number][] = [];
  let from = first;
  for (const g of cuts) {
    out.push([from * FRAME, g.from * FRAME]);
    from = g.to;
  }
  out.push([from * FRAME, (last + 1) * FRAME]);
  return out;
}

/** Loudness of a stem over the spoken frames of a stretch only (the voice's own gaps left out), in LUFS. */
export function spokenLoudness(energy: Float64Array, active: Uint8Array, rate: number, from: number, to: number): number {
  const per = Math.round(rate * FRAME);
  let sum = 0, count = 0;
  for (let f = Math.floor(from / FRAME); f < Math.min(active.length, Math.ceil(to / FRAME)); f++) {
    if (!active[f]) continue;
    for (let i = f * per; i < (f + 1) * per && i < energy.length; i++) sum += energy[i]!;
    count += per;
  }
  return count ? lufsOf(sum / count) : -Infinity;
}

/** Whether second `t` falls inside a word: speech in the frames just before and just after it. */
export function midWord(active: Uint8Array, t: number, margin: number = TARGETS.mid_word): boolean {
  const f = Math.floor(t / FRAME), m = Math.max(1, Math.round(margin / FRAME));
  for (let g = f - m; g <= f + m; g++) if (g < 0 || g >= active.length || !active[g]) return false;
  return true;
}

/** Stretches of momentary loudness below the silence threshold for longer than allowed: [from, to] in seconds. */
export function silences(momentary: number[], threshold: number = TARGETS.silence_lufs, longer: number = TARGETS.silence_seconds): [number, number][] {
  const out: [number, number][] = [];
  let from = -1;
  // Block i covers 0.1·i … 0.1·i + 0.4 s; a quiet block marks its middle 100 ms quiet.
  const at = (i: number) => Math.round((i * 0.1 + 0.15) * 100) / 100;
  for (let i = 0; i <= momentary.length; i++) {
    const quiet = i < momentary.length && momentary[i]! < threshold;
    if (quiet && from < 0) from = i;
    if (!quiet && from >= 0) {
      const [a, z] = [from === 0 ? 0 : at(from), at(i)];
      if (z - a > longer) out.push([a, z]);
      from = -1;
    }
  }
  return out;
}
