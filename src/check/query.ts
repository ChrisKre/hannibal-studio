/**
 * The query index: built from the files on every run, in memory, never edited and never committed (decided 7 December
 * 2026, #100). Deleting it loses nothing. Agents read through the commands below; they write only files, through pull requests.
 *
 *   find [--place P] [--who E] [--topic T] [--campaign C] [--day 1-9] [--from 218-09] [--to 218-12] [--json]
 *   timeline [same filters] [--json]
 *   uses FACT [--json]
 */
import { type Beat, type Fact, Project, type Script } from "./content.ts";
import { type Episode, episodeFacts } from "./episodes.ts";
import { dateKey, dateSpan, daySpan, type Entity, entityFactId, type Event, eventFacts, eventNotJudgedHere, eventVerdictOf, parseDate, readSite } from "./context.ts";

export interface Query {
  place?: string;
  who?: string;
  topic?: string;
  campaign?: string;
  day?: [number, number];
  from?: string;
  to?: string;
}

export class Index {
  readonly p: Project;
  readonly events = new Map<string, Event>();
  readonly entities = new Map<string, Entity>();
  /** Events in story order: `after` and `before` first, then date, the whole before its parts, campaign day, id. */
  readonly order: string[];
  /** Fact → where it is named. */
  readonly eventsOf = new Map<string, { event: string; as: "tells" | "where.from" | "when.from" }[]>();
  readonly entitiesOf = new Map<string, { entity: string; as: "fact" | "identification" }[]>();
  readonly beatsOf = new Map<string, { script: string; beat: string }[]>();
  /** Fact → the episodes that use it. A published episode by the facts it listed at release, so a later change finds it. */
  readonly episodesOf = new Map<string, { episode: string; status: string; published?: string }[]>();

  constructor(root: string) {
    this.p = new Project(root);
    const add = <T>(m: Map<string, T[]>, k: string, v: T) => m.set(k, [...(m.get(k) ?? []), v]);
    for (const id of this.p.ids("events")) {
      const e = this.p.read<Event>("events", id)!;
      this.events.set(id, e);
      for (const f of e.facts ?? []) add(this.eventsOf, f, { event: id, as: "tells" as const });
      for (const f of e.where?.from ?? []) add(this.eventsOf, f, { event: id, as: "where.from" as const });
      for (const f of e.when?.from ?? []) add(this.eventsOf, f, { event: id, as: "when.from" as const });
    }
    for (const id of this.p.ids("entities")) {
      const en = this.p.read<Entity>("entities", id)!;
      this.entities.set(id, en);
      for (const x of en.facts ?? []) {
        const f = entityFactId(x);
        if (f) add(this.entitiesOf, f, { entity: id, as: "fact" as const });
      }
      for (const x of en.identified_as ?? []) add(this.entitiesOf, x.fact, { entity: id, as: "identification" as const });
    }
    for (const id of this.p.ids("scripts")) for (const b of this.p.read<Script>("scripts", id)!.beats ?? []) for (const f of (b as Beat).facts ?? []) add(this.beatsOf, f, { script: id, beat: b.id });
    for (const id of this.p.ids("episodes")) {
      const e = this.p.read<Episode>("episodes", id)!;
      const pub = e.status === "published" && Array.isArray(e.published?.facts) ? e.published.facts : undefined;
      for (const f of new Set([...(pub ?? []), ...episodeFacts(this.p, e)])) add(this.episodesOf, f, { episode: id, status: String(e.status), ...(pub ? { published: e.published!.date } : {}) });
    }
    this.order = this.sort();
  }

