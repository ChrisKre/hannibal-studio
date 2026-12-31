/**
 * What belongs to the series and not to the studio (docs/features/shared-studio/README.md): its sides, its cities, its name.
 * The rest of the code asks here and names no series itself; tests/series-names.test.ts watches that. Pure data, so the
 * pages and Node read the same.
 */
import type { Growth } from "../map/growth.ts";
import style from "../../data/block-style.json" with { type: "json" };
import sharedPlans from "../../data/city-plans.json" with { type: "json" };
import sharedGrowth from "../../data/growth.json" with { type: "json" };
import sharedSeries from "../../data/series.json" with { type: "json" };

/** A settings file of the series a command works on (src/cli/series.ts), or this repository's own. The server gives a page the right one already. */
function own<T>(file: string, shared: T): T {
  const root = typeof process === "undefined" ? undefined : process.env?.HANNIBAL_ROOT;
  if (!root) return shared;
  const { existsSync, readFileSync } = process.getBuiltinModule("node:fs");
  const f = process.getBuiltinModule("node:path").resolve(root, "data", file);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : shared;
}
const plans = own("city-plans.json", sharedPlans);
const growth = own("growth.json", sharedGrowth as unknown as Record<string, Growth>);
const series = own("series.json", sharedSeries);

/** Whose something can be: a side of the series, or `neutral`, which is nobody's. */
export type Side = string;
/** The sides of the series, in the order pictures and lists show them. */
export const OWNERS: readonly Side[] = series.sides.map((s) => s.id);
export const SIDES: readonly Side[] = [...OWNERS, "neutral"];
/**
 * How the series draws its troops where a scene does not say (`troops` of data/series.json): blocks or small men. A scene's own
 * `troops` wins, and so does `--troops` on a storyboard. A series that says nothing has blocks.
 */
export const TROOP_LOOK = ((series as { troops?: string }).troops ?? "blocks") as "blocks" | "men";
if (!["blocks", "men"].includes(TROOP_LOOK)) throw new Error(`data/series.json: troops "${TROOP_LOOK}" is neither "blocks" nor "men"`);
/** The sides that may own an element: every side of the series, unless its settings name fewer or `neutral` too. */
export const mayOwn = (element: string): Side[] => [...((series.may_own as Record<string, string | string[]>)[element] ?? OWNERS)];
/** What is drawn for a side: its foot soldiers as blocks (data/block-style.json, `pieces`) and as men, its camp, and the sign on its commanders' poles. */
export interface SideLook {
  foot: string;
  men: "spearman" | "legionary" | "swordsman";
  camp: "palisade" | "square";
  sign: "crescent" | "eagle" | "boar";
}
const PLAIN: SideLook = { foot: "block.foot", men: "spearman", camp: "palisade", sign: "crescent" };
const LOOKS = new Map(series.sides.map((s) => [s.id, s as unknown as SideLook]));
export const lookOfSide = (side: Side): SideLook => LOOKS.get(side) ?? PLAIN;
/** The side whose colours a side without its own takes. */
export const OTHERS: Side = series.others_look_like;
/** What a side is coloured with: tops, flanks, its sign, a second colour in stripes where it has one, and how much lighter its men are drawn. */
export interface SideColours {
  top: string;
  side: string;
  mark: string;
  stripe?: string;
  light?: number;
}
type OwnColours = { of: string; stripe?: string; light?: number };
const shared = style.sides as Record<string, SideColours>;
const light = style.men_light as unknown as Record<string, number>;
/**
 * The colours of every side: those of data/block-style.json, and those a series gives sides of its own (`colours`: `of` says
 * whose, `stripe` whose top colour runs through them), so that two peoples of one colour can be told apart.
 */
