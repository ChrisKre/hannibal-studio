/**
 * The cards of an episode (#333, #773): the title card, a card per chapter and the end screen, made from the episode file and
 * the series' settings alone. Pure TypeScript, so the page and the tests use the same code.
 *
 * Every card is a page of one medieval book, the scorched chronicle (the owner's pick, 30 Dec 2026): src/kits/book/ draws the
 * page, and the map in its windows comes from the scenes' renderer (src/web/cards.ts). A card's clock starts at 0.
 * `npm run master` (src/film/timeline.ts) places cards between the scenes' shots like any shot.
 *
 * Cards claim nothing: the map is the series' map, the realms show what their own facts say (as in every scene), and the
 * words are the episode's own title, number and part titles. Spears, thorns and shields are ornament.
 */
import type { Step } from "../map/world.ts";
import type { Then } from "./block-map.ts";
import type { CameraKey, Pair, SceneFile, Script } from "./model.ts";
import { CARDS, type CardView, type Side, TITLE as SERIES } from "./settings.ts";

export type CardKind = "title" | "chapter" | "end";
/** A box of the 1280 × 720 layout (x, y, w, h): where nothing is drawn, so YouTube's end-screen elements can sit there. */
export type Box = [number, number, number, number];
/** The pages of the book: scorched parchment, or black with gold for a dark moment. */
export const PAGES = ["parchment", "black"] as const;
export type PageKind = (typeof PAGES)[number];

export interface Card {
  /** `title`, `chapter-PART`, `end`. */
  id: string;
  kind: CardKind;
  seconds: number;
  page: PageKind;
  stage: string;
  /** The camera over the map behind the page: each key a move from second `at` on, `seconds` long. */
  camera: (CardView & { at: number; seconds: number })[];
  /** The moment of the story the map shows: after an event, or at the end of a year BC. */
  realms: Then;
  /** The series' name, whose shield and spears the page carries, and which chapter it is: every chapter has another piece of skin. */
  series: string;
  side: Side;
  number: number;
  /** The words: a small line over the main one, the main one. */
  over?: string;
  main: string;
  /** The end screen: boxes left free for YouTube's elements. */
  free?: Box[];
}

/** What the cards need of an episode file (content/episodes/ID.json). */
export interface EpisodeLike {
  number: number;
  title: string;
  /** What it tells, and when: from these follows how things stand on its map (`standsOf`). */
  events?: string[];
  span?: { from: string; to?: string };
  /** Where the title card's fire opens the map: the place the story begins. The series' own near view without it. */
  opens?: CardView;
  /** `page`: "black" for a part that tells of a night, a death or the fall of a city. `opens`: the land its chapter card shows, else the episode's. */
  parts?: { id: string; title: string; block?: string; half?: string; page?: PageKind; opens?: CardView }[];
}

/** Lengths in seconds. The end screen is 20 s, the longest YouTube allows for its elements. */
export const CARD_SECONDS = { title: 8, chapter: 4, end: 20 } as const;
/** The title card: when the page has closed in, and when the fire begins and the camera goes down to where the story starts. */
export const TITLE_CLOCK = { closed: 1.95, fire: 6 } as const;

/**
 * The end screen's free boxes, in the 1280 × 720 layout: two video boxes on the right (16:9, 400 wide, YouTube's
 * element at about a third of the picture), and a round subscribe button at the lower left. Our layout, not YouTube's
 * numbers: in YouTube Studio the elements are dragged into these boxes. The words stay in the upper left.
 */
export const END_FREE: Box[] = [
  [820, 110, 400, 225],
  [820, 385, 400, 225],
  [80, 470, 140, 140],
];

/** Where the end screen's words stand (x, y, w, h in the 1280 × 720 layout): above the subscribe button, left of the videos. */
export const END_WORDS: Box = [80, 110, 680, 300];
/** Whether two boxes overlap. */
export const overlaps = (a: Box, b: Box) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

/** Parts that get no chapter card: the cold open runs before the title, and the title is its own card. */
const NO_CHAPTER = new Set(["cold-open", "title"]);

/** A date BC ("218", "218-11") as a number that grows with time. A year alone counts as its beginning, or as its end. */
const moment = (date: string, end = false): number => {
  const [year, month] = date.split("-").map(Number);
  return -year! * 100 + (month ?? (end ? 99 : 0));
};
/**
 * How things stand on an episode's map: `begins`, right before the first of its events within its span, so that a title
 * never gives away what the episode tells; `ends`, right after the last one. An event it only looks back or ahead to lies
 * outside its span and does not count. Without such an event: the end of the year before the span; without a span: `year`.
 */
