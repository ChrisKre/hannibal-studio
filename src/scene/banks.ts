/**
 * On which bank of a river each army stands (#847): the scene writes it down from its facts, or openly as a guess, and what is
 * drawn is held against it, man by man. The ground alone cannot tell a wrong bank: the place is dry on both. Refused is an army
 * on another bank than the scene says, one that changes banks before the viewer's eyes without a crossing, and one that stands
 * near a river about which its scene says nothing. Left and right are those of the river itself, looking downstream.
 */
import type { Rivers } from "../web/ground.ts";
import type { Footing } from "./block-ground.ts";
import { beganAnew, type Plan } from "./blocks.ts";
import { type BeatTime, type Group, type Moment, momentOf, type Pair, place, type Pos, type Scene, type SceneFile, timeOf } from "./model.ts";

export const BANKS = ["left", "right", "crossing"] as const;
export type Bank = (typeof BANKS)[number];
/** A river the scene tells of: a place in it or near it, from which its line is followed up and down. */
export interface SceneRiver {
  id: string;
  name: string;
  through: Pos;
  /** Why it does not matter here who stands on which bank; then no group says it. */
  either?: string;
}
/** From a second on: the bank a group stands on, or that it is crossing. It rests on facts, or is openly assumed. */
export interface BankKey {
  at: string;
  river: string;
  bank: Bank;
  facts?: string[];
  assume?: string;
}
/** How near a river a man must come for his bank to matter, as a share of the picture's width. */
const NEAR = 0.1;
/** The smallest river that counts, in km² of the land above it: on the campaign map those it draws, close up those that hold up an army, not the brooks it wades. */
const LEAST = { map: 7300, close: 2000 };
/** Two pieces of a river belong together over a gap of so many metres, unless the land above them differs by more than this. */
const GAP = 16_000;
const SAME = 1.6;
/** A few men may be past a bend: so many of a group, and at least so many men, are a fault, and it must last so many seconds. */
const COUNTS = { share: 0.04, least: 2, seconds: 1 };

/** Refuses rivers and banks that cannot be read. */
export function checkBanks(file: Pick<SceneFile, "rivers" | "groups">, beats: BeatTime[]): void {
  const ids = new Map<string, SceneRiver>();
  for (const r of file.rivers ?? []) {
    if (!r.id || !r.name?.trim() || !r.through) throw new Error(`river ${r.id ?? "?"}: needs "id", "name" and "through", a place in it`);
    if (ids.has(r.id)) throw new Error(`river ${r.id}: named twice`);
    if (r.either !== undefined && !r.either.trim()) throw new Error(`river ${r.id}: "either" says why the bank does not matter`);
    ids.set(r.id, r);
  }
  for (const g of file.groups) {
    const last = new Map<string, number>();
    for (const k of g.banks ?? []) {
      const where = `group ${g.id}, banks at "${k.at}"`;
      const r = ids.get(k.river);
      if (!r) throw new Error(`${where}: no river "${k.river}" in "rivers"`);
      if (r.either) throw new Error(`${where}: the river ${k.river} says that the bank does not matter ("either")`);
      if (!BANKS.includes(k.bank)) throw new Error(`${where}: no bank "${k.bank}" (${BANKS.join(", ")})`);
      if (!k.facts?.length && !k.assume?.trim()) throw new Error(`${where}: name the facts it rests on, or say in "assume" that it is a guess`);
      const t = timeOf(k.at, beats);
      if (t <= (last.get(k.river) ?? -Infinity)) throw new Error(`${where}: comes after the one before it`);
      last.set(k.river, t);
    }
  }
}

