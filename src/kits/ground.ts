/** What the effects that stand on the ground put there, by their list (src/kits/index.ts). In Node and on the page. */
import { KITS } from "./index.ts";
import type { Ground, Stand } from "./kit.ts";
import { standSmoke } from "./smoke/ground.ts";

const STAND: Record<string, Stand<any>> = {
  smoke: standSmoke,
};

/** Adds everything of theirs that stands at this second, in the collection's order. */
export function standKits(out: Parameters<Stand<any>>[0], effects: Record<string, unknown[]>, ground: Omit<Ground, "i">): void {
  for (const { list } of KITS) if (STAND[list]) (effects[list] ?? []).forEach((now, i) => STAND[list]!(out, now, { ...ground, i }));
}
