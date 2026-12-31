/**
 * Who does what in a camp (index.ts): for every man his way from his place in the ranks to his work, to the fire, to his tent
 * and back into the ranks. Everything is counted from the camp's middle, east and north, in heights of a man, so it fits
 * however large the picture shows the men. Worked out once from where the men stand before and after.
 */
import type { Pair } from "../../scene/model.ts";
import type { Soldier, Work } from "../kit.ts";
import { type HaltNow, SMALL } from "./index.ts";

type Rand = (i: number, j?: number) => number;
const TAU = 2 * Math.PI;
/** Heights a second: how fast a man goes about his work. */
const PACE = 2.5;
/** How the palisade runs: as that of the camp sign (../camp/) and the soil in src/web/block-land.ts. */
const wave = (a: number) => 1 + 0.045 * Math.sin(a * 2 + 1.2) + 0.03 * Math.sin(a * 5 + 1);
export const FLAT = 1.12;
/** What a camp's size decides, in heights: half a gate, how far tents and arms lie from their fire and from each other, and how quick the morning is. */
const LARGE = { gate: 2.6, chief: 5.2, hut: 1, tent: 5, edge: -3, lane: 3.2, room: 5, fires: 4.6, apart: 2.9, arms: 3.9, post: 5, ride: [5.5, 2.4], quick: 1 } as const;
const LITTLE = { gate: 2.1, chief: 2.6, hut: 0.62, tent: 3.3, edge: -1.5, lane: 1.8, room: 2.7, fires: 2.9, apart: 1.9, arms: 2.7, post: 2.6, ride: [2.6, 1.3], quick: 0.6 } as const;

export interface Stay {
  t0: number;
  t1: number;
  at: Pair;
  /** What he looks at. */
  to: Pair;
  work: Work;
  armed: boolean;
  /** He is in his tent. */
  gone?: boolean;
}
interface Leg {
  t0: number;
  t1: number;
  p: Pair[];
  far: number[];
  work: Work;
  armed: boolean;
}
export interface Way {
  id: string;
  parts: (Stay | Leg)[];
}
export interface Tent {
  x: number;
  y: number;
  h: number;
  up: number;
  down: number;
  s: number;
}
export interface Fire {
  x: number;
  y: number;
  from: number;
  to: number;
}
/** A stretch of ditch and bank: dug from one second to another; and one stake, set at its second. */
export interface Dug {
  a: number;
  from: number;
  to: number;
}
/**
 * As many lamps as the renderer has (`lamps.most` in data/block-style.json). It lights the ground round the strongest fires; with
 * more fires than lamps their light would jump from one to another, so these stay the same, as far apart as can be.
 */
const LAMPS = 6;
function litOf(fires: readonly Fire[]): number[] {
  const lit = [0];
  const free = (i: number) => Math.min(...lit.map((j) => Math.hypot(fires[i]!.x - fires[j]!.x, fires[i]!.y - fires[j]!.y)));
  while (lit.length < Math.min(LAMPS, fires.length)) lit.push(fires.map((_, i) => i).reduce((a, b) => (free(b) > free(a) ? b : a)));
  return lit;
}
export interface Plan {
  ways: Way[];
  tents: Tent[];
  fires: Fire[];
  /** Which fires light the ground round them. */
  lit: number[];
  dug: Dug[];
  stakes: { a: number; at: number; j: number }[];
  /** Wood on the ground, from when to when. */
  logs: { x: number; y: number; h: number; from: number; to: number }[];
  /** Shields laid down, each by its man. */
  arms: { id: string; side: string; x: number; y: number; h: number; from: number; to: number }[];
  chief: { x: number; y: number; h: number; up: number; down: number };
}

const dist = (a: Pair, b: Pair) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A place on the palisade's line, `off` heights outside it. */
export const onRing = (a: number, off: number, R: number): Pair => [Math.cos(a) * (R * wave(a) + off), (Math.sin(a) * (R * wave(a) + off)) / FLAT];
const angleOf = ([x, y]: Pair) => Math.atan2(y * FLAT, x);
const outOf = (p: Pair, R: number) => Math.hypot(p[0], p[1] * FLAT) - R * wave(angleOf(p));
export const gateAngles = (gates: readonly number[]) => gates.map((g) => angleOf([Math.sin((g * Math.PI) / 180), Math.cos((g * Math.PI) / 180)]));

