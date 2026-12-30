/** A rampart as raised ground: how high a place on it lies, how a unit stands on it, and the pieces it is drawn from. */
import type { Footing } from "../../scene/block-ground.ts";
import type { Pair } from "../../scene/model.ts";
import { COLOURS } from "../../scene/settings.ts";
import { ease, type Part, type Stand } from "../kit.ts";
import type { Course, RampartNow } from "./index.ts";

/**
 * Its section, in the units the blocks of troops are counted in (a block of foot is 14.4 long and 13 high): half the crest,
 * the slopes outside and inside, how high it is, the ditch, over how much of its length an end runs out, how high the stakes are.
 */
export const BANK = { crest: 16, outer: 9, inner: 15, high: 19, berm: 1, ditch: 13, end: 16, stakes: 13 };
/** Two ranks stand on it: how far each is from the crest's middle, outwards; from how far away a unit begins to spread along it. */
const RANKS = [6.4, -8.2] as const;
const REACH = [12, 75] as const;
/** Over how much of its length the bank rises while it grows. */
const RISING = 60;
const [EARTH, SOD, PATH, DITCH, WOOD, POST, LINE] = ["#57452e", "#4b4329", "#66543a", "#241c14", "#7a5533", "#54391f", "#c3b48a"];

interface Near {
  /** Metres along the line, and beside it: more than 0 outside, where the ditch is. */
  s: number;
  off: number;
  /** The nearest point of the line. */
  at: Pair;
}
/** The nearest place on a line, if one lies within `reach` metres. */
function nearest({ at, step }: Course, x: number, y: number, reach: number): Near | null {
  let [best, k] = [reach + step, -1];
  for (let i = 0; i < at.length; ) {
    const d = Math.hypot(at[i]![0] - x, at[i]![1] - y);
    if (d < best) [best, k] = [d, i];
    // A point n steps on lies at most n steps nearer.
    i += Math.max(1, Math.floor((d - best) / step));
  }
  if (k < 0) return null;
  let out: Near | null = null;
  let least = reach;
  for (const i of [k - 1, k]) {
    const [a, b] = [at[i], at[i + 1]];
    if (!a || !b) continue;
    const [dx, dy] = [(b[0] - a[0]) / step, (b[1] - a[1]) / step];
    const u = Math.min(step, Math.max(0, (x - a[0]) * dx + (y - a[1]) * dy));
    const p: Pair = [a[0] + dx * u, a[1] + dy * u];
    const d = Math.hypot(x - p[0], y - p[1]);
    if (d <= least) (least = d), (out = { s: i * step + u, off: (x - p[0]) * dy - (y - p[1]) * dx < 0 ? -d : d, at: p });
  }
  return out;
}
/** A place `s` metres along the line, with the direction it runs in; past an end it goes straight on. */
function on({ at, step, length }: Course, s: number): { p: Pair; d: Pair } {
  const i = Math.min(at.length - 2, Math.max(0, Math.floor(s / step)));
  const [a, b] = [at[i]!, at[i + 1]!];
  // The direction turns evenly from slice to slice, or a rank would break at every joint.
  const way = (j: number): Pair => {
    const [p, q] = [at[Math.max(0, j - 1)]!, at[Math.min(at.length - 1, j + 1)]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  const u = s / step - i;
  const [v, w, k] = [way(i), way(i + 1), Math.min(1, Math.max(0, u))];
  const d: Pair = [v[0] + (w[0] - v[0]) * k, v[1] + (w[1] - v[1]) * k];
  const l = Math.hypot(...d) || 1;
  return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], d: [d[0] / l, d[1] / l] };
}

/** The land under its crest at each point of its line, evened out, so that the bank runs smoothly over bumps. Kept for the ground it was read from. */
const lands = new WeakMap<Footing, WeakMap<Course, Float32Array>>();
function landOf(bare: Footing, c: Course): Float32Array {
  let of = lands.get(bare);
  if (!of) lands.set(bare, (of = new WeakMap()));
  let z = of.get(c);
  if (!z) {
    const raw = c.at.map((p) => bare.height(...p));
    const EVEN = 4;
    z = Float32Array.from(raw, (_, i) => {
      let [sum, all] = [0, 0];
      for (let j = Math.max(0, i - EVEN); j <= Math.min(raw.length - 1, i + EVEN); j++) {
        const w = EVEN + 1 - Math.abs(j - i);
        sum += w * raw[j]!;
        all += w;
      }
      return sum / all;
    });
    of.set(c, z);
  }
  return z;
}

