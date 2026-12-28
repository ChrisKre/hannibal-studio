/**
 * Armies counted on the campaign map (#502): one block for every 1,000 men, every block the same size on the picture.
 * A group says its numbers in `men`; here follows which blocks it has at a second, where each stands in the square or
 * in the column, and how those that are left behind go. Drawn by src/scene/blocks.ts; battle scenes never count
 * (docs/features/encounters/formats.md, How many blocks).
 */
import style from "../../data/block-style.json" with { type: "json" };
import type { Footing } from "./block-ground.ts";
import type { Block, Prop } from "./blocks.ts";
import { type BeatTime, type Change, type Group, type Mark, type Pair, type Pos, type Scene, timeOf } from "./model.ts";

/** Blocks that leave the army when its number falls: where they go, or nowhere (they sink where they stand). */
export interface Leave {
  /** How many men, in the same words as the number itself. */
  foot?: number;
  horse?: number;
  to: Pos;
  /** They stand there from then on; otherwise they are gone once they arrive. */
  stay?: boolean;
  why: string;
}
/** An army's number from a second on. */
export interface Men extends Change {
  foot?: number;
  horse?: number;
  /** Elephants are with it: one block with tusks as a sign, never a count. */
  elephants?: boolean;
  /** The sources give no number: a plain slab. */
  unknown?: boolean;
  /** Fewer than 1,000, or a few people: one small piece. The number, if there is one, stands in words. */
  few?: boolean;
  leave?: Leave[];
  facts?: string[];
  assume?: string;
}
const { share, gap, small, slab, going, going_away } = style.campaign.count;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
/** Blocks for so many men: the nearest thousand, and one for any that are there at all. */
export const blocksFor = (men = 0): number => (men > 0 ? Math.max(1, Math.round(men / 1000)) : 0);

/** Refuses an army whose numbers cannot be read. */
export function checkMen(groups: readonly Group[], beats: BeatTime[], at: (p: Pos) => Pair): void {
  for (const g of groups) {
    if (!g.men) continue;
    if (!/^counter\.(foot|horse|column)$/.test(g.element!) || g.count !== 1) throw new Error(`group ${g.id}: only one unit of foot, horse or an army on the march (count 1) says its men`);
    if (!g.men.length) throw new Error(`group ${g.id}: "men" says at least one number`);
    let last: { t: number; k: Men } | undefined;
    for (const k of g.men) {
      const what = `group ${g.id}, men at "${k.at}"`;
      const t = timeOf(k.at, beats);
      if (last && t <= last.t) throw new Error(`${what}: comes after the one before it`);
      const number = k.foot !== undefined || k.horse !== undefined;
      for (const q of [k.foot, k.horse]) if (q !== undefined && !(Number.isInteger(q) && q >= 0)) throw new Error(`${what}: men are whole numbers`);
      if (k.unknown ? number || k.few : !number && !k.few) throw new Error(`${what}: give a number (foot, horse), or "few", or "unknown" when the sources give none`);
      if (number && !(k.foot ?? 0) && !(k.horse ?? 0)) throw new Error(`${what}: nobody is left; fade the group out instead`);
      if (!k.facts?.length && !k.assume) throw new Error(`${what}: name the facts that give the number, or say in "assume" why it is shown`);
      for (const kind of ["foot", "horse"] as const) {
        const [was, now, go] = [blocksFor(last?.k[kind]), blocksFor(k[kind]), (k.leave ?? []).reduce((n, q) => n + blocksFor(q[kind]), 0)];
        if (go > Math.max(0, was - now)) throw new Error(`${what}: more ${kind} leave than the army loses`);
      }
      for (const q of k.leave ?? []) {
        at(q.to);
        if (!q.why?.trim()) throw new Error(`${what}: say why men leave for "${JSON.stringify(q.to)}"`);
      }
      last = { t, k };
    }
  }
}
/** What `npm run check` says of a scene on a campaign map: every body of troops there says how many it is. */
export function countProblems(groups: readonly Group[], map: boolean): string[] {
  const troops = groups.filter((g) => /^counter\.(foot|horse|column)$/.test(g.element ?? ""));
  return map
    ? troops.filter((g) => !g.men).map((g) => `group ${g.id}: on the campaign map one block stands for 1,000 men: give its "men" (a number, "few" or "unknown")`)
    : troops.filter((g) => g.men).map((g) => `group ${g.id}: "men" counts only on the campaign map; in a battle scene only the ratio is right`);
}