/** `span`: from when until when each man is free for the camp, where they do not all come and go at once. `dry`: whether he can stand there. `beasts`: what stands in the camp and is gone round. */
export interface Land {
  span?: ReadonlyMap<string, Pair>;
  dry?: (p: Pair) => boolean;
  beasts?: readonly Pair[];
}
export function planOf(now: HaltNow, before: readonly Soldier[], after: ReadonlyMap<string, Pair>, wood: readonly Pair[], rides: ReadonlySet<string>, H: Rand, { span, dry = () => true, beasts = [] }: Land = {}): Plan {
  const { from: F, done: D, sleep: S, wake: W, to: E, reach: R } = now;
  const gates = gateAngles(now.gates);
  /** The ditch is dug until then; then the stakes go in. */
  // Where they come one after another, half of them are there some seconds before.
  const come = span ? [...span.values()].map((q) => q[0]).sort((a, b) => a - b)[span.size >> 1]! : F;
  const dug = span ? Math.min(D - 3.5, Math.max(F + 0.62 * (D - F), come + 6.5)) : F + 0.62 * (D - F);
  const [little, night] = [R <= SMALL, now.night];
  const size = little ? LITTLE : LARGE;
  const open = Array.from({ length: 360 }, (_, i) => ((a) => gates.every((g) => Math.abs(wrap(a - g)) * R > size.gate) && dry(onRing(a, 1.5, R)))(((i + 0.5) * TAU) / 360 - Math.PI));
  /** Whether the line runs on for a while there: between two arms of a river nobody builds three stakes. */
  const runs = (a: number) => {
    const i = Math.floor(((((a + Math.PI) / TAU) % 1) + 1) % 1 * 360);
    let n = 0;
    for (const step of [1, -1]) for (let k = 1; k < 180 && open[(i + step * k + 360) % 360]; k++) n++;
    return n >= 25;
  };
  const free = (a: number, more = 0) => gates.every((g) => Math.abs(wrap(a - g)) * R > size.gate + more) && dry(onRing(a, 1.5, R)) && runs(a);
  const lanes = gates.map((g) => onRing(g, 0, R));
  const offLane = ([x, y]: Pair) => Math.min(...lanes.map(([gx, gy]) => {
    const l = Math.hypot(gx, gy);
    return x * gx + y * gy < 0 ? Math.hypot(x, y) : Math.abs(x * gy - y * gx) / l;
  }));

  // ---------- the camp: the commander's tent, the fires, the tents round them
  const [lx, ly] = [lanes[0]![0] / Math.hypot(...lanes[0]!), lanes[0]![1] / Math.hypot(...lanes[0]!)];
  // On the side of the way where fewer animals stand.
  const by = [1, -1].map((k): Pair => [k * ly * size.chief, -k * lx * size.chief]);
  const clear = (p: Pair) => Math.min(9, ...beasts.map((q) => dist(p, q)));
  const [cx, cy] = clear(by[1]!) > clear(by[0]!) ? by[1]! : by[0]!;
  const chief = { x: cx, y: cy, h: Math.atan2(-lx, -ly), up: now.built ? -1e6 : Math.max(F + 0.3 * (D - F), span ? come + 4 : 0), down: W + 5 * size.quick };
  const near = (r: number, n: number, turn: number): Pair[] => Array.from({ length: n }, (_, i): Pair => {
    const a = gates[0]! + turn + (TAU * i) / n;
    return [Math.cos(a) * r + (H(i, 41 + n) - 0.5) * 1.4, (Math.sin(a) * r) / FLAT + (H(i, 42 + n) - 0.5) * 1.4];
  });
  const all = little ? near(0.56 * R, Math.max(3, Math.round(R / 2)), Math.PI / Math.max(3, Math.round(R / 2))) : [...near(0.755 * R, 8, Math.PI / 8), ...near(0.4 * R, 4, Math.PI / 4)];
  const good = all.filter((p) => dist(p, [chief.x, chief.y]) > (little ? 2.6 : 6) && dry(p) && beasts.every((q) => dist(p, q) > 2));
  const hearths = good.length ? good : all.slice(0, 1);
  const fires: Fire[] = hearths.map(([x, y], i) => ({ x, y, from: now.built ? F - 1e6 : D - 3 + 5 * H(i, 43), to: W + 1 + 3 * size.quick * H(i, 44) }));
  const spots: { p: Pair; h: number; of: number; s: number }[] = [];
  hearths.forEach((f, of) => {
    const turn = 6.28 * H(of, 45);
    for (let i = 0; i < 8; i++) {
      const a = turn + (TAU * i) / 8 + (H(of * 9 + i, 46) - 0.5) * 0.3;
      const r = size.tent + 0.7 * H(of * 9 + i, 47);
      const p: Pair = [f[0] + Math.cos(a) * r, f[1] + Math.sin(a) * r];
      if (outOf(p, R) > size.edge || offLane(p) < size.lane || dist(p, [chief.x, chief.y]) < size.room || !dry(p)) continue;
      if (hearths.some((q, j) => j !== of && dist(p, q) < size.fires) || spots.some((q) => dist(p, q.p) < size.apart) || beasts.some((q) => dist(p, q) < 1.3)) continue;
      // Its mouth looks towards the fire.
      spots.push({ p, h: -a + (H(of * 9 + i, 48) - 0.5) * 0.5, of, s: size.hut * (0.9 + 0.25 * H(of * 9 + i, 49)) });
    }
  });
  // A small camp has little room round its fires: more tents stand where there is some, the more the better the place.
  if (little)
    for (let i = 0; i < 90 && spots.length < R; i++) {
      const [r, a] = [R * Math.sqrt((i + 0.5) / 90), i * 2.4 + 6.28 * H(1, 50)];
      const p: Pair = [Math.cos(a) * r, (Math.sin(a) * r) / FLAT];
      if (outOf(p, R) > size.edge || offLane(p) < 1.5 || dist(p, [chief.x, chief.y]) < size.room || !dry(p) || hearths.some((q) => dist(p, q) < 2.5) || spots.some((q) => dist(p, q.p) < size.apart) || beasts.some((q) => dist(p, q) < 1.3)) continue;
      const of = hearths.map((q, j) => ({ j, l: dist(p, q) })).sort((m, n) => m.l - n.l)[0]!.j;
      spots.push({ p, h: Math.atan2(p[1] - hearths[of]![1], hearths[of]![0] - p[0]) + (H(i, 48) - 0.5) * 0.5, of, s: size.hut * (0.9 + 0.25 * H(i, 49)) });
    }

  /** A way that goes round tents, and through a gate where the palisade already stands. */
  const route = (a: Pair, b: Pair, t: number, tents: boolean): Pair[] => {
    const via: Pair[] = [];
    if (now.palisade && t > dug && outOf(a, R) > 0 !== outOf(b, R) > 0) {
      const g = gates.map((q) => ({ q, l: dist(a, onRing(q, 0, R)) + dist(b, onRing(q, 0, R)) })).sort((p, q) => p.l - q.l)[0]!.q;
      const legs = [onRing(g, 2.5, R), onRing(g, -2.5, R)];
      via.push(...(outOf(a, R) > 0 ? legs : legs.reverse()));
    }
    const out: Pair[] = [a];
    for (const to of [...via, b]) {
      const p = out.at(-1)!;
      const l = dist(p, to);
      if (tents && l > 1) {
        const [ux, uy] = [(to[0] - p[0]) / l, (to[1] - p[1]) / l];
        const round = [...spots.map((q) => ({ p: q.p, r: little ? 1.2 : 1.9 })), { p: [chief.x, chief.y] as Pair, r: little ? 2.1 : 3.6 }].flatMap(({ p: q, r }) => {
          const s = (q[0] - p[0]) * ux + (q[1] - p[1]) * uy;
          const off = (q[0] - p[0]) * uy - (q[1] - p[1]) * ux;
          if (s < 1 || s > l - 1 || Math.abs(off) >= r) return [];
          const k = off > 0 ? off - r : off + r;
          return [{ s, at: [p[0] + ux * s + uy * k, p[1] + uy * s - ux * k] as Pair }];
        });
        // Two tents side by side: who goes round one goes round both.
        round.sort((m, n) => m.s - n.s).forEach((q, i, all) => (i && q.s - all[i - 1]!.s < 1.2 ? 0 : out.push(q.at)));
      }
      out.push(to);
    }
    return out;
  };
  /** Writes one man's day down. */
  const writer = (id: string, at: Pair, [since, until]: Pair) => {
    const parts: Way["parts"] = [];
    let [t, here] = [since, at];
    const w = {
      now: () => t,
      here: () => here,
      stay(until: number, to: Pair, work: Work, armed: boolean, gone = false) {
        if (until > t) parts.push({ t0: t, t1: until, at: here, to, work, armed, ...(gone ? { gone } : {}) }), (t = until);
        return w;
      },
      go(to: Pair, work: Work, armed: boolean, pace = PACE, straight = false) {
        const p = straight ? [here, to] : route(here, to, t, t > dug - 2 && t < W + 5);
        const far = p.map(() => 0);
        for (let i = 1; i < p.length; i++) far[i] = far[i - 1]! + dist(p[i - 1]!, p[i]!);
        const l = far.at(-1)!;
        // Whoever is still out when the time runs short hurries.
        const quick = !rides.has(id) && t + l / pace > until - 5 ? Math.min(4.6, Math.max(pace, l / Math.max(0.5, until - 5 - t))) : pace;
        if (l > 1e-3) parts.push({ t0: t, t1: t + l / quick, p, far, work, armed }), (t += l / quick);
        here = to;
        return w;
      },
      /** Back to his place in the ranks before the army stands ready; who has far to go steps out. */
      home(to: Pair, face: Pair) {
        const p = route(here, to, t, t < W + 5);
        const l = p.reduce((n, q, i) => (i ? n + dist(p[i - 1]!, q) : 0), 0);
        w.go(to, "stand", true, Math.min(4.6, Math.max(PACE, l / Math.max(1, until - 0.6 - t))));
        return w.stay(Infinity, face, "stand", true);
      },
      done: (): Way => ({ id, parts }),
    };
    return w;
  };

  // ---------- who does what
  const every = before.map((q, i) => ({ q, i, at: [q.x, q.y] as Pair }));
  const men = every.filter((m) => !rides.has(m.q.id));
  const role = (i: number) => ((v) => (v < 0.08 ? "guard" : v < (now.palisade ? 0.5 : 0.08) ? "dig" : v < (now.palisade ? 0.68 : 0.4) || !spots.length ? "wood" : "tent"))(H(i, 51));
  const room = hearths.map(() => Math.ceil((1.08 * men.length) / hearths.length));
  const home = new Map<number, { of: number; seat: number }>();
  for (const m of [...men].sort((a, b) => H(a.i, 52) - H(b.i, 52))) {
    const of = hearths.map((h, j) => ({ j, d: dist(h, m.at) })).filter((h) => room[h.j]! > 0).sort((a, b) => a.d - b.d)[0]!.j;
    home.set(m.i, { of, seat: Math.ceil((1.08 * men.length) / hearths.length) - room[of]! });
    room[of]!--;
  }
  // Two who would both have a shorter way change fires, so that nobody crosses the whole camp for his.
  const long = (m: (typeof men)[number], of: number) => dist(hearths[of]!, m.at) ** 2;
  for (let round = 0, better = true; better && round < 6; round++) {
    better = false;
    for (const [n, a] of men.entries())
      for (const b of men.slice(n + 1)) {
        const [p, q] = [home.get(a.i)!, home.get(b.i)!];
        if (p.of === q.of || long(a, q.of) + long(b, p.of) > long(a, p.of) + long(b, q.of) - 0.01) continue;
        home.set(a.i, q).set(b.i, p);
        better = true;
      }
  }
  const seatOf = (m: { i: number }): Pair => {
    const { of, seat } = home.get(m.i)!;
    const [ring, k, n] = seat < 11 ? [1.75, seat, 11] : seat < 27 ? [2.7, seat - 11, 16] : [3.55, seat - 27, 20];
    const a = 6.28 * H(of, 53) + (TAU * (k + 0.35 * (H(m.i, 54) - 0.5))) / n;
    const at: Pair = [hearths[of]![0] + ring * Math.cos(a), hearths[of]![1] + ring * Math.sin(a)];
    return dry(at) ? at : hearths[of]!;
  };
  const armsOf = (m: { i: number }): Pair => {
    const { of, seat } = home.get(m.i)!;
    // In heaps of seven, here and there round the fire.
    const [heap, k] = [Math.floor(seat / 7), seat % 7];
    const a = 6.28 * H(of, 55) + 1.25 * heap + 0.5 * H(of * 7 + heap, 56);
    const r = size.arms + 0.9 * H(of * 7 + heap, 57);
    const [b, l] = [k * 1.05 + 6 * H(heap, of), k ? 0.36 + 0.1 * H(m.i, 58) : 0];
    const at: Pair = [hearths[of]![0] + r * Math.cos(a), hearths[of]![1] + r * Math.sin(a)];
    // Well inside the palisade.
    const inside = Math.min(1, 1 - (outOf(at, R) - size.edge) / R);
    return [at[0] * inside + l * Math.cos(b), at[1] * inside + l * Math.sin(b)];
  };
  /** Places shared out along the line by where each man comes from. */
  const share = (l: typeof men, more: number) => {
    const n = Math.max(1, l.length);
    const open = Array.from({ length: 720 }, (_, i) => -Math.PI + ((i + 0.5) * TAU) / 720).filter((a) => free(a, more));
    return new Map([...l].sort((a, b) => angleOf(a.at) - angleOf(b.at)).map((m, k) => [m.i, open[Math.floor(((k + 0.5) * open.length) / n)]!]));
  };
  const of = Map.groupBy(men, (m) => role(m.i));
  const slots = share(of.get("dig") ?? [], 0.6);
  const posts = share(of.get("guard") ?? [], 1.5);
  const teams = new Map<number, number>();
  {
    // To the tent nearest to him that has the fewest men yet.
    const has = spots.map(() => 0);
    for (const m of of.get("tent") ?? []) {
      const k = spots.map((q, j) => ({ j, v: has[j]! * 9 + dist(q.p, m.at) })).sort((a, b) => a.v - b.v)[0]!.j;
      teams.set(m.i, k);
      has[k]!++;
    }
  }
  const raised = spots.map(() => 0);
  const logs: Plan["logs"] = [];
  const arms: Plan["arms"] = [];
  const works: Dug[] = [];
  const ways = every.map((m): Way => {
    const { q, i, at } = m;
    const [c, s] = [Math.cos(q.h), -Math.sin(q.h)];
    const own: Pair = span?.get(q.id) ?? [F, E];
    const ends = own[1];
    const w = writer(q.id, at, own);
    // Whose unit marches off later has more time.
    const more = Math.max(0, own[1] - E);
    w.stay(own[0] + 0.2 + 2.6 * size.quick * H(i, 56), [at[0] + 9 * c, at[1] + 9 * s], "stand", true);
    const what = role(i);
    const back = after.get(q.id) ?? at;
    const face: Pair = [back[0] + 9 * c, back[1] + 9 * s];
    if (rides.has(q.id)) {
      // The horse ride to and fro before the camp, on the side from which they came to it.
      const mid = angleOf(at);
      const own = (((i * 7) % 12) / 12 - 0.5) * 1.5;
      /** He turns back while there is time to be in his place at an easy pace. */
      const early = () => {
        const p = route(w.here(), back, w.now(), true);
        return w.now() < Math.min(W + 2 + more, ends - 1 - p.reduce((n, q, i) => (i ? n + dist(p[i - 1]!, q) : 0), 0) / 3);
      };
      for (let k = 0; early(); k++) {
        const goal = mid + own + (k % 2 ? -0.75 : 0.75);
        const [a0, far] = [angleOf(w.here()), size.ride[0] + size.ride[1] * (i % 3)];
        const n = Math.max(1, Math.round(Math.abs(wrap(goal - a0)) / 0.18));
        for (let j = 1; j <= n && early(); j++) {
          const to = onRing(a0 + (wrap(goal - a0) * j) / n, far, R);
          if (!dry(to)) break;
          w.go(to, "stand", true, 1.9);
        }
        w.stay(w.now() + 1 + 3 * H(i, 60 + k), onRing(goal, 60, R), "stand", true);
      }
      return w.home(back, face).done();
    }
    if (what === "guard") {
      const a = posts.get(i)!;
      // First out in the open, looking away from the camp; before the stakes close the line, over the bank to his post inside it.
      if (!now.built && w.now() < dug - 3) w.go(onRing(a, size.post, R), "stand", true).stay(dug - 2.5 + 2 * H(i, 57), onRing(a, 60, R), "stand", true);
      let b = a;
      w.go(onRing(b, now.palisade ? -1.15 : 2, R), "stand", true, 2, !now.built && w.now() < dug + 1);
      for (let k = 0; w.now() < W + 1 + more; k++) {
        w.stay(w.now() + 1.6 + 2.5 * H(i, 60 + k), onRing(b, 60, R), "stand", true);
        const next = a + (((k % 2 ? -1 : 1) * (1.5 + 2.5 * H(i, 70 + k))) / R) * (k % 2 ? 0.2 : 1);
        if (free(next, 0.4)) w.go(onRing((b = next), now.palisade ? -1.15 : 2, R), "stand", true, 1.1);
      }
      return w.home(back, face).done();
    }
    const seat = seatOf(m);
    const fire = hearths[home.get(i)!.of]!;
    const lay = armsOf(m);
    w.go(lay, "stand", true).stay(w.now() + 0.5, fire, "bend", true);
    const laid = w.now();
    if (now.built) {
      // The camp stands: there is nothing to build.
    } else if (what === "dig") {
      const a = slots.get(i)!;
      if (w.now() + dist(w.here(), onRing(a, 1.1, R)) / PACE < dug - 1) {
        w.go(onRing(a, 1.1, R), "stand", false);
        const began = w.now();
        w.stay(dug + 0.6 * H(i, 58), onRing(a, -3, R), "dig", false);
        works.push({ a, from: began, to: dug });
        // Over the bank before the first stake stands.
        w.go(onRing(a, -0.95, R), "stand", false, 2, true);
      } else w.go(onRing(a, -0.95, R), "stand", false);
      // Who came too late for the ditch goes straight to the stakes.
      w.stay(D - 1 + 2.5 * H(i, 59), onRing(a, 5, R), "hammer", false);
    } else if (what === "wood") {
      const mine = [...wood].sort((a, b) => Math.abs(wrap(angleOf(a) - angleOf(at))) - Math.abs(wrap(angleOf(b) - angleOf(at))))[H(i, 60) < 0.7 ? 0 : wood.length - 1]!;
      for (let k = 0; k < 6; k++) {
        const tree: Pair = [mine[0] + (H(i, 61 + k) - 0.5) * 9, mine[1] + (H(i, 71 + k) - 0.5) * 6];
        const a = angleOf(mine) + (H(i, 81 + k) - 0.5) * 1.5;
        const drop = now.palisade ? onRing(a, -2 - 0.8 * H(i, 91 + k), R) : seat;
        // Home before the stakes close the line, or not at all.
        const last = now.palisade ? dug : D + 1;
        if (w.now() + (dist(w.here(), tree) + dist(tree, drop)) / PACE + 1.5 > last) break;
        w.go(tree, "stand", false).stay(w.now() + 1.2 + H(i, 101 + k), mine, "hammer", false).go(drop, "carry", false, 2.2).stay(w.now() + 0.4, [2 * drop[0], 2 * drop[1]], "bend", false);
        logs.push({ x: drop[0], y: drop[1], h: 6.28 * H(i, 111 + k), from: w.now() - 0.2, to: dug + (D - dug) * H(i, 121 + k) });
      }
      if (now.palisade) {
        const a = angleOf(w.here());
        if (free(a, 1) && outOf(w.here(), R) > -4) w.go(onRing(a, -1.7, R), "stand", false).stay(D - 2 + 2 * H(i, 62), onRing(a, 5, R), "bend", false);
      }
    } else {
      const k = teams.get(i)!;
      const { p } = spots[k]!;
      const a = 6.28 * H(i, 63);
      w.go([p[0] + 1.75 * Math.cos(a), p[1] + 1.75 * Math.sin(a)], "stand", false);
      raised[k] = Math.max(raised[k]!, w.now());
      w.stay(Math.max(w.now() + 3, F + 0.45 * (D - F) + 0.35 * (D - F) * H(k, 64)), p, "pull", false);
    }
    // The evening: to the fire. Most sleep in the tents, some sit all night.
    w.go(seat, "stand", false, 2.1);
    // A longer time in the camp is not spent sitting: now and then each gets up, fetches wood, mends a tent, looks over the bank or visits another fire.
    const ready = night ? S : W + more;
    /** So long before that nobody starts anything new: his way there and back takes that long. */
    const last = little ? 12 : 30;
    if (ready - w.now() > last)
      for (let k = 0; w.now() < ready - last; k++) {
        const dice = H(i, 140 + 3 * k);
        const pace = 1.7 + 0.6 * H(i, 141 + 3 * k);
        w.stay(w.now() + 2 + 6 * H(i, 142 + 3 * k), fire, "sit", false);
        if (w.now() > ready - last + 3) break;
        const a = angleOf(seat) + (H(i, 143 + 3 * k) - 0.5) * 1.6;
        const tent = spots.length ? spots[Math.floor(H(i, 144 + 3 * k) * spots.length)]!.p : seat;
        const by = onRing(a, -1.6, R);
        if (dice < 0.3 && dry(by)) w.go(by, "stand", false, pace).stay(w.now() + 0.8, onRing(a, 5, R), "bend", false).go([fire[0] + 0.62 * (seat[0] - fire[0]), fire[1] + 0.62 * (seat[1] - fire[1])], "carry", false, 1.8).stay(w.now() + 0.7, fire, "bend", false);
        else if (dice < 0.55) {
          const b = 6.28 * H(i, 145 + 3 * k);
          w.go([tent[0] + 1.5 * Math.cos(b), tent[1] + 1.5 * Math.sin(b)], "stand", false, pace).stay(w.now() + 2 + 2 * H(i, 146 + 3 * k), tent, H(i, 147 + 3 * k) < 0.5 ? "pull" : "hammer", false);
        } else if (dice < 0.75 && free(a, 0.6)) w.go(by, "stand", false, pace).stay(w.now() + 2 + 3 * H(i, 146 + 3 * k), onRing(a, 60, R), "stand", false);
        else {
          const other = hearths[Math.floor(H(i, 148 + 3 * k) * hearths.length)]!;
          const b = 6.28 * H(i, 149 + 3 * k);
          w.go([other[0] + 2.9 * Math.cos(b), other[1] + 2.9 * Math.sin(b)], "stand", false, pace).stay(w.now() + 2 + 3 * H(i, 146 + 3 * k), other, "stand", false);
        }
        w.go(seat, "stand", false, pace);
      }
    const lie = spots.map((q, j) => ({ q, j })).filter((x) => x.q.of === home.get(i)!.of);
    // Whoever has far to go to his place gets up first.
    const up = Math.min(W + 0.6 * more + 2.2 * size.quick * H(i, 65), ends - 2.5 - (dist(seat, lay) + 1.3 * dist(lay, back)) / 3);
    if (night && H(i, 66) < 0.62 && lie.length) {
      const { p } = lie[Math.floor(H(i, 67) * lie.length)]!.q;
      const l = dist(p, fire);
      const mouth: Pair = [p[0] + (1.5 * (fire[0] - p[0])) / l, p[1] + (1.5 * (fire[1] - p[1])) / l];
      w.stay(Math.max(w.now() + 0.8, S + 3 * H(i, 68)), fire, "sit", false).go(mouth, "stand", false, 1.6).stay(Math.max(w.now() + 0.6, up), p, "stand", false, true);
    } else w.stay(Math.max(w.now(), up), fire, "sit", false);
    w.go(lay, "stand", false);
    const taken = w.stay(w.now() + 0.4, fire, "bend", false).now();
    arms.push({ id: q.id, side: q.side, x: lay[0], y: lay[1], h: 6.28 * H(i, 69), from: laid, to: taken });
    return w.home(back, face).done();
  });

  // ---------- what their work leaves
  const tents = spots.map((q, k): Tent => ({ x: q.p[0], y: q.p[1], h: q.h, s: q.s, up: now.built ? -1e6 : (raised[k] || F + 0.55 * (D - F)) + 0.4, down: W + (3.2 + 2.2 * H(k, 72)) * size.quick }));
  const steps = Math.round((TAU * R) / 0.7);
  // Every stretch is the work of the man nearest to it, a little later the farther he stands.
  const line = Array.from({ length: steps }, (_, j) => ((j + 0.5) / steps) * TAU - Math.PI).filter((a) => free(a));
  const ditch = now.built ? (now.palisade ? line.map((a): Dug => ({ a, from: -1e6, to: -1e6 + 1 })) : []) : works.length ? Array.from({ length: steps }, (_, j): Dug => {
    const a = ((j + 0.5) / steps) * TAU - Math.PI;
    const best = works.reduce((p, q) => (Math.abs(wrap(q.a - a)) < Math.abs(wrap(p.a - a)) ? q : p));
    return { a, from: Math.min(best.to - 1.5, best.from + 1.5 * Math.abs(wrap(best.a - a)) * R), to: best.to };
  }).filter((q) => free(q.a)) : [];
  const many = Math.round((TAU * R) / 0.62);
  const stakes = now.palisade ? Array.from({ length: many }, (_, j) => ({ a: (j / many) * TAU - Math.PI, j, at: now.built ? -1e6 : dug + 1.4 * size.quick + (D - dug - 1.6 * size.quick) * (0.15 + 0.85 * H(j, 73)) })).filter((q) => free(q.a)) : [];
  return { ways, tents, fires, lit: litOf(fires), dug: ditch, stakes, logs, arms, chief };
}

