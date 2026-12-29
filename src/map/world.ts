/**
 * Who held what, and when, on a campaign map: worked out from the events of the story, never written down by year (#522).
 *
 * The beginning stands with the thing itself: a place's in its entity (`begins`), an area's in the realm file (`begins`).
 * From there an event says what it changes: `"changes": [{ "place": "capua", "holder": "carthage", "facts": ["capua-treaty"] }]`.
 * The state after an event is the beginning with every change up to that event, in story order. The same events give the
 * same state for cities and areas, so the two cannot drift apart.
 *
 * Shared by Node (checks, tests) and the page (served under /geo/): plain code that imports the settings alone.
 */
import { CAPITALS } from "../scene/settings.ts";

/** What an event changes about one place or one area. What it does not say stays as it was. */
export interface Change {
  place?: string;
  area?: string;
  /** Who holds it from now on (a key of the realm file's `sides`, or a name of its own such as "syracuse"). */
  holder?: string;
  /** Areas: held outright, or the land of an ally. */
  kind?: "ruled" | "allied";
  besieged?: boolean;
  /** With `besieged`: whose siege it is, as `holder` names them. */
  by?: string;
  facts: string[];
}
/** How a place or an area stood before the first event that changes it. */
export interface Begins {
  holder: string;
  kind?: "ruled" | "allied";
  facts?: string[];
  /** Why it is shown so where no fact says it yet. */
  assume?: string;
}
/** One event of the story, as the map and the page need it. */
export interface Step {
  id: string;
  title: string;
  /** Years BC ("216", "216-08"); absent where no source gives a time. */
  date?: { from: string; to?: string; sure: string };
  place?: string;
  facts: string[];
  episodes: { number: number; title: string }[];
  changes?: Change[];
  /** Who stood at the event's place in person, and the facts that say so. Absent: nobody has judged it yet. */
  there?: { who: string; from: string[] }[];
}
/** The men with a commander from one event to another (only at the first without `until`), and the facts that count them. */
export interface Army {
  who: string;
  at: string;
  until?: string;
  foot?: number;
  horse?: number;
  facts: string[];
}
export interface World {
  /** What data/map/armies.json says. */
  armies?: Army[];
  /** Every event in story order. */
  steps: Step[];
  /** The places an entity says the beginning of, or an event changes or happens at. */
  places: Record<string, { name: string; begins?: Begins; at?: [number, number]; /** The spot is the studio's guess, and why. */ guess?: string }>;
  /** The names of people, by the id of their entity. */
  people?: Record<string, string>;
}
/** How one thing stands: who holds it, and since which event (none: since the beginning). */
export interface Held {
  holder: string;
  kind: "ruled" | "allied";
  besieged: boolean;
  /** Whose siege it is, where an event says so. */
  by?: string;
  since?: string;
  facts: string[];
}
export interface State {
  places: Record<string, Held>;
  areas: Record<string, Held>;
}
export type BeginningAreas = readonly { id: string; begins?: Begins }[];

const first = (b: Begins): Held => ({ holder: b.holder, kind: b.kind ?? "ruled", besieged: false, facts: b.facts ?? [] });

function state(world: World, areas: BeginningAreas, steps: readonly Step[]): State {
  const s: State = {
    places: Object.fromEntries(Object.entries(world.places).flatMap(([id, p]) => (p.begins ? [[id, first(p.begins)]] : []))),
    areas: Object.fromEntries(areas.flatMap((a) => (a.begins ? [[a.id, first(a.begins)]] : []))),
  };
  for (const e of steps) for (const c of e.changes ?? []) {
    const [list, id] = c.place ? [s.places, c.place] : [s.areas, c.area!];
    const was = list[id];
    const holder = c.holder ?? was?.holder;
    // A siege of a place whose holder nobody has written down yet says nothing the map could draw.
    if (!holder) continue;
    const taken = c.holder !== undefined && c.holder !== was?.holder;
    // A new holder ends a siege, unless the event says otherwise.
    const besieged = c.besieged ?? (taken ? false : was?.besieged ?? false);
    const by = c.by ?? was?.by;
    list[id] = { holder, kind: c.kind ?? (taken ? "ruled" : was?.kind ?? "ruled"), besieged, ...(besieged && by ? { by } : {}), since: e.id, facts: c.facts };
  }
  return s;
}

