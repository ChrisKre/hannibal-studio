/**
 * The shared collection of effects: one line for each, in the order they are drawn, a later one over an earlier one.
 * A new effect is a new folder, a line here and a line in draw.ts or ground.ts; nothing else of the engine changes for it.
 * The signs (signs/), the cities (cities/), the commanders' banners (banner/), the trail (trail/) and the wake (wake/)
 * live here too, but are no `Kit`: the engine calls them by name. The signs are checked and drawn together, the cities stand in the land
 * and cut a hole into it, a banner belongs to its army, the trail and the wake come by themselves with whoever goes.
 */
import type { Element } from "../scene/elements.ts";
import { type Arrow, arrow } from "./arrow/index.ts";
import { type Leaf, leaves } from "./book/index.ts";
import { camp } from "./camp/index.ts";
import { type Cut, cut } from "./cuts/index.ts";
import { fire } from "./fire/index.ts";
import { type Fog, fog } from "./fog/index.ts";
import { type Growing, growth } from "./growth/index.ts";
import { type Halt, halt } from "./halt/index.ts";
import { type Highlight, highlight } from "./highlight/index.ts";
import type { GroupKit, Kit } from "./kit.ts";
import { paddock } from "./paddock/index.ts";
import { type Page, page } from "./pages/index.ts";
import { type Plan, plan } from "./plan/index.ts";
import { type Rampart, rampart } from "./rampart/index.ts";
import { type Smoke, smoke } from "./smoke/index.ts";
import { type Flash, strike } from "./strike/index.ts";
import { trek } from "./trek/index.ts";
import { type Volley, volley } from "./volley/index.ts";
import { type Weather, weather } from "./weather/index.ts";
import { wagonRing } from "./wagon-ring/index.ts";

export const KITS: readonly Kit[] = [growth, halt, rampart, smoke, fog, strike, plan, arrow, highlight, volley, weather, page, cut, leaves];
/** What a scene places as a group and is no troops: one line for each folder. */
export const GROUP_KITS: readonly GroupKit[] = [camp, fire, paddock, trek, wagonRing];
/** The one an element belongs to. */
export const groupKit = (element: string | undefined): GroupKit | undefined => GROUP_KITS.find((k) => k.elements.some((e) => e.id === element));
/** Their lists in a scene file. */
export interface KitLists {
  growth?: Growing[];
  halts?: Halt[];
  ramparts?: Rampart[];
  smoke?: Smoke[];
  fog?: Fog[];
  flashes?: Flash[];
  plans?: Plan[];
  arrows?: Arrow[];
  highlights?: Highlight[];
  volleys?: Volley[];
  weather?: Weather[];
  pages?: Page[];
  cuts?: Cut[];
  leaves?: Leaf[];
}
/** What several of each are called in German, by their list. */
export const KIT_NAMES: Record<string, string> = Object.fromEntries(KITS.map((k) => [k.list, k.names]));
export const KIT_ELEMENTS: readonly Element[] = [...GROUP_KITS.flatMap((k) => k.elements), ...KITS.flatMap((k) => k.element ?? [])];
