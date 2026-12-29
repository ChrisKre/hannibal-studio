/**
 * How an army goes and camps in the order "column" (#649, decided 29 Dec 2026): one line on the way, unit behind unit with a
 * gap between them. Riders go ahead of the banner, then horse, foot, pack animals, foot, and horse last: a mix of what Livy
 * (21.34) and Polybius (3.79) tell of single marches of Hannibal's. A camp has a street along the way; its units stand in rows
 * on both sides and leave and fill it one after another. The mix, and how many units, files and pack animals there are, is a
 * guess.
 * All lengths are shares of the picture's width. How a man walks through it by the second stands in host.ts.
 */
import style from "../../data/block-style.json" with { type: "json" };
import type { Pair } from "./model.ts";
import type { Room } from "./placing.ts";

/** Foot, horse, the elephant that is a sign for all of them, and pack animals. */
export type Kind = "f" | "h" | "e" | "p";
export interface Place {
  kind: Kind;
  /** How far behind the banner, how far to the left of the middle of the way. */
  back: number;
  lane: number;
  unit: number;
  row: number;
  file: number;
}
/** A place in a camp, and the way there: `turn`, on the street, and `row`, where he turns into his own file. */
export interface Quarter {
  kind: Kind;
  x: number;
  y: number;
  /** As the place in the column. */
  back: number;
  lane: number;
  /** Both from (x, y). */
  turn: Pair;
  row: Pair;
}

const g = style.campaign.men.gap;
/** The longest a column gets: a larger army goes broader, so that it is short against its march. */
const LONG = 0.1;
const GAP = 1.6 * g;
const EACH = { f: [g, 1.15 * g], h: [1.5 * g, 2.1 * g], p: [1.5 * g, 2.1 * g] } as const;
const R = (i: number, j: number) => {
  const q = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453;
  return q - Math.floor(q);
};

/** How many pack animals go with so many men of the picture: none with a small body. */
export const packOf = (men: number) => (men < 40 ? 0 : Math.min(14, Math.floor(men / 14)));

/** The one elephant that is a sign for all of them: right behind the banner, in camp and on the way. */
export const ELEPHANT: Quarter = { kind: "e", x: 0, y: -0.014, back: 0.024, lane: 0, turn: [0, 0.014], row: [0, 0.007] };

/** The order of march from its head to its end. */
export function march(foot: number, horse: number, pack: number, elephant: boolean): Place[] {
  const lay = (files: number): Place[] => {
    const out: Place[] = [];
    let [back, unit] = [0, 0];
    const put = (kind: "f" | "h" | "p", n: number, wide: number) => {
      if (n <= 0) return;
      const [dx, dy] = EACH[kind];
      for (let i = 0; i < n; i++) {
        const [row, file] = [Math.floor(i / wide), i % wide];
        const own = Math.min(wide, n - row * wide);
        const k = out.length;
        out.push({ kind, back: back + (row + (R(k, 6) - 0.5) * 0.25) * dy, lane: (file - (own - 1) / 2 + (R(k, 7) - 0.5) * 0.25) * dx, unit, row, file: file - (own - 1) / 2 });
      }
      back += Math.ceil(n / wide) * dy + GAP;
      unit++;
    };
    const split = (kind: "f" | "h", n: number, size: number, wide: number) => {
      const all = Math.ceil(n / size);
      for (let i = 0; i < all; i++) put(kind, Math.floor(((i + 1) * n) / all) - Math.floor((i * n) / all), wide);
    };
    const rides = Math.max(2, Math.round(0.6 * files));
    const ahead = horse >= 12 && foot ? 4 : 0;
    back = -0.045;
    put("h", ahead, 2);
    back = 0.012;
    if (elephant) (out.push({ kind: "e", back: ELEPHANT.back, lane: 0, unit: unit++, row: 0, file: 0 }), (back = 0.044));
    const van = foot ? Math.ceil((horse - ahead) / 2) : horse;
    split("h", van, rides * 3, rides);
    const units = Math.ceil(foot / (files * 5));
    const first = Math.round((foot * Math.ceil(units / 2)) / Math.max(1, units));
    split("f", first, files * 5, files);
    put("p", pack, Math.max(2, Math.round(files / 3)));
    split("f", foot - first, files * 5, files);
    split("h", horse - ahead - van, rides * 3, rides);
    return out;
  };
  let out: Place[] = [];
  for (let files = foot + horse < 12 ? 2 : 4; files <= 10; files++) {
    out = lay(files);
    if (Math.max(...out.map((p) => p.back)) <= LONG) return out;
  }
  const deep = Math.max(...out.map((p) => p.back)) / LONG;
  return out.map((p) => (p.back > 0 ? { ...p, back: p.back / deep } : p));
}

