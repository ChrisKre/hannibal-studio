/**
 * Sound cues (#324): where a scene's sounds start and stop, worked out from its file. Two kinds come together:
 *
 * - **Defaults** from the elements (src/scene/elements.ts `sounds`): a boat rows while it moves, a horse swims while it
 *   is seen, an elephant trumpets once per scene at most, a fight clashes. They follow the picture, so they move with
 *   the beats like the keys they come from. Each has an id `auto:SOUND:GROUP` (`auto:SOUND` for a once-per-scene one,
 *   `auto:SOUND:A-B` for a fight).
 * - **Hand cues** in the scene file's `sounds`: `{ "sound": "crowd-shout", "at": "von-hinten +0.5", "until": "von-hinten.end",
 *   "gain": -16 }`. A hand cue with a default's id replaces it; `{ "id": "auto:…", "off": true }` takes it away.
 *
 * A scene sounds only while it is on screen (its `on_screen` spans): a cue is cut where the film cuts away. The same
 * element sound from several groups at once is heard once (seven boat groups row as one stretch of oars).
 *
 * Pure: no files. The catalogue comes in as a list (src/sound/catalogue.ts `readSounds`).
 */
import { battleFilms } from "../scene/battle.ts";
import { ELEMENTS, type ElementSound } from "../scene/elements.ts";
import { groupAt, type Scene, timeOf } from "../scene/model.ts";
import type { Sound } from "./catalogue.ts";

/** How finely the picture is sampled for motion, in seconds. */
export const CUE_STEP = 0.1;
/** A mark that moves this many metres in one step is moving; a mark at this alpha or below is not seen. */
const MOVES = 0.3, SEEN = 0.05;
/** Spans closer than this are one; shorter ones are dropped. */
const GAP = 0.6, SHORTEST = 0.4;
/** A hand cue without an end, of a sound whose length is unknown, lasts this long. */
const UNKNOWN_LENGTH = 2;

export interface PlacedCue {
  /** The cue's id; a merged stretch keeps every id it was made from in `ids`. */
  id: string;
  ids: string[];
  sound: string;
  start: number;
  end: number;
  /** Decibels, when the cue or its element says; else the sound kind's level. */
  gain?: number;
  from: "element" | "hand";
  /** What makes it sound, for people: "boote-1 moving", "fight a-b", "hand". */
  cause: string;
  why?: string;
  /** It starts where the scene comes on screen (a cut), not where it was placed: it may only move later. */
  enters?: boolean;
  /** Where the scene came on screen for this stretch: the cue never moves before it. */
  screen?: number;
}

type Span = [number, number];
const round = (v: number) => Math.round(v * 1000) / 1000;

/** The scene's spans on screen; the whole scene without `on_screen`. */
export function onScreen(s: Scene): Span[] {
  const spans = (s.file.on_screen ?? []).map((x): Span => [timeOf(x.from, s.beats), timeOf(x.to, s.beats)]);
  return spans.length ? spans.sort((a, b) => a[0] - b[0]) : [[0, s.seconds]];
}

/** Spans joined across short gaps, short ones dropped. */
function tidy(spans: Span[], gap = GAP, shortest = SHORTEST): Span[] {
  const out: Span[] = [];
  for (const sp of [...spans].sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && sp[0] - last[1] <= gap) last[1] = Math.max(last[1], sp[1]);
    else out.push([sp[0], sp[1]]);
  }
  return out.filter(([a, z]) => z - a >= shortest).map(([a, z]) => [round(a), round(z)]);
}

