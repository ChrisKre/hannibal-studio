/**
 * Lab prototype (30 Dec 2026): troops worked out man by man, from the feet up. Everything is in metres and seconds, x east, y north,
 * headings counter-clockwise from east. The order (who goes where, who breaks when, how many fall) comes from outside; how it happens
 * follows from five layers: captain, man, feet, blows, fear. Fixed steps and one seed: the same order gives the same fight.
 */
export const DT = 1 / 60;
export const POSE = 22;
export interface Order {
  id: string; side: 0 | 1; files: number; ranks: number; at: [number, number]; h: number;
  /** Where its front goes, when it sets off and how fast (m/s). */
  way: { t: number; to: [number, number]; pace: number }[];
  /** Men that fall between two seconds; the second at which it breaks and at which end (-1 left to 1 right) it begins. */
  lose?: { from: number; to: number; men: number }; breaks?: { t: number; spot: number };
}
/** What a director may turn. */
export interface Dials { drill: number; step: number; fury: number; pulse: number; seed: number }
export const DIALS: Dials = { drill: 0.75, step: 0.5, fury: 0.6, pulse: 0.5, seed: 7 };
interface Foot { x: number; y: number; fx: number; fy: number; tx: number; ty: number; u: number; T: number; up: boolean }
export interface Man {
  id: number; unit: Unit; side: 0 | 1; x: number; y: number; vx: number; vy: number; h: number;
  /** Personal: pace, delay, nerve, temper, size. */ own: number[];
  file: number; rank: number; feet: [Foot, Foot]; phase: number;
  lx: number; ly: number; ax: number; ay: number;
  foe: Man | null; next: number; act: "" | "stab" | "guard" | "reel" | "shove"; a0: number; aT: number; hit: boolean;
  fear: number; flees: number; dead: number; fallH: number; fallS: number; way: number; low: number; guard: number; brace: number;
}
export interface Unit { o: Order; men: Man[]; files: Man[][]; x: number; y: number; h: number; v: number; w: number; past: number[][]; front: number; met: number; lost: number; broke: number; halted: number; gone: number }

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const LAT = 1.12, DEEP = 1.3, BODY = 0.27;
/** Cadence of a man at this speed, steps a second: short steps when slow, long ones when fast. */
export const stepOf = (v: number) => Math.max(0.3, 0.62 * Math.sqrt(Math.max(v, 0.05)));

export interface Walks { x: number; y: number; vx: number; vy: number; h: number; phase: number; guard: number; feet: [Foot, Foot] }
export const newFeet = (x: number, y: number, h: number): [Foot, Foot] => [1, -1].map((s) => { const [a, b] = [x - Math.sin(h) * 0.11 * s, y + Math.cos(h) * 0.11 * s]; return { x: a, y: b, fx: a, fy: b, tx: a, ty: b, u: 1, T: 0.3, up: false }; }) as [Foot, Foot];
/** One step of time for two feet under a moving body. `mates` tells the beat of those beside him, `step` how much he falls into it. */
export function walkOn(m: Walks, step: number, own: number, mates: (f: (phase: number) => void) => void): void {
  const v = Math.hypot(m.vx, m.vy), walk = v > 0.3;
  if (walk) {
    let pull = 0, n = 0;
    if (step) mates((p) => { pull += Math.sin(p - m.phase); n++; });
    const cad = (v / stepOf(v)) * (n ? 1 : 0.94 + 0.12 * own);
    m.phase += (cad * Math.PI + (n ? (3 * step * pull) / n : 0)) * DT;
  }
  const cyc = walk ? (2 * stepOf(v)) / v : 0.9, swing = clamp(cyc * (0.4 + 0.18 * clamp((v - 1.8) / 1.5)), 0.2, 0.5);
  const [c, q] = [Math.cos(m.h), Math.sin(m.h)];
  m.feet.forEach((f, i) => {
    const s = i ? -1 : 1, other = m.feet[1 - i]!, stance = m.guard * 0.2 * s, wide = 0.1 + 0.05 * m.guard;
    const hx = c * stance - q * wide * s, hy = q * stance + c * wide * s;
    if (f.up) {
      f.u = Math.min(1, f.u + DT / f.T);
      const left = (1 - f.u) * f.T, lead = walk ? left + (cyc - swing) / 2 : left;
      // He may still choose where to put it, until shortly before it touches.
      if (f.u < 0.8) [f.tx, f.ty] = [m.x + hx + m.vx * lead, m.y + hy + m.vy * lead];
      const w = ease(f.u); [f.x, f.y] = [f.fx + (f.tx - f.fx) * w, f.fy + (f.ty - f.fy) * w];
      if (f.u >= 1) (f.up = false), ([f.x, f.y] = [f.tx, f.ty]);
      return;
    }
    const far = Math.hypot(f.x - m.x - hx, f.y - m.y - hy);
    const ph = (((m.phase + (i ? Math.PI : 0)) % TAU) + TAU) % TAU, mine = walk && ph < 0.55, must = far > (walk ? 0.62 + 0.2 * v : 0.2);
    if ((mine || must) && (!other.up || (v > 2 && other.u > 0.5) || far > 0.85)) { f.up = true; f.u = 0; f.T = must && !mine ? Math.min(swing, 0.28) : swing; [f.fx, f.fy, f.tx, f.ty] = [f.x, f.y, m.x + hx, m.y + hy]; }
  });
}

