/**
 * What the owner adds to a scene by hand (#395): a sign of the campaign map or a piece of writing. Which kinds there are,
 * what each needs, when it stands, and the operation it becomes. Pure; src/web/editor-add.ts asks for the parts.
 */
import { beatTimeOf } from "../scene/keys.ts";
import type { Pair, Scene, Text } from "../scene/model.ts";
import { sentenceTimes, type Sign, type SignKind } from "../scene/signs.ts";
import type { Op } from "./ops.ts";

export type Place = "ground" | "thing" | "thing-or-spot" | "spot" | "way" | "pair";
export interface AddKind {
  id: SignKind | Text["kind"];
  list: "signs" | "texts";
  name: string;
  what: string;
  /** What a click means: a place on the ground, a troop or a place, a troop or a spot of the picture, a spot, one point more of a way, or one of two troops. */
  place: Place;
  /** Where it stands without a click. */
  spot?: Pair;
  /** What its words are called. */
  words: string;
  /** `must`: only with a fact; `or-why`: a fact, or one line of why; `none`: it states nothing. */
  backing: "must" | "or-why" | "none";
}
const MIDDLE: Pair = [0.5, 0.72];
export const KINDS: readonly AddKind[] = [
  { id: "word", list: "signs", name: "Wort", what: "Ein kleines Schild an einem Heer oder Ort, mit Erklärung", place: "thing", words: "Wort", backing: "or-why" },
  { id: "region", list: "signs", name: "Land", what: "Der Name eines Landes, groß auf der Karte", place: "ground", words: "Name", backing: "or-why" },
  { id: "speech", list: "signs", name: "Sprechblase", what: "Was jemand sagt, so wie eine Quelle es berichtet", place: "thing", words: "Was er sagt", backing: "must" },
  { id: "thought", list: "signs", name: "Gedanke", what: "Was jemand glaubt", place: "thing", words: "Was er denkt", backing: "must" },
  { id: "intro", list: "signs", name: "Vorstellung", what: "Eine Karte für jemanden, der neu ist", place: "thing-or-spot", spot: [0.8, 0.22], words: "Name", backing: "must" },
  { id: "number", list: "signs", name: "Zahl", what: "Eine große Zahl aus einem Fakt", place: "spot", spot: MIDDLE, words: "Was gezählt wird", backing: "must" },
  { id: "source", list: "signs", name: "Quelle", what: "Wer es sagt, und was", place: "ground", words: "Was dort steht, in unseren Worten", backing: "must" },
  { id: "question", list: "signs", name: "Frage", what: "Die Frage, die jetzt offen ist", place: "spot", spot: MIDDLE, words: "Frage", backing: "none" },
  { id: "letter", list: "signs", name: "Brief", what: "Eine Nachricht unterwegs", place: "way", words: "Was darin steht", backing: "must" },
  { id: "plan", list: "signs", name: "Geplanter Weg", what: "Ein Pfeil: wohin jemand will", place: "way", words: "Was er vorhat", backing: "must" },
  { id: "race", list: "signs", name: "Vorsprung", what: "Eine Linie zwischen zwei Heeren: wie weit eines voraus ist", place: "pair", words: "Was gezählt wird: Tage Vorsprung", backing: "must" },
  { id: "label", list: "texts", name: "Beschriftung", what: "Ein Name an einer Stelle der Karte", place: "ground", words: "Wortlaut", backing: "or-why" },
  { id: "caption", list: "texts", name: "Zeile unten", what: "Ein kurzer Satz am unteren Rand", place: "spot", spot: [0.5, 0.88], words: "Wortlaut", backing: "or-why" },
  { id: "counter", list: "texts", name: "Tag", what: "„3. Nacht“, oben links", place: "spot", spot: [0.07, 0.1], words: "Wortlaut", backing: "or-why" },
];
/** Signs belong to the campaign map; writing goes everywhere. */
export const kindsFor = (campaign: boolean) => KINDS.filter((k) => campaign || k.list === "texts");

/** What the owner has said so far. */
export interface Draft {
  kind: AddKind;
  words: string;
  note?: string;
  source?: string;
  number?: number;
  lines?: { words: string; fact: string }[];
  facts: string[];
  /** Without a fact: why. Of a way: what of it no source gives. */
  why: string;
  on?: Pair | { group: string };
  spot?: Pair;
  way: Pair[];
  /** Two troops: first the one behind, then the one ahead. */
  between: string[];
}
export const newDraft = (kind: AddKind): Draft => ({ kind, words: "", facts: [], why: "", way: [], between: [], ...(kind.id === "intro" ? { lines: [{ words: "", fact: "" }] } : {}) });

