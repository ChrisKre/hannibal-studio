/**
 * How blocks could move: a trial for the workshop on the movement of the block style. Throw-away code, no command of the studio uses it.
 * An order says who goes where, who shoves whom, who falls and who breaks when; this file only finds the movement in between.
 * Units of data/block-style.json (a block of foot is 14.4 wide), angles against the clock from east, seconds.
 */
import style from "../../../data/block-style.json" with { type: "json" };
export type Pt = [number, number];
export const H = (i: number, j = 0) => { const q = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453; return q - Math.floor(q); };
export const cl = (u: number, a = 0, b = 1) => Math.max(a, Math.min(b, u));
export const ease = (u: number) => { u = cl(u); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const DT = 1 / 60;
export type Kind = "foot" | "big" | "gauls" | "legion" | "horse" | "numidians" | "elephants";
/** walk, charge: lengths of a foot block a second. step: length of one stride. lag: how much later the next rank moves, as a share of a stride. up: how high a block is lifted. */
const HOW: Record<Kind, { walk: number; charge: number; step: number; lag: number; up: number; mass: number; open: number; run: number }> = {
  foot: { walk: 0.8, charge: 1.25, step: 14.4, lag: 0.15, up: 4.2, mass: 1, open: 1.16, run: 80 },
  big: { walk: 0.8, charge: 1.25, step: 18, lag: 0.24, up: 5.5, mass: 2, open: 1.12, run: 80 },
  gauls: { walk: 0.85, charge: 1.6, step: 15, lag: 0, up: 5.5, mass: 1, open: 1.2, run: 130 },
  legion: { walk: 0.8, charge: 1.15, step: 13, lag: 0.33, up: 4, mass: 1, open: 1, run: 60 },
  horse: { walk: 1.3, charge: 2.3, step: 30, lag: 0.22, up: 5.5, mass: 2.4, open: 1.12, run: 170 },
  numidians: { walk: 1.6, charge: 2.3, step: 26, lag: 0.31, up: 4.5, mass: 1.4, open: 1, run: 0 },
  elephants: { walk: 0.7, charge: 1.15, step: 22, lag: 0.5, up: 3, mass: 14, open: 1, run: 150 },
};
export const LEN = 14.4;
interface Piece { files: number; ranks: number; gap: number[]; block: number[]; loose?: number }
/** The pieces of the style, and the same unit of foot made of nine large blocks. */
export const pieceOf = (k: Kind): Piece => (k === "big" ? { files: 3, ranks: 3, gap: [27.3, 27.3], block: [24.6, 24.6, 17] } : (style.pieces[`block.${k}`] as Piece));
export interface Unit {
  id: string; side: "C" | "R" | "G"; kind: Kind;
  /** The way of the middle of the front; it goes on straight at its end. */
  way: Pt[];
  /** When it sets off; without it, it stands. */
  go?: number;
  /** Where it stops by itself, counted along the way. */
  halt?: number;
  /** Whom it means to touch. */
  on?: string;
  lose?: { n: number; from: number; to: number; /** So many of them at one blow. */ burst?: { n: number; t: number } };
  /** Second at which it breaks, the end at which this begins (-1 its right, 1 its left), where to. */
  breaks?: { t: number; spot: number; to: Pt };
  /** Rides off again so many seconds after the touch. */
  off?: { after: number; way: Pt[] };
  /** Goes after the foe that breaks, so many lengths. */
  follow?: number;
  /** Goes straight through. */
  through?: boolean;
  /** Circles before the foe and throws: the middle of the ring, its two radii. */
  ring?: { at: Pt; r: Pt };
}
/** A shove: whose, on whom, when, how far (units), and whether it is a big one. */
export interface Shove { t: number; by: string; on: string; d: number }
export interface Order { units: Unit[]; shoves: Shove[]; seconds: number; seed?: number; squeeze?: { on: string; from: number; to: number } }
interface B {
  n: number; u: Run; file: number; rank: number; r0: number; x: number; y: number; h: number; ox: number; oy: number; vox: number; voy: number;
  up: number; vup: number; p: number; vp: number; q: number; vq: number; lift: number; stride: number; jolted: number; press: number; dead: number; fall: [number, number]; fled: number; aim: number; strike: number; hit: number;
  L: number; W: number; T: number; px: number; py: number; sp: number; next: number; foe?: B; free: number; vx: number; vy: number; col: number;
}
interface Run { o: Unit; how: (typeof HOW)[Kind]; path: Path; s: number; v: number; touch: number; stop: number; all: B[]; broke: number; after: number; open: number; shut: number; to: number; off: boolean; flank: { t: number; h: number; at: Pt } | null }
class Path {
  p: Pt[] = []; d: number[] = [0];
  constructor(w: Pt[]) {
    const g = (i: number) => w[cl(i, 0, w.length - 1)]!;
    for (let i = 0; i < w.length - 1; i++) for (let k = 0; k < 40; k++) {
      const u = k / 40, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
      this.p.push([0, 1].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * u + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * u * u + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * u ** 3)) as Pt);
    }
    this.p.push(w.at(-1)!);
    for (let i = 1; i < this.p.length; i++) this.d.push(this.d[i - 1]! + Math.hypot(this.p[i]![0] - this.p[i - 1]![0], this.p[i]![1] - this.p[i - 1]![1]));
  }
  get long() { return this.d.at(-1)!; }
  at(s: number): [number, number, number] {
    const n = this.p.length - 1; let i = 0, j = n; while (j - i > 1) { const k = (i + j) >> 1; this.d[k]! <= s ? (i = k) : (j = k); }
    const [a, b] = [this.p[i]!, this.p[j]!], l = this.d[j]! - this.d[i]! || 1, u = (s - this.d[i]!) / l;
    return [mix(a[0], b[0], u), mix(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])];
  }
}
const turn = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
export interface Dart { t0: number; t1: number; a: Pt; b: B | null; to: Pt; off: Pt; k: number }
export interface Puff { t: number; x: number; y: number; s: number }

