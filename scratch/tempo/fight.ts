/**
 * Throw-away prototype (workshop A1, #501): one fight at the tempo proposed for the film, block by block. Every block
 * has its own weight: it wants to stand in its place in the line, walks there, strikes, gives way, falls, and the one
 * behind steps up. Worked out once from the start in fixed steps of 1/30 s, so a second always gives the same picture.
 * The studio's renderer draws the blocks (src/web/block-view.ts calls `fightBlocks` for a scene whose title starts with TEST).
 */
import tempo from "./tempo.ts";
import { H, type Block } from "./blocks.ts";
import type { Footing } from "./block-ground.ts";

/** Metres of one of a piece's own units: as at a picture 6.4 km wide; the blocks stay as large as this when the camera moves. */
const K = 3.3;
const L = 14.4 * K;
/** The crossing place's east bank, the way along it (upstream) and inland. */
export const O: [number, number] = [-6420, -12930];
const A: [number, number] = [0.628, 0.778];
const D: [number, number] = [0.778, -0.628];
export const world = (a: number, d: number): [number, number] => [O[0] + a * A[0] + d * D[0], O[1] + a * A[1] + d * D[1]];
const headingOf = (da: number, dd: number) => Math.atan2(-(da * A[1] + dd * D[1]), da * A[0] + dd * D[0]);

export const END = 84;
const FPS = 30;
type Key = [number, number];
const curve = (keys: Key[], t: number): number => {
  if (t <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [[a, x], [b, y]] = [keys[i - 1]!, keys[i]!];
    if (t <= b) {
      const u = (t - a) / (b - a);
      // Even in the long middle, gentle at both ends.
      const s = u < 0.2 ? (u * u) / 0.32 : u > 0.8 ? 1 - ((1 - u) * (1 - u)) / 0.32 : 0.125 + (u - 0.2) * 1.25;
      return x + (y - x) * s;
    }
  }
  return keys[keys.length - 1]![1];
};
const DEEP = 5 * 1.12 * L;
/** Where the lines stand, metres inland. The story: who gives ground, and when. */
const CONTACT = { back: 25.5, front: 28 };
const G0 = 430;
const front: Key[] = [[0, 235], [20.5, 235], [28, G0], [33, G0 + 8], [42, G0 - 75], [51, G0 + 10], [60, G0 + 42], [69, G0 + 72], [78, G0 + 60]];
const back: Key[] = [[CONTACT.back, G0 + DEEP], [31, G0 + DEEP - 12], [44, G0 + DEEP - 22], [53, G0 + DEEP + 42], [61, G0 + DEEP - 35], [69, G0 + DEEP - 50], [78, G0 + DEEP - 30]];
const START = G0 + DEEP + 0.8 * L * 17 + 1.25 * L * 8.5;
const hanno = (t: number): number => {
  if (t >= CONTACT.back) return curve(back, t);
  const run = t <= 17 ? 0.8 * L * t : 0.8 * L * 17 + 1.25 * L * (t - 17);
  return Math.max(START - run, G0 + DEEP);
};
export const ROUT = [70.5, 68, 72.5];

interface Man {
  side: "carthage" | "gauls";
  unit: number;
  /** Which line it stands in: v from the boats, h Hanno's, g the Gauls towards the river, b the Gauls who turned round. */
  line: "v" | "h" | "g" | "b";
  rank: number;
  file: number;
  part: [number, number, number, number];
  a: number;
  d: number;
  va: number;
  vd: number;
  h: number;
  born: number;
  died: number;
  way: number;
  next: number;
  hit: number;
  tall: number;
  id: number;
  flee: number;
}
interface Shot { x: Float32Array; }
const N = 8;
let film: { men: Man[]; frames: Shot[] } | null = null;
const LINES = 3;
const APART = 300;
const FILES = 5;

export const BOATS = Array.from({ length: 12 }, (_, i) => ({ a: -560 + i * 102 + 20 * (H(i, 3) - 0.5), lands: 5.5 + 5.5 * H(i, 9), i }));

