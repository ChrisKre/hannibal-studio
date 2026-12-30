/**
 * A route over the measured ground: the least-cost path for walkers between two recorded points, by Tobler's hiking
 * function on the stage's heights. It is a reconstruction (evidence grade `reconstructed`, short dashes), never a
 * source: it says where the ground makes walking easiest, not where anyone walked.
 *
 *   data/map/STAGE.routes.json     the choices: which routes, from where, over which derived saddle, with reasons
 *   data/map/STAGE.route.ID.json   what came out: the line, heights along it, the method, input and code hashes (in git)
 *
 * Single-threaded, fixed order, ties broken by cell number: the same heights give the same line.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Grid, mosaic, resample, type StageConfig } from "./build.ts";
import { simplify } from "./hydrology.ts";
import { forward } from "./projection.ts";
import { findInput, readInput, readProvenance } from "./provenance.ts";

/** Walking speed in km/h on a slope dz/dx (Tobler 1993): 6 on a gentle descent of 5 %, slower both ways from there. */
export const tobler = (slope: number) => 6 * Math.exp(-3.5 * Math.abs(slope + 0.05));

export interface CostRules {
  /** Lake cells of the water body mask: the ground beneath is unknown, so no route crosses them. */
  lakes: "impassable";
  /** Time on a river surface cell (the mask's value 3) is multiplied by this: fording is slow. */
  riverFactor: number;
}

/**
 * The quickest way, in hours, from cell `from` to cell `to` over a grid of heights, walking to any of the eight
 * neighbours. Returns the cells in order. Pure, so tests can run it on invented ground.
 */
export function leastCost(z: Float32Array, water: Uint8Array, w: number, h: number, cell: number, from: number, to: number, rules: CostRules): { cells: number[]; hours: number } {
  const n = w * h;
  const time = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  // A binary heap of cells, ordered by time, then by cell number so that ties always break the same way.
  const heap: number[] = [];
  const less = (a: number, b: number) => time[a]! < time[b]! || (time[a] === time[b] && a < b);
  const push = (c: number) => {
    heap.push(c);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!less(heap[i]!, heap[p]!)) break;
      [heap[i], heap[p]] = [heap[p]!, heap[i]!];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const [l, r] = [2 * i + 1, 2 * i + 2];
        let m = i;
        if (l < heap.length && less(heap[l]!, heap[m]!)) m = l;
        if (r < heap.length && less(heap[r]!, heap[m]!)) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m]!, heap[i]!];
        i = m;
      }
    }
    return top;
  };
  const steps = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;
  time[from] = 0;
  push(from);
  while (heap.length) {
    const c = pop();
    if (done[c]) continue;
    done[c] = 1;
    if (c === to) break;
    const [x, y] = [c % w, Math.floor(c / w)];
    for (const [dx, dy] of steps) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const d = ny * w + nx;
      if (done[d] || (rules.lakes === "impassable" && water[d] === 2)) continue;
      const run = cell * (dx && dy ? Math.SQRT2 : 1);
      let hours = run / 1000 / tobler((z[d]! - z[c]!) / run);
      if (water[d] === 3) hours *= rules.riverFactor;
      const t = time[c]! + hours;
      if (t < time[d]!) {
        time[d] = t;
        prev[d] = c;
        push(d);
      }
    }
  }
  if (!done[to]) throw new Error("no way found between the two points");
  const cells = [to];
  while (cells[cells.length - 1] !== from) cells.push(prev[cells[cells.length - 1]!]!);
  return { cells: cells.reverse(), hours: time[to]! };
}

/** Corner cutting (Chaikin), twice, carrying every value along (as build.ts smooths rivers). */
function smooth(points: number[][], times = 2): number[][] {
  let p = points;
  for (let t = 0; t < times && p.length > 2; t++) {
    const q: number[][] = [p[0]!];
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i]!, p[i + 1]!];
      q.push(a.map((v, k) => 0.75 * v + 0.25 * b[k]!), a.map((v, k) => 0.25 * v + 0.75 * b[k]!));
    }
    q.push(p[p.length - 1]!);
    p = q;
  }
  return p;
}

export interface RouteChoice {
  id: string;
  label: string;
  grade: "reconstructed";
  from: string;
  to: "saddle";
  box: { west: number; east: number; south: number; north: number; cell: number };
  rules: CostRules;
  /** Metres to either side where the ground is sampled to tell the higher side of the path from the lower. */
  sideM: number;
  why: string;
}

export interface RouteLine {
  /** x, y in stage metres, z in metres above sea, d in metres along the line. */
  points: [number, number, number, number][];
  /** For each point, the unit vector across the line towards the higher ground. */
  high: [number, number][];
  length: number;
}

type Pair = [number, number];
/** Metres along the line, either way, over which the higher side is decided. */
export const HIGH_WINDOW = 1000;