/** Whether an event is over: after an event of the story, or at the end of a year BC. */
export function isPast(world: World, event: string, then: { after: string | null } | { year: number }): boolean {
  const i = world.steps.findIndex((e) => e.id === event);
  if ("after" in then) return i >= 0 && then.after !== null && i <= world.steps.findIndex((e) => e.id === then.after);
  const date = world.steps[i]?.date;
  return !!date && Number.parseInt(date.to ?? date.from) >= then.year;
}

/** The state after an event of the story; `null` for the beginning, before the first one. */
export function stateAfter(world: World, areas: BeginningAreas, event: string | null): State {
  if (event === null) return state(world, areas, []);
  const i = world.steps.findIndex((e) => e.id === event);
  if (i < 0) throw new Error(`no event "${event}" in the story`);
  return state(world, areas, world.steps.slice(0, i + 1));
}

/** The state at the end of a year BC: every change whose event was over by then. An event without a date changes nothing here. */
export function stateInYear(world: World, areas: BeginningAreas, year: number): State {
  return state(world, areas, world.steps.filter((e) => e.date && Number.parseInt(e.date.to ?? e.date.from) >= year));
}

/** What happened to one place or area, in story order. */
export const historyOf = (world: World, what: { place?: string; area?: string }) =>
  world.steps.flatMap((e) => (e.changes ?? []).filter((c) => (what.place ? c.place === what.place : c.area === what.area)).map((change) => ({ step: e, change })));

/** The first event that reaches a place: before it the viewer does not see the city. -1: the story never does. */
export function introducedAt(world: World, place: string): number {
  return world.steps.findIndex((e) => e.place === place || e.changes?.some((c) => c.place === place));
}

/** Where a person was last seen: at which event, at which place, by which facts. */
export interface Seen {
  event: string;
  index: number;
  place: string;
  facts: string[];
}
/**
 * Where each person stands after event number `i`: at the place of the last event that has him there. Nothing is said of the
 * way between two events. A person no event has reached yet is absent.
 */
export function seenAt(world: World, i: number): Record<string, Seen> {
  const out: Record<string, Seen> = {};
  for (const [index, e] of world.steps.slice(0, i + 1).entries()) if (e.place) for (const t of e.there ?? []) out[t.who] = { event: e.id, index, place: e.place, facts: t.from };
  return out;
}

/** How many years the story may be silent about someone who still stands on the map. */
export const SILENT_YEARS = 3;
/**
 * Who of them stands on the map after event number `i`. At his event everybody does. Afterwards only who is seen again within
 * SILENT_YEARS: the fallen do not stand on, nor does anyone wait for years where he was once.
 */
export function standsAt(world: World, i: number): Record<string, Seen> {
  // An event without a date takes the year of the last one before it that has one.
  const year = (k: number): number => {
    const d = world.steps.slice(0, k + 1).findLast((e) => e.date)?.date;
    return d ? Number.parseInt(d.from) : Infinity;
  };
  return Object.fromEntries(Object.entries(seenAt(world, i)).filter(([who, s]) => {
    if (s.index === i) return true;
    const next = world.steps.findIndex((e, k) => k > i && !!e.place && e.there?.some((t) => t.who === who));
    return next >= 0 && !(year(s.index) - year(next) > SILENT_YEARS);
  }));
}

/** The army with each commander who stands on the map after event number `i`. */
export function armiesAt(world: World, i: number): Record<string, Army> {
  const n = (id: string) => world.steps.findIndex((e) => e.id === id);
  const on = standsAt(world, i);
  return Object.fromEntries((world.armies ?? []).filter((a) => on[a.who] && n(a.at) <= i && i <= n(a.until ?? a.at)).map((a) => [a.who, a]));
}
/** What is wrong with the armies: a number no checked fact gives, somebody who does not stand there, two numbers at once. */
export function armyProblems(world: World, checked: (fact: string) => boolean): string[] {
  const out: string[] = [];
  const n = (id: string) => world.steps.findIndex((e) => e.id === id);
  for (const [k, a] of (world.armies ?? []).entries()) {
    const err = (text: string) => out.push(`${a.who} at "${a.at}": ${text}`);
    const [from, to] = [n(a.at), n(a.until ?? a.at)];
    if (from < 0 || to < from) {
      err(`"at" and "until" are events of the story, in this order`);
      continue;
    }
    if (![a.foot ?? 0, a.horse ?? 0].every((v) => Number.isInteger(v) && v >= 0) || !(a.foot || a.horse)) err('say "foot" or "horse" in whole numbers');
    if (!a.facts?.length) err("name the facts that give the number");
    for (const f of a.facts ?? []) if (!checked(f)) err(`"${f}" is not a fact the verifier found supported`);
    if (!standsAt(world, from)[a.who]) err("does not stand on the map then");
    if (world.armies!.some((b, j) => j > k && b.who === a.who && n(b.at) <= to && n(b.until ?? b.at) >= from)) err("has two numbers at once");
  }
  return out;
}