type Kind = "foot" | "horse";
interface Hold {
  t: number;
  seconds: number;
  foot: number;
  horse: number;
  k: Men;
}
const kept = new WeakMap<Scene, Map<string, Hold[]>>();
function holdsOf(s: Scene, id: string): Hold[] {
  let all = kept.get(s);
  if (!all) kept.set(s, (all = new Map()));
  let out = all.get(id);
  if (!out) {
    out = s.file.groups.find((g) => g.id === id)!.men!.map((k) => ({ t: timeOf(k.at, s.beats), seconds: k.seconds ?? going, foot: blocksFor(k.foot), horse: blocksFor(k.horse), k }));
    // The first number holds from the start.
    out[0] = { ...out[0]!, t: -Infinity };
    all.set(id, out);
  }
  return out;
}

/** The army at a second: where its middle is, where it looks, how far it is drawn out into a column, and the way behind it. */
export interface Pose {
  at: Pair;
  h: number;
  column: number;
  /** The point so many metres back along its way. */
  back: (s: number) => { x: number; y: number; h: number };
}
/** A place in the square: metres ahead of its middle and to the right, and how large the square of the foot is there. */
interface Slot {
  e: number;
  r: number;
}
const HORSE = [1.65, 0.88] as const;
/** The square of so many blocks of foot, a little wider than deep, in blocks: [files, ranks]. */
const square = (foot: number): Pair => {
  const files = Math.max(1, Math.round(Math.sqrt(Math.max(1, foot) * 1.25)));
  return [files, Math.max(1, Math.ceil(foot / files))];
};
function slot(kind: Kind, k: number, h: Hold): Slot {
  const [files, ranks] = square(h.foot);
  if (kind === "foot") {
    const row = Math.floor(k / files);
    const wide = Math.min(files, h.foot - row * files);
    return { e: ((ranks - 1) / 2 - row) * gap, r: ((k % files) - (wide - 1) / 2) * gap };
  }
  // Horse on both wings, level with the front, two abreast.
  const [L, W] = HORSE;
  const i = Math.floor(k / 2);
  if (!h.foot) return { e: -(Math.floor(k / 3) - (Math.ceil(h.horse / 3) - 1) / 2) * (L + gap - 1), r: ((k % 3) - 1) * (W + gap - 1) };
  return { e: (ranks / 2) * gap - L / 2 - Math.floor(i / 2) * (L + gap - 1), r: (k % 2 ? 1 : -1) * ((files / 2) * gap + 0.35 + W / 2 + (i % 2) * (W + gap - 1)) };
}
/** The place in the column, in blocks: how far back its middle is, and how far to the right. Foot in threes, half the horse before it and half behind. */
function rank(kind: Kind, k: number, h: Hold, elephants: boolean): { s: number; r: number } {
  const [L, W] = HORSE;
  const step = L + gap - 1;
  const front = Math.ceil(Math.ceil(h.horse / 2) / 2) * step + (elephants ? 2.7 : 0);
  if (kind === "horse") {
    const pair = Math.floor(k / 2);
    const lead = pair < Math.ceil(Math.ceil(h.horse / 2) / 2);
    const row = lead ? pair : pair - Math.ceil(Math.ceil(h.horse / 2) / 2);
    return { s: (lead ? (elephants ? 2.7 : 0) : front + Math.ceil(h.foot / 3) * gap) + row * step + L / 2, r: ((k % 2 ? 1 : -1) * (W + gap - 1)) / 2 };
  }
  return { s: front + (Math.floor(k / 3) + 0.5) * gap, r: ((k % 3) - 1) * gap };
}