export class Fight {
  t = 0; men: Man[] = []; units: Unit[] = []; d: Dials;
  /** The line between the sides, one value a metre along y: where it runs, how hot the fight is there. */
  y0: number; n: number; line: Float64Array; heat: Float64Array; will: Float64Array;
  blows = { all: 0, answered: 0, deadly: 0 };
  private s: number; private grid = new Map<number, Man[]>(); private stand = 0;
  constructor(orders: Order[], d: Partial<Dials> = {}) {
    this.d = { ...DIALS, ...d }; this.s = this.d.seed * 7919 + 13;
    for (const o of orders) {
      const u: Unit = { o, men: [], files: Array.from({ length: o.files }, () => []), x: o.at[0], y: o.at[1], h: o.h, v: 0, w: 0, past: [], front: 0, met: Infinity, lost: 0, broke: Infinity, halted: 0, gone: 0 };
      this.units.push(u);
      for (let r = 0; r < o.ranks; r++) for (let f = 0; f < o.files; f++) {
        const own = Array.from({ length: 8 }, () => this.r());
        const m = { id: this.men.length, unit: u, side: o.side, vx: 0, vy: 0, h: o.h + (own[0]! - 0.5) * 0.3, own, file: f, rank: r, phase: this.r() * TAU, lx: 0, ly: 0, ax: 0, ay: 0, foe: null, next: 0, act: "", a0: 0, aT: 1, hit: false, fear: 0, flees: Infinity, dead: Infinity, fallH: 0, fallS: 1, way: 0, low: 0, guard: 0, brace: 0 } as unknown as Man;
        [m.x, m.y] = this.slot(u, m, [0, u.x, u.y, u.h, 0, 0]);
        m.feet = [1, -1].map((s) => { const [x, y] = [m.x - Math.sin(m.h) * 0.11 * s + (this.r() - 0.5) * 0.2, m.y + Math.cos(m.h) * 0.11 * s + (this.r() - 0.5) * 0.2]; return { x, y, fx: x, fy: y, tx: x, ty: y, u: 1, T: 0.3, up: false }; }) as [Foot, Foot];
        u.files[f]!.push(m); u.men.push(m); this.men.push(m);
      }
    }
    const ys = this.men.map((m) => m.y);
    this.y0 = Math.min(...ys) - 20; this.n = Math.ceil(Math.max(...ys) + 20 - this.y0);
    this.line = new Float64Array(this.n).fill(NaN); this.heat = new Float64Array(this.n); this.will = new Float64Array(this.n);
  }
  r(): number { this.s = (this.s + 0x6d2b79f5) | 0; let q = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }
  private bin(y: number) { return Math.max(1, Math.min(this.n - 2, Math.round(y - this.y0))); }
  /** A man's place in his unit, seen from a state of its captain; loose ranks stand less exactly. */
  private slot(u: Unit, m: Man, s: number[]): [number, number, number, number] {
    const loose = 1 - this.d.drill, k = m.own;
    const side = (m.file - (u.files.length - 1) / 2) * LAT + (k[1]! - 0.5) * (0.12 + 0.7 * loose);
    const back = m.rank * DEEP + (k[2]! - 0.5) * (0.15 + 0.9 * loose);
    const [c, q] = [Math.cos(s[3]!), Math.sin(s[3]!)];
    const [ox, oy] = [-back * c - side * -q, -back * q - side * c];
    return [s[1]! + ox, s[2]! + oy, s[4]! * c - s[5]! * oy, s[4]! * q + s[5]! * ox];
  }
  private near(x: number, y: number, R: number, f: (m: Man, d: number) => void) {
    const C = 2.5;
    for (let i = Math.floor((x - R) / C); i <= Math.floor((x + R) / C); i++) for (let j = Math.floor((y - R) / C); j <= Math.floor((y + R) / C); j++)
      for (const m of this.grid.get(i * 4096 + j) ?? []) { const d = Math.hypot(m.x - x, m.y - y); if (d < R) f(m, d); }
  }
  private do(m: Man, act: Man["act"], T: number) { m.act = act; m.a0 = this.t; m.aT = T; m.hit = false; }

