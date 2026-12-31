/**
 * The single men of a picture (the look `men`): where each stands, where he looks and how his legs go. The renderer draws
 * exactly these (src/web/troops.ts) and the scene check measures exactly these (men-check.ts), so what the check finds
 * sound is what the film shows. Everything follows from the plan's blocks and the second.
 */
import type { Busy } from "../kits/kit.ts";
import { type Act, type Block, H, soldierId } from "./blocks.ts";
import { menOf, noise, sizeOfMen, smooth } from "./men.ts";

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
  /** He is out of his ranks, at work or at rest. */
  busy?: Busy;
}
/** How far a man goes on one step, against his height: what his legs reach at full swing, so that no foot slides. */
export const STRIDE = { man: 0.52, rider: 0.37, elephant: 0.39 } as const;
/** Two men keep at least this much of the room of one between them. */
const APART = 0.62;

function drawn(q: Block, t: number): Figure[] {
  const act = q.act!;
  const { war, lunge } = act;
  const { step: room, tall } = sizeOfMen(q);
  const front = q.front ?? 1;
  const base = { q, act, there: act.shown * (q.there ?? 1) };
  if (act.kind === "elephant") {
    const high = q.L * 1.05;
    return [{ ...base, k: act.id, row: 0, x: q.x, y: q.y, h: q.h, low: 0, cut: 0, fast: 0, step: act.walked / (high * STRIDE.elephant) + H(act.unit, 8) * 2, go: act.go, gait: 1, tall: high, room: q.L }];
  }
  const rides = act.kind === "rider" || act.kind === "horse";
  const [ch, sh] = [Math.cos(q.h), Math.sin(q.h)];
  return menOf(q, t).map(({ k, first, own, x, y, h, low }) => {
    const ahead = first ? 1 : 0.35;
    // Each strikes in his own time; the one the fight picked strikes hardest.
    const beat = t * (0.85 + 0.4 * H(k, 11)) + 9 * H(k, 12);
    const cut = war * (1 - low) * Math.max(lunge * ahead, front * ahead * Math.max(0, Math.sin(beat * TAU * 0.55)) ** 6);
    const go = own?.go ?? act.go;
    const size = tall * (0.94 + 0.12 * H(k, 10));
    return {
      ...base, k, row: first ? 1 : 0, low, cut, go, tall: size, room, gait: own?.gait ?? 1,
      h: h + (H(k, 7) - 0.5) * (0.22 + 0.5 * war * (1 - go)) + 0.12 * noise(t * 0.5, k),
      x: x + cut * 0.22 * room * ch, y: y - cut * 0.22 * room * sh,
      fast: rides ? smooth(((act.pace ?? 0) - 1.1) / 0.5) : 0,
      step: (own?.walked ?? act.walked) / (size * (rides ? STRIDE.rider : STRIDE.man)) + H(k, 8) * 2,
    };
  });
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

/** Every man, rider, horse and elephant of these blocks at a second. `busy`: who is out of his ranks, and where. */
export function figures(list: readonly Block[], t: number, busy?: ReadonlyMap<string, Busy>): Figure[] {
  const all = list.flatMap((q) => (q.act ? drawn(q, t) : []));
  if (busy?.size)
    for (const f of all) {
      const b = busy.get(soldierId(f.q, f.k));
      if (!b) continue;
      f.step += b.walked / (f.tall * (f.act.kind === "man" ? STRIDE.man : f.act.kind === "elephant" ? STRIDE.elephant : STRIDE.rider));
      if (!b.back) Object.assign(f, { x: b.x, y: b.y, h: b.h, go: b.go, gait: 1, cut: 0, there: f.there * b.there, busy: b });
      else if (b.shift) (f.x += b.shift[0]), (f.y += b.shift[1]);
      if (b.tall) f.tall *= b.tall;
    }
  // Who is still in his boat needs no room ashore.
  for (const f of all) if (f.act.seen) f.there *= f.act.seen(f.x, f.y);
  makeRoom(all);
  return all;
}
