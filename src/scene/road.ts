/**
 * TRIAL (29 Dec 2026): an army that goes as armies went. One column on the road, unit behind unit with a gap between them:
 * riders ahead, horse, foot, pack animals in the middle, foot, horse last. Every man walks in the steps of the man before
 * him, at one pace. At a halt the units come in one after another, turn off the camp's street and stand in their place; when
 * they set off, the first unit goes first and the others wait. Nobody drifts: a man only ever walks along his own way.
 */
import style from "../../data/block-style.json" with { type: "json" };
import type { Footing } from "./block-ground.ts";
import { type Course, crowdOf, goneAt, clockAt, type Leg, legsOf, pointAt, type Walker } from "./host.ts";
import { ease, type Group, type Mark, type Pair, type Pos, type Scene } from "./model.ts";

const S = style.campaign.men;
const g = S.gap;
const R = (i: number, j: number) => { const q = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453; return q - Math.floor(q); };
/** A calm walk, in widths of the picture a second: about one and a half times a man's height. */
const WALK = 0.013;

/** One man in the order of march: how far behind the banner, how far beside the middle of the road, his unit and his place in it. */
interface Place { id: number; horse: boolean; pack: boolean; back: number; lane: number; unit: number; row: number; file: number; rows: number; files: number }

function order(foot: number[], horse: number[]): Place[] {
  const out: Place[] = [];
  const files = foot.length > 280 ? 6 : foot.length > 120 ? 5 : 4;
  let back = -0.045, unit = 0;
  const put = (ids: number[], kind: "f" | "h" | "p", wide: number) => {
    if (!ids.length) return;
    const [dx, dy] = kind === "f" ? [g * 1.0, g * 1.15] : [g * 1.5, g * 2.1];
    const rows = Math.ceil(ids.length / wide);
    ids.forEach((id, i) => {
      const [row, file] = [Math.floor(i / wide), i % wide];
      const n = Math.min(wide, ids.length - row * wide);
      out.push({ id, horse: kind !== "f", pack: kind === "p", back: back + row * dy + (R(id, 6) - 0.5) * 0.25 * dy, lane: (file - (n - 1) / 2) * dx + (R(id, 7) - 0.5) * 0.25 * dx, unit, row, file, rows, files: wide });
    });
    back += rows * dy + 1.6 * g;
    unit++;
  };
  // A few riders ahead of the banner, the rest in the van and at the rear.
  const ahead = horse.splice(0, Math.min(4, horse.length));
  put(ahead, "h", 2);
  back = 0.012;
  const rear = horse.splice(Math.ceil(horse.length / 2));
  for (let i = 0; i < horse.length; i += 9) put(horse.slice(i, i + 9), "h", 3);
  const size = files * 5;
  const units = Array.from({ length: Math.ceil(foot.length / size) }, (_, i) => foot.slice(i * size, (i + 1) * size));
  const mid = Math.ceil(units.length / 2);
  units.slice(0, mid).forEach((u) => put(u, "f", files));
  put(Array.from({ length: 14 }, (_, i) => -10 - i), "p", 2);
  units.slice(mid).forEach((u) => put(u, "f", files));
  for (let i = 0; i < rear.length; i += 9) put(rear.slice(i, i + 9), "h", 3);
  return out;
}

/** A man's way through a camp: from the road (the gate) down the street, along the row of his unit, to his place. In shares of the width: ahead, to the left. */
type Local = [number, number];
/** `free`: may a man stand there. A unit takes the next cell of the camp where all its men can. */
function camp(list: Place[], cols: number, free: (p: Local) => boolean): Map<number, Local[]> | null {
  const out = new Map<number, Local[]>();
  const units = [...Map.groupBy(list, (p) => p.unit).values()];
  const [street, cell, deep] = [0.008, 7.2 * g, 8.4 * g];
  const cells: Local[] = [];
  for (let r = 0; r < 14; r++) for (let k = 0; k < 2 * cols; k++) cells.push([-0.012 - r * deep, (k % 2 ? 1 : -1) * (street + cell * (cols - 1 - (k >> 1) + 0.5))]);
  for (const u of units) {
    const per = u[0]!.pack ? 4 : u[0]!.files;
    const [dx, dy] = u[0]!.horse ? [1.55 * g, 1.95 * g] : [1.08 * g, 1.2 * g];
    for (;;) {
      const c = cells.shift();
      if (!c) return null;
      const spots = u.map((_, i): Local => [c[0] - 1.6 * g - Math.floor(i / per) * dy, c[1] + ((i % per) - (Math.min(per, u.length - Math.floor(i / per) * per) - 1) / 2) * dx + (R(u[i]!.id, 8) - 0.5) * 0.3 * g]);
      if (!spots.every(free) || !free([c[0], 0])) continue;
      u.forEach((p, i) => out.set(p.id, [[0, p.lane], [c[0] + 0.5 * p.lane, p.lane], [c[0] + 0.5 * p.lane, spots[i]![1]], spots[i]!]));
      break;
    }
  }
  return out;
}
interface Way { p: Pair[]; s: number[] }
const wayOf = (p: Pair[]): Way => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1])); return { p, s }; };
const on = (w: Way, d: number): Pair => {
  if (d <= 0) return w.p[0]!;
  for (let i = 1; i < w.p.length; i++) if (d <= w.s[i]!) { const u = (d - w.s[i - 1]!) / Math.max(1e-9, w.s[i]! - w.s[i - 1]!); return [w.p[i - 1]![0] + (w.p[i]![0] - w.p[i - 1]![0]) * u, w.p[i - 1]![1] + (w.p[i]![1] - w.p[i - 1]![1]) * u]; }
  return w.p.at(-1)!;
};

