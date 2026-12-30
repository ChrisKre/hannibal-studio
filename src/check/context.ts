/**
 * Events, entities and sites: the context above facts (decided 7 December 2026, #100; built in #105).
 *
 *   content/events/ID.json     something that happened once: the facts of every source that tell it, who, where, when, order
 *   content/entities/ID.json   a person, people, place or unit: its names, its facts at a time, where a place is today
 *   data/sites/ID.json         a spot on today's map, from a gazetteer or our own map, with provenance. Never a claim
 *
 * Facts stay as they are; these files only point at them. Formats are described in docs/features/facts-and-library/formats.md.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { copiedRun, type Fact, type Issue, type Project, type Source, sha256, VERDICTS } from "./content.ts";

/** How sure a date, a day or a place of an event is: a source states it, it is counted from stated facts, or it is a reading. */
export const TIME_SURE = ["stated", "reckoned", "guessed"] as const;
/** How sure an identification of an ancient place with a site on today's map is. `disputed` needs rival identifications. */
export const PLACE_SURE = ["certain", "likely", "guessed", "disputed"] as const;
export const ENTITY_KINDS = ["person", "people", "place", "unit"] as const;
export const PARTS_OF_DAY = ["dawn", "morning", "midday", "afternoon", "evening", "night"] as const;

/** A date before Christ: "218", "218-10" or "218-10-24" is 218 BC, October, the 24th (Julian calendar, as modern books give it). */
export type BCDate = string;

export interface Clock {
  campaign: string;
  day: number | [number, number];
  of?: number;
  sure: string;
}
export interface When {
  clock?: Clock;
  date?: { from: BCDate; to?: BCDate; sure: string };
  part?: string;
  from?: string[];
}
export interface Where {
  place: string;
  sure: string;
  from?: string[];
}
/** One of `who` who stood at the event's place at its time, and the facts that say so. */
export interface There {
  who: string;
  from: string[];
}
export interface Event {
  title: string;
  facts: string[];
  who?: string[];
  where?: Where;
  /** Left out: not judged yet. An empty list: judged, and no source puts any of `who` there. */
  there?: There[];
  when?: When;
  after?: string[];
  before?: string[];
  part_of?: string;
  disputed_by?: string[];
  topics?: string[];
  [k: string]: unknown;
}
export interface Identification {
  site: string;
  fact: string;
  sure: string;
  route?: string;
}
export type EntityFact = string | { fact: string; at?: string; from?: BCDate; to?: BCDate };
export interface Entity {
  kind: string;
  name: string;
  names?: Record<string, string>;
  identified_as?: Identification[];
  facts?: EntityFact[];
  [k: string]: unknown;
}
export interface Site {
  name: string;
  point?: [number, number];
  line?: [number, number][];
  area?: [number, number][];
  from: { gazetteer: string; id?: string; url?: string; licence: string };
}

/** Written only by `npm run verdict`, from the fact-verifier's report on an event's place and time. */
export interface EventVerdict {
  event: string;
  hash: string;
  verdict: (typeof VERDICTS)[number];
  reason: string;
  by: string;
  date: string;
}

// ── Dates before Christ ──────────────────────────────────────────────────────────────────────────────────────

