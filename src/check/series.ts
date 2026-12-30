/**
 * The series plan (#234): `content/series/plan.json`, the showrunner's plan for the war as one story (#232, format in
 * docs/features/series-story/formats.md, "Series plan"). This check keeps it honest, so the weekly Showrunner run and the screenwriter can trust it.
 *
 *   errors     a fact, entity, event, episode, arc or part the plan names does not exist; a block kind not in the list;
 *              an id used twice where the owner's comments attach to it; a reply without its state, `why` or `changed_in`
 *   warnings   a person introduced in two episodes, or named in a script beat of an episode before the one that introduces
 *              them; a setup no later episode pays off; an episode's blocks past its minutes; a firm episode with no plan
 *
 * It judges only what the plan names. Whether a block's facts carry what it says is the fact-checker's work, once a
 * script tells it.
 */
import type { Entity } from "./context.ts";
import type { Issue, Project, Script } from "./content.ts";
import type { Episode } from "./episodes.ts";
import { firmRange } from "./proposals.ts";

export const SERIES_PLAN = "content/series/plan.json";

export const BLOCK_KINDS = ["cold-open", "title", "series-opening", "recap", "introduction", "setup", "callback", "flashback", "meanwhile", "cliffhanger"] as const;
export const REPLY_STATES = ["answered", "declined", "open"] as const;
/**
 * An episode is "about 20 minutes" (series brief; the frame counts inside them, owner 8 Dec 2026; episode 4 may run to
 * about 21). The check warns past 22: its parts' minutes and the frame blocks the outline does not hold yet.
 */
export const EPISODE_MINUTES = 20;
export const MINUTES_LEEWAY = 2;

export interface Block {
  id: string;
  kind: string;
  minutes?: number;
  what?: string;
  facts?: string[];
  recalls?: string[];
  part?: string;
  new_part?: boolean;
  entity?: string;
  arc?: string;
  gap?: string;
}
export interface SeriesPlan {
  run?: string;
  date?: string;
  note?: string;
  arcs?: { id: string; title?: string; thread?: string; tells?: string; steps?: { episode: string; what?: string; facts?: string[]; gap?: string }[] }[];
  introductions?: { id: string; entity?: string; name?: string; episode: string; keep?: boolean; facts?: string[]; gap?: string }[];
  episodes?: Record<string, { blocks?: Block[] }>;
  ideas?: { id: string; what?: string; episodes?: string[]; facts?: string[]; events?: string[]; state?: string; issue?: number }[];
  research?: { id: string; ask?: string; for?: string[]; passage?: string }[];
  replies?: { comment: string; state: string; why?: string; changed_in?: string }[];
}

export function readSeriesPlan(p: Project): SeriesPlan | undefined {
  return p.read<SeriesPlan>("series", "plan");
}

const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** The open owner's comments the plan knows of, by episode: replies still `open` on `series:EPISODE:…`. */
export function openSeriesComments(plan: SeriesPlan | undefined): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of plan?.replies ?? []) {
    if (r.state !== "open") continue;
    const m = /^series:([^:]+):/.exec(r.comment ?? "");
    const key = m && m[1] !== "idea" ? m[1] : "";
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return out;
}