interface Road { from: number; to: number; legs: { leg: Leg; v: number; tp: number; lead: number; into: Map<number, Way>; out: Map<number, Way>; leave: Map<number, number> }[]; stand: Map<number, Pair>; list: Place[] }
const kept = new WeakMap<Scene, Map<string, { on: Footing; parts: Road[] }>>();

function build(s: Scene, group: Group, c: Course, wideAt: (t: number) => number, place: (p: Pos) => Pair, ground: Footing): Road[] {
  const out: Road[] = [];
  const crowd = crowdOf(s, group.id, place, S.per);
  for (let i = 0; i < c.at.length; i++) {
    if (!c.at[i]) continue;
    let j = i;
    const cut = (k: number) => c.cuts.some((t) => t > k * c.step && t <= (k + 1) * c.step);
    while (c.at[j + 1] && !cut(j)) j++;
    const from = i ? i * c.step : -Infinity;
    const T = Math.max(0, i * c.step) + 0.01;
    const ids = Array.from({ length: crowd.many.f + crowd.many.h }, (_, k) => k).filter((k) => { const q = crowd.since(k, T); return q && q.until > T; });
    const list = order(ids.filter((k) => crowd.kindOf(k) === "f"), ids.filter((k) => crowd.kindOf(k) === "h"));
    const legs = legsOf(c, i, j, wideAt);
    const wide = legs[0]?.wide ?? wideAt(T);
    /** The camp at a halt, narrower where the land is narrow. */
    const at = (spot: Pair, h: number): Map<number, Pair[]> => {
      // The camp lies along the way he came by; where the land has no room there, it is turned.
      let turn = 0;
      const world = ([a, b]: Local): Pair => [spot[0] + (a * Math.cos(h + turn) - b * Math.sin(h + turn)) * wide, spot[1] + (a * Math.sin(h + turn) + b * Math.cos(h + turn)) * wide];
      const free = (q: Local) => ground.shore(...world(q)) > 0.004 * wide;
      let found: Map<number, Local[]> | null = null;
      for (const cols of [3, 2]) for (const by of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) if (!found) (turn = by), (found = camp(list, cols, free));
      if (!found) (turn = 0), (found = camp(list, 3, () => true)!);
      return new Map([...found].map(([id, l]) => [id, l.map(world)] as const));
    };
    const part: Road = { from, to: (j + 1) * c.step, legs: [], stand: new Map(), list };
    let now = at(c.at[i]!, legs[0] ? pointAt(legs[0], 0.04 * legs[0].s.at(-1)!).h : 0);
    for (const [id, l] of now) part.stand.set(id, l.at(-1)!);
    for (const leg of legs) {
      const end = leg.s.at(-1)!;
      const into = new Map([...now].map(([id, l]) => [id, wayOf([...l].reverse())]));
      now = at(leg.p.at(-1)!, pointAt(leg, end).h);
      // Each turns off the road where his row lies: nobody walks to the gate and back again.
      const lanes = new Map(list.map((p) => [p.id, p.lane]));
      const leave = new Map([...now].map(([id, l]) => [id, Math.min(0.5 * end, Math.hypot(l[1]![0] - l[0]![0], l[1]![1] - l[0]![1]))]));
      const next = new Map([...now].map(([id, l]) => {
        const q = pointAt(leg, end - leave.get(id)!), k = lanes.get(id)! * wide;
        return [id, wayOf([[q.x - Math.sin(q.h) * k, q.y + Math.cos(q.h) * k], l[2]!, l[3]!])];
      }));
      // The pace of the head in full march; when it halts, those behind keep to it until they are in.
      const v = Math.max(leg.v, 0.4 * WALK * wide);
      let tp = 0;
      const all = leg.clock.at(-1)!;
      for (let w = 0; w < all; w += 0.1) if ((goneAt(leg, w + 0.1) - goneAt(leg, w)) / 0.1 >= 0.85 * v) tp = w + 0.1;
      // Nobody can be on the road before he has come from his place to it.
      const need = Math.max(0, ...list.filter((p) => p.back > 0).map((p) => into.get(p.id)!.s.at(-1)! - p.back * wide));
      const lead = Math.max(0, need - v * Math.max(0, leg.t0 - Math.max(0, from) - 1));
      part.legs.push({ leg, v, tp, lead, into, out: next, leave });
    }
    out.push(part);
    i = j;
  }
  return out;
}