const DATE = /^(\d{1,4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

/** Year, month and day of a date, or undefined if it is not one. */
export function parseDate(s: unknown): { y: number; m?: number; d?: number } | undefined {
  if (typeof s !== "string") return undefined;
  const m = s.match(DATE);
  if (!m) return undefined;
  const y = Number(m[1]);
  const mo = m[2] === undefined ? undefined : Number(m[2]);
  const d = m[3] === undefined ? undefined : Number(m[3]);
  if (y < 1 || (mo !== undefined && (mo < 1 || mo > 12)) || (d !== undefined && (d < 1 || d > 31))) return undefined;
  return { y, m: mo, d };
}

/** A number that sorts in time, for the first day a date can mean (`end`: the last). Earlier is smaller: 219 BC < 218 BC. */
export function dateKey(s: BCDate, end = false): number {
  const p = parseDate(s)!;
  return -p.y * 10000 + (p.m ?? (end ? 12 : 1)) * 100 + (p.d ?? (end ? 31 : 1));
}

/** The span of an event's date, as keys, or undefined if it has none. */
export function dateSpan(e: Event): [number, number] | undefined {
  const d = e.when?.date;
  if (!d || !parseDate(d.from) || (d.to !== undefined && !parseDate(d.to))) return undefined;
  return [dateKey(d.from), dateKey(d.to ?? d.from, true)];
}

/** The days of an event on its campaign clock, or undefined. */
export function daySpan(e: Event): [number, number] | undefined {
  const day = e.when?.clock?.day;
  if (typeof day === "number") return [day, day];
  if (Array.isArray(day) && day.length === 2) return [day[0], day[1]];
  return undefined;
}

// ── Reading the files ────────────────────────────────────────────────────────────────────────────────────────

/** Sites live in data/, with the map data: they are where a place is today, not what a source says. */
export function siteIds(root: string): string[] {
  const d = join(root, "data", "sites");
  return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort() : [];
}
export function readSite(root: string, id: string): Site | undefined {
  const f = join(root, "data", "sites", `${id}.json`);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Site) : undefined;
}

export const entityFactId = (x: EntityFact): string | undefined => (typeof x === "string" ? x : x && typeof x === "object" ? x.fact : undefined);

/** Every fact an event names: the facts that tell it, and those its place and time are reckoned from. Each once. */
export function eventFacts(e: Event): string[] {
  return [...new Set([...(e.facts ?? []), ...(e.where?.from ?? []), ...(e.when?.from ?? [])])].filter((x) => typeof x === "string");
}

// ── Checks ───────────────────────────────────────────────────────────────────────────────────────────────────

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** Checks one event against the facts, entities and other events. */
export function checkEvent(p: Project, id: string, e: Event): Issue[] {
  const out: Issue[] = [];
  const where = `events/${id}`;
  const err = (text: string) => out.push({ level: "error", where, text });
  const warn = (text: string) => out.push({ level: "warning", where, text });
  const fact = (fid: unknown, field: string) => {
    if (typeof fid !== "string") err(`${field} must name facts by id`);
    else if (!p.read<Fact>("facts", fid)) err(`${field} names "${fid}", which is not a fact`);
  };
  const entity = (eid: unknown, field: string, kinds?: readonly string[]) => {
    const en = typeof eid === "string" ? p.read<Entity>("entities", eid) : undefined;
    if (!en) err(`${field} names "${String(eid)}", which is not an entity in content/entities/`);
    else if (kinds && !kinds.includes(en.kind)) err(`${field} names "${eid}", which is a ${en.kind}, not a ${kinds.join(" or ")}`);
  };
  const event = (eid: unknown, field: string) => {
    if (typeof eid !== "string" || !p.read<Event>("events", eid)) err(`${field} names "${String(eid)}", which is not an event`);
    else if (eid === id) err(`${field} names the event itself`);
  };
  /** `from` must name the facts a stated or reckoned value rests on; a guess may rest on none, and is told as a guess. */
  const sure = (s: unknown, field: string, from: unknown) => {
    if (!TIME_SURE.includes(s as never)) err(`${field}.sure must be one of: ${TIME_SURE.join(", ")}`);
    else if (s !== "guessed" && !(strings(from) && from.length))
      err(`${field} is ${s}, so it needs "from": the facts that state it, or that it is reckoned from`);
  };

  if (p.read<Fact>("facts", id)) err("has the same id as a fact; give the event its own id, so that packets and queries can tell them apart");
  if (typeof e.title !== "string" || !e.title.trim()) err('needs a "title": what happened, in a few words');
  if (!strings(e.facts)) err('"facts" must be a list of fact ids: the facts of every source that tell this event');
  else {
    if (!e.facts.length) warn("no fact tells this event yet: it cannot be told in a script until one does");
    for (const f of e.facts) fact(f, "facts");
  }
  if (e.who !== undefined) {
    if (!strings(e.who)) err('"who" must be a list of entity ids');
    else for (const w of e.who) entity(w, "who");
  }
  if (e.where !== undefined) {
    if (!isObj(e.where)) err('"where" must be { "place", "sure", "from" }');
    else {
      entity(e.where.place, "where.place", ["place"]);
      sure(e.where.sure, "where", e.where.from);
      if (e.where.from !== undefined) for (const f of strings(e.where.from) ? e.where.from : [null]) fact(f, "where.from");
    }
  }
  if (e.there !== undefined) {
    if (!isObj(e.where)) err('"there" says who stood at the event\'s place, so it needs "where"');
    if (!Array.isArray(e.there)) err('"there" must be a list of { "who", "from" }');
    else {
      const stood = new Set<unknown>();
      for (const [i, x] of e.there.entries()) {
        const at = `there/${i + 1}`;
        if (!isObj(x)) {
          err(`${at} must be { "who", "from" }`);
          continue;
        }
        if (!strings(e.who) || !e.who.includes(x.who as string)) err(`${at} names "${String(x.who)}", who is not in the event's "who"`);
        if (stood.has(x.who)) err(`${at} names "${String(x.who)}" twice`);
        stood.add(x.who);
        if (!(strings(x.from) && x.from.length)) err(`${at} needs "from": the facts that put them at the place`);
        else
          for (const f of x.from) if (!eventFacts(e).includes(f)) err(`${at}.from names "${f}", which is not among the event's facts`);
      }
    }
  }
  if (e.when !== undefined) {
    const w = e.when;
    if (!isObj(w)) err('"when" must be { "clock", "date", "part", "from" }');
    else {
      if (!w.clock && !w.date) err('"when" needs a "clock" (a day of a campaign), a "date", or both');
      const from = w.from;
      if (from !== undefined) for (const f of strings(from) ? from : [null]) fact(f, "when.from");
      if (w.clock !== undefined) {
        const c = w.clock;
        if (!isObj(c) || typeof c.campaign !== "string" || !c.campaign) err('when.clock needs "campaign" and "day"');
        else {
          const days = daySpan(e);
          if (!days || !days.every((d) => Number.isInteger(d) && d >= 1) || days[0] > days[1]) err("when.clock.day must be a day from 1, or [first, last]");
          else if (c.of !== undefined && (!Number.isInteger(c.of) || days[1] > (c.of as number))) err(`when.clock.of must be a whole number of days, at least ${days[1]}`);
          sure(c.sure, "when.clock", from);
        }
      }
      if (w.date !== undefined) {
        const d = w.date;
        if (!isObj(d) || !parseDate(d.from) || (d.to !== undefined && !parseDate(d.to)))
          err('when.date needs "from" (and may have "to") as years before Christ: "218", "218-10" or "218-10-24"');
        else {
          const span = dateSpan(e)!;
          if (span[0] > span[1]) err(`when.date runs backwards: ${d.from} BC is after ${d.to} BC`);
          sure(d.sure, "when.date", from);
        }
      }
      if (w.part !== undefined && !PARTS_OF_DAY.includes(w.part as never)) err(`when.part must be one of: ${PARTS_OF_DAY.join(", ")}`);
    }
  }
  for (const k of ["after", "before", "disputed_by"] as const) {
    const v = e[k];
    if (v === undefined) continue;
    if (!strings(v)) err(`"${k}" must be a list of event ids`);
    else for (const x of v) event(x, k);
  }
  if (e.part_of !== undefined) event(e.part_of, "part_of");
  for (const r of strings(e.disputed_by) ? e.disputed_by : []) {
    const other = p.read<Event>("events", r);
    if (other && !(other.disputed_by ?? []).includes(id)) err(`disputed_by names "${r}", which does not name this event back`);
  }
  if (e.topics !== undefined && !strings(e.topics)) err('"topics" must be a list of words');
  // Order and time must agree where both are known.
  const mine = dateSpan(e);
  const myDays = daySpan(e);
  for (const [rel, other] of [...(strings(e.after) ? e.after : []).map((x) => ["after", x] as const), ...(strings(e.before) ? e.before : []).map((x) => ["before", x] as const)]) {
    const o = p.read<Event>("events", other);
    if (!o) continue;
    const theirs = dateSpan(o);
    if (mine && theirs && (rel === "after" ? mine[1] < theirs[0] : theirs[1] < mine[0])) err(`is ${rel} "${other}", but its date says otherwise`);
    const theirDays = daySpan(o);
    if (myDays && theirDays && e.when?.clock?.campaign === o.when?.clock?.campaign && (rel === "after" ? myDays[1] < theirDays[0] : theirDays[1] < myDays[0]))
      err(`is ${rel} "${other}", but its day on the ${e.when!.clock!.campaign} clock says otherwise`);
  }
  return out;
}

/** Checks one entity: its kind, names, facts at a time, and where a place is identified on today's map. */
export function checkEntity(p: Project, id: string, en: Entity): Issue[] {
  const out: Issue[] = [];
  const where = `entities/${id}`;
  const err = (text: string) => out.push({ level: "error", where, text });
  const warn = (text: string) => out.push({ level: "warning", where, text });
  if (!ENTITY_KINDS.includes(en.kind as never)) err(`"kind" must be one of: ${ENTITY_KINDS.join(", ")}`);
  if (typeof en.name !== "string" || !en.name.trim()) err('needs a "name": what the studio calls it');
  if (en.names !== undefined && (!isObj(en.names) || !Object.values(en.names).every((v) => typeof v === "string")))
    err('"names" must map a writer to what that writer calls it: { "polybius": "…" }');
  for (const [i, x] of (Array.isArray(en.facts) ? en.facts : en.facts === undefined ? [] : [null]).entries()) {
    const fid = entityFactId(x as EntityFact);
    if (!fid) {
      err(`facts/${i + 1} must be a fact id, or { "fact", "at", "from", "to" }`);
      continue;
    }
    if (!p.read<Fact>("facts", fid)) err(`facts/${i + 1} names "${fid}", which is not a fact`);
    if (isObj(x)) {
      if (x.at !== undefined && (typeof x.at !== "string" || !p.read<Event>("events", x.at))) err(`facts/${i + 1}: "at" names "${String(x.at)}", which is not an event`);
      for (const k of ["from", "to"] as const) if (x[k] !== undefined && !parseDate(x[k])) err(`facts/${i + 1}: "${k}" must be a year before Christ: "218", "218-10" or "218-10-24"`);
      if (parseDate(x.from) && parseDate(x.to) && dateKey(x.from as string) > dateKey(x.to as string, true)) err(`facts/${i + 1}: runs backwards in time`);
    }
  }
  const ids = en.identified_as;
  if (ids !== undefined) {
    if (en.kind !== "place") err('"identified_as" is only for places');
    if (!Array.isArray(ids)) err('"identified_as" must be a list of { "site", "fact", "sure" }');
    else {
      for (const [i, x] of ids.entries()) {
        const at = `identified_as/${i + 1}`;
        if (!isObj(x)) {
          err(`${at} must be { "site", "fact", "sure" }`);
          continue;
        }
        if (typeof x.site !== "string" || !readSite(p.root, x.site)) err(`${at}: "site" names "${String(x.site)}", which is not in data/sites/`);
        // An identification is a claim, usually a modern one: it rests on a fact with its passage, never on the site.
        if (typeof x.fact !== "string") err(`${at} needs "fact": the fact that makes this identification, with its passage`);
        else if (!p.read<Fact>("facts", x.fact)) err(`${at}: "fact" names "${x.fact}", which is not a fact`);
        if (!PLACE_SURE.includes(x.sure as never)) err(`${at}: "sure" must be one of: ${PLACE_SURE.join(", ")}`);
      }
      const disputed = ids.filter((x) => isObj(x) && x.sure === "disputed");
      if (disputed.length === 1) warn('one identification is "disputed", but no rival is listed beside it');
      if (ids.filter((x) => isObj(x) && x.sure === "certain").length > 1) err('more than one identification is "certain"');
    }
  }
  return out;
}

/** A site is map data: a point, line or area on today's map, with where it came from and under what licence. */
export function checkSite(id: string, s: Site): Issue[] {
  const out: Issue[] = [];
  const where = `data/sites/${id}`;
  const err = (text: string) => out.push({ level: "error", where, text });
  if (typeof s.name !== "string" || !s.name) err('needs a "name"');
  const lonLat = (c: unknown) => Array.isArray(c) && c.length === 2 && typeof c[0] === "number" && typeof c[1] === "number" && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90;
  const shapes = (["point", "line", "area"] as const).filter((k) => s[k] !== undefined);
  if (shapes.length !== 1) err('needs exactly one of "point" [lon, lat], "line" or "area" (lists of [lon, lat])');
  else if (s.point !== undefined ? !lonLat(s.point) : !(Array.isArray(s[shapes[0]]) && (s[shapes[0]] as unknown[]).length >= 2 && (s[shapes[0]] as unknown[]).every(lonLat)))
    err(`"${shapes[0]}" must be [lon, lat] in degrees${s.point === undefined ? ", at least two of them" : ""}`);
  const f = s.from;
  if (!isObj(f) || typeof f.gazetteer !== "string" || typeof f.licence !== "string" || !f.licence || (typeof f.id !== "string" && typeof f.url !== "string"))
    err('needs "from": { "gazetteer", "id" or "url", "licence" }. Coordinates are never cited to an ancient writer');
  return out;
}

/** `after`, `before` and `part_of` must not go round in a circle. One issue per circle found. */
export function checkOrder(p: Project): Issue[] {
  const out: Issue[] = [];
  const ids = p.ids("events");
  const read = (id: string) => {
    try {
      return p.read<Event>("events", id);
    } catch {
      return undefined;
    }
  };
  const next = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]));
  const parent = new Map<string, string>();
  for (const id of ids) {
    const e = read(id);
    if (!e) continue;
    for (const a of strings(e.after) ? e.after : []) next.get(a)?.add(id);
    for (const b of strings(e.before) ? e.before : []) if (next.has(b)) next.get(id)!.add(b);
    if (typeof e.part_of === "string") parent.set(id, e.part_of);
  }
  // Order: depth-first search, reporting each circle once.
  const state = new Map<string, 1 | 2>();
  const stack: string[] = [];
  const visit = (id: string) => {
    state.set(id, 1);
    stack.push(id);
    for (const n of next.get(id) ?? []) {
      if (state.get(n) === 1) out.push({ level: "error", where: `events/${n}`, text: `"after" and "before" go round in a circle: ${[...stack.slice(stack.indexOf(n)), n].join(" → ")}` });
      else if (!state.has(n)) visit(n);
    }
    stack.pop();
    state.set(id, 2);
  };
  for (const id of ids) if (!state.has(id)) visit(id);
  const seen = new Set<string>();
  for (const id of ids) {
    const chain = [id];
    let at = parent.get(id);
    while (at && !chain.includes(at)) {
      chain.push(at);
      at = parent.get(at);
    }
    if (at && at === id && !seen.has(id)) {
      chain.forEach((c) => seen.add(c));
      out.push({ level: "error", where: `events/${id}`, text: `"part_of" goes round in a circle: ${[...chain, id].join(" → ")}` });
    }
  }
  return out;
}

