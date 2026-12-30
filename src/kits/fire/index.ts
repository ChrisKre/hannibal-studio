/**
 * Fire and its smoke (#223), elements a scene places as a group: where every puff is at a second, worked out from the second
 * alone. A fire that stands in a camp or a city sets that alight and is not drawn by itself.
 */
import { DIR } from "../../web/target.ts";
import style from "../../../data/block-style.json" with { type: "json" };
import type { Mark } from "../../scene/model.ts";
import { type Camps, type Ground, type GroupKit, PROP_SIZE, type Puff } from "../kit.ts";

const FIRE = style.fire;
const clamp = (u: number) => Math.max(0, Math.min(1, u));

/** A fire of radius r: puffs that rise and shrink towards the middle, and its glow. */
export function flames(out: Camps, H: Ground["H"], t: number, x: number, y: number, z: number, r: number, id: number, alpha: number): void {
  const F = DIR ? 1.7 : 1, N = DIR ? 16 : 9;
  for (let i = 0; i < N; i++) {
    const u = (t * FIRE.flames_a_second + H(i, id)) % 1;
    const a = H(i, id + 1) * 6.283;
    out.flames.push({ x: x + Math.cos(a) * r * (1 - u), y: y + Math.sin(a) * r * 0.7 * (1 - u), z: z + u * r * 2.4, s: F * r * (0.6 * (1 - u) + 0.04), id: i + id * 9, alpha });
  }
  out.glows.push({ x, y, z: z + r, r: r * FIRE.glow, id, alpha });
}

/** Prototype: one tall column that swells, leans with the wind and thins at its end. */
function tower(out: Puff[], H: Ground["H"], t: number, x: number, y: number, z: number, r: number, tall: number, id: number, alpha: number, age: number): void {
  const life = 26, n = 26, high = tall * 2.7;
  for (let i = 0; i < n; i++) {
    const u = ((age === Infinity ? t : age) / life + (age === Infinity ? (i + 0.6 * H(i, id + 5)) / n : 1 - i / n)) % 1;
    if (u * life > age) continue;
    const a = H(i, id + 6) * 6.283, off = r * (0.15 + 2.4 * u) * H(i, id + 7);
    out.push({ x: x + high * (0.16 * u + 0.62 * u * u) + Math.cos(a) * off, y: y + high * 0.16 * u * u + Math.sin(a) * off, z: z + high * u * (1 - 0.25 * u), s: r * (0.42 + 2.7 * u ** 0.8) * (0.7 + 0.6 * H(i, id + 8)), id: i + id * n, alpha: alpha * (DIR === 3 ? 0.8 : 0.62) * clamp((1 - u) * 1.5) * clamp(6 * u - 0.55) });
  }
}

/**
 * Smoke that rises `tall` metres over a fire of radius r and drifts east. `age`: seconds since it began; without it the
 * column has always stood there.
 */
export function column(out: Puff[], H: Ground["H"], t: number, x: number, y: number, z: number, r: number, tall: number, id: number, alpha: number, age = Infinity): void {
  if (DIR) return tower(out, H, t, x, y, z, r, tall, id, alpha, age);
  const life = 1 / FIRE.smoke_a_second;
  const n = 13;
  for (let i = 0; i < n; i++) {
    const u = (((age === Infinity ? t : age) / life + (age === Infinity ? H(i, id + 5) : 1 - i / n)) % 1);
    // A column that has just begun has no puff yet that would be older than it.
    if (u * life > age) continue;
    out.push({ x: x + tall * (0.84 * u + 0.07 * u * Math.sin(i + u * 6)), y: y + tall * 0.19 * u, z: z + tall * u, s: r * (0.32 + 1.1 * Math.sin(u * 2.9) ** 0.7), id: i + id * n, alpha: alpha * clamp((1 - u) * 4) });
  }
}

export const isFire = (n: Pick<Mark, "element" | "alpha">): boolean => (n.element === "fire" || n.element === "blaze") && n.alpha > 0.02;
/** How strongly what stands at a place and reaches `reach` metres burns, 0 to 1: as strongly as the fires in it are shown. */
export const burnAt = (marks: readonly Mark[], x: number, y: number, reach: number): number =>
  Math.max(0, ...marks.filter((f) => isFire(f) && Math.hypot(f.x - x, f.y - y) < reach).map((f) => f.alpha));

export const fire: GroupKit = {
  elements: [
    { id: "fire", family: "effect", what: "Soft glowing flames without smoke, and the light they throw on the ground", stands_for: "Fire the sources name (a camp set on fire); embers only where a beat names fire (docs/style.md)", count_means: "nothing", sides: ["neutral"], params: [], verbs: ["appear", "fade"], layer: "effects", scale: PROP_SIZE, status: "draft", version: 2, look: "docs/style.md, Ink plus depth; only where a beat names fires" },
    { id: "blaze", family: "effect", what: "Flames with a column of smoke that rises from them and drifts east", stands_for: "Something the sources say burned; the wind is chosen", count_means: "nothing", sides: ["neutral"], params: [], verbs: ["appear", "fade"], layer: "effects", scale: PROP_SIZE, status: "draft", version: 1, look: "docs/style.md, Ink plus depth (#223)" },
  ],
  german: { fire: ["Feuer", "Feuer"], blaze: ["Brand", "Brände"] },
  stand(out, n, { H, t, mpu, size, map, height, id }) {
    const a = n.alpha;
    const r = style.close.fire * mpu * (map ? 1 : size) * a;
    const z = height(n.x, n.y);
    flames(out, H, t, n.x, n.y, z + 0.3 * r, r, id, a);
    if (n.element === "blaze") column(out.smoke, H, t, n.x, n.y, z + r, r, 9 * r, id, a);
  },
};
