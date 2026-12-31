/**
 * The land cut open (scene list `cuts`, #942): a line runs over the battlefield from west to east, the southern half of the map
 * slides away from the northern one, and in the gap the measured ground stands in profile, with the same men, javelins and light
 * on it. Then it closes. The map keeps its camera; only the gap shows a second, level view (src/web/block-cut.ts). A slope hardly
 * shows from above, and here it does.
 */
import type { Lockable, Pair, Pos, View } from "../../scene/model.ts";
import { ease, type Kit } from "../kit.ts";

export interface Cut extends Lockable {
  /** When the line begins to run, and when the land is whole again. */
  from: string;
  to: string;
  /** A place the line runs through; it goes from west to east across the whole picture. */
  on: Pos;
  /** Seconds until it is open, the line's run among them (5 unless said), and seconds it takes to close (2.6). 0: at once. */
  opens?: number;
  closes?: number;
  /** How much of the picture's height the gap takes, 0.2 to 0.6; without it as much as the slope and the men on it need. */
  gap?: number;
  /** Words in the gap, over the ground at a place; as long as the land is open, or from and to a time of the script (who walks on leaves his name behind). */
  names?: { text: string; on: Pos; from?: string; to?: string }[];
  /** What the viewer is to see from the side. */
  why: string;
  facts?: string[];
}
export interface CutNow {
  /** How far the line has run over the land and how strongly it shows, and how far the land is open, 0 to 1. */
  run: number;
  line: number;
  open: number;
  /** Stage metres north: everything south of it slides away. */
  y: number;
  gap?: number;
  names: { text: string; at: Pair; alpha: number }[];
  /** The seconds between which it shows: its gap is measured for all of them. */
  between: Pair;
}

const [OPENS, CLOSES] = [5, 2.6];
/** The share of the opening in which only the line runs. */
const RUN = 0.4;
/** Seconds in which a name comes and goes. */
const FADE = 0.6;

export const cut: Kit<Cut, CutNow> = {
  list: "cuts",
  name: "Geländeschnitt",
  names: "Geländeschnitte",
  element: { id: "cut", family: "effect", what: "The land is cut open along a line from west to east; in the gap the measured ground is seen from the side, with the same troops on it", stands_for: "How steep the ground of a fight is", count_means: "none", sides: "any", params: [{ name: "gap", what: "How much of the picture's height the gap takes" }], verbs: ["open", "close"], layer: "effects", scale: "true along the line; heights as many times too high as the map draws them, and the picture says so", status: "draft", version: 1, look: "docs/features/effects/README.md, The land cut open" },
  times: ["from", "to"],
  places: (x) => [x.on, ...(x.names ?? []).map((n) => n.on)],
  held: false,
  whole: true,
  check(x, told) {
    const it = `cut "${x.from}"`;
    if (!x.on) throw new Error(`${it}: "on" is a place its line runs through`);
    if (!x.why?.trim()) throw new Error(`${it}: say in "why" what the viewer is to see from the side`);
    for (const k of ["opens", "closes"] as const) if (x[k] !== undefined && !(x[k]! >= 0)) throw new Error(`${it}: "${k}" is a number of seconds`);
    if (x.gap !== undefined && !(x.gap >= 0.2 && x.gap <= 0.6)) throw new Error(`${it}: "gap" is a share of the picture's height, 0.2 to 0.6`);
    for (const n of x.names ?? []) if (!n.text?.trim() || !n.on) throw new Error(`${it}: a name needs its "text" and the place "on" which it stands`);
    for (const n of x.names ?? []) if (n.from && n.to && told.at(n.to) <= told.at(n.from)) throw new Error(`${it}: the name "${n.text}" ends before it begins`);
    if ((x.opens ?? OPENS) + (x.closes ?? CLOSES) > told.at(x.to) - told.at(x.from)) throw new Error(`${it}: it needs longer to open and close than it lasts`);
  },
  now(x, t, told) {
    const [t0, t1, opens, closes] = [told.at(x.from), told.at(x.to), x.opens ?? OPENS, x.closes ?? CLOSES];
    if (t < t0 || t >= t1) return null;
    const u = opens > 0 ? (t - t0) / opens : 1;
    const down = closes > 0 ? ease((t1 - t) / closes) : 1;
    return { run: ease(u / RUN), line: down, open: Math.min(ease((u - RUN) / (1 - RUN)), down), y: told.place(x.on)[1], ...(x.gap === undefined ? {} : { gap: x.gap }), names: (x.names ?? []).map((n) => ({ text: n.text, at: told.place(n.on), alpha: Math.min(n.from ? ease((t - told.at(n.from)) / FADE) : 1, n.to ? ease((told.at(n.to) - t) / FADE) : 1) })), between: [t0, t1] };
  },
  without_facts: "reckoned",
};

/** What one cut cannot say about itself: one at a time, none while a page lies on the land, and the line runs where both halves have room. */
export function checkCuts(list: readonly Cut[], f: { at: (when: string) => number; y: (p: Pos) => number; view: (t: number) => View; pages: readonly { from: string; to: string }[] }): void {
  for (const [i, x] of list.entries()) {
    const it = `cut "${x.from}"`;
    const [a, b] = [f.at(x.from), f.at(x.to)];
    const meets = (q: { from: string; to: string }) => f.at(q.from) < b && a < f.at(q.to);
    if (list.some((q, j) => j < i && meets(q))) throw new Error(`${it}: the land is still open from another cut; one at a time`);
    if (f.pages.some(meets)) throw new Error(`${it}: a page lies on the land then; the land is cut before it or after it`);
    for (let k = 0; k <= 8; k++) {
      const v = f.view(a + ((b - a) * k) / 8.001);
      if (Math.abs(f.y(x.on) - v.y) > 0.25 * 720 * v.mpu) throw new Error(`${it}: at second ${(a + ((b - a) * k) / 8.001).toFixed(1)} its line runs too near the edge of the picture or outside it; let it run through the middle half`);
    }
  }
}