/** The line through the cells, smoothed and thinned, with heights, distances and the higher side at each point. */
export function lineOf(cells: number[], g: Grid, z: Float32Array, sideM: number): RouteLine {
  const raw = cells.map((c) => [g.x(c % g.w), g.y(Math.floor(c / g.w))]);
  const pts = simplify(smooth(raw), g.box.cell / 4);
  const heightAt = (x: number, y: number) => {
    const fi = Math.min(g.w - 1.001, Math.max(0, (x - g.box.west) / g.box.cell - 0.5));
    const fj = Math.min(g.h - 1.001, Math.max(0, (g.box.north - y) / g.box.cell - 0.5));
    const [i, j] = [Math.floor(fi), Math.floor(fj)];
    const [a, b] = [fi - i, fj - j];
    const k = j * g.w + i;
    return (z[k]! * (1 - a) + z[k + 1]! * a) * (1 - b) + (z[k + g.w]! * (1 - a) + z[k + g.w + 1]! * a) * b;
  };
  let d = 0;
  const points: RouteLine["points"] = [];
  const normals: Pair[] = [];
  const lean: number[] = [];
  const r1 = (v: number) => Math.round(v * 10) / 10;
  pts.forEach(([x, y], i) => {
    if (i) d += Math.hypot(x! - pts[i - 1]![0]!, y! - pts[i - 1]![1]!);
    const [ax, ay] = pts[Math.max(0, i - 1)]!;
    const [bx, by] = pts[Math.min(pts.length - 1, i + 1)]!;
    const len = Math.hypot(bx! - ax!, by! - ay!) || 1;
    // Left of the direction of travel.
    const [nx, ny] = [-(by! - ay!) / len, (bx! - ax!) / len];
    normals.push([nx, ny]);
    lean.push(heightAt(x! + nx * sideM, y! + ny * sideM) - heightAt(x! - nx * sideM, y! - ny * sideM));
    points.push([r1(x!), r1(y!), r1(heightAt(x!, y!)), r1(d)]);
  });
  // Which side is higher is decided over a stretch, not point by point, so that marks on "the heights" stay on one side.
  const high: RouteLine["high"] = points.map((p, i) => {
    let sum = 0;
    for (let k = 0; k < points.length; k++) if (Math.abs(points[k]![3] - p[3]) <= HIGH_WINDOW) sum += lean[k]!;
    const s = sum >= 0 ? 1 : -1;
    return [Math.round(s * normals[i]![0] * 1000) / 1000, Math.round(s * normals[i]![1] * 1000) / 1000];
  });
  return { points, high, length: Math.round(d) };
}

const sha = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");

export function buildRoutes(root: string, stage: string): string[] {
  const t0 = performance.now();
  const cfgText = readFileSync(join(root, "data", "map", `${stage}.json`), "utf8");
  const cfg = JSON.parse(cfgText) as StageConfig;
  const choicesFile = join(root, "data", "map", `${stage}.routes.json`);
  const choicesText = readFileSync(choicesFile, "utf8");
  const choices = JSON.parse(choicesText) as { routes: RouteChoice[] };
  const built = JSON.parse(readFileSync(join(root, "data", "map", `${stage}.build.json`), "utf8")) as { saddle: { found: { x: number; y: number; height: number } } };
  const prov = readProvenance(root);
  const out: string[] = [];
  for (const r of choices.routes) {
    const inputs: Record<string, string> = {};
    const start = findInput(prov, r.from);
    inputs[start.id] = start.sha256!;
    const xml = readInput(root, start).toString("utf8");
    const lat = Number(xml.match(/<node [^>]*\blat="([-\d.]+)"/)?.[1]);
    const lon = Number(xml.match(/<node [^>]*\blon="([-\d.]+)"/)?.[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error(`${start.id}: no position found`);
    // Only the tiles under the route's box.
    const tiles = cfg.tiles.filter((t) => t.startsWith("N45")).map((id) => {
      const dem = findInput(prov, `dem/${id}`);
      const wbm = findInput(prov, `wbm/${id}`);
      inputs[dem.id] = dem.sha256!;
      inputs[wbm.id] = wbm.sha256!;
      return { dem: readInput(root, dem), wbm: readInput(root, wbm) };
    });
    const g = new Grid(r.box);
    const { z, water } = resample(mosaic(tiles), g, cfg.projection);
    const cellAt = (x: number, y: number) => {
      const [i, j] = [Math.floor((x - r.box.west) / r.box.cell), Math.floor((r.box.north - y) / r.box.cell)];
      if (i < 0 || j < 0 || i >= g.w || j >= g.h) throw new Error(`${r.id}: ${x}, ${y} lies outside the route's box`);
      return j * g.w + i;
    };
    const [sx, sy] = forward(cfg.projection, lon, lat);
    const saddle = built.saddle.found;
    const way = leastCost(z, water, g.w, g.h, r.box.cell, cellAt(sx, sy), cellAt(saddle.x, saddle.y), r.rules);
    const line = lineOf(way.cells, g, z, r.sideM);
    const record = {
      id: r.id,
      label: r.label,
      grade: r.grade,
      method: `Least-cost path on ${r.box.cell} m cells (heights bilinear from GLO-30, as the stage), eight neighbours, time by Tobler's hiking function 6·exp(−3.5·|slope + 0.05|) km/h; lake cells impassable, river surface cells ×${r.rules.riverFactor}. From the recorded start to the derived saddle; smoothed (Chaikin twice) and thinned (${r.box.cell / 4} m). The higher side is the side whose ground ${r.sideM} m across the line is higher, summed over ${HIGH_WINDOW} m of line either way.`,
      start: { input: start.id, lon, lat, x: Math.round(sx), y: Math.round(sy) },
      end: { saddle: { x: saddle.x, y: saddle.y, height: saddle.height } },
      walkingHours: Math.round(way.hours * 100) / 100,
      choices: sha(choicesText),
      config: sha(cfgText),
      inputs,
      code: { "route.ts": sha(readFileSync(join(import.meta.dirname, "route.ts"))), "build.ts": sha(readFileSync(join(import.meta.dirname, "build.ts"))) },
      ...line,
    };
    const file = join(root, "data", "map", `${stage}.route.${r.id}.json`);
    writeFileSync(file, `${JSON.stringify(record)}\n`);
    out.push(`${r.id}: ${line.points.length} points, ${(line.length / 1000).toFixed(1)} km, ${record.walkingHours} h of walking by Tobler, in data/map/${stage}.route.${r.id}.json`);
  }
  out.push(`took ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  return out;
}