/** A river's line from its first place to its last, downstream. */
export type Course = readonly Pair[];
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
/** The nearest place of a line: how far it is, and on which side the point lies (looking along it), null beyond its ends. */
export function sideOf(c: Course, [x, y]: Pair): { d: number; bank: "left" | "right" | null } {
  let best = { d: Infinity, i: 0, u: 0 };
  for (let i = 0; i + 1 < c.length; i++) {
    const [a, b] = [c[i]!, c[i + 1]!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const u = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy);
    if (d < best.d) best = { d, i, u };
  }
  const { i, u, d } = best;
  if (d === Infinity || (i === 0 && u === 0) || (i === c.length - 2 && u === 1)) return { d, bank: null };
  // At a corner both of its pieces are as near: the way through it decides.
  const [p, q, r] = u === 0 ? [c[i - 1]!, c[i]!, c[i + 1]!] : u === 1 ? [c[i]!, c[i + 1]!, c[i + 2]!] : [c[i]!, c[i]!, c[i + 1]!];
  const one = (a: Pair, b: Pair): Pair => (far(a, b) ? [(b[0] - a[0]) / far(a, b), (b[1] - a[1]) / far(a, b)] : [0, 0]);
  const [v, w] = [one(p, q), one(q, r)];
  const at: Pair = u === 0 || u === 1 ? q : [p[0] + u * (r[0] - p[0]), p[1] + u * (r[1] - p[1])];
  return { d, bank: (v[0] + w[0]) * (y - at[1]) - (v[1] + w[1]) * (x - at[0]) >= 0 ? "left" : "right" };
}
interface Lines {
  /** The lines each river is made of, and its whole course. */
  of: (at: Pair) => { lines: ReadonlySet<number>; course: Course } | null;
  /** A river's sign: the middle of its largest line, the same from whichever of its pieces one asks. */
  sign: (line: number) => Pair;
}
const read = new WeakMap<Rivers, Lines>();
/** The rivers of a stage: a lake or a broad reach breaks a line into pieces, which belong together here again. */
export function linesOf(rivers: Rivers): Lines {
  let out = read.get(rivers);
  if (out) return out;
  const L = rivers.lines;
  /** Whether a piece with `up` km² above its end can go on in one with `down` at its start: a river's land never shrinks on its way. So the Arve, which ends just below Lake Geneva, is not taken for the Rhône above it. */
  const goesOn = (up: number, down: number) => down >= 0.98 * up && down <= SAME * up;
  /** The piece that begins where this one ends; one that is joined on its way is another river. */
  const next = (k: number, seen: ReadonlySet<number>): number => {
    const [end, own] = [L[k]!.points.at(-1)!, L[k]!.km2.at(-1)!];
    let [best, d] = [-1, GAP];
    L.forEach((m, j) => {
      const e = far(m.points[0]!, end);
      if (!seen.has(j) && e < d && goesOn(own, m.km2[0]!)) [best, d] = [j, e];
    });
    return best;
  };
  const known = new Map<number, { lines: ReadonlySet<number>; course: Course }>();
  const course = (k: number) => {
    if (known.has(k)) return known.get(k)!;
    const seen = new Set([k]);
    let pts: Pair[] = L[k]!.points.map((p): Pair => [p[0], p[1]]);
    for (let now = k; ; ) {
      const n = next(now, seen);
      if (n < 0) break;
      seen.add(n);
      pts.push(...L[n]!.points.map((p): Pair => [p[0], p[1]]));
      now = n;
    }
    for (let now = k; ; ) {
      const [start, own] = [L[now]!.points[0]!, L[now]!.km2[0]!];
      let [best, d] = [-1, GAP];
      L.forEach((m, j) => {
        const e = far(m.points.at(-1)!, start);
        if (!seen.has(j) && e < d && goesOn(m.km2.at(-1)!, own)) [best, d] = [j, e];
      });
      if (best < 0) break;
      seen.add(best);
      pts = [...L[best]!.points.map((p): Pair => [p[0], p[1]]), ...pts];
      now = best;
    }
    const c = { lines: seen, course: pts };
    known.set(k, c);
    return c;
  };
  const signs = new Map<number, Pair>();
  out = {
    sign: (k) => {
      if (!signs.has(k)) {
        const all = course(k).lines;
        const big = [...all].reduce((a, b) => (L[b]!.points.length > L[a]!.points.length ? b : a));
        const p = L[big]!.points[L[big]!.points.length >> 1]!;
        for (const j of all) signs.set(j, [p[0], p[1]]);
      }
      return signs.get(k)!;
    },
    of: (at) => {
      let [best, d] = [-1, Infinity];
      L.forEach((m, j) => m.points.forEach((p) => far(p, at) < d && ([best, d] = [j, far(p, at)])));
      return best < 0 ? null : course(best);
    },
  };
  read.set(rivers, out);
  return out;
}

export interface BankFault {
  what: "wrong" | "silent" | "leap";
  group: string;
  /** The river's id; for one the scene does not name, a place in it. */
  river: string;
  says: string;
  most: number;
  of: number;
  from: number;
  to: number;
  at: Pair;
}
/** What a group says of a river at a second. */
export const bankAt = (s: Scene, g: Group, river: string, t: number): BankKey | null => (g.banks ?? []).findLast((k) => k.river === river && timeOf(k.at, s.beats) <= t + 1e-6) ?? null;
const FLOATS = new Set(["boat", "ship", "raft", "horse"]);

