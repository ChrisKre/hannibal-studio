/**
 * What is wrong with a scene's realms (#213): a year whose realm file is missing, a grow whose area the realm file
 * does not hold in any year the scene shows, or whose event is not in content/events, and a spotlight that names
 * neither an area nor a side. The times themselves are checked when the scene resolves (src/scene/model.ts).
 */
import type { RealmFile } from "../map/realms.ts";
import { stateAfter, stateInYear, type World } from "../map/world.ts";
import type { SceneFile } from "./model.ts";
import { CAMPAIGN } from "./settings.ts";

export function realmTrackProblems(file: SceneFile, realmFile: (campaign: string) => RealmFile | null, world: World): string[] {
  const out: string[] = [];
  const eventIds = new Set(world.steps.map((e) => e.id));
  const shown = (file.realms ?? []).filter((k) => k.year !== null).map((k) => ({ campaign: k.campaign ?? CAMPAIGN, year: k.year, after: k.after }));
  for (const s of shown) if (s.after !== undefined && !eventIds.has(s.after)) out.push(`realms: no event "${s.after}" in content/events`);
  const files = new Map<string, RealmFile | null>();
  for (const s of shown) {
    if (!files.has(s.campaign)) files.set(s.campaign, realmFile(s.campaign));
    if (!files.get(s.campaign)) out.push(`realms: no realm file data/map/realms/${s.campaign}.json`);
  }
  const areas = [...files.values()].flatMap((f) => (f ? f.areas : []));
  if ((file.grows?.length || file.spotlights?.length) && !shown.length) out.push("grows and spotlights need realms shown: add a year in \"realms\"");
  for (const g of file.grows ?? []) {
    if (!eventIds.has(g.event)) out.push(`grow ${g.area} at "${g.at}": no event "${g.event}" in content/events (a realm gains ground only on an event)`);
    const a = areas.find((x) => x.id === g.area);
    if (!a) out.push(`grow at "${g.at}": no area "${g.area}" in the realm file`);
    else if (!shown.some((s) => (s.after === undefined ? stateInYear(world, areas, s.year!) : eventIds.has(s.after) ? stateAfter(world, areas, s.after) : null)?.areas[a.id])) out.push(`grow ${g.area}: nobody holds the area at the moments shown (${shown.map((s) => (s.after ? `after ${s.after}` : `${s.year} BC`)).join(", ")})`);
  }
  const names = new Set([...areas.map((a) => a.id), ...[...files.values()].flatMap((f) => Object.keys(f?.sides ?? {}))]);
  for (const x of file.spotlights ?? []) for (const o of x.on ?? []) if (!names.has(o)) out.push(`spotlight from "${x.from}": "${o}" is neither an area nor a side of the realm file`);
  return out;
}
