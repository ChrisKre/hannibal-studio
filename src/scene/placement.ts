/**
 * Placement in words (#187, design page docs/design/scene-elements.md): the scene designer says where a thing is the
 * way a storyboard says it ("on the east bank at the crossing", "two km upstream, on the water, a line of six") and
 * the code turns it into stage metres. The designer never invents a coordinate; the owner corrects a place by its
 * words. Every point is checked against the ground: boats on water, counters on land.
 *
 * A placement (`place` on a cast entry, docs/content.md#cast-lists):
 *   at        an anchor: a named place of the scene or the stage ("crossing"), or "river:KM", KM up the stage's main
 *             river from the sea (`npm run map -- upriver`)
 *   side      "east-bank" | "west-bank" | "on-water": where, across the river from the anchor
 *   up_km     how far up (+) or down (-) the river from the anchor
 *   inland_m  how far from the water's edge, on a bank (300 m when left out)
 *   line      { n, along: "river" | "across", spacing_m }: n points in a line, centred on the place
 *   shift     { m: [east, north], why }: metres on top, only with a reason
 *
 * Pure: the ground is passed in (`Ground`), so the tests run on invented ground and the command on a built stage.
 */
import type { Pair } from "./model.ts";

export interface Placement {
  at: string;
  side?: "east-bank" | "west-bank" | "on-water";
  up_km?: number;
  inland_m?: number;
  line?: { n: number; along: "river" | "across"; spacing_m: number };
  shift?: { m: Pair; why: string };
}
/** What the code knows of the ground: named places, the main river from the sea upward, and where water is. */
export interface Ground {
  named: Record<string, Pair>;
  /** The main river as points from the mouth upward, with metres from the mouth. */
  stem: { x: number; y: number; from: number }[];
  water: (x: number, y: number) => boolean;
  /** The step for walking off the water, about one cell. */
  cell: number;
}
export interface Placed {
  points: Pair[];
  /** How each word was read, for the overlay and the owner. */
  steps: string[];
}

const SIDES = ["east-bank", "west-bank", "on-water"];

/** The point `metres` up the stem from its mouth, and which way is upstream there. */
function along(stem: Ground["stem"], metres: number): { p: Pair; up: Pair } {
  const top = stem[stem.length - 1]!.from;
  if (metres < 0 || metres > top) throw new Error(`the river drawn on this stage is ${(top / 1000).toFixed(1)} km long; ${(metres / 1000).toFixed(1)} km lies beyond it`);
  let i = 1;
  while (i < stem.length - 1 && stem[i]!.from < metres) i++;
  const [a, b] = [stem[i - 1]!, stem[i]!];
  const k = b.from > a.from ? (metres - a.from) / (b.from - a.from) : 0;
  // The direction over a few hundred metres, so one kink of the line does not turn the banks round.
  const lo = Math.max(0, metres - 400), hi = Math.min(top, metres + 400);
  const at = (m: number): Pair => {
    let j = 1;
    while (j < stem.length - 1 && stem[j]!.from < m) j++;
    const [c, d] = [stem[j - 1]!, stem[j]!];
    const q = d.from > c.from ? (m - c.from) / (d.from - c.from) : 0;
    return [c.x + (d.x - c.x) * q, c.y + (d.y - c.y) * q];
  };
  const [p0, p1] = [at(lo), at(hi)];
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
  return { p: [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k], up: [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len] };
}
/** Metres from the mouth of the stem point nearest to a place. */
function nearestFrom(stem: Ground["stem"], [x, y]: Pair): { from: number; off: number } {
  let best = { from: 0, off: Infinity };
  for (let i = 1; i < stem.length; i++) {
    const [a, b] = [stem[i - 1]!, stem[i]!];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
    const off = Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t));
    if (off < best.off) best = { from: a.from + (b.from - a.from) * t, off };
  }
  return best;
}

