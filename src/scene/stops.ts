/**
 * Where every army stops (#894, the rule for every new and changed storyboard since 30 Dec 2026). `content/stops/SCRIPT.json`
 * says of each stop on the campaign map where it is, what ground lies there, what the men do and what it rests on, and this
 * file holds it against the map, the scene or storyboard it belongs to, and the film before. It works from the storyboard on,
 * before anything is drawn, and once there are sketches or scenes it holds those against it too. The format: docs/features/scenes/formats.md#stops.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Land, LANDS, type LandMap, landAt, readLand } from "../map/land.ts";
import { forward, inverse, type Projection } from "../map/projection.ts";
import { readGround } from "../map/ground-pack.ts";
import type { World } from "../map/world.ts";
import type { Rivers } from "../web/ground.ts";
import { type Course, linesOf, sideOf } from "./banks.ts";
import type { Brief } from "./brief.ts";
import { MAP_CELL } from "./block-ground.ts";
import { momentOf, type Pair, type Scene, timeOf } from "./model.ts";
import { picturesOf } from "./pictures.ts";
import { shownSpans } from "./shown.ts";

export const DOING = ["camp", "halt", "march", "wait", "guard", "watch", "fight", "aboard"] as const;
export const CAME = ["march", "voyage", "time"] as const;
/** Two places nearer than this are one place on a map this wide, in metres. */
export const SAME_PLACE = 10_000;
/** This near a river the stop says on which bank it is, in metres; rivers with less land above them do not count, km². */
const RIVERSIDE = 12_000;
const RIVER_KM2 = 7300;
/** No army marches farther in a day, in metres: the check of the marches in a scene (intents.ts) has the same number. */
const DAY = 50_000;

export interface Based {
  facts?: string[];
  /** What of it no source says: then it is a guess, and the map marks it. */
  assume?: string;
}
/** So far east and north of a place with a name (below zero: west and south); or so far up a river from its mouth, beside it. */
export type StopPlace = { near: string; east_km?: number; north_km?: number } | { river: string; up_km: number; off_km?: number };
export interface Stop extends Based {
  id: string;
  /** An entity, or a name the sources give. */
  army: string;
  /** A part that stands somewhere else, such as the waiting ships: it is followed by itself and not handed over. */
  part?: string;
  /** The second of a scene, or the card of the storyboard; the group or the entry of its cast, where the card has a cast. */
  on: { scene: string; group: string; at: string } | { card: string; cast?: string };
  /** The event of the story it belongs to: its place in time. */
  event: string;
  place: StopPlace;
  /** On which bank of each river near it. */
  banks?: { river: string; bank: "left" | "right" }[];
  ground: Land;
  doing: (typeof DOING)[number];
  /** Why it stands on steep slopes or in high mountains. */
  why?: string;
  /** How it came here from its last stop, when that was elsewhere. */
  came?: Based & { how: (typeof CAME)[number]; days?: number };
}
export interface Stops {
  format: 1;
  script: string;
  /** The widest map of the script; stops told on its other wide maps lie on it too. */
  stage: string;
  /** The script of the film before, whose last stops this one takes over. */
  after?: string;
  /** Without `after`: why nothing is taken over. */
  begins?: string;
  /** The beats or cards looked at: everybody in them has a stop. */
  covers: string[];
  rivers: { id: string; name: string; through: [number, number]; either?: string }[];
  stops: Stop[];
  /** Who is in a picture but never stands in it, such as an army of old that only passes, and why. */
  passing?: { card: string; cast?: string; why: string }[];
  /** Armies of the film before that this one does not show, and why. */
  leaves?: { army: string; why: string }[];
}
/** What the check needs to know; read once by `stopsContext`. */
export interface StopsContext {
  land: LandMap;
  rivers: Rivers;
  world: Pick<World, "steps" | "places">;
  metres: (lonlat: readonly [number, number]) => Pair;
  fact: (id: string) => boolean;
  before: (script: string) => Stops | null;
  scene: (id: string) => Scene;
  brief: (script: string) => Brief | null;
  /** What is drawn of a script on wide maps: its scenes, else its sketches, each with its places turned into metres of this stage. */
  drawings?: (script: string) => Drawing[];
}
export interface Drawing {
  name: string;
  scene: Scene;
  /** The seconds looked at for a card. */
  at: (card: string) => number[];
  here: (p: Pair) => Pair;
}
export interface StopAt {
  stop: Stop;
  at: Pair;
  guess: boolean;
}

