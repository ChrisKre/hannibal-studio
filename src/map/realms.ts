/**
 * Realms on a campaign map: who held which ground in a year, as data that knows no campaign.
 *
 * Two files feed it:
 * - `data/map/borders.json`: named border lines (a river, a ridge, a line of our own), each stored once with why it
 *   runs where it runs, in degrees. Any campaign may use any line: a Caesar campaign takes the Rhône as it is.
 * - `data/map/realms/CAMPAIGN.json`: the campaign's areas. Each area is an outline of pieces (a border line, forwards or
 *   backwards, with the edge kind of that stretch; or free points, which run through the sea and are cut by the coast)
 *   or a round town land; how it stood at the beginning of the story, and why it is drawn so. Who holds it later is
 *   what the events say (world.ts).
 *
 * `placeRealms` turns both into stage metres for the areas somebody holds then: each area's ring and its stretches of land border, a
 * river line snapped to the stage's own drawn river so that border and river agree. Shared by Node (tests, checks)
 * and the page (served under /geo/): plain code, no imports but its neighbours.
 */
import { forward, type Projection } from "./projection.ts";
import type { Begins, Held } from "./world.ts";

export type Edge = "firm" | "approximate" | "disputed";
export const EDGES: readonly Edge[] = ["firm", "approximate", "disputed"];
export type LonLat = [number, number];
export type Xy = [number, number];

export interface BorderLine {
  id: string;
  /** What the line follows: a river (snapped to the stage's river), a ridge or watershed, or a line of our own. */
  follows: "river" | "ridge" | "line";
  /** Its points in degrees, from one end to the other. A river's are guides: the drawn river replaces them. */
  points: LonLat[];
  why: string;
}
export interface Borders {
  lines: BorderLine[];
}

/** One piece of an area's outline. */
export type Piece = {
  line: string;
  reverse?: boolean;
  edge: Edge;
  why?: string;
  /** A line inside one land that was later split: drawn only while the area on its other side has another holder. */
  split?: boolean;
} | { sea: LonLat[] };

export interface RealmArea {
  id: string;
  /** What the studio calls it on screen. */
  name?: string;
  /** Who held it at the beginning of the story, before any event changed it; absent when nobody the map colours did. */
  begins?: Begins;
  /** Why the shape is drawn so: no ancient writer draws a border. */
  why: string;
  /** What no fact says yet about who held it later: the preview names it, so that no colour looks surer than it is. */
  open?: string;
  /** The outline, in order round the area. */
  outline?: Piece[];
  /** Or a round town land: its centre, its radius in km, and the edge kind of its rim. */
  round?: { at: LonLat; km: number; edge: Edge };
}
export interface RealmFile {
  campaign: string;
  /** Each realm's side, whose colour it takes (data/block-style.json, `sides`). */
  sides: Record<string, string>;
  /** Where two areas overlap, the later one in the list lies on top. */
  areas: RealmArea[];
  /** The small towns the map draws as a few houses, the ones that matter most first: where two do not fit, the later one goes. */
  towns?: Town[];
}
export interface Town {
  /** An entity with a spot from the gazetteer (data/sites/). */
  id: string;
  /** Its name on the map, in German. */
  label: string;
  /** The event that founded it: before it the town is not there. */
  after?: string;
}

/** A stretch of land border, in stage metres, with how sure it is. */
export interface Stretch {
  points: Xy[];
  edge: Edge;
}
export interface PlacedArea {
  area: RealmArea;
  /** The realm that holds it (a key of the file's `sides`), and how. */
  side: string;
  kind: "ruled" | "allied";
  /** The closed ring, stage metres. */
  ring: Xy[];
  /** The stretches drawn as border (the outline's lines; free points through the sea are not). */
  stretches: Stretch[];
}
export interface RiverLines {
  lines: { points: Xy[] }[];
}

/** How far a stretch's colour fades out, in km: a fact fixes a firm one; a reading fades, a dispute fades most. */
export const FADE_KM: Record<Edge, number> = { firm: 0, approximate: 8, disputed: 24 };