export function standsOf(ep: EpisodeLike, steps: readonly Pick<Step, "id" | "date">[], year: number): { begins: Then; ends: Then } {
  const { span } = ep;
  if (!span) return { begins: { year }, ends: { year } };
  const [from, to] = [moment(span.from), moment(span.to ?? span.from, true)];
  const told = steps.flatMap((e, i) => (e.date && ep.events?.includes(e.id) && moment(e.date.from) <= to ? [{ i, from: moment(e.date.from), to: moment(e.date.to ?? e.date.from, true) }] : []));
  const inside = told.filter((e) => e.from >= from);
  // Dated "209 to 208" in an episode about 208: counts where nothing lies wholly inside.
  const own = (inside.length ? inside : told.filter((e) => e.to >= from)).map((e) => e.i);
  const before: Then = { year: Number.parseInt(span.from) + 1 };
  if (!own.length) return { begins: before, ends: before };
  return { begins: own[0]! > 0 ? { after: steps[own[0]! - 1]!.id } : before, ends: { after: steps[own.at(-1)!]!.id } };
}

/** Every card of an episode. `next` is the next episode of the series outline, if there is one; `steps` the story's events in order (src/check/world.ts). */
export function cardsOf(ep: EpisodeLike, next: EpisodeLike | null, steps: readonly Pick<Step, "id" | "date">[] = [], of = CARDS): Card[] {
  if (!of) throw new Error(`the series "${SERIES}" has no cards: its data/series.json has no "cards" (docs/features/film-and-packaging/formats.md)`);
  const { wide } = of;
  const { begins, ends } = standsOf(ep, steps, of.year);
  const base = { page: "parchment", stage: of.stage, realms: begins, series: SERIES, side: of.side, number: 0 } as const;
  const still = [{ ...wide, at: 0, seconds: 0 }];
  const { fire } = TITLE_CLOCK;
  return [
    {
      ...base,
      id: "title",
      kind: "title",
      seconds: CARD_SECONDS.title,
      camera: [...still, { look: wide.look, width_km: wide.width_km * 0.965, at: 0, seconds: fire - 0.1 }, { ...(ep.opens ?? of.near), at: fire, seconds: CARD_SECONDS.title - fire }],
      over: `Folge ${ep.number}`,
      main: ep.title,
    },
    ...(ep.parts ?? []).filter((p) => !NO_CHAPTER.has(p.block ?? "")).map((p, i): Card => ({
      ...base,
      id: `chapter-${p.id}`,
      kind: "chapter",
      seconds: CARD_SECONDS.chapter,
      page: p.page ?? base.page,
      camera: [{ ...(p.opens ?? ep.opens ?? of.near), at: 0, seconds: 0 }],
      number: i + 1,
      over: `Kapitel ${i + 1}`,
      main: p.title,
    })),
    { ...base, id: "end", kind: "end", realms: ends, seconds: CARD_SECONDS.end, camera: still, over: next ? "Nächste Folge" : SERIES, main: next ? next.title : "Ende der Serie", free: END_FREE },
  ];
}

/** The next episode by number, among the series' episodes. */
export const nextEpisode = <E extends EpisodeLike>(ep: E, all: E[]): E | null =>
  all.filter((e) => e.number > ep.number).sort((a, b) => a.number - b.number)[0] ?? null;

/**
 * The map behind a card as a scene file and script: one beat as long as the card, with its camera and realms, by day. The
 * renderer draws it like any scene; it has no groups, so the ground and pace checks have nothing to find.
 */
export function cardScene(c: Card): { file: SceneFile; script: Script; seconds: Record<string, number> } {
  const file: SceneFile = {
    format: 1,
    title: `Card ${c.id}`,
    script: "card",
    stage: c.stage,
    timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a card: one beat as long as the card" },
    time: [{ at: "card", light: "day", hour: "keine", assume: "A card shows no hour; the light is the look of the cards." }],
    camera: c.camera.map((k): CameraKey => ({ at: String(k.at), seconds: k.seconds, look: k.look as Pair, width_km: k.width_km, ease: "in-out" })),
    groups: [],
    texts: [],
    realms: [{ at: "card", seconds: 0, ...c.realms }],
  };
  return { file, script: { title: file.title, beats: [{ id: "card", text: c.main, see: "the card" }] }, seconds: { card: c.seconds } };
}
