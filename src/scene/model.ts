/**
 * The scene model: everything a frame needs, worked out from the scene file and the second alone. Pure TypeScript with
 * no browser and no Node APIs, so the page and the tests run the same code. No clock, no randomness, no memory of
 * earlier frames: `momentOf(scene, t)` gives the same answer for the same scene and second, in any order.
 *
 * Positions are stage metres (east, north). Times in the file count from the script's beats: "angriff" is the start of
 * that beat, "angriff +1.5" a second and a half into it, "angriff.end -1" one second before its end. docs/features/scenes/formats.md
 * describes the file.
 */

import style from "../../data/block-style.json" with { type: "json" };
import { elementOf, SIDES, type Side } from "./elements.ts";
import { type Battle, checkBattles, inBattle } from "./battle.ts";
import { checkMen, type Men } from "./counts.ts";
import { checkHosts, type Leader, type LeaderStand, type OrderKey, type Standing } from "./host.ts";
import { compileIntents, type Intent } from "./intents.ts";
import { checkSigns, type Sign, type SignNow, signsAt } from "./signs.ts";
import type { Then } from "./block-map.ts";

export type { Intent } from "./intents.ts";

export type Pair = [number, number];

// ---- The files -------------------------------------------------------------------------------------------------

export interface ScriptBeat {
  id: string;
  text: string;
  see: string;
  facts?: string[];
  without_fact?: string;
  /**
   * A beat that lasts longer than its words (#510, decided 27 Dec 2026): its whole length in seconds, and the second at
   * which each of its sentences begins. Between them the picture tells the story alone, as in a fight.
   */
  pace?: { seconds: number; sentences: number[] };
}
export interface Script {
  title: string;
  beats: ScriptBeat[];
}

export interface RouteFile {
  id: string;
  label: string;
  grade: string;
  /** x, y, height, metres along. */
  points: [number, number, number, number][];
  high: Pair[];
  length: number;
}

/**
 * A place: stage metres; a fraction of the route's length and metres across it towards the higher ground; or a named
 * place (one of the scene's `places`, or a mark or place of the stage), with an optional shift in metres east and north.
 */
export type Pos = Pair | { route: number; across?: number } | string | { place: string; shift?: Pair };

/**
 * Set on any object of a scene file (a key, a group, a text, a place, the file itself): the owner's hand, which the
 * agent's operations leave alone (src/studio/ops.ts, #297). Drawing ignores it.
 */
export interface Lockable {
  locked?: boolean;
}
/**
 * How a change moves from the value before to its own (#258): `in-out` starts and stops gently (the default, what
 * every change did before eases could be picked), `linear` keeps one speed, `in` starts gently and arrives at speed,
 * `out` leaves at speed and stops gently, `hold` keeps the value before until the change's end and then jumps.
 */
export type Ease = "linear" | "in" | "out" | "in-out" | "hold";
export const EASES: readonly Ease[] = ["linear", "in", "out", "in-out", "hold"];

/**
 * A change that starts `at` and takes `seconds` (0: a cut), or lasts `until` a time of the script instead: then it
 * stretches with the beats when a real voice makes them longer. `ease` says how it moves (in-out unless said).
 */
export interface Change extends Lockable {
  at: string;
  seconds?: number;
  until?: string;
  ease?: Ease;
}
export interface CameraKey extends Change {
  look: Pos;
  /** Width of the picture in kilometres. */
  width_km: number;
  /** Why this shot may show a fight from nearer than usual: the owner's word, with its date. Only for real men, until the next key. */
  nearer?: string;
}
export interface MoodKey extends Change {
  mood: "danger" | "relief" | "night";
  strength: number;
  on?: Pos;
  radius_km?: number;
}
export interface GroupKey extends Change {
  /** Where along the route the group stands, from its last mark to its first (fractions of the route). */
  along?: Pair;
  /** Metres across the route, towards the higher ground (negative: the lower side). */
  across?: number;
  /** Metres moved, east and north, on top of the place on the route. */
  shift?: Pair;
  /** Without a route: the marks spread evenly from the first place to the second (a scene with a route may use it too). */
  line?: [Pos, Pos];
  /** Each mark's own place, one per mark, in place of a line: what code writes when it puts every mark on its ground (boats on the water). */
  points?: Pos[];
  /** Which way the marks point, in degrees from north towards east: for props (boats, ships, horses) that have a bow. */
  facing?: number;
  alpha?: number;
  /** Set by the compiler, never in a file: the intent this key was made from (src/scene/intents.ts). A key without it is a hand key. */
  intent?: string;
}
/** What a group's marks are signs of. Boats, ships and elephants are signs too: a count of marks is never a number. */
export type GroupKind = "allobroges" | "carthaginians" | "column" | "fire" | "gauls" | "romans" | "boats" | "ships" | "elephants" | "horses" | "hanno";
export const GROUP_KINDS: readonly GroupKind[] = ["allobroges", "carthaginians", "column", "fire", "gauls", "romans", "boats", "ships", "elephants", "horses", "hanno"];
export interface Group extends Lockable {
  id: string;
  /** The old way to say who and what at once; a group now names an `element` and a `side` instead (#182). Filled in from them when left out. */
  kind: GroupKind;
  /** What is drawn: an element of the catalogue (src/scene/elements.ts, `npm run elements`). Filled in from `kind` when left out. */
  element?: string;
  /** Whose it is. Filled in from `kind` when left out. */
  side?: Side;
  /** Which body it stands for: an entity (content/entities/) or a name the sources give. For `counter.hero` the person whose portrait is drawn (data/block-style.json, `portraits`). */
  for?: string;
  count: number;
  /** Where it comes from (docs/evidence.md): `source` if a fact says it was there, `invented` for the picture only. */
  basis: "source" | "invented";
  facts?: string[];
  note?: string;
  /** How large its props are drawn, 1 by default (e.g. 1.5 for the larger boats). Claims nothing about a size. */
  size?: number;
  /** On the campaign map: how many men it is, from a second on. One block stands for 1,000 (src/scene/counts.ts). */
  men?: Men[];
  /** How those men go where they are drawn as men: in loose bands unless said, or closed (src/scene/host.ts). */
  orders?: OrderKey[];
  /** Whose banner stands at the head of those men on the map. */
  leader?: Leader;
  /** When a land element may be on the water: carried in boats, swimming, on rafts. The ground check lets it be wet then. */
  afloat?: { from: string; to: string; why: string }[];
  /** Where else it stands on purpose: camped in high mountains, inside a city, among another army. Without it the ground check refuses the picture. */
  stands?: { from: string; to: string; in: (typeof STANDS)[number]; why: string }[];
  /** Hand keys. A group its intents move needs none: keys here override the compiled motion only where they are set. */
  keys: GroupKey[];
}
/** What a group may stand in on its scene's word (`stands`), but for the water. */
export const STANDS = ["mountains", "city", "others"] as const;
/** The old kinds as element and side: who and what were one word before the catalogue (#182). */
export const KIND_ELEMENT: Record<GroupKind, { element: string; side: Side; for?: string }> = {
  column: { element: "counter.column", side: "carthage" },
  carthaginians: { element: "counter.foot", side: "carthage" },
  hanno: { element: "counter.foot", side: "carthage", for: "hanno" },
  allobroges: { element: "counter.foot", side: "gauls", for: "allobroges" },
  gauls: { element: "counter.foot", side: "gauls" },
  romans: { element: "counter.foot", side: "rome" },
  boats: { element: "boat", side: "carthage" },
  ships: { element: "ship", side: "rome" },
  elephants: { element: "elephant", side: "carthage" },
  horses: { element: "horse", side: "carthage" },
  fire: { element: "fire", side: "neutral" },
};
/** Elements a group may be: the rest (arrows, flashes, smoke, light, words) have their own lists in a scene file. */
const GROUP_FAMILIES = ["counter", "prop", "sign", "effect"];
const GROUP_ELEMENTS = new Set(["counter.foot", "counter.horse", "counter.column", "counter.hero", "boat", "ship", "raft", "elephant", "horse", "camp", "fire", "blaze"]);