/** Turns a placement into stage metres, step by step, or says which word it cannot read. */
export function resolvePlacement(g: Ground, pl: Placement): Placed {
  const steps: string[] = [];
  let from: number | undefined;
  let p: Pair;
  const river = /^river:(-?\d+(?:\.\d+)?)$/.exec(pl.at);
  if (river) {
    from = Number(river[1]) * 1000;
    p = along(g.stem, from).p;
    steps.push(`${pl.at}: ${river[1]} km up the drawn river from the sea`);
  } else if (g.named[pl.at]) {
    p = [...g.named[pl.at]!] as Pair;
    steps.push(`${pl.at}: a named place`);
  } else throw new Error(`no anchor "${pl.at}": name a place of the scene or the stage (${Object.keys(g.named).join(", ") || "none"}), or river:KM`);
  if (pl.side !== undefined && !SIDES.includes(pl.side)) throw new Error(`no side "${pl.side}" (${SIDES.join(", ")})`);
  let up: Pair = [0, 1];
  if (pl.up_km !== undefined || pl.side || pl.line?.along === "river" || pl.line?.along === "across") {
    if (!g.stem.length) throw new Error("this stage has no river to place by");
    if (from === undefined) {
      const n = nearestFrom(g.stem, p);
      from = n.from;
      steps.push(`nearest the river ${(from / 1000).toFixed(1)} km from the sea (${Math.round(n.off)} m off the line)`);
    }
    if (pl.up_km) {
      from += pl.up_km * 1000;
      steps.push(`${Math.abs(pl.up_km)} km ${pl.up_km > 0 ? "upstream" : "downstream"}`);
    }
    const a = along(g.stem, from);
    up = a.up;
    if (pl.side || pl.up_km) p = a.p;
  }
  // Across the river: the normal that points east (or west).
  const east: Pair = up[1] >= 0 ? [up[1], -up[0]] : [-up[1], up[0]];
  const across: Pair = east[0] >= 0 ? east : [-east[0], -east[1]];
  const walkOff = (q: Pair, dir: Pair): Pair => {
    let [x, y] = q;
    for (let d = 0; d < 5000 && g.water(x, y); d += g.cell / 2) [x, y] = [q[0] + dir[0] * d, q[1] + dir[1] * d];
    if (g.water(x, y)) throw new Error("no bank within 5 km of the river here");
    return [x, y];
  };
  const toWater = (q: Pair): Pair => {
    if (g.water(...q)) return q;
    for (let d = g.cell / 2; d < 3000; d += g.cell / 2)
      for (const s of [1, -1]) {
        const r: Pair = [q[0] + across[0] * d * s, q[1] + across[1] * d * s];
        if (g.water(...r)) return r;
      }
    throw new Error("no water within 3 km across the river here");
  };
  if (pl.side === "on-water") {
    p = toWater(p);
    steps.push("on the water");
  } else if (pl.side) {
    const dir: Pair = pl.side === "east-bank" ? across : [-across[0], -across[1]];
    const edge = walkOff(toWater(p), dir);
    const inland = pl.inland_m ?? 300;
    p = [edge[0] + dir[0] * inland, edge[1] + dir[1] * inland];
    steps.push(`${pl.side.replace("-", " ")}, ${inland} m from the water`);
  }
  if (pl.shift) {
    if (!pl.shift.why?.trim()) throw new Error("a shift in metres needs a reason (`why`)");
    p = [p[0] + pl.shift.m[0], p[1] + pl.shift.m[1]];
    steps.push(`shifted ${pl.shift.m[0]} m east, ${pl.shift.m[1]} m north: ${pl.shift.why}`);
  }
  let points: Pair[] = [p];
  if (pl.line && pl.line.n > 1) {
    const dir = pl.line.along === "across" ? across : up;
    const { n, spacing_m } = pl.line;
    points = Array.from({ length: n }, (_, i) => [p[0] + dir[0] * spacing_m * (i - (n - 1) / 2), p[1] + dir[1] * spacing_m * (i - (n - 1) / 2)] as Pair);
    steps.push(`a line of ${n}, ${spacing_m} m apart, ${pl.line.along === "across" ? "across" : "along"} the river`);
  }
  return { points: points.map(([x, y]) => [Math.round(x), Math.round(y)] as Pair), steps };
}

