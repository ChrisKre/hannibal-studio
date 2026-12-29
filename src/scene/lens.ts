/**
 * The evidence lens (#307, studio vision piece 4): what each thing in the picture at a second rests on, sorted by how
 * sure it is. `fact` names facts; `reckoned` is worked out from facts (a route as a least-cost path, a highlight that
 * follows a drawn line); `assumed` is a guess the file says in `assume` or `without_fact`; `invented` is for the picture
 * only (`basis: "invented"`, a flash or smoke with no fact).
 *
 * Pure data, like the moment: the preview, the editor and the Episode pages draw it. It is never drawn in the film:
 * frame.ts and render.ts do not import it (tests/lens.test.ts).
 */

import { momentOf, place, routeUpTo, timeOf, type Pair, type Scene } from "./model.ts";
import { middles } from "./battle.ts";
import { menAt } from "./counts.ts";

export type Sure = "fact" | "reckoned" | "assumed" | "invented";
export const SURE: readonly Sure[] = ["fact", "reckoned", "assumed", "invented"];
/** The lens's colours, one per kind of sureness; the same on every page that shows the lens. */
export const SURE_COLOUR: Record<Sure, string> = { fact: "#3fbf5f", reckoned: "#4f9be0", assumed: "#f0a830", invented: "#e0483a" };
/** The words the pages use, in German like the preview. */
export const SURE_WORD: Record<Sure, string> = { fact: "Fakt", reckoned: "erschlossen", assumed: "vermutet", invented: "erfunden" };

/** Where a thing is: ground points in stage metres (a mark, a line) or a spot on the screen (0,0 top left to 1,1). */
export type LensShape = { ground: Pair[]; line?: boolean } | { screen: Pair };

export interface LensItem {
  /** Which list of the scene file and which entry, e.g. `groups/hanno`, `texts/2`. */
  id: string;
  /** What it is, in words. */
  what: string;
  sure: Sure;
  facts: string[];
  /** The `assume`, `why`, `without_fact` or `note` the file gives, when it names no fact. */
  why?: string;
  /** Where it is in the picture; none for things with no place (the light). */
  shape?: LensShape;
}

const sureOf = (facts: string[] | undefined, otherwise: Sure): Sure => (facts?.length ? "fact" : otherwise);

