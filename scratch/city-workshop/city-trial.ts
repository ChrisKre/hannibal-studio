/**
 * TRIAL (city workshop, 29 Dec 2026): cities that stand on the real ground instead of on a plate of their own.
 * Three ways: "grown" (many small houses laid over the land), "hill" (the land itself rises under the city),
 * "landmark" (one great building on its rock, few houses). Every outline, hill, house and height is invented.
 */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { H } from "../scene/blocks.ts";
import type { Footing } from "../scene/block-ground.ts";
import { CITY_WIDE, type CityStand, MAP } from "../scene/block-map.ts";
import { paint, roof, shade } from "./block-shapes.ts";
import { fbm } from "./ground-shapes.ts";

export type Way = "today" | "grown" | "hill" | "landmark" | "chosen";
export interface CityState { grow?: number; rise?: number; turn?: number; to?: string; from?: string; lamp?: number; burn?: number; siege?: number; by?: string }
export const TRIAL: { way: Way; states: Record<string, CityState>; size: number; ink: boolean } = { way: "today", states: {}, size: 1, ink: false };

type P2 = [number, number];
interface Plan { outline: P2[]; hills: [number, number, number, number][]; main: [number, number, number]; more?: P2[]; citadel?: P2[]; harbour?: [number, number, number]; red: number; grid?: boolean; flat?: boolean; seed: number }
const oval = (rx: number, ry: number, n: number): P2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; const k = 1 + 0.07 * Math.sin(a * 3 + 2) + 0.042 * Math.sin(a * 5 + 4); return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; });
const PLANS: Record<string, Plan> = {
  carthage: { seed: 3, red: 0.35, outline: [[-17, 12], [-9, 17], [2, 16], [12, 11], [19, 3], [17, -6], [10, -13], [1, -17], [-6, -14], [-13, -6], [-18, 2]], hills: [[-1, 4, 9, 6]], main: [-1, 4, 0.25], more: [[-8, -2], [6, 6]], harbour: [7, -6.5, 5] },
  rome: { seed: 11, red: 0.85, outline: oval(17, 15, 22), hills: [[-6, -1, 4.6, 5], [-1, -6, 5, 3.8], [4, -1, 5, 3.4], [8, 5, 5.6, 3.6], [2, 8, 5.4, 3.4], [7, -7, 5, 3.2], [-4, 6, 4.8, 3]], main: [-6, -1, -0.35], more: [[-1, 8], [-1, -6]] },
  "new-carthage": { seed: 21, red: 0.4, outline: [[-11, 5], [-5, 9], [3, 9], [10, 5], [12, -1], [8, -7], [1, -9], [-6, -8], [-11, -3]], hills: [[5, -2, 5, 5], [-5, -3, 4.4, 3.6], [-3, 5, 4, 3], [3, 5, 3.8, 2.8]], main: [5, -2, 0.3], citadel: [[-5, -3]] },
  saguntum: { seed: 31, red: 0.45, outline: [[-14, -3], [-14, 3], [-8, 5.5], [2, 5], [10, 4.6], [14, 1.5], [11, -4], [2, -6], [-7, -5]], hills: [[-5, 0, 8, 7.5], [4, 0, 8, 5.5], [10, 0, 5, 3]], main: [-5, 0.4, 0.2], citadel: [[-8.6, -1.8], [-8, 2.6], [-1, 2.4], [-1.4, -2.2]] },
  syracuse: { seed: 41, red: 0.7, outline: [[-14, 1], [-10, 9], [0, 11], [7, 6], [7, 1], [12, -3], [14, -9], [10, -11], [6, -6], [0, -2], [-7, -4]], hills: [[-5, 5, 9, 4.4]], main: [-4, 5.4, 0.1], more: [[10.4, -7]] },
  massalia: { seed: 51, red: 0.7, outline: [[-9, -1], [-7, 6], [1, 8], [8, 5], [9, -1], [4, -3.5], [-3, -3.5]], hills: [[-3, 3, 5, 3.6], [4, 3, 4, 2.6]], main: [-3, 3, 0.1] },
  capua: { seed: 61, red: 0.85, grid: true, flat: true, outline: [[-8.5, -6], [-8.5, 6], [0, 6.6], [8.5, 6], [8.5, -6], [0, -6.4]], hills: [], main: [0, 0, 0] },
  tarentum: { seed: 71, red: 0.75, outline: [[-10, 2], [-5, 5.6], [4, 5], [10, 1], [7, -3.6], [-2, -4.6], [-8, -2.6]], hills: [[-7, 1, 4, 2.4]], main: [-6.4, 1, 0.2] },
};
const [STONE, PLASTER, PALE] = ["#6a5f4b", "#7d6e55", "#94856a"];
const ROOFS = ["#74452f", "#7d5236", "#5f4130", "#6b5138"];
const ss = (a: number, b: number, v: number) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };

