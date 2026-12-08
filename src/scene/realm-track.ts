/**
 * What is wrong with a scene's realms (#213): a year whose realm file is missing, a grow whose area the realm file
 * does not hold in any year the scene shows, or whose event is not in content/events, and a spotlight that names
 * neither an area nor a side. The times themselves are checked when the scene resolves (src/scene/model.ts).
 */
import { holds, type RealmFile } from "../map/realms.ts";
import type { SceneFile } from "./model.ts";

export function realmTrackProblems(file: SceneFile, realmFile: (campaign: string) => RealmFile | null, eventIds: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const shown = (file.realms ?? []).filter((k) => k.year !== null).map((k) => ({ campaign: k.campaign ?? "hannibal", year: k.year! }));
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
    else if (!shown.some((s) => holds(a, s.year))) out.push(`grow ${g.area}: the area does not hold in ${shown.map((s) => s.year).join(", ")} BC (from ${a.from}${a.to ? ` to ${a.to}` : ""})`);
  }
  const names = new Set([...areas.map((a) => a.id), ...areas.map((a) => a.side)]);
  for (const x of file.spotlights ?? []) for (const o of x.on ?? []) if (!names.has(o)) out.push(`spotlight from "${x.from}": "${o}" is neither an area nor a side of the realm file`);
  return out;
}
