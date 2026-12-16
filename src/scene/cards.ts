/**
 * The cards of an episode (#333): the intro sting, the title card, a card per chapter and the end screen, made from the
 * episode file and the series outline alone. Pure TypeScript, so the page and the tests use the same code.
 *
 * A card is a short scene of its own on the campaign stage: the same renderer as the scenes draws the map under it
 * (src/web/cards.ts), with a camera move, a light and the realms of a year, and the card's words on top. Its clock
 * starts at 0. The master command (#327) places cards between the scenes' shots like any shot.
 *
 * Cards claim nothing: the map under them is the series' map, the realms show what their own facts say (as in every
 * scene), and the words are the episode's own title, number and part titles.
 */
import type { Pair, SceneFile, Script } from "./model.ts";

export type CardKind = "intro" | "title" | "chapter" | "end";
/** A box of the 1280 × 720 layout (x, y, w, h): where nothing is drawn, so YouTube's end-screen elements can sit there. */
export type Box = [number, number, number, number];

export interface Card {
  /** `intro` (the owner's take), `intro-a`… (the takes), `title`, `chapter-PART`, `end`. */
  id: string;
  kind: CardKind;
  seconds: number;
  stage: string;
  /** The camera: where it starts and where it ends, centre in stage metres and picture width in km. */
  from: { look: Pair; width_km: number };
  to: { look: Pair; width_km: number };
  light: "day" | "evening" | "golden";
  /** The realms of this year BC on the map (the Gilded look), or none. */
  realms: number | null;
  /** The words: a small line over the main one, the main one, a line under it. */
  over?: string;
  main: string;
  under?: string;
  /** Intro takes differ in how the words arrive. */
  take?: "a" | "b" | "c";
  /** The end screen: boxes left free for YouTube's elements. */
  free?: Box[];
}

/** What the cards need of an episode file (content/episodes/ID.json). */
export interface EpisodeLike {
  number: number;
  title: string;
  parts: { id: string; title: string; block?: string; half?: string }[];
}

/** The series' name on the intro and the end screen. */
export const SERIES = "Hannibal";
/** The campaign stage and its two views the cards move between: the western Mediterranean, and Italy with Spain. */
export const CARD_STAGE = "campaign";
/** Inside the stage (2,400 × 1,350 km, centred on 0, 0): the wide view leaves 15 km of map at its east edge. */
const WIDE = { look: [60000, 0] as Pair, width_km: 2250 };
const NEAR = { look: [100000, 30000] as Pair, width_km: 1900 };
/** The year whose realms the cards show: the war's first (218 BC), the year the series' map is drawn for. */
export const CARD_YEAR = 218;

/** Lengths in seconds. The end screen is 20 s, the longest YouTube allows for its elements. */
export const CARD_SECONDS = { intro: 6, title: 5, chapter: 3, end: 20 } as const;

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

/**
 * The intro sting every episode opens with: take C, the golden light, the rule first, the letters rising one by one
 * (owner, 16 Dec 2026, "C for all … for now", to be revisited later; docs/decisions.md).
 */
export const INTRO_TAKE = "c" as const;

/**
 * Every card of an episode, the intro being the owner's take (`intro`). `next` is the next episode of the series
 * outline, if there is one. With `takes`, the three intro takes (`intro-a`, `intro-b`, `intro-c`) follow it, to compare.
 */
export function cardsOf(ep: EpisodeLike, next: EpisodeLike | null, o: { takes?: boolean } = {}): Card[] {
  const base = { stage: CARD_STAGE, realms: CARD_YEAR };
  const intro = (take: "a" | "b" | "c"): Card => ({
    ...base,
    id: `intro-${take}`,
    kind: "intro",
    take,
    seconds: CARD_SECONDS.intro,
    from: take === "b" ? NEAR : WIDE,
    to: take === "b" ? WIDE : NEAR,
    light: take === "c" ? "golden" : "evening",
    main: SERIES.toUpperCase(),
    under: "Der Zweite Punische Krieg",
  });
  const chapters = ep.parts.filter((p) => !NO_CHAPTER.has(p.block ?? ""));
  return [
    { ...intro(INTRO_TAKE), id: "intro" },
    ...(o.takes ? [intro("a"), intro("b"), intro("c")] : []),
    { ...base, id: "title", kind: "title", seconds: CARD_SECONDS.title, from: NEAR, to: WIDE, light: "evening", over: `Folge ${ep.number}`, main: ep.title },
    ...chapters.map((p, i): Card => ({
      ...base,
      id: `chapter-${p.id}`,
      kind: "chapter",
      seconds: CARD_SECONDS.chapter,
      from: WIDE,
      to: WIDE,
      light: "evening",
      over: `Kapitel ${i + 1}`,
      main: p.title,
    })),
    {
      ...base,
      id: "end",
      kind: "end",
      seconds: CARD_SECONDS.end,
      from: WIDE,
      to: NEAR,
      light: "evening",
      over: next ? "Nächste Folge" : SERIES,
      main: next ? next.title : "Ende der Serie",
      under: next ? `Folge ${next.number}` : undefined,
      free: END_FREE,
    },
  ];
}

/** The next episode by number, among the series' episodes. */
export const nextEpisode = <E extends EpisodeLike>(ep: E, all: E[]): E | null =>
  all.filter((e) => e.number > ep.number).sort((a, b) => a.number - b.number)[0] ?? null;

/**
 * A card as a scene file and script: one beat as long as the card, the camera from `from` to `to`, its light and
 * realms. The renderer draws it like any scene; it has no groups, so the ground and pace checks have nothing to find.
 */
export function cardScene(c: Card): { file: SceneFile; script: Script; seconds: Record<string, number> } {
  const file: SceneFile = {
    format: 1,
    title: `Card ${c.id}`,
    script: "card",
    stage: c.stage,
    timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a card: one beat as long as the card" },
    near: [c.from.look, c.to.look],
    time: [{ at: "card", light: c.light, hour: "keine", assume: "A card shows no hour; the light is the theme's look for cards." }],
    camera: [
      { at: "card", seconds: 0, look: c.from.look, width_km: c.from.width_km },
      { at: "card", seconds: c.seconds, look: c.to.look, width_km: c.to.width_km, ease: "in-out" },
    ],
    groups: [],
    texts: [],
    realms: c.realms === null ? [] : [{ at: "card", seconds: 0, year: c.realms }],
  };
  return { file, script: { title: file.title, beats: [{ id: "card", text: c.main, see: "the card" }] }, seconds: { card: c.seconds } };
}

/** 0 to 1: how far the words have come in at second t of a card (they arrive in the first second and a half, and leave in the last). */
export function wordsIn(c: Card, t: number): number {
  const s = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const arrive = c.kind === "intro" ? 2 : c.kind === "chapter" ? 0.6 : 1.2;
  const start = c.kind === "intro" ? 0.8 : 0.2;
  const leave = c.kind === "end" ? 0 : Math.min(0.8, c.seconds / 4);
  return Math.min(s((t - start) / arrive), leave ? s((c.seconds - t) / leave) : 1);
}
