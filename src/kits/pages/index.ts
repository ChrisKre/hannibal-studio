/**
 * A page (scene list `pages`): a piece of the land turns into scorched parchment, and what stands on it is not really
 * happening. It is planned, feared, remembered, or only told; `why` says whose plan, fear, memory or tale it is. The voice tells
 * the viewer which; the picture says only that it is not so. The land itself turns, so the renderer draws it (src/web/block-page.ts).
 */
import type { Lockable, Pair, Pos } from "../../scene/model.ts";
import { ease, type Kit } from "../kit.ts";

export interface Page extends Lockable {
  /** When it begins to open, and when it is gone. */
  from: string;
  to: string;
  /** Its middle, or a line it follows, from the place where it opens first. */
  on: Pos[];
  /** How far it reaches from there to each side. */
  km: number;
  /** Who stands on it. They are seen nowhere else and at no other time. */
  groups: string[];
  /** They stood there as if it were real, until the page takes them: a story that turns out to be doubtful. */
  takes?: boolean;
  /** Seconds it takes to open, and to close; 1.5 unless said. Along a line it opens as far as the story has come. */
  opens?: number;
  closes?: number;
  why: string;
  facts?: string[];
}
export interface PageNow {
  /** How open it is, 0 to 1, and as far as it has opened: its line, metres. */
  open: number;
  line: Pair[];
  r: number;
  /** The second at which it is open: its strokes are drawn for the picture of that second. */
  drawn: number;
}

const TURNS = 1.5;
/** At most so many places in a line. */
export const POINTS = 8;

/** The line as far as the share `u` of its length. */
export function upTo(line: readonly Pair[], u: number): Pair[] {
  const long = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i]![0], p[1] - line[i]![1]));
  let left = Math.min(1, u) * long.reduce((a, d) => a + d, 0);
  const out: Pair[] = [line[0]!];
  for (const [i, d] of long.entries()) {
    const [a, b] = [line[i]!, line[i + 1]!];
    if (d >= left) return left > 0 ? [...out, [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d]] : out;
    out.push(b);
    left -= d;
  }
  return out;
}

export const page: Kit<Page, PageNow> = {
  list: "pages",
  name: "Buchseite",
  names: "Buchseiten",
  element: { id: "page", family: "effect", what: "A piece of the land turns into scorched parchment; land and towns are ink there, whoever stands on it keeps the colour of his side", stands_for: "What is not really happening: a plan, a fear, a memory, a doubtful or a rival story, men who are missing", count_means: "none", sides: "any", params: [{ name: "km", what: "How far it reaches to each side" }], verbs: ["open", "close"], layer: "effects", scale: "true on the ground", status: "draft", version: 1, look: "docs/style.md, What is not really happening" },
  times: ["from", "to"],
  places: (x) => x.on ?? [],
  groups: (x) => x.groups ?? [],
  held: false,
  whole: true,
  check(x, told) {
    const it = `page "${x.from}"`;
    if (!x.on?.length || x.on.length > POINTS) throw new Error(`${it}: "on" is its middle or a line of at most ${POINTS} places`);
    if (!(x.km > 0)) throw new Error(`${it}: "km" says how far it reaches to each side`);
    if (!x.groups?.length) throw new Error(`${it}: name in "groups" who stands on it`);
    if (!x.why?.trim()) throw new Error(`${it}: say in "why" whose plan, fear, memory or story it shows`);
    for (const k of ["opens", "closes"] as const) if (x[k] !== undefined && !(x[k]! >= 0)) throw new Error(`${it}: "${k}" is a number of seconds`);
    if ((x.opens ?? TURNS) + (x.closes ?? TURNS) > told.at(x.to) - told.at(x.from)) throw new Error(`${it}: it needs longer to open and close than it lasts`);
  },
  now(x, t, told) {
    const [t0, t1, opens, closes] = [told.at(x.from), told.at(x.to), x.opens ?? TURNS, x.closes ?? TURNS];
    if (t < t0 || t >= t1) return null;
    const up = opens > 0 ? ease((t - t0) / Math.min(opens, TURNS)) : 1;
    const down = closes > 0 ? ease((t1 - t) / closes) : 1;
    return { open: Math.min(up, down), line: upTo(x.on.map(told.place), opens > 0 ? (t - t0) / opens : 1), r: x.km * 1000, drawn: t0 + opens };
  },
  without_facts: "assumed",
};

/** What a page does to the groups on it at a second: how much of them is on the page, and how much still on the land. */
export function onPage(list: readonly Page[], group: string, t: number, at: (when: string) => number, open: (x: Page) => number): { page: number; land: number } | null {
  const mine = list.filter((x) => x.groups.includes(group));
  if (!mine.length) return null;
  const now = mine.find((x) => t >= at(x.from) && t < at(x.to));
  if (!now) return { page: 0, land: mine.some((x) => x.takes && t < at(x.from)) ? 1 : 0 };
  const u = open(now);
  // The page takes him before it is wide, or his shadow would lie on it; once taken he does not come back, also when it closes.
  return { page: u, land: now.takes ? Math.max(0, 1 - (t - at(now.from)) / Math.max(0.01, 0.4 * (now.opens ?? TURNS))) : 0 };
}
/** What one page cannot say about itself: pages follow each other, and nobody on one leads an army, fights, falls or makes camp. */
export function checkPages(list: readonly Page[], at: (when: string) => number, f: { groups: readonly { id: string; leader?: unknown }[]; fighting: readonly string[] }): void {
  const all = [...list].sort((a, b) => at(a.from) - at(b.from));
  for (const [i, x] of all.entries()) {
    const it = `page "${x.from}"`;
    if (i && at(all[i - 1]!.to) > at(x.from)) throw new Error(`${it}: the page before it ("${all[i - 1]!.from}") is still open; one page at a time`);
    for (const id of x.groups) {
      if (f.groups.find((g) => g.id === id)?.leader) throw new Error(`${it}: ${id} has a commander with a banner, and a banner stands only where it is real; take a group without "leader"`);
      if (f.fighting.includes(id)) throw new Error(`${it}: ${id} fights, falls or makes camp in this scene; what happens and what does not are two groups`);
    }
  }
}