/** Everything the picture shows at `t`, each with what it rests on. */
export function lensOf(s: Scene, t: number): LensItem[] {
  const f = s.file;
  const m = momentOf(s, t);
  const at = (w: string) => timeOf(w, s.beats);
  const pos = (p: Parameters<typeof place>[1]) => place(s.route, p, s.named);
  const out: LensItem[] = [];

  // The light: which hour it shows.
  const key = [...f.time].reverse().find((k) => at(k.at) <= t) ?? f.time[0];
  if (key) out.push({ id: `time/${f.time.indexOf(key)}`, what: `Tageszeit: ${key.hour}`, sure: sureOf(key.facts, "assumed"), facts: key.facts ?? [], ...(key.assume ? { why: key.assume } : {}) });

  // The route: a least-cost path between places the sources name, drawn as far as the scene has gone.
  if (s.route && f.route && m.route.to > 0) {
    const pts = routeUpTo(s.route, m.route.to);
    if (pts.length > 1) out.push({ id: `route/${s.route.id}`, what: `Route: ${s.route.label}`, sure: "reckoned", facts: [], why: `${s.route.grade}: ein Weg mit den geringsten Kosten zwischen belegten Orten, kein bekannter Pfad`, shape: { ground: pts, line: true } });
  }

  // Groups: each by its marks on screen now.
  for (const g of f.groups) {
    const marks = m.marks.filter((k) => k.group === g.id && k.alpha > 0.05);
    if (!marks.length) continue;
    const sure: Sure = g.basis === "invented" ? "invented" : sureOf(g.facts, "assumed");
    const why = g.note ?? (sure === "assumed" ? "basis source, aber kein Fakt genannt" : undefined);
    out.push({ id: `groups/${g.id}`, what: `${g.element}${g.for ? ` (${g.for})` : ""} · ${g.id}${g.element === "counter.hero" ? " · Gesicht und Leibwache sind geraten" : ""}`, sure, facts: g.facts ?? [], ...(why ? { why } : {}), shape: { ground: marks.map((k) => [k.x, k.y] as Pair) } });
  }

  // An army of small men with its leader: what of it nobody handed down.
  for (const g of f.groups) {
    const marks = m.marks.filter((k) => k.group === g.id && k.alpha > 0.05);
    if (!g.men || !marks.length || (m.troops !== "men" && !g.leader)) continue;
    const what = [...(g.leader ? ["das Banner des Feldherrn"] : []), ...(m.troops === "men" ? ["Haufen, Reiter und wer wo geht"] : [])].join(", ");
    out.push({ id: `groups/${g.id}/look`, what: `Geraten: ${what} · ${g.id}`, sure: "invented", facts: [], shape: { ground: marks.map((q) => [q.x, q.y] as Pair) } });
  }

  // How many blocks an army has on the campaign map: a number the sources give, or a sign that says it is none.
  for (const g of f.groups) {
    const marks = m.marks.filter((k) => k.group === g.id && k.alpha > 0.05);
    if (!g.men || !marks.length) continue;
    const { k, i } = menAt(s, g.id, t);
    const number = [k.foot ? `${k.foot.toLocaleString("de-DE")} zu Fuß` : "", k.horse ? `${k.horse.toLocaleString("de-DE")} Reiter` : ""].filter(Boolean).join(", ");
    out.push({ id: `groups/${g.id}/men/${i}`, what: `Stärke: ${number || (k.unknown ? "unbekannt" : "wenige")}`, sure: sureOf(k.facts, "assumed"), facts: k.facts ?? [], ...(k.assume ? { why: k.assume } : {}), shape: { ground: marks.map((q) => [q.x, q.y] as Pair) } });
  }

  f.texts.forEach((x, i) => {
    if (t < at(x.from) || t > at(x.to)) return;
    const shape: LensShape | undefined = x.screen ? { screen: x.screen } : x.on ? { ground: [pos(x.on)] } : undefined;
    out.push({ id: `texts/${i}`, what: `Text „${x.text}“`, sure: sureOf(x.facts, "assumed"), facts: x.facts ?? [], ...(x.without_fact ? { why: x.without_fact } : {}), ...(shape ? { shape } : {}) });
  });

  for (const { sign: x, at: on } of m.signs) {
    const facts = [...new Set([...(x.facts ?? []), ...(x.lines ?? []).flatMap((l) => l.facts)])];
    const why = [x.source, x.assume ?? x.without_fact].filter(Boolean).join(" · ");
    out.push({ id: `signs/${x.id}`, what: `Zeichen „${x.words}“`, sure: sureOf(facts, "assumed"), facts, ...(why ? { why } : {}), shape: on ? { ground: [on] } : { screen: x.screen ?? [0.5, 0.47] } });
  }

  f.arrows.forEach((a, i) => {
    if (t < at(a.at)) return;
    out.push({ id: `arrows/${i}`, what: "Pfeil", sure: sureOf(a.facts, "assumed"), facts: a.facts ?? [], shape: { ground: [pos(a.from), pos(a.to)], line: true } });
  });

  f.battles.forEach((x, i) => {
    if (t < at(x.from) || (x.until !== undefined && t >= at(x.until))) return;
    out.push({ id: `battles/${i}`, what: `Schlacht ${x.id}`, sure: sureOf(x.facts, "assumed"), facts: x.facts ?? [], why: x.assume, shape: { ground: middles(s, i, t) } });
  });
  f.fights.forEach((x, i) => {
    if (t < at(x.from) || t > at(x.to)) return;
    const pts = m.marks.filter((k) => k.group === x.a || k.group === x.b).map((k) => [k.x, k.y] as Pair);
    out.push({ id: `fights/${i}`, what: `Kampf ${x.a} gegen ${x.b}`, sure: sureOf(x.facts, "assumed"), facts: x.facts ?? [], ...(x.assume ? { why: x.assume } : {}), ...(pts.length ? { shape: { ground: pts } } : {}) });
  });

  f.volleys.forEach((x, i) => {
    const a = at(x.at);
    if (t < a || t > a + (x.seconds ?? 1.8) + 2.5) return;
    const pts = m.marks.filter((k) => k.group === x.shooters || k.group === x.target).map((k) => [k.x, k.y] as Pair);
    if (x.on) pts.push(pos(x.on));
    out.push({ id: `volleys/${i}`, what: `Pfeilhagel von ${x.shooters}`, sure: sureOf(x.facts, "assumed"), facts: x.facts ?? [], ...(x.assume ? { why: x.assume } : {}), ...(pts.length ? { shape: { ground: pts } } : {}) });
  });

  f.flashes.forEach((x, i) => {
    const age = t - at(x.at);
    if (age < 0 || age > (x.seconds ?? 1.1)) return;
    out.push({ id: `flashes/${i}`, what: "Blitz", sure: sureOf(x.facts, "invented"), facts: x.facts ?? [], shape: { ground: [pos(x.on)] } });
  });

  f.smoke.forEach((x, i) => {
    const age = t - at(x.at);
    if (age < 0 || age > x.seconds + 2) return;
    out.push({ id: `smoke/${i}`, what: "Rauch", sure: sureOf(x.facts, "invented"), facts: x.facts ?? [], shape: { ground: [pos(x.on)] } });
  });

  f.highlights.forEach((x, i) => {
    if (t < at(x.from) || t > at(x.to)) return;
    out.push({ id: `highlights/${i}`, what: "Hervorhebung", sure: "reckoned", facts: [], why: x.why, shape: { ground: x.points.map(pos), line: true } });
  });

  if (f.snow && m.snow > 0.01) out.push({ id: "snow", what: `Schnee über ${f.snow.above_m} m`, sure: sureOf(f.snow.facts, "assumed"), facts: f.snow.facts ?? [], why: f.snow.why });

  return out;
}
