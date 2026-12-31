/**
 * An encounter: the scene says who meets whom, from which side, when they first touch and who breaks when; the steps of
 * the battle follow (docs/features/encounters/formats.md). The story fixes the seconds, never the pace: from the touch the
 * way is reckoned back to when a unit sets off. The version decides what no source tells: which unit arrives first, how the
 * line sways, where along it blocks fall and which way they flee. A step the scene writes itself wins.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import { type Battle, type BattleStep, type BattleUnit, type Film, LENGTH, rides, type Runs, type Side, workOut } from "./battle.ts";
import { shared, weighty } from "./block-moves.ts";
import { H } from "./blocks.ts";
import { pieceOf } from "./pieces.ts";
import { type Pair, place, type Scene, timeOf } from "./model.ts";

export interface Meet {
  units: string[];
  /** Their foes: the first unit at the first, and so on. */
  on: string[];
  /** From which side of the foe, seen from him; else his front. */
  from?: Side;
  /** When the first of them touches. */
  contact: string;
  /** Horse charges and foot walks, faster only on the last stretch, unless said. */
  pace?: "walk" | "charge";
  /** Horse usually rides off, gathers and strikes again. True where a fact says that it stayed, as at Cannae. */
  stays?: true;
  /** Why the owner has it so, where he made it by hand. */
  why?: string;
  locked?: boolean;
}
export interface End {
  units: string[];
  at: string;
  how: "flee" | "withdraw";
  /** Where to, each way a list of places; else away from whoever presses them. */
  ways?: Pair[][];
  /** How much faster than usual they flee, 1 to 1.6: with a short time to get out of the picture. */
  haste?: number;
  /** The ones who fought them go after them a little. */
  follow?: true;
  /** Why the owner has it so, where he set it by hand. */
  why?: string;
  locked?: boolean;
}

/** Refuses meetings that cannot be read, with a sentence that says why. */
export function checkMeetings(b: Battle, known: ReadonlySet<string>, time: (w: string) => number): void {
  const where = `battle ${b.id}`;
  if (!b.meet?.length) {
    if (b.ends || b.losses) throw new Error(`${where}: "ends" and "losses" belong to a battle that says who meets whom (meet)`);
    return;
  }
  if (b.version === undefined) throw new Error(`${where}: who meets whom (meet) needs a version`);
  const from = time(b.from);
  const until = b.until === undefined ? Infinity : time(b.until);
  const units = (list: string[] | undefined, what: string) => {
    if (!list?.length) throw new Error(`${where}: ${what}: name the units`);
    for (const u of list) if (!known.has(u)) throw new Error(`${where}: ${what}: no unit "${u}"`);
  };
  for (const m of b.meet) {
    const what = `the meeting at "${m.contact}"`;
    units(m.units, what);
    units(m.on, `${what} (on)`);
    if (m.from !== undefined && !["left", "right", "rear"].includes(m.from)) throw new Error(`${where}: ${what}: from left, right or rear; without it from the front`);
    if (!(time(m.contact) > from && time(m.contact) < until)) throw new Error(`${where}: ${what} is not within the battle`);
  }
  for (const e of b.ends ?? []) {
    units(e.units, `the end at "${e.at}"`);
    if (e.how !== "flee" && e.how !== "withdraw") throw new Error(`${where}: the end at "${e.at}": they flee or withdraw`);
    if (e.ways && !e.ways.every((w) => w.length)) throw new Error(`${where}: the end at "${e.at}": a way needs places`);
    const t = time(e.at);
    if (!(t > from && t < until)) throw new Error(`${where}: the end at "${e.at}" is not within the battle`);
    for (const m of b.meet) if ([...m.units, ...m.on].some((u) => e.units.includes(u)) && time(m.contact) >= t) throw new Error(`${where}: ${e.units.join(", ")} break at "${e.at}", before the meeting at "${m.contact}"`);
  }
  for (const [u, n] of Object.entries(b.losses ?? {})) {
    if (!known.has(u)) throw new Error(`${where}: losses: no unit "${u}"`);
    if (!(Number.isInteger(n) && n >= 0)) throw new Error(`${where}: losses: ${u}: a whole number of blocks`);
  }
}

