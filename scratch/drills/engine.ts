/**
 * Throw-away prototype (workshop A2 and A3): units drilled block by block with the tempo of src/scene/tempo.ts.
 * A drill gives each unit its places over time; every block walks to its own place as a heavy body and leaves room.
 */
import tempo from "./tempo.ts";
import { H, type Block, type Prop } from "./blocks.ts";
import type { Footing } from "./block-ground.ts";

export const K = 3.3;
export const L = 14.4 * K;
export const O: [number, number] = [-5300, -13500];
const FPS = 30;
export type Piece = "foot" | "gauls" | "horse" | "round";
type P2 = [number, number];
/** Places in a unit's own axes: forward, right, in block lengths. */
export type Shape = (n: number) => P2[];
const centre = (p: P2[]): P2[] => { const m = Math.max(...p.map((q) => q[0])); return p.map((q) => [q[0] - m, q[1]]); };
export const rows = (files: number, gap = 1.12, deep = gap): Shape => (n) => {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / files);
    const inRow = Math.min(files, n - r * files);
    out.push([-r * deep, ((i % files) - (inRow - 1) / 2) * gap]);
  }
  return out;
};
export const legion = (cols = 3, gap = 1): Shape => (n) => {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 4);
    const [gr, gc] = [Math.floor(g / cols), g % cols];
    out.push([-(gr * (2 * gap + 0.75) + Math.floor((i % 4) / 2) * gap), (gc - (cols - 1) / 2) * (2 * gap + 0.75) + ((i % 2) - 0.5) * gap + (gr % 2 ? gap + 0.375 : 0)]);
  }
  return out;
};
export const wedge: Shape = (n) => { const out: P2[] = []; for (let r = 0; out.length < n; r++) for (let f = 0; f <= r && out.length < n; f++) out.push([-r * 1.12, (f - r / 2) * 1.12]); return out; };
export const crescent = (files: number, bow: number): Shape => (n) => rows(files)(n).map(([a, b]) => [a - bow * (b / files) ** 2 * 4, b]);
export const ring: Shape = (n) => { const out: P2[] = []; const inner = Math.max(0, Math.round((n - 8) / 2.6)); const outer = n - inner; for (const [m, r] of [[outer, (outer * 1.14) / (2 * Math.PI)], [inner, (outer * 1.14) / (2 * Math.PI) - 1.15]] as const) for (let i = 0; i < m; i++) out.push([r * Math.cos((2 * Math.PI * i) / m), r * Math.sin((2 * Math.PI * i) / m)]); return out; };

export interface Key { t: number; at: P2; face: number; shape?: Shape; pace?: number; out?: boolean }
export interface Unit {
  id: string; side: string; piece: Piece; n: number; keys: Key[];
  /** Falls: second, and how. */
  falls?: { t: number; how: "lie" | "sink" | "break" | "fade" }[];
  loose?: number;
  /** Strikes at whoever stands before it. */
  fights?: [number, number][];
  gear?: "scutum" | "gaul" | "punic";
  tall?: number;
  hold?: "front" | "wall" | "roof";
}
export interface Drill { end: number; units: Unit[]; /** Blocks this near on the picture carry their gear. */ gear?: boolean }

const SIZE: Record<Piece, [number, number, number]> = { foot: [14.4, 14.4, 13], gauls: [14, 14, 13], horse: [24, 12.6, 15], round: [14, 14, 9] };
interface Man { u: Unit; id: number; x: number; y: number; vx: number; vy: number; h: number; slot: number; way: number; hit: number; next: number; died: number; how: string; shake: number; front: number }
const N = 9;
const cache = new Map<Drill, { men: Man[]; frames: Float32Array[] }>();
const fwd = (deg: number): P2 => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