/** What is wrong with the changes the events make: things or holders nobody knows, no fact, two answers in one event, nothing new. */
export function changeProblems(world: World, areas: BeginningAreas, sides: readonly string[], factExists: (id: string) => boolean): { event: string; level: "error" | "warning"; text: string }[] {
  const out: { event: string; level: "error" | "warning"; text: string }[] = [];
  const holders = new Set([...sides, ...Object.keys(world.places)]);
  const known = new Set(areas.map((a) => a.id));
  for (const [i, e] of world.steps.entries()) {
    if (e.changes === undefined) continue;
    const err = (text: string) => out.push({ event: e.id, level: "error", text });
    if (!Array.isArray(e.changes)) {
      err('"changes" must be a list of { "place" or "area", "holder", "facts" }');
      continue;
    }
    const seen = new Set<string>();
    const before = state(world, areas, world.steps.slice(0, i));
    for (const [k, c] of e.changes.entries()) {
      const at = `changes/${k + 1}`;
      if (!c || !c.place === !c.area) {
        err(`${at} names a "place" or an "area", one of them`);
        continue;
      }
      const id = (c.place ?? c.area)!;
      if (c.place ? !world.places[id] : !known.has(id)) err(`${at}: no ${c.place ? "place" : "area of a realm file"} "${id}"`);
      if (seen.has(id)) err(`${at}: says two things about "${id}"`);
      seen.add(id);
      if (c.holder === undefined && c.besieged === undefined && c.kind === undefined) err(`${at}: says nothing that changes ("holder", "kind" or "besieged")`);
      if (c.holder !== undefined && !holders.has(c.holder)) err(`${at}: nobody called "${c.holder}" can hold a place`);
      if (c.by !== undefined && !(c.besieged && holders.has(c.by) && c.by !== (c.holder ?? before.places[id]?.holder))) err(`${at}: "by" says who besieges the place: another side than its holder, with "besieged": true`);
      if (c.kind !== undefined && !["ruled", "allied"].includes(c.kind)) err(`${at}: "kind" is ruled or allied`);
      if (!Array.isArray(c.facts) || !c.facts.length) err(`${at}: name the facts that say so`);
      else for (const f of c.facts) if (!factExists(f)) err(`${at}: "${f}" is not a fact`);
      const was = (c.place ? before.places : before.areas)[id];
      if (was && c.holder === was.holder && (c.kind ?? was.kind) === was.kind && (c.besieged ?? was.besieged) === was.besieged) out.push({ event: e.id, level: "warning", text: `${at}: "${id}" already stood so before this event` });
    }
  }
  return out;
}

const SHOWS = ["hidden", "visible", "named", "lit", "large"] as const;
/**
 * What the viewer sees of each city after event number `i` when no scene says so: the two capitals always, every other city
 * from the first event that reaches it, with its name. What the owner chose (`shows`) wins from its event on, until he
 * chooses again.
 */
export function looksAt(world: World, cities: readonly string[], shows: readonly { after: string; show: Record<string, string> }[], i: number): Record<string, (typeof SHOWS)[number]> {
  const at = new Map(world.steps.map((e, k) => [e.id, k]));
  const chosen = shows.filter((s) => (at.get(s.after) ?? Infinity) <= i).sort((a, b) => at.get(a.after)! - at.get(b.after)!);
  return Object.fromEntries(cities.map((id) => {
    const own = chosen.findLast((s) => id in s.show)?.show[id];
    if (own) return [id, own as (typeof SHOWS)[number]];
    const first = introducedAt(world, id);
    return [id, CAPITALS.includes(id) || (first >= 0 && first <= i) ? "named" : "hidden"];
  }));
}
