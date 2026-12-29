/** The whole map in small, for the sign `inset`: how much ink lies in each of its cells. Worked out from the stage's own ground, so it needs no picture of its own. */
import style from "../../../data/block-style.json" with { type: "json" };
import type { Footing } from "../../scene/block-ground.ts";

/** Water smaller than this many cells is a lake too small to be seen: it would only be a speck. */
const POND = 40;
type Extent = { west: number; north: number; w: number; h: number; cell: number };

/** `wide` cells across: faint sea, darker land, mountains darker still, and a full line along the coast; 0 to 1, row after row from the north. */
export function wholeMap(on: Footing, g: Extent, wide: number): { w: number; h: number; ink: Float32Array } {
  const [w, h, step] = [wide, Math.round((wide * g.h) / g.w), (g.w * g.cell) / wide];
  const spot = (i: number): [number, number] => [g.west + ((i % w) + 0.5) * step, g.north - (Math.floor(i / w) + 0.5) * step];
  const water = Uint8Array.from({ length: w * h }, (_, i) => (on.shore(...spot(i)) < 0 ? 1 : 0));
  const near = (i: number) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((k) => k >= 0 && k < w * h);
  const seen = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!water[i] || seen[i]) continue;
    const all = [i];
    seen[i] = 1;
    for (let k = 0; k < all.length; k++) for (const n of near(all[k]!)) if (water[n] && !seen[n]) (seen[n] = 1), all.push(n);
    if (all.length < POND) for (const k of all) water[k] = 0;
  }
  const { sea, land, high } = style.signs.ways.inset;
  return { w, h, ink: Float32Array.from(water, (wet, i) => (wet ? sea : near(i).some((k) => water[k]) ? 1 : on.high?.(...spot(i)) ? high : land)) };
}