const far = (a: Pair, b: Pair) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const km = (m: number) => `${Math.round(m / 1000)} km`;
export const armyKey = (s: Stop) => `${s.army}${s.part ? ` (${s.part})` : ""}`;

/** A river's line as the file names it, from its source down to its mouth. */
function courseOf(f: Stops, c: StopsContext, id: string): Course {
  const r = f.rivers.find((q) => q.id === id);
  if (!r) throw new Error(`no river "${id}" in "rivers"`);
  const line = linesOf(c.rivers).of(c.metres(r.through));
  if (!line) throw new Error("the stage draws no river");
  return line.course;
}
/** The place in stage metres, or what of it cannot be read. */
export function placeOf(f: Stops, c: StopsContext, s: Stop): Pair {
  const p = s.place;
  if ("near" in p) {
    const at = c.world.places[p.near]?.at;
    if (!at) throw new Error(`no place "${p.near}" with a spot on the map`);
    const [x, y] = c.metres(at);
    return [Math.round(x + 1000 * (p.east_km ?? 0)), Math.round(y + 1000 * (p.north_km ?? 0))];
  }
  const line = [...courseOf(f, c, p.river)].reverse();
  const bank = s.banks?.find((b) => b.river === p.river)?.bank;
  if (!bank) throw new Error(`a place up the river ${p.river} needs its bank in "banks"`);
  let left = 1000 * p.up_km;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!];
    const d = far(a, b);
    if (left > d) {
      left -= d;
      continue;
    }
    const u = d ? left / d : 0;
    // Off the river at a right angle to its way over a few kilometres, not to one bend of it.
    const [lo, hi] = [line[Math.max(0, i - 6)]!, line[Math.min(line.length - 1, i + 6)]!];
    const n = far(lo, hi) || 1;
    // Looking upstream the left bank is on the right hand.
    const side = (bank === "left" ? 1 : -1) * 1000 * (p.off_km ?? 2);
    return [Math.round(a[0] + (b[0] - a[0]) * u + (side * (hi[1] - lo[1])) / n), Math.round(a[1] + (b[1] - a[1]) * u - (side * (hi[0] - lo[0])) / n)];
  }
  throw new Error(`the river ${p.river} is drawn ${km(1000 * p.up_km - left)} long; ${p.up_km} km lies beyond it`);
}
/** A spot nobody has handed down makes every place told by it a guess. */
const guessed = (c: StopsContext, s: Stop) => !!s.assume?.trim() || ("near" in s.place && !!c.world.places[s.place.near]?.guess);
/** The stops whose place can be read, in the order of the file. */
export const stopsAt = (f: Stops, c: StopsContext): StopAt[] => f.stops.flatMap((stop) => {
  try {
    return [{ stop, at: placeOf(f, c, stop), guess: guessed(c, stop) }];
  } catch {
    return [];
  }
});
/** Where each army stands at the end; its parts are not handed over. */
export const lastStops = (list: readonly StopAt[]): Map<string, StopAt> => new Map(list.filter((s) => !s.stop.part).map((s) => [s.stop.army, s]));

const TROOPS = /^(counter\.|(camp|ship|boat|raft|elephant)$)/;

