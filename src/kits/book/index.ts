/**
 * Pages of the war book inside a scene (#773; scene list `leaves`): for the length of a sentence or two the picture turns into a
 * page, and back into the map. What a page says is a claim, so it names its facts or says what is assumed. Here is what a scene
 * file may say; `leaves.ts` has the layouts, `src/web/leaves.ts` draws them. Exact format: docs/features/film-and-packaging/formats.md.
 */
import type { Lockable, Pair, Pos, Scene } from "../../scene/model.ts";
import type { PageKind } from "../../scene/cards.ts";
import type { Side } from "../../scene/settings.ts";
import type { Kit } from "../kit.ts";

/**
 * `question` the question the story now asks; `year` a jump in time; `person` who comes in; `opponents` two who meet; `scene` the
 * running picture in a frame; `source` who says so; `tellings` two tellings that disagree; `plan` what somebody means to do, only
 * drawn; `numbers` two to four numbers side by side; `thing` the picture explained with up to three labels; `outcome` how it ended;
 * `turn` no page, only the way from the picture before to the picture now, for a jump of the camera.
 */
export const LEAVES = ["question", "year", "person", "opponents", "scene", "source", "tellings", "plan", "numbers", "thing", "outcome", "turn"] as const;
export type LeafKind = (typeof LEAVES)[number];
/** From picture to picture: fire to another place, a turned page to another time, ink to what is only drawn, a blade to a battle. */
export const WAYS = ["fire", "leaf", "ink", "blade"] as const;
export type Way = (typeof WAYS)[number];

export interface LeafLine {
  words: string;
  note?: string;
  number?: number;
  source?: string;
  on?: Pos;
  facts?: string[];
}
export interface Leaf extends Lockable {
  /** Never changes. */
  id: string;
  page: LeafKind;
  from: string;
  to: string;
  /** How it comes and goes; each kind has a way of its own. */
  in?: Way;
  out?: Way;
  /** "black" for a night, a death or the fall of a city. */
  skin?: PageKind;
  words?: string;
  note?: string;
  number?: number;
  source?: string;
  /** Whose shield and spears; the series' own unless said. */
  of?: Side;
  /** `person`, `opponents`: ids of the series' leaders. */
  who?: string[];
  lines?: LeafLine[];
  /** `plan`: the points it goes through. */
  way?: Pos[];
  facts?: string[];
  assume?: string;
}
/** A page at a second. `came` and `goes`: how far it has come and gone, 0 to 1. */
export interface LeafNow {
  leaf: Leaf;
  age: number;
  /** The second of the script it begins. */
  from: number;
  came: number;
  goes: number;
  way: Pair[];
  spots: (Pair | null)[];
}
/** Seconds a way from picture to picture takes. */
export const PASS = 1.1;
const OWN: Record<LeafKind, Way> = { question: "leaf", year: "leaf", person: "leaf", opponents: "blade", scene: "ink", source: "leaf", tellings: "leaf", plan: "ink", numbers: "leaf", thing: "ink", outcome: "fire", turn: "fire" };
export const wayOf = (x: Leaf, end: "in" | "out"): Way => x[end] ?? OWN[x.page];

/** The fields a kind needs, beside its words; what is not named here and not free is refused. */
const NEEDS: Record<LeafKind, readonly (keyof Leaf)[]> = { question: ["words"], year: ["number"], person: ["words", "who"], opponents: ["who"], scene: ["words"], source: ["words", "source"], tellings: ["words", "lines"], plan: ["words", "way"], numbers: ["words", "lines", "note"], thing: ["words", "lines"], outcome: ["words"], turn: [] };
const MAY: Partial<Record<LeafKind, readonly (keyof Leaf)[]>> = { year: ["words"], person: ["note"], plan: ["note"], numbers: ["source"], thing: ["note"], outcome: ["note"] };
const LINES: Partial<Record<LeafKind, readonly [number, number]>> = { tellings: [2, 2], numbers: [2, 4], thing: [1, 3] };
const PARTS = ["words", "note", "number", "source", "who", "lines", "way"] as const;
/** They ask, or only change the picture: they need no fact. */
export const STATES_NOTHING: readonly LeafKind[] = ["question", "turn"];