/** Does a beat's text name this person? Their full name or one of the names a source gives them, as whole words. */
function names(text: string, e: { name?: string; names?: Record<string, string> }): string | undefined {
  for (const n of [e.name, ...Object.values(e.names ?? {})]) {
    if (!n || n.length < 3) continue;
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^\\p{L}])${esc}($|[^\\p{L}])`, "u").test(text)) return n;
  }
  return undefined;
}

export function checkSeriesPlan(p: Project): Issue[] {
  const out: Issue[] = [];
  let plan: SeriesPlan | undefined;
  try {
    plan = readSeriesPlan(p);
  } catch (e) {
    return [{ level: "error", where: "series/plan", text: `is not valid JSON: ${(e as Error).message}` }];
  }
  const episodes = new Map<string, Episode>();
  for (const id of p.ids("episodes")) {
    try {
      episodes.set(id, p.read<Episode>("episodes", id)!);
    } catch {
      // checkEpisodes reports it.
    }
  }

  // A firm episode with no series plan: the screenwriter reads the plan before writing beats.
  const firm = firmRange(p);
  if (firm)
    for (const [id, e] of [...episodes].sort((a, b) => a[1].number - b[1].number))
      if (e.number >= firm.from && e.number <= firm.to && !plan?.episodes?.[id]?.blocks?.length)
        out.push({ level: "warning", where: `series/plan`, text: `episode ${e.number} ${id} is firm and has no series plan` });
  if (!plan) return out;

  const where = (at: string) => `series/plan ${at}`;
  const error = (at: string, text: string) => out.push({ level: "error", where: where(at), text });
  const warn = (at: string, text: string) => out.push({ level: "warning", where: where(at), text });
  const facts = new Set(p.ids("facts"));
  const entities = new Set(p.ids("entities"));
  const events = new Set(p.ids("events"));
  const arcs = new Set((plan.arcs ?? []).map((a) => a.id));
  const num = (id: string) => episodes.get(id)?.number ?? Number.NaN;
  const needFacts = (at: string, v: unknown) => {
    for (const f of list(v)) if (!facts.has(f)) error(at, `names fact "${f}", which does not exist`);
  };
  const needEvents = (at: string, v: unknown) => {
    for (const f of list(v)) if (!events.has(f)) error(at, `names event "${f}", which does not exist`);
  };
  const needEpisode = (at: string, id: unknown) => {
    if (typeof id !== "string" || !episodes.has(id)) error(at, `names episode "${String(id)}", which does not exist`);
  };
  const needEntity = (at: string, id: unknown) => {
    if (id !== undefined && (typeof id !== "string" || !entities.has(id))) error(at, `names entity "${String(id)}", which does not exist`);
  };
  const unique = (at: string, ids: unknown[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (typeof id !== "string" || !id) error(at, "has an entry without an id");
      else if (seen.has(id)) error(at, `uses the id "${id}" twice; the owner's comments attach to it`);
      else seen.add(id);
    }
  };

  // Arcs: their steps name episodes and facts.
  unique("arcs", (plan.arcs ?? []).map((a) => a.id));
  for (const a of plan.arcs ?? [])
    for (const [i, s] of (a.steps ?? []).entries()) {
      needEpisode(`arc ${a.id} step ${i + 1}`, s.episode);
      needFacts(`arc ${a.id} step ${i + 1}`, s.facts);
    }

  // Introductions: who is introduced where. Blocks that name an entity introduce it too.
  unique("introductions", (plan.introductions ?? []).map((x) => x.id));
  const introduced = new Map<string, { episodes: Set<string>; name?: string; names?: Record<string, string> }>();
  const introduce = (key: string, episode: string, who: { name?: string; names?: Record<string, string> }) => {
    const x = introduced.get(key) ?? { episodes: new Set<string>(), ...who };
    x.episodes.add(episode);
    introduced.set(key, x);
  };
  const entityOf = (id: string) => p.read<Entity>("entities", id);
  for (const x of plan.introductions ?? []) {
    const at = `introduction ${x.id}`;
    needEpisode(at, x.episode);
    needEntity(at, x.entity);
    needFacts(at, x.facts);
    if (!x.entity && !x.name) error(at, 'needs "entity", or "name" and a "gap"');
    if (!x.entity && x.name && !x.gap) error(at, `names "${x.name}" without an entity and says no "gap"`);
    if (typeof x.episode !== "string" || !episodes.has(x.episode)) continue;
    if (x.entity && entities.has(x.entity)) {
      const e = entityOf(x.entity);
      introduce(x.entity, x.episode, { name: e?.name, names: e?.names });
    } else if (x.name) introduce(`name:${x.name}`, x.episode, { name: x.name });
  }

  // Episodes and their blocks.
  const blocks: { episode: string; b: Block }[] = [];
  for (const [id, ep] of Object.entries(plan.episodes ?? {})) {
    needEpisode(`episode ${id}`, id);
    const e = episodes.get(id);
    const parts = new Map((e?.parts ?? []).map((x) => [x.id, x]));
    unique(`episode ${id}`, (ep.blocks ?? []).map((b) => b.id));
    for (const b of ep.blocks ?? []) {
      const at = `${id}:${b.id}`;
      blocks.push({ episode: id, b });
      if (!(BLOCK_KINDS as readonly string[]).includes(b.kind)) error(at, `kind "${b.kind}" is not one of ${BLOCK_KINDS.join(", ")}`);
      needFacts(at, b.facts);
      needEvents(at, (b as Record<string, unknown>).events);
      needEntity(at, b.entity);
      if (b.arc !== undefined && !arcs.has(b.arc)) error(at, `names arc "${b.arc}", which the plan does not have`);
      for (const r of list(b.recalls)) {
        needEpisode(at, r);
        if (e && episodes.has(r) && num(r) >= e.number) warn(at, `recalls episode ${num(r)} ${r}, which does not come before episode ${e.number}`);
      }
      if (b.part !== undefined && e && !b.new_part && !parts.has(b.part))
        error(at, `names part "${b.part}", which episode ${id} does not have (mark "new_part" for a part the plan asks for)`);
      if (b.entity && entities.has(b.entity) && e) {
        const en = entityOf(b.entity);
        introduce(b.entity, id, { name: en?.name, names: en?.names });
      }
    }
    // Minutes: frame blocks inside a part count against that part; the rest add to the parts' minutes.
    if (e) {
      const inPart = new Map<string, number>();
      let extra = 0;
      for (const b of ep.blocks ?? []) {
        if (typeof b.minutes !== "number") continue;
        if (b.part && parts.has(b.part) && !b.new_part) inPart.set(b.part, (inPart.get(b.part) ?? 0) + b.minutes);
        else extra += b.minutes;
      }
      for (const [part, m] of inPart)
        if (m > parts.get(part)!.minutes + 1e-9) warn(`episode ${id}`, `blocks in part ${part} take ${m} minutes; the part has ${parts.get(part)!.minutes}`);
      const outline = [...parts.values()].reduce((s, x) => s + (x.minutes ?? 0), 0);
      const total = outline + extra;
      if (total > EPISODE_MINUTES + MINUTES_LEEWAY + 1e-9)
        warn(`episode ${id}`, `runs ${+total.toFixed(2)} minutes (parts ${+outline.toFixed(2)}, frame blocks outside them ${+extra.toFixed(2)}), past about ${EPISODE_MINUTES}`);
    }
  }

  // A person introduced twice.
  for (const [key, x] of introduced)
    if (x.episodes.size > 1) {
      const eps = [...x.episodes].sort((a, b) => num(a) - num(b));
      warn("introductions", `${key.replace(/^name:/, "")} is introduced in ${eps.length} episodes: ${eps.map((e) => `${num(e)} ${e}`).join(", ")}`);
    }
  // A person named in a script beat before the episode that introduces them.
  for (const [id, e] of episodes) {
    if (typeof e.script !== "string") continue;
    let s: Script | undefined;
    try {
      s = p.read<Script>("scripts", e.script);
    } catch {
      continue;
    }
    for (const b of s?.beats ?? [])
      for (const [key, x] of introduced) {
        const first = Math.min(...[...x.episodes].map(num));
        if (!(e.number < first)) continue;
        const n = names(b.text ?? "", x);
        if (n) warn(`introductions`, `${key.replace(/^name:/, "")} is named ("${n}") in script ${e.script} beat ${b.id}, episode ${e.number} ${id}, before episode ${first} introduces them`);
      }
  }

  // A setup with no later payoff: a later episode carries its arc, in a block or an arc step.
  for (const { episode, b } of blocks) {
    if (b.kind !== "setup") continue;
    const n = num(episode);
    if (!b.arc) {
      warn(`${episode}:${b.id}`, "is a setup with no arc, so no later episode can pay it off");
      continue;
    }
    if (!arcs.has(b.arc)) continue;
    const arc = plan.arcs!.find((a) => a.id === b.arc)!;
    const later =
      blocks.some((o) => o.b !== b && o.b.arc === b.arc && num(o.episode) > n) ||
      (arc.steps ?? []).some((s) => num(s.episode) > n);
    if (!later) warn(`${episode}:${b.id}`, `is a setup of arc ${b.arc} that no later episode pays off`);
  }

  // Ideas and research name what exists.
  unique("ideas", (plan.ideas ?? []).map((x) => x.id));
  for (const x of plan.ideas ?? []) {
    for (const ep of list(x.episodes)) needEpisode(`idea ${x.id}`, ep);
    needFacts(`idea ${x.id}`, x.facts);
    needEvents(`idea ${x.id}`, x.events);
  }
  unique("research", (plan.research ?? []).map((x) => x.id));
  for (const x of plan.research ?? []) for (const ep of list(x.for)) needEpisode(`research ${x.id}`, ep);

  // Replies to the owner's comments: one each, with its state and what it rests on.
  const comments = new Set<string>();
  for (const r of plan.replies ?? []) {
    const at = `reply ${r.comment}`;
    if (!r.comment) error("replies", "a reply names no comment");
    else if (comments.has(r.comment)) error(at, "answers a comment a second time");
    else comments.add(r.comment);
    if (!(REPLY_STATES as readonly string[]).includes(r.state)) error(at, `state "${r.state}" is not one of ${REPLY_STATES.join(", ")}`);
    if (r.state === "declined" && !r.why) error(at, 'is declined without "why"');
    if (r.state === "answered" && !r.changed_in) error(at, 'is answered without "changed_in", the run that changed it');
  }
  return out;
}
