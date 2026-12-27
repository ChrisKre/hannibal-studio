/**
 * Places along a stage's largest river, measured up the drawn line from where it reaches the sea:
 * `npm run map -- upriver STAGE KM…`. For reckoning a place that a source gives only as a distance from the sea.
 *
 * The line is the one the build drew: where water would run over today's surface (docs/features/map-and-terrain/formats.md). A distance along it
 * is a distance along today's river, not along the river of 218 BC.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inverse, type Projection } from "./projection.ts";

export interface RiverLines {
  lines: { points: [number, number][]; km2: number[] }[];
}

/**
 * The largest river from its mouth upstream, as one line of points with the metres from the mouth at each. The build
 * draws no river across a lake of the water body mask (a dammed reach counts as one), so the drawn river comes in
 * pieces; a gap of up to `join_m` is bridged in a straight line.
 */
export function mainStem(r: RiverLines, join_m = 2500): { x: number; y: number; km2: number; from: number }[] {
  // Each line as drawn downstream: the land above grows along it.
  const lines = r.lines.map((l) => (l.km2[0]! <= l.km2[l.km2.length - 1]! ? l : { points: [...l.points].reverse(), km2: [...l.km2].reverse() }));
  let cur = lines.reduce((a, b) => (b.km2[b.km2.length - 1]! > a.km2[a.km2.length - 1]! ? b : a));
  const used = new Set([cur]);
  const out: { x: number; y: number; km2: number; from: number }[] = [];
  let from = 0;
  for (;;) {
    for (let i = cur.points.length - 1; i >= 0; i--) {
      const [x, y] = cur.points[i]!;
      const last = out[out.length - 1];
      if (last) from += Math.hypot(x - last.x, y - last.y);
      out.push({ x, y, km2: cur.km2[i]!, from });
    }
    // Upstream of this line's head: among the lines that end near it, the one with the most land above. A tributary's
    // last vertex is the confluence and carries the main river's land, so a line is judged one vertex before its end.
    const [hx, hy] = cur.points[0]!;
    const own = (l: (typeof lines)[number]) => l.km2[Math.max(0, l.km2.length - 2)]!;
    let next: (typeof lines)[number] | undefined;
    for (const l of lines) {
      if (used.has(l)) continue;
      const [ex, ey] = l.points[l.points.length - 1]!;
      if (Math.hypot(ex - hx, ey - hy) > join_m) continue;
      if (!next || own(l) > own(next)) next = l;
    }
    if (!next) return out;
    used.add(next);
    cur = next;
  }
}

/** The point `metres` up the stem from its mouth. */
export function pointAt(stem: ReturnType<typeof mainStem>, metres: number): { x: number; y: number; km2: number } {
  if (metres < 0 || metres > stem[stem.length - 1]!.from) throw new Error(`the drawn river is ${(stem[stem.length - 1]!.from / 1000).toFixed(1)} km long; ${metres / 1000} km lies beyond it`);
  let i = 1;
  while (stem[i]!.from < metres) i++;
  const [a, b] = [stem[i - 1]!, stem[i]!];
  const k = b.from > a.from ? (metres - a.from) / (b.from - a.from) : 0;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, km2: a.km2 };
}

export function upriverLines(root: string, stage: string, kms: number[]): string[] {
  const dir = join(root, "data", "cache", "map", stage);
  const rivers = JSON.parse(readFileSync(join(dir, "rivers.json"), "utf8")) as RiverLines;
  const p = (JSON.parse(readFileSync(join(dir, "stage.json"), "utf8")) as { projection: Projection }).projection;
  const stem = mainStem(rivers);
  const mouth = stem[0]!;
  const [mlon, mlat] = inverse(p, mouth.x, mouth.y);
  const out = [`${stage}: the largest river reaches the sea at x ${Math.round(mouth.x)}, y ${Math.round(mouth.y)} (${mlon.toFixed(4)} E, ${mlat.toFixed(4)} N) with ${Math.round(mouth.km2)} km² above it; drawn for ${(stem[stem.length - 1]!.from / 1000).toFixed(1)} km`];
  for (const km of kms) {
    const q = pointAt(stem, km * 1000);
    const [lon, lat] = inverse(p, q.x, q.y);
    out.push(`${km} km up the river: x ${Math.round(q.x)}, y ${Math.round(q.y)} (${lon.toFixed(4)} E, ${lat.toFixed(4)} N), ${Math.round(q.km2)} km² above`);
  }
  return out;
}
