/** Workshop A4, throw-away: armies on the campaign map with one block for every 1,000 men, drawn by several rules. */
import type { Block, Prop } from "./blocks.ts";
import type { Footing } from "./block-ground.ts";
type P = [number, number];
interface Army { at: P; face: number; side: string; foot: number; horse?: number; elephants?: number; as?: "unit" | "slab" | "ghost" | "column" | "small"; small?: number; smallHorse?: boolean; files?: number; way?: P[] }
/** width: the whole army two hundredths of the picture; block: every block the same share of the picture. */
interface Board { rule: "width" | "block"; share: number; armies: Army[] }
export const EBRO: P = [-305000, 12000], PYR: P = [-125000, 140000], RHONE: P = [51100, 305900], TURIN: P = [287000, 452000];
const line = (rule: "width" | "block", share: number): Board => ({ rule, share, armies: [
  { at: EBRO, face: 45, side: "carthage", foot: 90, horse: 12, elephants: 1 }, { at: PYR, face: 45, side: "carthage", foot: 50, horse: 9, elephants: 1 },
  { at: RHONE, face: 45, side: "carthage", foot: 38, horse: 8, elephants: 1 }, { at: TURIN, face: 90, side: "carthage", foot: 20, horse: 6, elephants: 1 }] });
export const BOARDS: Record<string, Board> = {
  width: line("width", 0.02), block: line("block", 0.005), big: line("block", 0.0055),
  column: { rule: "block", share: 0.0075, armies: [{ at: [20000, 262000], face: 40, side: "carthage", foot: 38, horse: 8, elephants: 1, as: "column", way: [[40000, 299000], [-14000, 290000], [-56000, 256000], [-88000, 226000], [-92000, 190000], [-112000, 160000], [-125000, 120000]] }] },
  small: { rule: "block", share: 0.0075, armies: [
    { at: [22000, 325000], face: 0, side: "carthage", foot: 0, small: 1, smallHorse: true, as: "small" }, { at: [62000, 325000], face: 180, side: "rome", foot: 0, small: 1, smallHorse: true, as: "small" },
    { at: [-70000, 215000], face: 0, side: "gauls", foot: 24, as: "slab" }, { at: [30000, 215000], face: 90, side: "carthage", foot: 20, horse: 6 }, { at: [120000, 215000], face: 90, side: "carthage", foot: 20, horse: 6, as: "ghost" } ] },
};
const nearSquare = (n: number) => Math.max(1, Math.round(Math.sqrt(n * 1.25)));
export function boardAt(name: string, on: Footing, wide: number): { blocks: Block[]; props: Prop[] } {
  const B = BOARDS[name]!; const blocks: Block[] = []; const props: Prop[] = [];
  B.armies.forEach((a, id) => {
    const c = nearSquare(a.foot || 4); const files = a.files ?? c; const ranks = Math.ceil(a.foot / files);
    const s = B.rule === "width" ? (B.share * wide) / (files * 1.13) : B.share * wide; const g = s * 1.13;
    const h = (-a.face * Math.PI) / 180; const mid = on.height(a.at[0], a.at[1]);
    // e: along the march, r: to its right
    const put = (e: number, r: number, L: number, W: number, H: number, mark: Block["mark"], part: Block["part"], how: Partial<Block> = {}) => { const x = a.at[0] + e * Math.cos(h) - r * Math.sin(h), y = a.at[1] - e * Math.sin(h) - r * Math.cos(h); const own = on.height(x, y); const b = { of: `a${id}`, x, y, h, z: own + (mid - own) * 0.67 + H / 2, L, W, H, side: a.side, mark, part, ...how } as Block; blocks.push(b); return b; };
    if (a.as === "column") {
      const way = a.way!; const total = a.foot + (a.horse ?? 0); let k = 0; let back = 0; const at = (d: number) => { let i = 0; while (i < way.length - 2) { const l = Math.hypot(way[i + 1]![0] - way[i]![0], way[i + 1]![1] - way[i]![1]); if (d < l) break; d -= l; i++; } const [p, q] = [way[i]!, way[i + 1]!]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x: p[0] + ((q[0] - p[0]) * d) / l, y: p[1] + ((q[1] - p[1]) * d) / l, h: Math.atan2(-(p[1] - q[1]), p[0] - q[0]) }; };
      while (k < total) { const horse = k < 4 || k >= total - 4; const L = horse ? 1.65 * s : s; const n = horse ? 2 : 3; for (let f = 0; f < n && k < total; f++, k++) { const c = at(back + L / 2); const r = (f - (n - 1) / 2) * g; const x = c.x + r * Math.sin(c.h), y = c.y + r * Math.cos(c.h); blocks.push({ of: `c${k}`, x, y, z: on.height(x, y) + s * 0.45, h: c.h, L, W: horse ? 0.88 * s : s, H: s * 0.9, side: a.side, mark: horse ? "slash" : "none", part: [0, 0, 1, 1] } as Block); } back += L + 0.13 * s; }
      return;
    }
    if (a.as === "small") { for (let i = 0; i < (a.small ?? 1); i++) put(0, i * g, a.smallHorse ? 1.65 * s * 0.72 : 0.7 * s, 0.88 * s * 0.72, 0.65 * s, a.smallHorse ? "slash" : "none", [0, 0, 1, 1]); return; }
    if (a.as === "slab") { put(0, 0, ranks * g, files * g, 0.9 * s, "x", [0, 0, 1, 1]); return; }
    for (let k = 0; k < a.foot; k++) { const r = Math.floor(k / files); const inRow = Math.min(files, a.foot - r * files); const f = (k % files) + (files - inRow) / 2; const t = a.as === "ghost" ? 0.12 : 0.9; put(((ranks - 1) / 2 - r) * g, ((files - 1) / 2 - f) * -g, s * (a.as === "ghost" ? 0.86 : 1), s * (a.as === "ghost" ? 0.86 : 1), t * s, "x", [(ranks - 1 - r) / ranks, f / files, 1 / ranks, 1 / files]); }
    // Horse on both wings, level with the front.
    const hn = a.horse ?? 0; for (let k = 0; k < hn; k++) { const wing = k % 2 ? 1 : -1; const i = Math.floor(k / 2); const row = Math.floor(i / 2), col = i % 2; const L = 1.65 * s, W = 0.88 * s; put((ranks / 2) * g - L / 2 - row * (L + 0.13 * s), wing * ((files / 2) * g + 0.35 * s + W / 2 + col * (W + 0.13 * s)), L, W, (a.as === "ghost" ? 0.12 : 0.95) * s, "slash", [0, 0, 1, 1]); }
    if (a.elephants) { const L = 2.3 * s, W = 1.75 * s; const b = put((ranks / 2) * g + 0.4 * s + L / 2, 0, L, W, 1.6 * s, "tusk", [0, 0, 1, 1]); props.push({ kind: "tusk", x: b.x, y: b.y, z: b.z - b.H / 2, h, s: s / 14.4 } as Prop); }
  });
  return { blocks, props };
}