const turned = (h: number) => {
  const [c, s] = [Math.cos(h), Math.sin(h)];
  return (a: number, b: number): Pair => [a * c - b * s, a * s + b * c];
};
/** Where the land round a gate is dry, felt once in small squares: a camp asks for it many times. `dry`: how much of it. */
function lakes(reach: number, free: Room): { at: (p: Pair) => boolean; dry: number } {
  const step = 0.007;
  const n = Math.ceil(reach / step);
  const all = new Uint8Array((2 * n + 1) ** 2);
  let dry = 0;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (free(i * step, j * step)) dry += all[(j + n) * (2 * n + 1) + i + n] = 1;
  const at = ([x, y]: Pair) => {
    const [i, j] = [Math.round(x / step), Math.round(y / step)];
    return Math.abs(i) <= n && Math.abs(j) <= n && all[(j + n) * (2 * n + 1) + i + n] === 1;
  };
  return { at, dry: dry * step * step };
}

/** The width and height of the banner over its spot, where nobody stands behind the cloth. */
const hidden = (x: number, y: number) => Math.abs(x) < 0.04 && y > 0.004 && y < 0.14;

/**
 * The camp of a column that comes or goes in direction `h` (counter-clockwise from east): it lies behind the banner along the
 * way, and is turned where that brings it closer together on tight land. Each unit takes the next free plot; null where there is no room for all near its gate.
 */
