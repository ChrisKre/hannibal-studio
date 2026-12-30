/**
 * How blocks move with weight (the owner's yes of 30 December 2026, docs/decisions/2026-12-30-blocks-have-weight.md): a
 * block is lifted, brought forward and set down, rank after rank; a blow runs from neighbour to neighbour; whoever presses
 * leans in, whoever gives way tilts back; whoever falls tips over his own edge and lies on his side.
 *
 * Only for a scene that draws its troops as blocks from beginning to end (`weighty`); every other scene stays as it was.
 * It says how a block stands on its place, never which place that is: who goes where, who wins, who falls and when comes
 * from battle.ts. The few things a kind of troops does otherwise there (`KINDS`, `surge`, `flees`, `ringed`) stand here too.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type BattleStep, type Film, type Man, part, squareOf } from "./battle.ts";
import { kindOfPiece } from "./pieces.ts";
import { dir, right, wrap } from "./lead.ts";
import { type Pair, type SceneFile, showsAlive } from "./model.ts";

export const weighty = (file: Pick<SceneFile, "troops">): boolean => !showsAlive(file.troops);

const clamp = (u: number, a = 0, b = 1) => Math.max(a, Math.min(b, u));
const ease = (u: number) => clamp(u) ** 2 * (3 - 2 * clamp(u));
/** Chance that follows from two numbers, as `H` of blocks.ts, which needs this file. */
const H = (i: number, j = 0) => {
  const q = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453;
  return q - Math.floor(q);
};

/**
 * What a kind of troops does its own way. step: one stride; up: how high it is lifted, both in lengths of its own block.
 * lag: how much later the next rank moves, as a share of a stride. mass: how hard it is to shake. charge: block lengths a
 * second on the last stretch, which is `run` lengths long, where it is not the tempo's.
 */
export interface Kind { step: number; up: number; lag: number; mass: number; /** How much of the stride goes to and fro within the unit; less where neighbours do not step together. */ flow?: number; charge?: number; run?: number }
const FOOT: Kind = { step: 0.75, up: 0.22, lag: 0.24, mass: 2 };
export const KINDS: Record<string, Kind> = {
  "block.foot": FOOT,
  // Gauls run in, each at his own beat; the legion steps by its groups, one after another (drawing choices, no fact).
  "block.gauls": { step: 0.85, up: 0.26, lag: 0, mass: 1.6, flow: 0.4, charge: 1.6, run: 9 },
  "block.legion": { step: 0.75, up: 0.2, lag: 0.33, mass: 2, flow: 0.4 },
  "block.light": { step: 1.2, up: 0.3, lag: 0, mass: 1 },
  "block.slingers": { step: 1.2, up: 0.3, lag: 0, mass: 1 },
  "block.horse": { step: 1.25, up: 0.2, lag: 0.22, mass: 2.4 },
  "block.numidians": { step: 1.4, up: 0.24, lag: 0.31, mass: 1.4 },
  "block.elephants": { step: 0.7, up: 0.08, lag: 0.5, mass: 14 },
};
export const kindOf = (piece: string): Kind => KINDS[kindOfPiece(piece)] ?? FOOT;
const rides = (piece: string) => ["block.horse", "block.numidians"].includes(kindOfPiece(piece));

