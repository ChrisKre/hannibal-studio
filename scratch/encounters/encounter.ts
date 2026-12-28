/**
 * Trial (workshop "How troops move and clash", 28 December 2026): one order for an encounter, the battle's steps follow.
 * The order says who meets whom, from which side, when they touch, who breaks when. Paces, pushes, waves, who steps back
 * and where the line gives are worked out from the kinds of troops and the version number.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type Battle, type BattleStep, type BattleUnit, LENGTH as L } from "./battle.ts";
import { H } from "./blocks.ts";
import type { Pair, Pos } from "./model.ts";

type From = "front" | "left" | "right" | "rear";
export interface Meet { units: string[]; on: string[]; from?: From; /** Second of the first touch. */ contact: number }
export interface End { units: string[]; at: number; how: "flee" | "withdraw"; winner?: "stand" | "follow" }
export interface Encounter {
  id: string; version: number; from: number; until: number; at: Pos; ahead: number;
  units: BattleUnit[];
  /** Structures: who mans which place of it, and from when. */
  man?: { units: string[]; at: Pair[]; from: number }[];
  meet: Meet[]; ends?: End[];
  /** Blocks that fall, as a share; the usual ones if not said. */
  losses?: Record<string, number>;
  assume: string;
}
const rides = (u: BattleUnit) => /horse|numidians/.test(u.piece ?? "");
const span = (u: BattleUnit) => u.files * (rides(u) ? 1.25 : 1) * L;
const deep = (u: BattleUnit) => Math.ceil(u.blocks / u.files) * 1.12 * L;
const rad = (d: number) => (d * Math.PI) / 180;
/** Degrees clockwise from ahead, as a unit vector [right, ahead]. */
const way = (deg: number): Pair => [Math.sin(rad(deg)), Math.cos(rad(deg))];