/** Chaikin's corner cutting, three times: hand-placed points become a drawn line. Ends stay where they are. */
export function smoothLine(pts: Xy[], rounds = 3): Xy[] {
  let q = pts;
  for (let k = 0; k < rounds && q.length > 2; k++) {
    const o: Xy[] = [q[0]!];
    for (let i = 0; i < q.length - 1; i++) {
      const [a, b] = [q[i]!, q[i + 1]!];
      o.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    o.push(q[q.length - 1]!);
    q = o;
  }
  return q;
}

interface RiverWays {
  pts: Xy[];
  /** From each point to the next ones along the rivers, and how far. */
  adj: [number, number][][];
}
/** The ways along a stage's rivers are the same for every line and every moment, and take long to join: worked out once. */
const waysOf = new WeakMap<RiverLines, Map<number, RiverWays>>();
function riverWays(rivers: RiverLines, joinM: number): RiverWays {
  let kept = waysOf.get(rivers);
  if (!kept) waysOf.set(rivers, (kept = new Map()));
  let w = kept.get(joinM);
  if (!w) kept.set(joinM, (w = joinRivers(rivers, joinM)));
  return w;
}
function joinRivers(rivers: RiverLines, joinM: number): RiverWays {
  const pts: Xy[] = [];
  const adj: [number, number][][] = [];
  const add = (a: number, b: number) => {
    const d = Math.hypot(pts[a]![0] - pts[b]![0], pts[a]![1] - pts[b]![1]);
    adj[a]!.push([b, d]);
    adj[b]!.push([a, d]);
  };
  const ends: number[] = [];
  for (const r of rivers.lines) {
    const first = pts.length;
    for (const q of r.points) {
      pts.push(q);
      adj.push([]);
    }
    for (let i = first + 1; i < pts.length; i++) add(i - 1, i);
    if (pts.length > first) ends.push(first, pts.length - 1);
  }
  // Join each piece's ends to the nearest point of any other piece close by: the confluences.
  const pieceOf = new Int32Array(pts.length);
  {
    let k = 0;
    let n = 0;
    for (const r of rivers.lines) {
      pieceOf.fill(k, n, n + r.points.length);
      n += r.points.length;
      k++;
    }
  }
  // Plain numbers side by side: a stage has some 1,000 ends and 80,000 points, and every pair is looked at.
  const [xs, ys] = [Float64Array.from(pts, (p) => p[0]), Float64Array.from(pts, (p) => p[1])];
  for (const e of ends) {
    let best = -1;
    let bd = joinM;
    const [x, y, own] = [xs[e]!, ys[e]!, pieceOf[e]!];
    for (let i = 0; i < xs.length; i++) {
      const dx = xs[i]! - x;
      const dy = ys[i]! - y;
      // Most points are far off: ruled out without the root.
      if (dx >= bd || -dx >= bd || dy >= bd || -dy >= bd || pieceOf[i] === own) continue;
      const d = Math.hypot(dx, dy);
      if (d < bd) {
        best = i;
        bd = d;
      }
    }
    if (best >= 0) add(e, best);
  }
  return { pts, adj };
}

/**
 * The drawn river between the points nearest to a border line's two ends, when both lie within `maxM` of a drawn
 * river; otherwise null. The stage's rivers come in pieces between confluences, so the pieces are joined where an end
 * lies within `joinM` of another piece, and the way is the shortest along them. It runs from the line's first point
 * to its last, which stay as they are so that an outline still closes where the next piece begins.
 */
export function snapToRiver(line: Xy[], rivers: RiverLines, maxM = 15000, joinM = 10000): Xy[] | null {
  const { pts, adj } = riverWays(rivers, joinM);
  if (!pts.length) return null;
  const nearest = (p: Xy) => {
    let [k, d] = [-1, Infinity];
    pts.forEach((q, i) => {
      const dd = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (dd < d) [k, d] = [i, dd];
    });
    return [k, d] as const;
  };
  const path = (from: number, to: number): Xy[] | null => {
    // Dijkstra over the joined pieces (a few thousand points: a plain scan for the next one is enough).
    const dist = new Float64Array(pts.length).fill(Infinity);
    const prev = new Int32Array(pts.length).fill(-1);
    const done = new Uint8Array(pts.length);
    dist[from] = 0;
    const open = new Set([from]);
    while (open.size) {
      let u = -1;
      for (const k of open) if (u < 0 || dist[k]! < dist[u]!) u = k;
      open.delete(u);
      if (u === to) break;
      done[u] = 1;
      for (const [v, w] of adj[u]!) {
        if (done[v] || dist[u]! + w >= dist[v]!) continue;
        dist[v] = dist[u]! + w;
        prev[v] = u;
        open.add(v);
      }
    }
    if (!Number.isFinite(dist[to]!)) return null;
    const way: Xy[] = [];
    for (let k = to; k >= 0; k = prev[k]!) way.push(pts[k]!);
    return way.reverse();
  };
  // Each guide point within `maxM` of a drawn river moves onto it; between two such points the way runs along the
  // river, elsewhere straight (a river's upper course may be too small to be drawn). The line's two ends stay.
  const snap = line.map((p) => {
    const [k, d] = nearest(p);
    return d <= maxM ? k : -1;
  });
  if (snap.filter((k) => k >= 0).length < 2) return null;
  const last = line.length - 1;
  const at = (g: number): Xy => (g === 0 || g === last || snap[g]! < 0 ? line[g]! : pts[snap[g]!]!);
  const out: Xy[] = [at(0)];
  for (let g = 0; g < last; g++) {
    const [a, b] = [snap[g]!, snap[g + 1]!];
    const way = a >= 0 && b >= 0 && a !== b ? path(a, b) : null;
    if (way) out.push(...way.slice(g === 0 ? 0 : 1, g + 1 === last ? way.length : -1));
    out.push(at(g + 1));
  }
  return out;
}

/** The areas held (`held`, by area id, from world.ts) in stage metres. Lines that follow a river are snapped to `rivers` when it is given. */
export function placeRealms(file: RealmFile, borders: Borders, projection: Projection, held: Record<string, Held>, rivers?: RiverLines): PlacedArea[] {
  const byId = new Map(borders.lines.map((l) => [l.id, l]));
  const xy = (p: LonLat): Xy => forward(projection, p[0], p[1]);
  const lineXy = new Map<string, Xy[]>();
  const lineOf = (id: string): Xy[] => {
    if (!lineXy.has(id)) {
      const l = byId.get(id);
      if (!l) throw new Error(`no border line "${id}" in data/map/borders.json`);
      const pts = l.points.map(xy);
      const snapped = l.follows === "river" && rivers ? snapToRiver(pts, rivers) : null;
      lineXy.set(id, snapped ?? smoothLine(pts));
    }
    return lineXy.get(id)!;
  };
  /** Whether every area along this line has the same holder: a `split` line is no border then. */
  const oneHolder = (id: string) => new Set(file.areas.filter((a) => a.outline?.some((p) => "line" in p && p.line === id)).map((a) => held[a.id]?.holder)).size === 1;
  const out: PlacedArea[] = [];
  for (const a of file.areas) {
    const now = held[a.id];
    // Land of a holder without a colour of its own stays bare.
    if (!now || !file.sides[now.holder]) continue;
    const by = { area: a, side: now.holder, kind: now.kind };
    if (a.round) {
      const [lon, lat] = a.round.at;
      const dLat = a.round.km / 111.2;
      const dLon = dLat / Math.cos((lat * Math.PI) / 180);
      const ring = Array.from({ length: 48 }, (_, i) => xy([lon + dLon * Math.cos((i / 48) * 2 * Math.PI), lat + dLat * Math.sin((i / 48) * 2 * Math.PI)]));
      out.push({ ...by, ring, stretches: [{ points: [...ring, ring[0]!], edge: a.round.edge }] });
      continue;
    }
    const ring: Xy[] = [];
    const stretches: Stretch[] = [];
    for (const piece of a.outline ?? []) {
      if ("sea" in piece) ring.push(...smoothLine(piece.sea.map(xy), 2));
      else {
        const l = lineOf(piece.line);
        const pts = piece.reverse ? [...l].reverse() : l;
        ring.push(...pts);
        if (!(piece.split && oneHolder(piece.line))) stretches.push({ points: pts, edge: piece.edge });
      }
    }
    out.push({ ...by, ring, stretches });
  }
  return out;
}

/** What is wrong with a realm file against the border lines: unknown lines, sides, kinds, edges. Empty if nothing. */
export function realmProblems(file: RealmFile, borders: Borders): string[] {
  const out: string[] = [];
  const lines = new Set(borders.lines.map((l) => l.id));
  const ids = new Set<string>();
  for (const l of borders.lines) {
    if (l.why.length < 20) out.push(`border ${l.id}: say why it runs there`);
    if (l.points.length < 2) out.push(`border ${l.id}: needs two points`);
  }
  for (const a of file.areas) {
    if (ids.has(a.id)) out.push(`${a.id}: twice`);
    ids.add(a.id);
    if (a.begins) {
      if (!file.sides[a.begins.holder]) out.push(`${a.id}: side ${a.begins.holder} not in sides`);
      if (a.begins.kind && !["ruled", "allied"].includes(a.begins.kind)) out.push(`${a.id}: kind ${a.begins.kind}`);
      if (!a.begins.facts?.length && !a.begins.assume) out.push(`${a.id}: the beginning names its facts, or says in "assume" why it is shown so`);
    }
    if (a.why.length < 20) out.push(`${a.id}: say why the shape is drawn so`);
    if (!!a.round === !!a.outline) out.push(`${a.id}: an outline or a round, not both`);
    if (a.round && !EDGES.includes(a.round.edge)) out.push(`${a.id}: edge`);
    for (const p of a.outline ?? []) {
      if ("sea" in p) continue;
      if (!lines.has(p.line)) out.push(`${a.id}: no border line ${p.line}`);
      if (!EDGES.includes(p.edge)) out.push(`${a.id}: edge of ${p.line}`);
    }
  }
  return out;
}