/** How a block is off its place while it goes: metres ahead and up, and how it leans (up at the front, down on its right: above 0). */
export interface Stride { ahead: number; up: number; pitch: number; roll: number }
/** More strides a second than this blur, so a unit that is moved faster than anyone walks steps less high. */
const FAST = 1.8;
/** One stride: lifted, brought forward, set down, a rest. The next rank follows a moment later, so a wave runs through the unit. `walked` and `L` in metres, `speed` in metres a second. */
export function stride(piece: string, walked: number, speed: number, L: number, rank: number, file: number, id: number): Stride {
  const k = kindOf(piece);
  piece = kindOfPiece(piece);
  const step = k.step * L;
  const go = clamp(speed / (0.35 * L)) * clamp(2 - speed / step / FAST);
  const own = piece === "block.legion" ? 0.5 * ((rank + file) % 2) : k.lag ? rank * k.lag + (piece === "block.horse" ? 0.09 * file : 0) : H(id, 8);
  const f = walked / step - own;
  const g = f - Math.floor(f);
  if (piece === "block.horse" || piece === "block.numidians") return { ahead: 0, up: k.up * L * go * Math.sin(Math.PI * g), pitch: 0.17 * Math.sin(2 * Math.PI * g) * go, roll: 0 };
  if (piece === "block.elephants") return { ahead: (ease(g / 0.8) - g) * step * go, up: k.up * L * go * Math.sin(Math.PI * clamp(g / 0.8)), pitch: 0, roll: 0.13 * Math.sin(Math.PI * f) * go };
  const lift = Math.sin(Math.PI * clamp(g / 0.62)) * go;
  return { ahead: (ease(g / 0.62) - g) * step * go * (k.flow ?? 1), up: k.up * L * lift, pitch: -0.12 * lift, roll: 0 };
}

// ---- What battle.ts does otherwise for blocks with weight ----------------------------------------------------------------

/** A unit gives ground in shoves of about half a block, not as if it slid: the seconds at which they begin. */
export function shoves(a: number, b: number, lengths: number): number[] {
  const n = Math.max(1, Math.min(Math.round(Math.abs(lengths) / 0.55), Math.floor((b - a) / 1.6)));
  return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.2 + 0.4 * H(i, Math.round(a * 10)))) / n);
}
const SHOVE = 0.65;
/** How much of it is done at `t`, 0 to 1. */
export function surge(a: number, b: number, lengths: number, t: number): number {
  const at = shoves(a, b, lengths);
  return at.reduce((sum, s) => sum + ease((t - s) / Math.min(SHOVE, b - at[at.length - 1]!)), 0) / at.length;
}
/** Seconds after which a block runs when its unit breaks: from the rear and from one end; who sees the others go, goes. */
export const flees = (rank: number, ranks: number, file: number, files: number, spot: number, id: number): number =>
  1.9 * (1 - rank / Math.max(1, ranks - 1)) + 1.2 * Math.abs(file / Math.max(1, files - 1) - (spot + 1) / 2) + 0.7 * H(id, 51);
/** Light horse does not stand at its foe: its riders circle before him, in reach where they pass him. Lengths behind the unit's front and to its right. */
export function ringed(id: number, count: number, t: number): { back: number; side: number; heading: number } {
  const [deep, wide] = [2.3, 3.1];
  const a = 0.42 * t + ((2 * Math.PI) / count) * (id + 0.5 * (H(id, 5) - 0.5));
  const r = 1 + 0.12 * (H(id, 14) - 0.5) + 0.04 * Math.sin(0.7 * t + 1.7 * id);
  return { back: 0.4 + deep * r * (1 - Math.cos(a)), side: wide * r * Math.sin(a), heading: Math.atan2(wide * Math.cos(a), -deep * Math.sin(a)) };
}
/** How far the gaps of a legion are shut, 0 to 1: one group after another, like shutters, once they are at each other. */
export const shut = (since: number, row: number, column: number): number => ease(since / 1.1 - 0.35 * row - 0.18 * Math.abs(column));

/** Whole blocks for each, so that their sum is the rounded sum of all: the largest rests come first. */
export function shared(of: ReadonlyMap<string, number>): Map<string, number> {
  const out = new Map([...of].map(([id, v]) => [id, Math.floor(v)]));
  let left = Math.round([...of.values()].reduce((a, v) => a + v, 0)) - [...out.values()].reduce((a, v) => a + v, 0);
  for (const [id] of [...of].sort((p, q) => (q[1] % 1) - (p[1] % 1) || (p[0] < q[0] ? -1 : 1))) if (left-- > 0) out.set(id, out.get(id)! + 1);
  return out;
}

// ---- The weight of a battle's blocks ------------------------------------------------------------------------------------------

