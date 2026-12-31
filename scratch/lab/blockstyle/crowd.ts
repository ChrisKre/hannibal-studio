/**
 * The crush of Cannae as pressure between bodies. 360 Roman blocks against 180 of foot and 45 of horse, in the ratio of the
 * armies (80,000 and 40,000 foot, 10,000 horse); no block is a counted number of men. The Romans are free bodies that push and
 * are pushed; Hannibal's lines go where the order says (the course is the script's, `mitte-sog` to `ende-kreis`). What comes
 * out by itself is the load that each Roman block carries on each of its four sides. Fixed steps, no chance: the same every time.
 */
import { cl, sm, mix, hash } from "/lab/kit.ts";
export const S = 80, NR = 360, END = 40, FPS = 30, KEEP = 9;
export interface Foe { kind: "gaul" | "iberian" | "african" | "horse"; at(t: number): [number, number, number] }
export const foes: Foe[] = [];
/** The ring, written down picture by picture while the crowd is worked out: half its width, its north side, how far its south side has come up. It closes until the crowd carries the load the order names. */
const ring = { half: new Float32Array(END * FPS + 60).fill(1130), north: new Float32Array(END * FPS + 60).fill(2300), lift: new Float32Array(END * FPS + 60) };
const of = (l: Float32Array, t: number) => { const f = Math.max(0, t * FPS), i = Math.min(l.length - 2, Math.floor(f)); return mix(l[i]!, l[i + 1]!, cl(f - i)); };
// The thin line: four deep, bent towards the Romans, then flat, then a pocket.
const bend = (t: number) => mix(250, -600, sm(t, 0.5, 13)), LINE = -20;
for (let k = 0; k < 4; k++) for (let i = 0; i < 23; i++) { const x0 = (i - 11) * 87; foes.push({ kind: i % 4 < 2 ? "gaul" : "iberian", at: (t) => { const n = x0 / 957, y = LINE + bend(t) * (1 - n * n) - 170 * n * n - k * 87 + of(ring.lift, t), jig = 7 * Math.sin(t * 2.1 + i * 1.3 + k); return [x0 * mix(1, 0.93, sm(t, 16, 26)), y + jig, 0]; } }); }
// The Libyans: beside the line at first, then up along both flanks and inwards. Later the hind men step out behind the others.
for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) foes.push({ kind: "african", at: (t) => { const up = sm(t, 6.5, 13), q = sm(t, 20 + 0.25 * i, 27 + 0.25 * i), back = i >= 7 ? q : 0, y = mix(-1050, -90, up) + (i - 7 * back) * 90 + 0.72 * of(ring.lift, t), stab = t > 13 ? 13 * Math.max(0, Math.sin(t * 2.6 + i * 1.9 + k)) : 0; return [sd * (of(ring.half, t) + (k + 3 * back) * 88 - (k === 0 ? stab : 0)), y, sd > 0 ? Math.PI : 0]; } });
// The horse come round from the west and shut the way out.
for (let k = 0; k < 2; k++) for (let i = 0; i < 22; i++) foes.push({ kind: "horse", at: (t) => { const w = Math.max(of(ring.half, t) + 40, 745), x1 = -w + ((i + 0.5) * 2 * w) / 22, late = 11.6 + (21 - i) * 0.05, q = sm(t, late, late + 5.4), out = 1 - q, dash = t > 18 ? 30 * Math.max(0, Math.sin(t * 1.3 + i * 2.4 + k)) : 0; return [mix(-3300 - 70 * (21 - i), x1, q), of(ring.north, t) + k * 122 + 520 * out + 260 * Math.sin(q * Math.PI) - dash, mix(-0.2, -Math.PI / 2, sm(q, 0.8, 1))]; } });