function run(): { men: Man[]; frames: Shot[] } {
  const men: Man[] = [];
  const add = (side: Man["side"], line: Man["line"], unit: number, rank: number, file: number, place: [number, number], born = -1) => {
    const id = men.length;
    men.push({ side, line, unit, rank, file, part: [(4 - rank) / 5, (line === "v" ? 4 - file : file) / 5, 0.2, 0.2], a: place[0], d: place[1], va: 0, vd: 0, h: 0, born, died: Infinity, way: 0, next: 0, hit: -9, tall: side === "gauls" ? 13 * (0.85 + 0.4 * H(id, 21)) : 13, id, flee: Infinity });
  };
  const gap = 1.12 * L;
  for (let u = 0; u < LINES; u++) for (let r = 0; r < 5; r++) for (let f = 0; f < FILES; f++) {
    const a = (u - 1) * APART + (f - 2) * gap;
    add("gauls", "g", u, r, f, [a, G0 + (r + 0.5) * gap]);
    add("carthage", "h", u, r, f, [a, START + (r + 0.5) * gap]);
  }
  // The men in the boats: each boat puts six ashore, one after the other, and they fill the places nearest to it, from the front.
  const places: [number, number, number][] = [];
  for (let r = 0; r < 5; r++) for (let u = 0; u < LINES; u++) for (let f = 0; f < FILES; f++) places.push([u, r, f]);
  const landings = BOATS.flatMap((b) => Array.from({ length: 7 }, (_, k) => ({ t: b.lands + 0.4 + k * 0.62, a: b.a }))).sort((p, q) => p.t - q.t);
  for (const l of landings) {
    if (!places.length) break;
    const far = (p: [number, number, number]) => Math.abs((p[0] - 1) * APART + (p[2] - 2) * gap - l.a) + p[1] * 90;
    places.sort((p, q) => far(p) - far(q));
    const [u, r, f] = places.shift()!;
    add("carthage", "v", u, r, f, [l.a, -40], l.t);
  }
  // Each of a line's files, from the fight outwards.
  const files = new Map<string, Man[]>();
  const file = (m: Man) => `${m.line}${m.unit}${m.file}`;
  const enlist = () => {
    files.clear();
    for (const m of [...men].sort((p, q) => p.rank - q.rank)) if (m.died === Infinity) (files.get(file(m)) ?? files.set(file(m), []).get(file(m))!).push(m);
  };
  for (const m of men) m.h = m.line === "h" || m.line === "g" ? headingOf(0, -1) : headingOf(0, 1);
  enlist();
  // When someone falls: more and more on the side that loses.
  const deaths: { t: number; line: Man["line"] }[] = [];
  for (let i = 0; i < 34; i++) deaths.push({ t: 31 + 38 * Math.pow(i / 34, 0.8) + 0.9 * H(i, 5), line: i % 9 < 5 ? "g" : "b" });
  for (let i = 0; i < 8; i++) deaths.push({ t: 33 + i * 4.4 + 2 * H(i, 6), line: "v" });
  for (let i = 0; i < 5; i++) deaths.push({ t: 40 + i * 6 + 2 * H(i, 7), line: "h" });
  deaths.sort((p, q) => p.t - q.t);
  let turned = false;
  const frames: Shot[] = [];
  const spring = tempo.weight;
  for (let k = 0; k <= END * FPS; k++) {
    const t = k / FPS;
    const dt = 1 / FPS;
    if (!turned && t >= 19.5) {
      // The shouting behind them: the rear ranks turn round, one after the other (each block turns at its own pace).
      turned = true;
      for (const m of men) if (m.line === "g" && m.rank >= 3) [m.line, m.rank] = ["b", 4 - m.rank];
      enlist();
    }
    while (deaths.length && deaths[0]!.t <= t) {
      const { line } = deaths.shift()!;
      const pick = men.filter((m) => m.line === line && m.died === Infinity && m.flee === Infinity && files.get(file(m))![0] === m && t - m.hit > 2);
      if (!pick.length) continue;
      // Not the same place twice in a row, and none whose file is nearly used up while others stand full.
      pick.sort((p, q) => files.get(file(q))!.length + 1.4 * H(q.id, k) - files.get(file(p))!.length - 1.4 * H(p.id, k));
      const m = pick[0]!;
      m.died = t;
      const foe = men.filter((q) => q.side !== m.side && q.died === Infinity).sort((p, q) => Math.hypot(p.a - m.a, p.d - m.d) - Math.hypot(q.a - m.a, q.d - m.d))[0]!;
      // The blow that fells it.
      foe.next = t - 0.3;
      foe.hit = t - 0.3;
      m.va = m.vd = 0;
    }
    for (const L0 of files.values()) for (let i = L0.length - 1; i >= 0; i--) if (t - L0[i]!.died > tempo.fall.step_up_after) {
      L0.splice(i, 1);
      // A file that is used up gets the last of the longest one beside it.
    }
    if (k % 15 === 0) for (let u = 0; u < LINES; u++) for (const line of ["v", "h", "g", "b"] as const) {
      const L0 = Array.from({ length: FILES }, (_, f) => files.get(`${line}${u}${f}`) ?? files.set(`${line}${u}${f}`, []).get(`${line}${u}${f}`)!);
      const long = L0.reduce((p, q) => (q.length > p.length ? q : p));
      const short = L0.reduce((p, q) => (q.length < p.length ? q : p));
      if (long.length - short.length >= 2) {
        const m = long.pop()!;
        m.file = L0.indexOf(short);
        short.push(m);
      }
    }
    const [S, B, F] = [curve(front, t), hanno(t), t < CONTACT.front ? G0 : curve(front, t)];
    const wide = 1.12 * L;
    for (const [key, L0] of files) {
      const [line, u, f] = [key[0]!, Number(key[1]), Number(key[2])];
      L0.forEach((m, i) => {
        if (m.died < Infinity || t < m.born) return;
        const unit = (u - 1) * APART + (f - 2) * wide;
        let [ta, td, most, hd] = [unit, 0, tempo.walk, 0];
        const deep = (i + 0.5) * wide + (tempo.gap / 2) * L;
        const wob = 0.16 * L;
        ta += wob * Math.sin(t * 0.55 + 6 * H(m.id, 1)) * 0.6 + (H(m.id, 2) - 0.5) * (m.side === "gauls" ? 0.34 : 0.1) * L;
        const dj = (H(m.id, 3) - 0.5) * (m.side === "gauls" ? 0.3 : 0.08) * L;
        if (line === "v") [td, hd] = [S - deep + dj, headingOf(0, 1)];
        else if (line === "g") [td, hd] = [F + deep + dj, headingOf(0, -1)];
        else if (line === "b") [td, hd] = [(t < CONTACT.back ? G0 + DEEP : B) - deep + dj, headingOf(0, 1)];
        else [td, hd, most] = [B + deep + dj, headingOf(0, -1), t > 17 && t < CONTACT.back + 2 ? tempo.charge * 1.15 : tempo.walk * 1.3];
        if (line === "v" && t < 20.5) most = 1.15;
        if (m.flee > t && t >= ROUT[u]! - 0.5 && m.side === "gauls") m.flee = Math.max(t, ROUT[u]! + 2.6 * H(m.id, 8) + (line === "b" ? 0.4 : 0));
        if (t >= m.flee && m.side === "gauls") {
          const way = u === 0 ? -1 : u === 2 ? 1 : f < 2 || (f === 2 && i % 2) ? -1 : 1;
          const gone = Math.abs(m.a) > 470;
          ta = m.a + way * 600;
          td = gone ? m.d + 260 + 200 * (H(m.id, 11) - 0.3) : (F + B) / 2 + (H(m.id, 12) - 0.5) * 70;
          most = tempo.flee * (0.85 + 0.3 * H(m.id, 13));
        }
        // A heavy body: it gathers way and comes to rest, never at once.
        const [ea, ed] = [ta - m.a, td - m.d];
        const e = Math.hypot(ea, ed);
        const want = Math.min(most * L, e * spring);
        const ease = 1 - Math.exp(-dt * 3.2);
        m.va += (((e > 0.01 ? (ea / e) * want : 0) - m.va) * ease);
        m.vd += (((e > 0.01 ? (ed / e) * want : 0) - m.vd) * ease);
        m.a += m.va * dt;
        m.d += m.vd * dt;
        const v = Math.hypot(m.va, m.vd);
        m.way += v * dt;
        if ((e > 1.2 * L && v > 0.3 * L) || t >= m.flee) hd = headingOf(m.va, m.vd);
        const dh = Math.atan2(Math.sin(hd - m.h), Math.cos(hd - m.h));
        m.h += Math.sign(dh) * Math.min(Math.abs(dh) * 0.12, ((tempo.turn * Math.PI) / 180) * dt);
      });
    }
    // Room for each.
    const up = men.filter((m) => m.died === Infinity && t >= m.born).sort((p, q) => p.a - q.a);
    for (let round = 0; round < 3; round++)
      for (let i = 0; i < up.length; i++)
        for (let j = i + 1; j < up.length && up[j]!.a - up[i]!.a < 1.1 * L; j++) {
          const [p, q] = [up[i]!, up[j]!];
          const [x, y] = [q.a - p.a, q.d - p.d];
          const r = Math.hypot(x, y);
          const D0 = 1.04 * L;
          if (r >= D0) continue;
          const by = ((D0 - r) * 0.22) / (r + 0.2 * L);
          (p.a -= x * by), (p.d -= y * by), (q.a += x * by), (q.d += y * by);
        }
    // Blows: whoever has a foe before him strikes, at his own slow beat; the one struck is shaken.
    const x = new Float32Array(men.length * N);
    for (const m of men) {
      const o = m.id * N;
      const alive = m.died === Infinity;
      if (alive && t >= m.born && t < m.flee && t >= m.next) {
        const foe = up.find((q) => q.side !== m.side && Math.hypot(q.a - m.a, q.d - m.d) < 1.75 * L);
        if (foe) {
          m.hit = t;
          const [lo, hi] = tempo.strike.every as [number, number];
          m.next = t + lo + (hi - lo) * H(m.id, k);
          foe.va += ((foe.a - m.a) / L) * 5;
          foe.vd += ((foe.d - m.d) / L) * 5;
        } else m.next = t + 0.4 * H(m.id, k);
      }
      const s = t - m.hit;
      const out = tempo.strike.out;
      const lunge = s < 0 ? 0 : s < out ? Math.sin((s / out) * (Math.PI / 2)) ** 2 : s < out + tempo.strike.back ? Math.cos(((s - out) / tempo.strike.back) * (Math.PI / 2)) ** 2 : 0;
      x.set([m.a, m.d, m.h, m.way, lunge, t < m.born ? 0 : Math.min(1, (t - m.born) / 0.5), alive ? 0 : Math.min(1, (t - m.died) / tempo.fall.seconds), Math.hypot(m.va, m.vd) / L], o);
    }
    frames.push({ x });
  }
  return { men, frames };
}