  /** Kahn's sort over `after` and `before`; among the events free to come next, the earliest by date, then the whole before its parts, then by day, then by id. */
  private sort(): string[] {
    const ids = [...this.events.keys()];
    const next = new Map(ids.map((id) => [id, new Set<string>()]));
    for (const [id, e] of this.events) {
      for (const a of e.after ?? []) next.get(a)?.add(id);
      for (const b of e.before ?? []) if (next.has(b)) next.get(id)!.add(b);
    }
    const indeg = new Map(ids.map((id) => [id, 0]));
    for (const s of next.values()) for (const n of s) indeg.set(n, indeg.get(n)! + 1);
    const depth = (id: string) => {
      let n = 0;
      for (let at = this.events.get(id)?.part_of; at && n < ids.length; at = this.events.get(at)?.part_of) n++;
      return n;
    };
    // An event no source dates stands with what must follow it, or with its parts; else with what it follows or belongs to.
    // Without this the undated Rhône came after 212 BC.
    const parts = new Map<string, string[]>();
    for (const [id, e] of this.events) if (e.part_of) parts.set(e.part_of, [...(parts.get(e.part_of) ?? []), id]);
    const own = (id: string) => dateSpan(this.events.get(id)!)?.[0];
    const later = new Map<string, number>();
    const least = (id: string, seen: Set<string>): number => {
      const known = own(id) ?? later.get(id);
      if (known !== undefined || seen.has(id)) return known ?? Infinity;
      const v = Math.min(Infinity, ...[...next.get(id)!, ...(parts.get(id) ?? [])].map((n) => least(n, new Set([...seen, id]))));
      later.set(id, v);
      return v;
    };
    const most = (id: string, seen: Set<string>): number => {
      const v = least(id, new Set());
      if (v !== Infinity || seen.has(id)) return v;
      const e = this.events.get(id)!;
      const up = [...(e.after ?? []), ...(e.part_of ? [e.part_of] : [])].filter((x) => this.events.has(x)).map((x) => most(x, new Set([...seen, id]))).filter((x) => x !== Infinity);
      return up.length ? Math.max(...up) : Infinity;
    };
    const start = new Map(ids.map((id) => [id, most(id, new Set())]));
    // A whole (the march) before its parts when they start alike.
    const key = (id: string): [number, number, number, string] => {
      const e = this.events.get(id)!;
      return [start.get(id)!, depth(id), daySpan(e)?.[0] ?? Infinity, id];
    };
    const cmp = (a: string, b: string) => {
      const [x, y] = [key(a), key(b)];
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || (x[3] < y[3] ? -1 : 1);
    };
    const ready = ids.filter((id) => indeg.get(id) === 0);
    const out: string[] = [];
    while (ready.length) {
      ready.sort(cmp);
      const id = ready.shift()!;
      out.push(id);
      for (const n of next.get(id)!) {
        indeg.set(n, indeg.get(n)! - 1);
        if (indeg.get(n) === 0) ready.push(n);
      }
    }
    // A circle is an error in the check; its events still appear, at the end.
    return [...out, ...ids.filter((id) => !out.includes(id)).sort(cmp)];
  }

  /** The events that match every filter given, in story order. */
  find(q: Query): string[] {
    const lo = q.from ? dateKey(q.from) : -Infinity;
    const hi = q.to ? dateKey(q.to, true) : Infinity;
    return this.order.filter((id) => {
      const e = this.events.get(id)!;
      if (q.place && e.where?.place !== q.place) return false;
      if (q.who && !(e.who ?? []).includes(q.who)) return false;
      if (q.topic && !(e.topics ?? []).includes(q.topic)) return false;
      if (q.campaign && e.when?.clock?.campaign !== q.campaign && !this.within(id, q.campaign)) return false;
      if (q.day) {
        const d = daySpan(e);
        if (!d || d[1] < q.day[0] || d[0] > q.day[1]) return false;
      }
      if (q.from || q.to) {
        const s = dateSpan(e);
        if (!s || s[1] < lo || s[0] > hi) return false;
      }
      return true;
    });
  }

  /** Is the event part of the given one, at any depth? */
  within(id: string, parent: string): boolean {
    const seen = new Set<string>();
    for (let at = this.events.get(id)?.part_of; at && !seen.has(at); at = this.events.get(at)?.part_of) {
      if (at === parent) return true;
      seen.add(at);
    }
    return false;
  }

  /** How far a fact has come: its status, and the verifier's word on it. */
  factState(id: string): string {
    const f = this.p.read<Fact>("facts", id);
    if (!f) return "missing";
    const v = this.p.verdictOf(id)?.verdict;
    const s = v === "supported" ? "verified" : v ? `verifier: ${v}` : this.p.notJudgedHere(id) ? `${f.status}, not judged here (library missing)` : f.status;
    return this.p.isChecked(id) ? `${s}, checked` : s;
  }