/** What a unit is for the reckoning: its size, and where it stands when something begins. */
interface Known {
  unit: BattleUnit;
  horse: boolean;
  wide: number;
  deep: number;
  /** Places and facings (degrees from ahead) from a second on, the latest last. */
  stands: { t: number; at: Pair; facing: number }[];
}
const LOSS = { loser: 0.42, winner: 0.16 };
const way = (deg: number): Pair => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
const turned = (from: Side | undefined) => (from === "left" ? -90 : from === "right" ? 90 : from === "rear" ? 180 : 0);
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/** Every unit of a battle with the places its own steps give it. */
function unitsOf(s: Scene, b: Battle, time: (w: string) => number): Map<string, Known> {
  const o = place(s.route, b.at, s.named);
  const [ex, ey] = way(b.ahead);
  /** A place of the stage as [right, ahead] of the battle's middle. The stage's x runs east, its y north. */
  const local = ([x, y]: Pair): Pair => [(x - o[0]) * ey - (y - o[1]) * ex, (x - o[0]) * ex + (y - o[1]) * ey];
  const all = new Map<string, Known>();
  const know = (unit: BattleUnit, horse: boolean, stands: Known["stands"]) =>
    all.set(unit.id, { unit, horse, wide: unit.files * (horse ? 1.25 : 1.12) * LENGTH, deep: Math.ceil(unit.blocks / unit.files) * 1.12 * LENGTH, stands });
  for (const u of b.units) {
    const g = s.file.groups.find((q) => q.id === u.group)!;
    const at = !u.at ? null : Array.isArray(u.at) ? u.at : local(place(s.route, u.at.place, s.named));
    know(u, rides(u.piece ?? pieceOf(g.element!, g.side!)), at ? [{ t: -Infinity, at, facing: u.facing ?? 0 }] : []);
  }
  for (const q of b.steps) {
    const t = time(q.at);
    q.units.forEach((id, i) => {
      const u = all.get(id);
      const now = u?.stands.at(-1);
      if (!u) return;
      if (q.do === "land") u.stands.push({ t, at: q.form[i]!, facing: q.facing ?? 0 });
      if (q.do === "march" && q.to && now) {
        // Several keep their places to each other.
        const mates = q.units.map((v) => all.get(v)!.stands.at(-1)!.at);
        const mid = [0, 1].map((k) => mates.reduce((a, p) => a + p[k]!, 0) / mates.length);
        const [to, before] = [q.to.at(-1)!, q.to.at(-2) ?? (mid as Pair)];
        u.stands.push({ t, at: [to[0] + now.at[0] - mid[0]!, to[1] + now.at[1] - mid[1]!], facing: q.facing ?? (Math.atan2(to[0] - before[0], to[1] - before[1]) * 180) / Math.PI });
      }
      if (q.do === "split" && now) {
        const back = way(now.facing + 180);
        const blocks = Math.min(u.unit.blocks, q.ranks * u.unit.files);
        know({ ...u.unit, id: q.as[i]!, blocks }, u.horse, [{ t, at: [now.at[0] + back[0] * u.deep, now.at[1] + back[1] * u.deep], facing: now.facing + 180 }]);
      }
    });
  }
  return all;
}

type Loose = { t: number; until?: number; s: Record<string, unknown> & { do: string; units: string[] } };