/** An army's numbers in order: from when each holds (the first from the start), over how many seconds it comes, and what the file says. */
export const numbersOf = (s: Scene, id: string): readonly { t: number; seconds: number; k: Men }[] => holdsOf(s, id);
/** The number an army has at a second, and which entry of its `men` says so. */
export function menAt(s: Scene, id: string, t: number): { k: Men; i: number } {
  const i = holdsOf(s, id).findLastIndex((h) => h.t <= t);
  return { k: holdsOf(s, id)[i]!.k, i };
}
/** Where men who left stay standing at a second: woods keep clear of them. */
export function staying(s: Scene, t: number, place: (p: Pos) => Pair): Pair[] {
  return s.file.groups.filter((g) => g.men).flatMap((g) => holdsOf(s, g.id).filter((h) => h.t <= t).flatMap((h) => (h.k.leave ?? []).filter((q) => q.stay).map((q) => place(q.to))));
}

/** How far back the last block of the column is, in metres: how much of its way an army needs. */
export function lengthOf(s: Scene, id: string, wide: number): number {
  return Math.max(...holdsOf(s, id).map((h) => Math.ceil(h.foot / 3) * gap + (Math.ceil(h.horse / 2) + 2) * 1.8 + 3)) * share * wide;
}

/**
 * The blocks of an army at second `t`. `wide` is the picture's width in metres; `pose` gives where the army is at any
 * second, for those who stayed behind; `room` takes the blocks that may be moved apart while the army changes its shape.
 */
