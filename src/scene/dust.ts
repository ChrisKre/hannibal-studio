/**
 * What a fight leaves behind where troops are drawn as a living mass or as men (#551): dust in the air and ground trodden
 * bare. Both follow from the battle and the second alone, however the pictures are asked for. No fact says how much
 * dust there was: it is drawing (docs/features/renderer/README.md, "What no fact backs").
 */
import { battleBlocks, battleFilms } from "./battle.ts";
import type { Footing } from "./block-ground.ts";
import { type Block, H } from "./blocks.ts";
import { type Pair, place, type Scene } from "./model.ts";

export interface Dust {
  x: number;
  y: number;
  /** Metres from its middle to its edge. */
  r: number;
  id: number;
  alpha: number;
}
/** How long a puff hangs in the air, in seconds. */
const LIFE = 5;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Steps a second at which blocks raise dust and tread the ground. */
const RATE = 2;

const stands = new WeakMap<Scene, { on: Footing; at: Map<number, Block[]> }>();
/** Where the blocks of the fights stood at a whole step. The last few steps are kept: the next picture asks for nearly the same. */
function stood(s: Scene, on: Footing, k: number): Block[] {
  let q = stands.get(s);
  if (!q || q.on !== on) stands.set(s, (q = { on, at: new Map() }));
  let b = q.at.get(k);
  if (!b) {
    if (q.at.size > 3 * LIFE * RATE) q.at.delete(q.at.keys().next().value!);
    q.at.set(k, (b = battleBlocks(s, on, k / RATE)));
  }
  return b;
}

export function dustAt(s: Scene, on: Footing, t: number): Dust[] {
  const out: Dust[] = [];
  if (!s.file.battles.length) return out;
  for (let k = Math.max(0, Math.ceil((t - LIFE) * RATE)); k <= t * RATE; k++) {
    for (const b of stood(s, on, k)) {
      const act = b.act!;
      const horse = act.kind === "rider";
      const id = act.id * 97 + k;
      const much = (horse ? 1.6 : 0.42) * act.go + 0.3 * act.war * (b.front ?? 0);
      if ((b.fallen ?? 0) > 0.5 || on.shore(b.x, b.y) < BANK || H(id, 31) > much * 0.55) continue;
      const age = (t - k / RATE - H(id, 32) * 0.5) / LIFE;
      if (age <= 0 || age >= 1) continue;
      // It rises behind the block, grows, thins out and drifts east with the wind, like the smoke.
      const behind = b.L * (horse ? 1.6 : 1);
      out.push({
        x: b.x - Math.cos(b.h) * behind + (H(id, 33) - 0.5) * b.L + 26 * age,
        y: b.y + Math.sin(b.h) * behind + (H(id, 34) - 0.5) * b.L + 14 * age,
        r: b.L * (0.5 + 1.5 * Math.sqrt(age)) * (horse ? 1.25 : 1),
        id: id % 911,
        alpha: (horse ? 0.36 : 0.26) * Math.min(1, age * 3.5) * (1 - age) ** 1.3,
      });
    }
  }
  return out;
}

/** The trodden ground of a fight is a square round its middle: cells a side, and metres. */
const TRODDEN = { n: 768, wide: 4600 };
/** Metres from the water's edge to where the ground can be trodden quite bare. */
const BANK = 12;
export interface Trodden {
  /** How bare each cell is, 0 to 1, row after row from north to south. */
  worn: Float32Array;
  /** The middle of the square, its cells a side, and its width in metres. */
  at: Pair;
  n: number;
  wide: number;
}
interface Wear {
  on: Footing;
  /** The step `now` stands for; `before` is the step before it. */
  k: number;
  now: Float32Array;
  before: Float32Array;
  /** How far each cell is land, 0 to 1: men in boats and rafts tread nothing bare, and the bank ends at the water. */
  land: Float32Array;
}
const wears = new WeakMap<Scene, Map<number, Wear>>();
/** The ground trodden so far by the battle that began last; null before the first one. */
export function trodden(s: Scene, on: Footing, t: number): Trodden | null {
  const films = battleFilms(s);
  const which = films.reduce((best, f, i) => (f.from <= t && (best < 0 || f.from >= films[best]!.from) ? i : best), -1);
  if (which < 0) return null;
  const at = place(s.route, s.file.battles[which]!.at, s.named);
  const { n, wide } = TRODDEN;
  const first = Math.floor(films[which]!.from * RATE);
  const last = Math.floor(t * RATE) + 1;
  const mine = wears.get(s) ?? wears.set(s, new Map()).get(s)!;
  let w = mine.get(which);
  // Backwards it starts anew: the same second gives the same ground, whatever was asked for before.
  const cell = wide / n;
  if (!w || w.on !== on || w.k > last) {
    const land = w?.on === on ? w.land : Float32Array.from({ length: n * n }, (_, i) => clamp(on.shore(at[0] - wide / 2 + ((i % n) + 0.5) * cell, at[1] + wide / 2 - (Math.floor(i / n) + 0.5) * cell) / BANK));
    mine.set(which, (w = { on, k: first - 1, now: new Float32Array(n * n), before: new Float32Array(n * n), land }));
  }
  while (w.k < last) {
    w.k++;
    w.before.set(w.now);
    for (const b of stood(s, on, w.k)) {
      const add = 0.035 + 0.16 * b.act!.go + 0.05 * b.act!.war;
      const r = (0.62 * b.L) / cell;
      const [cx, cy] = [(b.x - at[0] + wide / 2) / cell, (at[1] - b.y + wide / 2) / cell];
      for (let j = Math.max(0, Math.floor(cy - r)); j <= Math.min(n - 1, cy + r); j++) {
        for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(n - 1, cx + r); i++) {
          const d = Math.hypot(i - cx, j - cy) / r;
          if (d < 1) w.now[j * n + i] = Math.min(1, w.now[j * n + i]! + add * (1 - d * d));
        }
      }
    }
  }
  // Between two whole steps the ground wears evenly.
  const u = t * RATE - (last - 1);
  const { now, before, land } = w;
  return { worn: now.map((v, i) => land[i]! * (before[i]! + (v - before[i]!) * u)), at, n, wide };
}
