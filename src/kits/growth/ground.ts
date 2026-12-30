/** The blocks of built-up land on the ground (src/kits/growth/index.ts). */
import { GROWTH } from "../../scene/settings.ts";
import { ease, type Stand } from "../kit.ts";
import type { GrowingNow } from "./index.ts";

const CITY = [186, 84, 52] as const;
const OTHERS = [206, 196, 168] as const;
const NEW = [255, 214, 84] as const;
/** Metres: how long and wide a block is, its least height and how much higher some stand. */
const [SIDE, LOW, MORE] = [104, 70, 70];
/** Which share of the last moments a year had come. */
const share = (years: number[], year: number) => years.reduce((n, y) => n + (y >= year ? 1 : 0), 0) / years.length;
const blend = (a: readonly number[], b: readonly number[], u: number) => a.map((v, i) => v + (b[i]! - v) * u);

export const standGrowth: Stand<GrowingNow> = (out, now, { H, height }) => {
  const g = GROWTH[now.data]!;
  const [newest, oldest] = [Math.max(...now.years), Math.min(...now.years)];
  const joined = g.places.map((p) => (p.joins === undefined ? 0 : ease(share(now.years, p.joins))));
  for (const [i, [x, y, year, place]] of g.blocks.entries()) {
    // They are sorted by year: nothing after this one stands yet.
    if (year > newest) break;
    const e = year <= oldest ? 1 : ease(share(now.years, year));
    const lit = year > now.after ? now.lit : 0;
    const c = blend(blend(OTHERS, CITY, joined[place]!), NEW, lit);
    const L = SIDE * (0.8 + 0.2 * H(i, 7)) * (0.5 + 0.5 * e);
    const tall = (LOW + MORE * H(i, 5)) * e + 12;
    out.parts.push({ shape: "box", x, y, z: height(x, y) - 12 + tall / 2, h: (H(place, 3) - 0.5) * 0.9, L, W: L, H: tall, colour: `rgb(${c.map(Math.round).join()})`, shade: (0.86 + 0.22 * H(i, 2)) * (1 - 0.4 * now.lit * (1 - lit)) });
  }
};
