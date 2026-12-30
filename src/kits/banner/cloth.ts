/**
 * How the cloth of a commander's banner lies at a second: it flies from its pole to the east, in the wind of src/kits/wind.ts, and
 * lags behind when the pole sets off or halts. It is laid piece by piece at an angle, so it keeps its length and never stretches.
 */
import { flutterAt } from "../wind.ts";

export interface Blow {
  t: number;
  /** How hard it blows (`Air.wind`), and the swell of the gust now, 0 to 1. */
  wind: number;
  gust: number;
  /** How far the cloth lags behind its pole, to the east and to the north (`swingOf`). */
  swing: readonly [number, number];
  /** Tells one commander's cloth from the next. */
  seed: number;
}
/** Lengths in widths of a banner (`LeaderStand.side`): the upper corner at the pole, the way to the free end, the height; `taper`: how much narrower the free end is; `still`: the share beside the pole, with the portrait, that hardly waves. */
export const FLAG = { x: 0.03, y: 2.2, z: 0.05, long: 1.95, tall: 1, taper: 0.2, still: 0.5 };
/** Pieces along the cloth and across it. */
export const PIECES = [56, 12] as const;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Every point of the cloth, three numbers each: along it from the pole, and at each step from the upper edge down. */
export function flagAt({ t, wind, gust, swing: [east, north], seed }: Blow, out = new Float32Array((PIECES[0] + 1) * (PIECES[1] + 1) * 3)): Float32Array {
  const [nu, nv] = PIECES;
  const { long, tall, taper, still } = FLAG;
  // Going east with the wind it slackens, going west it is drawn tight.
  const f = clamp(wind * (0.72 + 0.62 * gust) - 0.42 * clamp(east, -1, 1), 0.12, 1.25);
  const slack = 1 - clamp(f / 1.05);
  const d = long / nu;
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    let [x, y, z] = [FLAG.x, FLAG.y - v * tall, FLAG.z];
    for (let i = 0; i <= nu; i++) {
      out.set([x, y, z], 3 * (i * (nv + 1) + j));
      const s = i / nu;
      const free = clamp((s - still) / (1 - still));
      // The wave runs outwards, a little later at the lower edge, so that the folds lie aslant.
      const turn = (0.5 + 1.1 * f) * flutterAt(0.18 + 0.95 * free, t - 0.16 * v, seed) * (0.1 + 0.9 * free) + 0.5 * north * (0.3 + s);
      const down = slack * (0.06 + 0.72 * s * Math.sqrt(s)) + 0.06 * s + 0.12 * free * flutterAt(0.7, 0.55 * t + 0.5 * v, seed + 3) + 0.16 * Math.abs(east) * s;
      x += d * Math.cos(turn) * Math.cos(down);
      y += (v - 0.5) * tall * taper * (1 / nu) - d * Math.sin(down);
      z += d * Math.sin(turn) * Math.cos(down);
    }
  }
  return out;
}
