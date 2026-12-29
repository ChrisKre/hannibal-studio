/**
 * Placement in words (#187, design page docs/features/storyboard-and-elements/README.md): the scene designer says where a thing is the
 * way a storyboard says it ("on the east bank at the crossing", "two km upstream, on the water, a line of six") and
 * the code turns it into stage metres. The designer never invents a coordinate; the owner corrects a place by its
 * words. Every point is checked against the ground: boats on water, counters on land.
 *
 * A placement (`place` on a cast entry, docs/features/storyboard-and-elements/formats.md#cast-lists):
 *   at        an anchor: a named place of the scene or the stage ("crossing"), or "river:KM", KM up the stage's main
 *             river from the sea (`npm run map -- upriver`)
 *   side      "east-bank" | "west-bank" | "on-water": where, across the river from the anchor; "at-sea": out on
 *             the open sea nearest the anchor, `inland_m` beyond the shore (1000 m when left out)
 *   up_km     how far up (+) or down (-) the river from the anchor
 *   inland_m  how far from the water's edge, on a bank (300 m when left out)
 *   line      { n, along: "river" | "across", spacing_m }: n points in a line, centred on the place
 *   shift     { m: [east, north], why }: metres on top, only with a reason
 *
 * Pure: the ground is passed in (`Ground`), so the tests run on invented ground and the command on a built stage.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { mainStem } from "../map/upriver.ts";
import { held, TILT } from "./block-ground.ts";
import { loadScene } from "./command.ts";
import { momentOf, type Pair, type View } from "./model.ts";
import { GROUP_KITS, KIT_ELEMENTS } from "../kits/index.ts";

export interface Placement {
  at: string;
  side?: "east-bank" | "west-bank" | "on-water" | "at-sea";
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
  /** The open sea, joined to the edge of the stage (for "at-sea"). */
  sea?: (x: number, y: number) => boolean;
  /** The step for walking off the water, about one cell. */
  cell: number;
}
export interface Placed {
  points: Pair[];
  /** How each word was read, for the overlay and the owner. */
  steps: string[];
}

const SIDES = ["east-bank", "west-bank", "on-water", "at-sea"];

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
  if (pl.side === "at-sea") {
    // The nearest open water with sea all round for `inland_m` (1000 m when left out): a fleet off a coast, clear of
    // spits, islands and the shore itself.
    const sea = g.sea ?? g.water;
    const off = pl.inland_m ?? 1000;
    const clear = (q: Pair) => sea(...q) && Array.from({ length: 16 }, (_, k) => k).every((k) => {
      const a = (k / 16) * 2 * Math.PI;
      return [0.5, 1].every((f) => sea(q[0] + Math.cos(a) * off * f, q[1] + Math.sin(a) * off * f));
    });
    let hit: Pair | undefined;
    for (let r = 0; r <= 40000 && !hit; r += Math.max(g.cell * 2, 200))
      for (let k = 0; k < 96 && !hit; k++) {
        const q: Pair = [p[0] + Math.cos((k / 96) * 2 * Math.PI) * r, p[1] + Math.sin((k / 96) * 2 * Math.PI) * r];
        if (clear(q)) hit = q;
      }
    if (!hit) throw new Error(`no open sea with ${off} m of water all round within 40 km of the anchor`);
    const len = Math.hypot(hit[0] - p[0], hit[1] - p[1]) || 1;
    const out: Pair = [(hit[0] - p[0]) / len, (hit[1] - p[1]) / len];
    p = hit;
    steps.push(`at sea, the nearest open water with ${off} m of sea all round (${(len / 1000).toFixed(1)} km from the anchor)`);
    up = [-out[1], out[0]];
  } else if (pl.up_km !== undefined || pl.side || pl.line?.along === "river" || pl.line?.along === "across") {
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
  if (pl.side === "at-sea") {
    // placed above
  } else if (pl.side === "on-water") {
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
    const dir = pl.side === "at-sea" ? (pl.line.along === "across" ? [-up[1], up[0]] as Pair : up) : pl.line.along === "across" ? across : up;
    const { n, spacing_m } = pl.line;
    points = Array.from({ length: n }, (_, i) => [p[0] + dir[0] * spacing_m * (i - (n - 1) / 2), p[1] + dir[1] * spacing_m * (i - (n - 1) / 2)] as Pair);
    steps.push(`a line of ${n}, ${spacing_m} m apart, ${pl.side === "at-sea" ? (pl.line.along === "across" ? "out from" : "along") + " the shore" : (pl.line.along === "across" ? "across" : "along") + " the river"}`);
  }
  return { points: points.map(([x, y]) => [Math.round(x), Math.round(y)] as Pair), steps };
}