/** The march in one shot: blocks stay behind at every station, the rest close up. Seconds, men in thousands. */
const HOLD = [{ t: 0, foot: 90, horse: 12 }, { t: 7.5, foot: 50, horse: 9 }, { t: 13.5, foot: 38, horse: 8 }, { t: 19, foot: 20, horse: 6 }];
const STOPS: { t: number; at: P; face: number }[] = [{ t: 0, at: EBRO, face: 40 }, { t: 3, at: EBRO, face: 40 }, { t: 7, at: PYR, face: 40 }, { t: 9.5, at: PYR, face: 60 }, { t: 11, at: [-85000, 235000], face: 50 }, { t: 13, at: [30000, 300000], face: 20 }, { t: 15.5, at: [30000, 300000], face: 50 }, { t: 18, at: [175000, 400000], face: 35 }, { t: 20.5, at: TURIN, face: 60 }];
const E = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
const spot = (t: number) => { let i = 0; while (i < STOPS.length - 2 && t >= STOPS[i + 1]!.t) i++; const [a, b] = [STOPS[i]!, STOPS[i + 1]!]; const w = E((t - a.t) / (b.t - a.t)); return { x: a.at[0] + (b.at[0] - a.at[0]) * w, y: a.at[1] + (b.at[1] - a.at[1]) * w, face: a.face + (b.face - a.face) * w }; };
export function marchAt(on: Footing, wide: number, t: number): { blocks: Block[]; props: Prop[] } {
  const s = 0.005 * wide, g = s * 1.13; const blocks: Block[] = [];
  const slot = (kind: "foot" | "horse", k: number, h: (typeof HOLD)[number]): { e: number; r: number; part: Block["part"] } => {
    const files = nearSquare(h.foot), ranks = Math.ceil(h.foot / files);
    if (kind === "foot") { const r = Math.floor(k / files); const inRow = Math.min(files, h.foot - r * files); const f = (k % files) + (files - inRow) / 2; return { e: ((ranks - 1) / 2 - r) * g, r: (f - (files - 1) / 2) * g, part: [(ranks - 1 - r) / ranks, f / files, 1 / ranks, 1 / files] }; }
    const wing = k % 2 ? 1 : -1, i = Math.floor(k / 2), row = Math.floor(i / 2), col = i % 2; const L = 1.65 * s, W = 0.88 * s;
    return { e: (ranks / 2) * g - L / 2 - row * (L + 0.13 * s), r: wing * ((files / 2) * g + 0.35 * s + W / 2 + col * (W + 0.13 * s)), part: [0, 0, 1, 1] };
  };
  for (const kind of ["foot", "horse"] as const) for (let k = 0; k < HOLD[0]![kind]; k++) {
    const goes = HOLD.findIndex((h) => k >= h[kind]); const till = goes < 0 ? 1e9 : HOLD[goes]!.t; const T = Math.min(t, till);
    let i = 0; while (i < HOLD.length - 1 && T >= HOLD[i + 1]!.t && k < HOLD[i + 1]![kind]) i++;
    const now = slot(kind, k, HOLD[i]!); const was = i ? slot(kind, k, HOLD[i - 1]!) : now; const w = i ? E((T - HOLD[i]!.t - 0.9) / 1.4) : 1;
    const [e, r] = [was.e + (now.e - was.e) * w, was.r + (now.r - was.r) * w]; const p = spot(T); const a = (p.face * Math.PI) / 180;
    let [x, y] = [p.x + e * Math.cos(a) + r * Math.sin(a), p.y + e * Math.sin(a) - r * Math.cos(a)]; const mid = on.height(p.x, p.y); let tall = 0.9 * s; let h = -a; let gone = 0;
    if (t > till) {
      const d = t - till; const c = kind === "foot" ? k - HOLD[goes]!.foot : k - HOLD[goes]!.horse;
      // At the Pyrenees: 11 stay with Hanno, 11 march home, the rest are missing without a word in the source; later ones fall out of the column.
      const lot = goes !== 1 ? "lost" : kind === "horse" ? ["hanno", "home", "lost"][c]! : c < 10 ? "hanno" : c < 20 ? "home" : "lost";
      const at = (cx: number, cy: number, n: number) => [cx + ((n % 4) - 1.5) * g, cy - Math.floor(n / 4) * g] as const; const n = kind === "horse" ? 10 : c % 10;
      if (lot === "hanno") { const q = at(-190000, 75000, n); const v = E(d / 2); x += (q[0] - x) * v; y += (q[1] - y) * v; h *= 1 - v; }
      if (lot === "home") { const v = E(d / 5); const q = at(-330000, -60000, n); x += (q[0] - x) * v; y += (q[1] - y) * v; gone = E((d - 3.2) / 1.8); }
      if (lot === "lost") gone = E((d - 0.15 - 0.09 * (c % 12)) / 1.2);
      if (gone >= 0.99) continue; tall *= 1 - gone;
    }
    const part: Block["part"] = t > till ? now.part : w < 0.5 ? was.part : now.part; const own = on.height(x, y);
    blocks.push({ of: `${kind}${k}`, x, y, h, z: own + (mid - own) * 0.67 + tall / 2, L: (kind === "horse" ? 1.65 : 1) * s * (1 - 0.6 * gone), W: (kind === "horse" ? 0.88 : 1) * s * (1 - 0.6 * gone), H: tall, side: "carthage", mark: kind === "horse" ? "slash" : t > till ? "none" : "x", part, fallen: 0 } as Block);
  }
  return { blocks, props: [] };
}