export const leaves: Kit<Leaf, LeafNow> = {
  list: "leaves",
  name: "Buchkarte",
  names: "Buchkarten",
  title: (x) => (x.words ? `Buchkarte „${x.words}“` : "Buchkarte"),
  times: ["from", "to"],
  places: (x) => [...(x.way ?? []), ...(x.lines ?? []).flatMap((l) => (l.on ? [l.on] : []))],
  held: false,
  whole: true,
  check(x, told) {
    const what = `leaf ${x.id}`;
    if (!/^[\w-]+$/.test(x.id ?? "")) throw new Error(`leaf "${x.from}": needs an "id" of letters, digits and dashes`);
    if (!LEAVES.includes(x.page)) throw new Error(`${what}: no page "${x.page}" (${LEAVES.join(", ")})`);
    for (const end of ["in", "out"] as const) if (x[end] !== undefined && !WAYS.includes(x[end]!)) throw new Error(`${what}: no way "${x[end]}" (${WAYS.join(", ")})`);
    if (x.skin !== undefined && !["parchment", "black"].includes(x.skin)) throw new Error(`${what}: "skin" is parchment or black`);
    for (const k of PARTS) {
      const has = k === "number" ? typeof x[k] === "number" : typeof x[k] === "string" ? !!(x[k] as string).trim() : !!(x[k] as unknown[] | undefined)?.length;
      if (NEEDS[x.page].includes(k) && !has) throw new Error(`${what}: a page "${x.page}" needs "${k}"`);
      if (x[k] !== undefined && !NEEDS[x.page].includes(k) && !MAY[x.page]?.includes(k)) throw new Error(`${what}: "${k}" does not belong to a page "${x.page}"`);
    }
    if (x.who && x.who.length !== (x.page === "person" ? 1 : 2)) throw new Error(`${what}: "who" names ${x.page === "person" ? "one leader" : "two leaders"}`);
    if (x.way && x.way.length < 2) throw new Error(`${what}: "way" is a list of two points or more`);
    const n = LINES[x.page];
    if (n && !(x.lines!.length >= n[0] && x.lines!.length <= n[1])) throw new Error(`${what}: a page "${x.page}" has ${n[0] === n[1] ? n[0] : `${n[0]} to ${n[1]}`} lines`);
    for (const l of x.lines ?? []) {
      if (!l.words?.trim()) throw new Error(`${what}: a line has no "words"`);
      if (x.page === "tellings" && !l.source?.trim()) throw new Error(`${what}: name in "source" who tells "${l.words}"`);
      if (x.page === "numbers" && !(l.number! > 0)) throw new Error(`${what}: the line "${l.words}" needs its "number"`);
      if (x.page === "thing" && !l.on) throw new Error(`${what}: the label "${l.words}" needs "on", the place it points at`);
    }
    const long = told.at(x.to) - told.at(x.from);
    if (x.page === "turn" ? long < 0.4 || long > 3 : long < 2 * PASS + 1) throw new Error(`${what}: ${x.page === "turn" ? "a turn takes 0.4 to 3 seconds" : `a page needs at least ${2 * PASS + 1} seconds to come, be read and go`}`);
  },
  now(x, t, told) {
    const [a, b] = [told.at(x.from), told.at(x.to)];
    if (t < a || t >= b) return null;
    const turn = x.page === "turn", part = (s: number, long: number) => Math.min(1, Math.max(0, s / long));
    return { leaf: x, age: t - a, from: a, came: part(t - a, turn ? b - a : PASS), goes: turn ? 0 : part(t - b + PASS, PASS), way: (x.way ?? []).map(told.place), spots: (x.lines ?? []).map((l) => (l.on ? told.place(l.on) : null)) };
  },
  without_facts: "assumed",
};

/** What is wrong with a scene's leaves: nothing behind them, a number no fact gives, or something that cannot be read. */
export function leafProblems(s: Scene, claim: (fact: string) => string | null, given: { at: (when: string) => number; still: (from: number, to: number) => boolean; numbers: (claim: string) => Set<number>; leader: (id: string) => boolean }): { level: "error" | "warning"; text: string }[] {
  const out: { level: "error" | "warning"; text: string }[] = [];
  const list = s.file.leaves ?? [];
  const spans = list.map((x) => [given.at(x.from), given.at(x.to)] as const);
  for (const [i, x] of list.entries()) {
    const say = (level: "error" | "warning", text: string) => out.push({ level, text: `leaf ${x.id}: ${text}` });
    const [a, b] = spans[i]!;
    if (list.findIndex((y) => y.id === x.id) < i) say("error", "the id is there twice");
    if (spans.some(([c, d], j) => j < i && c < b && a < d)) say("error", "another leaf is still there: one at a time");
    const own = x.facts ?? [], lines = x.lines ?? [], all = [...own, ...lines.flatMap((l) => l.facts ?? [])];
    if (!STATES_NOTHING.includes(x.page) && !all.length && !x.assume?.trim()) say("error", `rests on nothing: name its "facts", or say in "assume" what is taken for granted`);
    if (["source", "plan"].includes(x.page) && !own.length) say("error", `a page "${x.page}" needs a fact`);
    if (x.page === "tellings" || x.page === "numbers") for (const l of lines) if (!l.facts?.length) say("error", `the line "${l.words}" names no fact`);
    if (x.way && !x.assume?.trim()) say("error", `say in "assume" what of its way no source gives`);
    for (const f of new Set(all)) if (claim(f) === null) say("error", `no fact "${f}"`);
    if (x.page === "numbers") for (const l of lines) if (l.facts?.length && !l.facts.some((f) => given.numbers(claim(f) ?? "").has(l.number!))) say("error", `none of its facts gives the number ${l.number}`);
    for (const who of x.who ?? []) if (!given.leader(who)) say("error", `the series has no leader "${who}"`);
    if ((x.way || lines.some((l) => l.on)) && !given.still(a, b)) say("error", "the camera moves under it, and what it points at would run away: let it stand still from the page's beginning to its end");
    for (const w of [x.words, ...lines.map((l) => l.words)]) if (w && /[„“”"»«]/.test(w)) say("warning", "quotation marks are for words a source gives as direct speech: are these?");
    if (x.page !== "turn") for (const y of [...s.file.signs.map((q) => ({ what: `sign ${q.id}`, ...q })), ...s.file.texts.map((q) => ({ what: `the text "${q.text}"`, ...q }))]) if (given.at(y.from) < b - PASS && a + PASS < given.at(y.to)) say("warning", `covers ${y.what}`);
  }
  return out;
}
