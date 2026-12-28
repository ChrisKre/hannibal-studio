/**
 * Ships on water, troops on land, along the whole film (the owner's ask, 8 Dec 2026): every mark of a scene is followed
 * ten times a second and the ground under its centre is looked up on the built stage. Water is sea and lake cells
 * (relief flags 4 and 1); a river as a smoothed line whose width follows the camera; and close up, on a stage of cells of
 * 30 m or less, the river cells (flag 2), which are what the picture shows as the river. The line's width is the check's
 * own measure, not read from the picture. A float (boat, ship, raft, swimming horse) whose centre is on land fails;
 * so does a counter, camp, fire or elephant on water, unless its group says it is afloat then (`afloat`, with why).
 * The blocks of a battle stand on land too, off rock steeper than 45 degrees, and wade a brook only to cross it (#525).
 * Only what can be seen counts: marks inside the picture, while the scene is on screen (`on_screen`).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { smooth, smoothLines } from "../web/ground-shapes.ts";
import { fighters } from "./battle.ts";
import { GROUND_OF } from "./placement.ts";
import { type Moment, momentOf, type Pair, type Scene, timeOf } from "./model.ts";

/** How often the film is sampled, seconds. */
export const STEP = 0.1;
/** Seconds a block that lands may still be over the water. */
const ASHORE = 6;
/** Seconds a block may stand in a brook the river cells do not hold: long enough to cross it, not to march in it. */
const WADING = 8;
/** Seconds a block may be on steep rock: a march over a ledge, not a stand on it. */
const LEDGE = 1.5;
/** Metres each way over which the ground's steepness is taken, and the rise over run from which it is rock no unit stands on. */
const [AROUND, STEEP] = [25, 1];
/** The film's layout: 720 units on the short side, 1280 on the long. */
const [UW, UH] = [1280, 720];

/** The coarsest stage cell whose river cells are the river: on coarser ones a river a few cells wide wobbles. */
const BANKS_MAX_CELL = 30;
/** How far the river cells count instead of the line: 0 at 70 m a unit and beyond, 1 at 40 m and closer. */
export const banksIn = (mpu: number) => smooth((70 - mpu) / 30);
/** A river line's width in layout units: thin at the threshold, growing with the logarithm of the land above. */
const riverWidth = (km2: number, min: number, mpu: number) => (0.45 + 0.42 * Math.log2(Math.max(1, km2 / min))) * Math.min(2.2, Math.max(1, Math.sqrt(70 / mpu)));

/** The ground of a built stage, as the check sees it. */
export interface DrawnGround {
  cell: number;
  /** A sea or lake cell (flags 4, 1): water at every camera. */
  wet: (x: number, y: number) => boolean;
  /** A river cell (flag 2): water close up, on a fine stage. */
  riverCell: (x: number, y: number) => boolean;
  banks: boolean;
  /** Distance in metres to the nearest river line, and that line's drainage there (km²). */
  river: (x: number, y: number, within: number) => { d: number; km2: number } | null;
  km2Min: number;
  /** Rise over run of the ground round a place. */
  slope: (x: number, y: number) => number;
  /** The stage keeps its heights finer than whole bytes (#408). */
  fine: boolean;
}