// ── The verifier on an event's place and time ───────────────────────────────────────────────────────────────

/**
 * What an event verdict covers: the title, who, where and when, who stood there, what the place is called, and each named fact's claim,
 * words and passages. undefined while a fact is missing or a passage has no text: then there is nothing to judge against.
 */
export function eventHash(p: Project, e: Event): string | undefined {
  const place = e.where ? p.read<Entity>("entities", e.where.place) : undefined;
  const parts = [JSON.stringify({ title: e.title, who: e.who ?? [], where: e.where ?? null, when: e.when ?? null, ...(e.there ? { there: e.there } : {}), place: place ? { name: place.name, names: place.names ?? {} } : null })];
  const facts = eventFacts(e);
  if (!facts.length) return undefined;
  for (const fid of facts) {
    const f = p.read<Fact>("facts", fid);
    const h = f && p.factHash(f, fid);
    if (!h) return undefined;
    parts.push(fid, h);
  }
  return sha256(parts.join("\n\u0000\n"));
}

export function eventVerdictOf(p: Project, id: string): EventVerdict | undefined {
  const e = p.read<Event>("events", id);
  const v = p.read<EventVerdict>(join("verdicts", "events"), id);
  return e && v && eventHash(p, e) === v.hash ? v : undefined;
}

/** The verifier has judged the event, but whether that still holds shows only where the private library is (#377). */
export function eventNotJudgedHere(p: Project, id: string): boolean {
  const e = p.read<Event>("events", id);
  return e !== undefined && p.read<EventVerdict>(join("verdicts", "events"), id) !== undefined && p.unseen(eventSources(p, e)).length > 0;
}

