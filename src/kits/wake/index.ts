/**
 * The dashed wake behind a ship under way on a campaign map (#671): the way it has just come. Like the trail of an army on
 * land it comes by itself, nobody orders it, and it is no `Kit`: the engine calls it by name.
 *
 * The dashes lie still on the water and fade behind the ship. All of it follows from the ship's way and the second alone.
 */
import style from "../../../data/block-style.json" with { type: "json" };

type Pair = [number, number];
export interface Dash {
  p: Pair[];
  alpha: number;
  /** How wide it is, in layout units: a wake spreads. */
  wide: number;
}
const S = style.campaign.wake;
/** Seconds from one point of the way to the next. */
const STEP = 0.125;

/**
 * `was` gives the ship's place at a second, never before it was last put somewhere else; `stern` is how far behind its place
 * the water is free, and `across` how wide the picture is, all in metres.
 */
export function wakeOf(was: (t: number) => Pair, t: number, stern: number, across: number, alpha: number): Dash[] {
  const each = S.dash * across;
  // Points at whole steps, so that the dashes do not move with the second that is asked for.
  const way: { t: number; at: Pair; d: number }[] = [];
  for (let k = 0; k * STEP < t; k++) way.push({ t: k * STEP, at: was(k * STEP), d: 0 });
  way.push({ t, at: was(t), d: 0 });
  for (let i = 1; i < way.length; i++) way[i]!.d = way[i - 1]!.d + Math.hypot(way[i]!.at[0] - way[i - 1]!.at[0], way[i]!.at[1] - way[i - 1]!.at[1]);
  const end = way.at(-1)!.d - stern;
  const out: Dash[] = [];
  let i = 1;
  const at = (d: number): { p: Pair; t: number } => {
    while (i < way.length - 1 && way[i]!.d < d) i++;
    while (i > 1 && way[i - 1]!.d > d) i--;
    const [a, b] = [way[i - 1]!, way[i]!];
    const u = b.d > a.d ? (d - a.d) / (b.d - a.d) : 1;
    return { p: [a.at[0] + (b.at[0] - a.at[0]) * u, a.at[1] + (b.at[1] - a.at[1]) * u], t: a.t + (b.t - a.t) * u };
  };
  for (let k = Math.floor(end / each); k >= 0; k--) {
    const [a, b] = [k * each, Math.min(end, (k + S.share) * each)];
    if (b <= a) continue;
    const mid = at((a + b) / 2);
    const age = (t - mid.t) / S.fade_seconds;
    if (age >= 1) break;
    out.push({ p: [0, 1 / 3, 2 / 3, 1].map((u) => at(a + (b - a) * u).p), alpha: alpha * (1 - age) * Math.min(1, (b - a) / (0.3 * each)), wide: S.width * (1 + 0.8 * age) });
  }
  return out;
}