export function roadWalkers(s: Scene, n: Mark, t: number, wide: number, ground: Footing, group: Group, course: Course, wideAt: (t: number) => number, place: (p: Pos) => Pair): Walker[] {
  let all = kept.get(s);
  if (!all) kept.set(s, (all = new Map()));
  let h = all.get(group.id);
  if (h?.on !== ground) all.set(group.id, (h = { on: ground, parts: build(s, group, course, wideAt, place, ground) }));
  const part = h.parts.findLast((q) => q.from <= t) ?? h.parts[0];
  if (!part) return [];
  const spot = (p: Place, T: number): Pair => {
    let was = part.stand.get(p.id)!;
    if (p.back < 0 && part.legs.length) {
      // The riders ahead stand and go on the road before the army, also where it halts.
      const { leg } = part.legs.findLast((q) => T >= q.leg.t0) ?? part.legs[0]!;
      const end = leg.s.at(-1)!;
      const r = goneAt(leg, Math.max(0, clockAt(leg, T, course.step))) - p.back * leg.wide;
      const q = pointAt(leg, Math.min(end, r));
      const more = Math.max(0, r - end);
      return [q.x + Math.cos(q.h) * more - Math.sin(q.h) * p.lane * leg.wide, q.y + Math.sin(q.h) * more + Math.cos(q.h) * p.lane * leg.wide];
    }
    for (const { leg, v, tp, lead, into, out, leave } of part.legs) {
      const w = clockAt(leg, T, course.step);
      // The first units are on the road when the banner sets off.
      const head = w < 0 ? v * w : w <= tp ? goneAt(leg, w) : goneAt(leg, tp) + v * (w - tp);
      const [a, b, end] = [into.get(p.id)!, out.get(p.id)!, leg.s.at(-1)!];
      const d = head - p.back * leg.wide - lead + a.s.at(-1)!;
      if (d <= 0) return was;
      if (d < a.s.at(-1)!) return on(a, d);
      const r = d - a.s.at(-1)!;
      const off = end - leave.get(p.id)!;
      if (r < off) { const q = pointAt(leg, r); return [q.x - Math.sin(q.h) * p.lane * leg.wide, q.y + Math.cos(q.h) * p.lane * leg.wide]; }
      was = on(b, r - off);
    }
    return was;
  };
  const dry = ([x, y]: Pair): Pair => {
    const [need, e] = [0.003 * wide, 0.004 * wide];
    for (let k = 0; k < 8; k++) {
      const d = need - ground.shore(x, y);
      if (d <= 0) break;
      const [gx, gy] = [ground.shore(x + e, y) - ground.shore(x - e, y), ground.shore(x, y + e) - ground.shore(x, y - e)];
      const l = Math.hypot(gx, gy);
      if (l < 1e-6) break;
      (x += (gx / l) * d), (y += (gy / l) * d);
    }
    return [x, y];
  };
  return part.list.map((p): Walker => {
    const near = [-0.5, -0.25, 0, 0.25, 0.5].map((d) => dry(spot(p, Math.min(part.to - 1e-3, Math.max(part.from, t + d)))));
    const [x, y] = [near.reduce((q, r) => q + r[0], 0) / 5, near.reduce((q, r) => q + r[1], 0) / 5];
    const [a, b] = [near[0]!, near[4]!];
    const v = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const go = ease(v / (0.006 * wide));
    let look = Math.PI / 2;
    const way = v > 0 ? -Math.atan2(b[1] - a[1], b[0] - a[0]) : look;
    look += Math.atan2(Math.sin(way - look), Math.cos(way - look)) * go;
    return { id: p.pack ? 5000 - p.id : p.id, horse: p.horse, x, y, h: look, go, low: 0, shown: n.alpha };
  });
}