/** Reads a built stage's water: its relief flags and its river lines, the lines bucketed by 2 km for a quick lookup. */
export function drawnGround(root: string, stage: string): DrawnGround {
  const dir = join(root, "data", "cache", "map", stage);
  if (!existsSync(join(dir, "stage.json"))) throw new Error(`stage ${stage} is not built. Run: npm run map -- build ${stage}`);
  const s = JSON.parse(readFileSync(join(dir, "stage.json"), "utf8")) as { width: number; height: number; relief?: { top: number; fine?: boolean }; box: { west: number; north: number; cell: number } };
  const relief = readFileSync(join(dir, "relief.bin"));
  const flag = (x: number, y: number) => {
    const c = Math.floor((x - s.box.west) / s.box.cell), r = Math.floor((s.box.north - y) / s.box.cell);
    if (c < 0 || r < 0 || c >= s.width || r >= s.height) return 0;
    return relief[(r * s.width + c) * 4 + 2]!;
  };
  const height = (x: number, y: number) => {
    const c = Math.max(0, Math.min(s.width - 1, Math.floor((x - s.box.west) / s.box.cell))), r = Math.max(0, Math.min(s.height - 1, Math.floor((s.box.north - y) / s.box.cell)));
    const o = (r * s.width + c) * 4;
    return ((relief[o + 1]! + (s.relief?.fine ? relief[o + 3]! / 250 - 0.5 : 0)) / 255) ** 2 * (s.relief?.top ?? 0);
  };
  const slope = (x: number, y: number) => Math.hypot(height(x + AROUND, y) - height(x - AROUND, y), height(x, y + AROUND) - height(x, y - AROUND)) / (2 * AROUND);
  const rivers = existsSync(join(dir, "rivers.json"))
    ? (JSON.parse(readFileSync(join(dir, "rivers.json"), "utf8")) as { km2Min: number; lines: { points: number[][]; km2: number[] }[] })
    : { km2Min: 1, lines: [] };
  const B = 2000;
  const buckets = new Map<string, [number, number, number, number, number][]>();
  // The lines simplified and rounded (smoothLines), each point with its drainage.
  for (const l of rivers.lines.length ? smoothLines(rivers as never) : [])
    for (let i = 0; i + 1 < l.length; i++) {
      const [a, b] = [l[i]!, l[i + 1]!];
      const seg: [number, number, number, number, number] = [a[0]!, a[1]!, b[0]!, b[1]!, (a[2]! + b[2]!) / 2];
      for (let bx = Math.floor(Math.min(a[0]!, b[0]!) / B); bx <= Math.floor(Math.max(a[0]!, b[0]!) / B); bx++)
        for (let by = Math.floor(Math.min(a[1]!, b[1]!) / B); by <= Math.floor(Math.max(a[1]!, b[1]!) / B); by++) {
          const k = `${bx},${by}`;
          (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(seg);
        }
    }
  const river = (x: number, y: number, within: number) => {
    let best: { d: number; km2: number } | null = null;
    const n = Math.ceil(within / B);
    for (let bx = Math.floor(x / B) - n; bx <= Math.floor(x / B) + n; bx++)
      for (let by = Math.floor(y / B) - n; by <= Math.floor(y / B) + n; by++)
        for (const [ax, ay, cx, cy, km2] of buckets.get(`${bx},${by}`) ?? []) {
          const [dx, dy] = [cx - ax, cy - ay];
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
          const d = Math.hypot(x - (ax + u * dx), y - (ay + u * dy));
          if (d <= within && (!best || d < best.d)) best = { d, km2 };
        }
    return best;
  };
  return { cell: s.box.cell, wet: (x, y) => (flag(x, y) & 5) !== 0, riverCell: (x, y) => (flag(x, y) & 2) !== 0, banks: s.box.cell <= BANKS_MAX_CELL, river, km2Min: rivers.km2Min, slope, fine: !!s.relief?.fine };
}

/** Is it water here at this camera: a wet cell, or inside the river line as wide as it is at `mpu`. */
export function waterAt(g: DrawnGround, x: number, y: number, mpu: number): boolean {
  if (g.wet(x, y)) return true;
  // Close up on a fine stage, the river's cells are the river.
  if (g.banks && banksIn(mpu) >= 0.5) return g.riverCell(x, y);
  // The widest line there is, to bound the search; then the line's own half-width where it is nearest.
  const widest = riverWidth(1e7, g.km2Min, mpu) * 1.6 * mpu / 2;
  const r = g.river(x, y, widest);
  return !!r && r.d <= (riverWidth(r.km2, g.km2Min, mpu) * 1.6 * mpu) / 2;
}

export interface GroundSpan {
  group: string;
  element: string;
  mark: number;
  want: "water" | "land" | "no rock" | "no brook";
  from: number;
  to: number;
  /** Stage metres where it was first wrong. */
  at: Pair;
}

/** The spans of seconds in which the scene is shown (`on_screen`), or all of it. */
export function shownSpans(s: Scene): [number, number][] {
  const list = s.file.on_screen ?? [];
  return list.length ? list.map((x) => [timeOf(x.from, s.beats), timeOf(x.to, s.beats)]) : [[0, s.seconds]];
}

const inPicture = (m: Moment, x: number, y: number) =>
  Math.abs((x - m.view.x) / m.view.mpu) <= UW / 2 && Math.abs((m.view.y - y) / m.view.mpu) <= UH / 2;

/** Every span in which a visible mark stands on the wrong ground. */
export function groundSpans(s: Scene, g: DrawnGround, step = STEP): GroundSpan[] {
  const afloat = new Map(s.file.groups.map((gr) => [gr.id, (gr.afloat ?? []).map((a) => [timeOf(a.from, s.beats), timeOf(a.to, s.beats)] as Pair)]));
  const open = new Map<string, GroundSpan>();
  const out: GroundSpan[] = [];
  const close = (key: string) => {
    const sp = open.get(key);
    if (sp) out.push(sp);
    open.delete(key);
  };
  for (const [a, b] of shownSpans(s)) {
    for (let i = 0; a + i * step <= b + 1e-9; i++) {
      const t = Math.round((a + i * step) * 1000) / 1000;
      const m = momentOf(s, t);
      const bad = new Set<string>();
      for (const k of m.marks) {
        const want = GROUND_OF[k.element];
        if (!want || k.alpha < 0.05 || k.falling > 0 || !inPicture(m, k.x, k.y)) continue;
        if (want === "land" && (afloat.get(k.group) ?? []).some(([f, e]) => t >= f && t <= e)) continue;
        const water = waterAt(g, k.x, k.y, m.view.mpu);
        if ((want === "water") === water) continue;
        const key = `${k.group}#${k.index}`;
        bad.add(key);
        const sp = open.get(key);
        if (sp) sp.to = t;
        else open.set(key, { group: k.group, element: k.element, mark: k.index + 1, want, from: t, to: t, at: [Math.round(k.x), Math.round(k.y)] });
      }
      // The blocks of a battle stand on land too, but for those just stepping out of a boat.
      if (s.file.battles.length && i % 5 === 0)
        for (const k of fighters(s, t)) {
          if (k.since < ASHORE || k.fallen > 0 || !inPicture(m, k.x, k.y)) continue;
          // Steepness needs the fine heights: whole bytes make steps of 20 m high up.
          const want = waterAt(g, k.x, k.y, m.view.mpu) ? "land" : g.fine && g.slope(k.x, k.y) > STEEP ? "no rock" : g.banks && g.river(k.x, k.y, 15) ? "no brook" : null;
          if (!want) continue;
          const key = `${k.of}#${k.id}/${want}`;
          bad.add(key);
          const sp = open.get(key);
          if (sp) sp.to = t;
          else open.set(key, { group: k.of.split("/")[0]!, element: "block", mark: k.id + 1, want, from: t, to: t, at: [Math.round(k.x), Math.round(k.y)] });
        }
      for (const key of [...open.keys()]) if (!bad.has(key) && !(i % 5 && key.includes("/"))) close(key);
    }
    for (const key of [...open.keys()]) close(key);
  }
  return out.filter((q) => q.to - q.from > (q.want === "no brook" ? WADING : q.want === "no rock" ? LEDGE : -1)).sort((p, q) => p.from - q.from || p.group.localeCompare(q.group) || p.mark - q.mark);
}

/** The spans as sentences, one per group and kind of wrong, with its marks and seconds. */
export function groundProblems(s: Scene, spans: GroundSpan[]): string[] {
  const beatAt = (t: number) => s.beats.find((b) => t >= b.start && t < b.end)?.id ?? s.beats.at(-1)?.id;
  const by = new Map<string, GroundSpan[]>();
  for (const sp of spans) {
    const k = `${sp.group}|${sp.want}`;
    (by.get(k) ?? by.set(k, []).get(k)!).push(sp);
  }
  return [...by.values()].map((list) => {
    const f = list[0]!;
    const secs = list.map((x) => (x.from === x.to ? `${x.from.toFixed(1)}` : `${x.from.toFixed(1)}–${x.to.toFixed(1)}`) + ` s (mark ${x.mark}, ${beatAt(x.from)})`);
    const what = f.want === "no rock" ? "a block stands on rock steeper than 45 degrees" : f.want === "no brook" ? `a block marches in a brook for more than ${WADING} s; move the way beside it (\`across\`)` : f.want === "water" ? `a ${f.element} floats, but stands on land` : `a ${f.element} stands on land, but is in the water (say \`afloat\` on the group with why, if it crosses)`;
    return `group ${f.group}: ${what} at ${secs.slice(0, 6).join(", ")}${secs.length > 6 ? `, and ${secs.length - 6} more` : ""}; first at ${f.at.join(", ")}`;
  });
}