/** How each block stands on its place, by frame of its battle: metres east and north with its stride and its blow, metres up, pitch, roll. */
const M = 5;
export interface Weight {
  frames: Float32Array[];
  /** Which way each fallen block tips: from its heading, clockwise. */
  falls: Map<number, number>;
}
const N = 9;
const FPS = 30;
interface Body { ox: number; oy: number; vx: number; vy: number; up: number; vup: number; p: number; vp: number; q: number; vq: number; shaken: number }
interface Jolt { t: number; m: Man; force: number; way: Pair; tired: number }

/** How fast two that were shaken into each other part at most, in block lengths a second. */
const APART = 2.5;
const known = new WeakMap<Film, Weight>();
export function weightOf(film: Film, second: (w: string) => number): Weight {
  let w = known.get(film);
  if (!w) known.set(film, (w = weigh(film, second)));
  return w;
}
/** Worked out once from the battle's first second, in steps of 1/60 s, from where its blocks are and what happens to them. */
function weigh(film: Film, second: (w: string) => number): Weight {
  const { men, frames, touched } = film;
  const L = tempo.unit_m * 14.4;
  const body = men.map((): Body => ({ ox: 0, oy: 0, vx: 0, vy: 0, up: 0, vup: 0, p: 0, vp: 0, q: 0, vq: 0, shaken: -9 }));
  const falls: Weight["falls"] = new Map();
  const units = new Map<string, Man[]>();
  for (const m of men) (units.get(m.u.id) ?? units.set(m.u.id, []).get(m.u.id)!).push(m);
  const met = new Map<string, number>();
  for (const q of touched) for (const id of [q.unit, q.foe]) met.set(id, Math.min(q.t, met.get(id) ?? Infinity));
  const foes = (id: string) => new Set(touched.flatMap((q) => (q.unit === id ? [q.foe] : q.foe === id ? [q.unit] : [])));
  const pushes = film.steps.flatMap((q: BattleStep) => {
    if (q.do !== "give") return [];
    const [a, b] = [second(q.at), second(q.until)];
    return q.units.flatMap((id) => shoves(a, b, q.lengths).map((t) => ({ t, by: q.lengths > 0 ? foes(id) : new Set([id]), on: q.lengths > 0 ? new Set([id]) : foes(id), force: 0.85 })));
  });
  const jolts: Jolt[] = [];
  const jolt = (m: Man, t: number, force: number, way: Pair, tired = 0.86) => void jolts.push({ t, m, force, way, tired });
  let f = frames[0]!;
  const there = (m: Man) => m.id * N < f.length && f[m.id * N + 5]! > 0.5 && f[m.id * N + 6] === 0;
  const near = (m: Man, side: (q: Man) => boolean): [Man | null, number] => {
    let [best, far]: [Man | null, number] = [null, Infinity];
    for (const q of men) {
      if (q === m || !side(q) || !there(q)) continue;
      const d = Math.hypot(f[q.id * N]! - f[m.id * N]!, f[q.id * N + 1]! - f[m.id * N + 1]!);
      if (d < far) [best, far] = [q, d];
    }
    return [best, far];
  };
  const from = (a: Man, b: Man): Pair => {
    const [x, y] = [f[b.id * N]! - f[a.id * N]!, f[b.id * N + 1]! - f[a.id * N + 1]!];
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  const struck = men.map(() => false);
  const out: Float32Array[] = [];
  const dt = 1 / FPS / 2;
  frames.forEach((now, k) => {
    f = now;
    const t = film.from + k / FPS;
    const just = (s: number) => s > t - 1 / FPS && s <= t;
    // The first touch: those struck pass it on to the rear, the ranks behind run up on their own front.
    for (const q of touched) {
      if (!just(q.t)) continue;
      const mine = (units.get(q.unit) ?? []).filter(there);
      const hard = kindOfPiece(mine[0]?.u.piece ?? "") === "block.horse" ? 1.7 : kindOfPiece(mine[0]?.u.piece ?? "") === "block.elephants" ? 1.5 : 1.05;
      for (const m of mine) {
        const way = dir(f[m.id * N + 2]!);
        const [foe, far] = near(m, (o) => o.u.id === q.foe);
        if (foe && far < 1.25 * L + (m.u.L + foe.u.L) / 2) jolt(foe, t + 0.12 * H(m.id, 31), hard, way, 0.88);
        jolt(m, t + 0.05 + 0.1 * m.row, 0.54 * hard * 0.9 ** m.row, [-0.4 * way[0], -0.4 * way[1]], 0);
      }
    }
    for (const q of pushes)
      if (just(q.t + 0.3))
        for (const id of q.by)
          for (const m of units.get(id) ?? []) {
            const [foe, far] = there(m) ? near(m, (o) => q.on.has(o.u.id)) : [null, 0];
            if (foe && far < 0.9 * L + (m.u.L + foe.u.L) / 2) jolt(foe, t + 0.1 * H(m.id, k), q.force, dir(f[m.id * N + 2]!), 0.84);
          }
    for (const m of men) {
      if (m.id * N >= f.length) continue;
      if (just(m.died)) {
        const [foe] = near(m, (o) => o.u.side !== m.u.side);
        const h = f[m.id * N + 2]!;
        const way = foe ? from(foe, m) : dir(h + Math.PI);
        falls.set(m.id, wrap(Math.atan2(-way[1], way[0]) - h));
        for (const q of units.get(m.u.id)!) if (q !== m && there(q) && Math.hypot(f[q.id * N]! - f[m.id * N]!, f[q.id * N + 1]! - f[m.id * N + 1]!) < 1.7 * m.u.L) jolt(q, t + 0.35, 0.4, way, 0.6);
      }
      // A blow has a giver and a taker.
      const strikes = f[m.id * N + 4]! > 0.3;
      if (strikes && !struck[m.id]) {
        const [foe, far] = near(m, (o) => o.u.side !== m.u.side);
        if (foe && far < 2.6 * L) jolt(foe, t + 0.05, 0.5, from(m, foe), 0.45);
      }
      struck[m.id] = strikes;
      // An elephant's tread is felt all round.
      if (kindOfPiece(m.u.piece) === "block.elephants" && there(m) && k && f[m.id * N + 7]! > 0.3) {
        const beat = (w: number) => Math.floor(w / (kindOf(m.u.piece).step * m.u.L) - H(m.id, 8));
        if (beat(f[m.id * N + 3]!) !== beat(frames[k - 1]![m.id * N + 3] ?? 0))
          for (const q of men) {
            if (!there(q) || kindOfPiece(q.u.piece) === "block.elephants") continue;
            const far = Math.hypot(f[q.id * N]! - f[m.id * N]!, f[q.id * N + 1]! - f[m.id * N + 1]!) / L;
            if (far < 5) jolt(q, t + far / 28, 0.45 * (1 - far / 6.5), [0.3 * from(m, q)[0], 0.3 * from(m, q)[1]], 0);
          }
      }
    }
    // Jolts run on from neighbour to neighbour, weaker each time.
    for (let i = 0; i < jolts.length; i++) {
      const j = jolts[i]!;
      if (j.t > t) continue;
      jolts.splice(i--, 1);
      const [m, b] = [j.m, body[j.m.id]!];
      if (j.force < 0.12 || !there(m) || t - b.shaken < 0.45) continue;
      b.shaken = t;
      const [d, r, s] = [dir(f[m.id * N + 2]!), right(f[m.id * N + 2]!), j.force / Math.sqrt(kindOf(m.u.piece).mass / 2)];
      b.vup += 1.7 * L * s;
      b.vx += 2.3 * L * s * j.way[0];
      b.vy += 2.3 * L * s * j.way[1];
      // Struck in front it tilts back, struck in the side it tilts away.
      b.vp -= 3.6 * s * (j.way[0] * d[0] + j.way[1] * d[1]);
      b.vq += 3.6 * s * (j.way[0] * r[0] + j.way[1] * r[1]);
      if (j.tired)
        for (const q of units.get(m.u.id)!) {
          if (q === m || !there(q)) continue;
          const [x, y] = [f[q.id * N]! - f[m.id * N]!, f[q.id * N + 1]! - f[m.id * N + 1]!];
          const l = Math.hypot(x, y);
          if (l < 1.75 * m.u.L && (x * j.way[0] + y * j.way[1]) / l > 0.35) jolt(q, j.t + 0.065, j.force * j.tired, j.way, j.tired);
        }
    }
    const x = new Float32Array((f.length / N) * M);
    const up: { m: Man; b: Body; at: Man; to: Pair }[] = [];
    for (const m of men) {
      if (m.id * N >= f.length) continue;
      const b = body[m.id]!;
      const g = (i: number) => f[m.id * N + i]!;
      const stands = 1 - ease((t - m.died) / 0.3);
      const war = (met.get(m.u.id) ?? Infinity) <= t && t < m.u.broke && t < m.flees ? 1 : 0;
      let [press, gives] = [0, 0];
      for (const q of pushes) {
        const a = ease((t - q.t + 0.9) / 0.6) * (1 - ease((t - q.t - 0.9) / 1.2));
        if (q.by.has(m.u.id)) press = Math.max(press, a);
        if (q.on.has(m.u.id)) gives = Math.max(gives, a);
      }
      const runs = ease(t - m.flees);
      const hop = (g(3) / (0.8 * m.u.L) + H(m.id, 4)) * Math.PI;
      const lean = (rides(m.u.piece) ? 0 : war * (0.24 * gives * 0.88 ** m.row - 0.2 * Math.max(0.2, press) * 0.9 ** m.row)) - 0.22 * g(4) - 0.16 * runs;
      const tip = 0.16 * Math.sin(hop) * runs * clamp(g(7)) + (kindOfPiece(m.u.piece) === "block.numidians" && war ? 0.16 : 0);
      for (let i = 0; i < 2; i++) {
        const spring = (at: number, v: number, to: number, k: number, c: number): Pair => ((v += (-k * (at - to) - c * v) * dt), [at + v * dt, v]);
        [b.ox, b.vx] = spring(b.ox, b.vx, 0, 40, 9);
        [b.oy, b.vy] = spring(b.oy, b.vy, 0, 40, 9);
        [b.p, b.vp] = spring(b.p, b.vp, lean, 120, 13);
        [b.q, b.vq] = spring(b.q, b.vq, tip, 120, 13);
        b.vup -= 13 * L * dt;
        b.up += b.vup * dt;
        if (b.up < 0) [b.up, b.vup] = [0, b.vup < -L ? -0.25 * b.vup : 0];
      }
      [b.p, b.q] = [clamp(b.p, -0.6, 0.6), clamp(b.q, -0.6, 0.6)];
      const d = dir(g(2));
      const ahead = stride(m.u.piece, g(3), g(7) * L, m.u.L, m.row, m.col, m.id).ahead + g(4) * tempo.strike.reach * L;
      // Dead it stays where the blow found it.
      const last = out[k - 1];
      const to: Pair = t >= m.died && last ? [last[m.id * M]!, last[m.id * M + 1]!] : [b.ox + d[0] * ahead, b.oy + d[1] * ahead];
      x.set([...to, b.up * stands, b.p * stands, b.q * stands], m.id * M);
      if (t < m.died) up.push({ m, b, to, at: { ...m, x: g(0) + to[0], y: g(1) + to[1], h: g(2) } });
    }
    // Nobody is shaken into his neighbour: who is pushed on pushes on.
    up.sort((p, q) => p.at.x - q.at.x || p.m.id - q.m.id);
    const boxes = up.map((q) => squareOf(q.at));
    const reach = 1.5 * Math.max(L, ...up.map((q) => q.m.u.L));
    for (let round = 0, moved = true; round < 6 && moved; round++) {
      moved = false;
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length && boxes[j]!.m.x - boxes[i]!.m.x < reach; j++) if (Math.abs(boxes[j]!.m.y - boxes[i]!.m.y) < reach && part(boxes[i]!, boxes[j]!, true)) moved = true;
    }
    for (const { m, b, at, to } of up) {
      const [dx, dy] = [at.x - f[m.id * N]! - to[0], at.y - f[m.id * N + 1]! - to[1]];
      const l = Math.hypot(dx, dy);
      if (!l) continue;
      const share = Math.min(1, (APART * L) / FPS / l);
      [b.ox, b.oy] = [b.ox + dx * share, b.oy + dy * share];
      x.set([to[0] + dx * share, to[1] + dy * share], m.id * M);
    }
    out.push(x);
  });
  return { frames: out, falls };
}

