/**
 * Nobody stands where nobody can stand (#631, decided 29 Dec 2026): what a scene draws is looked at man by man, block by block
 * and boat by boat, not only the middle of each unit (that is ground-check.ts). Refused is who stands in the water and is not
 * carried, stands in a river or on both its banks, camps in high mountains, stands on a city, or stands in another unit without fighting it; and an army for which the
 * one placing rule (placing.ts) finds no room. What a scene wants all the same it says itself, with its reason: `afloat` for the
 * water, `stands` for the rest. The ground comes from the stage as it is built or from its small map in git, with the same
 * answer: heights are left out of it, but for what is high mountain.
 */
import type { Rivers } from "../web/ground.ts";
import { type BankFault, bankLook, bankProblems, lasting } from "./banks.ts";
import { helped } from "./army-hand.ts";
import { readGround, type StageGround } from "../map/ground-pack.ts";
import { raised, between, cellAt, CLOSE, drawnRivers, type Footing, HIGH, MAP_CELL, riverOf, shoreOf } from "./block-ground.ts";
import { type Block, meets, mayStand, type Plan, planAt, sizeAt, standingCities } from "./blocks.ts";
import { drawnGround, type DrawnGround, groundFrom, groundProblems, groundSpans, waterAt } from "./ground-check.ts";
import { type Group, type Mark, type Moment, momentOf, type Pair, type Scene, timeOf } from "./model.ts";
import { atSea, sameBank } from "./placing.ts";
import { shownSpans } from "./shown.ts";

export const FAULTS = ["water", "river", "mountains", "city", "others"] as const;
/** How often the men are looked at, seconds. */
export const LOOK = 0.5;
/** Seconds it may last before it is a fault: a man who steps out of a boat, who goes past a wall, who slows down on a pass. */
const PASSING: Record<(typeof FAULTS)[number], number> = { water: 1, river: 1, mountains: 3, city: 2, others: 1 };

/** The ground as this check sees it. */
export interface CheckGround {
  drawn: DrawnGround;
  on: Footing;
  /** The stage's river lines, for who stands on which bank. */
  rivers?: Rivers;
}
/** A footing without heights: the same from a built stage and from its small map. */
export function flatFooting({ stage, relief, rivers, high }: StageGround): Footing {
  const map = stage.box.cell > MAP_CELL;
  const shore = shoreOf(stage, relief, rivers);
  const g = { west: stage.box.west, north: stage.box.north, w: stage.width, h: stage.height, cell: stage.box.cell };
  const at = (x: number, y: number) => between(shore, g.w, g.h, g.west, g.north, g.cell, x, y);
  const up = (x: number, y: number) => cellAt(g, high, x, y) === 1;
  return { map, ...(map ? { river: riverOf(g, drawnRivers(stage, relief, rivers)) } : {}), shore: at, high: up, height: (x, y) => raised(up(x, y) ? 1.2 * HIGH : 0, at(x, y), map, undefined, map ? stage.drawn : undefined) };
}
const known = new Map<string, CheckGround>();
/** The ground of a stage, read once. */
export function checkGround(root: string, stage: string): CheckGround {
  const key = `${root} ${stage}`;
  let g = known.get(key);
  if (!g) {
    const files = readGround(root, stage);
    // Without either it says how to build the stage.
    if (!files) return { drawn: drawnGround(root, stage), on: { height: () => 0, shore: () => 0 } };
    known.set(key, (g = { drawn: groundFrom(files), on: flatFooting(files), rivers: files.rivers }));
  }
  return g;
}

export interface Fault {
  what: (typeof FAULTS)[number];
  group: string;
  /** The city or the other unit. */
  with: string;
  /** How many of its men or blocks at most, of how many. */
  most: number;
  of: number;
  from: number;
  to: number;
  at: Pair;
}

const CARRIED = new Set(["boat", "ship", "raft", "horse", "elephant"]);
/** Boats that are drawn with a length: what they are across, as a share of it. */
const BEAM = 0.2;
/** Nearer than this share of their two lengths two blocks stand in each other; also those that stand in the gaps of a unit. */
const INTO = 0.42;
/** The names of a unit's blocks: `group/index`. */
const groupOf = (of: string) => of.split("/")[0]!;

