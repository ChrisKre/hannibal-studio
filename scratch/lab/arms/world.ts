/**
 * Lab prototype (30 Dec 2026): what the man-by-man fight (../troops/sim.ts) still lacked. Horse, elephants, things that fly, long spears.
 * Metres and seconds, x east, y north, headings counter-clockwise from east; fixed steps and one seed, so the same order gives the same fight.
 * The order says who holds, who breaks, how many fall and how many elephants turn. Where, when exactly and to whom follows from the bodies.
 */
import { DT, newFeet, walkOn, type Man as Walker } from "../troops/sim.ts";
export { DT };
export type Arm = "sword" | "spear" | "javelin" | "bow" | "sling" | "rock";
/** What a formation is to the simulation; which army may use which stands in ../forms/sheet.ts, with its passage. */
export interface Form { room: [number, number]; shields: "wall" | "roof" | "ring"; /** The wall comes apart when this share of the front has lost its shield. */ breaks?: number }
export interface Order {
  id: string; side: 0 | 1 | 2; foe: 0 | 1 | 2; kind: 0 | 1 | 2; files: number; ranks: number; at: [number, number]; h: number;
  /** Room for each, across and in depth. */ room: [number, number]; arm: Arm; shield: 0 | 1 | 2; ammo?: number;
  /** stand: keeps its place. attack: walks up and fights. throw: runs forward `dist`, throws, runs back at `until`. ride: charges at `charges`. drive: elephants. */
  plan: "stand" | "attack" | "throw" | "ride" | "drive" | "ring" | "mob";
  form?: Form; /** Formed only when the foe is this near (m), or from this second (roof, ring). */ late?: number;
  /** Javelins before the swords: at how many metres, how many ranks; `none`: no time, they are dropped. */ volley?: { at: number; ranks: number; none?: boolean };
  /** Stands this much higher (m), on a rampart. */ z?: number; /** Walks this far (m) and stays. */ stop?: number;
  /** How many leap onto the wall of shields. */ leap?: number;
  /** Ring: marches this many abreast before; which files run out, from when to when. Mob: from which bearing to which it surrounds. */ column?: number; sally?: [number, number, number, number][]; arc?: [number, number];
  go?: number; pace?: number; dist?: number; until?: number; charges?: number[]; wheel?: 1 | -1; every?: number;
  /** Metres back from its place where it ends up after throwing; metres forward where riders gather for the next charge. */ home?: number; rally?: number;
  /** Men who fall at most, and between which seconds they may; whom it hits follows from the blows. */ lose?: [number, number, number];
  /** It breaks when a rider is this near (m), beginning at one end (-1 to 1). */ breaks?: { near: number; spot: number };
  /** Elephants: how many turn back, and when. */ turn?: [number, number];
}
interface Hoof { x: number; y: number; z: number; fx: number; fy: number; up: boolean; u: number }
export interface Body {
  id: number; u: Unit; side: number; kind: 0 | 1 | 2; x: number; y: number; vx: number; vy: number; h: number; own: number[]; file: number; rank: number;
  // On foot
  feet: Walker["feet"]; phase: number; guard: number; cover: number; ax: number; ay: number;
  act: "" | "stab" | "guard" | "reel" | "throw" | "rear" | "leap" | "tug"; a0: number; aT: number; hit: boolean; next: number; foe: Body | null; rush: number;
  ammo: number; fear: number; flees: number; dead: number; down: number; low: number; fall: number; load: number;
  // On four legs
  v: number; w: number; roll: number; hoofs: Hoof[]; job: "wait" | "go" | "shy" | "away" | "in"; hd: number; vd: number; hits: number; turned: number; turn: number; charge: number; free: number; side0: number;
  /** Second he lost his shield; how far it is over his head; where it points (-1 left, 1 right); second a javelin pinned it. */ bare: number; roof: number; edge: number; pin: number; bear: number;
}
export interface Unit { o: Order; men: Body[]; x: number; y: number; v: number; lost: number; broke: number; met: number; /** 1: in open order, 0: closed up. */ loose: number; formed: number; open: number; gap: number; stage: 0 | 1 | 2; t1: number; cx: number; cy: number }
export interface Missile { x: number; y: number; z: number; vx: number; vy: number; vz: number; arm: Arm; by: Body; t0: number; is: "fly" | "ground" | "stuck" | "gone"; on?: Body; shield?: boolean; a?: number; b?: number; dh?: number; t1: number; roof?: boolean }
export interface Prop { x: number; y: number; h: number; t: number; side: number }
/** What he has in his hand now. */ export const armOf = (m: Body): Arm => (m.u.o.volley && m.ammo > 0 && m.u.stage < 2 ? "javelin" : m.u.o.arm);

const TAU = Math.PI * 2, G = 9.81;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** How fast it leaves the hand (m/s) and how well it is aimed (radians). Javelin: thrown replicas, Milks and others 2019. Arrow and stone: assumed. */
const FLY = { javelin: [17.5, 0.035, 0.55], bow: [45, 0.012, 0.72], sling: [34, 0.02, 0.7], rock: [13, 0.05, 0.55] } as Record<Arm, [number, number, number]>;
/** Four legs. push, brake (m/s²); grip: sideways (m/s²), 0.6 g is the most measured on polo ponies, riders here use less; turn: fastest on the spot. */
const LEGS = {
  1: { push: 2.6, brake: 4.6, grip: 4.6, turn: 2.0, mass: 480, r: 0.36, at: [0.85, 0, -0.85], hip: [0.52, 0.15], lift: 0.22 },
  2: { push: 1.1, brake: 2.2, grip: 2.4, turn: 0.9, mass: 2900, r: 0.72, at: [1.05, 0, -1.05], hip: [0.82, 0.36], lift: 0.26 },
} as const;
/** Which hoof when: left hind, left fore, right hind, right fore, as parts of a stride, and how long each stays on the ground. Elephants never leave the ground with all four. */
const gait = (kind: number, v: number): [number[], number] => kind === 2 ? [[0, 0.22, 0.5, 0.72], clamp(0.7 - 0.03 * v, 0.52, 0.7)] : v < 2.3 ? [[0, 0.25, 0.5, 0.75], 0.62] : v < 4.8 ? [[0, 0.5, 0.5, 0], 0.42] : [[0, 0.46, 0.12, 0.6], 0.27];
const stride = (kind: number, v: number) => (kind === 2 ? 1.3 + 0.5 * v : 1.15 + 0.55 * v);