export interface Built { town: T.BufferGeometry; k: number; ground: (x: number, y: number) => number; radius: (a: number) => number; ox: number; oy: number; bump: (x: number, y: number) => number }
const built = new Map<string, Built>();

/** The city worked out for the land it stands on. All in the model's units (41 across Rome); k metres each. */
export function builtCity(c: CityStand, on: Footing, way: Way): Built {
  const key = `${way} ${c.id} ${Math.round(c.wide)}`;
  let b = built.get(key);
  if (!b) built.set(key, (b = make(c, on, way)));
  return b;
}
function make(c: CityStand, on: Footing, way: Way): Built {
  const plan = PLANS[c.id]!;
  const k = c.wide / CITY_WIDE;
  const kt = k * MAP.city_tall;
  const tall = way === "hill", mark = way === "landmark", pick = way === "chosen";
  // Houses are the same size on the picture in every city: a large city has more of them, not larger ones.
  const s = 1 / MAP.city_ranks[c.rank - 1]!;
  // The spot lies in the city, but the city spreads to where there is land: its middle moves as little as it must.
  const O = plan.outline.map(([x, y]) => [x * 1.1, y * 1.1] as P2);
  const size = Math.max(...O.map((q) => Math.hypot(...q)));
  let [ox, oy, best] = [0, 0, -1e9];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const [x, y] = [(i / 6) * size * 0.95, (j / 6) * size * 0.95];
    let land = 0;
    for (let n = 0; n < 60; n++) { const a = n * 2.4, r = size * 0.95 * Math.sqrt(n / 60); if (on.shore(c.x + (x + Math.cos(a) * r) * k, c.y + (y + Math.sin(a) * r) * k) > 1.2 * k) land++; }
    const v = Math.min(land / 60, 0.93) - 1.25 * Math.hypot(x, y) / size - (on.shore(c.x + x * k, c.y + y * k) < 3 * k ? 1 : 0);
    if (v > best) [ox, oy, best] = [x, y, v];
  }
  const [CX, CY] = [c.x + ox * k, c.y + oy * k];
  // A lake is no coast: water with land nearly all round it does not hold the city back.
  const shore = (x: number, y: number) => {
    const d = on.shore(CX + x * k, CY + y * k) / k;
    if (d > 2.3) return d;
    let n = 0;
    for (let i = 0; i < 8; i++) if (on.shore(CX + (x + 5 * Math.cos(i * 0.785)) * k, CY + (y + 5 * Math.sin(i * 0.785)) * k) > 0) n++;
    return n >= 7 ? 2.3 : d;
  };
  // How far the walls reach in each direction: the plan's outline, drawn in where the sea begins.
  const N = 96;
  const reach: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * Math.PI, [dx, dy] = [Math.cos(a), Math.sin(a)];
    let r = 4;
    for (let j = 0; j < O.length; j++) {
      const [p, q] = [O[j]!, O[(j + 1) % O.length]!];
      const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
      const d = dx * ey - dy * ex;
      if (Math.abs(d) < 1e-9) continue;
      const t = (p[0] * ey - p[1] * ex) / d, u = (p[0] * dy - p[1] * dx) / d;
      if (t > 0 && u >= 0 && u <= 1) r = Math.max(r, t);
    }
    if (mark) r *= 0.8;
    let far = r;
    for (let t = 1; t <= r; t += 0.4) if (shore(dx * t, dy * t) < 0.9) { far = t - 0.4; break; }
    reach.push(Math.max(2.6 * s, far));
  }
  for (let n = 0; n < 2; n++) { const old = [...reach]; for (let i = 0; i < N; i++) reach[i] = Math.min(old[i]! + 0.4, (old[(i + N - 1) % N]! + 2 * old[i]! + old[(i + 1) % N]!) / 4); }
  const radius = (a: number) => { const f = ((a / (2 * Math.PI)) % 1 + 1) % 1 * N; const i = Math.floor(f); return reach[i % N]! * (1 - f + i) + reach[(i + 1) % N]! * (f - i); };
  const q = (x: number, y: number) => Math.hypot(x, y) / radius(Math.atan2(y, x));
  const swell = plan.hills;
  const f = 0.35 + 0.65 * Math.min(1, size / 18);
  const rise = (x: number, y: number): number => {
    const e = q(x, y) + 0.22 * (fbm(x / 5 + 40, y / 5 + plan.seed * 3, 1, 5) - 0.5);
    const coast = ss(0.1, 1.9, shore(x, y));
    const up = swell.reduce((m, [X, Y, r, h]) => Math.max(m, h * ss(1, 0, Math.hypot(x - X, y - Y) / (r * 1.25))), 0);
    const inside_ = ss(1.12, 0.8, e);
    if (tall) return coast * f * (ss(1.5, 0.88, e) * (plan.flat ? 3 : 5.4) + inside_ * up * 0.78 + ss(1.6, 1, e) * 1.3 * fbm(x / 2.2, y / 2.2, 1, 9));
    if (mark) { const [X, Y] = plan.main; const d = Math.hypot(x - X, y - Y) + 1.8 * (fbm(x / 1.8, y / 1.8 + 7, 1, 3) - 0.5); return coast * ((plan.flat ? 2.6 : 6.4) * s * ss(4.8 * s, 2.3 * s, d) + inside_ * 0.8); }
    if (pick) return coast * (ss(1.3, 0.9, e) * (plan.flat ? 1.5 : 2.6) + inside_ * up * 0.95 + ss(1.6, 1, e) * 0.8 * fbm(x / 2.2, y / 2.2, 1, 9));
    return coast * inside_ * up * 0.42;
  };
  // The land under the city is levelled to its higher parts, so that no slope hides half of it in shadow.
  const own = (x: number, y: number) => on.height(CX + x * k, CY + y * k);
  const levels: number[] = [];
  for (let n = 0; n < 200; n++) { const a = n * 2.4, r = radius(a) * Math.sqrt(n / 200) * 0.95; levels.push(own(Math.cos(a) * r, Math.sin(a) * r)); }
  levels.sort((a, b) => a - b);
  const level = levels[Math.floor(levels.length * 0.6)]!;
  const bump = (x: number, y: number) => { const h = own(x, y); const f = ss(1.45, 0.88, q(x, y)) * ss(0.1, 2.2, shore(x, y)); const [X, Y, R] = plan.harbour ?? [0, 0, -9]; const dry = plan.harbour ? ss(R * 0.95, R + 1.5, Math.hypot(x - X, y - Y)) : 1; return dry * ((f * (level - h)) / kt + rise(x, y)); };
  const ground = (x: number, y: number) => own(x, y) + bump(x, y) * kt;

  const L: T.BufferGeometry[] = [];
  /** One piece: made round 0 with its foot at 0 (units, height too), set on the ground at x, y. */
  const put = (g: T.BufferGeometry, x: number, y: number, o: { own?: number; lamp?: number; late?: number; z?: number } = {}) => {
    const n = g.attributes.position.count;
    const b = bump(x, y) * kt;
    const z = o.z ?? ground(x, y);
    const p = g.attributes.position;
    for (let i = 0; i < n; i++) p.setXYZ(i, (p.getX(i) + x) * k, p.getY(i) * kt + z, (p.getZ(i) - y) * k);
    g.computeVertexNormals();
    const a = new Float32Array(n * 4), e = new Float32Array(n * 2);
    const order = (o.late ?? 0.75 * Math.min(1, q(x, y))) + 0.08 * H(Math.round(x * 9), Math.round(y * 9));
    for (let i = 0; i < n; i++) { a.set([order, z, b, 0], i * 4); e.set([o.own ?? 0, o.lamp ?? 0], i * 2); }
    g.setAttribute("pop", new T.BufferAttribute(a, 4));
    g.setAttribute("tell", new T.BufferAttribute(e, 2));
    L.push(g);
  };
  /** A body that reaches into the slope, darker at its foot as if it stood in the dust. */
  const body = (l: number, h: number, w: number, colour: string, light: number, turn: number, deep = 2) => {
    const g = new T.BoxGeometry(l, h + deep, w);
    g.translate(0, (h - deep) / 2, 0);
    if (turn) g.rotateY(turn);
    return paint(g, (_x, y) => shade(colour, light * (y > h * 0.5 ? 1 : 0.55)));
  };
  const house = (x: number, y: number, l: number, w: number, h: number, turn: number, seed: number, big = 1) => {
    const lamp = H(seed, 21) < 0.55 ? 0.35 + 0.65 * H(seed, 22) : 0;
    put(body(l, h, w, PLASTER, (1.12 + 0.5 * H(seed, 2)) * big, turn), x, y, { lamp });
    if (H(seed, 3) < plan.red) put(roof(l * 1.16, 0.75 * w * 0.62, w * 1.22, 0, h, 0, shade(ROOFS[Math.floor(H(seed, 11) * 4)]!, 1.15 + 0.55 * H(seed, 12)), turn), x, y, { });
    else { const g = new T.BoxGeometry(l * 0.8, 0.1, w * 0.76); g.translate(0, h + 0.06, 0); g.rotateY(turn); put(paint(g, shade(PLASTER, 0.62)), x, y); }
  };
  const temple = (x: number, y: number, z0: number, l: number, turn: number, own: boolean) => {
    const w = l * 0.62, h = l * 0.42;
    const step = new T.BoxGeometry(l * 1.25, 1.4, w * 1.35); step.translate(0, -0.35, 0); step.rotateY(turn);
    put(paint(step, shade(PALE, 0.95)), x, y, { late: z0 });
    // Columns: dark gaps on pale walls read as a colonnade.
    put(body(l * 0.8, h + 0.3, w * 0.74, PALE, 0.5, turn, 0.2), x, y, { late: z0, lamp: 1 });
    const n = 6;
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const g = new T.CylinderGeometry(0.055 * l, 0.06 * l, h, 6); g.translate((i / (n - 1) - 0.5) * l * 0.98, 0.35 + h / 2, e * w * 0.5); g.rotateY(turn); put(paint(g, shade(PALE, 1.35)), x, y, { late: z0 }); }
    for (let i = 1; i < 3; i++) for (const e of [-1, 1]) { const g = new T.CylinderGeometry(0.055 * l, 0.06 * l, h, 6); g.translate(e * l * 0.49, 0.35 + h / 2, (i / 3 - 0.5) * w); g.rotateY(turn); put(paint(g, shade(PALE, 1.35)), x, y, { late: z0 }); }
    put(roof(l * 1.16, l * 0.24, w * 1.3, 0, h + 0.35, 0, own ? "#ffffff" : shade(ROOFS[1]!, 1.2), turn), x, y, { late: z0, own: own ? 1 : 0 });
  };
  const flag = (x: number, y: number, h: number, size: number) => {
    const pole = new T.CylinderGeometry(0.09 * s, 0.09 * s, h, 4); pole.translate(0, h / 2, 0); put(paint(pole, "#4a3826"), x, y, { late: 0.9 });
    const f = new T.BoxGeometry(size, size * 0.62, 0.06); f.translate(size / 2, h - size * 0.3, 0); put(paint(f, "#ffffff"), x, y, { late: 0.9, own: 1 });
  };
  const [mx, my, mt] = plan.main;
  if (plan.harbour) {
    let near = 1e9, at = 0;
    for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI, d = shore(Math.cos(a) * reach[i]!, Math.sin(a) * reach[i]!) + (Math.sin(a) > 0.3 ? 3 : 0); if (d < near) near = d, at = a; }
    const hr = 4.6, d = Math.max(hr + 5, radius(at) - hr * 0.72);
    plan.harbour = [Math.cos(at) * d, Math.sin(at) * d, hr];
  }
  const big = (mark ? 7.6 : tall ? 4.4 : 4.2) * s;
  const free: [number, number, number][] = [[mx, my, big * 0.78], ...(plan.more ?? []).map(([x, y]) => [x, y, 2 * s] as [number, number, number]), ...(plan.citadel ?? []).map(([x, y]) => [x, y, 1.1 * s] as [number, number, number])];
  if (plan.harbour) free.push([plan.harbour[0], plan.harbour[1], plan.harbour[2] * 1.12]);

  // ---------- walls and towers, on the ground they run over
  const wallH = (mark ? 1.1 : tall ? 1.7 : 1.35) * s, wide = 0.62 * s;
  const steps = Math.round(180 / s);
  let since = 0;
  const gates = [0.13, 0.46, 0.8].map((g) => Math.round(g * steps));
  if (!mark) for (let i = 0; i < steps; i++) {
    const [a, b2] = [(i / steps) * 2 * Math.PI, ((i + 1) / steps) * 2 * Math.PI];
    const [p, r] = [[Math.cos(a) * radius(a), Math.sin(a) * radius(a)], [Math.cos(b2) * radius(b2), Math.sin(b2) * radius(b2)]] as [P2, P2];
    const l = Math.hypot(r[0] - p[0], r[1] - p[1]), turn = Math.atan2(r[1] - p[1], r[0] - p[0]);
    const late = 0.62 + 0.36 * (i / steps);
    if (!gates.includes(i)) put(body(l + 0.25, wallH * (0.95 + 0.1 * H(i, plan.seed)), wide, STONE, 1.05 + 0.18 * H(i, 5), turn, 1.6), (p[0] + r[0]) / 2, (p[1] + r[1]) / 2, { late });
    since += l;
    if (since > 4.6 * s) {
      since = 0;
      const h = wallH * (1.75 + 0.3 * H(i, 8));
      put(body(1.25 * s, h, 1.25 * s, STONE, 1.22, turn, 1.6), r[0], r[1], { late, lamp: 0.8 });
      const top = new T.BoxGeometry(1.5 * s, 0.32 * s, 1.5 * s); top.translate(0, h, 0); top.rotateY(turn); put(paint(top, shade(STONE, 1.5)), r[0], r[1], { late });
    }
  }
  // ---------- the houses
  const step = (mark ? 2.5 : 1.86) * s;
  const seed0 = plan.seed;
  for (let j = -24; j <= 24; j++) for (let i = -24; i <= 24; i++) {
    const n = (i + 40) * 101 + j + 40 + seed0 * 977;
    // Rows bend with the land; a colony keeps its straight streets.
    const bend = plan.grid ? 0 : 0.9 * (fbm(i / 7 + seed0, j / 7, 1, 13) - 0.5);
    const [gx, gy] = [i * step * 1.1 + (plan.grid ? (i > 0 ? 0.5 : i < 0 ? -0.5 : 0) : (H(n) - 0.5) * 0.7 * s), j * step * 0.94 + (plan.grid ? 0 : (H(n, 1) - 0.5) * 0.6 * s)];
    const [x, y] = [gx * Math.cos(bend) - gy * Math.sin(bend), gx * Math.sin(bend) + gy * Math.cos(bend)];
    const e = q(x, y);
    // Outside the walls a few more along the roads, thinning out.
    const out = e > 0.93;
    if (out && (e < 1.12 || e > 1.75 || H(n, 4) < 0.8 + 0.35 * (e - 1.1) || (mark ? false : false))) continue;
    if (shore(x, y) < (out ? 1.4 : 0.7) || free.some(([a, b, r]) => Math.hypot(x - a, y - b) < r + 0.4 * s) || H(n, 4) < (mark ? 0.3 : 0.07)) continue;
    const slope = Math.hypot(ground(x + 0.5, y) - ground(x - 0.5, y), ground(x, y + 0.5) - ground(x, y - 0.5)) / kt;
    if (slope > (tall ? 1.9 : 1.5)) continue;
    // Trees between the houses, more towards the edge.
    if (H(n, 30) < 0.05 + 0.1 * e) {
      const g = new T.ConeGeometry(0.52 * s, (1.5 + H(n, 31)) * s, 6); g.translate(0, 0.7 * s, 0);
      put(paint(g, shade("#3b4a28", 0.8 + 0.5 * H(n, 32))), x, y);
      continue;
    }
    const core = 1 - Math.min(1, e);
    house(x, y, (1.42 + 0.5 * H(n, 5)) * s, (1.05 + 0.32 * H(n, 6)) * s, (0.8 + 0.6 * H(n, 7) + 0.75 * core) * s, bend + (H(n, 8) < 0.5 ? 0 : Math.PI / 2) + (plan.grid ? 0 : (H(n, 10) - 0.5) * 0.3), n);
  }
  temple(mx, my, 0.2, big, mt, true);
  for (const [i, [x, y]] of (plan.more ?? []).entries()) if (shore(x, y) > 0.5 && q(x, y) < 0.95) temple(x, y, 0.4, 2.7 * s, 0.4 - i, false);
  for (const [x, y] of plan.citadel ?? []) { put(body(1.5 * s, 2.8 * s, 1.5 * s, STONE, 1.3, 0.3, 1.6), x, y, { late: 0.4, lamp: 1 }); const t = new T.BoxGeometry(1.8 * s, 0.35 * s, 1.8 * s); t.translate(0, 2.8 * s, 0); t.rotateY(0.3); put(paint(t, shade(STONE, 1.6)), x, y, { late: 0.4 }); }

  if (plan.harbour) {
    // The round harbour lies level at the water's height; its ring of ship sheds and the admiral's island stand in it.
    const [hx, hy, hr] = plan.harbour;
    const z = ground(hx, hy) + 0.5 * kt;
    const disc = (r0: number, r1: number, h: number, c0: T.Color, up: number) => { const g = new T.CylinderGeometry(r1, r1, h, 30, 1); g.translate(0, up + h / 2, 0); put(paint(g, c0), hx, hy, { z, late: 0.5 }); };
    disc(0, hr, 3, shade(STONE, 1.05), -2.6);
    disc(0, hr * 0.8, 0.1, new T.Color("#24506e"), 0.42);
    disc(0, hr * 0.3, 0.9, shade(PALE, 1.1), 0.4);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * 2 * Math.PI; if (i === 16) continue; const g = roof(hr * 0.2, 0.5, hr * 0.25, 0, 0.95, 0, shade(ROOFS[i % 2]!, 1.05), 0); const w = new T.BoxGeometry(hr * 0.18, 0.7, hr * 0.2); w.translate(0, 0.6, 0); for (const u of [g, paint(w, shade(PALE, 1))]) { u.translate(hr * 0.9, 0, 0); u.rotateY(a); put(u, hx, hy, { z, late: 0.5 }); } }
  }
  return { town: mergeGeometries(L.map((g) => { for (const n of Object.keys(g.attributes)) if (!["position", "normal", "color", "pop", "tell"].includes(n)) g.deleteAttribute(n); return g; })), k, ground, radius, bump, ox: CX, oy: CY };
}