export function quarters(places: readonly Place[], h: number, close: number, free: Room, reached: (p: Pair) => boolean): Quarter[] | null {
  const units = [...Map.groupBy(places.filter((p) => p.kind !== "e"), (p) => p.unit).values()];
  const each = (kind: Kind): Pair => (kind === "f" ? [1.1 * g * close, 1.2 * g * close] : [1.55 * g * close, 1.95 * g * close]);
  const size = units.map((u): Pair => {
    const [dx, dy] = each(u[0]!.kind);
    return [(2 * Math.max(...u.map((p) => p.file)) + 1) * dx, (Math.max(...u.map((p) => p.row)) + 1) * dy];
  });
  const [wide, deep] = [Math.max(...size.map((q) => q[0])) + 1.8 * g * close, Math.max(...size.map((q) => q[1])) + 2.2 * g * close];
  const street = units.length > 1 ? 0.007 * close : 0;
  const cols = Math.min(3, Math.max(1, Math.round(Math.sqrt((units.length * deep) / wide) / 2)));
  // The head of the column stands at the gate and beside the street, so that it is on the way at once; rows are lanes too.
  const plots: Pair[] = [];
  const rows = Math.ceil(units.length / (units.length > 1 ? 2 * cols : 1));
  if (units.length === 1) for (let r = 0; r < rows; r++) plots.push([-0.012 - r * deep, 0]);
  else for (let r = 0; r < rows; r++) for (let k = 0; k < 2 * cols; k++) plots.push([-0.012 - r * deep, (k % 2 ? 1 : -1) * (street + wide * ((k >> 1) + 0.5))]);
  // How far its last man is from the gate in open land: a camp much longer than that is none, and its last would march alone.
  const open = 0.012 + Math.ceil(units.length / (units.length > 1 ? 2 * cols : 1)) * deep + (units.length > 1 ? street + cols * wide : wide / 2);
  let best: { all: Quarter[]; cost: number } | null = null;
  /** Lays the units out in their turn; `next` gives a unit its plots to try, the best first. */
  const lay = (by: number, next: (size: Pair) => Iterable<Pair>, taken: (at: Pair, size: Pair) => void = () => {}): boolean => {
    const to = turned(h + by);
    const out = new Map<Place, Quarter>();
    for (const [n, u] of units.entries()) {
      const [dx, dy] = each(u[0]!.kind);
      let found = false;
      for (const [a, b] of next(size[n]!)) {
        const men = u.map((p, i) => to(a - 1.4 * g * close - p.row * dy, b + (p.file + (R(i + 50 * p.unit, 8) - 0.5) * 0.25) * dx));
        if (!men.every((q) => free(...q) && !hidden(...q)) || !reached(to(a, b)) || !reached(men.at(-1)!)) continue;
        found = true;
        taken([a, b], size[n]!);
        u.forEach((p, i) => {
          const [x, y] = men[i]!;
          const [turn, row] = [to(a + 0.4 * p.lane, p.lane), to(a + 0.4 * p.lane, b + p.file * dx)];
          out.set(p, { kind: p.kind, x, y, back: p.back, lane: p.lane, turn: [turn[0] - x, turn[1] - y], row: [row[0] - x, row[1] - y] });
        });
        break;
      }
      if (!found) return false;
    }
    const far = Math.max(...[...out.values()].map((q) => Math.hypot(q.x, q.y)));
    const cost = far + 0.02 * Math.abs(by);
    // It begins at its gate; a camp behind a lake or a mountain is not this one's place.
    if (far > Math.max(1.8 * open, 0.08) || (out.size && Math.min(...[...out.values()].map((q) => Math.hypot(q.x, q.y))) > 0.05)) return false;
    if (!best || cost < best.cost) best = { all: places.map((p) => out.get(p) ?? ELEPHANT), cost };
    return true;
  };
  // In open land every unit takes the next plot of the plan.
  for (const by of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) {
    let k = 0;
    const plan = function* (): Generator<Pair> {
      while (k < units.length && k < plots.length) yield plots[k++]!;
    };
    if (lay(by, plan)) return best!.all;
  }
  // Between lakes and hills each takes the nearest plot to the gate where it has room, still on one side of the street.
  const land = lakes(open * 1.8, free);
  if (land.dry < 1.3 * units.length * wide * deep) return null;
  for (const by of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const to = turned(h + by);
    const spots: Pair[] = [];
    const [da, db] = [deep / 4, wide / 5];
    for (let a = -0.012; a > -1.6 * open; a -= da) for (let b = street; b < 1.6 * open; b += db) spots.push([a, b], [a, -b]);
    spots.sort((p, q) => Math.abs(p[1]) - p[0] - Math.abs(q[1]) + q[0] || p[1] - q[1]);
    const used: { at: Pair; size: Pair }[] = [];
    const next = function* ([w, d]: Pair): Generator<Pair> {
      const [W, D] = [w + 1.8 * g * close, d + 2.2 * g * close];
      for (const [a, side] of spots) {
        const b = side + Math.sign(side || 1) * (units.length > 1 ? W / 2 : 0);
        if (used.some((q) => Math.abs(q.at[1] - b) < (q.size[0] + W) / 2 && a > q.at[0] - q.size[1] && q.at[0] > a - D)) continue;
        if ([[0, 0], [0, 1], [1, 0], [1, 1], [0.5, 0.5]].every(([u, v]) => land.at(to(a - 1.4 * g * close - u! * d, b + (v! - 0.5) * w)))) yield [a, b];
      }
    };
    lay(by, next, (at, [w, d]) => used.push({ at, size: [w + 1.8 * g * close, d + 2.2 * g * close] }));
  }
  return (best as { all: Quarter[] } | null)?.all ?? null;
}
