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