  step(): void {
    const { t, d } = this;
    this.grid.clear();
    for (const m of this.men) if (m.dead > t) { const k = Math.floor(m.x / 2.5) * 4096 + Math.floor(m.y / 2.5); (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(m); }
    this.captains(); if (Math.round(t / DT) % 6 === 0) { this.foes(); this.fronts(); this.fears(); }
    for (const m of this.men) if (m.dead > t) this.man(m);
    this.bodies();
    for (const m of this.men) this.feet(m);
    this.t = t + DT;
    // Whoever stood behind a fallen man takes his place, a moment later; a file run dry gets a man from the longest.
    if (Math.round(t / DT) % 12 === 0) for (const u of this.units) {
      for (const f of u.files) for (let i = f.length - 1; i >= 0; i--) if (t - f[i]!.dead > 0.5 + f[i]!.own[3]!) f.splice(i, 1);
      const [a, b] = [u.files.reduce((p, q) => (q.length > p.length ? q : p)), u.files.reduce((p, q) => (q.length < p.length ? q : p))];
      if (a.length - b.length > 1) b.push(a.pop()!);
      u.files.forEach((f, i) => f.forEach((m, r) => ([m.file, m.rank] = [i, r])));
    }
  }
  /** Layer 1. The captain goes no faster than his men can follow, and wheels no faster than the outer file can walk. */
  private captains(): void {
    const { t, d } = this;
    for (const u of this.units) {
      const w = u.o.way.findLast((q) => q.t <= t);
      const s = u.past.at(-1) ?? [0, u.x, u.y, u.h, 0, 0];
      let [go, turn] = [0, 0];
      if (w && u.met === Infinity && t < u.broke) {
        const [dx, dy] = [w.to[0] - u.x, w.to[1] - u.y], far = Math.hypot(dx, dy);
        let miss = 0, n = 0;
        for (const m of u.men) if (m.dead > t) { const [x, y] = this.slot(u, m, s); miss += Math.max(0, (x - m.x) * Math.cos(u.h) + (y - m.y) * Math.sin(u.h)); n++; }
        const off = far > 1 ? wrap(Math.atan2(dy, dx) - u.h) : 0;
        const wide = (u.files.length * LAT) / 2;
        go = Math.min(w.pace, far * 0.8) * clamp(1.25 - 0.5 * d.drill * (miss / n), 0.35, 1) * clamp(Math.cos(off), 0.2, 1);
        turn = Math.sign(off) * Math.min(Math.abs(off) * 0.8, (0.8 * w.pace) / wide);
      }
      u.v += clamp(go - u.v, -1.2 * DT, 0.9 * DT); u.w += clamp(turn - u.w, -0.3 * DT, 0.3 * DT);
      u.h += u.w * DT; u.x += u.v * Math.cos(u.h) * DT; u.y += u.v * Math.sin(u.h) * DT;
      u.past.push([t, u.x, u.y, u.h, u.v, u.w]); if (u.past.length > 150) u.past.shift();
    }
  }
  private foes(): void {
    const { t } = this;
    for (const m of this.men) {
      if (m.dead <= t || m.flees <= t) { m.foe = null; continue; }
      let [best, at]: [Man | null, number] = [null, 7];
      this.near(m.x, m.y, 7, (q, dd) => {
        if (q.side === m.side) return;
        const off = Math.abs(wrap(Math.atan2(q.y - m.y, q.x - m.x) - m.h));
        const c = dd * (1 + 0.6 * off) * (q === m.foe ? 0.75 : 1) * (q.flees <= t ? 1.6 : 1);
        if (c < at) [best, at] = [q, c];
      });
      m.foe = best;
      if (best && m.unit.met === Infinity && Math.hypot((best as Man).x - m.x, (best as Man).y - m.y) < 4.2) m.unit.met = t;
    }
  }
  /** Layer 4a. The line between the sides is one shared thing: it leans to whoever presses harder there, and its neighbours pull it along. */
  private fronts(): void {
    const { t, d } = this, dt = 6 * DT, A = new Float64Array(this.n).fill(-Infinity), B = new Float64Array(this.n).fill(Infinity);
    const push = new Float64Array(this.n);
    for (const m of this.men) if (m.dead > t && m.flees > t && m.foe && m.unit.met < Infinity) for (let k = -1; k < 2; k++) {
      const i = this.bin(m.y + k); if (m.side === 0) A[i] = Math.max(A[i]!, m.x); else B[i] = Math.min(B[i]!, m.x);
    }
    // A side near its breaking point gives ground.
    for (const u of this.units) if (u.o.breaks && u.met < Infinity) { const g = 0.16 * ease((t - u.met) / (u.o.breaks.t - u.met)); for (const m of u.files.flatMap((f) => f.slice(0, 1))) push[this.bin(m.y)]! += u.o.side ? g : -g; }
    const [L, W, H] = [this.line.slice(), this.will.slice(), this.heat.slice()];
    for (let i = 1; i < this.n - 1; i++) {
      if (A[i]! === -Infinity || B[i]! === Infinity) { this.heat[i] = Math.max(0, H[i]! - dt); continue; }
      if (Number.isNaN(L[i]!)) { L[i] = this.line[i] = (A[i]! + B[i]!) / 2; }
      const [p, q] = [Number.isNaN(L[i - 1]!) ? L[i]! : L[i - 1]!, Number.isNaN(L[i + 1]!) ? L[i]! : L[i + 1]!];
      this.will[i] = W[i]! + dt * (-0.35 * W[i]! + 0.8 * (W[i - 1]! + W[i + 1]! - 2 * W[i]!)) + Math.sqrt(dt) * 1.15 * (this.r() - 0.5) * 2;
      this.line[i] = L[i]! + dt * (clamp(0.9 * this.will[i]! + push[i]!, -0.7, 0.7) + 0.3 * (p + q - 2 * L[i]!));
      // Hot for some seconds, then both sides draw breath; `pulse` is how deep these lulls are.
      const wave = 0.5 + 0.5 * Math.sin((t * TAU) / 11 + 2.2 * Math.sin(i * 0.19 + 1.3) + i * 0.11);
      this.heat[i] = H[i]! + dt * (1 - d.pulse * wave - H[i]!) + dt * 0.8 * (H[i - 1]! + H[i + 1]! - 2 * H[i]!) * 0.5;
    }
  }
  /** Layer 5. Fear goes from man to man. The order says when a unit breaks; it begins at one end in the rear and runs through it. */
  private fears(): void {
    const { t } = this, dt = 6 * DT;
    for (const m of this.men) {
      if (m.dead <= t || m.flees <= t) continue;
      const u = m.unit, b = u.o.breaks;
      let [run, all] = [0, 0];
      this.near(m.x, m.y, 3.2, (q) => { if (q.side === m.side && q !== m) { all++; if (q.flees <= t) run++; } });
      if (b && t > b.t) {
        const place = Math.abs((2 * m.file) / Math.max(1, u.files.length - 1) - 1 - b.spot) / 2, rear = m.rank / Math.max(1, u.o.ranks - 1);
        m.fear += dt * (0.5 * Math.max(0, rear - place - 0.2) + (t - b.t > 5 ? 0.6 : 0));
        m.fear += dt * 2.6 * (all ? run / all : 0);
        if (u.broke === Infinity) u.broke = t;
      }
      if (m.fear > 0.35 + 0.5 * m.own[4]! + (m.rank === 0 && m.foe ? 0.35 : 0)) { m.flees = t; m.foe = null; m.act = ""; m.way = (m.side ? 0 : Math.PI) + (m.own[5]! - 0.5) * 0.9 + (m.y - u.y) * 0.02 * (m.side ? 1 : -1); }
    }
  }
  /** Layer 2. What a man wants, and what his body lets him do. */
  private man(m: Man): void {
    const { t, d } = this, u = m.unit, k = m.own;
    let [wx, wy, look, most] = [0, 0, m.h, 1.9];
    const foe = m.foe, fd = foe ? Math.hypot(foe.x - m.x, foe.y - m.y) : Infinity;
    if (t >= m.flees) {
      // Turn first, then run; he keeps clear of others and never stops at once.
      const v = (3 + 1.3 * k[0]!) * ease((t - m.flees) / 1.2) * (t - m.flees > 9 ? 0.75 : 1);
      [wx, wy, look, most] = [Math.cos(m.way) * v, Math.sin(m.way) * v, m.way, 4.6];
    } else if (u.met < Infinity) {
      const won = u.halted > 0, i = this.bin(m.y), line = this.line[i]!, dir = m.side ? -1 : 1, heat = this.heat[i]!;
      const front = Number.isNaN(line) ? NaN : line - dir * (0.95 + 0.95 * (1 - heat));
      const age = ease((t - u.met) / 3);
      const [sx, sy] = this.slot(u, m, u.past.at(-1)!);
      // His file's front is the line where he stands; the ranks behind close up when it is hot and give room when it is not.
      const back = m.rank * (DEEP - 0.2 * heat) * (0.92 + 0.16 * k[2]!);
      let tx = Number.isNaN(front) || won ? sx : sx + (front - dir * back - sx) * age, ty = sy;
      // Nobody behind the front stands like a stone: he shifts, looks for a gap, comes back.
      if (m.rank && !won) { tx += 0.3 * Math.sin(t * (0.25 + 0.3 * k[6]!) + 6 * k[7]!); ty += 0.32 * Math.sin(t * (0.2 + 0.3 * k[5]!) + 6 * k[4]!); }
      // No foe before him: the ends of a longer line close in on the nearest.
      if (!won && !foe && m.rank < 2 && Number.isNaN(front)) { ty = sy; tx = sx + dir * Math.min(3, (t - u.met) * 0.5); }
      if (foe && m.rank === 0) {
        const a = Math.atan2(foe.y - m.y, foe.x - m.x);
        const keep = 1.75 + 1.1 * (1 - heat) - (m.act === "stab" || m.act === "shove" ? 0.75 * Math.sin(Math.PI * clamp((t - m.a0) / m.aT)) : 0);
        const e = fd - keep;
        // He measures the distance and circles a little.
        tx = tx * 0.45 + 0.55 * (m.x + Math.cos(a) * e); ty = sy * 0.55 + 0.45 * (m.y + Math.sin(a) * e + Math.cos(a) * 0.35 * Math.sin(t * (0.5 + k[6]!) + 6 * k[7]!));
        look = a;
      } else look = foe && fd < 5 ? Math.atan2(foe.y - m.y, foe.x - m.x) : u.h + 0.35 * Math.sin(t * 0.4 + 6 * k[5]!);
      if (won) {
        const chase = m.rank < 3 ? ease((t - u.halted) / 1.5) * (1 - ease((t - u.halted - 4 - 3 * k[4]!) / 3)) : 0;
        wx = dir * 2.6 * chase * (0.4 + 0.6 * k[0]!); wy = (k[5]! - 0.5) * chase;
        look = u.h + (1 - chase) * (k[6]! - 0.5) * 1.6;
        if (chase < 0.05) { wx += clamp(0.25 * (sx + dir * (2 + 5 * k[4]!) - m.x), -0.5, 0.5) * (Math.abs(sx + dir * (2 + 5 * k[4]!) - m.x) > 0.8 ? 1 : 0); }
      } else {
        const r = Math.hypot(tx - m.x, ty - m.y), stiff = r < 0.12 ? 0 : 1.5;
        [wx, wy] = [(tx - m.x) * stiff, (ty - m.y) * stiff];
      }
      this.blow(m, foe, fd, heat);
    } else {
      // In the ranks: he aims at where his place will be. An order reaches the rear ranks later than the front.
      const ago = Math.round((0.12 + m.rank * 0.1 * (1.4 - d.drill) + k[3]! * 0.35 * (1.3 - d.drill)) / DT);
      const s = u.past.at(-1 - ago) ?? u.past[0]!;
      const [x, y, vx, vy] = this.slot(u, m, s), err = Math.hypot(x - m.x, y - m.y);
      const pull = err < 0.15 && s[4]! < 0.05 ? 0 : 0.55 + 0.7 * d.drill;
      const sway = (1 - d.drill) * 0.35 * Math.sin(t * (0.35 + 0.3 * k[4]!) + 6 * k[5]!) * Math.min(1, s[4]!);
      [wx, wy] = [vx * (1 + sway * 0.4) + (x - m.x) * pull - Math.sin(s[3]!) * sway * 0.5, vy * (1 + sway * 0.4) + (y - m.y) * pull + Math.cos(s[3]!) * sway * 0.5];
      look = Math.hypot(wx, wy) > 0.5 ? Math.atan2(wy, wx) * 1 : foe ? Math.atan2(foe.y - m.y, foe.x - m.x) : s[3]! + 0.25 * Math.sin(t * 0.3 + 6 * k[5]!);
      if (Math.abs(wrap(look - s[3]!)) > 1.2) look = s[3]!;
      most = Math.max(1.9, 1.3 * s[4]!);
    }
    // He looks ahead: the force grows as the time until he would touch another gets short (Karamouzas and others, 2014).
    let [fx, fy] = [0, 0];
    const wary = t >= m.flees ? 1 : u.met < Infinity ? 0.3 : 0.45;
    this.near(m.x, m.y, 3, (q) => {
      if (q === m || (q === m.foe && t < m.flees)) return;
      const [rx, ry, vx, vy] = [q.x - m.x, q.y - m.y, m.vx - q.vx, m.vy - q.vy], R = 0.62;
      const [a, b, c] = [vx * vx + vy * vy, rx * vx + ry * vy, rx * rx + ry * ry - R * R];
      if (c < 0 || b <= 0 || a < 1e-4) return;
      const D = b * b - a * c; if (D < 0) return;
      const tau = (b - Math.sqrt(D)) / a; if (tau > 2.5 || tau < 0) return;
      const [nx, ny] = [m.x + m.vx * tau - q.x - q.vx * tau, m.y + m.vy * tau - q.y - q.vy * tau], l = Math.hypot(nx, ny) || 1;
      const f = wary * Math.min(6, (0.9 * Math.exp(-tau / 1.5)) / Math.max(0.12, tau));
      fx += (nx / l) * f; fy += (ny / l) * f;
    });
    // Those who lie there are stepped round.
    for (const q of this.down) { const [rx, ry] = [m.x - q.x, m.y - q.y], l = Math.hypot(rx, ry); if (l < 0.9 && l > 0.01) { fx += (rx / l) * 2.2 * (0.9 - l); fy += (ry / l) * 2.2 * (0.9 - l); } }
    const w = Math.hypot(wx, wy); most *= 0.92 + 0.16 * k[0]!; if (w > most) (wx *= most / w), (wy *= most / w);
    // Legs push with a limited force: nobody starts, stops or turns at once. Going backwards is slow.
    const back = Math.cos(Math.atan2(wy, wx) - m.h) < -0.3 && t < m.flees ? 0.6 : 1;
    let [ax, ay] = [(wx * back - m.vx) * 3.2 + fx, (wy * back - m.vy) * 3.2 + fy];
    const a = Math.hypot(ax, ay), top = m.act === "stab" || m.act === "shove" ? 6 : t >= m.flees ? 4.5 : 3.2; if (a > top) (ax *= top / a), (ay *= top / a);
    m.vx += ax * DT; m.vy += ay * DT;
    m.ax += (ax - m.ax) * 5 * DT; m.ay += (ay - m.ay) * 5 * DT;
    const v = Math.hypot(m.vx, m.vy), quick = (t >= m.flees ? 5 : 3.6) / (1 + 0.5 * v), dh = wrap(look - m.h);
    m.h += clamp(dh * 4, -quick, quick) * DT;
    m.guard += ((m.foe && fd < 4.5 ? 1 : 0) - m.guard) * 2.5 * DT; m.brace *= 1 - 3 * DT;
  }
  /** Layer 4b. A blow has a giver and a taker: the shield goes up, he reels or steps back, or, when the order wants a man, he falls. */
  private blow(m: Man, foe: Man | null, fd: number, heat: number): void {
    const { t, d } = this, k = m.own;
    if (m.act && t > m.a0 + m.aT) m.act = "";
    if ((m.act === "stab" || m.act === "shove") && !m.hit && foe && t > m.a0 + 0.52 * m.aT) {
      m.hit = true;
      if (fd < 2.2) {
        const [nx, ny] = [(foe.x - m.x) / fd, (foe.y - m.y) / fd], hard = m.act === "shove" ? 1.5 : 0.7;
        this.blows.all++; this.blows.answered++;
        const u = foe.unit, l = u.o.lose, due = l ? l.men * clamp((t - l.from) / (l.to - l.from)) : 0;
        foe.vx += nx * hard; foe.vy += ny * hard;
        if (foe.flees <= t ? u.gone < 5 && this.r() < 0.6 : u.lost + 0.5 < due && foe.rank === 0) {
          if (foe.flees <= t) u.gone++; else u.lost++;
          this.blows.deadly++; foe.dead = t; foe.fallH = Math.atan2(ny, nx) + (this.r() - 0.5) * 1.4; foe.act = ""; this.down.push(foe); m.next = t + 1.5 + this.r();
        } else { this.do(foe, hard > 1 || this.r() < 0.25 ? "reel" : "guard", 0.55 + 0.3 * this.r()); foe.next = Math.max(foe.next, t + 0.35 + 0.5 * this.r()); }
      }
    }
    if (!m.act && foe && t > m.next && fd < 2.55 && m.rank === 0) {
      if (this.r() < 0.35 + d.fury * heat) this.do(m, this.r() < 0.2 ? "shove" : "stab", 0.75 + 0.25 * this.r());
      m.next = t + (0.6 + 1.8 * this.r()) / (0.35 + d.fury * (0.4 + heat));
    }
  }
  down: Man[] = [];
  /** Bodies take room: whoever overlaps is moved apart, half and half; friends are pushed along, a foe is a wall. */
  private bodies(): void {
    const { t } = this;
    for (const u of this.units) if (!u.halted && u.met < Infinity && u.broke === Infinity && this.units.filter((v) => v.o.side !== u.o.side && Math.abs(v.y - u.y) < 12).every((v) => v.men.filter((m) => m.flees > t && m.dead > t).length < 12)) u.halted = t;
    for (const m of this.men) if (m.dead > t) { m.x += m.vx * DT; m.y += m.vy * DT; }
    for (let it = 0; it < 3; it++) for (const m of this.men) if (m.dead > t) this.near(m.x, m.y, 1, (q, dd) => {
      if (q.id <= m.id) return;
      const R = q.side === m.side ? 2 * BODY + 0.1 : 0.95; if (dd >= R) return;
      const [nx, ny] = dd > 1e-4 ? [(m.x - q.x) / dd, (m.y - q.y) / dd] : [1, 0], e = (R - dd) * 0.3;
      m.x += nx * e; m.y += ny * e; q.x -= nx * e; q.y -= ny * e;
      const vn = (m.vx - q.vx) * nx + (m.vy - q.vy) * ny; if (vn < 0) { const j = -0.4 * vn; m.vx += nx * j; m.vy += ny * j; q.vx -= nx * j; q.vy -= ny * j; if (vn < -0.5) m.brace = q.brace = 1; }
    });
  }
  /** Layer 3. A foot stays where it was put until it is lifted; the body goes over it. Men who march together fall into step. */
  private feet(m: Man): void {
    if (m.dead <= this.t) { m.low = clamp((this.t - m.dead) / 0.75); return; }
    walkOn(m, m.unit.met === Infinity ? this.d.step : 0, m.own[6]!, (f) => this.near(m.x, m.y, 1.7, (q) => { if (q.unit === m.unit && q !== m) f(q.phase); }));
  }
  /** Everything the picture needs of every man, POSE numbers each. */
  pose(out: Float32Array, at = 0): void {
    const { t } = this;
    for (const m of this.men) {
      const [c, s] = [Math.cos(m.h), Math.sin(m.h)], o = at + m.id * POSE, k = m.own, v = Math.hypot(m.vx, m.vy);
      const u = m.act ? clamp((t - m.a0) / m.aT) : 0;
      // Back to gather way, forward fast, slowly home.
      const jab = m.act === "stab" || m.act === "shove" ? (u < 0.35 ? -0.35 * ease(u / 0.35) : u < 0.52 ? -0.35 + 1.35 * ease((u - 0.35) / 0.17) : 1 - ease((u - 0.52) / 0.48)) : 0;
      const taken = m.act === "guard" || m.act === "reel" ? Math.sin(Math.PI * Math.sqrt(u)) : 0;
      const f = m.feet, lift = (q: Foot) => (q.up ? Math.sin(Math.PI * q.u) * (0.07 + 0.09 * Math.min(1, v / 3)) : 0);
      out.set([m.x, m.y, m.h,
        clamp(0.05 * (m.ax * c + m.ay * s) + 0.05 * Math.min(3, v) * Math.sign(m.vx * c + m.vy * s + 0.01) + 0.09 * m.guard + 0.22 * jab - (m.act === "reel" ? 0.42 : 0.12) * taken, -0.5, 0.6),
        clamp(0.05 * (-m.ax * s + m.ay * c), -0.3, 0.3), m.low, m.fallH,
        f[0].x, f[0].y, lift(f[0]), f[1].x, f[1].y, lift(f[1]),
        clamp(m.guard * 0.75 + 0.5 * taken + (m.act === "shove" ? 0.6 * Math.max(0, jab) : 0)), m.act === "shove" ? jab : 0.5 * taken,
        m.act === "stab" ? jab : 0, m.guard * (m.rank === 0 ? 1 : m.rank === 1 ? 0.8 : 0.25), Math.min(1, v / 1.2), m.flees <= t ? 1 : 0, k[7]!, 0, 0], o);
    }
  }
}