export function compile(e: Encounter, beat: string): { battle: Battle; problems: string[] } {
  const problems: string[] = [];
  const r = (k: number, lo = 0, hi = 1) => lo + (hi - lo) * H(e.version * 37 + k, e.version + 5);
  const by = new Map(e.units.map((u) => [u.id, u]));
  const pos = new Map(e.units.map((u) => [u.id, u.at as Pair]));
  const steps: { t: number; s: Record<string, unknown> }[] = [];
  const put = (t: number, s: Record<string, unknown>) => steps.push({ t, s });
  const brk = (id: string) => e.ends?.find((x) => x.units.includes(id));
  const fought = new Set<string>();
  let k = 0;
  for (const q of e.man ?? []) q.units.forEach((id, i) => { put(q.from + r(++k, 0, 1), { units: [id], do: "march", to: [q.at[i]], facing: by.get(id)!.facing ?? 0 }); pos.set(id, q.at[i]!); });
  for (const m of e.meet) {
    const horse = m.units.some((u) => rides(by.get(u)!));
    const foes = m.on.map((u) => by.get(u)!);
    const both = horse && foes.some(rides);
    // How far, and so when to set off: the story fixes the touch, never the pace.
    const legs = m.units.map((id, i) => {
      const u = by.get(id)!, f = foes[Math.min(i, foes.length - 1)]!;
      const [a, b] = [pos.get(id)!, pos.get(f.id)!];
      const h = f.facing ?? 0;
      const side = m.from === "left" ? h - 90 : m.from === "right" ? h + 90 : m.from === "rear" ? h + 180 : h;
      const out = m.from === "left" || m.from === "right" ? span(f) / 2 : m.from === "rear" ? deep(f) : 0;
      const to: Pair = [b[0] + way(side)[0] * out, b[1] + way(side)[1] * out];
      return (Math.hypot(a[0] - to[0], a[1] - to[1]) * (m.from && m.from !== "front" ? 1.12 : 1)) / (both ? 2 : 1);
    });
    // The next meeting starts from where this one took place.
    m.units.forEach((id, i) => {
      const f = foes[Math.min(i, foes.length - 1)]!, b = pos.get(f.id)!;
      const w = way((f.facing ?? 0) + (m.from === "left" ? -90 : m.from === "right" ? 90 : m.from === "rear" ? 180 : 0));
      const o = !m.from || m.from === "front" ? 0.5 * L : m.from === "rear" ? deep(f) : span(f) / 2;
      if (e.meet.filter((x) => x.units.includes(id)).length > 1) pos.set(id, [b[0] + w[0] * o, b[1] + w[1] * o]);
    });
    const pace = horse ? tempo.horse.charge : tempo.walk;
    const need = Math.max(...legs) / (pace * L) + 1;
    // Several units do not arrive like one: which one is first differs.
    m.units.forEach((id, i) => {
      const go = m.contact - legs[i]! / (pace * L) - 1 + (i ? r(++k, 0, 1.6) : 0);
      if (go < e.from) problems.push(`${id} needs ${need.toFixed(0)} s to reach ${m.on.join(", ")}: it cannot be there at ${m.contact} s`);
      put(Math.max(e.from + 0.1, go), { units: [id], do: "attack", on: [m.on[Math.min(i, m.on.length - 1)]], pace: horse ? "charge" : "walk", ...(m.from && m.from !== "front" ? { side: m.from } : {}) });
      if (both) put(Math.max(e.from + 0.1, go), { units: [m.on[Math.min(i, m.on.length - 1)]], do: "attack", on: [id], pace: "charge" });
    });
    const stop = Math.min(e.until, ...[...m.units, ...m.on].map((u) => brk(u)?.at ?? e.until));
    const hold = stop - m.contact;
    const touch: Pair[] = [[m.contact, stop]];
    // Horse does not stand in the line: it rides off, gathers and strikes again.
    if (horse && hold > 11) {
      const lap = both ? 8 : 9.5;
      for (let t = m.contact + r(++k, 4.5, 6); t + lap < stop - 1; t += lap + r(++k, 3.5, 6)) {
        const back = t + lap * (both ? 0.55 : 0.6) + (both ? 2.6 : 4.2);
        touch[touch.length - 1]![1] = t, touch.push([back, stop]);
        const all = both ? [...m.units, ...m.on] : m.units;
        for (const id of all) {
          const u = by.get(id)!;
          const f = foes[Math.min(Math.max(0, m.units.indexOf(id)), foes.length - 1)]!;
          const [o, p] = [pos.get(id)!, pos.get(f.id)!];
          const mate = pos.get(m.units.includes(id) ? f.id : m.units[Math.min(m.on.indexOf(id), m.units.length - 1)]!)!;
          const b: Pair = both ? [(o[0] + mate[0]) / 2, (o[1] + mate[1]) / 2] : p;
          const ours = m.units.includes(id);
          const h = (f.facing ?? 0) + (m.from === "left" ? -90 : m.from === "right" ? 90 : m.from === "rear" ? 180 : 0) + (ours ? 0 : 180) + r(++k, -28, 28);
          const far = (both ? 5.5 : 8.5) * L + (m.from && m.from !== "front" ? span(f) / 2 : 0);
          const s = t + (ours ? 0 : r(++k, 0.3, 1.4));
          put(s, { units: [id], do: "march", to: [[Math.round(b[0] + way(h)[0] * far), Math.round(b[1] + way(h)[1] * far)]], pace: "charge", facing: h + 180 });
          put(s + lap * (both ? 0.55 : 0.6), { units: [id], do: "attack", on: ours ? [f.id] : [m.units[Math.min(m.on.indexOf(id), m.units.length - 1)]], pace: "charge", ...(ours && m.from && m.from !== "front" ? { side: m.from } : {}) });
          void u;
        }
      }
    }
    // Foot: the line goes to and fro, each stretch its own length and strength.
    if (!horse && hold > 6 && (!m.from || m.from === "front"))
      for (const id of m.on) {
        if (fought.has(id)) continue;
        const loses = !!brk(id);
        const wins = m.units.some((u) => brk(u));
        for (let t = m.contact + r(++k, 2.5, 6), sign = r(++k) < 0.5 ? -1 : 1; t < stop - 4; sign = -sign) {
          const d = Math.min(r(++k, 5, 10), stop - t);
          put(t, { units: [id], do: "give", lengths: +(sign * r(++k, 0.7, 2) + (loses ? 0.55 : wins ? -0.55 : 0)).toFixed(2), until: t + d });
          t += d + r(++k, 0, 2.5);
        }
      }
    // Who falls, in bouts, each at another place of the front.
    for (const id of [...m.units, ...m.on]) {
      if (fought.has(id)) continue;
      fought.add(id);
      const share = e.losses?.[id] ?? (brk(id) ? 0.42 : 0.16);
      const end = Math.min(e.until - 1, brk(id)?.at ?? stop);
      let left = Math.round(by.get(id)!.blocks * share);
      // Only while they are at each other; horse's own touches, foot's in bouts of about nine seconds.
      const mine = horse && (both || m.units.includes(id));
      const spans: Pair[] = (mine ? touch : [[m.contact, end] as Pair]).map(([a, b]) => [a + (horse ? 1.4 : 3), Math.min(b, end)] as Pair).filter(([a, b]) => b - a > 1);
      const bouts = spans.flatMap(([a, b]) => { const n = Math.max(1, Math.round((b - a) / 9)); return Array.from({ length: n }, (_, i): Pair => [a + ((b - a) * i) / n, a + ((b - a) * (i + 0.94)) / n]); });
      bouts.forEach(([a, b], i) => {
        const n = i === bouts.length - 1 ? left : Math.max(0, Math.min(left, Math.round((left / (bouts.length - i)) * r(++k, 0.5, 1.5))));
        if (n) put(a, { units: [id], do: "lose", blocks: n, until: b, spot: +r(++k, -1, 1).toFixed(2) });
        left -= n;
      });
    }
  }
  for (const x of e.ends ?? []) {
    const foes = e.meet.flatMap((m) => (m.on.some((u) => x.units.includes(u)) ? m.units : m.units.some((u) => x.units.includes(u)) ? m.on : []));
    const spot = +r(++k, -1, 1).toFixed(2);
    for (const id of x.units) {
      const p = pos.get(id)!;
      // Where nobody presses: the two freest ways out.
      const press = e.meet.flatMap((m) => {
        const side = m.from === "left" ? -90 : m.from === "right" ? 90 : m.from === "rear" ? 180 : 0;
        return m.on.includes(id) ? m.units.map(() => (by.get(id)!.facing ?? 0) + side) : m.units.includes(id) ? m.on.map(() => by.get(id)!.facing ?? 0) : [];
      });
      const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
      const free = (a: number) => Math.min(...press.map((q) => apart(a, q)));
      const all = Array.from({ length: 24 }, (_, i) => i * 15).sort((a, b) => free(b) - free(a));
      const deg = all[0]!;
      const deg2 = all.find((a) => apart(a, deg) > 45 && free(a) > 60) ?? deg;
      const out = (g: number, a: number, d: number): Pair => [Math.round(p[0] + way(g + a)[0] * d * L), Math.round(p[1] + way(g + a)[1] * d * L)];
      if (x.how === "flee") put(x.at, { units: [id], do: "flee", spot, ways: [[out(deg, r(++k, -12, 25), 9), out(deg, r(++k, -10, 30), 60)], [out(deg2, r(++k, -25, 12), 9), out(deg2, r(++k, -30, 10), 60)]] });
      else put(x.at, { units: [id], do: "march", to: [out(deg, 0, 14)], facing: by.get(id)!.facing ?? 0 });
    }
    if (x.winner === "follow") for (const f of new Set(foes)) if (!brk(f)) {
      const [p, q] = [pos.get(f)!, pos.get(x.units[0]!)!];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      put(x.at + r(++k, 0.8, 2), { units: [f], do: "march", to: [[Math.round(q[0] + ((q[0] - p[0]) / d) * 7 * L), Math.round(q[1] + ((q[1] - p[1]) / d) * 7 * L)]], pace: "walk" });
    }
  }
  const T = (t: number) => `${beat} +${t.toFixed(2)}`;
  // Who has broken gets no more orders.
  const ok = steps.filter(({ t, s }) => (s.units as string[]).every((u) => (brk(u)?.at ?? Infinity) >= t) && !((s.on as string[]) ?? []).some((u) => (brk(u)?.at ?? Infinity) <= t));
  ok.sort((a, b) => a.t - b.t);
  return {
    problems,
    battle: { id: e.id, from: T(e.from), until: T(e.until), at: e.at, ahead: e.ahead, assume: e.assume, version: e.version, units: e.units,
      steps: ok.map(({ t, s }) => ({ at: T(t), ...s, ...(typeof s.until === "number" ? { until: T(s.until) } : {}) })) as unknown as BattleStep[] },
  };
}
