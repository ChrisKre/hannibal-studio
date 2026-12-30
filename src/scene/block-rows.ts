/**
 * How a unit keeps its order on uneven ground (#531). The camera looks down slanted, so a block on a bump appears farther
 * up the picture than its neighbours, and a block that tilts with every bump turns its sign away. A unit therefore keeps
 * its rows straight for the eye and leans with the wide shape of the land only. Places alone decide, never the unit, so
 * two foes at each other stay together. Everything still stands on the real ground.
 */
import { type Footing, TILT } from "./block-ground.ts";

/** A height on the ground moves a thing this much up the picture, counted in metres on level ground. */
const UP = 1 / Math.tan(TILT);
/** How far around a place its wide shape is taken, in block lengths, and how much of its slope a block shows. */
const AROUND = 7;
const LEAN = 0.5;
/** No block stands farther from its true place than this many block lengths. */
const MOST = 1.5;
/** Share of the radius, points on the ring, weight. */
const RINGS = [[0, 1, 1], [0.33, 8, 0.8], [0.66, 12, 0.45], [1, 16, 0.18]] as const;
const POINTS = RINGS.flatMap(([r, n, w]) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI), w] as const));
const ALL = POINTS.reduce((a, p) => a + p[2], 0);

/** The height of the land without its bumps. `L` is a block's length in metres. */
export function wideHeight(on: Footing, x: number, y: number, L: number): number {
  // A rampart is no hill: rows keep the shape of the land under it.
  const land = on.bare ?? on;
  let sum = 0;
  for (const [a, b, w] of POINTS) sum += w * land.height(x + a * AROUND * L, y + b * AROUND * L);
  return sum / ALL;
}

/** Where a block that belongs at x, y stands (its y), so that its row looks straight; never into the water. */
export function inRow(on: Footing, x: number, y: number, L: number): number {
  const want = y + UP * wideHeight(on, x, y, L);
  const land = on.bare ?? on;
  let at = y;
  for (let i = 0; i < 8; i++) at += 0.6 * (want - at - UP * land.height(x, at));
  const most = Math.min(MOST * L, 0.8 * Math.max(0, on.shore(x, y)));
  return most > 0 ? y + most * Math.tanh((at - y) / most) : y;
}

/** A block's upright on the wide shape of the land, and how deep its foot must reach to touch the ground all round. */
export function level(on: Footing, x: number, y: number, L: number): { up: [number, number, number]; foot: number } {
  const e = Math.max(12, L / 2);
  const wide = (dx: number, dy: number) => wideHeight(on, x + dx, y + dy, L);
  const [a, c] = [LEAN * (wide(-e, 0) - wide(e, 0)), LEAN * (wide(0, e) - wide(0, -e))];
  const l = Math.hypot(a, 2 * e, c);
  const foot = on.height(x, y) - Math.min(on.height(x - e, y), on.height(x + e, y), on.height(x, y - e), on.height(x, y + e));
  return { up: [a / l, (2 * e) / l, c / l], foot: Math.max(0, foot) };
}
