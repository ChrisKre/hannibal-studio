/**
 * The commander's banner on the campaign map (#417): who has one, its size, how its cloth moves and where its foot stands. When it
 * shows and how large is said by the army it leads (src/scene/host.ts); draw.ts draws it.
 */
import style from "../../../data/block-style.json" with { type: "json" };
import type { Footing } from "../../scene/block-ground.ts";
import type { Pair } from "../../scene/model.ts";
import { LEADERS } from "../../scene/settings.ts";
import { ease } from "../kit.ts";

const L = style.campaign.men.leader;
/** Everyone who can lead an army on the campaign map: the series' own leaders, or those of data/block-style.json. */
export const COMMANDERS: Record<string, { name: string; side: string }> = LEADERS ?? { ...style.portraits.people, ...style.banner.letters };
/** A banner's half width at its bar and its height to the top of the sign on its pole, in widths of its cloth. */
export const BANNER = { half: 0.65, tall: 2.55 };

/** A leader's banner on the map: its foot on the ground, the width of its cloth in metres, how far it is set up, how large it is (0 small to 1), how much it goes (0 stands, 1 marches). */
export interface LeaderStand {
  of: string;
  person: string;
  name: string;
  /** His men's number in words, or nothing where no source gives one. */
  number: string;
  x: number;
  y: number;
  z: number;
  side: number;
  alpha: number;
  large: number;
  go: number;
  /** How far what hangs loose lags behind the pole, to the east and to the north, about -1 to 1 (`swingOf`). */
  swing?: Pair;
}
/**
 * How far something loose lags behind its pole now, worked out from the way of the last four seconds alone: it stays back when the
 * army sets off, swings past when it halts, and comes to rest. `was` gives the place `ago` seconds before, `wide` the picture's width.
 */
export function swingOf(was: (ago: number) => Pair, wide: number): Pair {
  const [step, full] = [0.05, 0.014 * wide];
  const v = (ago: number): Pair => {
    const [a, b] = [was(ago + 0.15), was(ago - 0.15 < 0 ? 0 : ago - 0.15)];
    const s = ago < 0.15 ? ago + 0.15 : 0.3;
    const [x, y] = [(b[0] - a[0]) / s / full, (b[1] - a[1]) / s / full];
    const m = Math.max(1, Math.hypot(x, y) / 1.5);
    return [x / m, y / m];
  };
  let last = v(4);
  const [p, q]: [number, number][] = [[0, 0], [0, 0]];
  const [w, damp, push, drag] = [3.1, 0.2, 1.5, 0.16];
  for (let ago = 4 - step; ago > -1e-9; ago -= step) {
    const now = v(Math.max(0, ago));
    for (const k of [0, 1] as const) {
      q[k] += -push * (now[k] - last[k]) - step * (w * w * (p[k] + drag * now[k]) + 2 * damp * w * q[k]);
      p[k] += step * q[k];
    }
    last = now;
  }
  return p;
}
/** How wide the cloth of a leader's banner is, as a share of the picture's width: `large` from 0 (beside others) to 1 (the story is about him). */
export const leaderWide = (large: number): number => L.small + (L.large - L.small) * large;
/**
 * How far a point of a banner's cloth is moved sideways and towards the camera, in widths of the cloth: `x` across it from its
 * middle, `d` down from its bar, `wind` 0 to 1. The part with the portrait only swings a little, all of one piece: seen from
 * above, a wave there would stretch the face. Below it the points or the fringe wave.
 */
export function clothAt(x: number, d: number, wind: number, t: number): Pair {
  const free = ease((d - 0.85) / 0.55);
  return [wind * (0.012 * d * Math.sin(1.7 * t) + 0.02 * free * Math.sin(3.4 * t - 1)), 0.09 * d + 0.11 * free * wind * Math.sin(6 * x - 4 * t)];
}
/** Where a banner's foot is felt for, in widths of its cloth: rings round it, close enough that no summit slips between two points. */
const FEELS: readonly Pair[] = [[0, 1], [0.3, 6], [0.6, 12], [0.9, 18]].flatMap(([r, n]) => Array.from({ length: n! }, (_, i): Pair => [r! * Math.cos((2 * Math.PI * i) / n!), r! * Math.sin((2 * Math.PI * i) / n!)]));
/**
 * The foot of a banner: among mountains it stands higher than the land right under it, so that no ridge cuts the cloth. High land
 * counts for more, and less the farther off it is, so the banner rises and sinks gently as it goes and does not hop at each summit.
 */
export function bannerFoot(on: Footing, x: number, y: number, side: number): number {
  const round = FEELS.map(([p, q]) => ({ h: on.height(x + side * p, y + side * q), w: 1 - (p * p + q * q) }));
  const low = Math.min(...round.map((r) => r.h));
  // A mean in which the high land weighs more.
  let [sum, all] = [0, 0];
  for (const { h, w } of round) {
    const k = w * (1e-6 + (h - low) / side);
    sum += k * h;
    all += k;
  }
  return sum / all;
}