/** Everything wrong with the stops of one script. */
export function stopProblems(f: Stops, c: StopsContext): string[] {
  const out: string[] = [];
  const based = (at: string, b: Based) => {
    if (!b.facts?.length && !b.assume?.trim()) out.push(`${at}: name the facts it rests on, or say in "assume" what is guessed`);
    for (const x of b.facts ?? []) if (!c.fact(x)) out.push(`${at}: no fact "${x}"`);
  };
  const order = (id: string) => c.world.steps.findIndex((e) => e.id === id);
  const placed = new Map<Stop, Pair>();
  const ids = new Set<string>();
  for (const s of f.stops) {
    const at = `stop ${s.id}`;
    if (!s.id || ids.has(s.id)) out.push(`${at}: needs an id of its own`);
    ids.add(s.id);
    // The four things.
    for (const [k, what] of [["place", "where it is"], ["ground", "what ground lies there"], ["doing", "what the men do there"], ["army", "whose it is"], ["event", "the event it belongs to"]] as const) if (!s[k]) out.push(`${at}: say in "${k}" ${what}`);
    based(at, s);
    if (s.doing && !DOING.includes(s.doing)) out.push(`${at}: "doing" is one of ${DOING.join(", ")}, not "${s.doing}"`);
    if (s.event && order(s.event) < 0) out.push(`${at}: no event "${s.event}" in the story`);
    if (s.came) {
      if (!CAME.includes(s.came.how)) out.push(`${at}: it came by ${CAME.join(", ")}, not "${s.came.how}"`);
      based(`${at}, "came"`, s.came);
    }
    if (!s.place) continue;
    let p: Pair;
    try {
      placed.set(s, (p = placeOf(f, c, s)));
    } catch (e) {
      out.push(`${at}: ${(e as Error).message}`);
      continue;
    }
    if ("near" in s.place && c.world.places[s.place.near]?.guess && !s.assume?.trim()) out.push(`${at}: the spot of "${s.place.near}" is itself a guess of the studio, so say in "assume" what is guessed`);
    // The ground as the map has it.
    const is = landAt(c.land, ...p);
    if (!is) out.push(`${at}: lies off the map`);
    else if (is === "water" && s.doing !== "aboard") out.push(`${at}: the men stand in the water at ${p.join(", ")}`);
    else if (s.doing === "aboard" && is !== "water") out.push(`${at}: the men are aboard, but the map has ${is} at ${p.join(", ")}`);
    else if (s.ground && is !== s.ground) out.push(`${at}: says "${s.ground}", but the map has "${is}" at ${p.join(", ")}. Move it, or correct the ground (${LANDS.join(", ")})`);
    if ((is === "steep" || is === "high") && !s.why?.trim()) out.push(`${at}: stands on ${is === "high" ? "high mountains" : "steep slopes"}. Say in "why" what in the story has the men there, or move it`);
    // Its bank, beside every large river.
    if (is === "water") continue;
    const told = new Set<number>();
    for (const r of f.rivers) {
      const line = linesOf(c.rivers).of(c.metres(r.through));
      if (!line) continue;
      for (const i of line.lines) told.add(i);
      if (r.either) continue;
      const { d, bank } = sideOf(line.course, p);
      const says = s.banks?.find((b) => b.river === r.id)?.bank;
      if (d > RIVERSIDE || !bank) {
        if (says && d > RIVERSIDE) out.push(`${at}: names a bank of the ${r.name}, but lies ${km(d)} away from it`);
      } else if (!says) out.push(`${at}: lies ${km(d)} beside the ${r.name} and does not say on which bank. The map has it on the ${bank} one`);
      else if (says !== bank) out.push(`${at}: belongs on the ${says} bank of the ${r.name}, but the map has it on the ${bank} one`);
    }
    for (const b of s.banks ?? []) if (!f.rivers.some((r) => r.id === b.river)) out.push(`${at}: no river "${b.river}" in "rivers"`);
    c.rivers.lines.forEach((l, i) => {
      if (told.has(i) || Math.max(...l.km2) < RIVER_KM2) return;
      const q = l.points.find((q, k) => l.km2[k]! >= RIVER_KM2 && far([q[0], q[1]], p) <= RIVERSIDE);
      if (q) out.push(`${at}: lies beside a river at ${q.map(Math.round).join(", ")} that "rivers" does not name`);
    });
  }
  // No silent moves: from stop to stop, and from the film before.
  const before = f.after ? c.before(f.after) : null;
  if (!f.after && !f.begins?.trim()) out.push('name in "after" the script of the film before, or say in "begins" why nothing is taken over');
  if (f.after && !before) out.push(`the film before, ${f.after}, has no stops: content/stops/${f.after}.json`);
  const handed = before ? lastStops(stopsAt(before, c)) : new Map<string, StopAt>();
  const last = new Map<string, { stop: Stop; at: Pair; from: string }>([...handed].map(([k, v]) => [k, { stop: v.stop, at: v.at, from: `the film before (${f.after}, ${v.stop.id})` }]));
  const from = new Map<Stop, Pair>();
  for (const s of f.stops) {
    const p = placed.get(s);
    if (!p) continue;
    const was = last.get(armyKey(s));
    last.set(armyKey(s), { stop: s, at: p, from: `stop ${s.id}` });
    from.set(s, was?.at ?? p);
    if (!was) continue;
    const d = far(was.at, p);
    if (d > SAME_PLACE && !s.came) out.push(`stop ${s.id}: ${armyKey(s)} stands ${km(d)} from where ${was.from} left it. Name the march, the voyage or the jump in time in "came", or let it stand there`);
    if (s.came?.days !== undefined && s.came.how === "march" && d > DAY * s.came.days) out.push(`stop ${s.id}: ${km(d)} in ${s.came.days} days is more than an army marches (${km(DAY)} a day)`);
    if (order(s.event) >= 0 && order(was.stop.event) > order(s.event)) out.push(`stop ${s.id}: its event ${s.event} comes before that of ${was.from}, ${was.stop.event}`);
  }
  for (const [army] of handed) if (!f.stops.some((s) => s.army === army && !s.part) && !f.leaves?.some((l) => l.army === army && l.why?.trim())) out.push(`${army} stood in the film before and has no stop here. Give it one, or say in "leaves" why this film does not show it`);
  // Everybody in the pictures has a stop, and stands where it says.
  const brief = f.stops.some((s) => s.on && "card" in s.on) ? c.brief(f.script) : null;
  const scenes = new Map<string, Scene>();
  for (const s of f.stops) {
    const at = `stop ${s.id}`;
    const on = s.on;
    if (!on) out.push(`${at}: say in "on" which card or which second of a scene it is`);
    else if ("card" in on) {
      if (!f.covers.includes(on.card)) out.push(`${at}: the card ${on.card} is not in "covers"`);
      const card = brief?.beats.find((b) => b.id === on.card);
      if (!card) out.push(`${at}: the storyboard has no card ${on.card}`);
      else if (on.cast || card.cast?.length ? !card.cast?.some((e) => e.id === on.cast) : false) out.push(`${at}: the storyboard has no "${on.cast ?? "?"}" on the card ${on.card}`);
    } else {
      try {
        if (!scenes.has(on.scene)) scenes.set(on.scene, c.scene(on.scene));
        const sc = scenes.get(on.scene)!;
        const g = sc.file.groups.find((q) => q.id === on.group);
        if (!g) out.push(`${at}: the scene ${on.scene} has no group "${on.group}"`);
        else if (g.for !== s.army) out.push(`${at}: the group ${on.group} is ${g.for ?? "nobody by name"}, not ${s.army}`);
        const m = momentOf(sc, timeOf(on.at, sc.beats)).marks.filter((n) => n.group === on.group && n.alpha > 0.3);
        const p = placed.get(s);
        if (g && !m.length) out.push(`${at}: the scene does not show ${on.group} at ${on.at}`);
        else if (g && p) {
          const mid: Pair = [m.reduce((a, n) => a + n.x, 0) / m.length, m.reduce((a, n) => a + n.y, 0) / m.length];
          if (far(mid, p) > SAME_PLACE) out.push(`${at}: the scene draws ${on.group} at ${mid.map(Math.round).join(", ")}, ${km(far(mid, p))} from the place written here`);
        }
      } catch (e) {
        out.push(`${at}: ${(e as Error).message}`);
      }
    }
  }
  const passes = (card: string, cast?: string) => f.passing?.some((q) => q.card === card && q.cast === cast && q.why?.trim());
  for (const b of brief ? brief.beats.filter((q) => f.covers.includes(q.id)) : []) {
    const here = f.stops.filter((s) => s.on && "card" in s.on && s.on.card === b.id);
    if (!b.cast?.length) {
      if (!here.length && !passes(b.id)) out.push(`card ${b.id}: has no stop. Give each army on it one, or say in "passing" why nobody stands there`);
    } else for (const e of b.cast) if (TROOPS.test(e.element) && !here.some((s) => "card" in s.on && s.on.cast === e.id) && !passes(b.id, e.id)) out.push(`card ${b.id}: ${e.id} has no stop. Give it one, or say in "passing" why it never stands`);
  }
  if (brief) for (const id of f.covers) if (!brief.beats.some((b) => b.id === id)) out.push(`"covers" names a card "${id}" the storyboard does not have`);
  for (const [name, sc] of scenes) for (const id of f.covers) {
    const beat = sc.beats.find((b) => b.id === id);
    if (!beat) {
      out.push(`"covers" names a beat "${id}" the scene ${name} does not have`);
      continue;
    }
    const t = beat.end - 0.1;
    if (!shownSpans(sc).some(([a, b]) => t >= a && t <= b)) continue;
    for (const g of new Set(momentOf(sc, t).marks.filter((n) => n.alpha > 0.3 && !n.page).map((n) => n.group))) {
      const of = sc.file.groups.find((q) => q.id === g)!;
      const has = f.stops.some((s) => s.on && "scene" in s.on && s.on.scene === name && s.on.group === g && timeOf(s.on.at, sc.beats) > beat.start - 1e-6 && timeOf(s.on.at, sc.beats) <= beat.end + 1 + 1e-6);
      if (TROOPS.test(of.element ?? "") && !has) out.push(`scene ${name}, beat ${id}: ${g} is in the picture at its end and has no stop`);
    }
  }
  if (brief) out.push(...drawnProblems(f, c, placed, from));
  return out;
}

