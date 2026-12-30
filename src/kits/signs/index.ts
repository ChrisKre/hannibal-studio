/**
 * Signs of the campaign map (#616): the storytelling tools that are laid over the map for the length of a sentence. A
 * scene file's list `signs` says what a sign is, its words, its place and its facts; how it looks is one named style
 * (`signs` in data/block-style.json), drawn by src/kits/signs/draw.ts. Exact format: docs/features/campaign-map/formats.md.
 */
import style from "../../../data/block-style.json" with { type: "json" };
import { type Side, SIDES } from "../../scene/settings.ts";
import { type BeatTime, type Lockable, type Pair, type Pos, type Scene, ease, groupAt, place, timeOf } from "../../scene/model.ts";

/** `region` the name of a land; `word` a small label that explains something; `intro` a card for a new person; `number`
 * one large number; `source` a card with who says so; `speech` what someone said; `thought` what someone believed;
 * `question` the question the story now asks; `letter` a message on its way; `plan` a way somebody means to go;
 * `race` how far one is ahead of another; `inset` the whole map in small, with a frame round the land the picture shows. */
export const SIGNS = ["region", "word", "intro", "number", "source", "speech", "thought", "question", "letter", "plan", "race", "inset"] as const;
export type SignKind = (typeof SIGNS)[number];
/** Which side of its place a sign stands on; the drawing picks the one with room unless said. */
export const BESIDE = ["left", "right", "above", "below"] as const;

export interface Sign extends Lockable {
  /** Never changes: the editor and the notes know the sign by it. */
  id: string;
  sign: SignKind;
  from: string;
  to: string;
  /** What it belongs to: a place on the ground, or a group, with which it goes. */
  on?: Pos | { group: string };
  /** Or a fixed spot in the picture, 0,0 top left to 1,1 bottom right. A number and a question stand in the middle unless said. */
  screen?: Pair;
  /** `letter`, `plan`: instead of `on`, the points it goes through, first to last. */
  way?: Pos[];
  /** `race`, instead of `on`: two groups, the one behind and the one ahead. The sign goes with both, however they march. */
  between?: [string, string];
  beside?: (typeof BESIDE)[number];
  /** Whose it is, for a style that gives each side its own material; the side of its group unless said. */
  of?: Side;
  /** The land's name, the word, the person's name, what the number counts, what the source says, the words said or thought, the question. */
  words: string;
  /** `word`: what the word means, a few words more. */
  note?: string;
  /** `intro`: up to three lines about the person, each with its facts. */
  lines?: { words: string; facts: string[] }[];
  /** `number`, `race`: as its fact gives it. */
  number?: number;
  /** `source`, `speech`, `thought`: who says so, "Polybios 3,41". */
  source?: string;
  facts?: string[];
  /** What is taken for granted, or why it needs no fact. */
  assume?: string;
  without_fact?: string;
}
/** A sign at a second: how long it has been there, how long it stays, where its place lies on the ground now and when it came. */
export interface SignNow {
  sign: Sign;
  age: number;
  left: number;
  of?: Side;
  at?: Pair;
  first?: Pair;
  /** Two corners of the ground its group's men stand on as drawn, where they stand beside the group's own place. */
  men?: [Pair, Pair];
  /** Its whole way as a curve, and how much of it is gone, 0 to 1. */
  way?: Pair[];
  gone?: number;
  /** `race`: where the two are now. */
  span?: [Pair, Pair];
}

const BARE: readonly SignKind[] = ["number", "question"];
/** They ask, or show where on the map we are: they need no fact. */
export const STATES_NOTHING: readonly SignKind[] = ["question", "inset"];
const SAYS: readonly SignKind[] = ["source", "speech", "thought"];
/** The signs with a way, and the share of its time each needs to the end of it; then it rests there. */
export const GOES: Partial<Record<SignKind, number>> = { letter: 0.7, plan: 0.6 };
export const LINES = 3;

export const onGroup = (on: Sign["on"]): string | null => (on && typeof on === "object" && !Array.isArray(on) && "group" in on ? on.group : null);