/** A group with its element, side and kind all filled in; an element not in the catalogue, or a side it may not have, is refused. */
export function whoAndWhat(g: Group): Group {
  if (g.kind !== undefined && !GROUP_KINDS.includes(g.kind)) throw new Error(`group ${g.id}: no kind "${g.kind}" (${GROUP_KINDS.join(", ")})`);
  const old = g.kind ? KIND_ELEMENT[g.kind] : undefined;
  const element = g.element ?? old?.element;
  const side = g.side ?? old?.side;
  if (!element || !side) throw new Error(`group ${g.id}: name an element and a side (npm run elements)`);
  const e = elementOf(element);
  if (!GROUP_FAMILIES.includes(e.family) || !GROUP_ELEMENTS.has(e.id)) throw new Error(`group ${g.id}: "${element}" is not drawn as a group`);
  if (!SIDES.includes(side)) throw new Error(`group ${g.id}: no side "${side}" (${SIDES.join(", ")})`);
  if (e.sides !== "any" && !e.sides.includes(side)) throw new Error(`group ${g.id}: "${element}" cannot be on side "${side}" (${e.sides.join(", ")})`);
  const who = g.for ?? old?.for;
  if (element === "counter.hero") {
    const people = style.portraits.people as Record<string, { side: string }>;
    const list = Object.keys(people).join(", ");
    if (!who || !Object.hasOwn(people, who)) throw new Error(`group ${g.id}: ${who ? `no portrait of "${who}"` : `"for" must name the person whose portrait it is`} (${list})`);
    if (people[who]!.side !== side) throw new Error(`group ${g.id}: ${who} is on side "${people[who]!.side}", not "${side}"`);
    if (g.count !== 1) throw new Error(`group ${g.id}: a person is one mark, not ${g.count}`);
  }
  const kind = g.kind ?? kindOf(element, side, who);
  return { ...g, kind, element, side, ...(who ? { for: who } : {}) };
}
/** How the drawing code knew a group before the catalogue: the colour and the sign follow from the kind. */
function kindOf(element: string, side: Side, who?: string): GroupKind {
  if (element === "counter.column") return "column";
  if (element === "boat" || element === "raft") return "boats";
  if (element === "ship") return "ships";
  if (element === "elephant") return "elephants";
  if (element === "horse") return "horses";
  if (element === "fire" || element === "blaze") return "fire";
  if (side === "rome") return "romans";
  if (side === "gauls") return who === "allobroges" ? "allobroges" : "gauls";
  return who === "hanno" ? "hanno" : "carthaginians";
}

export interface Fall extends Lockable {
  group: string;
  /** Which mark, counted from the last of the group. */
  mark: number;
  at: string;
}
export interface Flash extends Lockable {
  at: string;
  on: Pos;
  seconds?: number;
  facts?: string[];
}
export interface Text extends Lockable {
  text: string;
  from: string;
  to: string;
  kind: "route-label" | "label" | "counter" | "caption";
  /** Spot in the picture, 0,0 top left to 1,1 bottom right; or on the ground. */
  screen?: Pair;
  on?: Pos;
  facts?: string[];
  without_fact?: string;
  /** Seconds it takes to fade in at `from` and out at `to` (#257); half a second unless said, 0 for a cut. */
  fade_in?: number;
  fade_out?: number;
}
export interface Arrow extends Lockable {
  from: Pos;
  to: Pos;
  at: string;
  grow: number;
  facts?: string[];
}
/**
 * A contact fight (storyboard v5, the owner's look of 8 Dec): the marks of two groups close until they touch and rub
 * slowly against each other; the loser's marks crack more and more and each fades to nothing at the moment it dies.
 * Marks are paired by their order in each group. A claim like any other: it names its facts, or says in `assume` why
 * the picture shows a fight the sources only imply.
 */
export interface Fight extends Lockable {
  a: string;
  b: string;
  from: string;
  to: string;
  /** The group that loses: `a` or `b`'s id. */
  loser: string;
  /** Which of the loser's marks die, counted from 0; all of them unless said. The rest crack and live. */
  dies?: number[];
  facts?: string[];
  assume?: string;
  /** Set by the compiler, never in a file: the attack this fight was made from. */
  intent?: string;
}
/**
 * A volley of arrows (storyboard v5): from the marks of one group, arcs through the air onto another group's marks or a
 * place, and the arrows stay stuck in the ground a moment. For fighting at a distance with bows.
 */
export interface Volley extends Lockable {
  at: string;
  /** The group that shoots. */
  shooters: string;
  /** The group shot at, or `on` a place. */
  target?: string;
  on?: Pos;
  /** Seconds in the air; 1.8 unless said. */
  seconds?: number;
  /** How many arrows are drawn; 14 unless said. Claims no number. */
  arrows?: number;
  facts?: string[];
  assume?: string;
}
/**
 * A highlight (storyboard v7): a glow that runs along a line of places (a river as drawn, a road) from its first place
 * to its last over `seconds`, breathes while the voice names it, and fades by `to`. A gesture that points: it claims no
 * more than the line it follows, which says `why` it runs where it does.
 */
export interface Highlight extends Lockable {
  points: Pos[];
  from: string;
  to: string;
  /** Seconds to run its length; 3 unless said. */
  seconds?: number;
  why: string;
}
export interface SnowKey extends Change {
  strength: number;
}
/** A rung of the light ladder (docs/style.md); night is the evening rung under the night grade. */
export type Light = "day" | "evening" | "golden" | "night";
export const LIGHT_STEPS: readonly Light[] = ["day", "evening", "golden", "night"];
/**
 * The time track: from `at`, over `seconds`, the light moves to this step. Each entry says which hour it shows
 * (`hour`, in words) and names the facts that give it, or says in `assume` why it is assumed (docs/style.md#light).
 */
export interface TimeKey extends Change {
  light: Light;
  hour: string;
  facts?: string[];
  assume?: string;
}
/** A column of smoke rising from a place, from `at` for `seconds`. A claim like any other: it names its facts. */
export interface Smoke extends Lockable {
  at: string;
  on: Pos;
  seconds: number;
  facts?: string[];
}
/**
 * The realms the map shows (#213, #522, docs/features/scenes/formats.md): from this change on, how things stood after an event
 * of the story (`after`) or at the end of a year BC (`year`); `year: null` takes them away. Who held what follows from the
 * events (src/map/world.ts), the shapes from the realm file (data/map/realms/CAMPAIGN.json). The new state fades in over
 * its seconds.
 */
