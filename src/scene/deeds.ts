/**
 * What each unit of a battle does, from when to when: the bars on the editor's timeline. Read from the steps the battle
 * was worked out from and from who touched whom, so the bars say what the picture shows.
 */
import { battleFilms, type Film, speedOf } from "./battle.ts";
import { type Scene, timeOf } from "./model.ts";

export const DEEDS = ["stand", "land", "march", "attack", "fight", "push", "give", "flee"] as const;
export interface Deed {
  do: (typeof DEEDS)[number];
  from: number;
  to: number;
}

/** Slower than this, in block lengths a second, a unit stands. */
const STANDS = 0.12;
/** Less ground than this, in block lengths, given or gained, is not seen as such. */
const SEEN = 0.25;

function deedsOf(film: Film, unit: string, end: number, time: (w: string) => number): Deed[] {
  const starts: { t: number; do: Deed["do"] }[] = [];
  const mine = film.steps.filter((q) => q.units.includes(unit) || (q.do === "split" && q.as.includes(unit)));
  const fled = new Map(film.steps.flatMap((q) => (q.do === "flee" ? q.units.map((u) => [u, time(q.at)] as const) : [])));
  /** When its last foe has run: from then on nobody is left to fight. */
  const foes = film.touched.filter((q) => q.unit === unit || q.foe === unit).map((q) => ({ t: q.t, who: q.unit === unit ? q.foe : q.unit }));
  const alone = foes.length ? Math.max(...foes.map((q) => fled.get(q.who) ?? Infinity)) : Infinity;
  const fights = (t: number) => foes.some((q) => q.t <= t) && t < alone;
  /** What it does when nothing of its own is on: it fights whoever is at it, or stands. */
  const rest = (t: number): Deed["do"] => (fights(t) ? "fight" : "stand");
  const first = mine.find((q) => q.do === "land" || (q.do === "split" && q.as.includes(unit)));
  const born = first ? time(first.at) : film.from;
  starts.push({ t: born, do: "stand" });
  for (const q of mine) {
    const t = time(q.at);
    if (q.do === "land" || q.do === "march") {
      starts.push({ t, do: q.do });
      // It has arrived when it stands.
      let on = t + 1;
      while (on < end && (speedOf(film, unit, on) ?? 1) > STANDS) on += 0.5;
      if (on < end) starts.push({ t: on, do: rest(on) });
    } else if (q.do === "attack") starts.push({ t, do: fights(t) ? "fight" : "attack" });
    else if (q.do === "give" && Math.abs(q.lengths) >= SEEN) starts.push({ t, do: q.lengths < 0 ? "push" : "give" }, { t: time(q.until), do: rest(time(q.until)) });
    else if (q.do === "flee") starts.push({ t, do: "flee" });
  }
  if (foes.length) starts.push({ t: Math.min(...foes.map((q) => q.t)), do: "fight" });
  if (alone < end) starts.push({ t: alone, do: "stand" });
  const runs = fled.get(unit) ?? Infinity;
  const out: Deed[] = [];
  for (const q of starts.filter((x) => x.t < end && (x.t < runs || x.do === "flee")).sort((a, b) => a.t - b.t)) {
    const last = out.at(-1);
    if (last) last.to = q.t;
    if (last?.do === q.do) last.to = end;
    else out.push({ do: q.do, from: q.t, to: end });
  }
  return out.filter((d) => d.to - d.from > 0.05);
}

const known = new WeakMap<Film, Map<string, Deed[]>>();
/** The deeds of every unit of one battle, by the unit's id, also of those that split off. */
export function battleDeeds(s: Scene, battle: number): Map<string, Deed[]> {
  const film = battleFilms(s)[battle]!;
  let all = known.get(film);
  if (!all) {
    const b = s.file.battles[battle]!;
    const end = b.until === undefined ? s.seconds : timeOf(b.until, s.beats);
    all = new Map([...new Set(film.men.map((m) => m.u.id))].map((id) => [id, deedsOf(film, id, end, (w) => timeOf(w, s.beats))]));
    known.set(film, all);
  }
  return all;
}