/** Follows a scene and says at each second who stands on the wrong bank. */
export function bankLook(s: Scene, rivers: Rivers, on: Footing): (t: number, m: Moment, plan: Pick<Plan, "blocks">) => Omit<BankFault, "from" | "to">[] {
  const lines = linesOf(rivers);
  const least = on.map ? LEAST.map : LEAST.close;
  const named = (s.file.rivers ?? []).map((r) => ({ r, ...lines.of(place(s.route, r.through, s.named)) }));
  const told = new Set(named.flatMap((q) => [...(q.lines ?? [])]));
  const groups = new Map(s.file.groups.map((g) => [g.id, g]));
  let before = -Infinity;
  const last = new Map<string, Bank>();
  return (t, m, plan) => {
    const out: Omit<BankFault, "from" | "to">[] = [];
    const wide = 1280 * m.view.mpu;
    // As for the camps (placing.ts): on a wider picture a river is a thread, and a camp covers whole valleys.
    if (on.map && on.river!(m.view.x, m.view.y, wide) === Infinity && wide >= 460_000) return out;
    const reach = NEAR * wide;
    const seen = (x: number, y: number) => Math.abs(x - m.view.x) <= 0.5 * wide && Math.abs(y - m.view.y) <= 0.4 * wide;
    const box = (p: readonly number[]) => Math.abs(p[0]! - m.view.x) <= 0.6 * wide && Math.abs(p[1]! - m.view.y) <= 0.5 * wide;
    const wet = (x: number, y: number) => on.shore(x, y) <= 0 || (on.river?.(x, y, wide) ?? 1) <= 0;
    const men = new Map<string, Pair[]>();
    for (const b of plan.blocks) {
      const id = b.of?.split("/")[0];
      const g = id ? groups.get(id) : undefined;
      if (!g || b.side === "trodden" || b.guard || b.fallen || FLOATS.has(g.element!) || b.act?.kind === "crew" || (b.act?.shown ?? 1) < 0.3 || (b.there ?? 1) < 0.3 || !seen(b.x, b.y) || wet(b.x, b.y)) continue;
      const list = men.get(g.id);
      if (list) list.push([b.x, b.y]);
      else men.set(g.id, [[b.x, b.y]]);
    }
    const near = named.map(({ r, course }) => ({ r, part: (course ?? []).filter((_, i, c) => [c[i - 1], c[i], c[i + 1]].some((p) => p && box(p))) }));
    const others = rivers.lines.flatMap((l, i) => (told.has(i) ? [] : [{ i, pts: l.points.filter((p, k) => l.km2[k]! >= least && box(p)) }])).filter((q) => q.pts.length);
    for (const [id, list] of men) {
      const g = groups.get(id)!;
      for (const { r, part } of near) {
        if (r.either || part.length < 2) continue;
        const k = bankAt(s, g, r.id, t);
        const sides = list.map((p) => ({ p, ...sideOf(part, p) })).filter((q) => q.d <= reach && q.bank);
        if (!sides.length) continue;
        if (!k) {
          const left = sides.filter((q) => q.bank === "left").length;
          out.push({ what: "silent", group: id, river: r.id, says: left * 2 > sides.length ? "left" : "right", most: sides.length, of: list.length, at: sides[0]!.p });
          continue;
        }
        const key = `${id} ${r.id}`;
        const was = last.get(key);
        // Both banks one after the other, and he never went out of the picture: he must have crossed.
        if (was && was !== k.bank && was !== "crossing" && k.bank !== "crossing" && !m.marks.filter((n) => n.group === id).every((n) => beganAnew(s, `${n.group}/${n.index}`, before, t))) out.push({ what: "leap", group: id, river: r.id, says: k.at, most: list.length, of: list.length, at: list[0]! });
        last.set(key, k.bank);
        if (k.bank === "crossing") continue;
        const bad = sides.filter((q) => q.bank !== k.bank);
        if (bad.length >= Math.max(Math.min(COUNTS.least, list.length), COUNTS.share * list.length)) out.push({ what: "wrong", group: id, river: r.id, says: k.bank, most: bad.length, of: list.length, at: bad[0]!.p });
      }
      const by = new Set<string>();
      for (const { i, pts } of others) {
        const p = pts.some((q) => list.some((m) => far(m, q) <= reach)) ? lines.sign(i) : null;
        if (p && !by.has(p.join()) && by.add(p.join())) out.push({ what: "silent", group: id, river: `[${Math.round(p[0])}, ${Math.round(p[1])}]`, says: "", most: list.length, of: list.length, at: list[0]! });
      }
    }
    // Whoever was out of the picture may have crossed unseen: his facts say so.
    for (const key of last.keys()) if (!men.has(key.split(" ")[0]!)) last.delete(key);
    before = t;
    return out;
  };
}

/** Of these faults, those that last; one river without a name is one fault, however many groups stand by it. */
export const lasting = (all: readonly BankFault[]): BankFault[] => all.filter((f) => f.what === "leap" || f.to - f.from >= COUNTS.seconds - 1e-6);