export interface Track { x: Float32Array; at(f: number, i: number, k: number): number; dead: Float32Array; load: Float32Array }
/** KEEP values for each Roman block and picture: x, y, turn, the load on its east, west, south and north side, its whole load, how many seconds dead. */
export function crowd(): Track {
  const n = NR, F = Math.round(END * FPS) + 2, out = new Float32Array(F * n * KEEP), x = new Float64Array(n), y = new Float64Array(n), vx = new Float64Array(n), vy = new Float64Array(n), turn = new Float64Array(n), side = new Float64Array(n * 4), soft = new Float64Array(n * 4), dead = new Float32Array(n).fill(-1);
  for (let i = 0; i < n; i++) { const c = i % 20, r = Math.floor(i / 20), g = Math.floor(c / 4) * 55 - 110; x[i] = (c - 9.5) * 90 + g + 8 * (hash(i, 1) - 0.5); y[i] = 420 + r * 96 + Math.floor(r / 6) * 90 + 8 * (hash(i, 2) - 0.5); }
  const SUB = 12, dt = 1 / (FPS * SUB), K = 90, REST = S * 1.02; const order: number[] = []; let load = new Float32Array(F);
  const big = Float64Array.from({ length: n }, (_, i) => 1 + 0.07 * (hash(i, 11) - 0.5));   // no two alike, so the load runs in chains
  const push = (i: number, dx: number, dy: number, R: number, w: number): void => {   // boxes with round corners: the fourth power of the distance
    const ax = Math.abs(dx), ay = Math.abs(dy); if (ax > R || ay > R) return; const d = Math.sqrt(Math.sqrt(ax ** 4 + ay ** 4)); if (d >= R || d < 1e-6) return; const f = K * (R - d) * w; let gx = (ax / d) ** 3 * Math.sign(dx), gy = (ay / d) ** 3 * Math.sign(dy); const l = Math.hypot(gx, gy); gx /= l; gy /= l;
    fx[i]! += f * gx; fy[i]! += f * gy; if (gx < 0) side[i * 4]! += -f * gx; else side[i * 4 + 1]! += f * gx; if (gy > 0) side[i * 4 + 2]! += f * gy; else side[i * 4 + 3]! += -f * gy; };
  const fx = new Float64Array(n), fy = new Float64Array(n), CEL = 100, grid = new Map<number, number[]>();
  for (let s = 0; s < F * SUB; s++) {
    const t = s * dt, fo = s % 4 === 0 || s < 2 ? (fs = foes.map((q) => q.at(t))) : fs; grid.clear(); const key = (a: number, b: number) => (Math.floor(a / CEL) + 500) * 2000 + Math.floor(b / CEL) + 500;
    for (let i = 0; i < n; i++) if (dead[i]! < 0) { const k = key(x[i]!, y[i]!); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
    fo.forEach((q, j) => { const k = key(q[0], q[1]); (grid.get(k) ?? grid.set(k, []).get(k)!).push(-1 - j); });
    fx.fill(0); fy.fill(0); side.fill(0); const held = sm(t, 15, 20), near = new Float32Array(n);
    for (let i = 0; i < n; i++) { if (dead[i]! >= 0) continue;
      // Everybody wants to where the line gives way; later, away from the men who strike at him.
      const tx = -x[i]! * 0.55, ty = -900 - y[i]!, l = Math.hypot(tx, ty) || 1, go = 120 * sm(t, 0.2 + hash(i, 3) * 0.6, 2.5) * (1 - held) * (0.75 + 0.5 * hash(i, 4)); fx[i]! += (go * tx) / l; fy[i]! += (go * ty) / l;
      const [a, b] = [Math.floor(x[i]! / CEL), Math.floor(y[i]! / CEL)]; for (let p = a - 1; p <= a + 1; p++) for (let q = b - 1; q <= b + 1; q++) for (const j of grid.get((p + 500) * 2000 + q + 500) ?? []) { if (j === i) continue; if (j >= 0) push(i, x[i]! - x[j]!, y[i]! - y[j]!, (REST * (big[i]! + big[j]!)) / 2, 1); else { const o = fo[-1 - j]!, dx = x[i]! - o[0], dy = y[i]! - o[1]; push(i, dx, dy, S * 1.08, 2.2); if (Math.abs(dx) < 150 && Math.abs(dy) < 150) near[i]! += 1; } }
      if (near[i]! > 0 && held > 0) { const e = Math.hypot(x[i]!, y[i]! - 450) || 1; fx[i]! -= (90 * held * x[i]!) / e; fy[i]! -= (90 * held * (y[i]! - 450)) / e; } }
    for (let i = 0; i < n; i++) { if (dead[i]! >= 0) continue; const k = 1 - Math.exp(-dt * 14); vx[i]! += (fx[i]! * 0.7 - vx[i]!) * k; vy[i]! += (fy[i]! * 0.7 - vy[i]!) * k; const v = Math.hypot(vx[i]!, vy[i]!), m = v > 130 ? 130 / v : 1; x[i]! += vx[i]! * m * dt; y[i]! += vy[i]! * m * dt; const torque = (side[i * 4]! - side[i * 4 + 1]!) * 0.00002 * (hash(i, 6) - 0.5); turn[i] = cl(turn[i]! + torque * dt * 60, -0.09, 0.09); for (let c = 0; c < 4; c++) soft[i * 4 + c]! += (side[i * 4 + c]! - soft[i * 4 + c]!) * (1 - Math.exp(-dt * 5)); }
    if (s % SUB) continue; const f = s / SUB;
    // From second 17 on the outermost fall, one after the other, faster and then slower.
    const want = Math.round(222 * sm(t, 16.5, 38.5) ** 0.9); while (order.length < want) { let b = -1, w = -1; for (let i = 0; i < n; i++) if (dead[i]! < 0 && near[i]! > 0) { const v = near[i]! + 2.5 * hash(i, f % 7, 8); if (v > w) (w = v), (b = i); } if (b < 0) break; dead[b] = t; order.push(b); }
    let sum = 0; for (let i = 0; i < n; i++) { const o = (f * n + i) * KEEP, e = i * 4, all = soft[e]! + soft[e + 1]! + soft[e + 2]! + soft[e + 3]!; if (dead[i]! >= 0) for (let c = 0; c < 4; c++) soft[e + c]! *= 0.93; out.set([x[i]!, y[i]!, turn[i]!, soft[e]!, soft[e + 1]!, soft[e + 2]!, soft[e + 3]!, all, dead[i]! >= 0 ? t - dead[i]! : -1], o); sum += all; } load[f] = sum / Math.max(1, n - order.length);
    // The ring draws in where the crowd still gives way.
    const goal = t < 20 ? mix(160, 620, sm(t, 11, 19)) : mix(620, 430, sm(t, 26, 38)), want2 = cl(1 - load[f]! / goal), e = f + 1; let top = -1e9; for (let i = 0; i < n; i++) if (dead[i]! < 0) top = Math.max(top, y[i]!);
    const inn = t < 8.5 ? 0 : t < 15 ? cl((ring.half[f]! - 875) / 200) * 95 : 62 * want2, dn = t < 12.5 ? 0 : cl((ring.north[f]! - top - 95) / 150) * 210 + (t > 17 ? 75 * want2 : 0), upw = t < 17 ? 0 : 30 * want2;
    ring.half.fill(Math.max(560, ring.half[f]! - inn / FPS), e); ring.north.fill(ring.north[f]! - dn / FPS, e); ring.lift.fill(ring.lift[f]! + upw / FPS, e);
  }
  return { x: out, at: (f, i, k) => out[(f * n + i) * KEEP + k]!, dead, load };
}
let fs: [number, number, number][] = [];