interface Hull {
  of: string;
  a: Pair;
  b: Pair;
  wide: number;
}
/** How near two straight pieces come to each other. */
function apart(p: Hull, q: Hull): number {
  const to = ([x, y]: Pair, { a, b }: Hull) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const u = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy);
  };
  const side = (o: Pair, d: Pair, c: Pair) => Math.sign((d[0] - o[0]) * (c[1] - o[1]) - (d[1] - o[1]) * (c[0] - o[0]));
  if (side(p.a, p.b, q.a) !== side(p.a, p.b, q.b) && side(q.a, q.b, p.a) !== side(q.a, q.b, p.b)) return 0;
  return Math.min(to(p.a, q), to(p.b, q), to(q.a, p), to(q.b, p));
}
function hullOf(n: Mark, mpu: number): Hull {
  const s = (n.element === "raft" ? CLOSE.raft : (n.size ?? 1) > 1.2 ? CLOSE.large_boat : CLOSE.boat) * mpu * sizeAt(mpu);
  const h = ((n.facing - 90) * Math.PI) / 180;
  const [dx, dy] = [0.4 * s * Math.cos(h), -0.4 * s * Math.sin(h)];
  return { of: `${n.group}/${n.index}`, a: [n.x - dx, n.y - dy], b: [n.x + dx, n.y + dy], wide: BEAM * s };
}

/** Everyone who stands wrong at one second. */
export function faultsAt(s: Scene, { drawn, on }: CheckGround, t: number, m: Moment = momentOf(s, t), plan: Pick<Plan, "blocks"> = planAt(s, on, t, undefined, m)): Omit<Fault, "from" | "to">[] {
  const out: Omit<Fault, "from" | "to">[] = [];
  const { mpu } = m.view;
  const groups = new Map(s.file.groups.map((g) => [g.id, g]));
  const marks = new Map(m.marks.map((n) => [`${n.group}/${n.index}`, n]));
  const seen = (x: number, y: number) => Math.abs(x - m.view.x) <= 640 * mpu && Math.abs(y - m.view.y) <= 360 * 1.3 * mpu;
  const units = new Map<string, Block[]>();
  for (const b of plan.blocks) {
    const n = b.of ? marks.get(b.of) : undefined;
    // The blocks of a battle are followed by ground-check.ts; they are where they are to fight.
    if (!n || n.alpha < 0.3 || b.side === "trodden" || b.guard || b.fallen || (b.act?.shown ?? 1) < 0.3 || CARRIED.has(n.element) || !groups.has(n.group)) continue;
    units.set(b.of!, [...(units.get(b.of!) ?? []), b]);
  }
  const crafts = m.marks.filter((n) => (n.element === "raft" || n.element === "boat") && n.alpha > 0.3).map((n) => hullOf(n, mpu));
  const aboard = (b: Block) => crafts.some((c) => apart(c, { of: "", a: [b.x, b.y], b: [b.x, b.y], wide: 0 }) < 0.75 * c.wide + b.L / 2);
  // A pond or a ditch smaller than the block is not water it stands in: its middle is wet, and most of what it covers.
  const inWater = (b: Block) => {
    const e = 0.35 * Math.min(b.L, b.W);
    const wet = (x: number, y: number) => waterAt(drawn, x, y, mpu);
    return wet(b.x, b.y) && [[e, 0], [-e, 0], [0, e], [0, -e]].filter(([p, q]) => wet(b.x + p!, b.y + q!)).length >= 3;
  };
  const cities = on.map ? standingCities(s, on, m, m.view) : [];
  const add = (what: Fault["what"], of: string, other: string, bad: readonly Block[], all: number) => {
    const inside = bad.filter((b) => seen(b.x, b.y));
    if (inside.length) out.push({ what, group: groupOf(of), with: other, most: inside.length, of: all, at: [Math.round(inside[0]!.x), Math.round(inside[0]!.y)] });
  };
  const stand = [...units];
  for (const [i, [of, list]] of stand.entries()) {
    const g = groups.get(groupOf(of))!;
    // Its own words excuse it; a crossing the studio wrote itself (intents.ts) only with something that carries the men.
    const carried = (g.afloat ?? []).length > 0 && mayStand(s, g, "water", t) && (!g.men || !on.map || atSea(on, [marks.get(of)!.x, marks.get(of)!.y], 1280 * mpu) > 0);
    const only = carried && !on.map && mayCross(s, g, t);
    if (!carried || only) add("water", of, "", list.filter((b) => (on.map ? on.shore(b.x, b.y) < 0 : inWater(b)) && !(only && aboard(b))), list.length);
    if (on.map) {
      const n = marks.get(of)!;
      // On the march it crosses rivers and mountains. Where it stands, all of it stands on the bank its place lies on.
      const wide = 1280 * mpu;
      const inBed = (on.river?.(n.x, n.y, wide) ?? 1) <= 0;
      if (!moving(s, n, t) && !carried && !mayStand(s, g, "river", t)) add("river", of, "", list.filter((b) => (b.act?.go ?? 0) < 0.2 && ((on.river?.(b.x, b.y, wide) ?? 1) <= 0 || (!inBed && !sameBank(on, wide, [n.x, n.y], [b.x, b.y])))), list.length);
      if (!moving(s, n, t) && !mayStand(s, g, "mountains", t)) add("mountains", of, "", list.filter((b) => (b.act?.go ?? 0) < 0.2 && on.high?.(b.x, b.y)), list.length);
      if (!mayStand(s, g, "city", t)) for (const c of cities) add("city", of, c.id, list.filter((b) => Math.hypot(b.x - c.x, b.y - c.y) < c.reach), list.length);
    }
    for (const [other, those] of stand.slice(i + 1)) {
      const o = groups.get(groupOf(other))!;
      // Who is on a page and who is real are never in one place.
      if (o === g || meets(s, g, o, t) || !marks.get(of)!.page !== !marks.get(other)!.page) continue;
      add("others", of, other, list.filter((b) => those.some((q) => Math.hypot(b.x - q.x, b.y - q.y) < INTO * (b.L + q.L))), list.length);
    }
  }
  for (const [i, p] of crafts.entries())
    for (const q of crafts.slice(i + 1)) {
      if (apart(p, q) >= (p.wide + q.wide) / 2 || !seen(...p.a)) continue;
      out.push({ what: "others", group: groupOf(p.of), with: q.of, most: 1, of: 1, at: [Math.round(p.a[0]), Math.round(p.a[1])] });
    }
  return out;
}
const moving = (s: Scene, n: Mark, t: number) => {
  const was = momentOf(s, Math.max(0, t - 0.25)).marks.find((q) => q.group === n.group && q.index === n.index);
  return !!was && Math.hypot(was.x - n.x, was.y - n.y) > 1;
};
/** The span afloat of this second is one the studio wrote for a `cross`, and the scene does not say how the men go over. */
const mayCross = (s: Scene, g: Group, t: number): boolean => (s.file.intents ?? []).some((x) => x.group === g.id && x.do === "cross" && !x.how && t >= at(s, x.from) - 1e-6 && t <= at(s, x.to!) + 1e-6);
const at = (s: Scene, w: string) => timeOf(w, s.beats);