/** The groups a sign needs: the one it hangs on, or the two it stands between. */
export const groupsOf = (x: Pick<Sign, "on" | "between">): string[] => [onGroup(x.on), ...(x.between ?? [])].filter((g) => g !== null);
/** Seconds a race takes to stretch its line. */
const STRETCH = 0.9;

/** Refuses a sign that cannot be read. */
export function checkSigns(s: Scene): void {
  const own = s.file.sign_style;
  if (own !== undefined && !Object.hasOwn(style.signs.styles, own)) throw new Error(`"sign_style": no style "${own}" for signs (${Object.keys(style.signs.styles).join(", ")})`);
  const seen = new Set<string>();
  for (const [i, x] of s.file.signs.entries()) {
    if (!/^[\w-]+$/.test(x.id ?? "")) throw new Error(`sign ${i}: needs an "id" of letters, digits and dashes`);
    const what = `sign ${x.id}`;
    if (seen.has(x.id)) throw new Error(`${what}: the id is there twice`);
    seen.add(x.id);
    if (!SIGNS.includes(x.sign)) throw new Error(`${what}: no sign "${x.sign}" (${SIGNS.join(", ")})`);
    if (timeOf(x.to, s.beats) <= timeOf(x.from, s.beats)) throw new Error(`${what}: "to" comes before "from"`);
    if (!x.words?.trim()) throw new Error(`${what}: has no "words"`);
    if (x.on && x.screen) throw new Error(`${what}: hangs on one thing: "on" or "screen", not both`);
    if (x.between && x.sign !== "race") throw new Error(`${what}: "between" belongs to race`);
    if (x.sign === "race") {
      if (x.on || x.screen || x.way) throw new Error(`${what}: a race stands "between" two groups, not at a place`);
      if (!Array.isArray(x.between) || x.between.length !== 2 || x.between[0] === x.between[1]) throw new Error(`${what}: "between" names two groups, the one behind and the one ahead`);
    }
    if (x.sign in GOES) {
      if (x.on || x.screen) throw new Error(`${what}: a ${x.sign} has a "way", not a place`);
      if (!Array.isArray(x.way) || x.way.length < 2) throw new Error(`${what}: "way" is a list of two points or more`);
      const p = x.way.map((q) => place(s.route, q, s.named));
      if (p.some((q, k) => k > 0 && q[0] === p[k - 1]![0] && q[1] === p[k - 1]![1])) throw new Error(`${what}: two points of its "way" are the same`);
    } else if (x.way) throw new Error(`${what}: a "way" belongs to ${Object.keys(GOES).join(" and ")}`);
    else if (!x.on && !x.screen && x.sign !== "race" && !BARE.includes(x.sign)) throw new Error(`${what}: say what it hangs on: "on" a place or a group, or a spot of the "screen"`);
    if (x.sign === "inset" && !x.screen) throw new Error(`${what}: a small map stands in a corner: say where on the "screen"`);
    if (x.beside !== undefined && !BESIDE.includes(x.beside)) throw new Error(`${what}: no side "${x.beside}" (${BESIDE.join(", ")})`);
    if (x.of !== undefined && !SIDES.includes(x.of)) throw new Error(`${what}: no side "${x.of}" it could be of (${SIDES.join(", ")})`);
    if (x.screen && !(x.screen.length === 2 && x.screen.every((v) => v >= 0 && v <= 1))) throw new Error(`${what}: "screen" is two numbers from 0 to 1`);
    for (const g of groupsOf(x)) if (!s.file.groups.some((q) => q.id === g)) throw new Error(`${what}: names no group "${g}"`);
    if (onGroup(x.on) === null && x.on) place(s.route, x.on as Pos, s.named);
    if ((x.sign === "speech" || x.sign === "thought") && !x.on) throw new Error(`${what}: hangs on whoever says it: "on" a group or a place`);
    if ((x.sign === "number" || x.sign === "race") !== (typeof x.number === "number")) throw new Error(`${what}: "number" belongs to the signs number and race, and only to them`);
    if (SAYS.includes(x.sign) && !x.source?.trim()) throw new Error(`${what}: name in "source" who says so`);
    if (x.sign === "intro" ? !x.lines?.length || x.lines.length > LINES : x.lines) throw new Error(`${what}: ${x.sign === "intro" ? `one to ${LINES} lines about the person` : `"lines" belong to an intro`}`);
  }
}