/** How much of the bank stands at a place of its line, 0 to 1: it grows, runs out at its ends and gaps, and leaves water open. `k`: metres of one of its units. */
function stands(r: RampartNow, s: number, k: number, shore: number): number {
  const end = BANK.end * k;
  let c = ease(Math.min(s, r.course.length - s) / end) * ease(shore / (10 * k));
  if (r.built < 1) c *= ease((r.built * (r.course.length + RISING * k) - s) / (RISING * k));
  for (const g of r.gaps) if (g.open && s > g.from && s < g.to) c *= 1 - g.open * ease(Math.min(s - g.from, g.to - s) / end);
  return c;
}
/** Its section: 1 on the crest, 0 where its slopes end. */
const section = (q: number) => Math.max(0, 1 - Math.max(0, q > 0 ? (q - BANK.crest) / BANK.outer : (-q - BANK.crest) / BANK.inner));

/** The ground with these ramparts on it. `u`: metres of one unit of the troops' pieces in this picture. Without any it is the same ground. */
export function raisedOn(bare: Footing, list: readonly RampartNow[], u: number): Footing {
  if (!list.length) return bare;
  return {
    ...bare,
    bare,
    height(x, y) {
      let z = bare.height(x, y);
      for (const r of list) {
        const k = u * r.size;
        const n = nearest(r.course, x, y, (BANK.crest + BANK.inner) * k);
        const part = n && section(n.off / k);
        if (!part) continue;
        const c = stands(r, n.s, k, bare.shore(...n.at));
        // The crest is level across; its slopes run down to the land as it lies there.
        if (c <= 0) continue;
        const land = landOf(bare, r.course);
        const i = Math.min(land.length - 2, Math.floor(n.s / r.course.step));
        const under = land[i]! + (land[i + 1]! - land[i]!) * (n.s / r.course.step - i);
        z += Math.max(0, under + BANK.high * k * c - z) * part * Math.min(1, 4 * c);
      }
      return z;
    },
  };
}

/** How a unit stands on a rampart: how far it has spread along it, 0 to 1, and the place and heading of each file and rank there. */
export interface Manning {
  spread: number;
  place(file: number, rank: number, files: number, gap: number): { x: number; y: number; h: number };
}
/** The rampart a unit has come to, if any: near its crest the unit draws out into two ranks that look outwards. */
export function manning(bare: Footing, list: readonly RampartNow[], u: number, x: number, y: number): Manning | null {
  let best: Manning | null = null;
  for (const r of list) {
    const k = u * r.size;
    const n = nearest(r.course, x, y, REACH[1] * k);
    if (!n) continue;
    const spread = ease((REACH[1] - Math.abs(n.off) / k) / (REACH[1] - REACH[0])) * stands(r, n.s, k, bare.shore(...n.at));
    if (spread <= (best?.spread ?? 0.001)) continue;
    best = {
      spread,
      place(file, rank, files, gap) {
        // The whole line fits between its ends where it can. Whoever looks outwards has the line's course to his left.
        const half = Math.min(((files + 1) / 2) * gap, r.course.length / 2);
        const s = Math.min(r.course.length - half, Math.max(half, n.s)) + ((files - 1) / 2 - file) * gap;
        const { p, d } = on(r.course, s);
        const q = RANKS[rank]! * k;
        return { x: p[0] + d[1] * q, y: p[1] - d[0] * q, h: Math.atan2(d[0], d[1]) };
      },
    };
  }
  return best;
}

/** The places a rampart covers, for woods that keep clear of it. */
export function rampartPlaces({ course }: Pick<RampartNow, "course">, u: number): Pair[] {
  const out: Pair[] = [];
  for (let s = 0; s <= course.length; s += 60) {
    const { p, d } = on(course, s);
    for (let q = -(BANK.crest + BANK.inner) * u; q <= (BANK.crest + BANK.outer + BANK.ditch) * u; q += 60) out.push([p[0] + d[1] * q, p[1] - d[0] * q]);
  }
  return out;
}

