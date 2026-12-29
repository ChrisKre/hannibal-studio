/**
 * Camps, fire and smoke in the block style (#418, #223): which pieces a camp is made of, and where every puff of flame and
 * smoke is at a second. Pure lists like the rest of the plan (blocks.ts), worked out from the second and the ground alone.
 *
 * Rome's camp is a square with ditch, bank and streets; everyone else's an uneven palisade with tents as they came (the
 * owner's pick, docs/style.md). The plan, the size and the number of tents of a camp are invented (docs/features/map-and-terrain/formats.md).
 */
import style from "../../data/block-style.json" with { type: "json" };
import { lookOfSide } from "./settings.ts";

const FIRE = style.fire;
/** Width of a camp in the pieces' own units; `close.camp` in data/block-style.json is this width in layout units. */
export const CAMP_WIDE = 112;

/** A plain shape of a camp, standing on the ground: length, height and width in metres, colour and how light it is. */
export interface Part {
  shape: "stake" | "pole" | "tent" | "box";
  x: number;
  y: number;
  z: number;
  /** Heading clockwise from east in radians. */
  h: number;
  /** What leans stands along this: east, up, south. */
  up?: [number, number, number];
  L: number;
  H: number;
  W: number;
  colour: string;
  shade: number;
}
/** The trodden ground of a camp, coloured on the land itself. */
export interface Soil {
  x: number;
  y: number;
  /** Metres of one of the camp's own units. */
  k: number;
  square: boolean;
}
/** One soft puff that faces the camera. `id` alone gives it its shape. */
export interface Puff {
  x: number;
  y: number;
  z: number;
  s: number;
  id: number;
  alpha: number;
}
export interface Glow {
  x: number;
  y: number;
  z: number;
  /** How far it shines, in metres. */
  r: number;
  id: number;
  alpha: number;
}
export interface Camps {
  parts: Part[];
  soil: Soil[];
  flames: Puff[];
  smoke: Puff[];
  glows: Glow[];
}
type Height = (x: number, y: number) => number;
type Hash = (i: number, j?: number) => number;

const CLOTH = ["#a8987a", "#9a8b6e", "#b3a384", "#8c7d62"];
const [WOOD, POLE, EARTH, DITCH] = ["#6b4a2e", "#4a3524", "#6d5c40", "#1d1812"];

/** How far the palisade stands from the middle, in the direction `a`. src/web/blocks.ts has the same line in GLSL. */
const round = (a: number) => 53 * (1 + 0.045 * Math.sin(a * 2 + 1.2) + 0.03 * Math.sin(a * 5 + 1));

interface Tent {
  x: number;
  y: number;
  h: number;
  s: number;
}
/** The plan of a camp in its own units, always the same one. */
function palisade(H: Hash): Tent[] {
  const tents: Tent[] = [];
  for (let i = 0; tents.length < 34 && i < 500; i++) {
    const [a, r] = [H(i, 11) * 6.283, 47 * Math.sqrt(H(i, 12))];
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    // Clear of the palisade, of the commander's tent in the middle, and of one another.
    if (Math.hypot(x, y * 1.12) > round(Math.atan2(y, x)) - 9 || (Math.abs(x) < 25 && Math.abs(y - 2) < 14) || tents.some((q) => Math.hypot(q.x - x, q.y - y) < 11)) continue;
    tents.push({ x, y, h: H(i, 13) * 3, s: 0.85 + 0.35 * H(i, 14) });
  }
  return tents;
}
function rows(): Tent[] {
  const tents: Tent[] = [];
  for (const qx of [-1, 1]) for (const qy of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    // The commander's tent stands in the north-eastern quarter.
    if (qx > 0 && qy > 0 && i < 2 && j < 2) continue;
    tents.push({ x: qx * (14 + i * 12.5), y: qy * (15 + j * 11.5), h: Math.PI / 2, s: 1.05 });
  }
  return tents;
}
let plans: { palisade: Tent[]; rows: Tent[] } | null = null;

/**
 * Adds a camp. `k`: metres of one of its own units. `burn`: 0 whole, 1 on fire; its tents burn and char, and smoke rises.
 */