/** Where a group is seen, and where it moves while seen, sampled every CUE_STEP. */
export function groupSpans(s: Scene, groupId: string): { shown: Span[]; moving: Span[] } {
  const g = s.file.groups.find((x) => x.id === groupId);
  if (!g) throw new Error(`no group ${groupId}`);
  const shown: Span[] = [], moving: Span[] = [];
  let prev = groupAt(s, g, 0);
  const n = Math.ceil(s.seconds / CUE_STEP);
  for (let i = 0; i <= n; i++) {
    const t = Math.min(s.seconds, i * CUE_STEP);
    const now = i ? groupAt(s, g, t) : prev;
    // Seen at t: the step from t on; moved since the last sample: the step before t.
    if (now.some((m) => m.alpha > SEEN) && t < s.seconds) shown.push([t, Math.min(s.seconds, t + CUE_STEP)]);
    if (i && now.some((m, k) => m.alpha > SEEN && prev[k] !== undefined && Math.hypot(m.x - prev[k]!.x, m.y - prev[k]!.y) > MOVES)) moving.push([t - CUE_STEP, t]);
    prev = now;
  }
  return { shown: tidy(shown, CUE_STEP * 1.5, 0), moving: tidy(moving) };
}

/** The parts of a span that are on screen. */
function clip(span: Span, screen: Span[]): Span[] {
  return screen.map(([a, z]): Span => [Math.max(a, span[0]), Math.min(z, span[1])]).filter(([a, z]) => z - a > 1e-6);
}

/** The defaults the scene's elements bring, before any hand cue changes them and before the cut. */
export function defaultCues(s: Scene): PlacedCue[] {
  const out: PlacedCue[] = [];
  const rules = (element: string): ElementSound[] => ELEMENTS.find((e) => e.id === element)?.sounds ?? [];
  const screen = onScreen(s);
  const once = new Map<string, { at: number; rule: ElementSound; group: string }>();
  for (const g of s.file.groups) {
    const list = rules(g.element!);
    if (!list.length) continue;
    const spans = groupSpans(s, g.id);
    for (const r of list) {
      if (r.when === "moving" || r.when === "shown")
        for (const [a, z] of spans[r.when]) out.push({ id: `auto:${r.sound}:${g.id}`, ids: [], sound: r.sound, start: a, end: z, ...(r.gain !== undefined ? { gain: r.gain } : {}), from: "element", cause: `${g.id} ${r.when}` });
      if (r.when === "once") {
        // The first moment it is seen while the scene is on screen.
        const first = spans.shown.flatMap((sp) => clip(sp, screen)).map((sp) => sp[0]).sort((a, b) => a - b)[0];
        const was = once.get(r.sound);
        if (first !== undefined && (!was || first < was.at)) once.set(r.sound, { at: first, rule: r, group: g.id });
      }
    }
  }
  for (const [sound, { at, rule, group }] of once) out.push({ id: `auto:${sound}`, ids: [], sound, start: round(at), end: round(Math.min(s.seconds, at + (rule.seconds ?? UNKNOWN_LENGTH))), ...(rule.gain !== undefined ? { gain: rule.gain } : {}), from: "element", cause: `${group} first seen (once per scene)` });
  const seen = new Map<string, number>();
  for (const f of s.file.fights) {
    for (const r of rules("fight")) {
      const base = `auto:${r.sound}:${f.a}-${f.b}`;
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      out.push({ id: n === 1 ? base : `${base}#${n}`, ids: [], sound: r.sound, start: timeOf(f.from, s.beats), end: timeOf(f.to, s.beats), ...(r.gain !== undefined ? { gain: r.gain } : {}), from: "element", cause: `fight ${f.a}–${f.b}` });
    }
  }
  // A battle clashes from the moment its lines meet until the last foe breaks.
  battleFilms(s).forEach((film, i) => {
    for (const r of film.clash ? rules("fight") : [])
      out.push({ id: `auto:${r.sound}:${s.file.battles[i]!.id}`, ids: [], sound: r.sound, start: round(film.clash![0]), end: round(film.clash![1]), ...(r.gain !== undefined ? { gain: r.gain } : {}), from: "element", cause: `battle ${s.file.battles[i]!.id}` });
  });
  return out;
}

/**
 * Every cue the scene plays, in time order: the defaults with the hand cues over them, cut to the spans on screen,
 * the same element sound from several groups joined into one stretch. `lengthOf` gives a sound's own length in
 * seconds (the catalogue's `seconds`), for a hand cue that names no end.
 */