/** Draws it, slice by slice, from the heights troops stand on: `height` is the ground with the rampart on it. */
export const standRampart: Stand<RampartNow> = (out, r, { H, mpu, size = 1, unit = 1, height, shore = () => Infinity, i: id }) => {
  const k = mpu * size * unit * r.size;
  const { course } = r;
  const n = course.at.length - 1;
  const put = (shape: Part["shape"], x: number, y: number, z: number, h: number, L: number, tall: number, W: number, colour: string, shade: number, up?: Part["up"]) =>
    out.parts.push({ shape, x, y, z, h, ...(up ? { up } : {}), L, H: tall, W, colour, shade });
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * course.step;
    // From one point of the line to the next: neighbours share their points, so their tops meet.
    const [from, to] = [on(course, i * course.step), on(course, (i + 1) * course.step)];
    const slice = (q: number) => {
      const [a, b] = [from, to].map(({ p, d }): Pair => [p[0] + d[1] * q * k, p[1] - d[0] * q * k]) as [Pair, Pair];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const d: Pair = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      const [za, zb] = [height(...a), height(...b)];
      const g = (zb - za) / long;
      const l = Math.hypot(g, 1);
      return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Pair, z: (za + zb) / 2, h: Math.atan2(-d[1], d[0]), L: 1.06 * long * l, up: [(-g * d[0]) / l, 1 / l, (g * d[1]) / l] as [number, number, number] };
    };
    const mid = slice(0);
    const c = stands(r, s, k, shore(...mid.m));
    const gap = r.gaps.find((g) => g.trace && g.open > 0.01 && s > g.from && s < g.to);
    // Dashes: every other few slices, so that they stay where they are when the camera comes nearer.
    if (gap && i % 6 < 3 && shore(...mid.m) > 0) put("box", ...mid.m, mid.z + 0.4 * k, mid.h, mid.L, 0.8 * k, 4 * k * gap.open, LINE, 1, mid.up);
    if (c < 0.04) continue;
    // Every other slice lies a hair lower, so that two never fight for one place.
    const z = mid.z - (i % 2) * 0.12 * k;
    const rise = BANK.high * k * c;
    const tone = 0.92 + 0.16 * H(i, 60 + id);
    // Half of what stands lies below the ground: the land falls away beside it.
    put("box", ...mid.m, z - 0.75 * rise, mid.h, mid.L, 1.5 * rise, 2 * BANK.crest * k, PATH, tone, mid.up);
    for (const [q, wide, colour] of [[BANK.crest, BANK.outer, EARTH], [-BANK.crest, BANK.inner, SOD]] as const) {
      const p = slice(q);
      put("tent", ...p.m, z - 0.1 * k - 1.5 * rise, p.h, p.L, 1.5 * rise, 3 * wide * k, colour, tone, mid.up);
    }
    const edge = slice(BANK.crest - 1.5);
    const stakes = BANK.stakes * k * ease(2 * c - 1);
    if (stakes > 0) {
      put("box", ...edge.m, z + 0.4 * stakes, edge.h, edge.L, 0.8 * stakes, 1.8 * k, WOOD, 0.8 + 0.4 * H(i, 61 + id), mid.up);
      put("stake", ...edge.m, z + 0.5 * stakes, 0, 4 * k, stakes, 4 * k, POST, 0.9 + 0.4 * H(i, 62 + id));
    }
    const q = BANK.crest + BANK.outer + BANK.berm + BANK.ditch / 2;
    const ditch = slice(q);
    // Where the river runs under its foot it needs no ditch.
    if (shore(...slice(q + BANK.ditch / 2).m) > 0) put("box", ...ditch.m, ditch.z + 0.2 * k, ditch.h, ditch.L, 1.2 * k, BANK.ditch * k * Math.min(1, 1.5 * c), DITCH, 1, ditch.up);
  }
  for (const s of r.forts) {
    const { p, d } = on(course, s);
    const c = ease(3 * stands(r, s, k, shore(...p)) - 2);
    if (c <= 0) continue;
    const h = Math.atan2(-d[1], d[0]);
    // A timber tower over the bank, with a roof on its platform.
    const [z, w] = [height(...p), 46 * k];
    put("box", ...p, z + (12 * c - 12) * k, h, w, (24 * c + 24) * k, w, WOOD, 0.95);
    put("box", ...p, z + 25 * c * k, h, 1.14 * w, 4 * k, 1.14 * w, POST, 1.2);
    put("tent", ...p, z + 27 * c * k, h, 0.74 * w, 14 * k * c, 0.74 * w, COLOURS[r.side]!.top, 0.8);
  }
};
