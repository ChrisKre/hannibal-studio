/**
 * The wind over the map, one for everything that moves in it: banners, ribbons of speech. It blows from west to east, as smoke
 * drifts. How hard it blows says the weather (`Air.wind`). Worked out from the second and a seed alone, so the same second gives the same picture. A guess: no source gives a wind.
 */
const hash = (i: number, seed: number): number => {
  const v = Math.sin(i * 127.1 + seed * 311.7 + 3.3) * 43758.5453;
  return v - Math.floor(v);
};
const swell = (t: number, seed: number): number => {
  const i = Math.floor(t);
  const f = t - i;
  return hash(i, seed) + (hash(i + 1, seed) - hash(i, seed)) * f * f * (3 - 2 * f);
};
/** The slow swell of gusts, 0 to 1; one comes about every four seconds. */
export const gustAt = (t: number, seed = 0): number => 0.72 * swell(t / 3.7, seed) + 0.28 * swell(t / 1.3, seed + 9);
/** The wave that runs along a cloth or ribbon in the wind, about -1 to 1: `s` is the way from its fixed end, 0, to its free end, 1. It is still at the fixed end. */
export const flutterAt = (s: number, t: number, seed = 0): number =>
  Math.min(1, 0.12 + 1.1 * s) * (0.68 * Math.sin(8.8 * s - 5 * t + 6.3 * hash(1, seed)) + 0.32 * Math.sin(15.4 * s - 8.7 * t + 6.3 * hash(2, seed)));