function run(d: Drill) {
  const men: Man[] = [];
  const of = new Map<Unit, Man[]>();
  const keyAt = (u: Unit, t: number) => { let k = u.keys[0]!; let shape = k.shape!; for (const q of u.keys) if (q.t <= t) { k = q; shape = q.shape ?? shape; } return { k, shape }; };
  const place = (u: Unit, k: Key, p: P2): P2 => { const f = fwd(k.face); const l = u.piece === "horse" ? 1.5 : 1; return [k.at[0] + (f[0] * p[0] * l + f[1] * p[1]) * L, k.at[1] + (f[1] * p[0] * l - f[0] * p[1]) * L]; };
  for (const u of d.units) {
    const { k, shape } = keyAt(u, 0);
    const mine = shape(u.n).map((p, i) => { const [x, y] = place(u, k, p); return { u, id: men.length + i, x, y, vx: 0, vy: 0, h: k.face, slot: i, way: 0, hit: -9, next: 0, died: Infinity, how: "", shake: 0, front: 0 }; });
    men.push(...mine); of.set(u, mine);
  }
  const frames: Float32Array[] = [];
  const falls = new Map(d.units.map((u) => [u, [...(u.falls ?? [])]]));
  const was = new Map<Unit, string>();
  for (let f = 0; f <= d.end * FPS; f++) {
    const t = f / FPS, dt = 1 / FPS;
    for (const u of d.units) {
      const mine = of.get(u)!;
      const { k, shape } = keyAt(u, t);
      const q = falls.get(u)!;
      while (q.length && q[0]!.t <= t) {
        const { how } = q.shift()!;
        const up = mine.filter((m) => m.died === Infinity);
        const fw = fwd(k.face);
        up.sort((a, b) => (b.x - a.x) * fw[0] + (b.y - a.y) * fw[1] + (H(b.id, f) - H(a.id, f)) * 0.9 * L);
        const m = up[0]; if (m) { m.died = t; m.how = how; m.vx = m.vy = 0; }
      }
      const up = mine.filter((m) => m.died + 1.8 > t);
      const key = `${u.keys.indexOf(k)}/${up.length}`;
      if (was.get(u) !== key) {
        // New places: nobody crosses the whole unit; the nearest goes, the foremost places first.
        was.set(u, key);
        const spots = shape(up.length).map((p, i) => ({ i, at: place(u, k, p) }));
        const free = new Set(up);
        const c: P2 = [up.reduce((s, m) => s + m.x, 0) / up.length, up.reduce((s, m) => s + m.y, 0) / up.length];
        const e: P2 = [spots.reduce((s, m) => s + m.at[0], 0) / up.length, spots.reduce((s, m) => s + m.at[1], 0) / up.length];
        for (const s of spots) { let best: Man | null = null, bd = Infinity; for (const m of free) { const r = Math.hypot(m.x - c[0] - s.at[0] + e[0], m.y - c[1] - s.at[1] + e[1]); if (r < bd) [bd, best] = [r, m]; } if (best) { best.slot = s.i; free.delete(best); } }
      }
      const spots = shape(up.length);
      for (const m of mine) {
        if (m.died < Infinity) continue;
        const p = spots[m.slot] ?? spots[spots.length - 1]!;
        let [tx, ty] = place(u, k, p);
        const j = u.loose ?? 0.06;
        tx += (H(m.id, 2) - 0.5) * j * 2 * L; ty += (H(m.id, 3) - 0.5) * j * 2 * L;
        const [ex, ey] = [tx - m.x, ty - m.y]; const e = Math.hypot(ex, ey);
        const most = (k.pace ?? tempo.walk) * (0.94 + 0.12 * H(m.id, 4));
        const want = Math.min(most * L, e * tempo.weight); const ease = 1 - Math.exp(-dt * 3.2);
        m.vx += ((e > 0.01 ? (ex / e) * want : 0) - m.vx) * ease; m.vy += ((e > 0.01 ? (ey / e) * want : 0) - m.vy) * ease;
        m.x += m.vx * dt; m.y += m.vy * dt; const v = Math.hypot(m.vx, m.vy); m.way += v * dt;
        const back = (ex * fwd(k.face)[0] + ey * fwd(k.face)[1]) / (e || 1) < -0.3 && e < 4.5 * L && u.piece !== "horse";
        const hd = e > 1.2 * L && v > 0.3 * L && !back ? (Math.atan2(m.vy, m.vx) * 180) / Math.PI : k.shape === ring || shape === ring ? (Math.atan2(m.y - k.at[1], m.x - k.at[0]) * 180) / Math.PI : k.face;
        const dh = ((((hd - m.h) % 360) + 540) % 360) - 180;
        m.h += Math.sign(dh) * Math.min(Math.abs(dh) * 0.12, tempo.turn * (u.piece === "horse" ? 1.8 : 1) * dt);
      }
    }
    const up = men.filter((m) => m.died === Infinity).sort((p, q) => p.x - q.x);
    const room = (m: Man) => (m.u.piece === "horse" ? 1.12 : 1.02) * L;
    for (let r = 0; r < 3; r++) for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length && up[j]!.x - up[i]!.x < 1.3 * L; j++) {
      const [p, q] = [up[i]!, up[j]!]; const [x, y] = [q.x - p.x, q.y - p.y]; const e = Math.hypot(x, y); const D = (room(p) + room(q)) / 2;
      if (p.u === q.u && p.u.piece === "horse" ? e >= 0.95 * L : e >= D) continue;
      const by = ((D - e) * 0.2) / (e + 0.2 * L); p.x -= x * by; p.y -= y * by; q.x += x * by; q.y += y * by;
    }
    for (const m of up) if (t >= m.next && (m.u.fights ?? []).some(([a, b]) => t >= a && t < b)) {
      const foe = up.find((q) => q.u.side !== m.u.side && Math.hypot(q.x - m.x, q.y - m.y) < (m.u.piece === "horse" || q.u.piece === "horse" ? 2.1 : 1.8) * L);
      if (foe) { m.hit = t; m.next = t + tempo.strike.every[0]! + (tempo.strike.every[1]! - tempo.strike.every[0]!) * H(m.id, f); foe.vx += ((foe.x - m.x) / L) * 5; foe.vy += ((foe.y - m.y) / L) * 5; } else m.next = t + 0.4;
    }
    if (d.gear) for (const m of up) {
      // In the front rank stands who has none of his own before him.
      const [fx, fy] = fwd(m.h);
      const open = !up.some((n) => n.u === m.u && n !== m && ((dx, dy) => { const a = dx * fx + dy * fy, b = dx * fy - dy * fx; return a > 0.5 * L && a < 9 * L && Math.abs(b) < 0.7 * L; })(n.x - m.x, n.y - m.y));
      m.front = f ? Math.min(1, Math.max(0, m.front + (open ? 1 : -1) / (0.9 * FPS))) : open ? 1 : 0;
    }
    const x = new Float32Array(men.length * N);
    for (const m of men) {
      const s = t - m.hit, o = tempo.strike.out;
      const lunge = s < 0 ? 0 : s < o ? Math.sin((s / o) * (Math.PI / 2)) ** 2 : s < o + tempo.strike.back ? Math.cos(((s - o) / tempo.strike.back) * (Math.PI / 2)) ** 2 : 0;
      x.set([m.x, m.y, m.h, m.way, lunge, m.died === Infinity ? -1 : t - m.died, Math.hypot(m.vx, m.vy) / L, m.front], m.id * N);
    }
    frames.push(x);
  }
  return { men, frames };
}