/** The raised land under a city, in the stage's own metres: drawn with the ground's own material, so that it is the same rock and grass. */
export function risenLand(c: CityStand, on: Footing, b: Built, rise: number): T.BufferGeometry {
  const n = 150, r = 31, kt = b.k * MAP.city_tall;
  const p = new Float32Array((n + 1) ** 2 * 3);
  for (let j = 0, o = 0; j <= n; j++) for (let i = 0; i <= n; i++, o += 3) {
    const [x, y] = [(i / n - 0.5) * 2 * r, (0.5 - j / n) * 2 * r];
    const up = b.bump(x, y) * rise;
    // Where nothing is raised the sheet dives under the land it would only repeat.
    p.set([b.ox + x * b.k, on.height(b.ox + x * b.k, b.oy + y * b.k) + up * kt - ss(1.42, 1.6, Math.hypot(x, y) / b.radius(Math.atan2(y, x))) * 0.35 * kt, -(b.oy + y * b.k)], o);
  }
  const ix: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + n + 1, a + n + 2, a + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

const VS = "attribute vec4 pop;attribute vec2 tell;uniform float grow,rise,burn,unit;varying vec2 vt;varying float vo;varying vec3 wq;";
const MOVE = `{float g=clamp((grow*1.22-pop.x)/.2,0.,1.);float e=g*g*(3.-2.*g)*(1.+.16*sin(g*3.1416));float fall=1.-.45*burn*step(.3,fract(pop.x*57.));
transformed.y=pop.y+(position.y-pop.y)*e*fall-pop.z*(1.-rise)-(g<=0.?6.*unit:0.);}`;
export interface CityUniforms { [k: string]: { value: any } }
export const cityUniforms = (nz: T.Texture): CityUniforms => ({ nz: { value: nz }, grow: { value: 1 }, rise: { value: 1 }, burn: { value: 0 }, unit: { value: 1 }, lamp: { value: 0 }, turn: { value: 0 }, sa: { value: new T.Color() }, sb: { value: new T.Color() }, at0: { value: new T.Vector2() } });
export const cityPatch = (U: CityUniforms, noise: string) => (q: any) => {
  Object.assign(q.uniforms, U);
  q.vertexShader = q.vertexShader.replace("#include <common>", `#include <common>\n${VS}uniform vec2 at0;`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvt=tell;vo=pop.x;wq=vec3(position.x+at0.x,position.y,position.z+at0.y)/unit;${MOVE}`);
  q.fragmentShader = q.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec2 vt;varying float vo;varying vec3 wq;uniform float lamp,turn,burn;uniform vec3 sa,sb;${noise}`)
    // Weathered like the land: the same noise the ground is painted with, in two sizes.
    .replace("#include <color_fragment>", `#include <color_fragment>\nif(vt.x>.5)diffuseColor.rgb=mix(sa,sb,smoothstep(vo-.1,vo+.1,turn*1.2-.1))*1.5;
diffuseColor.rgb*=.74+.3*fb(wq.xz*1.7+wq.y*.8)+.26*fb(wq.xz*.35+9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.015,.014),burn*.86*step(.12,fract(vo*91.)));`)
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal=normalize(normal+.5*(vec3(fb(wq.xz*2.3+wq.y),fb(wq.zx*2.3+wq.y+7.),fb(wq.xz*2.1+19.))-.5));")
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=vec3(.95,.5,.15)*lamp*vt.y*(1.-burn);");
};
export const cityDepth = (U: CityUniforms) => {
  const m = new T.MeshDepthMaterial({ side: T.DoubleSide });
  m.onBeforeCompile = (q) => { Object.assign(q.uniforms, U); q.vertexShader = q.vertexShader.replace("#include <common>", `#include <common>\n${VS}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvt=tell;vo=0.;wq=position;${MOVE}`); };
  return m;
};