/** Every fault of what the scene shows, or of these seconds alone; `banks` gets who stands on the wrong bank of a river. */
export function standFaults(s: Scene, g: CheckGround, seconds?: readonly number[], banks: BankFault[] = []): Fault[] {
  const river = g.rivers?.lines.length ? bankLook(s, g.rivers, g.on) : null;
  const sides = new Map<string, BankFault>();
  const open = new Map<string, Fault>();
  const out: Fault[] = [];
  const look = (t: number, step: number) => {
    const now = new Set<string>();
    const m = momentOf(s, t);
    const plan = planAt(s, g.on, t, undefined, m);
    const beside = new Set<string>();
    for (const f of river?.(t, m, plan) ?? []) {
      const key = `${f.what} ${f.group} ${f.river} ${f.says}`;
      beside.add(key);
      const was = sides.get(key);
      if (!was) sides.set(key, { ...f, from: t, to: t + step });
      else (was.to = t + step), f.most > was.most && Object.assign(was, { most: f.most, of: f.of, at: f.at });
    }
    for (const [key, f] of sides) if (!beside.has(key)) banks.push(f), sides.delete(key);
    for (const f of faultsAt(s, g, t, m, plan)) {
      const key = `${f.what} ${f.group} ${f.with}`;
      now.add(key);
      const was = open.get(key);
      if (!was) open.set(key, { ...f, from: t, to: t + step });
      else {
        was.to = t + step;
        if (f.most > was.most) Object.assign(was, { most: f.most, of: f.of, at: f.at });
      }
    }
    for (const [key, f] of open) if (!now.has(key)) out.push(f), open.delete(key);
  };
  const close = () => {
    out.push(...open.values());
    open.clear();
    banks.push(...sides.values());
    sides.clear();
  };
  if (seconds) for (const t of seconds) look(t, 10), close();
  else
    for (const [a, b] of shownSpans(s)) {
      for (let i = 0; a + i * LOOK <= b + 1e-9; i++) look(Math.round((a + i * LOOK) * 1000) / 1000, LOOK);
      close();
    }
  return out.filter((f) => f.to - f.from >= PASSING[f.what] - 1e-6).sort((p, q) => p.from - q.from || p.group.localeCompare(q.group));
}