const SAYS = new Set<AddKind["id"]>(["speech", "thought", "source"]);
export const says = (k: AddKind) => SAYS.has(k.id);
/** These stand on a number, which one of its facts gives. */
export const counts = (k: AddKind) => k.id === "number" || k.id === "race";
/** Of these the owner says what no source gives: the way of a letter, how long the line of a race is. */
export const chosen = (k: AddKind) => k.place === "way" || k.place === "pair";
/** What is still missing before it can be added, in the order the form asks for it. */
export function missing(d: Draft): string[] {
  const k = d.kind;
  const lines = (d.lines ?? []).filter((l) => l.words.trim());
  return [
    ...(k.place === "way" ? (d.way.length < 2 ? [d.way.length ? "wo der Weg endet (Klick ins Bild)" : "wo der Weg beginnt (Klick ins Bild)"] : []) : k.place === "pair" ? (d.between.length < 2 ? [d.between.length ? "das Heer, das voraus ist (Klick ins Bild)" : "das Heer, das zurückliegt (Klick ins Bild)"] : []) : k.spot || d.on ? [] : ["die Stelle (Klick ins Bild)"]),
    ...(d.words.trim() ? [] : [k.words]),
    ...(says(k) && !d.source?.trim() ? ["wer es sagt"] : []),
    ...(k.id === "intro" && !lines.length ? ["eine Zeile über ihn"] : []),
    ...(k.backing === "none" || d.facts.length ? [] : k.backing === "must" ? ["ein Fakt"] : d.why.trim() ? [] : ["ein Fakt oder ein Warum"]),
    ...(k.id === "intro" && d.facts.length && lines.some((l) => !d.facts.includes(l.fact)) ? ["der Fakt zu jeder Zeile"] : []),
    ...(counts(k) && d.facts.length && d.number === undefined ? ["die Zahl"] : []),
    ...(chosen(k) && !d.why.trim() ? [k.place === "way" ? "was an dem Weg keine Quelle sagt" : "was an dem Abstand keine Quelle sagt"] : []),
  ];
}

/**
 * When it stands: a sign for the sentence spoken at a second, since each sentence has one sign and a sign leaves with
 * it; writing for the whole part of the script.
 */
export function spanAt(s: Scene, kind: AddKind, t: number): { from: string; to: string; start: number; end: number } {
  const beat = s.beats.findLast((b) => b.start <= t + 0.001) ?? s.beats[0]!;
  const mine = kind.list === "texts" ? undefined : sentenceTimes([beat], s.file.timing.pause).findLast((q) => q.from <= t + 0.001);
  const [start, end] = mine ? [mine.from, mine.to] : [beat.start, beat.end];
  /** A tenth of a second is as near as an ear can tell. */
  const at = (x: number) => beatTimeOf(Math.round(x * 10) / 10 < beat.start ? beat.start : Math.min(beat.end - 0.01, Math.round(x * 10) / 10), s.beats);
  return { from: start - beat.start < 0.05 ? beat.id : at(start), to: beat.end - end < 0.05 ? `${beat.id}.end` : at(end), start, end };
}

/** A name for it out of its words, which no other sign has. */
export function idFor(s: Pick<Scene, "file">, words: string): string {
  const plain = words.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();
  const base = plain.split(" ").slice(0, 4).join("-") || "zeichen";
  const taken = new Set(s.file.signs.map((x) => x.id));
  for (let n = 1; ; n++) if (!taken.has(n > 1 ? `${base}-${n}` : base)) return n > 1 ? `${base}-${n}` : base;
}

/** The line of the scene file. What is not said yet is left out, so that a half-made one can be drawn. */
export function thingOf(s: Scene, d: Draft, t: number): Sign | Text {
  const k = d.kind;
  const { from, to } = spanAt(s, k, t);
  const why = d.why.trim();
  const backing = { ...(d.facts.length ? { facts: d.facts } : {}) };
  const spot = d.spot ?? k.spot;
  const at = k.place === "way" ? { way: d.way } : k.place === "pair" ? { between: d.between } : d.on ? { on: d.on } : spot ? { screen: spot } : {};
  const words = d.words.replace(/\s+/g, " ").trim();
  if (k.list === "texts") return { text: words, kind: k.id as Text["kind"], from, to, ...(at as { on?: Pair; screen?: Pair }), ...backing, ...(why && !d.facts.length ? { why } : {}) } as Text;
  const lines = (d.lines ?? []).filter((l) => l.words.trim()).map((l) => ({ words: l.words.trim(), facts: l.fact ? [l.fact] : [] }));
  return {
    id: idFor(s, words), sign: k.id as SignKind, from, to, ...at, words,
    ...(k.id === "word" && d.note?.trim() ? { note: d.note.trim() } : {}),
    ...(k.id === "intro" ? { lines } : {}),
    ...(counts(k) && d.number !== undefined ? { number: d.number } : {}),
    ...(says(k) ? { source: (d.source ?? "").trim() } : {}),
    ...backing,
    ...(why && (chosen(k) || !d.facts.length) ? { assume: why } : {}),
  } as Sign;
}
/** Adds it; what the owner adds is locked by itself (ops.ts). */
export const addOps = (s: Scene, scene: string, d: Draft, t: number): Op[] => [{ op: "add", scene, target: d.kind.list, value: thingOf(s, d, t) }];