export interface Seen {
  x: number;
  y: number;
  h: number;
  /** Heights he has gone, and heights a second. */
  walked: number;
  pace: number;
  work: Work;
  /** How much he is at his work, 0 to 1. */
  busy: number;
  armed: boolean;
  there: number;
  carries: boolean;
  back?: true;
}
const isLeg = (q: Stay | Leg): q is Leg => "p" in q;
/** So long before and after a second his way is looked at: he starts, stops and turns gently. */
const SOFT = 0.32;
const ease = (u: number) => ((c) => c * c * (3 - 2 * c))(Math.max(0, Math.min(1, u)));

/** Where a man is at a second and what he does; `back`: he stands in his ranks again. */
export function seenAt(w: Way, t: number): Seen {
  const last = w.parts.at(-1)!;
  const place = (T: number): { at: Pair; walked: number; part: Stay | Leg; look: Pair } => {
    let walked = 0;
    for (const q of w.parts) {
      if (T >= q.t1) {
        if (isLeg(q)) walked += q.far.at(-1)!;
        continue;
      }
      if (!isLeg(q)) return { at: q.at, walked, part: q, look: [q.to[0] - q.at[0], q.to[1] - q.at[1]] };
      const s = ((Math.max(T, q.t0) - q.t0) / (q.t1 - q.t0)) * q.far.at(-1)!;
      let i = 1;
      while (i < q.far.length - 1 && q.far[i]! < s) i++;
      const [a, b] = [q.p[i - 1]!, q.p[i]!];
      const u = (s - q.far[i - 1]!) / (q.far[i]! - q.far[i - 1]! || 1);
      return { at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], walked: walked + s, part: q, look: [b[0] - a[0], b[1] - a[1]] };
    }
    throw new Error("a way without an end");
  };
  if (t > last.t0 + SOFT && !isLeg(last)) return { x: last.at[0], y: last.at[1], h: 0, walked: place(t).walked, pace: 0, work: "stand", busy: 0, armed: true, there: 1, carries: false, back: true };
  const here = place(t);
  let [x, y, lx, ly, walked] = [0, 0, 0, 0, 0];
  const N = 7;
  const ends: number[] = [];
  for (let i = 0; i < N; i++) {
    const q = place(Math.max(w.parts[0]!.t0, t + SOFT * ((2 * i) / (N - 1) - 1)));
    (x += q.at[0] / N), (y += q.at[1] / N), (walked += q.walked / N);
    if (!i || i === N - 1) ends.push(q.walked);
    const l = Math.hypot(...q.look) || 1;
    (lx += q.look[0] / l), (ly += q.look[1] / l);
  }
  const { part } = here;
  const still = !isLeg(part);
  return {
    x, y, h: Math.atan2(-ly, lx), walked, pace: (ends[1]! - ends[0]!) / (2 * SOFT), work: part.work, armed: part.armed,
    busy: still ? ease((t - part.t0) / 0.5) * ease((part.t1 - t) / 0.5) : 0,
    there: still && part.gone ? Math.max(1 - ease((t - part.t0) / 0.5), 1 - ease((part.t1 - t) / 0.5)) : 1,
    carries: !still && part.work === "carry",
  };
}

/** How far round its middle no tree stands, in heights of a man. */
export const haltClears = (reach: number): [number, number][] => {
  const out: [number, number][] = [];
  const r = reach + 5;
  for (let x = -r; x <= r; x += 4) for (let y = -r; y <= r; y += 4) if (Math.hypot(x, y * FLAT) <= r) out.push([x, y]);
  return out;
};