/** The steps of a battle, those the scene writes and those that follow from its meetings. `sooner`: by how many seconds each meeting sets off earlier than reckoned; `first`: how many blocks of a unit fall in its first bout instead of its last, because no foe was there any more. */
export function stepsOf(s: Scene, b: Battle, sooner: readonly number[] = [], first: ReadonlyMap<string, number> = new Map()): { steps: BattleStep[]; problems: string[] } {
  const time = (w: string) => timeOf(w, s.beats);
  const [from, until] = [time(b.from), b.until === undefined ? s.seconds : time(b.until)];
  const L = LENGTH;
  const problems: string[] = [];
  const all = unitsOf(s, b, time);
  const made: Loose[] = [];
  const put = (t: number, step: Loose["s"], end?: number) => made.push({ t, s: step, ...(end === undefined ? {} : { until: end }) });
  let k = 0;
  /** The next piece of chance of this version, between two numbers. */
  const chance = (lo = 0, hi = 1) => lo + (hi - lo) * H(b.version! * 37 + ++k, b.version! + 5);
  const own = (what: string, id: string) => b.steps.some((q) => q.do === what && q.units.includes(id));
  const at = (id: string, t: number) => {
    const { stands } = all.get(id)!;
    return stands.findLast((q) => q.t <= t) ?? stands[0]!;
  };
  const breaks = (id: string) => {
    const e = b.ends?.find((q) => q.units.includes(id));
    const flees = b.steps.find((q) => q.do === "flee" && q.units.includes(id));
    return Math.min(e ? time(e.at) : Infinity, flees ? time(flees.at) : Infinity);
  };
  const meets = b.meet!.map((m, i) => ({ ...m, i, t: time(m.contact) })).sort((p, q) => p.t - q.t);
  /** The usual losses. With weight a side's are reckoned as one sum and rounded once: a unit of nine blocks cannot lose one and a half. */
  const usual = (id: string) => all.get(id)!.unit.blocks * (breaks(id) < Infinity ? LOSS.loser : LOSS.winner);
  const sides = new Map<string, Map<string, number>>();
  const lossOf = (id: string) => {
    if (!weighty(s.file)) return Math.round(usual(id));
    const side = (u: string) => s.file.groups.find((g) => g.id === all.get(u)!.unit.group)!.side!;
    const mine = side(id);
    let of = sides.get(mine);
    if (!of) {
      const ids = [...new Set(b.meet!.flatMap((m) => [...m.units, ...m.on]))].filter((u) => side(u) === mine && b.losses?.[u] === undefined && !own("lose", u));
      sides.set(mine, (of = shared(new Map(ids.map((u) => [u, usual(u)])))));
    }
    return of.get(id) ?? Math.round(usual(id));
  };
  const [counted, swayed] = [new Set<string>(), new Set<string>()];
  const round = (p: Pair): Pair => [Math.round(p[0]), Math.round(p[1])];

  for (const m of meets) {
    const horse = m.units.every((u) => all.get(u)!.horse);
    const both = horse && m.on.every((u) => all.get(u)!.horse);
    const foeOf = (i: number) => m.on[Math.min(m.on.length - 1, m.units.length > m.on.length ? Math.floor((i * m.on.length) / m.units.length) : i)]!;
    const gait = m.pace ?? (horse ? "charge" : "walk");
    const pace = (horse ? tempo.horse : tempo)[gait];
    // Whoever strikes the same unit from the same side stands beside the others; so they set off with one order.
    const legs = m.units.map((id, i) => {
      const [u, f] = [at(id, m.t), at(foeOf(i), m.t)];
      const foe = all.get(foeOf(i))!;
      const w = way(f.facing + turned(m.from));
      const out = m.from === "rear" ? foe.deep : m.from ? foe.wide / 2 : 0;
      const d = Math.hypot(u.at[0] - f.at[0] - w[0] * out, u.at[1] - f.at[1] - w[1] * out);
      return ((d / L) * (m.from ? 1.12 : 1)) / (both ? 2 : 1) / pace + 1;
    });
    const go = m.t - Math.max(...legs) - (sooner[m.i] ?? 0);
    const start = Math.max(from + 0.1, go, ...m.units.flatMap((id) => all.get(id)!.stands.map((q) => q.t).filter((t) => t > -Infinity && t < m.t).map((t) => t + 0.1)));
    // Side by side against as many side by side they come as one line; else each on its own, one a little sooner than the other.
    const line = (!m.from || m.from === "rear") && m.units.length > 1 && m.units.length === m.on.length;
    const side = m.from ? { side: m.from } : {};
    if (line) put(start, { do: "attack", units: m.units, on: m.on, pace: gait, ...side });
    else
      for (const f of new Set(m.on)) {
        const us = m.units.filter((_, i) => foeOf(i) === f);
        const wait = Math.max(...legs) - Math.max(0, ...us.map((u) => legs[m.units.indexOf(u)]!));
        if (us.length) put(start + (start > go + 1 ? 0 : wait) + (f === m.on[0] ? 0 : chance(0, 1.6)), { do: "attack", units: us, on: [f], pace: gait, ...side });
      }
    if (both) for (const f of m.on) put(start, { do: "attack", units: [f], on: [m.units[Math.min(m.on.indexOf(f), m.units.length - 1)]!], pace: "charge" });
    const stop = Math.min(until, ...[...m.units, ...m.on].map(breaks));
    /** When they are at each other. */
    const touches: Pair[] = [[m.t, stop]];
    // Horse does not stand in a line: it rides off, gathers and strikes again, unless a fact says that it stayed.
    if (horse && !m.stays && stop - m.t > (both ? 15 : 11)) {
      const [lap, off] = both ? [11.5, 6.6] : [9.5, 5.7];
      for (let t = m.t + chance(4.5, 6); t + lap < stop - 1; t += lap + chance(3.5, 6)) {
        touches.at(-1)![1] = t;
        touches.push([t + off + (both ? 4.4 : 4.2), stop]);
        const pairs = [...m.units.map((id, i) => ({ id, foe: foeOf(i), ours: true })), ...(both ? m.on.map((id, i) => ({ id, foe: m.units[Math.min(i, m.units.length - 1)]!, ours: false })) : [])];
        for (const { id, foe, ours } of pairs) {
          const [u, f] = [at(id, t), at(foe, t)];
          const mid: Pair = both ? [(u.at[0] + f.at[0]) / 2, (u.at[1] + f.at[1]) / 2] : f.at;
          const h = (ours ? f.facing + turned(m.from) : at(id, t).facing + 180) + chance(-28, 28);
          // It turns about on the spot, so its last rank leads: that one is already so deep on its way.
          const far = all.get(id)!.deep + (both ? 9 : 6) * L + (m.from === "rear" ? all.get(foe)!.deep : m.from ? all.get(foe)!.wide / 2 : 0);
          const when = t + (ours ? 0 : chance(0.3, 1.4));
          put(when, { do: "march", units: [id], to: [round([mid[0] + way(h)[0] * far, mid[1] + way(h)[1] * far])], pace: "charge" });
          put(when + off, { do: "attack", units: [id], on: [foe], pace: "charge", ...(ours ? side : {}) });
        }
      }
    }
    // Foot: the line goes to and fro, each time for its own while and as far as it likes; the loser more back than forth.
    if (!horse && !m.from && stop - m.t > 6)
      for (const id of m.on) {
        if (swayed.has(id) || own("give", id)) continue;
        swayed.add(id);
        // With a foe at its back too it has only half the room.
        const room = meets.some((q) => q.from === "rear" && q.on.includes(id)) ? 0.5 : 1;
        const lean = breaks(id) < Infinity ? 0.55 : m.units.some((u) => breaks(u) < Infinity) ? -0.55 : 0;
        for (let t = m.t + chance(5, 8), sign = chance() < 0.5 ? -1 : 1; t < stop - 4; sign = -sign) {
          const d = Math.min(chance(5, 10), stop - t);
          put(t, { do: "give", units: [id], lengths: Number(((sign * chance(0.7, 2) + lean) * room).toFixed(2)) }, t + d);
          t += d + chance(0, 2.5);
        }
      }
    // Who falls, in bouts, each time at another place of the front.
    for (const id of [...m.units, ...m.on]) {
      if (counted.has(id) || own("lose", id)) continue;
      counted.add(id);
      const end = Math.min(until - 1, breaks(id), ...(breaks(id) < Infinity ? [] : [stop]));
      let left = b.losses?.[id] ?? lossOf(id);
      const mine = horse && (both || m.units.includes(id));
      const spans = (mine ? touches : [[m.t, end] as Pair]).map(([p, q]): Pair => [p + (horse ? 1.4 : 3), Math.min(q, end - 1.5)]).filter(([p, q]) => q - p > 1);
      const bouts = spans.flatMap(([p, q]) => {
        const n = Math.max(1, Math.round((q - p) / 9));
        return Array.from({ length: n }, (_, i): Pair => [p + ((q - p) * i) / n, p + ((q - p) * (i + 0.94)) / n]);
      });
      if (left && !bouts.length) problems.push(`${id} should lose ${left} blocks, but the fight is over before anyone can fall`);
      const falls = bouts.map((_, i) => {
        const n = i === bouts.length - 1 ? left : Math.min(left, Math.round((left / (bouts.length - i)) * chance(0.5, 1.5)));
        left -= n;
        return { n, spot: Number(chance(-1, 1).toFixed(2)) };
      });
      for (let i = falls.length - 1, more = first.get(id) ?? 0; i > 0; i--) {
        const n = Math.min(more, falls[i]!.n);
        [falls[i]!.n, falls[0]!.n, more] = [falls[i]!.n - n, falls[0]!.n + n, more - n];
      }
      bouts.forEach(([p, q], i) => falls[i]!.n && put(p, { do: "lose", units: [id], blocks: falls[i]!.n, spot: falls[i]!.spot }, q));
    }
    // The next meeting starts from where this one took place: horse against horse half way between them.
    if (both) {
      const middles = m.units.map((id, i): Pair => [0, 1].map((n) => (at(id, m.t).at[n]! + at(foeOf(i), m.t).at[n]!) / 2) as Pair);
      const facing = m.units.map((id) => at(id, m.t).facing);
      m.on.forEach((id, i) => all.get(id)!.stands.push({ t: m.t, at: middles[Math.min(i, middles.length - 1)]!, facing: at(id, m.t).facing }));
      m.units.forEach((id, i) => all.get(id)!.stands.push({ t: m.t, at: middles[i]!, facing: facing[i]! }));
      continue;
    }
    m.units.forEach((id, i) => {
      const [f, foe] = [at(foeOf(i), m.t), all.get(foeOf(i))!];
      const w = way(f.facing + turned(m.from));
      const out = m.from === "rear" ? foe.deep : m.from ? foe.wide / 2 : 0.5 * L;
      all.get(id)!.stands.push({ t: m.t, at: [f.at[0] + w[0] * out, f.at[1] + w[1] * out], facing: f.facing + turned(m.from) + 180 });
    });
  }

  for (const e of b.ends ?? []) {
    const t = time(e.at);
    const spot = Number(chance(-1, 1).toFixed(2));
    for (const id of e.units) {
      const u = at(id, t);
      // Away from whoever presses it: the two freest ways out.
      const press = meets.flatMap((m) => (m.on.includes(id) ? [u.facing + turned(m.from)] : m.units.includes(id) ? [u.facing] : []));
      const room = (a: number) => Math.min(180, ...press.map((q) => apart(a, q)));
      const out = Array.from({ length: 24 }, (_, i) => i * 15).sort((p, q) => room(q) - room(p));
      const first = out[0]!;
      const second = out.find((a) => apart(a, first) > 45 && room(a) > 60) ?? first;
      const to = (deg: number, far: number): Pair => round([u.at[0] + way(deg)[0] * far * L, u.at[1] + way(deg)[1] * far * L]);
      if (e.how === "flee") put(t, { do: "flee", units: [id], spot, ...(e.haste === undefined ? {} : { haste: e.haste }), ways: e.ways ?? [[to(first + chance(-12, 25), 9), to(first + chance(-10, 30), 60)], [to(second + chance(-25, 12), 9), to(second + chance(-30, 10), 60)]] });
      else put(t, { do: "march", units: [id], to: e.ways?.[0] ?? [to(first, 14)], facing: u.facing });
    }
    if (e.follow)
      for (const f of new Set(meets.flatMap((m) => (m.on.some((u) => e.units.includes(u)) ? m.units : m.units.some((u) => e.units.includes(u)) ? m.on : []))))
        if (breaks(f) === Infinity) {
          const { at: p, facing } = at(f, t);
          put(t + chance(0.8, 2), { do: "march", units: [f], to: [round([p[0] + way(facing)[0] * 8 * L, p[1] + way(facing)[1] * 8 * L])] });
        }
  }

  // Whoever has broken gets no more orders, and nobody goes at him.
  const still = (id: string, t: number, last: boolean) => breaks(id) > t || (last && breaks(id) === t);
  const steps = made
    .filter(({ t, s: q }) => q.units.every((u) => still(u, t, q.do === "flee" || q.do === "march")) && ((q.on as string[] | undefined) ?? []).every((u) => still(u, t, false)))
    .map(({ t, until: e, s: q }) => ({ t, step: { at: t.toFixed(3), ...q, ...(e === undefined ? {} : { until: e.toFixed(3) }) } as unknown as BattleStep }));
  const written = b.steps.map((step) => ({ t: time(step.at), step }));
  return { steps: [...written, ...steps].sort((p, q) => p.t - q.t).map((q) => q.step), problems };
}