  /** An event with its facts, as an agent reads it. */
  describe(id: string) {
    const e = this.events.get(id)!;
    const fact = (fid: string) => {
      const f = this.p.read<Fact>("facts", fid);
      return { fact: fid, claim: f?.claim ?? null, state: this.factState(fid), sources: [...new Set((f?.sources ?? []).map((s) => s.source))], disputed_by: f?.disputed_by ?? [] };
    };
    const place = e.where ? this.entities.get(e.where.place) : undefined;
    return {
      event: id,
      title: e.title,
      when: e.when ?? null,
      where: e.where ? { ...e.where, name: place?.name ?? null, identified_as: (place?.identified_as ?? []).map((x) => ({ ...x, point: readSite(this.p.root, x.site)?.point ?? null })) } : null,
      who: e.who ?? [],
      part_of: e.part_of ?? null,
      after: e.after ?? [],
      before: e.before ?? [],
      disputed_by: e.disputed_by ?? [],
      topics: e.topics ?? [],
      verifier: eventVerdictOf(this.p, id)?.verdict ?? (eventNotJudgedHere(this.p, id) ? "not judged here (library missing)" : null),
      facts: (e.facts ?? []).map(fact),
      reckoned_from: eventFacts(e).filter((f) => !(e.facts ?? []).includes(f)).map(fact),
    };
  }

  /** The facts an entity holds about itself, with the time each holds. */
  entityFacts(id: string) {
    return (this.entities.get(id)?.facts ?? []).map((x) => {
      const fid = entityFactId(x)!;
      return { fact: fid, claim: this.p.read<Fact>("facts", fid)?.claim ?? null, state: this.factState(fid), ...(typeof x === "object" ? { at: x.at, from: x.from, to: x.to } : {}) };
    });
  }

  /** Everything that names a fact: events, entities, the beats of scripts, and episodes (published ones first). */
  uses(fact: string) {
    const episodes = [...(this.episodesOf.get(fact) ?? [])].sort((a, b) => Number(!a.published) - Number(!b.published));
    return { fact, state: this.factState(fact), events: this.eventsOf.get(fact) ?? [], entities: this.entitiesOf.get(fact) ?? [], scripts: this.beatsOf.get(fact) ?? [], episodes };
  }
}

// ── The commands ─────────────────────────────────────────────────────────────────────────────────────────────

/** Reads --place P --day 1-9 … into a query; an issue for anything it cannot read. */
export function parseQuery(args: string[]): { q: Query; json: boolean; rest: string[]; problems: string[] } {
  const q: Query = {};
  const problems: string[] = [];
  const rest: string[] = [];
  let json = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--json") json = true;
    else if (["--place", "--who", "--topic", "--campaign", "--from", "--to"].includes(a)) {
      const v = args[++i];
      if (v === undefined) problems.push(`${a} needs a value`);
      else q[a.slice(2) as "place"] = v;
    } else if (a === "--day") {
      const m = args[++i]?.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) problems.push("--day needs a day, or days as 1-9");
      else q.day = [Number(m[1]), Number(m[2] ?? m[1])];
    } else if (a.startsWith("--")) problems.push(`unknown option ${a}`);
    else rest.push(a);
  }
  for (const k of ["from", "to"] as const) if (q[k] && !parseDate(q[k])) problems.push(`--${k} must be a year before Christ: 218, 218-10 or 218-10-24`);
  return { q, json, rest, problems };
}

const sureOf = (s?: string) => (s && s !== "stated" ? ` (${s})` : "");

function whenLine(e: Event): string {
  const w = e.when;
  if (!w) return "no time yet";
  const parts: string[] = [];
  if (w.clock) {
    const d = daySpan(e)!;
    parts.push(`${w.clock.campaign} day ${d[0] === d[1] ? d[0] : `${d[0]}-${d[1]}`}${w.clock.of ? ` of ${w.clock.of}` : ""}${sureOf(w.clock.sure)}`);
  }
  if (w.date) parts.push(`${w.date.from}${w.date.to ? ` to ${w.date.to}` : ""} BC${sureOf(w.date.sure)}`);
  if (w.part) parts.push(w.part);
  return parts.join(", ");
}