export const allMen = () => (film ??= run());

export function fightBlocks(on: Footing, t: number): Block[] {
  const { men, frames } = (film ??= run());
  const f = Math.min(frames.length - 1.001, Math.max(0, t * FPS));
  const [p, q, u] = [frames[Math.floor(f)]!.x, frames[Math.floor(f) + 1]!.x, f - Math.floor(f)];
  const out: Block[] = [];
  for (const m of men) {
    const g = (j: number) => p[m.id * N + j]! + (q[m.id * N + j]! - p[m.id * N + j]!) * u;
    const shown = g(5);
    if (shown < 0.02) continue;
    const [h, way, lunge, fall, v] = [g(2), g(3), g(4), g(6), g(7)];
    let [x, y] = world(g(0), g(1));
    x += Math.cos(h) * lunge * tempo.strike.reach * L;
    y -= Math.sin(h) * lunge * tempo.strike.reach * L;
    // It steps as far as it goes: one step a block's length; who stands, stands, and only shifts his weight.
    const step = (way / L + H(m.id, 4)) * Math.PI;
    const go = Math.min(1, v / 0.35);
    const hop = Math.abs(Math.sin(step)) * 2.6 * K * go * (1 - fall);
    const sway = 0.03 * Math.sin(t * 0.9 + 6 * H(m.id, 5)) * (1 - go);
    // It falls: tips away from the blow, faster and faster, and lies flat where it fell.
    const down = fall * fall;
    const size = m.side === "gauls" ? 14 : 14.4;
    const tall = m.tall * K * shown * (1 - 0.8 * down);
    const e = Math.max(12, L * 0.5);
    const s0 = [on.height(x - e, y) - on.height(x + e, y), on.height(x, y + e) - on.height(x, y - e)] as const;
    const l = Math.hypot(s0[0], 2 * e, s0[1]);
    out.push({
      of: `${m.line}/${m.unit}`, x, y, z: on.height(x, y) + tall / 2 + hop, h,
      pitch: 0.05 * Math.sin(step) * go + sway + 0.2 * lunge * (1 - fall) - 0.5 * Math.sin(Math.PI * Math.min(1, down * 1.05)),
      up: [s0[0] / l, (2 * e) / l, s0[1] / l],
      L: size * K * shown * (1 + 0.12 * down), W: size * K * shown * (1 + 0.12 * down), H: tall,
      side: m.side, mark: "x", part: m.part,
    });
  }
  return out;
}

/** Trees keep clear of the ground the fight uses. */
export const ground = (): [number, number][] => {
  const out: [number, number][] = [];
  for (let a = -700; a <= 700; a += 55) for (let d = -60; d <= START + 330; d += 55) out.push(world(a, d));
  for (let a = -2200; a <= 2200; a += 55) for (let d = 300; d <= 1100; d += 110) if (Math.abs(a) > 700) out.push(world(a, d));
  return out;
};
