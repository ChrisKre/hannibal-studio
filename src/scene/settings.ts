/**
 * What belongs to the series and not to the studio (docs/features/shared-studio/README.md): its sides, its cities, its name.
 * The rest of the code asks here and names no series itself; tests/series-names.test.ts watches that. Pure data, so the
 * pages and Node read the same.
 */
import series from "../../data/series.json" with { type: "json" };

/** Whose something can be: a side of the series, or `neutral`, which is nobody's. */
export type Side = string;
/** The sides of the series, in the order pictures and lists show them. */
export const OWNERS: readonly Side[] = series.sides;
export const SIDES: readonly Side[] = [...OWNERS, "neutral"];
/** The sides that may own an element: every side of the series, unless its settings name fewer or `neutral` too. */
export const mayOwn = (element: string): Side[] => [...((series.may_own as Record<string, string | string[]>)[element] ?? OWNERS)];
/** The realm file a scene means when it names none (data/map/realms/ID.json). */
export const CAMPAIGN: string = series.campaign;
export interface City {
  id: string;
  /** 1: the largest, a realm's own city; 2 and 3: smaller. */
  rank: 1 | 2 | 3;
  /** How far its walls reach from its middle, in units of its model (src/web/block-cities.ts). */
  reach: number;
}
/** The cities with a model, by the stage's gazetteer names. Who holds one is what the story's events say (src/map/world.ts). */
export const CITIES = series.cities as readonly City[];
export const CITY_IDS: readonly string[] = CITIES.map((c) => c.id);
/** The series' name on the intro, the end screen and the studio's page. */
export const TITLE: string = series.title;
