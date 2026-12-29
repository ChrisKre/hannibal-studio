/**
 * The trodden trail behind an army that marches over a campaign map (#667, decided 26 Dec 2026): ground worn bare where the
 * army has walked. It comes by itself with every march, nobody orders it. Like the signs and the cities it is no `Kit`: the
 * engine calls it by name.
 *
 * How bare the ground is follows from the march and the second alone. No fact says how a trail looked: it is drawing.
 */
import style from "../../../data/block-style.json" with { type: "json" };
import type { Trodden } from "../../scene/dust.ts";

type Pair = [number, number];
/** One way an army has walked: its points, and for each how many metres the army has gone on since its first men passed. */
export interface Trod {
  p: Pair[];
  since: number[];
  /** Metres its banner goes in a second, and the picture's width on this march. */
  v: number;
  wide: number;
  alpha: number;
  /** It goes on from an earlier way, so it does not begin softly. */
  on: boolean;
}
const S = style.campaign.trail;
/** Cells a side of the ground that is worked out, and how much wider than the picture it is. */
const [N, OVER] = [1024, 1.5];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const soft = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
/** An uneven line along the way, -1 to 1: it hangs on the way and not on the picture, so it does not crawl. */
const uneven = (d: number) => (Math.sin(d * 1.7) + Math.sin(d * 4.1 + 1.3) + Math.sin(d * 9.7 + 0.6)) / 3;

/** Where the woods stay clear of the trail: once the army has cut its way they do not grow back. */
export const clearOf = (ways: readonly Trod[]): Pair[] =>
  ways.flatMap(({ p, since, wide }) => {
    const every = Math.max(1, Math.round((0.018 * wide) / Math.max(1, Math.hypot(p[1]![0] - p[0]![0], p[1]![1] - p[0]![1]))));
    return p.filter((_, i) => i % every === 0 && since[i]! > 0);
  });

/** How bare the ground is under a picture whose middle is `at` and which is `across` metres wide; null where nobody has walked. */
export function trailGround(ways: readonly Trod[], at: Pair, across: number): Trodden | null {
  const box = across * OVER;
  const cell = box / N;
  let worn: Float32Array | null = null;
  for (const { p, since, v, wide, alpha, on } of ways) {
    const half = (S.width * across) / 2;
    let along = 0;
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1]!, p[i]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const from = along;
      along += l;
      if (!l || since[i - 1]! <= 0) continue;
      const pt = (q: Pair): Pair => [(q[0] - at[0] + box / 2) / cell, (at[1] - q[1] + box / 2) / cell];
      const [[ax, ay], [bx, by]] = [pt(a), pt(b)];
      const r = (1.3 * half) / cell + 1;
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(ax, bx) - r)), Math.min(N - 1, Math.ceil(Math.max(ax, bx) + r))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(ay, by) - r)), Math.min(N - 1, Math.ceil(Math.max(ay, by) + r))];
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const u = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
          const d = (Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay)) * cell) / half;
          if (d > 1.3) continue;
          const gone = since[i - 1]! + (since[i]! - since[i - 1]!) * u;
          if (gone <= 0) continue;
          const s = (from + u * l) / (S.width * wide);
          // Each unit that passes treads it a little barer; then it fades slowly, but never all the way.
          const bare = soft(gone / (S.behind * wide)) * (1 - (1 - S.left) * clamp(gone / v / S.fade_seconds)) * (on ? 1 : soft((from + u * l) / (0.02 * wide)));
          const w = alpha * bare * (0.88 + 0.12 * uneven(s * 0.9 + 2)) * soft((1 + 0.2 * uneven(s) - d) / 0.55);
          worn ??= new Float32Array(N * N);
          const k = y * N + x;
          if (w > worn[k]!) worn[k] = w;
        }
      }
    }
  }
  return worn && { worn, at, n: N, wide: box };
}
