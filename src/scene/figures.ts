/**
 * The single men of a picture (the look `men`): where each stands, where he looks and how his legs go. The renderer draws
 * exactly these (src/web/troops.ts) and the scene check measures exactly these (men-check.ts), so what the check finds
 * sound is what the film shows. Everything follows from the plan's blocks and the second.
 */
import { type Act, type Block, H, MEN_TALL } from "./blocks.ts";
import { manAt, noise, smooth } from "./men.ts";

const TAU = 2 * Math.PI;
export interface Figure {
  q: Block;
  act: Act;
  /** His number in his unit, and the row of his block he stands in (0 behind). */
  k: number;
  row: number;
  x: number;
  y: number;
  h: number;
  /** How far he has fallen, how much he is there, how much he strikes, how much he runs (a horse: gallops), each 0 to 1. */
  low: number;
  there: number;
  cut: number;
  fast: number;
  /** Where his legs are in their step (half a turn a step), how far they swing, 0 to 1, and -1 when he steps back. */
  step: number;
  go: number;
  gait: 1 | -1;
  /** How tall he is, and the ground he has, in metres. */
  tall: number;
  room: number;
}
/** How far a man goes on one step, against his height: what his legs reach at full swing, so that no foot slides. */
export const STRIDE = { man: 0.52, rider: 0.37, elephant: 0.39 } as const;
/** Two men keep at least this much of the room of one between them. */
const APART = 0.62;

function menOf(q: Block, act: Act, t: number): Figure[] {
  const [id, front] = [act.id, q.front ?? 1];
  const base = { q, act, row: 0, low: 0, there: act.shown * (q.there ?? 1), cut: 0, fast: 0, gait: 1 as const };
  if (act.kind === "elephant") {
    const tall = q.L * 1.05;
    return [{ ...base, k: id, x: q.x, y: q.y, h: q.h, step: act.walked / (tall * STRIDE.elephant) + H(act.unit, 8) * 2, go: act.go, tall, room: q.L }];
  }
  const boat = act.kind === "crew", rides = act.kind === "rider" || act.kind === "horse";
  const N = rides || boat || act.tall ? 1 : 2;
  const step = (rides ? q.L * 1.05 : q.L * 1.17) / N;
  const tall = act.tall ?? (boat ? q.L * 1.35 : rides ? q.L * 0.72 : step * MEN_TALL);
  const { war, lunge } = act;
  const out: Figure[] = [];
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
    const k = id * 4 + a * 2 + b;
    const u = (a - (N - 1) / 2 + (H(k, 5) - 0.5) * (N > 1 ? 0.36 : 0)) * step, v = (b - (N - 1) / 2 + (H(k, 6) - 0.5) * (N > 1 ? 0.36 : 0)) * step;
    const first = a === N - 1 ? 1 : 0.35;
    // In a battle each man goes, falls and flees for himself; a man on a map stands where his block does.
    const own = N > 1 && act.then ? manAt(act.then, { dead: act.dead ?? -1, fled: act.fled ?? -1, war, front, L: q.L, step }, k, u, v, a === N - 1, t) : null;
    const low = own?.low ?? smooth((q.fallen ?? 0) * 1.8 - H(k, 4) * 0.8);
    // Each strikes in his own time; the one the fight picked strikes hardest.
    const beat = t * (0.85 + 0.4 * H(k, 11)) + 9 * H(k, 12);
    const cut = war * (1 - low) * Math.max(lunge * first, front * first * Math.max(0, Math.sin(beat * TAU * 0.55)) ** 6);
    const go = own?.go ?? act.go;
    const h = (own?.h ?? q.h) + (H(k, 7) - 0.5) * (0.22 + 0.5 * war * (1 - go)) + 0.12 * noise(t * 0.5, k);
    const [ch, sh] = [Math.cos(q.h), Math.sin(q.h)];
    const [x, y] = own ? [own.x, own.y] : [q.x + u * ch - v * sh, q.y - u * sh - v * ch];
    const size = tall * (0.94 + 0.12 * H(k, 10));
    out.push({
      ...base, k, row: a, h, low, cut, go, tall: size, room: step, gait: own?.gait ?? 1,
      x: x + cut * 0.22 * step * ch, y: y - cut * 0.22 * step * sh,
      fast: rides ? smooth(((act.pace ?? 0) - 1.1) / 0.5) : 0,
      step: (own?.walked ?? act.walked) / (size * (rides ? STRIDE.rider : STRIDE.man)) + H(k, 8) * 2,
    });
  }
  return out;
}

/**
 * Room for every single man. The fight keeps its blocks apart; the men in them drift, close up and run for themselves, and
 * two of them could stand in one another. All give way at once and a little at a time, so it is as steady as their ways.
 */
function makeRoom(all: Figure[]): void {
  const men = all.filter((f) => !f.act.tall && (f.act.kind === "man" || f.act.kind === "rider"));
  if (men.length < 2) return;
  const cell = Math.max(...men.map((f) => f.room));
  for (let round = 0; round < 3; round++) {
    const at = new Map<number, number[]>();
    const [cx, cy] = [men.map((f) => Math.floor(f.x / cell)), men.map((f) => Math.floor(f.y / cell))];
    const key = (i: number, j: number) => i * 1e6 + j;
    men.forEach((_, i) => { const k = key(cx[i]!, cy[i]!); const l = at.get(k); if (l) l.push(i); else at.set(k, [i]); });
    const move = men.map(() => [0, 0] as [number, number]);
    men.forEach((p, i) => {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of at.get(key(cx[i]! + a, cy[i]! + b)) ?? []) {
        if (j <= i) continue;
        const q = men[j]!;
        const want = APART * 0.5 * (p.room + q.room) * (1 - p.low) * (1 - q.low) * p.there * q.there;
        const [dx, dy] = [q.x - p.x, q.y - p.y];
        const d = Math.hypot(dx, dy);
        if (d >= want) continue;
        if (d < 1e-6) continue;
        // Two who run through each other are let go on: thrown to the other side at once they would jump.
        const by = (0.4 * (want - d) * smooth(d / (0.6 * want))) / d;
        (move[i]![0] -= dx * by), (move[i]![1] -= dy * by), (move[j]![0] += dx * by), (move[j]![1] += dy * by);
      }
    });
    men.forEach((p, i) => { p.x += move[i]![0]; p.y += move[i]![1]; });
  }
}

/** Every man, rider, horse and elephant of these blocks at a second. */
export function figures(list: readonly Block[], t: number): Figure[] {
  const all = list.flatMap((q) => (q.act ? menOf(q, q.act, t) : []));
  // Who is still in his boat needs no room ashore.
  for (const f of all) if (f.act.seen) f.there *= f.act.seen(f.x, f.y);
  makeRoom(all);
  return all;
}