export class World {
  t = 0; units: Unit[] = []; men: Body[] = []; mounts: Body[] = []; flying: Missile[] = []; props: Prop[] = [];
  count = { thrown: 0, shield: 0, body: 0, ground: 0, refused: 0, through: 0, knocked: 0, stopped: 0, inside: 0, stabs: 0, roof: 0, pinned: 0, dropped: 0, torn: 0 };
  private s: number; private grid = new Map<number, Body[]>(); private tick = 0;
  constructor(orders: Order[], seed = 7) {
    this.s = seed * 7919 + 13;
    for (const o of orders) {
      const u: Unit = { o, men: [], x: o.at[0], y: o.at[1], v: 0, lost: 0, broke: Infinity, met: Infinity, loose: o.form && o.late === undefined ? 0 : 1, formed: o.form && o.late === undefined ? 0 : Infinity, open: Infinity, gap: 99, stage: 0, t1: 0, cx: o.at[0], cy: o.at[1] }; this.units.push(u);
      for (let r = 0; r < o.ranks; r++) for (let f = 0; f < o.files; f++) {
        const own = Array.from({ length: 8 }, () => this.r());
        const m = { id: this.men.length, u, side: o.side, kind: o.kind, vx: 0, vy: 0, h: o.h + (own[0]! - 0.5) * 0.25, own, file: f, rank: r, phase: this.r() * TAU, guard: 0, cover: 0, ax: 0, ay: 0, act: "", a0: 0, aT: 1, hit: false, next: 0, foe: null, rush: -9, ammo: o.ammo ?? 0, fear: 0, flees: Infinity, dead: Infinity, down: Infinity, low: 0, fall: 0, load: 0, v: 0, w: 0, roll: 0, hoofs: [], job: "wait", hd: o.h, vd: 0, hits: 0, turned: Infinity, turn: o.wheel ?? 1, charge: -1, free: o.kind ? 99 : 0, side0: 0, sx: 0, sy: 0, px: 0, py: 0, bare: Infinity, roof: 0, edge: 0, pin: Infinity, bear: 0 } as unknown as Body;
        [m.x, m.y] = this.slot(m); m.feet = newFeet(m.x, m.y, m.h);
        if (m.kind) { const L = LEGS[m.kind]; m.hoofs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const [x, y] = this.hip(m, a! * L.hip[0], b! * L.hip[1], m.h); return { x, y, z: 0, fx: x, fy: y, up: false, u: 0 }; }); m.phase = this.r(); this.mounts.push(m); }
        u.men.push(m); this.men.push(m);
      }
    }
  }
  r(): number { this.s = (this.s + 0x6d2b79f5) | 0; let q = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }
  private n(): number { return (this.r() + this.r() + this.r() - 1.5) * 1.6; }
  private hip(m: Body, a: number, b: number, h: number): [number, number] { return [m.x + Math.cos(h) * a - Math.sin(h) * b, m.y + Math.sin(h) * a + Math.cos(h) * b]; }
  /** A man's place in his unit; the looser the unit stands, the less exactly. */
  slot(m: Body, ahead = 0, rank = m.rank): [number, number] {
    const { o } = m.u, [c, q] = [Math.cos(o.h), Math.sin(o.h)], f = o.form, l = m.u.loose, room = f ? [f.room[0] + l * (o.room[0] - f.room[0]), f.room[1] + l * (o.room[1] - f.room[1])] : o.room, loose = f ? Math.max(0, room[0]! - 0.8) : room[0]! - 0.8;
    if (o.column && m.u.formed === Infinity) { const i = m.u.men.length ? m.id - m.u.men[0]!.id : m.rank * o.files + m.file, k = o.column, a = (i % k - (k - 1) / 2) * 1.05, b = Math.floor(i / k) * 1.35; return [m.u.x - b * c + a * q, m.u.y - b * q - a * c]; }
    const side = (m.file - (o.files - 1) / 2) * room[0]! + (m.own[1]! - 0.5) * 0.35 * loose, back = rank * room[1]! + (m.own[2]! - 0.5) * 0.45 * loose - ahead;
    return [m.u.x - back * c + side * q, m.u.y - back * q - side * c];
  }
  up(m: Body): boolean { return m.dead > this.t && m.low < 0.3; }
  private near(x: number, y: number, R: number, f: (m: Body, d: number) => void) {
    for (let i = Math.floor((x - R) / 3); i <= Math.floor((x + R) / 3); i++) for (let j = Math.floor((y - R) / 3); j <= Math.floor((y + R) / 3); j++)
      for (const m of this.grid.get(i * 4096 + j) ?? []) { const d = Math.hypot(m.x - x, m.y - y); if (d < R) f(m, d); }
  }
  private do(m: Body, act: Body["act"], T: number) { m.act = act; m.a0 = this.t; m.aT = T; m.hit = false; }

  step(): void {
    const { t } = this; this.grid.clear();
    for (const m of this.men) if (!m.kind && m.dead > t) { const k = Math.floor(m.x / 3) * 4096 + Math.floor(m.y / 3); (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(m); }
    for (const u of this.units) this.captain(u);
    if (this.tick % 6 === 0) this.eyes();
    for (const m of this.men) if (m.dead > t) m.kind ? this.mount(m) : this.man(m);
    this.bodies(); this.fly();
    for (const m of this.men) m.kind ? this.legs(m) : this.feet(m);
    this.tick++; this.t = this.tick * DT;
  }
  private captain(u: Unit): void {
    const { o } = u, t = this.t; if (o.form || o.volley || o.plan === "mob") this.shape(u);
    if ((o.stop !== undefined && Math.hypot(u.x - o.at[0], u.y - o.at[1]) > o.stop - 0.4 * u.v) || (u.stage === 1) || (o.plan === "ring" && u.formed < Infinity)) { u.v = Math.max(0, u.v - 1.6 * DT); u.x += Math.cos(o.h) * u.v * DT; u.y += Math.sin(o.h) * u.v * DT; return; }
    if (u.stage === 2 && u.met === Infinity && t > (o.go ?? 0)) { u.v += (2.9 - u.v) * 1.1 * DT; u.x += Math.cos(o.h) * u.v * DT; u.y += Math.sin(o.h) * u.v * DT; return; }
    if ((o.plan !== "attack" && o.plan !== "ring") || u.met < Infinity || t < (o.go ?? 0)) return;
    u.v += (o.pace! - u.v) * 1.2 * DT; u.x += Math.cos(o.h) * u.v * DT; u.y += Math.sin(o.h) * u.v * DT;
  }
  /** Closes up, opens, throws, forms the ring: what a unit does as one. */
  private shape(u: Unit): void {
    const { t } = this, { o } = u, [c, q] = [Math.cos(o.h), Math.sin(o.h)];
    if (this.tick % 6 === 0) { u.gap = 99; const front = Math.max(...u.men.filter((m) => this.up(m)).map((m) => (m.x - u.x) * c + (m.y - u.y) * q)); for (const p of this.men) if (p.side === o.foe && !p.u.o.z && this.up(p) && p.flees > t) u.gap = Math.min(u.gap, (p.x - u.x) * c + (p.y - u.y) * q - front); }
    if (o.volley && t > (o.go ?? 0)) {
      if (u.stage === 0 && u.gap < o.volley.at) { u.stage = o.volley.none ? 2 : 1; u.t1 = t; }
      if (u.stage === 1 && (t > u.t1 + 5 || (t > u.t1 + 1.5 && !u.men.some((m) => this.up(m) && m.rank < o.volley!.ranks && (m.ammo > 0 || m.act === "throw"))))) { u.stage = 2; u.t1 = t; }
      // Whoever still has a javelin lets it fall and draws the sword.
      if (u.stage === 2) for (const m of u.men) if (m.ammo > 0 && t > u.t1 + 0.6 * m.own[3]!) { m.ammo = 0; const a = m.h + 1.2 * (m.own[5]! - 0.5); this.flying.push({ x: m.x + 0.5 * Math.sin(m.h), y: m.y - 0.5 * Math.cos(m.h), z: 0, vx: Math.cos(a), vy: Math.sin(a), vz: 0, arm: "javelin", by: m, t0: t, is: "ground", t1: t }); }
    }
    if (!o.form) return;
    if (u.formed === Infinity && (o.form.shields === "wall" ? u.gap < o.late! : t > o.late!)) { u.formed = t; if (o.form.shields === "ring") this.assign(u); }
    if (o.form.breaks && u.open === Infinity && this.tick % 6 === 0) { const front = u.men.filter((m) => this.up(m) && this.ahead(m) === 0); if (front.length && front.filter((m) => m.bare <= t).length / front.length >= o.form.breaks) u.open = t; }
    const to = u.formed <= t && u.open > t ? 0 : 1; u.loose += clamp(to - u.loose, -DT / 2.2, DT / 4);
  }
  /** How many of his file still stand before him. */
  ahead(m: Body): number { let n = 0; for (const p of m.u.men) if (p.file === m.file && p.rank < m.rank && p.dead > this.t) n++; return n; }
  /** Out of the column each goes to a place of the ring near him: places are swapped as long as that saves way. */
  private assign(u: Unit): void {
    const { o } = u, L = (Math.ceil(u.men.length / o.column!) - 1) * 1.35 * 0.5; u.cx = u.x - Math.cos(o.h) * L; u.cy = u.y - Math.sin(o.h) * L;
    const spot = (m: Body, f: number, r: number) => { const [x, y] = this.round(u, f, r); return Math.hypot(x - m.x, y - m.y) ** 2; };
    for (let k = 0; k < 12; k++) for (const a of u.men) for (const b of u.men) if (a.id < b.id && spot(a, b.file, b.rank) + spot(b, a.file, a.rank) < spot(a, a.file, a.rank) + spot(b, b.file, b.rank) - 1e-6) [a.file, a.rank, b.file, b.rank] = [b.file, b.rank, a.file, a.rank];
  }
  private round(u: Unit, file: number, rank: number): [number, number, number] { const { o } = u, a = (file / o.files) * TAU, R = (o.files * o.form!.room[0]) / TAU - rank * o.form!.room[1]; return [u.cx + R * Math.cos(a), u.cy + R * Math.sin(a), a]; }
  /** Those in the ring, those who run out of it, and the crowd around them. */
  private around(m: Body): [number, number, number, number, number, boolean] {
    const { t } = this, { u } = m, { o } = u, k = m.own;
    if (o.plan === "ring") {
      if (u.formed === Infinity) { const [x, y] = this.slot(m); return [(x - m.x) * 1.5 + u.v * Math.cos(o.h), (y - m.y) * 1.5 + u.v * Math.sin(o.h), o.h, 2.2, 0, false]; }
      const r = this.ahead(m); let [x, y, a] = this.round(u, m.file, r); let fast = 2.6;
      const out = o.sally?.find(([f0, f1, t0, t1]) => m.file >= f0 && m.file <= f1 && t > t0 + 0.7 * k[3]! && t < t1 + 0.8 * k[4]!);
      if (out) { a = ((out[0] + out[1]) / 2 / o.files) * TAU; const w = (m.file - (out[0] + out[1]) / 2) * 1.25, d = 19 - r * 1.5; [x, y] = [u.cx + Math.cos(a) * d - Math.sin(a) * w, u.cy + Math.sin(a) * d + Math.cos(a) * w]; fast = 3.6; const f = m.foe; if (f) { const d2 = Math.hypot(f.x - m.x, f.y - m.y); if (d2 < 3) [x, y] = [f.x, f.y]; this.blow(m, f, d2, 1.75); } }
      const [dx, dy] = [x - m.x, y - m.y], d = Math.hypot(dx, dy), g = Math.min(1.6, fast / Math.max(d, 0.1)); return [d > 0.12 ? dx * g : 0, d > 0.12 ? dy * g : 0, d > 2.5 ? Math.atan2(dy, dx) : a, fast, 1, false];
    }
    const ring = this.units.find((w) => w.o.plan === "ring")!, [cx, cy] = ring.formed < Infinity ? [ring.cx, ring.cy] : [ring.x - 9 * Math.cos(ring.o.h), ring.y - 9 * Math.sin(ring.o.h)];
    if (t < (o.go ?? 0) + 1.2 * k[3]!) return [0, 0, Math.atan2(cy - m.y, cx - m.x), 1, 0, false];
    if (!u.t1) { u.t1 = t; const [a0, a1] = o.arc!, mid = (a0 + a1) / 2, on = u.men.map((p) => [mid + wrap(Math.atan2(p.y - cy, p.x - cx) - mid), p] as const).sort((a, b) => a[0] - b[0]); on.forEach(([, p], i) => (p.bear = a0 + ((a1 - a0) * (i + 0.5)) / on.length)); }
    // Whoever runs at him he gives way to, and comes back when the other turns round.
    let [near, who]: [number, Body | null] = [9.5, null]; for (const p of ring.men) if (this.up(p)) { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < near) [near, who] = [d, p]; }
    if (who && (who as Body).vx * (m.x - (who as Body).x) + (who as Body).vy * (m.y - (who as Body).y) > 0.6 * near) { const a = Math.atan2(m.y - (who as Body).y, m.x - (who as Body).x) + 0.5 * (k[5]! - 0.5); return [Math.cos(a) * 4.1, Math.sin(a) * 4.1, a, 4.3, 0, false]; }
    const have = Math.atan2(m.y - cy, m.x - cx), turn = wrap(m.bear - have), a = have + clamp(turn, -0.45, 0.45), dart = m.act === "throw" ? 2.4 * Math.sin(Math.PI * clamp((t - m.a0) / m.aT)) : 0.9 * Math.sin(t * (0.5 + 0.4 * k[6]!) + 6 * k[7]!), R = o.dist! + 7 * k[0]! + (Math.abs(turn) > 0.5 ? 3 : 0) - dart;
    const [dx, dy] = [cx + R * Math.cos(a) - m.x, cy + R * Math.sin(a) - m.y], d = Math.hypot(dx, dy), g = Math.min(1.5, 3.4 / Math.max(d, 0.1)); return [d > 0.3 ? dx * g : 0, d > 0.3 ? dy * g : 0, d > 4 ? Math.atan2(dy, dx) : have + Math.PI, 3.6, 0.3, d < 3.5];
  }
  /** In a wall of shields he keeps his place and strikes at what comes to it. */
  private wall(m: Body, foe: Body | null, fd: number): [number, number, number, number] {
    const r = this.ahead(m), [x, y] = this.slot(m, 0, r); if (r === 0 && m.act !== "tug") this.blow(m, foe, fd, 1.75);
    return [(x - m.x) * 2.6, (y - m.y) * 2.6, foe && r === 0 && fd < 3 ? m.u.o.h + clamp(wrap(Math.atan2(foe.y - m.y, foe.x - m.x) - m.u.o.h), -0.35, 0.35) : m.u.o.h, r < 2 ? 1 : 0.3];
  }
  /** His shield is gone: it lies where it fell, with what stuck in it. */
  private lose(m: Body, dir: number, far: number): void {
    m.bare = this.t; const [x, y] = [m.x + Math.cos(dir) * far, m.y + Math.sin(dir) * far]; this.props.push({ x, y, h: dir + m.own[5]! * 2, t: this.t, side: m.side });
    for (const f of this.flying) if (f.is === "stuck" && f.on === m && f.shield) { f.is = "ground"; f.x = x; f.y = y; f.z = 0; }
  }

  /** Ten times a second: who stands before whom, what rides at whom, how fear runs. */
  private eyes(): void {
    const { t } = this, dt = 6 * DT;
    for (const m of this.men) {
      if (m.kind || m.dead <= t || m.flees <= t) continue;
      let [best, at]: [Body | null, number] = [null, 8]; let run = 0, all = 0;
      this.near(m.x, m.y, 8, (q, d) => {
        if (q.side === m.side) { if (d < 3 && q !== m && q.u === m.u) { all++; if (q.flees <= t) run++; } return; }
        if (!!q.u.o.z !== !!m.u.o.z) return;
        const c = d * (q === m.foe ? 0.75 : 1) * (q.flees <= t ? 1.6 : 1) + Math.abs(q.y - m.y) * 0.5; if (c < at && q.side === m.u.o.foe) [best, at] = [q, c]; });
      m.foe = best; const { o } = m.u;
      if (best && o.plan === "attack" && Math.hypot((best as Body).x - m.x, (best as Body).y - m.y) < 4) m.u.met = Math.min(m.u.met, t);
      if (o.leap && best && t > m.u.met + 2 && this.count.torn < o.leap && m.rank === 0 && !m.act && (best as Body).u.o.form && (best as Body).u.open > t && (best as Body).bare > t && Math.hypot((best as Body).x - m.x, (best as Body).y - m.y) < 2.1 && this.r() < 0.05) this.do(m, "leap", 1.9);
      if (o.breaks) {
        if (m.u.broke === Infinity) { for (const h of this.mounts) if (h.side !== m.side && h.job === "go" && Math.hypot(h.x - m.x, h.y - m.y) < o.breaks.near) m.u.broke = t; }
        else {
          const place = Math.abs((2 * m.file) / Math.max(1, o.files - 1) - 1 - o.breaks.spot) / 2, rear = m.rank / Math.max(1, o.ranks - 1);
          m.fear += dt * (1.5 * Math.max(0, 0.35 + rear - 1.2 * place) + 3.2 * (all ? run / all : 0) + 0.25 * (t - m.u.broke));
          if (m.fear > 0.3 + 0.7 * m.own[4]! + (m.rank === 0 ? 0.25 : 0)) { m.flees = t; m.act = ""; }
        }
      }
    }
    for (const u of this.units) if (u.o.turn && t > u.o.turn[1]) {
      // The order says how many turn; it is those the javelins hurt most.
      const n = u.men.filter((m) => m.turned < Infinity).length; if (n < u.o.turn[0]) { const m = u.men.filter((q) => q.turned === Infinity && q.dead > t && q.hits > 0 && !this.past(q)).sort((a, b) => b.hits - a.hits || a.id - b.id)[0]; if (m && (n === 0 || t > u.o.turn[1] + 1.1 * n)) m.turned = t; }
    }
  }
  private past(m: Body): boolean { return Math.cos(m.u.o.h) * (m.x - m.u.o.at[0]) > 48; }
  /** Danger on four legs: how soon it is here, and to which side it is shorter to step. */
  private danger(m: Body): [number, number, Body | null] {
    let [soon, way, who]: [number, number, Body | null] = [9, 0, null];
    for (const h of this.mounts) {
      if (h.dead <= this.t || h.v < 1.2) continue;
      const [dx, dy] = [m.x - h.x, m.y - h.y], [c, s] = [Math.cos(h.h), Math.sin(h.h)], fore = dx * c + dy * s, side = -dx * s + dy * c;
      if (fore < -1.5 || fore > 30 || Math.abs(side) > (h.kind === 2 ? 2.4 : 1.1)) continue;
      const T = Math.max(0, fore - 1.6) / h.v; if (T < soon) [soon, way, who] = [T, (side >= 0 ? 1 : -1), h];
    }
    return [soon, way, who];
  }
  private man(m: Body): void {
    const { t } = this, { u } = m, { o } = u, k = m.own;
    if (m.act && t > m.a0 + m.aT) m.act = "";
    // Knocked over: he lies, then gets up again.
    if (m.down < Infinity) { const s = t - m.down; m.low = s < 0.45 ? ease(s / 0.45) : 1 - ease((s - 1.7 - 1.5 * k[3]!) / 1.1); m.vx *= 1 - 3 * DT; m.vy *= 1 - 3 * DT; if (s > 1 && m.low <= 0) (m.down = Infinity), (m.low = 0); return; }
    const [c, q] = [Math.cos(o.h), Math.sin(o.h)], foe = m.foe, fd = foe ? Math.hypot(foe.x - m.x, foe.y - m.y) : Infinity;
    const [soon, aside, beast] = this.danger(m);
    let [wx, wy, look, most, guard] = [0, 0, o.h, 2.2, 0], top = 3.4;
    if (t >= m.flees) {
      const v = (3.4 + 1.5 * k[0]!) * ease((t - m.flees) / 0.9), a = o.h + Math.PI + (k[5]! - 0.5) * 0.9;
      [wx, wy, look, most, top] = [Math.cos(a) * v, Math.sin(a) * v, a, 5.2, 4.8];
    } else if (o.plan === "ring" || o.plan === "mob") { let may: boolean; [wx, wy, look, most, guard, may] = this.around(m); top = 5; if (o.plan === "mob") this.shoot(m, may); }
    else if (m.act === "leap" && foe) {
      const p = (t - m.a0) / m.aT, e = fd - (p < 0.72 ? 0.8 : 1.8); [wx, wy, look, guard, most, top] = [((foe.x - m.x) / fd) * e * 3, ((foe.y - m.y) / fd) * e * 3, Math.atan2(foe.y - m.y, foe.x - m.x), 1, 3.2, 9];
      if (!m.hit && p > 0.5) { m.hit = true; if (foe.bare > t && fd < 1.5) { this.count.torn++; this.lose(foe, look + Math.PI / 2, 1.1); this.hurt(foe, look, 0.7); } }
    }
    else if (o.plan === "attack" && u.met < Infinity && o.form?.shields === "wall" && u.open > t && u.formed <= t) { [wx, wy, look, guard] = this.wall(m, foe, fd); top = 5; most = 2.6; }
    else if (o.plan === "attack" && u.met < Infinity) { [wx, wy, look, guard] = this.duel(m, foe, fd); top = m.rush > t ? 5.5 : 3.6; most = 3; }
    else {
      const out = o.plan === "throw" && t > (o.go ?? 0) + 0.6 * k[3]! && t < o.until! + 0.8 * k[4]! && (m.ammo > 0 || m.act !== "");
      let [x, y] = this.slot(m, out ? o.dist! : o.plan === "throw" && t > (o.go ?? 0) + 3 ? -(o.home ?? 0) : 0); const err = Math.hypot(x - m.x, y - m.y);
      const fast = o.plan === "throw" ? 4.2 : 2.2; most = fast; if (o.plan === "throw") top = 4.6;
      // Whoever throws darts forward for it and falls back again.
      if (out && o.arm === "javelin") { const d = m.act === "throw" ? 2.6 * Math.sin(Math.PI * clamp((t - m.a0) / m.aT)) : 0.5 * Math.sin(t * (0.5 + 0.4 * k[6]!) + 6 * k[7]!); x += c * d; y += q * d; }
      const g = Math.min(1.5, fast / Math.max(err, 0.1)); if (err > 0.14 || u.v > 0.1) [wx, wy] = [(x - m.x) * g + (o.plan === "attack" ? u.v * c : 0), (y - m.y) * g + (o.plan === "attack" ? u.v * q : 0)];
      look = err > 2 ? Math.atan2(wy, wx) : o.h + 0.22 * Math.sin(t * 0.3 + 6 * k[5]!);
      // Horse is coming: spears down, shields up, the ranks close up on the man before them; a flinch, and he stands again.
      const rider = this.mounts.reduce((d, h) => (h.side !== m.side && h.dead > t && (h.job === "go" || h.job === "shy" || (h.job === "away" && h.v > 1 && Math.hypot(h.x - m.x, h.y - m.y) < 13)) ? Math.min(d, Math.hypot(h.x - m.x, h.y - m.y)) : d), 99);
      if (o.plan === "stand" && rider < 26 - 5 * k[3]!) { guard = 1; look = o.h + 0.1 * (k[6]! - 0.5); const press = 0.22 * m.rank * ease((24 - rider) / 14), flinch = m.rank === 0 ? 0.55 * k[4]! * ease((9 - rider) / 5) : 0; wx = (x + c * (press - flinch) - m.x) * 2.4; wy = (y + q * (press - flinch) - m.y) * 2.4; }
      else if (fd < 4) guard = 0.8;
      if (o.form && u.formed <= t && u.open > t) guard = o.form.shields === "wall" && m.rank > 1 ? 0.3 : 1; if (o.form?.shields === "roof" && err < 2) look = o.h;
      if (u.stage === 2) most = 3.6;
      this.shoot(m, out || o.plan === "stand" || (u.stage === 1 && m.rank < o.volley!.ranks));
      if (m.act === "throw") look = Math.atan2(m.hoofs.length ? 0 : (this.aim(m)?.y ?? m.y + q) - m.y, (this.aim(m)?.x ?? m.x + c) - m.x);
    }
    // An elephant is stepped aside for, by anybody; a horse only by those who are not in a closed line.
    if (beast && soon < (o.plan === "throw" ? 0.35 + 1.1 * k[4]! : 1.5) && (beast.kind === 2 || o.plan === "throw" || t >= m.flees)) { const s = 3.6 * (1 - soon / 1.6), a = beast.h; wx += -Math.sin(a) * aside * s; wy += Math.cos(a) * aside * s; most = 4.2; top = 5.5; if (soon < 0.9 && t < m.flees) look = Math.atan2(beast.y - m.y, beast.x - m.x); }
    let [fx, fy] = [0, 0];
    this.near(m.x, m.y, 2.8, (p) => {
      if (p === m || p === foe) return;
      const [rx, ry, vx, vy] = [p.x - m.x, p.y - m.y, m.vx - p.vx, m.vy - p.vy], a = vx * vx + vy * vy, b = rx * vx + ry * vy, e = rx * rx + ry * ry - 0.36; if (e < 0 || b <= 0 || a < 1e-4) return;
      const D = b * b - a * e; if (D < 0) return; const tau = (b - Math.sqrt(D)) / a; if (tau > 2.2 || tau < 0) return;
      const [nx, ny] = [-rx + vx * tau, -ry + vy * tau], l = Math.hypot(nx, ny) || 1, f = (t >= m.flees || o.plan === "throw" ? 1 : 0.35) * Math.min(6, (0.9 * Math.exp(-tau / 1.5)) / Math.max(0.12, tau)); fx += (nx / l) * f; fy += (ny / l) * f;
    });
    const w = Math.hypot(wx, wy); most *= 0.92 + 0.16 * k[0]!; if (w > most) (wx *= most / w), (wy *= most / w);
    let [ax, ay] = [(wx - m.vx) * 3.4 + fx, (wy - m.vy) * 3.4 + fy]; const a = Math.hypot(ax, ay); if (a > top) (ax *= top / a), (ay *= top / a);
    m.vx += ax * DT; m.vy += ay * DT; m.ax += (ax - m.ax) * 5 * DT; m.ay += (ay - m.ay) * 5 * DT;
    const quick = (t >= m.flees ? 6 : 4) / (1 + 0.35 * Math.hypot(m.vx, m.vy)); m.h += clamp(wrap(look - m.h) * 5, -quick, quick) * DT;
    m.guard += (guard - m.guard) * 3 * DT;
    // Something is in the air and will come down here: the shield goes up, late when he sees it late.
    let cover = 0; if (o.shield && t < m.flees && this.tick % 3 === 0) { for (const f of this.flying) if (f.is === "fly" && f.by.side !== m.side) { const T = f.vz < 0 || f.arm === "bow" ? Math.hypot(f.x - m.x, f.y - m.y) / Math.hypot(f.vx, f.vy) : 9; if (T < (f.arm === "sling" ? 0.35 : 0.9) + 0.4 * k[3]! && Math.hypot(f.x + f.vx * T - m.x, f.y + f.vy * T - m.y) < 2.6) { cover = 1; break; } } if (cover) m.side0 = t + 0.7; }
    if (o.form?.shields === "roof") { const on = u.formed + 0.12 * m.rank + 0.7 * k[4]! < t; m.edge = m.rank === 0 ? 0 : m.file === 0 ? -1 : m.file === o.files - 1 ? 1 : 0; const up = on && m.rank > 0; m.roof += ((up ? 1 : 0) - m.roof) * 3.5 * DT; if (on) m.side0 = m.edge || !m.rank ? t + 0.2 : 0; }
    // A javelin in the shield: he tugs at it, and many let the shield go (Caesar, Gallic War 1.25).
    if (m.pin < t && m.bare > t) { if (m.act !== "tug" && t < m.pin + 1) this.do(m, "tug", 1.6 + 2.6 * k[2]!); if (t > m.pin + 1 && m.act !== "tug") { if (this.r() < 0.8) { this.count.dropped++; this.lose(m, o.h + (k[1]! < 0.5 ? 0.6 : -0.6), 0.75); } m.pin = Infinity; } }
    m.cover += ((t < m.side0 ? 1 : 0) - m.cover) * 7 * DT;
  }
  /** Man against man. Who has the longer reach keeps the other at its end; who has the shorter must get past the point, and is safe from it only close up. */
  private duel(m: Body, foe: Body | null, fd: number): [number, number, number, number] {
    const { t } = this, { u } = m, { o } = u, k = m.own, [c, q] = [Math.cos(o.h), Math.sin(o.h)], long = o.arm === "spear";
    const front = u.men.filter((p) => p.file === m.file && p.rank < m.rank && this.up(p) && p.flees > t);
    const mates = u.men.filter((p) => Math.abs(p.file - m.file) === 1 && p.rank === m.rank && this.up(p)), along = (p: Body) => p.x * c + p.y * q;
    const [sx, sy] = this.slot(m), lane = -(m.x - sx) * q + (m.y - sy) * c;
    if (front.length) {
      const f = front.reduce((a, b) => (b.rank > a.rank ? b : a)), gap = along(f) - along(m) - (long && m.rank === 1 ? 0.95 : 1.2) - 0.12 * Math.sin(t * (0.4 + 0.3 * k[6]!) + 6 * k[7]!);
      if (long && m.rank === 1) this.blow(m, foe, fd, 2.75);
      return [c * gap * 1.6 + q * lane * 1.2, q * gap * 1.6 - c * lane * 1.2, foe && fd < 5 ? Math.atan2(foe.y - m.y, foe.x - m.x) : o.h, long && m.rank === 1 ? 1 : 0.35];
    }
    if (!foe) return [c * 0.5 + q * lane, q * 0.5 - c * lane, o.h, 0.5];
    const a = Math.atan2(foe.y - m.y, foe.x - m.x), points = foe.u.o.arm === "spear";
    // Outside the points he waits for his moment; then he goes in, and has a second or two before he must be there.
    if (points && !long && m.rush < t && t > m.next && fd < 3.6) { m.rush = t + 1.3 + 0.9 * k[2]!; m.next = m.rush + 1.6 + 3.2 * this.r(); }
    const pressed = fd < 1.45;
    let want = long ? (points ? 2.4 : pressed ? 2.9 : 2.45) : points ? (m.rush > t ? 1.05 : 3.05) : 1.85 + 0.65 * Math.sin(t * 0.55 + 0.35 * m.file);
    if (m.act === "stab" && !points && !long) want -= 0.75 * Math.sin(Math.PI * clamp((t - m.a0) / m.aT)); if (m.act === "reel") want += 0.7;
    const e = fd - want; let go = clamp(e * 2, -1.5, m.rush > t ? 3 : 1.4);
    if (long && pressed) go = -1.1;
    // Nobody leaves his neighbours far behind or alone in front.
    if (mates.length) go += clamp(0.7 * (mates.reduce((s, p) => s + along(p), 0) / mates.length - along(m)), -0.8, 0.8);
    this.blow(m, foe, fd, long ? 2.7 : 1.75);
    return [Math.cos(a) * go + q * lane * 0.8, Math.sin(a) * go - c * lane * 0.8, a, 1];
  }
  private blow(m: Body, foe: Body | null, fd: number, reach: number): void {
    const { t } = this, long = m.u.o.arm === "spear"; if (!foe) return;
    if (m.act === "stab" && !m.hit && t > m.a0 + 0.45 * m.aT) {
      m.hit = true; if (fd > reach + 0.15) return; this.count.stabs++;
      const [nx, ny] = [(foe.x - m.x) / fd, (foe.y - m.y) / fd], inside = !long && foe.u.o.arm === "spear";
      if (inside) this.count.inside++;
      const p = long ? 0.45 : 1; foe.vx += nx * 1.1 * p; foe.vy += ny * 1.1 * p;
      if (foe.rush > t && long && this.r() < 0.42) { foe.rush = t; foe.next = t + 1.2 + 2 * this.r(); foe.vx += nx * 1.4; foe.vy += ny * 1.4; this.count.stopped++; }
      this.hurt(foe, Math.atan2(ny, nx), inside ? 0.6 : 0.25);
    }
    if (!m.act && fd < reach + 0.1 && fd > (long ? 1.15 : 0) && (t > m.free || m.rush > t)) { this.do(m, "stab", long ? 0.7 : 0.6); m.free = t + 0.9 + (long ? 1.5 : 1.7) * this.r(); }
  }
  /** He falls only if the order still wants a man by now; otherwise the shield takes it, or he reels. */
  private hurt(m: Body, from: number, bad: number): boolean {
    if (m.bare <= this.t) bad += 0.2; const l = m.u.o.lose, due = l ? l[0] * clamp((this.t - l[1]) / (l[2] - l[1])) : 0;
    if (m.u.lost + 0.5 < due && this.r() < 0.35 + bad + 0.3 * (due - m.u.lost - 1)) { m.u.lost++; m.dead = this.t; m.fall = from + this.n() * 0.4; m.act = ""; return true; }
    // Who is about to strike himself mostly still does.
    if (!m.kind && m.act !== "throw" && m.act !== "leap" && m.act !== "tug" && (m.act !== "stab" || m.hit || this.r() < 0.35)) this.do(m, this.r() < bad ? "reel" : "guard", 0.5 + 0.25 * this.r()); return false;
  }
  private aim(m: Body): Body | null { return m.foe && m.foe.u.o.side === m.u.o.foe && m.hd === m.foe.id ? m.foe : this.men[m.hd] ?? null; }
  /** Pick someone within range, go back with the arm, let go. */
  private shoot(m: Body, may: boolean): void {
    const { t } = this, { o } = m.u, arm = armOf(m), h = o.plan === "mob" ? m.h : o.h; if (!(arm in FLY)) return; const [v0, spread, when] = FLY[arm]!;
    if (m.act === "throw") {
      if (!m.hit && t > m.a0 + when * m.aT) { m.hit = true; m.ammo--; const q = this.aim(m); if (q) this.launch(m, q, v0 * (0.94 + 0.12 * this.r()), o.plan === "mob" ? 2.6 * spread : spread); }
      return;
    }
    if (m.act || !may || m.ammo <= 0 || t < (o.go ?? 0) + 0.8 || t < m.next || Math.hypot(m.vx, m.vy) > 1.2) return;
    const R = Math.min(120, 0.86 * v0 * v0 / G), c: Body[] = []; let best: Body | null = null, at = R;
    for (const q of this.men) if (q.side === o.foe && this.up(q) && (q.kind || q.flees > t)) { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < R && Math.abs(wrap(Math.atan2(q.y - m.y, q.x - m.x) - h)) < 0.7) { c.push(q); const e = d - (q.kind === 2 ? 14 : 0) + (o.plan === "mob" ? 0 : o.z ? 0.6 : 2.5) * Math.abs(q.y - m.y) + (q.kind ? 0 : 5 * this.r()); if (e < at) [best, at] = [q, e]; } }
    if (!c.length || !best) return;
    // At close range the man before him; from far off anybody in the mass.
    m.hd = (arm === "javelin" || arm === "rock" ? best : c[Math.floor(this.r() * c.length)]!).id;
    this.do(m, "throw", arm === "javelin" || arm === "rock" ? 1 : o.arm === "bow" ? 2 + 0.5 * m.own[2]! : 1.7 + 0.4 * m.own[2]!); m.next = t + (o.every ?? 3) * (0.75 + 0.5 * this.r());
  }
  private launch(m: Body, q: Body, v0: number, spread: number): void {
    const z = (m.kind ? 2.1 : 1.75) + (m.u.o.z ?? 0), high = q.kind === 2 ? 1.9 : q.kind ? 1.4 : 1.05; let T = 0.5, d = 0, a = 0; const own = m.kind ? m.v * 0.6 : 0; v0 += own;
    for (let i = 0; i < 4; i++) { const [x, y] = [q.x + q.vx * T - m.x, q.y + q.vy * T - m.y]; d = Math.hypot(x, y); a = Math.atan2(y, x); const s = clamp((G * d - 0) / (v0 * v0), 0, 1); const el = 0.5 * Math.asin(s) - 0.5 * Math.atan2(z - high, d); T = d / (v0 * Math.cos(el)); }
    const el = (m.u.o.z ? Math.atan2(high - z, d) + (0.5 * G * d) / (v0 * v0) : 0.5 * Math.asin(clamp((G * d) / (v0 * v0))) - 0.5 * Math.atan2(z - high, d) * 1) + this.n() * spread, h = a + this.n() * spread;
    this.count.thrown++;
    this.flying.push({ x: m.x + 0.5 * Math.cos(h), y: m.y + 0.5 * Math.sin(h), z, vx: v0 * Math.cos(el) * Math.cos(h), vy: v0 * Math.cos(el) * Math.sin(h), vz: v0 * Math.sin(el), arm: m.kind ? "javelin" : armOf(m), by: m, t0: this.t, is: "fly", t1: 0 });
  }
  /** A thrown thing falls as a stone falls, and strikes what is there: a shield, a man, the ground. */
  private fly(): void {
    const { t } = this;
    for (const f of this.flying) {
      // Who stands long under missiles knocks off what sticks in his shield.
      if (f.is === "stuck" && f.shield && f.on!.u.o.form && f.on!.u.o.form.shields !== "wall" && t > f.t1 + 3 + 7 * f.on!.own[2]! && !f.roof) { const m = f.on!, a = m.h + f.b! * 2; f.is = "ground"; f.x = m.x + 0.8 * Math.cos(a); f.y = m.y + 0.8 * Math.sin(a); f.z = 0; }
      if (f.is !== "fly") continue;
      const [x, y, z] = [f.x, f.y, f.z]; f.vz -= G * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.z += f.vz * DT;
      const v = Math.hypot(f.vx, f.vy), dir = Math.atan2(f.vy, f.vx); let [hit, at]: [Body | null, number] = [null, 2], inShield = false, onRoof = false;
      const test = (m: Body) => {
        if (m === f.by || m.side === f.by.side || !this.up(m)) return;
        const [rx, ry] = [m.x - x, m.y - y], [dx, dy] = [f.x - x, f.y - y], u = clamp((rx * dx + ry * dy) / (dx * dx + dy * dy)), side = Math.abs(rx * dy - ry * dx) / Math.hypot(dx, dy), h = z + (f.z - z) * u, far = Math.hypot(rx - dx * u, ry - dy * u);
        if (m.kind) { if (far < (m.kind === 2 ? 1.0 : 0.55) && h < (m.kind === 2 ? 2.6 : 2.1) && u < at) [hit, at, inShield] = [m, u, false]; return; }
        if (m.roof > 0.6 && z > 1.88 && f.z <= 1.88) { const s = (z - 1.88) / (z - f.z), [ex, ey] = [x + dx * s - m.x, y + dy * s - m.y], [ch, sh] = [Math.cos(m.h), Math.sin(m.h)]; if (Math.abs(ex * ch + ey * sh - 0.5) < 0.58 && Math.abs(ey * ch - ex * sh + 0.12 * m.edge) < 0.36 && s < at) { [hit, at, inShield] = [m, s, true]; onRoof = true; } if (!m.edge) return; }
        const big = m.bare <= t ? 0 : m.u.o.shield, face = Math.cos(wrap(dir + Math.PI - m.h + (m.roof > 0.6 ? (m.edge * Math.PI) / 2 : 0))), up = 0.3 * m.cover;
        if (far > 0.75) return;
        const wide = big === 2 ? 0.42 : 0.3, inS = big > 0 && !(m.roof > 0.6 && !m.edge) && m.flees > t && face > 0.3 && side < wide && h > (big === 2 ? 0.3 : 0.6) + up && h < (big === 2 ? 1.42 : 1.35) + up;
        if ((inS || (side < 0.23 && h < 1.72)) && u < at) { [hit, at, inShield] = [m, u, inS]; onRoof = false; }
      };
      this.near(f.x, f.y, 1.6, test); for (const m of this.mounts) if (Math.hypot(m.x - f.x, m.y - f.y) < 2.4) test(m);
      if (hit) {
        const m = hit as Body, d = wrap(dir - m.h); [f.is, f.on, f.shield, f.t1, f.dh] = ["stuck", m, inShield, t, d]; const back = inShield ? 0.42 : m.kind ? 0.3 : 0.12;
        [f.a, f.b] = inShield ? [back, clamp(-(f.x - m.x) * Math.sin(m.h) + (f.y - m.y) * Math.cos(m.h), -0.25, 0.25)] : [(m.kind ? clamp((f.x - m.x) * Math.cos(m.h) + (f.y - m.y) * Math.sin(m.h), -1, 1) : 0.05), m.kind ? Math.sign(wrap(dir + Math.PI - m.h)) * (m.kind === 2 ? 0.6 : 0.28) : 0];
        f.z = z + (f.z - z) * at; if (f.arm === "sling") { f.is = "gone"; }
        if (onRoof) { f.roof = true; this.count.roof++; [f.a, f.b] = [clamp((f.x - m.x) * Math.cos(m.h) + (f.y - m.y) * Math.sin(m.h), 0, 1), clamp(-(f.x - m.x) * Math.sin(m.h) + (f.y - m.y) * Math.cos(m.h), -0.3, 0.3)]; }
        // Where the shields lie over one another, one javelin holds two of them.
        const w = m.u; if (inShield && f.arm === "javelin" && w.o.form?.shields === "wall" && w.formed <= t && w.open > t) { if (m.pin === Infinity) m.pin = t + 0.3; const q = Math.abs(f.b!) > 0.08 ? w.men.find((p) => p !== m && this.up(p) && p.bare > t && p.pin === Infinity && Math.hypot(p.x - m.x, p.y - m.y) < 0.95 && Math.sign(-(p.x - m.x) * Math.sin(m.h) + (p.y - m.y) * Math.cos(m.h)) === Math.sign(f.b!) && Math.abs((p.x - m.x) * Math.cos(m.h) + (p.y - m.y) * Math.sin(m.h)) < 0.45) : undefined; if (q) { q.pin = t + 0.3; this.count.pinned++; } }
        const p = (f.arm === "javelin" ? 0.9 : 0.35) / (m.kind ? 9 : 1); m.vx += Math.cos(dir) * p; m.vy += Math.sin(dir) * p;
        // A javelin that strikes a shield squarely can go through it, when the order still wants a man.
        const deep = inShield && !m.kind && this.r() < (f.arm === "javelin" ? 0.5 : 0.2) && !onRoof && this.hurt(m, dir, 0.1); if (deep) { this.count.shield++; f.shield = false; [f.a, f.b] = [0.1, 0]; }
        else if (inShield) { this.count.shield++; if (f.arm !== "sling") m.load++; if (!m.act) this.do(m, "guard", 0.45); } else { this.count.body++; m.hits++; if (this.hurt(m, dir, 0.7) || m.kind) f.shield = false; else f.is = "gone"; }
        if (f.arm === "rock") { f.is = "ground"; f.x -= Math.cos(dir) * 0.6; f.y -= Math.sin(dir) * 0.6; f.z = 0; }
      } else if (f.z <= 0) { this.count.ground++; f.is = "ground"; f.z = 0; f.t1 = t; f.dh = dir; f.a = Math.atan2(f.vz, v); }
    }
  }
  /** A rider or a driver chooses a way, the animal chooses whether to go it. */
  private mount(m: Body): void {
    const { t } = this, { u } = m, { o } = u, k = m.own, L = LEGS[m.kind as 1 | 2], [c, q] = [Math.cos(o.h), Math.sin(o.h)];
    if (m.act && t > m.a0 + m.aT) m.act = "";
    const [hx, hy] = this.slot(m, m.charge >= 0 && m.job !== "go" ? o.rally ?? 0 : 0), scared = m.kind === 1 ? this.mounts.find((e) => e.kind === 2 && e.turned < t && Math.hypot(e.x - m.x, e.y - m.y) < 17 + 6 * k[4]!) : undefined;
    if (scared) (m.job = "away"), (m.rush = -9), (m.next = t);
    if (this.tick % 3 === m.id % 3) {
      const wall = this.ways(m, m.job === "go" || m.job === "in" ? (m.kind === 2 ? 1 : 0.5) : 1.4);
      let [goal, v] = [o.h, 0];
      if (m.kind === 2) {
        if (t > o.go! + 0.6 * k[3]!) m.job = "go"; v = m.job === "go" ? 3.4 + 0.9 * ease((t - o.go! - 4) / 4) + 0.6 * k[0]! : 0;
        if (m.turned <= t) { const side = m.y >= 0 ? 1 : -1; const wing = this.units.filter((w2) => w2.o.side === m.side && w2.o.kind === 1).sort((a, b) => Math.abs(a.y - m.y) - Math.abs(b.y - m.y))[0]; void side; goal = (wing && Math.hypot(wing.x - m.x, wing.y - m.y) > 9 && m.x * -c < wing.x * -c ? Math.atan2(wing.y - m.y, wing.x - m.x) : m.h) + 0.25 * Math.sin((t - m.turned) * 1.3 + 6 * k[6]!); v = t - m.turned < 1.2 ? 1.4 : 5.4; }
        else if (m.hits) goal += 0.12 * Math.min(4, m.hits) * Math.sin(t * 0.9 + 6 * k[6]!);
      } else if (m.job === "wait") {
        const n = (o.charges ?? []).findIndex((s, i) => i > m.charge && t > s + 0.5 * k[3]!); if (n >= 0) { m.charge = n; m.job = "go"; } else { const far = Math.hypot(hx - m.x, hy - m.y); if (far > 2.5) [goal, v] = [Math.atan2(hy - m.y, hx - m.x), Math.min(3, far * 0.6)]; }
      } else if (m.job === "go") {
        const alone = u.men.filter((p) => p.job === "go" && p.dead > t), mean = alone.reduce((s, p) => s + p.x * c + p.y * q - this.lead(p), 0) / alone.length, lag = mean - (m.x * c + m.y * q - this.lead(m));
        v = (wall.near > 50 ? 4 : wall.near > 24 ? 6.4 : 8.6) + clamp(0.35 * lag, -1.2, 1.2) + 0.5 * (k[0]! - 0.5);
        const off = -(m.x - hx) * q + (m.y - hy) * c; goal = o.h - clamp(0.06 * off, -0.25, 0.25);
        // The way ahead is men, shoulder to shoulder, and there is just room to stop: he will not.
        const before = this.mounts.some((p) => p.u === u && p.job === "shy" && (p.x - m.x) * c + (p.y - m.y) * q > 3.5 && Math.hypot(p.x - m.x, p.y - m.y) < 9.5);
        if (before || (wall.free < (m.v * m.v) / (2 * L.brake) + 1.2 + 4.2 * k[4]! && wall.near < 16)) { m.job = "shy"; m.a0 = t; m.next = t; this.count.refused++; m.turn = o.wheel ?? (m.y > u.y ? 1 : -1); if (k[6]! < 0.4 && !before) m.rush = t; }
        else if (wall.inside > 1) { m.job = "in"; this.count.through++; m.next = t; }
      }
      if (m.job === "shy") {
        const wild = m.rush > 0 && t - m.rush < 2.1; goal = o.h + m.turn * (wild ? 0.5 : 2.3); v = wild ? 0.2 : 3;
        if (wild && m.v < 3.4 && m.act !== "rear" && t - m.rush < 1.4) { const s = m.a0; this.do(m, "rear", 1.2); void s; }
        if (Math.abs(wrap(m.h - o.h)) > 1.7) { m.job = "away"; m.rush = -9; }
      } else if (m.job === "away") { const far = Math.hypot(hx - m.x, hy - m.y); goal = Math.atan2(hy - m.y, hx - m.x); v = clamp(far * 0.45, 2, 6); const e = scared ?? (o.charges?.length ? undefined : this.mounts.find((q2) => q2.kind === 2 && q2.turned < t)); if (e) { goal = Math.atan2(m.y - e.y, m.x - e.x) + 0.3 * (k[5]! - 0.5); v = 7; } else if (far < 3) m.job = "wait"; }
      else if (m.job === "in") { let [b, at]: [Body | null, number] = [null, 25]; for (const p of this.men) if (!p.kind && p.side === o.foe && this.up(p)) { const d = Math.hypot(p.x - m.x, p.y - m.y) * (1 + 1.4 * Math.abs(wrap(Math.atan2(p.y - m.y, p.x - m.x) - m.h))); if (d < at) [b, at] = [p, d]; } if (b) goal = Math.atan2((b as Body).y - m.y, (b as Body).x - m.x) * 0.7 + 0; v = t - m.next < 7 ? 5.6 : 3.6; }
      // Of the ways he could take he takes the free one nearest to where he wants to go.
      const best = this.choose(m, m.kind === 1 && m.job === "go" ? wall.way.slice(4, 9) : wall.way, goal); m.hd = best[0]; m.vd = Math.min(v, m.job === "go" && m.kind === 1 ? 99 : 1.2 + best[1] * 0.9);
      if (o.arm === "javelin" && m.ammo > 0 && m.kind === 1 && (m.job === "shy" || m.job === "go") && wall.near < 13 && wall.who && t > m.side0 + 3 && m.act !== "rear") { m.ammo--; m.side0 = t; m.free = wall.who.id; }
    }
    if (m.side0 > 0 && m.free < 1e4 && t > m.side0 + 0.35 && m.ammo >= 0 && o.arm === "javelin" && m.kind === 1 && this.men[m.free]) { const q2 = this.men[m.free]!; m.free = 1e5; if (this.up(q2)) this.launch(m, q2, 16 * (0.94 + 0.12 * this.r()), 0.05); }
    // One grip for everything: who brakes hard cannot turn hard.
    const dv = clamp((m.vd - m.v) * 2.5, -L.brake, L.push * (m.v > 6 ? 0.7 : 1)), side = Math.sqrt(Math.max(0.15, 1 - (Math.max(0, -dv) / L.brake) ** 2 * 0.75)) * L.grip;
    const most = Math.min(L.turn, side / Math.max(m.v, 0.8)) * clamp(0.25 + m.v / 1.5), want = clamp(wrap(m.hd - m.h) * 2.4, -most, most);
    m.w += clamp(want - m.w, -5 * DT, 5 * DT); m.w = clamp(m.w, -most * 1.05, most * 1.05); m.h += m.w * DT; m.v = Math.max(0, m.v + dv * DT); m.ax += (dv - m.ax) * 4 * DT; m.roll += (Math.atan((m.v * m.w) / G) - m.roll) * 6 * DT;
    m.vx = Math.cos(m.h) * m.v; m.vy = Math.sin(m.h) * m.v;
    if (m.job === "in") for (const p of this.men) if (!p.kind && p.side !== m.side && this.up(p) && Math.hypot(p.x - m.x, p.y - m.y) < 1.7 && m.act !== "stab") { this.do(m, "stab", 0.8); this.hurt(p, m.h, 0.8); break; }
  }
  private lead(m: Body): number { const [x, y] = this.slot(m); return x * Math.cos(m.u.o.h) + y * Math.sin(m.u.o.h); }
  /** Thirteen ways ahead: how far each is free of men who stand and of other animals. */
  private ways(m: Body, wary: number): { way: [number, number][]; free: number; near: number; inside: number; who: Body | null } {
    const { t } = this, half = m.kind === 2 ? 1.25 : 0.62, R = m.kind === 2 ? 16 : 14; let [near, who, inside]: [number, Body | null, number] = [99, null, 0];
    const all: [number, number, boolean, number, boolean][] = [];
    for (const p of this.men) {
      if (p === m || p.dead <= t || p.low > 0.5) continue; const [dx, dy] = [p.x - m.x, p.y - m.y], d = Math.hypot(dx, dy);
      if (p.side === m.u.o.foe && !p.kind) { const ahead = dx * Math.cos(m.u.o.h) + dy * Math.sin(m.u.o.h); if (ahead > 0 && d < near && Math.abs(-dx * Math.sin(m.u.o.h) + dy * Math.cos(m.u.o.h)) < 8) [near, who] = [d, p]; if (ahead < -1 && ahead > -25 && Math.abs(-dx * Math.sin(m.u.o.h) + dy * Math.cos(m.u.o.h)) < 5) inside++; }
      if (d < R + 1 && !(m.kind === 2 && !p.kind && p.u.o.plan === "throw")) all.push([dx, dy, p.kind > 0, p.id, p.flees <= t]);
    }
    const way: [number, number][] = []; let solid = 0;
    for (let i = -6; i <= 6; i++) {
      const a = m.h + i * 0.16, [c, s] = [Math.cos(a), Math.sin(a)]; let [free, wall] = [R, R];
      for (const [dx, dy, beast, id, runs] of all) {
        let [x, y] = [dx, dy]; if (beast || runs) { const p = this.men[id]!, T = clamp(Math.hypot(dx, dy) / Math.max(1, m.v + 1), 0, 1.5); x += p.vx * T; y += p.vy * T; if (beast && p.u === m.u && Math.abs(wrap(p.h - m.h)) < 0.5 && Math.abs(-dx * Math.sin(m.h) + dy * Math.cos(m.h)) > 1) continue; }
        const f = x * c + y * s, b = Math.abs(-x * s + y * c); if (f > 0.2 && b < half + (beast ? (m.kind === 2 ? 1.4 : 0.5 * wary) : 0.12)) { free = Math.min(free, f - (m.kind === 2 ? 1.6 : 1.2)); if (!beast && !runs) wall = Math.min(wall, f - 1.2); }
      }
      way.push([a, Math.max(0, free)]); if (i >= -2 && i <= 2) solid = Math.max(solid, wall);
    }
    // What stops a horse is a wall of men who stand; the back of one who runs does not.
    return { way, free: solid, near, inside, who };
  }
  private choose(m: Body, way: [number, number][], goal: number): [number, number] {
    const R = m.kind === 2 ? 16 : 14; let [best, cost] = [way[way.length >> 1]!, Infinity];
    if (Math.abs(wrap(goal - m.h)) > 1) { const s = Math.sign(wrap(goal - m.h)); return [goal, Math.max(1.5, way[(way.length >> 1) + (way.length > 5 ? 3 : 2) * s]![1])]; }
    for (const w of way) { const c = Math.abs(wrap(w[0] - goal)) * 1.1 + Math.abs(wrap(w[0] - m.h)) * 0.3 + 2.6 * (1 - w[1] / R) ** 1.2; if (c < cost) [best, cost] = [w, c]; }
    return best[1] > R * 0.95 && Math.abs(wrap(goal - best[0])) < 0.1 ? [goal, best[1]] : best;
  }
  /** Bodies take room. Who is hit by half a ton at speed goes down; who only leans on it is pushed. */
  private bodies(): void {
    const { t } = this;
    for (const m of this.men) if (m.dead > t) { m.x += m.vx * DT; m.y += m.vy * DT; } else { m.vx *= 1 - 4 * DT; m.vy *= 1 - 4 * DT; m.x += m.vx * DT; m.y += m.vy * DT; m.v = Math.max(0, m.v - 6 * DT); }
    for (const h of this.mounts) { const l = Math.hypot(h.sx, h.sy), k = l > 1.8 ? 1.8 / l : 1; h.px += (h.sx * k - h.px) * 5 * DT; h.py += (h.sy * k - h.py) * 5 * DT; if (h.dead > t) { h.x += h.px * DT; h.y += h.py * DT; } h.sx = h.sy = 0; }
    for (let it = 0; it < 3; it++) {
      for (const m of this.men) if (!m.kind && m.dead > t && m.low < 0.5) this.near(m.x, m.y, 1, (q, d) => {
        if (q.id <= m.id || q.low > 0.5) return; const R = q.side === m.side ? 0.62 : 0.85; if (d >= R) return; const [nx, ny] = d > 1e-4 ? [(m.x - q.x) / d, (m.y - q.y) / d] : [1, 0], e = (R - d) * 0.3;
        m.x += nx * e; m.y += ny * e; q.x -= nx * e; q.y -= ny * e; const vn = (m.vx - q.vx) * nx + (m.vy - q.vy) * ny; if (vn < 0) { m.vx -= 0.4 * vn * nx; m.vy -= 0.4 * vn * ny; q.vx += 0.4 * vn * nx; q.vy += 0.4 * vn * ny; }
      });
      for (const h of this.mounts) {
        if (h.dead <= t) continue; const L = LEGS[h.kind as 1 | 2], [c, s] = [Math.cos(h.h), Math.sin(h.h)];
        for (const o of L.at) {
          const [x, y] = [h.x + c * o, h.y + s * o];
          this.near(x, y, L.r + 0.3, (m, d) => {
            if (m.low > 0.5) return; const [nx, ny] = d > 1e-4 ? [(m.x - x) / d, (m.y - y) / d] : [c, s], e = (L.r + 0.27 - d) * 0.6; if (e <= 0) return;
            m.x += nx * e; m.y += ny * e; const hit = h.vx * nx + h.vy * ny - (m.vx * nx + m.vy * ny);
            if (hit > 0) { m.vx += nx * hit * 0.8; m.vy += ny * hit * 0.8; if (it === 0) h.v *= 1 - Math.min(0.25, (90 / L.mass) * 0.6); if (hit > (h.kind === 2 ? 0.7 : 2.1) && m.down === Infinity && m.dead > t) { this.count.knocked++; if (!this.hurt(m, Math.atan2(ny, nx), 1)) { m.down = t; m.fall = Math.atan2(ny, nx); m.act = ""; } } }
          });
          for (const g of this.mounts) { if (g.id <= h.id || g.dead <= t || Math.hypot(g.x - h.x, g.y - h.y) > 5) continue; const M = LEGS[g.kind as 1 | 2]; for (const p of M.at) { const [gx, gy] = [g.x + Math.cos(g.h) * p, g.y + Math.sin(g.h) * p], d = Math.hypot(gx - x, gy - y), R = L.r + M.r + 0.4; if (d >= R || d < 1e-4) continue; const [nx, ny] = [(gx - x) / d, (gy - y) / d], f = L.mass / (L.mass + M.mass);
            // Animals make room for each other bit by bit; only when they really touch are they pushed apart at once.
            if (it === 0) { const p2 = (R - d) * 4.5; g.sx += nx * p2 * f; g.sy += ny * p2 * f; h.sx -= nx * p2 * (1 - f); h.sy -= ny * p2 * (1 - f); }
            const e = Math.max(0, R - 0.55 - d) * 0.15; g.x += nx * e * f; g.y += ny * e * f; h.x -= nx * e * (1 - f); h.y -= ny * e * (1 - f); } }
        }
      }
    }
  }
  private feet(m: Body): void {
    if (m.dead <= this.t) { m.low = Math.max(m.low, clamp((this.t - m.dead) / 0.7)); return; } if (m.low > 0.05) { m.feet = newFeet(m.x, m.y, m.h); return; }
    walkOn(m as never, m.u.o.plan === "attack" && m.u.met === Infinity ? 0.5 : 0, m.own[6]!, (f) => this.near(m.x, m.y, 1.7, (q) => { if (q.u === m.u && q !== m) f(q.phase); }));
  }
  /** Four hoofs, each put down where the body will be over it, and left there until it is lifted. */
  private legs(m: Body): void {
    if (m.dead <= this.t) { m.low = clamp((this.t - m.dead) / 0.9); return; }
    const L = LEGS[m.kind as 1 | 2], [off, duty] = gait(m.kind, m.v), go = m.v > 0.3 || Math.abs(m.w) > 0.25, f = go ? Math.max(0.7, m.v / stride(m.kind, m.v)) : 0; m.phase = (m.phase + f * DT) % 1;
    m.hoofs.forEach((p, i) => {
      const [a, b] = [[-1, 1], [1, 1], [-1, -1], [1, -1]][i]! as [number, number], ph = (m.phase + off[i]!) % 1, [nx, ny] = this.hip(m, a * L.hip[0], b * L.hip[1], m.h), far = Math.hypot(p.x - nx, p.y - ny);
      if (!p.up) { if ((go && ph >= duty) || far > (m.kind === 2 ? 1.25 : 0.55 + 0.11 * m.v)) { p.up = true; p.u = 0; p.fx = p.x; p.fy = p.y; } else return; }
      const T = go ? (1 - duty) / f : 0.35; p.u = Math.min(1, p.u + DT / T); const left = (1 - p.u) * T, lead = left + (go ? duty / f / 2 : 0), h = m.h + m.w * lead;
      const [tx, ty] = [m.x + m.vx * lead + Math.cos(h) * a * L.hip[0] - Math.sin(h) * b * L.hip[1], m.y + m.vy * lead + Math.sin(h) * a * L.hip[0] + Math.cos(h) * b * L.hip[1]], e = ease(p.u);
      p.x = p.fx + (tx - p.fx) * e; p.y = p.fy + (ty - p.fy) * e; p.z = Math.sin(Math.PI * p.u) * L.lift * (0.5 + 0.5 * clamp(m.v / 5)); if (p.u >= 1) { p.up = false; p.z = 0; }
    });
  }
}
