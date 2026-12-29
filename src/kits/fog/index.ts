/**
 * Fog over the land one side knows nothing of (#672, decided 26 Dec 2026; scene list `fog`): the map shows what that side
 * knows. It closes over an outline of places, drifts slowly, and tears open again, from the place where the news comes from if
 * the entry names one (`opens`). That somebody did not know is a claim, so an entry names its facts or says that it is assumed.
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { ease, type Kit } from "../kit.ts";

export interface Fog extends Lockable {
  /** Whose view it is: the side that does not see what lies there. */
  side: string;
  /** The outline of the land it covers, three places or more. */
  points: Pos[];
  /** When it begins to close, and when it is gone. */
  from: string;
  to: string;
  /** Seconds it takes to close and to open; 1.5 unless said, 0 stands there from the first picture on. */
  closes?: number;
  seconds?: number;
  /** Where it opens first. */
  opens?: Pos;
  facts?: string[];
  assume?: string;
}
/** One soft bank of it: where, how far it reaches in metres, how thick, how light (0 to 1). */
export interface Bank {
  at: Pair;
  r: number;
  thick: number;
  light: number;
}

/** How many banks lie across the smaller side of the land, and how long opening takes unless said. */
const [ACROSS, OPENS] = [13, 1.5];
const frac = (v: number) => v - Math.floor(v);
const R = (i: number, j: number) => frac(Math.sin(i * 127.1 + j * 311.7 + 7.7) * 43758.5453);

const inside = (p: readonly Pair[], x: number, y: number) =>
  p.reduce((is, [bx, by], i) => {
    const [ax, ay] = p[(i || p.length) - 1]!;
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is;
  }, false);

export const fog: Kit<Fog, Bank[]> = {
  list: "fog",
  name: "Nebel",
  names: "Nebel",
  element: { id: "fog", family: "effect", what: "Dark banks of fog that close over land, drift slowly and tear open again", stands_for: "What one side does not know: the map shows its view", count_means: "none", sides: "any", params: [{ name: "seconds", range: [0.5, 4], what: "How long it takes to open" }], verbs: ["close", "drift", "open"], layer: "effects", scale: "follows its outline on the ground", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The story lights the map" },
  times: ["from", "to"],
  places: (x) => (x.opens ? [...x.points, x.opens] : x.points),
  held: false,
  check(x, told) {
    if (!x.points || x.points.length < 3) throw new Error(`fog "${x.from}": an outline of at least three places`);
    if (!x.side?.trim()) throw new Error(`fog "${x.from}": say in "side" whose view it is`);
    if (!x.facts?.length && !x.assume?.trim()) throw new Error(`fog "${x.from}": name the facts that say they did not know, or say in "assume" why it is shown`);
    if ((x.closes ?? OPENS) + (x.seconds ?? OPENS) > told.at(x.to) - told.at(x.from)) throw new Error(`fog "${x.from}": it needs longer to close and open than it lasts`);
  },
  now(x, t, told, i) {
    const [t0, t1, closes, opens] = [told.at(x.from), told.at(x.to), x.closes ?? OPENS, x.seconds ?? OPENS];
    if (t < t0 || t >= t1) return null;
    const p = x.points.map(told.place);
    const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
    const [west, east, south, north] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const d = Math.max(Math.min(east - west, north - south) / ACROSS, Math.max(east - west, north - south) / (4 * ACROSS));
    const from = x.opens && told.place(x.opens);
    const far = from ? Math.max(...p.map((q) => Math.hypot(q[0] - from[0], q[1] - from[1]))) : 1;
    const out: Bank[] = [];
    for (let b = 0, y = south + d / 2; y < north; y += d, b++) {
      for (let a = 0, e = west + d / 2; e < east; e += d, a++) {
        const id = i * 977 + b * 61 + a;
        const [X, Y] = [e + (R(id, 1) - 0.5) * 0.8 * d, y + (R(id, 2) - 0.5) * 0.8 * d];
        if (!inside(p, X, Y)) continue;
        // Each bank has its own moment: the near ones go first, or all of them in no order.
        const when = 0.6 * (from ? Math.min(1, Math.hypot(X - from[0], Y - from[1]) / far) : R(id, 3));
        const shut = closes > 0 ? ease(((t - t0) / closes - 0.6 * R(id, 4)) / 0.4) : 1;
        const open = opens > 0 ? ease((1 - (t1 - t) / opens - when) / 0.4) : 0;
        const thick = shut * (1 - open);
        if (thick < 0.004) continue;
        const away = open * 0.6 * d;
        const l = from ? Math.hypot(X - from[0], Y - from[1]) || 1 : 1;
        const drift: Pair = [0.16 * d * Math.sin(0.23 * t + 6.3 * R(id, 5)), 0.1 * d * Math.sin(0.31 * t + 6.3 * R(id, 6))];
        out.push({ at: [X + drift[0] + (from ? ((X - from[0]) / l) * away : 0), Y + drift[1] + (from ? ((Y - from[1]) / l) * away : 0)], r: d * (1.25 + 0.5 * R(id, 7)) * (1 + 0.2 * open), thick, light: R(id, 8) });
      }
    }
    return out;
  },
  without_facts: "assumed",
  canvas: (cuts, on) => cuts.map((z) => ({ side: "neutral", points: [on(-0.25, -0.12, z.km), on(-0.18, 0.15, z.km), on(0.2, 0.16, z.km), on(0.27, -0.08, z.km)], from: z.id, to: `${z.id}.end`, assume: "canvas" })),
};
