/**
 * How a battle takes over units that were already there. A march and a fight are worked out apart, so a scene can give a
 * unit another place, heading or size in its battle than it had a picture before. Nobody jumps for that: every block starts
 * where, how and as large as it stood, and goes over to its place in the battle at a walk. It holds for every scene and
 * leaves the battle itself as it is worked out.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import type { Footing } from "./block-ground.ts";
import type { Block } from "./blocks.ts";
import type { Then } from "./men.ts";
import type { Pair } from "./model.ts";

/** What one block still lacks of its place in the battle at the first second, and which block of the march it was. */
interface Lag {
  id: number;
  x: number;
  y: number;
  h: number;
  /** Its size on the march, as a share of that in the battle. */
  size: number;
  /** Metres it has gone on its way over, one a step of `PACES`. */
  gone?: number[];
  /** Metres it had gone when it left a battle, and what its unit reckons for it then: its feet go on where they were. */
  feet?: { had: number; now: number };
}
const PACES = 0.1;
export interface TakeOver {
  from: number;
  seconds: number;
  /** By "GROUP/INDEX/BLOCK". */
  lags: Map<string, Lag>;
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
/** The least and the most it may take, in seconds: shorter looks like a jerk, longer reaches into the fight. */
const [LEAST, MOST] = [1.2, 6];
const keyOf = (b: Block) => `${b.of}/${b.act!.id}`;

/** Each block in its own unit: how far ahead of its middle and how far to its right, in block lengths. */
function drawnUp(l: readonly Block[]): Pair[] {
  const mid = l.reduce((a, b): Pair => [a[0] + b.x / l.length, a[1] + b.y / l.length], [0, 0]);
  const h = Math.atan2(l.reduce((a, b) => a + Math.sin(b.h), 0), l.reduce((a, b) => a + Math.cos(b.h), 0));
  const [c, s, L] = [Math.cos(h), Math.sin(h), l[0]!.L || 1];
  return l.map((b): Pair => [((b.x - mid[0]) * c - (b.y - mid[1]) * s) / L, (-(b.x - mid[0]) * s - (b.y - mid[1]) * c) / L]);
}
/** For each of `now` the one of `was` it goes on from: rank stays rank and file file, as near as the two shapes allow. */
function partners(now: readonly Block[], was: readonly Block[]): number[] {
  const [a, b] = [drawnUp(now), drawnUp(was)];
  const far = (i: number, j: number) => (a[i]![0] - b[j]![0]) ** 2 + (a[i]![1] - b[j]![1]) ** 2;
  const order = (l: Pair[]) => l.map((_, i) => i).sort((i, j) => Math.round(l[j]![0]) - Math.round(l[i]![0]) || l[i]![1] - l[j]![1]);
  const [p, q] = [order(a), order(b)];
  const to = new Array<number>(now.length);
  p.forEach((i, k) => (to[i] = q[k % q.length]!));
  for (let round = 0, moved = true; round < 20 && moved; round++) {
    moved = false;
    for (let i = 0; i < to.length; i++)
      for (let j = i + 1; j < to.length; j++)
        if (far(i, to[j]!) + far(j, to[i]!) < far(i, to[i]!) + far(j, to[j]!) - 1e-6) ([to[i], to[j]] = [to[j]!, to[i]!]), (moved = true);
  }
  return to;
}

/** From the blocks of the last picture before a battle and those of its first one; `after` a battle the other way round, from its last blocks to those of the units that stay. */
export function takeOver(from: number, before: readonly Block[], first: readonly Block[], after = false): TakeOver {
  const units = (l: readonly Block[]) => {
    const out = new Map<string, Block[]>();
    for (const b of l) if (b.act && b.L > 0 && !b.fallen) (out.get(b.of) ?? out.set(b.of, []).get(b.of)!).push(b);
    return out;
  };
  const was = units(before);
  const lags: TakeOver["lags"] = new Map();
  let most = 0;
  for (const [of, now] of units(first)) {
    const old = was.get(of);
    if (!old) continue;
    partners(now, old).forEach((j, i) => {
      const [b, o] = [now[i]!, old[j]!];
      // Single men stand where their block says they do, which on steps of a slope is not quite the block's own place.
      const at = b.act!.then?.(0) ?? b;
      const lag = { id: o.act!.id, x: o.x - at.x, y: o.y - at.y, h: wrap(o.h - at.h), size: o.L / b.L, ...(after ? { feet: { had: o.act!.walked, now: b.act!.walked } } : {}) };
      most = Math.max(most, Math.hypot(lag.x, lag.y) / b.L);
      lags.set(keyOf(b), lag);
    });
  }
  // The ease goes half as fast again in its middle as on the whole: even there nobody goes faster than at a walk.
  return { from, seconds: Math.min(MOST, Math.max(LEAST, (1.5 * most) / tempo.walk)), lags };
}

/** The blocks of a battle at `t` as they are seen: still on their way over during its first seconds. */
export function onTheirWay(take: TakeOver, l: readonly Block[], t: number, on: Footing): Block[] {
  if (!take.lags.size) return l as Block[];
  const left = (at: number) => 1 - smooth((at - take.from) / take.seconds);
  const k = left(t);
  return l.map((b) => {
    const lag = b.act && take.lags.get(keyOf(b));
    if (!lag) return b;
    // Its men stay the ones they were, also once it has arrived.
    if (k <= 0 && !lag.gone) return { ...b, act: { ...b.act!, id: lag.id } };
    const then = b.act!.then;
    const over = (at: number, q: { x: number; y: number; h: number }) => ({ x: q.x + lag.x * left(at), y: q.y + lag.y * left(at), h: q.h + lag.h * left(at) });
    // Its feet step by the ground it really covers: its way over and its way in the battle may lead against each other.
    const steps = Math.ceil(take.seconds / PACES);
    if (then && !lag.gone) {
      lag.gone = [0];
      for (let i = 1, p = over(take.from, then(t - take.from)); i <= steps; i++) {
        const at = take.from + i * PACES;
        const n = over(at, then(t - at));
        lag.gone.push(lag.gone[i - 1]! + Math.hypot(n.x - p.x, n.y - p.y));
        p = n;
      }
    }
    const walkedAt = (at: number, walked: number) => {
      if (lag.feet) return lag.feet.had + walked - lag.feet.now + Math.hypot(lag.x, lag.y) * (1 - left(at));
      if (!then) return walked;
      const [i, end] = [Math.max(0, (at - take.from) / PACES), then(t - take.from - steps * PACES).walked ?? 0];
      if (i >= steps) return walked - end + lag.gone![steps]!;
      return lag.gone![Math.floor(i)]! + (lag.gone![Math.floor(i) + 1]! - lag.gone![Math.floor(i)]!) * (i % 1);
    };
    const { x, y, h } = over(t, { x: b.x, y: b.y, h: b.h });
    const size = 1 + (lag.size - 1) * k;
    const was = then ? over(t - PACES, then(PACES)) : over(t - PACES, b);
    const pace = Math.hypot(x - was.x, y - was.y) / PACES / b.L;
    return {
      ...b, x, y, h, z: b.z - on.height(b.x, b.y) + on.height(x, y) - (b.H * (1 - size)) / 2, L: b.L * size, W: b.W * size, H: b.H * size,
      act: { ...b.act!, id: lag.id, walked: walkedAt(t, b.act!.walked), go: Math.min(1, pace / 0.35), pace, ...(then ? { then: (ago: number) => { const q = then(ago); return { ...over(t - ago, q), walked: walkedAt(t - ago, q.walked ?? 0) }; } } : {}) },
    };
  });
}
