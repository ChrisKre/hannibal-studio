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
/**
 * The way for D: the same as above for a second and a half, then faster, because the close map only has to open on its spot.
 * It rests on the standoff from about second 3.8, with a last slow push.
 */
export const T0 = 1.48;
const T1 = 3.8, REST = 25200;
export function cameraD(t: number): Cam {
  if (t <= T0) return camera(t);
  const a = camera(T0), h = 0.02, v = (Math.log(a.wide) - Math.log(camera(T0 - h).wide)) / h, u = cl((t - T0) / (T1 - T0)), d = T1 - T0, end = -0.05;
  const la = Math.log(a.wide), lb = Math.log(REST), l = la * (2 * u ** 3 - 3 * u * u + 1) + v * d * (u ** 3 - 2 * u * u + u) + lb * (3 * u * u - 2 * u ** 3) + end * d * (u ** 3 - u * u);
  const wide = t < T1 ? Math.exp(l) : NEAR + (REST - NEAR) * (1 - cl((t - T1) / (SECONDS - T1))) ** 1.8, k = sm(t, T0, 3), p = camera(Math.min(t, T0 + 0.5));
  return { x: p.x + (-4800 - p.x) * k, y: p.y + (-12000 - p.y) * k, wide };
}
/** From here on the close map of D is drawn picture by picture; before, its first picture is shown smaller. It is then narrower than 44 km. */
export const FIRST = Array.from({ length: SECONDS * FPS }, (_, n) => n).find((n) => cameraD(n / FPS).wide < 44000)!;