export interface RealmKey extends Change {
  year?: number | null;
  /** An event in content/events/: finer than a year. */
  after?: string;
  /** The realm file; `hannibal` unless said. */
  campaign?: string;
}
/**
 * A realm gains ground (#213): the gold edge of one area draws itself along its border, then the band grows inward and
 * the plate fills. Before it starts the area is not shown. Driven by an event with its day (content/events/), never
 * by a picture alone; the area must hold in the year shown then.
 */
export interface Grow extends Lockable {
  area: string;
  at: string;
  /** How long it takes; 4 seconds unless said. */
  seconds?: number;
  event: string;
}
/**
 * A spotlight (#213): the world greys and darkens, and the plates of the named realms (area ids or the realm file's
 * sides) lift, their shadows deepening, while the voice names them. A mood: it claims nothing.
 */
export interface Spotlight extends Lockable {
  on: string[];
  from: string;
  to: string;
  /** How long it takes to fall and to lift; 1 second unless said. */
  seconds?: number;
}
/** The cities with a model on the campaign map (src/scene/block-map.ts, src/web/block-cities.ts). */
export const CITY_IDS = ["rome", "carthage", "new-carthage", "saguntum", "syracuse", "massalia", "capua", "tarentum"] as string[];
/** What the viewer sees of a city on the campaign map; each step has all of the one before. */
export const CITY_SHOWS = ["hidden", "visible", "named", "lit", "large"] as const;
/**
 * Which cities the campaign map shows (#521): from `at` over `seconds` each city named in `show` becomes hidden, visible,
 * named, lit or large; `*` means all others. It stays so until a later key names it. A scene without keys names all.
 * It says what the viewer sees, never who holds a city: that comes from the story.
 */
export interface CityKey extends Change {
  show: Record<string, (typeof CITY_SHOWS)[number]>;
}
/** How troops are drawn (#551; on the campaign map blocks or men, #417): the blocks of the style guide, a living mass of small pieces, or small figures. */
export const TROOPS = ["blocks", "mass", "men"] as const;
export type Troops = (typeof TROOPS)[number];
/** From `at` on troops are drawn so, until a later entry says otherwise: a cut, no blend. Only the drawing changes, never what happens. */
export interface TroopsKey extends Lockable {
  at: string;
  look: Troops;
}
/** How far a city is shown, named, lit and enlarged, each 0 to 1. */
export type CityLook = [shown: number, named: number, lit: number, large: number];

/** A place the scene names, in stage metres, with why it stands there. */
/**
 * A sound cue (#324): a sound of the catalogue (content/sounds/) from `at` until `until` (or for `seconds`, or for the
 * sound's own length), at `gain` decibels. Like a key, its times are beats with offsets, so it stretches with the
 * beats when the voice changes. Elements bring default cues (src/scene/elements.ts `sounds`, src/sound/cues.ts); a cue
 * with the `id` of a default replaces it, and `off: true` takes it away. Sounds claim nothing, but a gesture sound (a
 * horn no source names) says `why` it is heard.
 */
export interface Cue extends Lockable {
  /** For a default it replaces or turns off: `auto:SOUND:GROUP`, as `npm run sound -- cues SCENE` lists them. */
  id?: string;
  /** Left out only by a cue that turns a default off: `{ "id": "auto:…", "off": true }`. */
  sound?: string;
  at?: string;
  until?: string;
  seconds?: number;
  gain?: number;
  off?: boolean;
  why?: string;
}
export interface NamedPlace extends Lockable {
  at: Pair;
  why: string;
}
export interface SceneFile extends Lockable {
  format: 1;
  title: string;
  script: string;
  stage: string;
  /** `draft` while its brief is not approved: drawn for the storyboard's animatic, not for the film. */
  status?: "draft";
  /** `voice: true`: beats last as long as the narration in content/voice/SCRIPT.json (plus the pause), where it matches
   * the script (#116); otherwise, or without it, as long as their words at `words_per_minute`. */
  timing: { words_per_minute: number; pause: number; tail: number; how: string; voice?: boolean };
  /** A scene without a route places everything by stage metres or named places. */
  route?: { id: string; keys: (Change & { to: number })[] };
  places?: Record<string, NamedPlace>;
  /** Not drawn since 26 Dec 2026 (it placed the painted look's finer sheets); older scene files still carry it. */
  near?: Pos[];
  time?: TimeKey[];
  camera: CameraKey[];
  moods?: MoodKey[];
  groups: Group[];
  falls?: Fall[];
  flashes?: Flash[];
  smoke?: Smoke[];
  snow?: { above_m: number; soft_m: number; around: Pos; radius_km: number; keys: SnowKey[]; facts: string[]; why: string };
  texts: Text[];
  /** Signs over the campaign map, one a sentence (#616, src/scene/signs.ts). */
  signs?: Sign[];
  arrows?: Arrow[];
  fights?: Fight[];
  volleys?: Volley[];
  /** Fights worked out block by block (#510, src/scene/battle.ts); while one lasts, its blocks stand in for the marks of the groups in it. */
  battles?: Battle[];
  highlights?: Highlight[];
  realms?: RealmKey[];
  grows?: Grow[];
  spotlights?: Spotlight[];
  cities?: CityKey[];
  /** How troops are drawn, from when on; blocks unless said. */
  troops?: TroopsKey[];
  /** Sound cues pinned to beats (#324); the elements' default cues come on top (src/sound/cues.ts). */
  sounds?: Cue[];
  /**
   * What happens, in words the compiler turns into motion (#299, src/scene/intents.ts): marches, crossings, attacks,
   * retreats, holds and camps. Compiled keys and fights live in memory only; the file keeps the intents.
   */
  intents?: Intent[];
  /**
   * When this scene is in the film, if not always: spans of the script's time. Another scene of the same script, on
   * another stage, fills the rest (a cut from the campaign map to the Rhône, storyboard v3). Without it: always.
   */
  on_screen?: { from: string; to: string; why: string }[];
}

// ---- Times from beats ----------------------------------------------------------------------------------------------

/** Spoken words: anything with a letter or a digit. A dash or a colon is not a word. */
export const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export interface BeatTime {
  id: string;
  index: number;
  start: number;
  end: number;
  words: number;
  text: string;
  see: string;
  /** Its length at the scene's pace from its words, before a real voice: offsets into the beat stretch by `(end - start) / planned`. */
  planned: number;
  /** When each of its sentences begins, seconds into the beat, for a beat with a pace of its own. */
  sentences?: number[];
}

/**
 * Beat lengths from word counts at the scene's pace, plus a pause after each. `seconds` replaces the count for any beat
 * whose real length is known (from recorded or generated speech, step 2).
 */