/** The sources behind an event, each once: every source of every fact it names. */
export function eventSources(p: Project, e: Event): string[] {
  const out: string[] = [];
  for (const fid of eventFacts(e)) for (const s of p.read<Fact>("facts", fid)?.sources ?? []) if (!out.includes(s.source)) out.push(s.source);
  return out;
}

/** The private passages behind an event that a reason copies ten or more words in a row from. */
export function eventCopiedFromPrivate(p: Project, e: Event, reason: string): string[] {
  const out: string[] = [];
  for (const sid of eventSources(p, e)) {
    const src = p.read<Source>("sources", sid);
    if (!src || p.documentPlace(src.document) !== "private") continue;
    const text = p.passageText(sid);
    const run = text === undefined ? undefined : copiedRun(reason, text);
    if (run) out.push(`${sid}: "${run}"`);
  }
  return out;
}

export function checkEventVerdict(p: Project, id: string, v: EventVerdict): Issue[] {
  const where = `verdicts/events/${id}`;
  const e = p.read<Event>("events", id);
  if (!e) return [{ level: "error", where, text: `there is no event called "${id}"` }];
  if (!VERDICTS.includes(v.verdict)) return [{ level: "error", where, text: `"verdict" must be one of: ${VERDICTS.join(", ")}` }];
  if (!v.reason?.trim()) return [{ level: "error", where, text: 'needs a "reason"' }];
  if (p.unseen(eventSources(p, e)).length) return [];
  if (eventHash(p, e) !== v.hash) return [{ level: "warning", where, text: "verdict has lapsed: the event, its facts or their passages changed. The verifier must judge it again" }];
  const copied = eventCopiedFromPrivate(p, e, v.reason);
  if (copied.length) return [{ level: "error", where, text: `the reason quotes the owner's book, whose words stay out of git: ${copied.join("; ")}` }];
  if (v.verdict === "unsupported") return [{ level: "error", where, text: `the verifier found the event's place or time unsupported: ${v.reason} Narrow it, mark it guessed, or research again` }];
  if (v.verdict === "partly") return [{ level: "warning", where, text: `the verifier found the event's place or time only partly supported: ${v.reason}` }];
  return [];
}

/** Every event, entity, site and event verdict, and the order of events. */
export function checkContext(p: Project): Issue[] {
  const out: Issue[] = [];
  const each = <T>(kind: string, ids: string[], read: (id: string) => T | undefined, fn: (id: string, v: T) => Issue[]) => {
    for (const id of ids) {
      let v: T | undefined;
      try {
        v = read(id);
      } catch (e) {
        out.push({ level: "error", where: `${kind}/${id}`, text: `is not valid JSON: ${(e as Error).message}` });
        continue;
      }
      if (v !== undefined) out.push(...fn(id, v));
    }
  };
  each<Event>("events", p.ids("events"), (id) => p.read<Event>("events", id), (id, e) => checkEvent(p, id, e));
  each<Entity>("entities", p.ids("entities"), (id) => p.read<Entity>("entities", id), (id, e) => checkEntity(p, id, e));
  each<Site>("data/sites", siteIds(p.root), (id) => readSite(p.root, id), checkSite);
  each<EventVerdict>("verdicts/events", p.ids(join("verdicts", "events")), (id) => p.read<EventVerdict>(join("verdicts", "events"), id), (id, v) => checkEventVerdict(p, id, v));
  out.push(...checkOrder(p));
  return out;
}