export function army(s: Scene, n: Mark, t: number, wide: number, on: Footing, side: string, pose: (t: number) => Pose, place: (p: Pos) => Pair, room: (b: Block, forming: number, stand: () => void) => void): { blocks: Block[]; props: Prop[] } {
  const holds = holdsOf(s, n.group);
  const of = `${n.group}/${n.index}`;
  const b = share * wide * n.alpha;
  const now = pose(t);
  const mid = on.height(now.at[0], now.at[1]);
  const blocks: Block[] = [];
  const props: Prop[] = [];
  let i = holds.findLastIndex((h) => h.t <= t);
  const h = holds[i]!;
  // An army covers whole mountains: it stays nearly level, and only a column follows the land.
  const level = (x: number, y: number, column: number, from = mid) => {
    // A block is kilometres wide here: it lies on the highest ground under it, or a ridge would swallow it.
    const own = Math.max(...[[0, 0], [0.5, 0.5], [0.5, -0.5], [-0.5, 0.5], [-0.5, -0.5]].map(([p, q]) => on.height(x + p! * b, y + q! * b)));
    // Standing it may lie a little in the hills, so that the big sign stays whole; marching it may not.
    return own + ((from > own ? 1 - column : clamp(1 - 6 * column)) * (from - own) * 2) / 3;
  };
  const put = (p: Pose, q: Slot, size: readonly number[], mark: Block["mark"], part: Block["part"] = [0, 0, 1, 1]): Block => {
    const [x, y] = [p.at[0] + (q.e * Math.cos(p.h) - q.r * Math.sin(p.h)) * b, p.at[1] - (q.e * Math.sin(p.h) + q.r * Math.cos(p.h)) * b];
    const block: Block = { of, x, y, z: level(x, y, p.column) + (size[2]! * b) / 2, h: p.h, L: size[0]! * b, W: size[1]! * b, H: size[2]! * b, side, mark, part };
    blocks.push(block);
    return block;
  };
  const own = n.element === "counter.horse" ? "slash" : "x";
  if (h.k.unknown) return put(now, { e: 0, r: 0 }, slab, own), { blocks, props };
  if (h.k.few || (h.k.foot ?? 0) + (h.k.horse ?? 0) < 1000) {
    const rides = own === "slash" || (h.k.horse ?? 0) > (h.k.foot ?? 0);
    return put(now, { e: 0, r: 0 }, [(rides ? HORSE[0] : 1) * small, (rides ? HORSE[1] : 1) * small, 0.9 * small], rides ? "slash" : "x"), { blocks, props };
  }

  /** Where a block of the army stands at a second, as it is counted then. */
  const stand = (kind: Kind, k: number, T: number, p: Pose): { x: number; y: number; h: number; e: number; r: number; w: number } => {
    const j = holds.findLastIndex((q) => q.t <= T);
    const [to, from] = [holds[j]!, holds[j - 1]];
    // The ranks close up a moment after the others have left.
    const w = from && k < from[kind] ? smooth((T - to.t - 0.35 * to.seconds) / Math.max(0.1, 0.65 * to.seconds)) : 1;
    const [a, c] = [w < 1 ? slot(kind, k, from!) : slot(kind, k, to), slot(kind, k, to)];
    const [e, r] = [a.e + (c.e - a.e) * w, a.r + (c.r - a.r) * w];
    let [x, y, hd] = [p.at[0] + (e * Math.cos(p.h) - r * Math.sin(p.h)) * b, p.at[1] - (e * Math.sin(p.h) + r * Math.cos(p.h)) * b, p.h];
    if (p.column > 0) {
      const [u, v] = [w < 1 ? rank(kind, k, from!, !!from!.k.elephants) : rank(kind, k, to, !!to.k.elephants), rank(kind, k, to, !!to.k.elephants)];
      const [back, across] = [u.s + (v.s - u.s) * w, u.r + (v.r - u.r) * w];
      const q = p.back(back * b);
      // Round a bend a block turns over more than its own length, not at the corner.
      const [f, g] = [p.back(Math.max(0, back - 1.5) * b), p.back((back + 1.5) * b)];
      if (Math.hypot(f.x - g.x, f.y - g.y) > 1) q.h = Math.atan2(-(f.y - g.y), f.x - g.x);
      const [cx, cy] = [q.x - across * b * Math.sin(q.h), q.y - across * b * Math.cos(q.h)];
      (x += (cx - x) * p.column), (y += (cy - y) * p.column);
      hd += Math.atan2(Math.sin(q.h - hd), Math.cos(q.h - hd)) * p.column;
    }
    return { x, y, h: hd, e, r, w };
  };

  // The one big sign lies over the foot as it stands: a block carries what is above it, so the sign never breaks up. In the column there is none.
  const part = (e: number, r: number, w: number): Block["part"] => {
    const [a, c] = [square((holds[i - 1] ?? h).foot), square(h.foot)];
    const [R, E] = [a[0] + (c[0] - a[0]) * w, a[1] + (c[1] - a[1]) * w];
    return [Math.min(1 - 1 / E, clamp((e / gap + E / 2 - 0.5) / E)), Math.min(1 - 1 / R, clamp((r / gap + R / 2 - 0.5) / R)), 1 / E, 1 / R];
  };
  for (const kind of ["foot", "horse"] as const) {
    const size = kind === "foot" ? [1, 1, 0.9] : [...HORSE, 0.95];
    for (let k = 0; k < h[kind]; k++) {
      const q = stand(kind, k, t, now);
      const sign = kind === "horse" ? "slash" : now.column < 0.15 ? "x" : "none";
      const block: Block = { of, x: q.x, y: q.y, z: 0, h: q.h, L: size[0]! * b, W: size[1]! * b, H: size[2]! * b, side, mark: sign, part: sign === "x" ? part(q.e, q.r, q.w) : [0, 0, 1, 1] };
      blocks.push(block);
      room(block, Math.max(4 * now.column * (1 - now.column), 4 * q.w * (1 - q.w)), () => (block.z = level(block.x, block.y, now.column) + block.H / 2));
    }
  }
  // Those the army has lost: at each number, the blocks counted before and no more.
  for (i = 1; i < holds.length && holds[i]!.t <= t; i++) {
    const [was, is] = [holds[i - 1]!, holds[i]!];
    const [p, d] = [pose(is.t), t - is.t];
    for (const kind of ["foot", "horse"] as const) {
      const size = kind === "foot" ? [1, 1, 0.9] : [...HORSE, 0.95];
      let k = is[kind];
      const go = (count: number, to?: Pair, stay = false) => {
        for (let c = 0; c < count; c++, k++) {
          if (!to && d > is.seconds) continue;
          // Whoever walks off does so at once; the lost fall behind one after another and sink where they fell.
          const later = to ? 0 : (0.6 * is.seconds * c) / count;
          const left = later ? Math.min(d, later) : 0;
          const at = left ? pose(is.t + left) : p;
          const q = stand(kind, k, is.t - 1e-6, at);
          let gone = to ? 0 : smooth((d - later) / (0.4 * is.seconds));
          if (to) {
            const w = smooth((d - (0.12 * c) / Math.max(1, count / 10)) / going_away);
            const wide = Math.max(2, Math.round(Math.sqrt(count)));
            const spot: Pair = [to[0] + ((c % wide) - (wide - 1) / 2) * gap * b * (kind === "horse" ? 1.7 : 1), to[1] - (Math.floor(c / wide) + (kind === "horse" ? -1.6 : 0)) * gap * b];
            const h = Math.atan2(-(spot[1] - q.y), spot[0] - q.x);
            (q.h += Math.atan2(Math.sin(h - q.h), Math.cos(h - q.h)) * smooth(d / 1.2)), (q.x += (spot[0] - q.x) * w), (q.y += (spot[1] - q.y) * w);
            if (!stay) gone = smooth((d - 0.75 * going_away) / (0.5 * going_away));
          }
          if (gone >= 0.99) continue;
          const [f, tall] = [1 - 0.5 * gone, size[2]! * b * (1 - gone)];
          blocks.push({ of, x: q.x, y: q.y, z: level(q.x, q.y, to ? 1 : at.column, on.height(at.at[0], at.at[1])) + tall / 2, h: q.h, L: size[0]! * b * f, W: size[1]! * b * f, H: tall, side, mark: kind === "horse" ? "slash" : "none", part: [0, 0, 1, 1] });
        }
      };
      for (const q of is.k.leave ?? []) go(blocksFor(q[kind]), place(q.to), q.stay);
      go(was[kind] - k);
    }
  }
  if (h.k.elephants) {
    const [L, W, T] = [2.3, 1.75, 1.6];
    const e = square(h.foot)[1];
    const f = { x: now.at[0] + Math.cos(now.h) * ((e / 2) * gap + 0.4 + L / 2) * b, y: now.at[1] - Math.sin(now.h) * ((e / 2) * gap + 0.4 + L / 2) * b };
    const q = now.back((L / 2) * b);
    const [x, y, hd] = [f.x + (q.x - f.x) * now.column, f.y + (q.y - f.y) * now.column, now.h + Math.atan2(Math.sin(q.h - now.h), Math.cos(q.h - now.h)) * now.column];
    const z = level(x, y, now.column) + (T * b) / 2;
    blocks.push({ of, x, y, z, h: hd, L: L * b, W: W * b, H: T * b, side, mark: "tusk", part: [0, 0, 1, 1] });
    const k = (L * b) / style.pieces["block.elephants"].block[0]!;
    for (const s of [-6, 6]) props.push({ kind: "tusk", x: x + (20 * Math.cos(hd) + s * Math.sin(hd)) * k, y: y - (20 * Math.sin(hd) - s * Math.cos(hd)) * k, z: z - 4 * k, h: hd, s: k });
  }
  return { blocks, props };
}