export function sceneCues(s: Scene, lengthOf: (sound: string) => number | undefined = () => undefined): PlacedCue[] {
  const hand = s.file.sounds;
  const byId = new Map(hand.filter((c) => c.id).map((c) => [c.id!, c]));
  const placed: PlacedCue[] = [];
  // Defaults, unless a hand cue with the same id turns them off or replaces them (a merged default keeps its own id).
  for (const d of defaultCues(s)) if (!byId.has(d.id)) placed.push(d);
  for (const [i, c] of hand.entries()) {
    if (c.off || !c.sound || !c.at) continue;
    const start = timeOf(c.at, s.beats);
    const end = c.until !== undefined ? timeOf(c.until, s.beats) : start + (c.seconds ?? lengthOf(c.sound) ?? UNKNOWN_LENGTH);
    placed.push({ id: c.id ?? `${c.sound}@${i}`, ids: [], sound: c.sound, start, end: Math.min(s.seconds, end), ...(c.gain !== undefined ? { gain: c.gain } : {}), from: "hand", cause: c.id?.startsWith("auto:") ? "hand, in place of the default" : "hand", ...(c.why ? { why: c.why } : {}) });
  }
  // The cut: a scene is heard only while it is seen.
  const screen = onScreen(s);
  const cut = placed.flatMap((c) => clip([c.start, c.end], screen).map(([a, z]) => ({ ...c, start: round(a), end: round(z), screen: screen.filter(([sa]) => sa <= a + 1e-6).at(-1)?.[0] ?? 0, ...(screen.some(([sa]) => Math.abs(a - sa) < 1e-6 && sa > 0) ? { enters: true } : {}) })));
  // One stretch per element sound: groups that row at the same time row as one.
  const out: PlacedCue[] = [];
  for (const c of cut.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id))) {
    const into = c.from === "element" ? out.findLast((o) => o.from === "element" && o.sound === c.sound && o.gain === c.gain && c.start <= o.end + GAP) : undefined;
    if (into) {
      into.end = Math.max(into.end, c.end);
      if (!into.ids.includes(c.id)) into.ids.push(c.id);
      if (!into.cause.split(", ").includes(c.cause)) into.cause += `, ${c.cause}`;
    } else out.push({ ...c, ids: [c.id] });
  }
  return out.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
}

/**
 * What is wrong with a scene's cues against the catalogue: a hand cue naming a sound the catalogue lacks, or a wanted
 * one with no file; a gesture sound heard without a `why`; a hand cue for a default id no element gives. Element
 * defaults whose sound cannot be used yet are warnings: the plan plays a placeholder there.
 */
export function cueProblems(s: Scene, sounds: Sound[]): { level: "error" | "warning"; text: string }[] {
  const out: { level: "error" | "warning"; text: string }[] = [];
  const of = new Map(sounds.map((x) => [x.id, x]));
  const defaults = defaultCues(s);
  const ids = new Set(defaults.map((d) => d.id));
  for (const [i, c] of s.file.sounds.entries()) {
    const name = `sound cue ${c.id ?? `${c.sound} (${i})`}`;
    if (c.id?.startsWith("auto:") && !ids.has(c.id)) out.push({ level: "error", text: `${name}: no element of the scene brings a default with this id (npm run sound -- cues SCENE lists them)` });
    if (c.off || !c.sound) continue;
    const x = of.get(c.sound);
    if (!x) out.push({ level: "error", text: `${name}: no sound "${c.sound}" in the catalogue (content/sounds/)` });
    else if (x.status === "wanted" || !x.file) out.push({ level: "error", text: `${name}: "${c.sound}" is wanted, not taken yet: nothing may use it` });
    if (x?.gesture && !c.why?.trim()) out.push({ level: "error", text: `${name}: "${c.sound}" is a gesture (it suggests something no source says): say in "why" why it is heard` });
  }
  for (const d of new Set(defaults.map((d) => d.sound))) {
    const x = of.get(d);
    if (!x || x.status === "wanted" || !x.file) out.push({ level: "warning", text: `the elements' default sound "${d}" is ${x ? "wanted, not taken yet" : "not in the catalogue"}: a placeholder plays there` });
    else if (x.gesture) out.push({ level: "error", text: `the elements' default sound "${d}" is a gesture: a gesture is placed by hand, with a why` });
  }
  return out;
}
