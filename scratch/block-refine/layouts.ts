/** The invented orders the trial pictures show. Lengths are layout units of a picture 4 km wide (3.125 m each); x east, y north. */
import style from "../../data/block-style.json" with { type: "json" };
export interface Ctx { at: number[]; height: (x: number, y: number) => number; shore: (x: number, y: number) => number; seat: boolean; make: string; t: number; size: string; sign?: string }
const U = 3.125, K = style.close.unit;
const h = (i: number, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453; return s - Math.floor(s); };
type Opt = { grow?: number; fallen?: (k: number) => number; push?: (r: number, f: number) => [number, number]; skip?: (k: number) => boolean; each?: boolean };
export function field(c: Ctx) {
  const out: any = { blocks: [], props: [], portraits: [], dust: [], clear: [], trodden: null };
  const ground = (x: number, y: number) => c.height(c.at[0]! + x * U, c.at[1]! + y * U);
  const slope = (x: number, y: number) => { const d = 26, [a, b] = [ground(x - d, y) - ground(x + d, y), ground(x, y + d) - ground(x, y - d)], n = 2 * d * U, l = Math.hypot(a, n, b); return [a / l, n / l, b / l]; };
  // The same ground under a unit, cut into fewer and larger blocks.
  const BOLD: any = {
    foot: { files: 3, ranks: 3, gap: [27.3, 27.3], block: [24.8, 24.8, 18] }, gauls: { files: 3, ranks: 3, gap: [28, 28], block: [24.6, 24.6, 18] },
    legion: { files: 3, ranks: 3, gap: [36, 33], block: [25, 25, 18], groups_of: 0, checker: true, each: true },
    horse: { files: 3, ranks: 2, gap: [41, 23.5], block: [38, 20.5, 20] }, numidians: { files: 3, ranks: 2, gap: [43, 31], block: [29, 13.5, 15] },
    light: { files: 3, ranks: 2, gap: [35, 30], block: [16, 16, 11.5] }, slingers: { files: 3, ranks: 2, gap: [35, 30], block: [16, 16, 11.5] },
  };
  const big = c.size === "today" ? 1 : c.size === "bold" ? 1 : 1.3;
  let units = 0;
  const unit = (kind: string, side: string, x: number, y: number, deg: number, o: Opt = {}) => {
    const p = { ...(style.pieces as any)[`block.${kind}`], ...(c.size === "today" ? {} : BOLD[kind]) }, g = K * (o.grow ?? 1) * big, a = (deg * Math.PI) / 180, [ux, uy] = [Math.cos(a), Math.sin(a)], id = ++units, up = slope(x, y);
    for (let r = 0; r < p.ranks; r++) for (let f = 0; f < p.files; f++) {
      const k = r * p.files + f; if (o.skip?.(k)) continue;
      const loose = p.loose ?? 0.25, [px, py] = o.push?.(r, f) ?? [0, 0];
      let dx = -(r - (p.ranks - 1) / 2) * p.gap[0] + (h(k, 4 + id) - 0.5) * 2 * loose + px, dy = ((p.files - 1) / 2 - f) * p.gap[1] + (h(k, 13 + id) - 0.5) * 2 * loose + py;
      if (p.groups_of) { const gr = Math.floor(r / 2), gf = Math.floor(f / 2); dx -= (gr - 1) * 9 + (gf === 1 ? 6 : 0) ; dy -= (gf - 1) * 11; }
      if (p.checker) dx -= f === 1 ? 15 : 0;
      const [X, Y] = [x + (dx * ux - dy * uy) * g, y + (dx * uy + dy * ux) * g], size = p.block.map((v: number) => v * g * U), low = o.fallen?.(k) ?? 0;
      const tall = size[2] * (side === "gauls" ? 0.97 + 0.06 * h(k, 21) : 1);
      out.blocks.push({ of: `u${id}/0`, x: c.at[0]! + X * U, y: c.at[1]! + Y * U, z: ground(X, Y) + (low ? 0.36 * size[1] : tall / 2), h: -a + (low ? (h(k, 9) - 0.5) * 2.4 : (h(k, 8) - 0.5) * (p.loose ? 0.16 : 0.03)), up, L: size[0], W: size[1], H: tall, side, mark: p.mark, part: c.sign === "one" && p.groups_of ? [(1 - (r % 2)) / 2, (f % 2) / 2, 0.5, 0.5] : c.sign === "one" && !p.each && !p.checker ? [(p.ranks - 1 - r) / p.ranks, f / p.files, 1 / p.ranks, 1 / p.files] : [0, 0, 1, 1], front: (c.sign === "one" && !p.each) || p.each || o.each || r === 0 || (p.groups_of && r % 2 === 0) ? 1 : 0, ...(low ? { fallen: low, roll: (h(k, 6) < 0.5 ? -1 : 1) * 1.45 } : {}) });
      if (kind === "elephants" && true) for (const s of [-1, 1]) out.props.push({ kind: "tusk", x: c.at[0]! + (X + (ux * 19 - uy * s * 6.5) * g) * U, y: c.at[1]! + (Y + (uy * 19 + ux * s * 6.5) * g) * U, z: ground(X, Y) + size[2] * 0.42, h: -a, s: g * U });
      out.clear.push([c.at[0]! + X * U, c.at[1]! + Y * U]);
    }
  };
  const hero = (person: string, side: string, x: number, y: number, n = 8, size = 45) => {
    out.portraits.push({ person, cut: "near", x: c.at[0]! + x * U, y: c.at[1]! + y * U, z: ground(x, y), side: size * K * U * 1.15 });
    const [L, , T] = style.pieces["block.commander"].guard_block as number[];
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * Math.PI, [X, Y] = [x + 46 * K * 1.15 * Math.cos(a), y + 46 * K * 1.15 * Math.sin(a)]; out.blocks.push({ of: "g/0", x: c.at[0]! + X * U, y: c.at[1]! + Y * U, z: ground(X, Y) + (T! * K * U) / 2, h: -a, L: L! * K * U, W: L! * K * U, H: T! * K * U, side, mark: "none", part: [0, 0, 1, 1], front: 0, guard: true }); out.clear.push([c.at[0]! + X * U, c.at[1]! + Y * U]); }
  };
  /** Worn earth under and behind the blocks: how bare, how far behind them it reaches (units). */
  const wear = (much: number, back: number) => {
    const n = 768, wide = 4600, worn = new Float32Array(n * n), cell = wide / n;
    for (const b of out.blocks) { const [ux, uy] = [Math.cos(b.h), -Math.sin(b.h)]; for (let s = 0; s <= 6; s++) { const [X, Y, R, m] = [b.x - ux * (back * U * s) / 6, b.y - uy * (back * U * s) / 6, b.W * (0.85 - 0.03 * s), much * (1 - s / 8)]; const [i0, j0, e] = [(X - c.at[0]! + wide / 2) / cell, (wide / 2 - (Y - c.at[1]!)) / cell, R / cell]; for (let j = Math.floor(j0 - e * 1.6); j <= j0 + e * 1.6; j++) for (let i = Math.floor(i0 - e * 1.6); i <= i0 + e * 1.6; i++) if (i >= 0 && j >= 0 && i < n && j < n) { const d = Math.hypot(i - i0, j - j0) / e; const v = m * Math.max(0, Math.min(1, 1.6 - d)); if (v > worn[j * n + i]!) worn[j * n + i] = v; } } }
    out.trodden = { worn, at: c.at, n, wide };
  };
  const open = (x0: number, x1: number, y0: number, y1: number) => { for (let x = x0; x <= x1; x += 20) for (let y = y0; y <= y1; y += 20) out.clear.push([c.at[0]! + x * U, c.at[1]! + y * U]); };
  return { out, unit, hero, wear, open };
}
export const scenes: Record<string, (c: Ctx) => any> = {
  battle: (c) => {
    const { out, unit, hero, wear, open } = field(c);
    const dead = (n: number, s: number) => (k: number) => (h(k, s) < n && k < 15 ? 1 : 0);
    unit("foot", "carthage", -78, 118, 0); unit("foot", "carthage", -72, 34, 0, { fallen: dead(0.12, 31) }); unit("gauls", "gauls", -60, -52, 0, { fallen: dead(0.25, 5) }); unit("gauls", "gauls", -72, -138, 0);
    unit("legion", "rome", 14, 118, 180); unit("legion", "rome", 16, 26, 180, { fallen: dead(0.12, 8) }); unit("legion", "rome", 26, -66, 180, { fallen: dead(0.2, 11) }); unit("legion", "rome", 18, -158, 180);
    unit("foot", "rome", 130, 80, 180); unit("foot", "rome", 130, -20, 180); 
    unit("horse", "carthage", 40, 222, -28); unit("horse", "rome", 118, 186, 152); unit("horse", "carthage", 190, -92, 142); 
    unit("numidians", "carthage", 70, -248, 40); unit("elephants", "carthage", -20, 214, -8); unit("light", "carthage", -170, 40, 0); unit("slingers", "carthage", -176, -84, 0);
    hero("hannibal", "carthage", -252, 0); hero("publius-scipio", "rome", 236, 20, 4);
    open(-300, 300, -290, 270); if (c.seat) wear(0.95, 26); return out;
  },
  kinds: (c) => {
    const { out, unit, hero, wear, open } = field(c);
    unit("foot", "carthage", -220, 62, -90); unit("gauls", "gauls", -120, 62, -90); unit("legion", "rome", -16, 58, -90); unit("horse", "carthage", 90, 62, -90); unit("numidians", "carthage", 190, 62, -90);
    unit("light", "carthage", -220, -62, -90); unit("slingers", "carthage", -132, -62, -90); unit("elephants", "carthage", -34, -62, -90); unit("baggage", "carthage", 62, -62, -90); hero("hannibal", "carthage", 176, -62);
    open(-300, 300, -170, 170); if (c.seat) wear(0.8, 10); return out;
  },
  one: (c) => {
    const { out, unit, wear, open } = field(c);
    unit("foot", "carthage", -34, 0, 0, { fallen: (k) => (k === 7 ? 1 : 0) }); unit("legion", "rome", 38, 0, 180);
    open(-140, 140, -110, 110); if (c.seat) wear(0.95, 20); return out;
  },
  close: (c) => {
    const { out, unit, wear, open } = field(c);
    unit("foot", "carthage", -46, 34, 0); unit("gauls", "gauls", -46, -44, 0); unit("legion", "rome", 44, 36, 180); unit("horse", "carthage", 48, -56, 150);
    open(-140, 140, -110, 110); if (c.seat) wear(0.95, 20); return out;
  },
};