/** How far to a way from one place to another. */
function offWay(p: Pair, a: Pair, b: Pair): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const u = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return far(p, [a[0] + u * dx, a[1] + u * dy]);
}
/** The pictures of the cards against their stops: an army stands at its stop of this card, or is on the way there from the last one. */
function drawnProblems(f: Stops, c: StopsContext, placed: ReadonlyMap<Stop, Pair>, from: ReadonlyMap<Stop, Pair>): string[] {
  const out: string[] = [];
  const drawings = c.drawings?.(f.script) ?? [];
  for (const card of f.covers) {
    const looks = drawings.flatMap((d) => d.at(card).map((t) => ({ d, marks: momentOf(d.scene, t).marks.filter((n) => n.alpha > 0.3) })));
    if (!looks.length) continue;
    const stops = f.stops.filter((s) => s.on && "card" in s.on && s.on.card === card && placed.has(s));
    for (const army of new Set(stops.map((s) => s.army))) {
      const mine = stops.filter((s) => s.army === army);
      let shown = false;
      for (const { d, marks } of looks) for (const g of d.scene.file.groups.filter((q) => q.for === army)) {
        const m = marks.filter((n) => n.group === g.id);
        if (!m.length) continue;
        shown = true;
        const mid = d.here([m.reduce((a, n) => a + n.x, 0) / m.length, m.reduce((a, n) => a + n.y, 0) / m.length]);
        // The road bends round what lies between two stops, so a long way has more room than a short one.
        const off = Math.min(...mine.map((s) => offWay(mid, from.get(s)!, placed.get(s)!) - far(from.get(s)!, placed.get(s)!) / 4));
        if (off > SAME_PLACE) out.push(`card ${card}: ${d.name} draws ${army} (${g.id}) at ${mid.map(Math.round).join(", ")}, ${km(Math.min(...mine.map((s) => far(mid, placed.get(s)!))))} from its stop and not on the way there`);
      }
      if (!shown) out.push(`card ${card}: ${[...new Set(looks.map((l) => l.d.name))].join(", ")} shows nobody who is ${army}. Say it in the group's "for", or draw it`);
    }
  }
  return [...new Set(out)];
}