/** A curve through the points of a way (Catmull-Rom), so that a pulled point stays on it. */
export function curve(points: readonly Pair[], steps = 16): Pair[] {
  const out: Pair[] = [points[0]!];
  for (let i = 1; i < points.length; i++) {
    const [b, c] = [points[i - 1]!, points[i]!];
    const [a, d] = [points[i - 2] ?? b, points[i + 1] ?? c];
    for (let n = 1; n <= steps; n++) {
      const v = n / steps;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * v + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * v ** 2 + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * v ** 3)) as Pair);
    }
  }
  return out;
}
/** The first part of a line, up to a share of its length; its last point is where one is then. */
export function partOf(line: readonly Pair[], share: number): Pair[] {
  const long = line.map((p, i) => (i ? Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0));
  let left = Math.min(1, Math.max(0, share)) * long.reduce((k, v) => k + v, 0);
  const out: Pair[] = [line[0]!];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1]!, line[i]!];
    const f = Math.min(1, left / (long[i]! || 1));
    out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
    if (left <= long[i]!) break;
    left -= long[i]!;
  }
  return out;
}

/** The signs shown at a second, in the order of the file. */
export function signsAt(s: Scene, t: number): SignNow[] {
  const out: SignNow[] = [];
  for (const x of s.file.signs) {
    const [a, b] = [timeOf(x.from, s.beats), timeOf(x.to, s.beats)];
    if (t < a || t >= b) continue;
    const of = x.of ?? s.file.groups.find((g) => g.id === onGroup(x.on))?.side;
    const now: SignNow = { sign: x, age: t - a, left: b - t, ...(of ? { of } : {}) };
    if (x.between) {
      const [from, to] = x.between.map((g) => [middle(s, g, a), middle(s, g, t)] as const) as [[Pair, Pair], [Pair, Pair]];
      const half = (p: Pair, q: Pair): Pair => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      out.push({ ...now, at: half(from[1], to[1]), first: half(from[0], to[0]), span: [from[1], to[1]], gone: ease((t - a) / STRETCH) });
    } else if (x.way) {
      const way = curve(x.way.map((p) => place(s.route, p, s.named)));
      const gone = ease((t - a) / (GOES[x.sign]! * (b - a)));
      // The words go with a letter and keep the side with room at the middle of its way; those of a plan stand at its goal.
      const [here, first] = x.sign === "letter" ? [partOf(way, gone).at(-1)!, partOf(way, 0.5).at(-1)!] : [way.at(-1)!, way.at(-1)!];
      out.push({ ...now, at: here, first, way, gone });
    } else out.push({ ...now, ...(x.on ? { at: anchor(s, x, t), first: anchor(s, x, a) } : {}) });
  }
  return out;
}
function anchor(s: Scene, x: Sign, t: number): Pair {
  const id = onGroup(x.on);
  return id === null ? place(s.route, x.on as Pos, s.named) : middle(s, id, t);
}
function middle(s: Scene, id: string, t: number): Pair {
  const marks = groupAt(s, s.file.groups.find((g) => g.id === id)!, t);
  return [0, 1].map((i) => marks.reduce((k, m) => k + (i ? m.y : m.x), 0) / marks.length) as Pair;
}

// ---- Calm and evidence ---------------------------------------------------------------------------------------------

export interface SignProblem {
  level: "error" | "warning";
  text: string;
}
/** Never more than this many at once, one a sentence (the owner, 29 Dec 2026). */
export const AT_ONCE = 3;
/** A sign may stay this long after its sentence: the time to look away. */
const LINGER = 1;
/** How far a sentence worked out from its words may lie beside the spoken one. */
const LOOSE = 0.5;

