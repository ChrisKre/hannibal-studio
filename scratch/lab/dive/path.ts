/**
 * The way of the camera for both dives (issue 978), in metres of the stage rhone-crossing. The far map follows with the
 * same place and width through the two projections, so both pictures of a second show the same piece of land.
 */
export const W = 960, H = 540, FPS = 25, SECONDS = 6;
/** One layout unit up the picture is this many times the metres of one across: the studio's camera looks down at 60 degrees. */
export const LEAN = 1 / Math.sin(Math.PI / 3);
export const cl = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const sm = (v: number, a: number, b: number): number => { const x = cl((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const FAR = 300000, NEAR = 24000;
/** Slow in, slow out, one pace between: the integral of a trapezoid. */
function ease(x: number): number { const a = 0.24, b = 0.3, v = 1 / (1 - (a + b) / 2); return x < a ? (v * x * x) / (2 * a) : x > 1 - b ? 1 - (v * (1 - x) ** 2) / (2 * b) : v * (x - a / 2); }
export interface Cam { x: number; y: number; wide: number }
export function camera(t: number): Cam {
  const k = ease(cl((t - 0.4) / (SECONDS - 0.9))), wide = FAR * (NEAR / FAR) ** k;
  // Over the lower valley first a little up the river, then down along it to the standoff.
  const at = (a: number, b: number, c: number) => { const u = sm(k, 0, 0.55), v = sm(k, 0.42, 0.98); return (a + (b - a) * u) * (1 - v) + c * v; };
  return { x: at(6000, 1500, -4800), y: at(-9000, 1500, -12000), wide };
}