export function demo(d: Drill, on: Footing, t: number, mpu: number): { blocks: Block[]; props: Prop[] } {
  const film = cache.get(d) ?? cache.set(d, run(d)).get(d)!;
  const f = Math.min(film.frames.length - 1.001, Math.max(0, t * FPS));
  const [p, q, w] = [film.frames[Math.floor(f)]!, film.frames[Math.floor(f) + 1]!, f - Math.floor(f)];
  const blocks: Block[] = []; const props: Prop[] = [];
  // How large a block is on the picture says how much of its gear is out.
  const units = L / mpu;
  const s0 = Math.min(1, Math.max(0, (units - 26) / 22)); const out = d.gear ? s0 * s0 * (3 - 2 * s0) : 0;
  for (const m of film.men) {
    const g = (j: number) => p[m.id * N + j]! + (q[m.id * N + j]! - p[m.id * N + j]!) * w;
    const [hd, way, lunge, dead, v] = [g(2), g(3), g(4), g(5), g(6)];
    const h = (-hd * Math.PI) / 180;
    let [x, y] = [O[0] + g(0), O[1] + g(1)];
    x += Math.cos(h) * lunge * tempo.strike.reach * L; y -= Math.sin(h) * lunge * tempo.strike.reach * L;
    const [sl, sw, sh0] = SIZE[m.u.piece]; const sh = (m.u.tall ?? 1) * sh0 * (m.u.side === "gauls" ? 0.85 + 0.4 * H(m.id, 21) : 1);
    const horse = m.u.piece === "horse";
    const step = (way / L / (horse ? 1.8 : 1) + H(m.id, 4)) * Math.PI; const go = Math.min(1, v / 0.35);
    const alive = dead < 0;
    const hop = alive ? Math.abs(Math.sin(step)) * (horse ? 3.4 : 2.4) * K * go : 0;
    const e = 25; const g0 = [on.height(x - e, y) - on.height(x + e, y), on.height(x, y + e) - on.height(x, y - e)] as const; const l = Math.hypot(g0[0], 2 * e, g0[1]);
    const upv: [number, number, number] = [g0[0] / l, (2 * e) / l, g0[1] / l];
    const part: Block["part"] = m.u.piece === "round" ? [0.44, 0.02, 0.1, 0.1] : [0, 0, 1, 1];
    if (m.u.piece !== "round") { const s = m.u.keys[0]!.shape!(m.u.n); const xs = s.map((c) => c[1]), ys = s.map((c) => c[0]); const c = s[film.men.filter((n) => n.u === m.u).indexOf(m)]!; const [wx, wy] = [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1]; part.splice(0, 4, (c[0] - Math.min(...ys)) / wy, (c[1] - Math.min(...xs)) / wx, 1 / wy, 1 / wx); }
    const base = { of: `${m.u.id}/${m.id}`, x, y, h, up: upv, side: m.u.side, mark: (horse ? "slash" : m.u.piece === "round" ? "none" : "x") as Block["mark"], part };
    const z = on.height(x, y);
    if (!alive) {
      const c = Math.min(1, dead / tempo.fall.seconds), down = c * c;
      if (m.how === "break" && dead > 0.35) {
        const c2 = Math.min(1, (dead - 0.35) / 1), sink = Math.min(1, Math.max(0, (dead - 6) / 2.5));
        for (let i = 0; i < 6; i++) { const a = 1.05 * i + H(m.id, i) * 0.8, r = (0.18 + 0.42 * H(m.id, i + 9)) * L * Math.sin(c2 * Math.PI / 2); const s = (0.3 + 0.2 * H(m.id, i + 30)) * sl * K; blocks.push({ ...base, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, h: h + a * c2, z: z + s * 0.3 + Math.sin(c2 * Math.PI) * 0.4 * L * H(m.id, i + 50) - sink * s, L: s, W: s * 0.8, H: s * 0.6, pitch: 0.4 * c2 * (H(m.id, i + 70) - 0.5), part: [part[0] + part[2] * (i % 3) / 3, part[1] + part[3] * (i % 2) / 2, part[2] / 3, part[3] / 2] }); }
        continue;
      }
      const sink = m.how === "sink" ? Math.min(1, Math.max(0, (dead - 5) / 3)) : 0;
      const fade = m.how === "fade" ? Math.min(1, dead / 1.2) : 0;
      if (fade >= 1 || sink >= 1) continue;
      const tall = m.how === "fade" ? sh * K * (1 - fade) : sh * K * (1 - 0.8 * down);
      const k = m.how === "fade" ? 1 - 0.7 * fade : 1 + 0.1 * down;
      blocks.push({ ...base, z: z + tall / 2 - sink * tall * 1.1, pitch: m.how === "fade" ? 0 : -0.5 * Math.sin(Math.PI * Math.min(1, down * 1.05)), L: sl * K * k, W: sw * K * k, H: tall, fallen: m.how === "fade" ? 0 : down });
      continue;
    }
    const pitch = 0.05 * Math.sin(step) * go + 0.03 * Math.sin(t * 0.9 + 6 * H(m.id, 5)) * (1 - go) + 0.2 * lunge;
    blocks.push({ ...base, z: z + (sh * K) / 2 + hop, pitch, L: sl * K, W: sw * K, H: sh * K });
    if (out > 0.02 && m.u.gear) {
      const [fx, fy] = [Math.cos(h), -Math.sin(h)]; const S = 14.4 * K; const hold = m.u.hold ?? "front";
      const [rx, ry] = [-Math.sin(h), -Math.cos(h)];
      const kind = `shield-${m.u.gear}` as Prop["kind"];
      const near = g(7); const first = near > 0.02; const outN = out * near;
      if (first) {
        // It leans on the front edge, tilted up so that the high camera sees its face; it unfolds from flat against the front.
        const big = hold === "front" ? 1 : 1.24; const tilt = 0.95; const low = 0.34 * 1.08 * S * big;
        const [f0, z0] = [0.53 * S + low * Math.sin(tilt), sh * K - low * Math.cos(tilt)];
        props.push({ kind, x: x + fx * f0, y: y + fy * f0, z: z + hop + z0 - (1 - outN) * 0.5 * S, h, s: S * big * (0.3 + 0.7 * outN), pitch: tilt * outN + pitch, up: upv });
      } else if (hold === "roof") props.push({ kind, x: x + fx * 0.52 * S, y: y + fy * 0.52 * S, z: z + sh * K * (0.9 + 0.12 * out) + hop, h, s: S * 1.3 * out, pitch: 1.36, up: upv });
      const w = (m.u.gear === "gaul" ? "sword" : m.u.gear === "scutum" ? "pilum" : "spear") as Prop["kind"];
      if (hold !== "roof" && first) props.push({ kind: w, x: x + rx * S * 0.4 + fx * lunge * 0.5 * S, y: y + ry * S * 0.4 + fy * lunge * 0.5 * S, z: z + hop + sh * K * 0.95, h, s: S * outN, pitch: 0.42 - 0.38 * lunge, up: upv });
    }
  }
  return { blocks, props };
}