export const COLOURS: Readonly<Record<string, SideColours>> = {
  ...shared,
  ...Object.fromEntries(series.sides.flatMap((s) => {
    const own = (s as { colours?: OwnColours }).colours;
    if (!own) return [];
    for (const from of [own.of, own.stripe ?? own.of]) if (!shared[from]) throw new Error(`data/series.json: side ${s.id} takes its colours from "${from}", which data/block-style.json does not have`);
    const l = own.light ?? light[own.of];
    return [[s.id, { ...shared[own.of]!, ...(own.stripe ? { stripe: shared[own.stripe]!.top } : {}), ...(l === undefined ? {} : { light: l }) }]];
  })),
};
/** How much lighter the men of a side are drawn. */
export const menLight = (side: Side): number => COLOURS[side]?.light ?? light[side] ?? 1;
/** Who leads armies in a series that names its own leaders; none where it leaves them to data/block-style.json. */
export const LEADERS = (series as { leaders?: Record<string, { name: string; side: Side; letter?: string }> }).leaders;
/** The two sides whose realms the campaign map colours, in the order of the ground's drawing (src/web/block-land.ts). */
export const REALMS = series.realms as [Side, Side];
/** The realm file a scene means when it names none (data/map/realms/ID.json). */
export const CAMPAIGN: string = series.campaign;
/** The map over time (src/web/world.ts): its stage, the year its picture begins with, the closer view its button leads to, and what the exported page says about itself. */
export interface MapOverTime {
  stage: string;
  year: number;
  near: { label: string; x: number; y: number; mpu: number };
  about: string;
}
/** None: the series has no map over time. */
export const MAP_OVER_TIME = (series as { map_over_time?: MapOverTime }).map_over_time;
export interface City {
  id: string;
  /** 1: the largest, a realm's own city; 2 and 3: smaller. */
  rank: 1 | 2 | 3;
  /** How far its walls reach from its middle, in units of its model (src/kits/cities/index.ts). */
  reach: number;
  /** The event of the story that founded it: before it no map shows the city. Absent for a city older than the story. */
  after?: string;
}
/** The cities with a model, by the stage's gazetteer names. Who holds one is what the story's events say (src/map/world.ts). */
export const CITIES = series.cities as readonly City[];
/** How a city lies and what stands in it, in units of its model; the fields are explained in data/city-plans.json. All invented. */
export interface CityPlan {
  seed: number;
  red: number;
  main: number[];
  hills: number[][];
  outline: number[][];
  more?: number[][];
  citadel?: number[][];
  harbour?: boolean;
  grid?: boolean;
  flat?: boolean;
}
export const CITY_PLANS: Readonly<Record<string, CityPlan>> = plans.cities;
/** How the built-up land of a stage grew, by its name (src/map/growth.ts). */
export const GROWTH: Readonly<Record<string, Growth>> = growth;
/** The cities the map over time always names. */
export const CAPITALS: readonly string[] = CITIES.filter((c) => c.rank === 1).map((c) => c.id);
export const CITY_IDS: readonly string[] = CITIES.map((c) => c.id);
/** The series' names in German, by id, for who reads the editor and the map over time. */
export const GERMAN = series.german as Record<"sides" | "whose" | "people" | "pieces" | "on_the_map", Record<string, string>>;
/** The series' name on the intro, the end screen and the studio's page. */
export const TITLE: string = series.title;
/** A view of the map: its middle in stage metres and the picture's width. */
export interface CardView {
  look: readonly number[];
  width_km: number;
}
/** The series' cards (src/scene/cards.ts): whose shield and spears they carry, the stage of the map behind them and its year for an episode without a span, the view every card begins with, and where a title opens whose episode names no place. */
/** What a series' book tells of: `thorn` revenge, burnt pages that still glow; `laurel` ambition, pages with gilded edges, soaked in red. */
export const MOTIFS = ["thorn", "laurel"] as const;
export interface CardSettings {
  motif: (typeof MOTIFS)[number];
  side: Side;
  stage: string;
  year: number;
  wide: CardView;
  near: CardView;
}
/** None: the series has no cards. */
export const CARDS = (series as { cards?: CardSettings }).cards;