export class Field {
  t = 0; runs: Run[]; all: B[] = []; jolts: { t: number; b: B; s: number; d: Pt; tired: number }[] = []; darts: Dart[] = []; dust: Puff[] = [];
  deaths: { t: number; u: Run }[] = []; seed: number; log: string[] = [];
  o: Order;
  constructor(o: Order) {
    this.o = o;
    this.seed = o.seed ?? 1;
    this.runs = o.units.map((q) => {
      const p = pieceOf(q.kind);
      const u: Run = { o: q, how: HOW[q.kind], path: new Path(q.way.length > 1 ? q.way : [q.way[0]!, [q.way[0]![0] + (q.side === "C" ? 1 : -1), q.way[0]![1]]]), s: 0, v: 0, touch: Infinity, stop: Infinity, all: [], broke: q.breaks?.t ?? Infinity, after: 0, open: 0, shut: 0, to: 0, off: false, flank: null };
      for (let r = 0; r < p.ranks; r++) for (let f = 0; f < p.files; f++) {
        const n = this.all.length, b: B = { n, u, file: f, rank: r, r0: r, x: 0, y: 0, h: 0, ox: 0, oy: 0, vox: 0, voy: 0, up: 0, vup: 0, p: 0, vp: 0, q: 0, vq: 0, lift: 0, stride: 0, jolted: -9, press: 0, dead: Infinity, fall: [1, 0], fled: Infinity, aim: 0, strike: -9, hit: -9,
          L: p.block[0]!, W: p.block[1]!, T: p.block[2]! * (q.kind === "gauls" ? 0.85 + 0.4 * H(n, 21) : 1), px: 0, py: 0, sp: 0, next: 0, free: 0, vx: 0, vy: 0, col: 0 };
        u.all.push(b); this.all.push(b);
      }
      return u;
    });
    for (const b of this.all) { const [x, y, h] = this.goal(b); Object.assign(b, { x, y, h, px: x, py: y, next: 2.5 * H(b.n, 40) }); }
    for (const u of this.runs) if (u.o.lose) for (let i = 0; i < u.o.lose.n; i++) this.deaths.push({ t: u.o.lose.burst && i < u.o.lose.burst.n ? u.o.lose.burst.t + 0.13 * i : mix(u.o.lose.from, u.o.lose.to, (i + 0.15 + 0.7 * H(i, u.all[0]!.n + this.seed)) / u.o.lose.n), u });
  }
  run(id: string) { return this.runs.find((u) => u.o.id === id)!; }
  /** The place of a block in its rows: behind the front, to the left of the middle. */
  slot(b: B): [number, number] {
    const k = b.u.o.kind, p = pieceOf(k);
    let back = b.rank * p.gap[0]!, left = (b.file - (p.files - 1) / 2) * p.gap[1]!;
    if (k === "legion") {
      // Groups of four with gaps; when it comes to blows the gaps shut one after another, like shutters.
      const [a, g] = [Math.floor(b.r0 / 2), Math.floor(b.file / 2)], shut = ease((this.t - b.u.touch) / 1.1 - 0.35 * a - 0.18 * Math.abs(g - 1));
      back += (1 - shut) * (a * 9); left += (1 - shut) * ((g - 1) * 13 + (a === 1 ? 9.5 : -3)) + shut * (b.file - 2.5) * 2.6; back += shut * b.rank * 1.8;
    }
    if (k === "legion" && this.runs.filter((e) => e.o.on === b.u.o.id && e.touch < this.t).length > 2) { const q = 1 - 0.07 * ease((this.t - 12) / 3); back = 38 + (back - 38) * q; left *= q; }
    if (p.loose) { back += (H(b.n, 5) - 0.5) * 2 * p.loose; left += (H(b.n, 14) - 0.5) * 2 * p.loose; }
    if (k === "gauls") { back += (H(b.n, 5) - 0.5) * 5 + (this.t < b.u.touch ? b.u.open * (H(b.n, 6) - 0.3) * 26 : 0); left += (H(b.n, 14) - 0.5) * 4; }
    return [back * (1 + (b.u.how.open - 1) * b.u.open), left];
  }
  /** How far shoves have moved whoever stands here, along the shover's way. The body answers rank by rank. */
  shoved(b: B, y: number): Pt {
    let [dx, dy] = [0, 0];
    for (const [i, q] of this.o.shoves.entries()) {
      const mine = q.by === b.u.o.id; if (!mine && q.on !== b.u.o.id) continue;
      const u = this.run(q.by), [, , h] = u.path.at(u.s), [ox, oy] = u.path.at(u.s);
      const across = -(b.x - ox) * Math.sin(h) + (b.y - oy) * Math.cos(h);
      const calm = b.u.after ? ease((this.t - this.run(b.u.o.on ?? q.on).broke - 3) / 3) : 0; // the winners dress their ranks
      const bulge = mix(0.75 + 0.55 * Math.cos(across / 26 + 6 * H(i, 3 + this.seed)), 0.75, calm);
      const late = mine ? -0.1 * b.rank : 0.06 + 0.09 * b.rank;
      const d = q.d * bulge * ease((this.t - q.t - late) / 0.65);
      dx += d * Math.cos(h); dy += d * Math.sin(h);
    }
    void y; return [dx, dy];
  }
  goal(b: B): [number, number, number] {
    const u = b.u, w = u.how, [back, left] = this.slot(b), k = u.o.kind;
    if (u.o.ring) { // a loose flock on a ring before the foe, flat where it passes him
      const { at, r } = u.o.ring, a = (u.s - back * 1.5) / Math.hypot(r[0], r[1]) * 1.42 + 0.25 * Math.sin(u.s / 60 + b.n), o = left * 0.6 + 7 * Math.sin(this.t * 0.7 + b.n * 1.7);
      const c: Pt = [at[0] + (r[0] + o) * Math.cos(a), at[1] - (r[1] + o) * Math.sin(a)];
      b.stride = u.s / w.step + b.r0 * w.lag + H(b.n, 4) * 0.3; b.lift = Math.max(0, Math.sin(b.stride * 2 * Math.PI)) * w.up;
      return [c[0], c[1], Math.atan2(-r[1] * Math.cos(a), -r[0] * Math.sin(a))];
    }
    // A stride: lifted, brought forward, set down. The next rank follows a moment later, so a wave runs through the body.
    const own = k === "gauls" ? H(b.n, 8) : k === "legion" ? ((Math.floor(b.r0 / 2) * 3 + Math.floor(b.file / 2)) % 2) * 0.5 : k === "elephants" ? H(b.n, 8) : b.r0 * w.lag + (k === "horse" ? 0.09 * b.file : 0);
    const f = u.s / w.step - own, i = Math.floor(f), g = f - i, moving = cl(u.v / (0.5 * LEN));
    const sw = k === "horse" ? g : mix(g, ease(g / 0.62), 1);
    const s = (i + sw + own) * w.step;
    b.stride = f; b.lift = w.up * moving * Math.sin(Math.PI * cl(g / 0.62));
    const [x, y, h] = u.path.at(s - back - (k === "horse" ? 0 : 0)); 
    const [sx, sy] = this.shoved(b, y);
    return [x - left * Math.sin(h) + sx, y + left * Math.cos(h) + sy, h];
  }
  jolt(b: B, s: number, d: Pt, tired = 0.86, late = 0) { this.jolts.push({ t: this.t + late, b, s, d, tired }); }
  near(b: B, foe: Run): [B | null, number] { let m = Infinity, r: B | null = null; for (const q of foe.all) if (q.dead > this.t && q.fled > this.t) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < m) (m = d), (r = q); } return [r, m]; }
  step() {
    const t = (this.t += DT);
    // Units go, touch, follow.
    for (const u of this.runs) {
      const o = u.o, w = u.how; if (o.go === undefined || t < o.go) continue;
      const foe = o.on ? this.run(o.on) : null; let want = w.walk * LEN;
      if (foe && u.touch === Infinity) {
        let gap = Infinity, hit: [B, B] | null = null;
        for (const b of u.all) if (b.rank < 2 && b.dead > t) { const [q, d] = this.near(b, foe); const room = q ? d - (b.L + (q.L + q.W) / 2) / 2 : Infinity; if (room < gap) (gap = room), (hit = [b, q!]); }
        if (gap < w.run) { want = w.charge * LEN; u.open = Math.min(1, u.open + DT / 1.2); }
        if (gap < 2.5 && hit) this.meet(u, foe, hit);
      }
      if (u.touch < Infinity && !o.through) want = 0;
      if (o.follow && foe && t > foe.broke + 1.1) { if (!u.to) u.to = u.s + o.follow * LEN; want = Math.min(w.walk * LEN, (u.to - u.s) * 1.6); u.after = 1; }
      if (o.halt !== undefined) want = Math.min(want, Math.max(0, o.halt - u.s) * 1.4);
      if (o.off && t > u.touch + o.off.after) { if (!u.off) { u.off = true; const mid = u.all.reduce((a, b) => [a[0] + b.x / u.all.length, a[1] + b.y / u.all.length] as Pt, [0, 0] as Pt); u.path = new Path([mid, ...o.off.way]); u.s = 0; for (const b of u.all) b.free = t; } want = w.charge * LEN; }
      const rate = u.touch < Infinity && !u.after && !u.off && !o.through ? 90 : 16;
      u.v += cl(want - u.v, -rate * DT, 16 * DT); u.s += u.v * DT;
      if (u.touch < Infinity) u.open = Math.max(0, u.open - DT / 0.35);
      if (o.ring) this.throwing(u, foe!);
    }
    for (const q of this.o.shoves) if (Math.abs(t - q.t - 0.35) < DT / 2) this.shoveJolt(q);
    for (const u of this.runs) if (Math.abs(t - u.broke) < DT / 2) this.scatter(u);
    for (const d of this.deaths) if (Math.abs(t - d.t) < DT / 2) this.kill(d.u);
    // Jolts run on from neighbour to neighbour.
    const due = this.jolts.filter((j) => j.t <= t); this.jolts = this.jolts.filter((j) => j.t > t);
    for (const j of due) {
      const b = j.b; if (j.s < 0.12 || b.dead < t || t - b.jolted < 0.45) continue; b.jolted = t;
      const heavy = 1 / Math.sqrt(b.u.how.mass), [c, s] = [Math.cos(b.h), Math.sin(b.h)], along = j.d[0] * c + j.d[1] * s, side = -j.d[0] * s + j.d[1] * c;
      b.vup += 34 * j.s * heavy; b.vox += 46 * j.s * j.d[0] * heavy; b.voy += 46 * j.s * j.d[1] * heavy; b.vp += 5 * j.s * along * -1 * heavy; b.vq += 5 * j.s * side * heavy;
      for (const q of b.u.all) if (q !== b && q.dead > t) { const [x, y] = [q.x - b.x, q.y - b.y], l = Math.hypot(x, y); if (l < Math.max(27, b.L * 1.75) && (x * j.d[0] + y * j.d[1]) / l > 0.35) this.jolt(q, j.s * j.tired, j.d, j.tired, 0.065); }
    }
    for (const b of this.all) this.move(b), (b.press *= 1 - 1.5 * DT);
    for (let k = 0; k < 4; k++) this.apart();
    for (const b of this.all) { b.sp = mix(b.sp, Math.hypot(b.x - b.px, b.y - b.py) / DT, 0.2); b.px = b.x; b.py = b.y; }
  }
  meet(u: Run, foe: Run, [b, q]: [B, B]) {
    const t = this.t; u.touch = t; if (foe.touch === Infinity) foe.touch = t;
    this.log.push(`${u.o.id} meets ${foe.o.id} at ${t.toFixed(2)}`);
    const [, , h] = u.path.at(u.s), d: Pt = [Math.cos(h), Math.sin(h)], big = u.o.kind === "horse" ? 1.7 : u.o.kind === "elephants" ? 1.5 : 1.05;
    // The ones struck pass it on to the rear; in the attacker the ranks behind run up on the front.
    for (const f of u.all) if (f.rank === 0) {
      const [v, l] = this.near(f, foe); const raw = u.o.kind === "gauls" ? 0.9 * H(f.n, 31) : 0.12 * H(f.n, 31);
      if (v && l < 60) { this.jolt(v, big, d, 0.88, raw); this.dust.push({ t: t + raw, x: v.x, y: v.y, s: 7 + 3 * big }); }
    }
    for (const f of u.all) this.jolt(f, big * 0.6 * 0.9 ** f.rank, [-d[0] * 0.4, -d[1] * 0.4], 0, 0.05 + 0.1 * f.rank);
    // Struck from the side: the files on that side turn like a door.
    if (Math.abs(turn(h + Math.PI, q.h)) > 1) foe.flank = { t, h: h + Math.PI, at: [q.x, q.y] };

  }
  shoveJolt(q: Shove) {
    const u = this.run(q.by), foe = this.run(q.on), [, , h] = u.path.at(u.s), d: Pt = [Math.cos(h), Math.sin(h)], s = cl(Math.abs(q.d) / 9, 0.45, 1.2);
    for (const f of u.all) if (f.rank === 0 && f.dead > this.t) { const [v, l] = this.near(f, foe); if (v && l < 46) this.jolt(v, s, d, 0.84, 0.1 * H(f.n, q.t)); }
  }
  kill(u: Run) {
    const t = this.t; let best: B | null = null, m = Infinity;
    const gone = u.broke < t;
    for (const b of u.all) if (b.dead > t && !(gone && b.fled > t + 2)) { const l = Math.min(...this.runs.filter((q) => q.o.side !== u.o.side).map((q) => this.near(b, q)[1])) * (0.8 + 0.7 * H(b.n, Math.round(t * 10))); if (l < m) (m = l), (best = b); }
    if (!best) return; const b = best;
    let d: Pt = [-Math.cos(b.h), -Math.sin(b.h)], f = Infinity;
    for (const q of this.all) if (q.u.o.side !== b.u.o.side && q.dead > t) { const l = Math.hypot(b.x - q.x, b.y - q.y); if (l < f) (f = l), (d = [(b.x - q.x) / l, (b.y - q.y) / l]); }
    this.drop(b, d);
  }
  drop(b: B, d: Pt) {
    const t = this.t; b.dead = t; b.fall = d; this.dust.push({ t: t + 0.55, x: b.x + 8 * d[0], y: b.y + 8 * d[1], s: 6 });
    for (const q of b.u.all) if (q !== b && q.dead > t && Math.hypot(q.x - b.x, q.y - b.y) < b.L * 1.7) this.jolt(q, 0.4, d, 0.6, 0.35);
    if (b.fled > t) for (const q of b.u.all) if (q.file === b.file && q.rank > b.rank) q.aim = Math.max(q.aim, 1), (q.free = t + 1.5 + 0.25 * (q.rank - b.rank)); // steps up later
  }
  scatter(u: Run) {
    const { spot } = u.o.breaks!, ranks = Math.max(...u.all.map((b) => b.rank)) || 1, files = Math.max(...u.all.map((b) => b.file));
    // From the rear and from one end: who sees the others go, goes.
    for (const b of u.all) if (b.dead > this.t) b.fled = this.t + 1.9 * (1 - b.rank / ranks) + 1.2 * Math.abs(b.file / files - (spot > 0 ? 1 : 0)) + 0.7 * H(b.n, 51);
  }
  throwing(u: Run, foe: Run) {
    for (const b of u.all) if (this.t > b.next + 2.5) {
      const [q, d] = this.near(b, foe); if (!q || d > 105 || d < 30) continue;
      b.next = this.t + 0.8 * H(b.n, Math.round(this.t * 7)); b.strike = this.t; const long = d / 95;
      const hit = H(b.n, Math.round(this.t * 13)) < 0.7;
      this.darts.push({ t0: this.t, t1: this.t + long, a: [b.x, b.y], b: hit ? q : null, to: [q.x + 14 * (H(b.n, 61) - 0.5), q.y + 26 * (H(b.n, 62) - 0.5)], off: [9 * (H(b.n, 63) - 0.5), 9 * (H(this.darts.length, 64) - 0.5)], k: this.darts.length });
      if (hit) this.jolt(q, 0.42, [(q.x - b.x) / d, (q.y - b.y) / d], 0.5, long);
    }
  }
  move(b: B) {
    const t = this.t, u = b.u;
    if (b.dead < t) return;
    // Springs: the push that fades, the hop, the tilt.
    const S = (x: number, v: number, k: number, c: number): Pt => { v += (-k * x - c * v) * DT; return [x + v * DT, v]; };
    [b.ox, b.vox] = S(b.ox, b.vox, 40, 9); [b.oy, b.voy] = S(b.oy, b.voy, 40, 9);
    b.vup -= 190 * DT; b.up += b.vup * DT; if (b.up < 0) { b.up = 0; b.vup = b.vup < -14 ? -0.25 * b.vup : 0; }
    if (b.aim && t > b.free) { b.rank = [...u.all].filter((q) => q !== b && q.file === b.file && q.rank < b.rank && q.dead > t).length; b.aim = 0; }
    let lean = 0, tip = 0;
    if (t > b.fled) { // each for himself
      const to = u.o.breaks!.to, away = Math.atan2(to[1], to[0]) + (H(b.n, 71) - 0.5) * 1.1, since = t - b.fled;
      const d = turn(b.h, away); b.h += cl(d, -4 * DT, 4 * DT);
      const v = LEN * (1.5 + 0.7 * H(b.n, 72)) * ease(since / 1.1) * cl(1.15 - Math.abs(d) / 2.4); b.x += v * Math.cos(b.h) * DT; b.y += v * Math.sin(b.h) * DT;
      b.stride += (v / 12) * DT; b.lift = 5 * Math.abs(Math.sin(Math.PI * b.stride)) * ease(since); lean = -0.16 * ease(since); tip = 0.16 * Math.sin(Math.PI * b.stride) * ease(since);
    } else {
      const [x, y, h] = this.goal(b); let face = h; const war = t > u.touch && !u.after && !u.off;
      const k = u.off ? 3.2 : u.o.ring ? 6 : war ? 7 : u.touch < Infinity ? 3.5 : 16;
      const [mx, my] = [(x - b.x) * (1 - Math.exp(-k * DT)), (y - b.y) * (1 - Math.exp(-k * DT))], l = Math.hypot(mx, my), most = (u.off || u.o.ring ? 3 : u.touch < Infinity ? 2.2 : 3.4) * LEN * DT, c = l > most ? most / l : 1;
      if (b.col < t) { b.x += mx * c; b.y += my * c; }
      if (u.flank && t > u.flank.t && t < u.broke) { // struck from the side: whoever is near turns to face him, the nearest first
        let [m, to] = [34, h]; for (const e of this.runs) if (e.o.side !== u.o.side && e.touch < t) { const [q, d] = this.near(b, e); if (q && d < m) (m = d), (to = Math.atan2(q.y - b.y, q.x - b.x)); }
        if (m < 34) { const quarter = h + Math.round(turn(h, to) / (Math.PI / 2)) * (Math.PI / 2); face = mix(h, h + turn(h, quarter), ease((t - u.flank.t - 0.15) / 0.9)); } }
      b.h += cl(turn(b.h, face) * 0.14, -3.4 * DT, 3.4 * DT);
      const w = u.how, kind = u.o.kind;
      if (war || (u.touch < Infinity && t < u.touch + 1)) this.fighting(b);
      if (kind === "horse" || kind === "numidians") { lean = 0.17 * Math.sin(2 * Math.PI * b.stride) * cl(u.v / 20); if (u.o.ring) tip = -0.16; }
      else if (kind === "elephants") { tip = 0.13 * Math.sin(Math.PI * b.stride) * cl(u.v / 6); if (Math.floor(b.stride) !== Math.floor(b.stride - (u.v * DT) / w.step) && u.v > 4) this.stamp(b); }
      else lean = -0.12 * (b.lift / w.up);
      // Whoever presses leans in, whoever gives way tilts back.
      const [press, yield_] = this.pressure(b); lean += -0.2 * press * 0.9 ** b.rank + 0.24 * yield_ * 0.88 ** b.rank;
      const s = cl((t - b.strike) / 0.75); if (s < 1) { const a = s < 0.3 ? ease(s / 0.3) : 1 - ease((s - 0.3) / 0.7); lean -= 0.22 * a; const r = 4.2 * a; b.lift = Math.max(b.lift, 1.5 * a); b.sp = r; }
    }
    b.vp += (-120 * (b.p - lean) - 13 * b.vp) * DT; b.p += b.vp * DT; b.vq += (-120 * (b.q - tip) - 13 * b.vq) * DT; b.q += b.vq * DT;
    b.p = cl(b.p, -0.6, 0.6); b.q = cl(b.q, -0.6, 0.6);
  }
  pressure(b: B): Pt {
    let [press, giving] = [0, 0];
    for (const q of this.o.shoves) { const a = ease((this.t - q.t + 0.9) / 0.6) * (1 - ease((this.t - q.t - 0.9) / 1.2)); if (q.by === b.u.o.id) press = Math.max(press, 0.35, a); if (q.on === b.u.o.id) giving = Math.max(giving, a); }
    const on = this.t > b.u.touch && this.t < b.u.broke && !b.u.after ? 1 : 0; return [press * on, giving * on];
  }
  /** A blow has a giver and a taker. */
  fighting(b: B) {
    const t = this.t; if (t < b.next || b.u.o.kind === "elephants") return;
    for (const u of this.runs) if (u.o.side !== b.u.o.side) { const [q, l] = this.near(b, u); if (q && l < (b.L + q.L) / 2 + 9) {
      b.next = t + 2.8 + 1.8 * H(b.n, Math.round(t * 10)); b.strike = t; const d: Pt = [(q.x - b.x) / l, (q.y - b.y) / l]; b.vox += 38 * d[0]; b.voy += 38 * d[1]; this.jolt(q, 0.5, d, 0.45, 0.17); return; } }
    b.next = t + 0.3;
  }
  stamp(b: B) { this.dust.push({ t: this.t, x: b.x, y: b.y, s: 5 }); for (const q of this.all) if (q !== b && q.u.o.kind !== "elephants" && q.dead > this.t) { const l = Math.hypot(q.x - b.x, q.y - b.y); if (l < 85) this.jolt(q, 0.5 * (1 - l / 110), [(q.x - b.x) / l * 0.3, (q.y - b.y) / l * 0.3], 0, l / 400); } }
  /** Nobody stands in another. Boxes that look the same way are parted as boxes, others as discs. Heavy ones move less; elephants throw over whom they shove. */
  apart() {
    const t = this.t, A = this.all;
    for (let i = 0; i < A.length; i++) { const a = A[i]!; if (a.dead < t - 0.9) continue;
      for (let j = i + 1; j < A.length; j++) { const b = A[j]!; if (b.dead < t - 0.9) continue; const [dx, dy] = [b.x - a.x, b.y - a.y]; if (Math.abs(dx) > 40 || Math.abs(dy) > 40) continue;
        const c = this.over(a, b); if (!c) continue; let [nx, ny, deep] = c;
        // An elephant parts the ranks: whoever is before it goes aside, to the side he stands on.
        for (const [e, q, sg] of [[a, b, 1], [b, a, -1]] as const) if (e.u.o.through && q.u.o.side !== e.u.o.side && q.dead > t) {
          const mid = e.u.all.reduce((m, z) => m + z.y, 0) / e.u.all.length, side = (H(q.n, 90) < 0.12 ? -1 : 1) * Math.sign(q.y - mid || 1), l = Math.hypot(0.35, 1); nx = (sg * 0.35 * Math.sign(Math.cos(e.h))) / l; ny = (sg * side) / l; deep = Math.min(deep, 2.1);
        }
        const loose = (q: B) => (q.dead < t ? 0.02 : 1 / q.u.how.mass), [wa, wb] = [loose(a), loose(b)], k = (deep * 0.6) / (wa + wb);
        a.press = Math.min(1, a.press + deep * 0.02); b.press = Math.min(1, b.press + deep * 0.02); a.x -= nx * k * wa; a.y -= ny * k * wa; b.x += nx * k * wb; b.y += ny * k * wb;
        for (const [e, q, s] of [[a, b, 1], [b, a, -1]] as const) if (e.u.o.kind === "elephants" && q.u.o.side !== e.u.o.side && e.u.v > 6) { q.col = t + 1.6; if (deep > 0.4 && H(q.n, 81) < 0.42 && q.dead > t && e.u.o.through) this.drop(q, [nx * s, ny * s]); else this.jolt(q, 0.9, [nx * s, ny * s], 0.6); }
      } }
  }
  over(a: B, b: B): [number, number, number] | null {
    let best = Infinity, n: Pt = [1, 0]; const [dx, dy] = [b.x - a.x, b.y - a.y];
    for (const h of [a.h, a.h + Math.PI / 2, b.h, b.h + Math.PI / 2]) {
      const [c, s] = [Math.cos(h), Math.sin(h)], half = (q: B) => (q.L / 2) * Math.abs(Math.cos(q.h - h)) + (q.W / 2) * Math.abs(Math.sin(q.h - h)), d = dx * c + dy * s, deep = half(a) + half(b) + 0.8 - Math.abs(d);
      if (deep <= 0) return null; if (deep < best) (best = deep), (n = d < 0 ? [-c, -s] : [c, s]);
    }
    return [n[0], n[1], best];
  }
  /** What is drawn: x, y, height of the middle over the ground, heading, pitch, roll, length, width, height, mark shown, dead, side, kind. */
  picture(): number[] {
    const t = this.t, out: number[] = [];
    for (const b of this.all) {
      let [x, y, z, p, q, L, W, T, dead] = [b.x + b.ox, b.y + b.oy, 0, b.p, b.q, b.L, b.W, b.T, 0];
      const low = b.u.o.kind === "elephants" || b.u.o.kind === "horse" || b.u.o.kind === "numidians";
      const box = (size: number, tall: number, a: number): Pt => { const [c, s] = [Math.cos(a), Math.sin(Math.abs(a))]; return [Math.sign(a) * (-size / 2 + (size / 2) * c - (tall / 2) * s), (size / 2) * s + (tall / 2) * c]; };
      if (b.dead < t) {
        // It tips over its own edge, away from the blow, knocks once and lies on its side: no mark, its dark face up.
        const u = cl((t - b.dead) / 0.62), k = u < 1 ? u * u * u : 1 - 0.07 * Math.max(0, Math.sin(((t - b.dead - 0.62) / 0.28) * Math.PI)) * (t - b.dead < 0.9 ? 1 : 0);
        const [c, s] = [Math.cos(b.h), Math.sin(b.h)], along = b.fall[0] * c + b.fall[1] * s, side = -b.fall[0] * s + b.fall[1] * c, long = Math.abs(along) > Math.abs(side) && !low;
        const flat = 1 - 0.62 * ease((t - b.dead - 0.7) / 1.6), a = (k * Math.PI) / 2; dead = k;
        if (long) { const sg = along > 0 ? -1 : 1; L *= flat; const [o, up] = box(L, T, a * sg); x += o * c; y += o * s; z = up; p = a * sg; q = 0; }
        else { const sg = side > 0 ? 1 : -1; W *= flat; const [o, up] = box(W, T, a); x += sg * o * s * 1; y -= sg * o * c * 1; z = up; q = a * sg; p = 0; }
      } else {
        z = Math.max(box(L, T, p)[1], box(W, T, q)[1]) + b.lift + b.up;
        // Who steps on the fallen stands higher.
        for (const d of this.all) if (d.dead < t - 1 && Math.abs(d.x - x) < 16 && Math.abs(d.y - y) < 16) { z += 3.6 * ease((16 - Math.hypot(d.x - x, d.y - y)) / 9); break; }
      }
      const each = low || b.u.o.kind === "elephants", mark = b.dead < t || (!each && (t > b.fled || b.rank > 0)) ? 0 : 1;
      out.push(x, y, z, b.h, p, q, L, W, T, mark, dead, "CRG".indexOf(b.u.o.side), ["foot", "gauls", "legion", "horse", "numidians", "elephants", "big"].indexOf(b.u.o.kind));
    }
    return out;
  }
  /** Darts in the air and stuck: x, y, height, heading, pitch. */
  flying(): number[] {
    const out: number[] = [], t = this.t;
    for (const d of this.darts) {
      if (t < d.t0) continue; const u = cl((t - d.t0) / (d.t1 - d.t0)), on = d.b, c = on ? Math.cos(on.h) : 1, s = on ? Math.sin(on.h) : 0;
      const end: Pt = on ? [on.x + on.ox + d.off[0] * c - d.off[1] * s, on.y + on.oy + d.off[0] * s + d.off[1] * c] : d.to; if (on && on.dead < t && u >= 1) continue;
      const h = Math.atan2(end[1] - d.a[1], end[0] - d.a[0]), top = on ? on.T + on.lift + on.up + 3 : 3, z = mix(15, top, u) + 24 * 4 * u * (1 - u) * Math.min(1, d.t1 - d.t0);
      out.push(mix(d.a[0], end[0], u), mix(d.a[1], end[1], u), z, h, u < 1 ? 0.75 * (1 - 2 * u) : -0.85);
    }
    return out;
  }
}