/** The faults as sentences. Their wording is fixed: src/studio/german.ts says them in German. */
export function bankProblems(s: Scene, faults: readonly BankFault[]): string[] {
  const beatAt = (t: number) => s.beats.find((b) => t >= b.start && t < b.end)?.id ?? s.beats.at(-1)?.id;
  const nameOf = (id: string) => s.file.rivers?.find((r) => r.id === id)?.name ?? id;
  const unnamed = (f: BankFault) => f.what === "silent" && !f.says;
  return [...Map.groupBy(faults, (f) => (unnamed(f) ? `river ${f.river}` : `${f.what} ${f.group} ${f.river} ${f.says}`)).values()].map((list) => {
    const f = list.reduce((a, b) => (b.most > a.most ? b : a));
    const when = `${list.slice(0, 6).map((x) => `${x.from.toFixed(1)}–${x.to.toFixed(1)} s (${beatAt(x.from)})`).join(", ")}${list.length > 6 ? `, and ${list.length - 6} more` : ""}`;
    if (unnamed(f)) return `river at ${f.river}: ${[...new Set(list.map((x) => x.group))].join(", ")} stand near it at ${when}, and the scene does not name it. Add it to \`rivers\`, and to each group its \`banks\`, or \`either\` with why the bank does not matter`;
    if (f.what === "silent") return `group ${f.group}: it stands near the river ${nameOf(f.river)} at ${when}, and the scene does not say on which bank it belongs. Look it up in the facts and add it to \`banks\``;
    if (f.what === "leap") return `group ${f.group}: it changes to the other bank of the river ${nameOf(f.river)} at ${list[0]!.from.toFixed(1)} s (${beatAt(list[0]!.from)}) before the viewer's eyes, without a crossing. Add \`crossing\` to \`banks\` for as long as it crosses`;
    return `group ${f.group}: up to ${f.most} of ${f.of} stand on the wrong bank of the river ${nameOf(f.river)} at ${when}; first at ${f.at.map(Math.round).join(", ")}. By its \`banks\` it belongs on the ${f.says} bank`;
  });
}

/**
 * The scenes of one film against each other: where the film cuts from one to the other, the same army cannot be on one bank
 * before and on the other after it, unless it is just crossing. A river is the same by its name, an army by its `for`.
 */
export function filmBankProblems(scenes: readonly { id: string; s: Scene }[]): string[] {
  const out: string[] = [];
  const spans = scenes.flatMap(({ id, s }) => (s.file.on_screen ?? []).map((q) => ({ id, s, from: timeOf(q.from, s.beats), to: timeOf(q.to, s.beats) }))).sort((a, b) => a.from - b.from);
  const stand = (s: Scene, t: number) => {
    const all = new Map<string, Set<Bank>>();
    const there = new Set(momentOf(s, t).marks.filter((n) => n.alpha > 0.3 && !n.page).map((n) => n.group));
    for (const g of s.file.groups) for (const r of s.file.rivers ?? []) {
      const k = there.has(g.id) && g.for ? bankAt(s, g, r.id, t) : null;
      if (k) all.set(`${g.for} ${r.name}`, (all.get(`${g.for} ${r.name}`) ?? new Set()).add(k.bank));
    }
    return all;
  };
  for (const [i, b] of spans.entries()) {
    const a = spans[i - 1];
    if (!a || a.id === b.id || Math.abs(a.to - b.from) > 0.5) continue;
    const [was, now] = [stand(a.s, a.to - 0.1), stand(b.s, b.from + 0.1)];
    for (const [key, banks] of now) {
      const old = was.get(key);
      if (!old || old.has("crossing") || banks.has("crossing") || [...banks].some((q) => old.has(q))) continue;
      const [who, ...river] = key.split(" ");
      out.push(`${who} stands on the ${[...old].join(" and ")} bank of the river ${river.join(" ")} at the end of scene ${a.id} and on the ${[...banks].join(" and ")} bank at ${b.from.toFixed(1)} s in scene ${b.id}`);
    }
  }
  return out;
}

/** Who stands on which bank, from when on and by what, for a reader who holds it against the script. */
export function bankTable(s: Scene): string[] {
  return s.file.groups.flatMap((g) => (g.banks ?? []).map((k) => ({ t: timeOf(k.at, s.beats), g, k }))).sort((a, b) => a.t - b.t)
    .map(({ t, g, k }) => `${t.toFixed(1).padStart(6)} s  ${g.id} (${g.for ?? g.side}): ${s.file.rivers!.find((r) => r.id === k.river)!.name}, ${k.bank === "crossing" ? "crossing" : `${k.bank} bank`}. ${k.facts?.length ? `Facts: ${k.facts.join(", ")}` : `A guess: ${k.assume}`}`);
}