export function beatTimes(script: Script, timing: SceneFile["timing"], seconds: Record<string, number> = {}): BeatTime[] {
  let t = 0;
  return script.beats.map((b, index) => {
    const n = words(b.text);
    // A beat with a pace of its own keeps it whatever the voice does: the fight in it is worked out for that length.
    const planned = b.pace?.seconds ?? (n / timing.words_per_minute) * 60 + timing.pause;
    const len = b.pace ? planned : (seconds[b.id] ?? planned);
    const beat = { id: b.id, index, start: round(t), end: round(t + len), words: n, text: b.text, see: b.see, planned: round(planned), ...(b.pace ? { sentences: b.pace.sentences } : {}) };
    t += len;
    return beat;
  });
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/**
 * "beat", "beat +1.5", "beat.end -2", or a plain number of seconds. Offsets count seconds at the scene's pace: when a
 * real voice makes a beat longer or shorter, they stretch with it, so a key two thirds into a beat stays there (#256).
 */
export function timeOf(when: string, beats: BeatTime[]): number {
  const m = /^\s*([\w-]+?)(\.end)?\s*(?:([+-])\s*(\d+(?:\.\d+)?))?\s*$/.exec(when);
  if (/^\s*\d+(\.\d+)?\s*$/.test(when)) return Number(when);
  if (!m) throw new Error(`cannot read the time "${when}"`);
  const b = beats.find((x) => x.id === m[1]);
  if (!b) throw new Error(`the time "${when}" names no beat of the script`);
  const base = m[2] ? b.end : b.start;
  const stretch = b.planned > 0 ? (b.end - b.start) / b.planned : 1;
  return round(base + (m[3] === "-" ? -1 : 1) * Number(m[4] ?? 0) * stretch);
}

// ---- Places on the route -------------------------------------------------------------------------------------------

/** The point a fraction of the way along the route, with the unit vector across it towards the higher ground. */
export function along(route: RouteFile, f: number): { x: number; y: number; z: number; high: Pair } {
  const p = route.points;
  const d = Math.min(1, Math.max(0, f)) * route.length;
  let i = 0;
  while (i + 2 < p.length && p[i + 1]![3] < d) i++;
  const [a, b] = [p[i]!, p[i + 1]!];
  const k = b[3] > a[3] ? (d - a[3]) / (b[3] - a[3]) : 0;
  const [ha, hb] = [route.high[i]!, route.high[i + 1]!];
  const hx = ha[0] + (hb[0] - ha[0]) * k;
  const hy = ha[1] + (hb[1] - ha[1]) * k;
  const n = Math.hypot(hx, hy) || 1;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, high: [hx / n, hy / n] };
}

/** Stage metres of a place. `named` holds the scene's places and the stage's marks and places. */
export function place(route: RouteFile | null, p: Pos, named: Record<string, Pair> = {}): Pair {
  if (Array.isArray(p)) return p;
  if (typeof p === "string" || "place" in p) {
    const id = typeof p === "string" ? p : p.place;
    const at = named[id];
    if (!at) throw new Error(`no place "${id}" in the scene or on its stage`);
    const d = typeof p === "string" ? [0, 0] : (p.shift ?? [0, 0]);
    return [at[0] + d[0]!, at[1] + d[1]!];
  }
  if (!route) throw new Error("a place on the route, but the scene has no route");
  const q = along(route, p.route);
  const a = p.across ?? 0;
  return [q.x + q.high[0] * a, q.y + q.high[1] * a];
}

// ---- Changes over time ---------------------------------------------------------------------------------------------

/** Starts and stops gently. */
export const ease = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};

/** How far along a change is, 0 to 1, for a share `u` of its time gone, by its ease (#258). */
export function eased(name: Ease | undefined, u: number): number {
  const c = Math.min(1, Math.max(0, u));
  switch (name ?? "in-out") {
    case "linear":
      return c;
    case "in":
      return c * c;
    case "out":
      return 1 - (1 - c) * (1 - c);
    case "hold":
      return c >= 1 ? 1 : 0;
    case "in-out":
      return ease(c);
    default:
      throw new Error(`no ease "${name}" (${EASES.join(", ")})`);
  }
}

/** How far a change starting at `at` and lasting `seconds` has come at `t`. */
const progress = (t: number, at: number, seconds: number, how?: Ease) => (seconds <= 0 ? (t >= at ? 1 : 0) : eased(how, (t - at) / seconds));

/** How long a change takes: its `seconds`, or up to its `until`. */
export function lengthOf(k: Change, beats: BeatTime[]): number {
  if (k.until === undefined) return k.seconds ?? 0;
  return Math.max(0, timeOf(k.until, beats) - timeOf(k.at, beats));
}