/** Whether a stage is a wide map: cells above 100 m, as for the counted armies. */
export function isWide(root: string, stage: string): boolean {
  const file = join(root, "data", "map", `${stage}.json`);
  if (!existsSync(file)) return false;
  const s = JSON.parse(readFileSync(file, "utf8")) as { stage?: { cell?: number } };
  return (s.stage?.cell ?? 0) > MAP_CELL;
}
/** What of a storyboard decides where its armies stand on wide maps. When it changes, the board needs its stops. */
export const boardHash = (b: Pick<Brief, "beats">, wide: (stage: string) => boolean): string => createHash("sha256").update(JSON.stringify(b.beats.filter((x) => wide(x.stage)).map((x) => [x.id, x.stage, x.cast?.length ? x.cast : x.happens]))).digest("hex").slice(0, 16);
/** The storyboards from before the rule, each with its hash then: `data/stops-before.json`. */
export const boardsBefore = (root: string): Record<string, string> => {
  const file = join(root, "data", "stops-before.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { boards: Record<string, string> }).boards : {};
};
/** The rule: a new or changed storyboard has a stop for every wide card, before the owner sees it. */
export function boardProblems(id: string, b: Pick<Brief, "beats">, f: Stops | null, before: Record<string, string>, wide: (stage: string) => boolean): string[] {
  const cards = b.beats.filter((x) => wide(x.stage) && (!x.cast || x.cast.some((e) => TROOPS.test(e.element)))).map((x) => x.id);
  if (!cards.length || before[id] === boardHash(b, wide)) return [];
  const without = cards.filter((x) => !f?.covers.includes(x));
  if (!without.length) return [];
  const why = before[id] ? "changed since the rule of the stops" : "is new";
  return [`${why} and does not say where its armies stand on the wide map (${without.length} of ${cards.length} cards: ${without.slice(0, 5).join(", ")}${without.length > 5 ? " …" : ""}). Write content/stops/${id}.json (docs/features/scenes/formats.md#stops)`];
}

export const stopsDir = (root: string) => join(root, "content", "stops");
export const readStops = (root: string, script: string): Stops | null => {
  const file = join(stopsDir(root), `${script}.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Stops) : null;
};
export const stopFiles = (root: string): string[] => (existsSync(stopsDir(root)) ? readdirSync(stopsDir(root)).filter((x) => x.endsWith(".json")).map((x) => x.slice(0, -5)).sort() : []);
/** What the check needs of the repository for the stage of this file. */
export function stopsContext(root: string, stage: string, more: { world: World; fact: (id: string) => boolean; scene: (id: string, folder?: "scenes" | "sketches") => Scene }): StopsContext {
  const ground = readGround(root, stage);
  const land = readLand(root, stage);
  if (!ground || !land) throw new Error(`the stage ${stage} has no small map of its land. Run: npm run map -- build ${stage}, then npm run map -- land ${stage}`);
  const projectionOf = (name: string) => (JSON.parse(readFileSync(join(root, "data", "map", `${name}.json`), "utf8")) as { projection: Projection }).projection;
  const projection = projectionOf(stage);
  const brief = (id: string): Brief | null => {
    const file = join(root, "content", "briefs", `${id}.json`);
    return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Brief) : null;
  };
  const drawings = (script: string): Drawing[] => {
    const all = (folder: "scenes" | "sketches") => {
      const dir = join(root, "content", folder);
      return (existsSync(dir) ? readdirSync(dir).filter((x) => x.endsWith(".json")).sort() : []).flatMap((x): Drawing[] => {
        const file = JSON.parse(readFileSync(join(dir, x), "utf8")) as { script?: string; stage: string };
        if (file.script !== script || !isWide(root, file.stage)) return [];
        const name = x.slice(0, -5);
        const scene = more.scene(name, folder);
        const p = projectionOf(file.stage);
        const here = file.stage === stage ? (q: Pair) => q : (q: Pair): Pair => forward(projection, ...inverse(p, ...q));
        const at = (card: string) => {
          const b = scene.beats.find((q) => q.id === card);
          if (folder === "sketches") return picturesOf(name, scene).filter((q) => q.beat === card).map((q) => q.t);
          return b && shownSpans(scene).some(([from, to]) => b.end - 0.1 >= from && b.end - 0.1 <= to) ? [b.end - 0.1] : [];
        };
        return [{ name: `the ${folder === "scenes" ? "scene" : "sketch"} ${name}`, scene, at, here }];
      });
    };
    // A card that a scene shows is no longer held against its sketch.
    const scenes = all("scenes");
    return [...scenes, ...all("sketches").map((d) => ({ ...d, at: (card: string) => (scenes.some((q) => q.at(card).length) ? [] : d.at(card)) }))];
  };
  return { ...more, drawings, land, rivers: ground.rivers, metres: ([lon, lat]) => forward(projection, lon, lat), before: (id) => readStops(root, id), brief };
}
