/** What the effects that stand on the ground put there, by their list (src/kits/index.ts). In Node and on the page. */
import type { Mark } from "../scene/model.ts";
import { isFire } from "./fire/index.ts";
import { standGrowth } from "./growth/ground.ts";
import { standHalt } from "./halt/ground.ts";
import { groupKit, KITS } from "./index.ts";
import type { Camps, Ground, Site, Stand } from "./kit.ts";
import { standRampart } from "./rampart/ground.ts";
import { standSmoke } from "./smoke/ground.ts";
import { standVolley } from "./volley/ground.ts";

const STAND: Record<string, Stand<any>> = {
  growth: standGrowth,
  halts: standHalt,
  ramparts: standRampart,
  smoke: standSmoke,
  volleys: standVolley,
};

/** Adds everything of theirs that stands at this second, in the collection's order. */
export function standKits(out: Camps, effects: Record<string, unknown[]>, ground: Omit<Ground, "i">): void {
  for (const { list } of KITS) if (STAND[list]) (effects[list] ?? []).forEach((now, i, all) => STAND[list]!(out, now, { ...ground, i, all }));
}

/** Adds a group's mark that is no troops, where its element is in the collection; says whether it is. */
export function standGroup(out: Camps, n: Mark, site: Site): boolean {
  const kit = groupKit(n.element);
  if (!kit) return false;
  // What stands round a fire burns in its place.
  const inside = isFire(n) && site.marks.some((c) => c.alpha > 0.02 && Math.hypot(n.x - c.x, n.y - c.y) < (groupKit(c.element)?.burns?.(site) ?? 0));
  if (!inside) kit.stand(out, n, site);
  return true;
}