/** How a block of so many metres lies or stands: its middle ahead, to the right and above its foot, how it leans, and its size now. */
export interface Pose { ahead: number; side: number; up: number; pitch: number; roll: number; size: [number, number, number] }
/** The middle of a box `size` long and `tall` high that is tipped by `a` over its edge: how far that way, how high. */
const tipped = (size: number, tall: number, a: number): Pair => [size / 2 - (size / 2) * Math.cos(a) + (tall / 2) * Math.sin(a), (size / 2) * Math.sin(a) + (tall / 2) * Math.cos(a)];
/** Falls over its own edge, away from the blow, knocks once and lies on its side, lower after a while; its sign is no longer seen. */
export function falling(size: readonly [number, number, number], since: number, way: number, long: boolean): Pose {
  const u = clamp(since / 0.62);
  const knock = since > 0.62 && since < 0.9 ? 0.07 * Math.sin(((since - 0.62) / 0.28) * Math.PI) : 0;
  const a = ((u ** 3 - knock) * Math.PI) / 2;
  const flat = 1 - 0.62 * ease((since - 0.7) / 1.6);
  const [L, W, T] = size;
  // Horse and other long pieces go over on their side.
  if (!long && Math.abs(Math.cos(way)) >= Math.abs(Math.sin(way))) {
    const to = Math.cos(way) >= 0 ? 1 : -1;
    const [off, up] = tipped(L * flat, T, a);
    return { ahead: to * off, side: 0, up, pitch: -to * a, roll: 0, size: [L * flat, W, T] };
  }
  const to = Math.sin(way) >= 0 ? 1 : -1;
  const [off, up] = tipped(W * flat, T, a);
  return { ahead: 0, side: to * off, up, pitch: 0, roll: to * a, size: [L, W * flat, T] };
}
/** How high its middle is when it leans on its lower edge. */
export const leaning = (size: readonly [number, number, number], pitch: number, roll: number): number => Math.max(tipped(size[0], size[2], Math.abs(pitch))[1], tipped(size[1], size[2], Math.abs(roll))[1]);