const sentences = (text: string) => text.split(/(?<=[.!?…])\s+(?=\S)/).filter((x) => x.trim());
const count = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** From when to when each sentence is spoken, in seconds of the script: as the beat says, or by its words. */
export function sentenceTimes(beats: readonly BeatTime[], pause: number): { beat: string; n: number; from: number; to: number }[] {
  return beats.flatMap((b) => {
    const list = sentences(b.text);
    const long = Math.max(0.1, b.end - b.start - pause);
    let words = 0;
    const starts = b.sentences?.length === list.length ? b.sentences.map((x) => b.start + x) : list.map((x) => {
      const at = b.start + (words / Math.max(1, b.words)) * long;
      words += count(x);
      return at;
    });
    return starts.map((from, i) => ({ beat: b.id, n: i + 1, from, to: starts[i + 1] ?? b.end }));
  });
}

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
/** The numbers a claim gives, in digits ("38,000", "8 000") or as an English word below a hundred. */
export function numbersIn(claim: string): Set<number> {
  const out = new Set([...claim.matchAll(/\d{1,3}(?:[, ]\d{3})+(?!\d)|\d+/g)].map((m) => Number(m[0].replace(/[, ]/g, ""))));
  for (const w of claim.toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) ?? []) {
    const [a, b] = w.split("-") as [string, string?];
    if (b === undefined && ONES.includes(a)) out.add(ONES.indexOf(a));
    else if (TENS.includes(a) && (b === undefined || ONES.indexOf(b) > 0)) out.add(20 + 10 * TENS.indexOf(a) + (b ? ONES.indexOf(b) : 0));
  }
  return out;
}

/** What is wrong with a scene's signs: nothing behind them, a number no fact gives, or more than the eye can take. */
export function signProblems(s: Scene, claim: (fact: string) => string | null): SignProblem[] {
  const out: SignProblem[] = [];
  const say = (level: SignProblem["level"], x: Sign, text: string) => out.push({ level, text: `sign ${x.id}: ${text}` });
  const spoken = sentenceTimes(s.beats, s.file.timing.pause);
  const taken = new Map<unknown, string>();
  const spans = s.file.signs.map((x) => ({ x, a: timeOf(x.from, s.beats), b: timeOf(x.to, s.beats) }));
  for (const { x, a, b } of spans) {
    if (!STATES_NOTHING.includes(x.sign) && !x.facts?.length && !(x.assume ?? x.without_fact)?.trim()) say("error", x, `rests on nothing: name its "facts", or say in "assume" what is taken for granted`);
    if (["number", "source", "speech", "thought", "letter", "plan", "race"].includes(x.sign) && !x.facts?.length) say("error", x, `a ${x.sign} needs a fact`);
    if (x.way && !x.assume?.trim()) say("error", x, `say in "assume" what of its way no source gives`);
    for (const l of x.lines ?? []) if (!l.facts?.length) say("error", x, `the line "${l.words}" names no fact`);
    for (const f of new Set([...(x.facts ?? []), ...(x.lines ?? []).flatMap((l) => l.facts ?? [])])) if (claim(f) === null) say("error", x, `no fact "${f}"`);
    if (x.number !== undefined && x.facts?.length && !x.facts.some((f) => numbersIn(claim(f) ?? "").has(x.number!))) say("error", x, `none of its facts gives the number ${x.number}`);
    if (/[„“”"»«]/.test(x.words)) say("warning", x, "quotation marks are for words a source gives as direct speech: is this one?");
    // The sentence it belongs to: the one being spoken once the sign has come.
    const mine = spoken.findLast((q) => q.from <= a + LOOSE);
    if (mine) {
      const other = taken.get(mine);
      if (other) say("warning", x, `begins in the same sentence as ${other} (${mine.beat}, sentence ${mine.n}): one sign a sentence`);
      else taken.set(mine, x.id);
      if (b > mine.to + LINGER + LOOSE) say("warning", x, `stays ${(b - mine.to).toFixed(1)} s after its sentence (${mine.beat}, sentence ${mine.n}): a sign leaves with it`);
    }
    if (spans.filter((q) => q.a <= a && a < q.b).length > AT_ONCE) say("warning", x, `more than ${AT_ONCE} signs at once`);
  }
  return out;
}
