/**
 * The story as the campaign map needs it (#522): every event in story order with what it changes, and the places it happens
 * at. Built from content/ each time it is asked for; nothing is written down twice.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RealmFile } from "../map/realms.ts";
import { type Begins, type Change, changeProblems, type Step, type World } from "../map/world.ts";
import type { Issue, Project } from "./content.ts";
import { readSite } from "./context.ts";
import { Index } from "./query.ts";

export function readWorld(root: string): World {
  const ix = new Index(root);
  const episodes = new Map<string, Step["episodes"]>();
  for (const id of ix.p.ids("episodes")) {
    const e = ix.p.read<{ number: number; title: string; events?: string[] }>("episodes", id)!;
    for (const x of e.events ?? []) episodes.set(x, [...(episodes.get(x) ?? []), { number: e.number, title: e.title }]);
  }
  const places: World["places"] = {};
  for (const [id, e] of ix.entities) {
    if (e.kind !== "place") continue;
    const begins = (e as { begins?: Begins }).begins;
    const site = readSite(root, id) ?? (e.identified_as?.[0] && readSite(root, e.identified_as[0].site));
    places[id] = { name: e.name, ...(begins ? { begins } : {}), ...(site ? { at: site.point } : {}) };
  }
  const steps = ix.order.map((id): Step => {
    const e = ix.events.get(id)!;
    const date = e.when?.date;
    return {
      id,
      title: e.title,
      ...(date ? { date } : {}),
      ...(e.where ? { place: e.where.place } : {}),
      facts: e.facts ?? [],
      episodes: (episodes.get(id) ?? []).sort((a, b) => a.number - b.number),
      ...(e.changes !== undefined ? { changes: e.changes as Change[] } : {}),
    };
  });
  return { steps, places };
}

/** What the map says that no fact does, or that contradicts itself: the changes of all events, and how places began. */
export function worldProblems(p: Project): Issue[] {
  const dir = join(p.root, "data", "map", "realms");
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as RealmFile) : [];
  const world = readWorld(p.root);
  const sides = [...new Set(files.flatMap((f) => Object.keys(f.sides)))];
  const isFact = (id: string) => p.ids("facts").includes(id);
  const out: Issue[] = changeProblems(world, files.flatMap((f) => f.areas), sides, isFact).map((x) => ({ level: x.level, where: `events/${x.event}`, text: x.text }));
  for (const f of files) for (const t of f.towns ?? []) {
    const err = (text: string) => out.push({ level: "error", where: `data/map/realms/${f.campaign}.json`, text: `town "${t.id}": ${text}` });
    if (!world.places[t.id]?.at) err("no place with a spot in data/sites/");
    if (!t.label) err("no label");
    if (t.after && !world.steps.some((e) => e.id === t.after)) err(`no event "${t.after}"`);
  }
  for (const [id, x] of Object.entries(world.places)) {
    if (!x.begins) continue;
    const err = (text: string) => out.push({ level: "error", where: `entities/${id}`, text });
    if (!sides.includes(x.begins.holder) && !world.places[x.begins.holder]) err(`begins: nobody called "${x.begins.holder}" can hold a place`);
    if (!x.begins.facts?.length && !x.begins.assume) err('begins: name the facts, or say in "assume" why it is shown so');
    for (const f of x.begins.facts ?? []) if (!isFact(f)) err(`begins: "${f}" is not a fact`);
  }
  return out;
}

/** What the facts behind the story say, for the page: the claim, and whether the independent verifier found it supported. */
export function worldFacts(root: string): Record<string, { claim: string; supported: boolean }> {
  const w = readWorld(root);
  const p = new Index(root).p;
  const ids = new Set([...w.steps.flatMap((e) => [...e.facts, ...(e.changes ?? []).flatMap((c) => c.facts)]), ...Object.values(w.places).flatMap((x) => x.begins?.facts ?? [])]);
  const dir = join(root, "data", "map", "realms");
  for (const f of existsSync(dir) ? readdirSync(dir).filter((x) => x.endsWith(".json")) : []) for (const a of (JSON.parse(readFileSync(join(dir, f), "utf8")) as RealmFile).areas) for (const x of a.begins?.facts ?? []) ids.add(x);
  return Object.fromEntries([...ids].flatMap((id) => {
    const f = p.read<{ claim: string }>("facts", id);
    return f ? [[id, { claim: f.claim, supported: p.read<{ verdict: string }>("verdicts", id)?.verdict === "supported" }]] : [];
  }));
}