/** Folds the changes that have begun by `t` into one value, each from where the last one left it. */
function fold<K extends Change>(keys: K[], beats: BeatTime[], t: number, apply: (k: K, u: number) => void): void {
  for (const k of keys) {
    const at = timeOf(k.at, beats);
    if (at > t) break;
    apply(k, progress(t, at, lengthOf(k, beats), k.ease));
  }
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// ---- The moment ----------------------------------------------------------------------------------------------------

/** The scene with its times worked out and its route loaded: still plain data. */
export interface Scene {
  /** The file with its optional lists filled in, so that drawing never asks whether they exist. */
  file: Required<Omit<SceneFile, "route" | "status" | "snow" | "locked">> & Pick<SceneFile, "route" | "status" | "snow" | "locked">;
  route: RouteFile | null;
  /** Named places in stage metres: the stage's marks and places, and the scene's own over them. */
  named: Record<string, Pair>;
  beats: BeatTime[];
  seconds: number;
}

/** The stage's marks and places (data/map/STAGE.json, carried onto the built stage) by id. */
export const stageNamed = (stage: { marks?: { id: string; x: number; y: number }[]; places?: { id: string; x: number; y: number }[] }): Record<string, Pair> =>
  Object.fromEntries([...(stage.marks ?? []), ...(stage.places ?? [])].map((m) => [m.id, [m.x, m.y] as Pair]));

export function resolve(given: SceneFile, script: Script, route: RouteFile | null, seconds: Record<string, number> = {}, stage: Record<string, Pair> = {}): Scene {
  if (given.route && route?.id !== given.route.id) throw new Error(`the scene wants route ${given.route.id}, not ${route?.id ?? "none"}`);
  if (!given.route) route = null;
  const file: Scene["file"] = { places: {}, near: [], time: [], moods: [], falls: [], flashes: [], smoke: [], signs: [], arrows: [], fights: [], volleys: [], battles: [], highlights: [], realms: [], grows: [], spotlights: [], cities: [], troops: [], sounds: [], intents: [], ...given };
  const named = { ...stage, ...Object.fromEntries(Object.entries(file.places).map(([k, v]) => [k, v.at])) };
  const beats = beatTimes(script, file.timing, seconds);
  const scene: Scene = { file, route, named, beats, seconds: round(beats[beats.length - 1]!.end + file.timing.tail) };
  // Every time must be readable, and the changes of each list must come in order.
  const ordered = (what: string, list: { at: string }[]) => {
    let last = -Infinity;
    for (const k of list) {
      const t = timeOf(k.at, beats);
      if (t < last) throw new Error(`${what}: "${k.at}" comes before the change above it`);
      last = t;
    }
  };
  ordered("camera", file.camera);
  ordered("route", file.route?.keys ?? []);
  ordered("snow", file.snow?.keys ?? []);
  ordered("time", file.time);
  ordered("realms", file.realms);
  ordered("cities", file.cities);
  ordered("troops", file.troops);
  for (const k of file.troops) if (!TROOPS.includes(k.look)) throw new Error(`troops "${k.at}": no look "${k.look}" (${TROOPS.join(", ")})`);
  for (const k of file.cities) {
    if (!Object.keys(k.show ?? {}).length) throw new Error(`cities "${k.at}": name in "show" what each city becomes`);
    for (const [id, how] of Object.entries(k.show)) {
      if (id !== "*" && !CITY_IDS.includes(id)) throw new Error(`cities "${k.at}": no city "${id}" with a model (${CITY_IDS.join(", ")})`);
      if (!CITY_SHOWS.includes(how)) throw new Error(`cities "${k.at}": ${id} cannot be "${how}" (${CITY_SHOWS.join(", ")})`);
    }
  }
  for (const k of file.realms) if (k.after !== undefined ? k.year !== undefined || !k.after : k.year !== null && !(Number.isInteger(k.year) && k.year! > 0)) throw new Error(`realms "${k.at}": a year BC is a whole number above 0, or null to take the realms away; or name in "after" the event it plays after, not both`);
  for (const g of file.grows) {
    timeOf(g.at, beats);
    if (!g.area || !g.event) throw new Error(`a grow at "${g.at}" names its area and the event that drives it`);
    const shown = file.realms.filter((k) => timeOf(k.at, beats) <= timeOf(g.at, beats)).pop();
    if (!shown || shown.year === null) throw new Error(`grow ${g.area} at "${g.at}": no realms are shown then; set a year in "realms" before it`);
  }
  for (const x of given.on_screen ?? []) {
    if (timeOf(x.to, beats) <= timeOf(x.from, beats)) throw new Error(`on_screen "${x.from}": "to" comes before "from"`);
    if (!x.why?.trim()) throw new Error(`on_screen "${x.from}": say why the scene is on screen then`);
  }
  for (const x of file.spotlights) {
    if (!x.on?.length) throw new Error(`a spotlight from "${x.from}" names the realms it lifts in "on"`);
    if (timeOf(x.to, beats) <= timeOf(x.from, beats)) throw new Error(`spotlight "${x.from}": "to" comes before "from"`);
  }
  for (const k of file.time) {
    if (!LIGHT_STEPS.includes(k.light)) throw new Error(`time: no light "${k.light}" (${LIGHT_STEPS.join(", ")})`);
    if (!k.facts?.length && !k.assume) throw new Error(`time "${k.at}" (${k.hour}): name the facts that give the hour, or say in "assume" why it is assumed`);
  }
  file.groups = file.groups.map(whoAndWhat);
  const shown = file.groups.filter((g) => g.element === "counter.hero");
  const twice = shown.find((g, i) => shown.findIndex((q) => q.for === g.for) < i);
  if (twice) throw new Error(`group ${twice.id}: ${twice.for} already has a portrait in this scene; one group moves it from place to place`);
  // Intentions become keys and fights here, in memory: the file keeps the intents, hand keys fold after the compiled ones.
  if (file.intents.length) {
    const c = compileIntents(file.intents, file.groups, { time: (w) => timeOf(w, beats), place: (p) => place(route, p, named) });
    file.groups = c.groups;
    file.fights = [...file.fights, ...c.fights];
  }
  // Every change's ease and end must be readable.
  const changes: Change[] = [...file.camera, ...(file.route?.keys ?? []), ...(file.snow?.keys ?? []), ...file.time, ...file.realms, ...file.cities, ...file.moods, ...file.groups.flatMap((g) => g.keys)];
  for (const k of changes) {
    if (k.ease !== undefined && !EASES.includes(k.ease)) throw new Error(`the change at "${k.at}": no ease "${k.ease}" (${EASES.join(", ")})`);
    if (k.until !== undefined && k.seconds !== undefined) throw new Error(`the change at "${k.at}": give seconds or until, not both`);
    if (k.until !== undefined && timeOf(k.until, beats) < timeOf(k.at, beats)) throw new Error(`the change at "${k.at}": "until" comes before it`);
  }
  for (const mood of ["danger", "relief", "night"]) ordered(`moods (${mood})`, file.moods.filter((m) => m.mood === mood));
  for (const g of file.groups) ordered(`group ${g.id}`, g.keys);
  for (const g of file.groups) {
    for (const what of ["afloat", "stands"] as const)
      for (const a of g[what] ?? []) {
        if (!a.why?.trim()) throw new Error(`group ${g.id}: ${what} "${a.from}" needs a why`);
        if (timeOf(a.to, beats) <= timeOf(a.from, beats)) throw new Error(`group ${g.id}: ${what} "${a.from}": "to" comes before "from"`);
      }
    for (const a of g.stands ?? []) if (!STANDS.includes(a.in)) throw new Error(`group ${g.id}: stands in "${a.in}" (${STANDS.join(", ")}; for the water say \`afloat\`)`);
  }
  for (const x of [...file.falls, ...file.flashes, ...file.arrows, ...file.smoke]) timeOf(x.at, beats);
  for (const x of file.texts) [timeOf(x.from, beats), timeOf(x.to, beats)];
  for (const f of file.falls) if (!file.groups.some((g) => g.id === f.group)) throw new Error(`a fall names no group "${f.group}"`);
  const group = (id: string | undefined, what: string) => {
    const g = file.groups.find((x) => x.id === id);
    if (!g) throw new Error(`${what} names no group "${id}"`);
    return g;
  };
  for (const x of file.fights) {
    const [a, b] = [group(x.a, `fight "${x.from}"`), group(x.b, `fight "${x.from}"`)];
    if (x.a === x.b) throw new Error(`fight "${x.from}": a group does not fight itself`);
    if (x.loser !== x.a && x.loser !== x.b) throw new Error(`fight "${x.from}": the loser is "${x.a}" or "${x.b}"`);
    if (timeOf(x.to, beats) <= timeOf(x.from, beats)) throw new Error(`fight "${x.from}": "to" comes before "from"`);
    const n = (x.loser === x.a ? a : b).count;
    for (const d of x.dies ?? []) if (!Number.isInteger(d) || d < 0 || d >= n) throw new Error(`fight "${x.from}": no mark ${d} in ${x.loser} (${n} marks)`);
    if (!x.facts?.length && !x.assume) throw new Error(`fight "${x.from}": name the facts for the fight, or say in "assume" why it is shown`);
  }
  checkBattles(file.battles, file.groups, beats, (p) => place(route, p, named));
  checkMen(file.groups, beats, (p) => place(route, p, named));
  checkHosts(file.groups, beats);
  checkSigns(scene);
  for (const x of file.highlights) {
    if (timeOf(x.to, beats) <= timeOf(x.from, beats)) throw new Error(`highlight "${x.from}": "to" comes before "from"`);
    if (!x.points || x.points.length < 2) throw new Error(`highlight "${x.from}": a line of at least two places`);
    if (!x.why?.trim()) throw new Error(`highlight "${x.from}": say why the line runs where it does`);
  }
  for (const [i, x] of file.sounds.entries()) {
    const what = `sound cue ${x.id ?? i}`;
    if (x.off) {
      if (!x.id?.startsWith("auto:")) throw new Error(`${what}: "off" takes away an element's default cue, so its id is auto:… (npm run sound -- cues SCENE)`);
      continue;
    }
    if (!x.sound) throw new Error(`${what}: name the sound of the catalogue it plays`);
    if (typeof x.at !== "string") throw new Error(`${what}: "at" is a time of the script ("beat +1.5")`);
    const a = timeOf(x.at, beats);
    if (x.until !== undefined && x.seconds !== undefined) throw new Error(`${what}: give seconds or until, not both`);
    if (x.until !== undefined && timeOf(x.until, beats) <= a) throw new Error(`${what}: "until" comes before "at"`);
    if (x.seconds !== undefined && !(x.seconds > 0)) throw new Error(`${what}: seconds are more than 0`);
    if (x.gain !== undefined && !(Number.isFinite(x.gain) && x.gain <= 6 && x.gain >= -60)) throw new Error(`${what}: gain is decibels from -60 to 6`);
  }
  for (const x of file.volleys) {
    timeOf(x.at, beats);
    group(x.shooters, `volley "${x.at}"`);
    if (!x.target === !x.on) throw new Error(`volley "${x.at}": shoot at a group (target) or a place (on), one of them`);
    if (x.target) group(x.target, `volley "${x.at}"`);
    if (!x.facts?.length && !x.assume) throw new Error(`volley "${x.at}": name the facts for the volley, or say in "assume" why it is shown`);
  }
  // Every place must be found: a name that is neither the scene's nor the stage's is refused here, not in a frame.
  const at = (p: Pos) => place(route, p, named);
  for (const k of file.camera) at(k.look);
  for (const g of file.groups) for (const k of g.keys) for (const p of [...(k.line ?? []), ...(k.points ?? [])]) at(p);
  for (const g of file.groups)
    for (const k of g.keys) if (k.points && k.points.length !== g.count) throw new Error(`group ${g.id} at "${k.at}": ${k.points.length} points for ${g.count} marks`);
  for (const x of [...file.flashes, ...file.smoke]) at(x.on);
  for (const x of file.arrows) [at(x.from), at(x.to)];
  for (const x of file.volleys) if (x.on) at(x.on);
  for (const x of file.highlights) x.points.forEach(at);
  for (const x of file.texts) if (x.on) at(x.on);
  for (const x of file.moods) if (x.on) at(x.on);
  for (const p of file.near) at(p);
  return scene;
}

export interface View {
  x: number;
  y: number;
  /** Metres per layout unit (720 units on the short side, 1280 across a 16:9 picture). */
  mpu: number;
}
export interface Mark {
  group: string;
  kind: Group["kind"];
  /** The catalogue element and side (#182). */
  element: string;
  side: Side;
  index: number;
  x: number;
  y: number;
  alpha: number;
  /** 0 standing, rising to 1 as it goes over the edge. */
  falling: number;
  /** Where it stood when it went over the edge. */
  from?: Pair;
  /** Degrees from north towards east (props only). */
  facing: number;
  /** Whom a portrait shows (`counter.hero` only). */
  person?: string;
  /** The group's `size` (props only). */
  size?: number;
  /** In a fight: where its foe stands, and how far into the clash it is (0 apart, 1 rubbing). */
  foe?: Pair;
  engage?: number;
  /** Cracks, 0 none to 1 broken; a loser's mark dies at 1 and fades. */
  crack?: number;
}
export interface Moment {
  t: number;
  beat: BeatTime;
  view: View;
  /** The light: a rung, and the next one mixed over it while the time track moves (night is evening under the night mood). */
  light: { rung: Exclude<Light, "night">; next: Exclude<Light, "night">; mix: number; hour: string };
  route: { to: number };
  moods: { mood: MoodKey["mood"]; strength: number; x: number; y: number; radius: number }[];
  marks: Mark[];
  flashes: { x: number; y: number; age: number }[];
  smoke: { x: number; y: number; age: number; fade: number }[];
  snow: number;
  texts: { text: string; kind: Text["kind"]; alpha: number; screen?: Pair; at?: Pair }[];
  signs: SignNow[];
  arrows: { from: Pair; to: Pair; grow: number }[];
  /** Highlights: the line in stage metres, how far it has run (0 to 1) and how strongly it shows. */
  highlights: { points: Pair[]; grow: number; alpha: number }[];
  /** Arrows of volleys: from where, to where, how far through the flight (0 to 1), and after it how long stuck. */
  shots: { from: Pair; to: Pair; u: number; stuck: number; seed: number }[];
  /** The realms shown, and how far faded in; null without. */
  realms: { campaign: string; then: Then; alpha: number; /** On the way from an earlier moment, `u` from 0 to 1. */ from?: { then: Then; u: number } } | null;
  /** How far each area with a grow has grown, 0 to 1; an area not named is drawn whole. */
  grows: Record<string, number>;
  /** The spotlight: which realms are lifted and how strongly; null without. */
  spot: { on: string[]; strength: number } | null;
  /** How each city with a model is shown. */
  cities: Record<string, CityLook>;
  /** How troops are drawn now. */
  troops: Troops;
  /** Commanders who stand on the campaign map without an army of a group: the map over time sets them. */
  leaders?: (Omit<LeaderStand, "z" | "side"> & { men?: Standing })[];
}

export const UNITS_ACROSS = 1280;
/** How long a mark takes to go over the edge, and how far it goes, in seconds and metres. */
export const FALL = { seconds: 1.6, metres: 900 };
/** A fight: how long the two sides take to close, how long a dying mark takes to fade, how long arrows stay stuck. */
export const FIGHT = { close: 1.5, fade: 0.9, stuck: 2.5, flight: 1.8, arrows: 14, launch: 0.7 };
/** How long a flash lasts unless it says. */
const FLASH = 1.1;
/** How long a realm takes to gain ground unless its grow says. */
export const GROW = 4;
/** Texts fade in and out over this long. */
const FADE = 0.5;

/** Where each mark of a group stands at `t`, before any falls. */
export function groupAt(s: Scene, g: Group, t: number): { x: number; y: number; alpha: number; facing: number }[] {
  const st = { along: [0, 0] as Pair, across: 0, shift: [0, 0] as Pair, alpha: 0, facing: 0, pts: null as Pair[] | null };
  // A line spreads the marks evenly from its first place to its second; `points` gives each its own.
  const spread = (a: Pair, b: Pair): Pair[] => Array.from({ length: g.count }, (_, i) => {
    const f = g.count === 1 ? 0.5 : i / (g.count - 1);
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  });
  fold(g.keys, s.beats, t, (k, u) => {
    if (k.line || k.points) {
      const to = k.points ? k.points.map((p) => place(s.route, p, s.named)) : spread(place(s.route, k.line![0], s.named), place(s.route, k.line![1], s.named));
      const was = st.pts ?? to;
      st.pts = was.map((p, i) => [lerp(p[0], to[i]![0], u), lerp(p[1], to[i]![1], u)]);
    }
    if (k.along) st.along = [lerp(st.along[0], k.along[0], u), lerp(st.along[1], k.along[1], u)];
    if (k.across !== undefined) st.across = lerp(st.across, k.across, u);
    if (k.shift) st.shift = [lerp(st.shift[0], k.shift[0], u), lerp(st.shift[1], k.shift[1], u)];
    if (k.alpha !== undefined) st.alpha = lerp(st.alpha, k.alpha, u);
    if (k.facing !== undefined) {
      // The short way round.
      const d = k.facing - st.facing;
      st.facing += (d - 360 * Math.ceil(d / 360 - 0.5)) * u;
    }
  });
  if (st.pts) return st.pts.map(([x, y]) => ({ x: x + st.shift[0], y: y + st.shift[1], alpha: st.alpha, facing: st.facing }));
  // Before its first place is set a group without a route stands nowhere.
  if (!s.route) return [];
  return Array.from({ length: g.count }, (_, i) => {
    const f = g.count === 1 ? st.along[1] : lerp(st.along[0], st.along[1], i / (g.count - 1));
    const [x, y] = place(s.route, { route: f, across: st.across }, s.named);
    return { x: x + st.shift[0], y: y + st.shift[1], alpha: st.alpha, facing: st.facing };
  });
}

/** When each of a fight's losing marks dies: one after another through the last two thirds of the fight. */
export function deathsOf(s: Scene, x: Fight): Map<number, number> {
  const [a, b] = [timeOf(x.from, s.beats), timeOf(x.to, s.beats)];
  const n = s.file.groups.find((g) => g.id === x.loser)!.count;
  const dies = x.dies ?? Array.from({ length: n }, (_, i) => i);
  // The last falls a fade before the fight's end, so it is gone when the fight is.
  const span = Math.max(0.1, b - FIGHT.fade - (a + FIGHT.close));
  return new Map(dies.map((d, k) => [d, a + FIGHT.close + span * (0.35 + (0.65 * (k + 1)) / dies.length)]));
}

/** Fights change the marks in place: foes close and rub, the loser's marks crack, die and fade, and stay gone. */
function fightMarks(s: Scene, t: number, marks: Mark[]): void {
  // What pulls each mark, over all its fights: how strongly, and whereto.
  const pulls = new Map<Mark, { free: number; w: number; x: number; y: number }>();
  for (const x of s.file.fights) {
    const [a, b] = [timeOf(x.from, s.beats), timeOf(x.to, s.beats)];
    if (t < a) continue;
    const deaths = deathsOf(s, x);
    const dead = (m: Mark) => m.group === x.loser && deaths.has(m.index) && t >= deaths.get(m.index)! + FIGHT.fade;
    // The dead stay gone after the fight; the loser's survivors keep half their cracks into later fights.
    for (let i = marks.length - 1; i >= 0; i--) if (dead(marks[i]!)) marks.splice(i, 1);
    if (t > b) {
      for (const m of marks) if (m.group === x.loser && !deaths.has(m.index)) m.crack = Math.max(m.crack ?? 0, 0.5);
      continue;
    }
    const side = (id: string) => marks.filter((m) => m.group === id).sort((p, q) => p.index - q.index);
    const [ma, mb] = [side(x.a), side(x.b)];
    const life = (m: Mark) => (m.group === x.loser && deaths.has(m.index) ? 1 - ease((t - deaths.get(m.index)!) / FIGHT.fade) : 1);
    const pair = (mine: Mark[], theirs: Mark[]) =>
      mine.forEach((m) => {
        // Each mark fights the nearest living foe. When that one dies it turns to the next as the dead one fades, not at once.
        const near = theirs.map((q) => ({ q, w: life(q) / (1 + Math.hypot(q.x - m.x, q.y - m.y)) ** 8 }));
        const all = near.reduce((n, v) => n + v.w, 0);
        const e = ease(Math.min((t - a) / FIGHT.close, (b - t) / FIGHT.close, 1)) * Math.max(0, ...theirs.map(life)) * life(m);
        if (all > 0 && e > 0) {
          const p = pulls.get(m) ?? { free: 1, w: 0, x: 0, y: 0 };
          for (const { q, w } of near) (p.x += (e * w * q.x) / all), (p.y += (e * w * q.y) / all);
          p.w += e;
          p.free *= 1 - e;
          pulls.set(m, p);
        }
        if (m.group !== x.loser) return;
        const death = deaths.get(m.index);
        // Cracks spread through the fight; a mark that lives keeps them at half.
        // A mark cracked in an earlier fight starts from there.
        const was = m.crack ?? 0;
        m.crack = death === undefined ? Math.max(was, 0.5 * ease((t - a) / (b - a))) : Math.max(was, Math.min(1, (t - a) / (death - a)));
        if (death !== undefined) m.alpha *= life(m);
      });
    pair(ma, mb);
    pair(mb, ma);
  }
  for (const [m, p] of pulls) [m.foe, m.engage] = [[p.x / p.w, p.y / p.w], 1 - p.free];
}

/** The arrows of every volley in the air or stuck in the ground at `t`. */
function volleyShots(s: Scene, t: number): Moment["shots"] {
  const out: Moment["shots"] = [];
  s.file.volleys.forEach((x, v) => {
    const t0 = timeOf(x.at, s.beats);
    const flight = x.seconds ?? FIGHT.flight;
    if (t < t0 || t > t0 + FIGHT.launch + flight + FIGHT.stuck) return;
    const n = x.arrows ?? FIGHT.arrows;
    const where = (id: string, at: number) => {
      const g = s.file.groups.find((q) => q.id === id)!;
      return groupAt(s, g, at).map((m) => [m.x, m.y] as Pair);
    };
    for (let k = 0; k < n; k++) {
      const r = (j: number) => frac(Math.sin((v + 1) * 12.9898 + k * 78.233 + j * 37.719) * 43758.5453);
      const start = t0 + FIGHT.launch * r(1);
      if (t < start) continue;
      const from = where(x.shooters, start);
      const to = x.target ? where(x.target, start + flight) : [place(s.route, x.on!, s.named)];
      if (!from.length || !to.length) continue;
      const f = from[k % from.length]!;
      const g = to[Math.floor(r(2) * to.length) % to.length]!;
      // Arrows fall round their mark, not on one point: a scatter of a tenth of the distance.
      const d = Math.hypot(g[0] - f[0], g[1] - f[1]) * 0.1;
      const aim: Pair = [g[0] + (r(3) - 0.5) * 2 * d, g[1] + (r(4) - 0.5) * 2 * d];
      const u = (t - start) / flight;
      out.push({ from: f, to: aim, u: Math.min(1, u), stuck: Math.max(0, t - start - flight), seed: v * 100 + k });
    }
  });
  return out;
}
const frac = (x: number) => x - Math.floor(x);

export function momentOf(s: Scene, t: number): Moment {
  const f = s.file;
  const at = (w: string) => timeOf(w, s.beats);
  const beat = s.beats.find((b) => t < b.end) ?? s.beats[s.beats.length - 1]!;

  // Camera: the place moves evenly in metres, the width by the same factor each moment.
  const cam = { x: 0, y: 0, w: 1 };
  let first = true;
  fold(f.camera, s.beats, t, (k, u) => {
    const [x, y] = place(s.route, k.look, s.named);
    if (first) [cam.x, cam.y, cam.w, first] = [x, y, k.width_km, false];
    else [cam.x, cam.y, cam.w] = [lerp(cam.x, x, u), lerp(cam.y, y, u), Math.exp(lerp(Math.log(cam.w), Math.log(k.width_km), u))];
  });
  const view = { x: cam.x, y: cam.y, mpu: (cam.w * 1000) / UNITS_ACROSS };

  // The light: each step of the time track mixes the next rung in over its seconds; night is evening under the night mood.
  const light: Moment["light"] = { rung: "evening", next: "evening", mix: 0, hour: "" };
  let dark = 0;
  const begun = f.time.filter((k) => at(k.at) <= t);
  const now = begun[begun.length - 1];
  if (now) {
    // From where the step before left the light (each step is taken to end before the next begins) to this one.
    const before = begun[begun.length - 2] ?? now;
    const u = progress(t, at(now.at), lengthOf(now, s.beats), now.ease);
    const rung = (l: Light) => (l === "night" ? "evening" : l);
    [light.rung, light.next, light.mix, light.hour] = [rung(before.light), rung(now.light), u, now.hour];
    if (light.rung === light.next || u >= 1) [light.rung, light.mix] = [light.next, 0];
    dark = lerp(before.light === "night" ? 1 : 0, now.light === "night" ? 1 : 0, u);
  }

  const route = { to: 0 };
  fold(f.route?.keys ?? [], s.beats, t, (k, u) => (route.to = lerp(route.to, k.to, u)));

  const moods: Moment["moods"] = [];
  for (const mood of ["night", "danger", "relief"] as const) {
    const m = { strength: 0, x: view.x, y: view.y, radius: 0 };
    fold(f.moods.filter((k) => k.mood === mood), s.beats, t, (k, u) => {
      m.strength = lerp(m.strength, k.strength, u);
      if (k.on) [m.x, m.y] = place(s.route, k.on, s.named);
      if (k.radius_km !== undefined) m.radius = k.radius_km * 1000;
    });
    if (mood === "night" && dark > m.strength) m.strength = dark;
    if (m.strength > 0.001) moods.push({ mood, ...m });
  }

  const marks: Mark[] = [];
  for (const g of f.groups) {
    // In a battle its blocks stand in for its marks (src/scene/battle.ts).
    if (f.battles.length && inBattle(s, g.id, t)) continue;
    const now = groupAt(s, g, t);
    now.forEach((m, i) => {
      const fall = f.falls.find((x) => x.group === g.id && x.mark === i);
      if (!fall || t < at(fall.at)) {
        if (m.alpha > 0.001) marks.push({ group: g.id, kind: g.kind, element: g.element!, side: g.side!, index: i, x: m.x, y: m.y, alpha: m.alpha, falling: 0, facing: m.facing, ...(g.size ? { size: g.size } : {}), ...(g.element === "counter.hero" ? { person: g.for! } : {}) });
        return;
      }
      // Over the edge: from where it stood when it fell, down the lower side of the route, and gone.
      const u = (t - at(fall.at)) / FALL.seconds;
      if (u >= 1) return;
      const then = groupAt(s, g, at(fall.at))[i]!;
      if (!s.route) return;
      const nearest = nearestAlong(s.route, then.x, then.y);
      const q = along(s.route, nearest);
      const drop = FALL.metres * ease(u);
      marks.push({ group: g.id, kind: g.kind, element: g.element!, side: g.side!, index: i, x: then.x - q.high[0] * drop, y: then.y - q.high[1] * drop, alpha: then.alpha * (1 - ease((u - 0.5) / 0.5)), falling: u, from: [then.x, then.y], facing: then.facing });
    });
  }

  fightMarks(s, t, marks);
  const shots = volleyShots(s, t);
  const highlights = f.highlights
    .map((x) => {
      const [a, b] = [at(x.from), at(x.to)];
      return { points: x.points.map((p) => place(s.route, p, s.named)), grow: ease((t - a) / (x.seconds ?? 3)), alpha: Math.min(ease((t - a) / 0.4), ease((b - t) / 0.8)) };
    })
    .filter((x) => x.alpha > 0.001);

  const flashes = f.flashes
    .map((x) => ({ x, age: (t - at(x.at)) / (x.seconds ?? FLASH) }))
    .filter((x) => x.age >= 0 && x.age < 1)
    .map(({ x, age }) => {
      const [px, py] = place(s.route, x.on, s.named);
      return { x: px, y: py, age };
    });

  // Smoke: rises for its seconds, then thins away over two more.
  const smoke = f.smoke
    .map((x) => ({ x, age: t - at(x.at) }))
    .filter(({ x, age }) => age >= 0 && age < x.seconds + 2)
    .map(({ x, age }) => {
      const [px, py] = place(s.route, x.on, s.named);
      return { x: px, y: py, age, fade: age <= x.seconds ? 1 : 1 - (age - x.seconds) / 2 };
    });

  let snow = 0;
  fold(f.snow?.keys ?? [], s.beats, t, (k, u) => (snow = lerp(snow, k.strength, u)));

  const texts: Moment["texts"] = [];
  for (const x of f.texts) {
    const [a, b] = [at(x.from), at(x.to)];
    // A fade of 0 is a cut: shown from its first moment to its last.
    const fade = (d: number, n: number) => (n <= 0 ? (d >= 0 ? 1 : 0) : ease(d / n));
    const alpha = Math.min(fade(t - a, x.fade_in ?? FADE), fade(b - t, x.fade_out ?? FADE));
    if (alpha <= 0.001) continue;
    texts.push({ text: x.text, kind: x.kind, alpha, ...(x.screen ? { screen: x.screen } : {}), ...(x.on ? { at: place(s.route, x.on, s.named) } : {}) });
  }

  const arrows = f.arrows
    .map((a) => ({ from: place(s.route, a.from, s.named), to: place(s.route, a.to, s.named), grow: ease((t - at(a.at)) / a.grow) }))
    .filter((a) => a.grow > 0);

  // Realms: the year of the last change begun; a new year fades in over its seconds.
  let realms: Moment["realms"] = null;
  const shown = f.realms.filter((k) => at(k.at) <= t);
  const last = shown[shown.length - 1];
  if (last && last.year !== null) {
    const before = shown[shown.length - 2];
    const same = before && before.year === last.year && before.after === last.after && (before.campaign ?? "hannibal") === (last.campaign ?? "hannibal");
    realms = { campaign: last.campaign ?? "hannibal", then: last.after === undefined ? { year: last.year! } : { after: last.after }, alpha: same ? 1 : progress(t, at(last.at), lengthOf(last, s.beats), last.ease) };
  }
  const grows: Moment["grows"] = {};
  for (const g of f.grows) grows[g.area] = Math.min(1, Math.max(0, (t - at(g.at)) / (g.seconds ?? GROW)));
  let spot: Moment["spot"] = null;
  for (const x of f.spotlights) {
    const n = x.seconds ?? 1;
    const k = Math.min(ease((t - at(x.from)) / n), ease((at(x.to) - t) / n));
    if (k > 0.001 && (!spot || k > spot.strength)) spot = { on: x.on, strength: k };
  }

  const cities = Object.fromEntries(CITY_IDS.map((id) => {
    const look: CityLook = [1, 1, 0, 0];
    fold(f.cities, s.beats, t, (k, u) => {
      const how = k.show[id] ?? k.show["*"];
      if (how) for (let i = 0; i < 4; i++) look[i] = lerp(look[i]!, CITY_SHOWS.indexOf(how) > i ? 1 : 0, u);
    });
    return [id, look];
  }));

  return { t, beat, view, light, route, moods, marks, flashes, smoke, snow, texts, signs: signsAt(s, t), arrows, shots, highlights, realms, grows, spot, cities, troops: f.troops.filter((k) => at(k.at) <= t).at(-1)?.look ?? "blocks" };
}

/** The fraction of the route nearest a point (to the nearest vertex: enough to tell the lower side). */
function nearestAlong(route: RouteFile, x: number, y: number): number {
  let best = 0;
  let dist = Infinity;
  for (const p of route.points) {
    const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
    if (d < dist) [dist, best] = [d, p[3]];
  }
  return best / route.length;
}

/** The part of the route drawn so far, as points. */
export function routeUpTo(route: RouteFile, to: number): Pair[] {
  if (to <= 0) return [];
  const d = Math.min(1, to) * route.length;
  const out: Pair[] = [];
  for (const p of route.points) {
    if (p[3] > d) break;
    out.push([p[0], p[1]]);
  }
  const end = along(route, to);
  out.push([end.x, end.y]);
  return out;
}