/** Which ground an element stands on: water for what floats or swims, land for troops, camps and fires. */
export const GROUND_OF: Record<string, "water" | "land"> = {
  boat: "water", ship: "water", raft: "water", horse: "water",
  "counter.foot": "land", "counter.horse": "land", "counter.column": "land", "counter.hero": "land", elephant: "land",
  ...Object.fromEntries(GROUP_KITS.flatMap((k) => k.elements.map((e) => [e.id, "land" as const]))),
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

/** The ground of a built stage (data/cache/map/STAGE): water from the relief's flags (1 lake, 2 river surface, 4 sea),
 * the main river from the build's lines, and the named places given (the scene's and the stage's). */
export function stageGround(root: string, stage: string, named: Record<string, Pair>): Ground {
  const dir = join(root, "data", "cache", "map", stage);
  if (!existsSync(join(dir, "stage.json"))) throw new Error(`stage ${stage} is not built. Run: npm run map -- build ${stage}`);
  const s = JSON.parse(readFileSync(join(dir, "stage.json"), "utf8")) as { width: number; height: number; box: { west: number; north: number; cell: number } };
  const relief = readFileSync(join(dir, "relief.bin"));
  const flag = (x: number, y: number) => {
    const c = Math.floor((x - s.box.west) / s.box.cell), r = Math.floor((s.box.north - y) / s.box.cell);
    if (c < 0 || r < 0 || c >= s.width || r >= s.height) return 0;
    return relief[(r * s.width + c) * 4 + 2]!;
  };
  const rivers = existsSync(join(dir, "rivers.json")) ? JSON.parse(readFileSync(join(dir, "rivers.json"), "utf8")) : { lines: [] };
  const stem = rivers.lines.length ? mainStem(rivers).map((p) => ({ x: p.x, y: p.y, from: p.from })) : [];
  // The open sea: sea cells joined to the stage's edge, so a lagoon behind a spit does not count. Filled once, lazily.
  let open: Uint8Array | undefined;
  const openSea = () => {
    const [W, H] = [s.width, s.height];
    const o = new Uint8Array(W * H);
    const stack: number[] = [];
    const push = (i: number) => {
      if (!o[i] && relief[i * 4 + 2]! & 4) {
        o[i] = 1;
        stack.push(i);
      }
    };
    for (let c = 0; c < W; c++) [push(c), push((H - 1) * W + c)];
    for (let r = 0; r < H; r++) [push(r * W), push(r * W + W - 1)];
    while (stack.length) {
      const i = stack.pop()!;
      const [r, c] = [Math.floor(i / W), i % W];
      if (c > 0) push(i - 1);
      if (c < W - 1) push(i + 1);
      if (r > 0) push(i - W);
      if (r < H - 1) push(i + W);
    }
    return o;
  };
  const sea = (x: number, y: number) => {
    const c = Math.floor((x - s.box.west) / s.box.cell), r = Math.floor((s.box.north - y) / s.box.cell);
    if (c < 0 || r < 0 || c >= s.width || r >= s.height) return false;
    return (open ??= openSea())[r * s.width + c] === 1;
  };
  return { named, stem, water: (x, y) => (flag(x, y) & 7) !== 0, sea, cell: s.box.cell };
}

/**
 * The camera of a still in blocks: slanted, and kept inside the stage as the renderer keeps it (`held`). Positions
 * reckoned with it are on level ground; a hill lifts what stands on it up the picture.
 */
export function stillView(root: string, stage: string, v: View): View & { lean: number } {
  const lean = 1 / Math.sin(TILT);
  const file = join(root, "data", "cache", "map", stage, "stage.json");
  if (!existsSync(file)) return { x: v.x, y: v.y, mpu: v.mpu, lean };
  const s = JSON.parse(readFileSync(file, "utf8")) as { width: number; height: number; box: { west: number; north: number; cell: number } };
  const { x, y, mpu } = held({ west: s.box.west, north: s.box.north, cell: s.box.cell, w: s.width, h: s.height }, v, 1280, 720);
  return { x, y, mpu, lean };
}

/** One cast entry placed: its points, how its words were read, where it falls in the card's picture, what is wrong. */
export interface PlacedEntry {
  id: string;
  element: string;
  points: Pair[];
  steps: string[];
  /** The points in the card's still, 0,0 top left to 1,1 bottom right. */
  frac: Pair[];
  problems: string[];
}
type BriefLike = { scene?: string; beats: { id: string; stage: string; scene?: string; still?: number; cast?: { id: string; element: string; do: string[]; place?: Placement }[] }[] };

/** Size in layout units of what stands on the map, for the overlap check: a counter is about 19 units wide. */
const FOOTPRINT = 14;

/**
 * Every placement of a brief resolved on its stage and seen through the camera of its scene at the card's second:
 * the ground (boats on water, counters on land), the picture (inside it) and each other (no two entries on one spot).
 */
export function placeBrief(root: string, brief: BriefLike): { beat: string; view?: View; entries: PlacedEntry[]; unplaced: string[] }[] {
  // A card may draw its still from another scene than the brief's (a beat told on another stage, v8).
  const scenes: Record<string, ReturnType<typeof loadScene>> = {};
  const sceneOf = (id: string | undefined) => (id ? (scenes[id] ??= loadScene(root, id)) : undefined);
  const grounds: Record<string, Ground> = {};
  return brief.beats.map((b) => {
    const scene = sceneOf(b.scene ?? brief.scene);
    const named = scene?.named ?? {};
    const view = scene && b.still !== undefined ? stillView(root, scene.file.stage, momentOf(scene, b.still).view) : undefined;
    const entries: PlacedEntry[] = [];
    const unplaced: string[] = [];
    for (const c of b.cast ?? []) {
      if (!c.place) {
        unplaced.push(c.id);
        continue;
      }
      const g = (grounds[`${b.stage}|${b.scene ?? brief.scene}`] ??= stageGround(root, b.stage, named));
      try {
        const r = resolvePlacement(g, c.place);
        const frac = view ? r.points.map(([x, y]) => [Math.round(((x - view.x) / view.mpu / 1280 + 0.5) * 1000) / 1000, Math.round(((view.y - y) / view.mpu / view.lean / 720 + 0.5) * 1000) / 1000] as Pair) : [];
        const problems = groundProblems(g, c.element, r.points, c.do);
        if (view && frac.some(([fx, fy]) => fx < 0 || fx > 1 || fy < 0 || fy > 1)) problems.push(`outside the picture at ${b.still} s (${frac.filter(([fx, fy]) => fx < 0 || fx > 1 || fy < 0 || fy > 1).length} of ${frac.length} points)`);
        entries.push({ id: c.id, element: c.element, points: r.points, steps: r.steps, frac, problems });
      } catch (e) {
        entries.push({ id: c.id, element: c.element, points: [], steps: [], frac: [], problems: [`cannot place: ${(e as Error).message}`] });
      }
    }
    // Two entries on one spot: closer than a counter's footprint at this camera. Smoke, flashes and fire mark a
    // place on purpose, so they may sit on what they mark.
    if (view) {
      const solid = entries.filter((e) => !KIT_ELEMENTS.some((k) => k.id === e.element));
      for (let i = 0; i < solid.length; i++)
        for (let j = i + 1; j < solid.length; j++) {
          const d = Math.min(...solid[i]!.points.flatMap((p) => solid[j]!.points.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
          if (d < FOOTPRINT * view.mpu) solid[i]!.problems.push(`overlaps ${solid[j]!.id} (${Math.round(d)} m apart; at this camera they need ${Math.round(FOOTPRINT * view.mpu)} m)`);
        }
    }
    return { beat: b.id, view, entries, unplaced };
  });
}

/** `place BRIEF`: every cast entry with a placement, resolved on its stage, with what the ground, the picture and the
 * other entries say. Exits 1 when anything is wrong. */
export function placeCommand(root: string, args: string[]): number {
  const [id] = args;
  const f = id ? join(root, "content", "briefs", `${id}.json`) : "";
  if (!id || !existsSync(f)) {
    console.error(id ? `no brief ${id}` : "Usage: npm run place -- BRIEF   (content/briefs/BRIEF.json)");
    return 1;
  }
  let bad = 0, placed = 0, words = 0;
  for (const b of placeBrief(root, JSON.parse(readFileSync(f, "utf8")) as BriefLike)) {
    words += b.unplaced.length;
    for (const e of b.entries) {
      placed++;
      bad += e.problems.length ? 1 : 0;
      console.log(`${b.beat}/${e.id} (${e.element}): ${e.points.map((p) => p.join(",")).join("  ")}\n  ${e.steps.join("; ")}${e.problems.map((p) => `\n  ! ${p}`).join("")}`);
    }
  }
  console.log(`\n${placed} placed, ${bad} with a problem, ${words} still placed in words only ("where").`);
  return bad ? 1 : 0;
}