/** What the weight of a battle does to one block at a second. */
export function poseAt(film: Film, second: (w: string) => number, m: Man, t: number, size: readonly [number, number, number], now: { walked: number; speed: number }): Pose & { x: number; y: number } {
  const w = weightOf(film, second);
  const e = clamp((t - film.from) * FPS, 0, w.frames.length - 1);
  const j = Math.min(Math.max(0, w.frames.length - 2), Math.floor(e));
  const [a, b] = [w.frames[j]!, w.frames[Math.min(w.frames.length - 1, j + 1)]!];
  const at = (i: number) => {
    const q = b[m.id * M + i] ?? 0;
    const p = a[m.id * M + i] ?? q;
    return p + (q - p) * (e - j);
  };
  const [x, y] = [at(0), at(1)];
  if (t >= m.died) return { ...falling(size, t - m.died, w.falls.get(m.id) ?? Math.PI, rides(m.u.piece) || kindOfPiece(m.u.piece) === "block.elephants"), x, y };
  const go = stride(m.u.piece, now.walked, now.speed * tempo.unit_m * 14.4, m.u.L, m.row, m.col, m.id);
  const [pitch, roll] = [at(3) + go.pitch, at(4) + go.roll];
  return { x, y, ahead: 0, side: 0, up: leaning(size, pitch, roll) + go.up + at(2), pitch, roll, size: [...size] };
}