/** When the first of a meeting touches its foe. */
const touchOf = (film: Film, m: Meet) => Math.min(...film.touched.filter((q) => (m.units.includes(q.unit) && m.on.includes(q.foe)) || (m.on.includes(q.unit) && m.units.includes(q.foe))).map((q) => q.t));

/** Works a battle out. Where it says who meets whom, each meeting is moved until they touch at their second. */
export function ordered(s: Scene, b: Battle, runs: Runs = []): Film {
  if (!b.meet?.length) return workOut(s, b, Infinity, runs);
  const time = (w: string) => timeOf(w, s.beats);
  const sooner = b.meet.map(() => 0);
  const end = Math.max(...b.meet.map((m) => time(m.contact))) + 3;
  let made = stepsOf(s, b, sooner);
  // Every try: how much sooner each meeting set off, and how late it touched.
  const tries: { sooner: number[]; late: number[]; made: typeof made }[] = [];
  const worst = (late: number[]) => Math.max(...late.map(Math.abs));
  for (let round = 0; round < 8; round++) {
    const film = workOut(s, { ...b, steps: made.steps }, end, runs);
    const late = b.meet.map((m) => {
      const t = touchOf(film, m);
      return t === Infinity ? 3 : t - time(m.contact);
    });
    tries.push({ sooner: [...sooner], late, made });
    if (worst(late) < 0.3 || (round >= 3 && worst(late) < 1.5)) break;
    late.forEach((d, i) => {
      // After a few rounds without an end: half way between who came too early and who came too late.
      const [early, tardy] = [tries.filter((q) => q.late[i]! < 0).map((q) => q.sooner[i]!), tries.filter((q) => q.late[i]! > 0).map((q) => q.sooner[i]!)];
      if (round < 3 || Math.abs(d) < 0.3 || !early.length || !tardy.length) sooner[i]! += d;
      else sooner[i] = (Math.min(...early) + Math.max(...tardy)) / 2;
    });
    const next = stepsOf(s, b, sooner);
    // Who cannot set off any sooner stays late, and is named below. Who came too early waits longer in the next round.
    if (JSON.stringify(next.steps) === JSON.stringify(made.steps) && late.every((d) => d > -0.3)) break;
    made = next;
  }
  // None was near enough: the nearest counts.
  if (worst(tries.at(-1)!.late) >= 0.3) {
    const best = tries.reduce((p, q) => (worst(q.late) < worst(p.late) ? q : p));
    made = best.made;
    best.sooner.forEach((d, i) => (sooner[i] = d));
  }
  let film = workOut(s, { ...b, steps: made.steps }, Infinity, runs);
  // As many fall as the order says, whatever the version: who found no foe any more falls in the first bout.
  const first = new Map<string, number>();
  for (let round = 0; round < 3 && film.spared.length; round++) {
    for (const id of film.spared) first.set(id, (first.get(id) ?? 0) + 1);
    const next = stepsOf(s, b, sooner, first);
    if (JSON.stringify(next.steps) === JSON.stringify(made.steps)) break;
    made = next;
    film = workOut(s, { ...b, steps: made.steps }, Infinity, runs);
  }
  const early = b.meet.flatMap((m) => {
    const t = touchOf(film, m);
    const d = t - time(m.contact);
    return Math.abs(d) < 1.5 ? [] : [`${m.units.join(", ")} should touch ${m.on.join(", ")} at ${time(m.contact).toFixed(1)} s, but ${t === Infinity ? "never reach them" : `do so at ${t.toFixed(1)} s`}: let them stand ${d > 0 ? "nearer, or meet later" : "further off, or meet earlier"}`];
  });
  return { ...film, problems: [...made.problems, ...early, ...film.problems] };
}