/** `find …`: each matching event with its time, place, people and facts; with --place or --who, the entity's own facts too. */
export function find(root: string, args: string[]): number {
  const { q, json, problems } = parseQuery(args);
  if (problems.length) return fail(problems.join("\n"));
  const ix = new Index(root);
  for (const [k, id] of [["place", q.place], ["who", q.who]] as const) if (id && !ix.entities.has(id)) return fail(`--${k}: there is no entity called "${id}" in content/entities/`);
  const events = ix.find(q).map((id) => ix.describe(id));
  const about = [q.place, q.who].filter((x): x is string => !!x).map((id) => ({ entity: id, name: ix.entities.get(id)!.name, kind: ix.entities.get(id)!.kind, facts: ix.entityFacts(id) }));
  if (json) {
    console.log(JSON.stringify({ query: q, about, events }, null, 1));
    return 0;
  }
  for (const a of about) {
    console.log(`${a.entity} (${a.kind}): ${a.name}`);
    for (const f of a.facts) console.log(`  - ${f.fact} [${f.state}]${f.at ? ` at ${f.at}` : ""}${f.from || f.to ? ` ${f.from ?? "…"} to ${f.to ?? "…"} BC` : ""}: ${f.claim}`);
    console.log("");
  }
  if (!events.length) console.log("No event matches.");
  for (const e of events) {
    const src = ix.events.get(e.event)!;
    console.log(`${e.event}: ${e.title}${e.verifier ? `  [verifier: ${e.verifier}]` : ""}`);
    console.log(`  when:  ${whenLine(src)}`);
    if (e.where) console.log(`  where: ${e.where.place}${e.where.name ? ` (${e.where.name})` : ""}${sureOf(e.where.sure)}${e.where.identified_as.map((x) => `; ${x.site} ${x.sure}${x.route ? `, route ${x.route}` : ""}`).join("")}`);
    if (e.who.length) console.log(`  who:   ${e.who.join(", ")}`);
    if (e.part_of || e.after.length || e.before.length) console.log(`  order: ${[e.part_of && `part of ${e.part_of}`, e.after.length && `after ${e.after.join(", ")}`, e.before.length && `before ${e.before.join(", ")}`].filter(Boolean).join("; ")}`);
    if (e.disputed_by.length) console.log(`  rival: ${e.disputed_by.join(", ")}`);
    for (const f of e.facts) console.log(`  - ${f.fact} [${f.state}${f.disputed_by.length ? `; disputed by ${f.disputed_by.join(", ")}` : ""}]: ${f.claim}`);
    for (const f of e.reckoned_from) console.log(`  · reckoned from ${f.fact} [${f.state}]`);
    console.log("");
  }
  return 0;
}

/** `timeline …`: one line per event, in story order. */
export function timeline(root: string, args: string[]): number {
  const { q, json, problems } = parseQuery(args);
  if (problems.length) return fail(problems.join("\n"));
  const ix = new Index(root);
  const ids = ix.find(q);
  if (json) {
    console.log(JSON.stringify(ids.map((id) => {
      const e = ix.events.get(id)!;
      return { event: id, title: e.title, when: e.when ?? null, place: e.where?.place ?? null, part_of: e.part_of ?? null, facts: (e.facts ?? []).length, verified: (e.facts ?? []).filter((f) => ix.p.isVerified(f)).length };
    }), null, 1));
    return 0;
  }
  if (!ids.length) console.log("No event matches.");
  for (const id of ids) {
    const e = ix.events.get(id)!;
    const n = (e.facts ?? []).length;
    const v = (e.facts ?? []).filter((f) => ix.p.isVerified(f)).length;
    const u = (e.facts ?? []).filter((f) => ix.p.notJudgedHere(f)).length;
    console.log(`${whenLine(e).padEnd(44)} ${id}: ${e.title}  [${n} facts, ${v} verified${u ? `, ${u} not judged here` : ""}]`);
  }
  return 0;
}

/** `uses FACT`: which events, entities and script beats name a fact, so a change to it can be followed to them. */
export function uses(root: string, args: string[]): number {
  const { json, rest, problems } = parseQuery(args);
  if (problems.length || !rest.length) return fail(problems.length ? problems.join("\n") : "Usage: uses FACT… [--json]");
  const ix = new Index(root);
  const out = [];
  for (const f of rest) {
    if (!ix.p.read<Fact>("facts", f)) return fail(`There is no fact called "${f}".`);
    out.push(ix.uses(f));
  }
  if (json) {
    console.log(JSON.stringify(out, null, 1));
    return 0;
  }
  for (const u of out) {
    console.log(`${u.fact} [${u.state}]`);
    for (const e of u.events) console.log(`  event   ${e.event}${e.as === "tells" ? "" : ` (${e.as})`}`);
    for (const e of u.entities) console.log(`  entity  ${e.entity}${e.as === "fact" ? "" : ` (${e.as})`}`);
    for (const s of u.scripts) console.log(`  script  ${s.script} / ${s.beat}`);
    for (const e of u.episodes) console.log(`  episode ${e.episode} (${e.published ? `published ${e.published}: a change needs a correction note` : e.status})`);
    if (!u.events.length && !u.entities.length && !u.scripts.length && !u.episodes.length) console.log("  named nowhere yet");
  }
  return 0;
}

function fail(text: string): number {
  console.error(text);
  return 1;
}