/** Which ground an element stands on: water for what floats or swims, land for troops, camps and fires. */
export const GROUND_OF: Record<string, "water" | "land"> = {
  boat: "water", ship: "water", raft: "water", horse: "water",
  "counter.foot": "land", "counter.horse": "land", "counter.column": "land", "counter.hero": "land", camp: "land", fire: "land", elephant: "land",
};
/** What is wrong with where things stand: a boat on land, a counter in the river, two things on one spot. */
export function groundProblems(g: Ground, element: string, points: Pair[], doing: string[] = []): string[] {
  const out: string[] = [];
  const want = GROUND_OF[element];
  // A thing that crosses is shown where it starts; a counter crossing in a boat may stand on water.
  const crossing = doing.some((v) => ["cross", "swim", "shuttle", "land"].includes(v));
  for (const [i, p] of points.entries()) {
    const wet = g.water(...p);
    if (want === "water" && !wet) out.push(`point ${i + 1} (${p.join(", ")}) is on land, but a ${element} floats`);
    if (want === "land" && wet && !crossing) out.push(`point ${i + 1} (${p.join(", ")}) is in the water, but a ${element} stands on land`);
  }
  return out;
}

// ---- On a built stage --------------------------------------------------------------------------------------------

/** The ground of a built stage (data/cache/map/STAGE): water from the relief's flags (lake, river surface, sea), the
 * main river from the build's lines, and the named places given (the scene's and the stage's). */
export async function stageGround(root: string, stage: string, named: Record<string, Pair>): Promise<Ground> {
  const { existsSync, readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { mainStem } = await import("../map/upriver.ts");
  const dir = join(root, "data", "cache", "map", stage);
  if (!existsSync(join(dir, "stage.json"))) throw new Error(`stage ${stage} is not built. Run: npm run map -- build ${stage}`);
  const s = JSON.parse(readFileSync(join(dir, "stage.json"), "utf8")) as { width: number; height: number; box: { west: number; north: number; cell: number } };
  const relief = readFileSync(join(dir, "relief.bin"));
  const water = (x: number, y: number) => {
    const c = Math.floor((x - s.box.west) / s.box.cell), r = Math.floor((s.box.north - y) / s.box.cell);
    if (c < 0 || r < 0 || c >= s.width || r >= s.height) return false;
    return (relief[(r * s.width + c) * 4 + 2]! & 7) !== 0;
  };
  const rivers = existsSync(join(dir, "rivers.json")) ? JSON.parse(readFileSync(join(dir, "rivers.json"), "utf8")) : { lines: [] };
  const stem = rivers.lines.length ? mainStem(rivers).map((p) => ({ x: p.x, y: p.y, from: p.from })) : [];
  return { named, stem, water, cell: s.box.cell };
}

/** `place BRIEF`: every cast entry with a placement, resolved on its stage, with what the ground says. */
export async function placeCommand(root: string, args: string[]): Promise<number> {
  const [id] = args;
  if (!id) {
    console.error("Usage: npm run place -- BRIEF   (content/briefs/BRIEF.json)");
    return 1;
  }
  const { readFileSync, existsSync } = await import("node:fs");
  const { join } = await import("node:path");
  const f = join(root, "content", "briefs", `${id}.json`);
  if (!existsSync(f)) {
    console.error(`no brief ${id}`);
    return 1;
  }
  const brief = JSON.parse(readFileSync(f, "utf8")) as { scene?: string; beats: { id: string; stage: string; cast?: { id: string; element: string; do: string[]; where: string; place?: Placement }[] }[] };
  const scene = brief.scene ? (JSON.parse(readFileSync(join(root, "content", "scenes", `${brief.scene}.json`), "utf8")) as { places?: Record<string, { at: Pair }> }) : {};
  const named = Object.fromEntries(Object.entries(scene.places ?? {}).map(([k, v]) => [k, v.at]));
  const grounds: Record<string, Ground> = {};
  let bad = 0, placed = 0, words = 0;
  for (const b of brief.beats)
    for (const c of b.cast ?? []) {
      if (!c.place) {
        words++;
        continue;
      }
      const g = (grounds[b.stage] ??= await stageGround(root, b.stage, named));
      try {
        const r = resolvePlacement(g, c.place);
        const problems = groundProblems(g, c.element, r.points, c.do);
        placed++;
        bad += problems.length ? 1 : 0;
        console.log(`${b.id}/${c.id} (${c.element}): ${r.points.map((p) => p.join(",")).join("  ")}\n  ${r.steps.join("; ")}${problems.map((p) => `\n  ! ${p}`).join("")}`);
      } catch (e) {
        bad++;
        console.log(`${b.id}/${c.id} (${c.element}): cannot place: ${(e as Error).message}`);
      }
    }
  console.log(`\n${placed} placed, ${bad} with a problem, ${words} still placed in words only ("where").`);
  return bad ? 1 : 0;
}