export function addCamp(out: Camps, H: Hash, height: Height, t: number, c: { x: number; y: number; k: number; side: string; colours: { top: string; mark: string }; burn: number; id: number }): void {
  const { k } = c;
  const square = lookOfSide(c.side).camp === "square";
  const put = (shape: Part["shape"], x: number, y: number, up: number, size: [number, number, number], colour: string, shade = 1, h = 0, lean?: Part["up"]) => {
    const [X, Y] = [c.x + x * k, c.y + y * k];
    out.parts.push({ shape, x: X, y: Y, z: height(X, Y) + up * k, h, ...(lean ? { up: lean } : {}), L: size[0] * k, H: size[1] * k, W: size[2] * k, colour, shade });
  };
  out.soil.push({ x: c.x, y: c.y, k, square });
  plans ??= { palisade: palisade(H), rows: rows() };
  const tents = square ? plans.rows : plans.palisade;
  if (square) {
    const a = 50;
    for (let e = 0; e < 4; e++) for (let i = 0; i < 40; i++) {
      const u = -a + ((i + 0.5) * 2 * a) / 40;
      // A gate in the middle of each side.
      if (Math.abs(u) < 7) continue;
      const at = (d: number): [number, number] => [[u, d], [d, u], [u, -d], [-d, u]][e] as [number, number];
      const along = e % 2 ? Math.PI / 2 : 0;
      put("box", ...at(a), 2, [2.7, 5, 6], EARTH, 0.9 + 0.2 * H(i, e), along);
      put("box", ...at(a + 7), 0.45, [2.6, 0.5, 6], DITCH, 1, along);
      put("stake", ...at(a), 7, [1.8, 6, 1.8], WOOD, 0.8 + 0.4 * H(i, e + 5));
    }
  } else
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * 6.283;
      if ([0.2, 3.5].some((g) => Math.abs(((a - g + 9.42) % 6.283) - 3.1416) < 0.13)) continue;
      const tall = 8 + 3.5 * H(i, 2);
      const lean = Math.hypot(1, 0.28);
      put("stake", Math.cos(a) * round(a), (Math.sin(a) * round(a)) / 1.12, tall / 2 - 0.5, [2.3, tall, 2.3], WOOD, 0.75 + 0.5 * H(i, 3), 0, [(0.28 * Math.cos(a)) / lean, 1 / lean, (-0.28 * Math.sin(a)) / lean]);
    }
  tents.forEach((q, i) => {
    const charred = clamp(3 * c.burn) * (H(i, 31) < 0.6 ? 1 : 0);
    put("tent", q.x, q.y, 0.2, [9 * q.s, 6 * q.s, 7.5 * q.s], CLOTH[i % 4]!, 1 - 0.8 * charred, q.h);
    if (c.burn <= 0.02 || H(i, 31) >= 0.34) return;
    const [x, y] = [c.x + q.x * k, c.y + q.y * k];
    const z = height(x, y) + 3 * k;
    const r = 5 * q.s * k * (0.35 + 0.65 * c.burn);
    const id = c.id * 40 + i;
    flames(out, H, t, x, y, z, r, id, c.burn);
    // It rises above the tent, not out of the flame's foot.
    column(out.smoke, H, t, x, y, z + r, 1.2 * r, 100 * k, id, c.burn);
  });
  // The commander's tent and the pennant: the only places with the side's colour.
  const [x, y] = square ? [20, 20] : [-3, 2];
  put("box", x, y, 3.5, [13, 7, 14], CLOTH[2]!);
  put("tent", x, y, 7, [16, 9, 20], c.colours.top, 1, Math.PI / 2);
  put("pole", x + 13, y + 4, 15, [1.4, 30, 1.4], POLE);
  put("box", x + 21, y + 4, 25.5, [15, 9, 0.8], c.colours.top);
  put("box", x + 21, y + 4, 25.5, [15, 2.2, 1], c.colours.mark);
}
const clamp = (u: number) => Math.max(0, Math.min(1, u));

/** A fire of radius r: puffs that rise and shrink towards the middle, and its glow. */
export function flames(out: Camps, H: Hash, t: number, x: number, y: number, z: number, r: number, id: number, alpha: number): void {
  for (let i = 0; i < 9; i++) {
    const u = (t * FIRE.flames_a_second + H(i, id)) % 1;
    const a = H(i, id + 1) * 6.283;
    out.flames.push({ x: x + Math.cos(a) * r * (1 - u), y: y + Math.sin(a) * r * 0.7 * (1 - u), z: z + u * r * 2.4, s: r * (0.6 * (1 - u) + 0.04), id: i + id * 9, alpha });
  }
  out.glows.push({ x, y, z: z + r, r: r * FIRE.glow, id, alpha });
}

/**
 * Smoke that rises `tall` metres over a fire of radius r and drifts east. `age`: seconds since it began; without it the
 * column has always stood there.
 */
export function column(out: Puff[], H: Hash, t: number, x: number, y: number, z: number, r: number, tall: number, id: number, alpha: number, age = Infinity): void {
  const life = 1 / FIRE.smoke_a_second;
  const n = 13;
  for (let i = 0; i < n; i++) {
    const u = (((age === Infinity ? t : age) / life + (age === Infinity ? H(i, id + 5) : 1 - i / n)) % 1);
    // A column that has just begun has no puff yet that would be older than it.
    if (u * life > age) continue;
    out.push({ x: x + tall * (0.84 * u + 0.07 * u * Math.sin(i + u * 6)), y: y + tall * 0.19 * u, z: z + tall * u, s: r * (0.32 + 1.1 * Math.sin(u * 2.9) ** 0.7), id: i + id * n, alpha: alpha * clamp((1 - u) * 4) });
  }
}