/** The faults as sentences, one for each group and kind of wrong. Their wording is fixed: src/studio/german.ts says them in German. */
export function standProblems(s: Scene, faults: readonly Fault[]): string[] {
  const beatAt = (t: number) => s.beats.find((b) => t >= b.start && t < b.end)?.id ?? s.beats.at(-1)?.id;
  const by = Map.groupBy(faults, (f) => `${f.what} ${f.group} ${f.what === "city" ? f.with : groupOf(f.with)}`);
  return [...by.values()].map((list) => {
    const f = list.reduce((a, b) => (b.most > a.most ? b : a));
    const when = `${list.slice(0, 6).map((x) => `${x.from.toFixed(1)}–${x.to.toFixed(1)} s (${beatAt(x.from)})`).join(", ")}${list.length > 6 ? `, and ${list.length - 6} more` : ""}`;
    const many = `up to ${f.most} of ${f.of}`;
    if (f.what === "water") return `group ${f.group}: ${many} stand in the water at ${when}; first at ${f.at.join(", ")}. Say \`afloat\` with why if they are carried, or \`how\` on the crossing`;
    if (f.what === "river") return `group ${f.group}: ${many} stand in a river or on its other bank at ${when}; first at ${f.at.join(", ")}. Move its place, or say \`stands\` with why if the army is just crossing`;
    if (f.what === "mountains") return `group ${f.group}: ${many} camp in high mountains at ${when}; first at ${f.at.join(", ")}. Say \`stands\` with why if the story has them there`;
    if (f.what === "city") return `group ${f.group}: ${many} stand on the city ${f.with} at ${when}; first at ${f.at.join(", ")}. Say \`stands\` with why if they are inside`;
    return `group ${f.group}: ${many} stand in group ${groupOf(f.with)} at ${when}; first at ${f.at.join(", ")}. Move one of them, or say \`stands\` with why`;
  });
}

/** Where the studio helped an army of men to its place (`notes`), and where it found none (`problems`). */
export function movedProblems(s: Scene, on: Footing): { problems: string[]; notes: string[] } {
  const [problems, notes]: [string[], string[]] = [[], []];
  if (!on.map) return { problems, notes };
  const shown = shownSpans(s);
  for (const g of s.file.groups) {
    for (const q of helped(s, g.id, on, shown)) {
      const when = `at ${q.t.toFixed(1)} s`;
      if (q.what === "none") problems.push(`group ${g.id}: no room for the army ${when} within the width of its camp: water, a river, mountains, a city or another army is in the way. Move its place, or say \`afloat\` or \`stands\` with why`);
      else notes.push(`group ${g.id}: ${q.what === "moved" ? `the men stand ${Math.round(q.km)} km beside their place` : q.what === "closer" ? "the men stand closer together" : `one man stands for ${q.per} soldiers`} ${when}, for want of room`);
    }
  }
  return { problems: [...new Set(problems)], notes: [...new Set(notes)] };
}

/** Everything the ground says against a scene, or against these seconds of it; `notes`: where the studio helped. */
export function placementProblems(root: string, s: Scene, seconds?: readonly number[]): { problems: string[]; notes: string[] } {
  const g = checkGround(root, s.file.stage);
  const moved = movedProblems(s, g.on);
  const near = (list: readonly string[]) => (seconds ? [] : list);
  // The middle of a unit may pass a ditch: its men are looked at below.
  const middles = groundSpans(s, g.drawn, undefined, seconds).filter((q) => seconds || q.to - q.from >= PASSING.water || !(q.element.startsWith("counter.") && q.want === "land"));
  const banks: BankFault[] = [];
  const stand = standProblems(s, standFaults(s, g, seconds, banks));
  return { problems: [...groundProblems(s, middles), ...stand, ...bankProblems(s, lasting(banks).sort((p, q) => p.from - q.from)), ...near(moved.problems)], notes: [...near(moved.notes)] };
}
