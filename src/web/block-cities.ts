/**
 * The cities of the campaign map: models far larger than life, each with the shape that tells it apart, simplified for a
 * wide picture (few large houses, thick walls). One unit is one part of 41 across Rome or Carthage. Every outline, hill,
 * temple and house is invented (docs/features/map-and-terrain/formats.md, "What no fact backs").
 */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { H } from "../scene/blocks.ts";
import { box, cylinder, paint, roof, shade } from "./block-shapes.ts";

type Point = [number, number];
interface Plan {
  outline: Point[];
  /** x, y, radius, height. */
  hills?: [number, number, number, number][];
  /** Kept free of houses: x, y, radius. */
  free?: [number, number, number][];
  seed: number;
  /** The share of red roofs. */
  red: number;
  tall?: number;
  wall: number;
  step?: number;
  /** What stands out: temples, towers, a harbour. */
  more: (base: number) => T.BufferGeometry[];
}
/** How wide the largest model is, in its own units. */
export const CITY_WIDE = 41;
const [STONE, PLASTER, RED, BROWN, WOOD, WATER] = ["#8a8070", "#8f8472", "#6e4635", "#5a4232", "#5b4029", "#29506a"];
const PI = Math.PI;

const inside = (P: Point[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i]![1] > y !== P[j]![1] > y && x < ((P[j]![0] - P[i]![0]) * (y - P[i]![1])) / (P[j]![1] - P[i]![1]) + P[i]![0]) c = !c;
  return c;
};
const oval = (rx: number, ry: number, n: number): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI;
    const k = 1 + 0.07 * Math.sin(a * 3 + 2) + 0.042 * Math.sin(a * 5 + 4);
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
  });
const placed = (L: T.BufferGeometry[], x: number, y: number, z: number, turn: number) => {
  const g = mergeGeometries(L);
  g.rotateY(turn);
  g.translate(x, z, -y);
  return g;
};
const tower = (x: number, y: number, z: number, w: number, h: number, turn = 0) =>
  placed([box(w, h + 3, w, 0, h / 2 - 1.5, 0, shade(STONE, 1.15)), box(w * 1.2, 1.1, w * 1.2, 0, h + 0.3, 0, shade(STONE, 1.3))], x, y, z, turn);
const temple = (x: number, y: number, z: number, long: number, deep: number, high: number, turn: number, colour = "#6d6250") => {
  const [l, w, h] = [long * 1.75, deep * 1.75, high * 1.6];
  return placed([box(l, h, w, 0, h / 2, 0, shade(PLASTER, 1.5)), roof(l * 1.12, w * 0.45, w * 1.2, 0, h, 0, colour)], x, y, z, turn);
};
const ring = (r0: number, r1: number, h: number, x: number, z: number, y: number, c: T.Color) => {
  const s = new T.Shape();
  s.absarc(0, 0, r1, 0, 2 * PI);
  const q = new T.Path();
  q.absarc(0, 0, r0, 0, 2 * PI, true);
  s.holes.push(q);
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-PI / 2);
  g.translate(x, z, -y);
  return paint(g, c);
};

function build(o: Plan): T.BufferGeometry {
  const L: T.BufferGeometry[] = [];
  const { outline: P, hills = [], free = [], seed, wall } = o;
  const [cx, cy] = [0, 1].map((k) => P.reduce((a, p) => a + p[k]!, 0) / P.length) as Point;
  const hill = (x: number, y: number) => hills.reduce((a, [X, Y, r, h]) => Math.max(a, h * Math.max(0, 1 - (Math.hypot(x - X, y - Y) / r) ** 2)), 0);
  const base = 1.6;
  // The ground under the city, so that it stands clear on the map.
  const foot = new T.ExtrudeGeometry(new T.Shape(P.map((p) => new T.Vector2(cx + (p[0] - cx) * 1.13, cy + (p[1] - cy) * 1.13))), { depth: 9, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.9, bevelSegments: 1 });
  foot.rotateX(-PI / 2);
  foot.translate(0, -8.4 + base - 0.8, 0);
  L.push(paint(foot, (x, y, z) => shade("#6f6350", y > 0 ? 0.92 + 0.16 * H(Math.round(x), Math.round(z)) : 0.62)));
  for (const [X, Y, r, h] of hills) {
    const g = new T.ConeGeometry(r * 1.15, h, 16, 4, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, h * Math.max(0, 1 - (Math.hypot(p.getX(i), p.getZ(i)) / (r * 1.15)) ** 2));
    g.deleteAttribute("normal");
    g.translate(X, base, -Y);
    L.push(paint(g, (x, _y, z) => shade("#655a48", 0.8 + 0.3 * H(Math.round(x * 2), Math.round(z * 2)))));
  }
  let since = 0;
  for (let i = 1; i <= P.length; i++) {
    const [a, b] = [P[i - 1]!, P[i % P.length]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
    L.push(box(l + 1.2, wall + 3.6, 2.3, (a[0] + b[0]) / 2, base + wall / 2 - 1.2, -(a[1] + b[1]) / 2, shade(STONE, 1.12 + 0.1 * H(i, seed)), turn));
    since += l;
    if (since > 13) {
      since = 0;
      L.push(tower(b[0], b[1], base, 4.4, wall + 4.5, turn));
    }
  }
  const step = (o.step ?? 2.6) * 2.05;
  for (let y = -60; y < 60; y += step) for (let x = -60; x < 60; x += step * 1.08) {
    const k = x * 13 + y * 7 + seed;
    const [X, Y] = [x + (H(k) - 0.5) * 0.9, y + (H(k, 1) - 0.5) * 0.8];
    if (!inside(P, cx + (X - cx) * 1.17, cy + (Y - cy) * 1.17) || free.some(([a, b, r]) => Math.hypot(X - a, Y - b) < r) || H(k, 4) < 0.09) continue;
    const [l, w, h] = [(2 + 0.6 * H(k, 5)) * 2.1, (1.45 + 0.5 * H(k, 6)) * 2.1, (1.5 + 1.2 * H(k, 7) + (o.tall ?? 0) * H(k, 9)) * 1.4];
    const z = base + hill(X, Y) - 0.3;
    const turn = (H(k, 8) < 0.5 ? 0 : PI / 2) + (H(k, 10) - 0.5) * 0.35;
    L.push(box(l, h + 1, w, X, z + h / 2 - 0.5, -Y, shade(PLASTER, 0.8 + 0.35 * H(k, 2)), turn));
    if (H(k, 3) < o.red) L.push(roof(l * 1.14, 2, w * 1.2, X, z + h, -Y, shade(H(k, 11) < 0.6 ? RED : BROWN, 0.85 + 0.35 * H(k, 12)), turn));
    else L.push(box(l * 0.8, 0.12, w * 0.74, X, z + h + 0.05, -Y, shade(PLASTER, 0.62), turn), box(l * 0.98, 0.1, w * 0.98, X, z + h, -Y, shade(PLASTER, 0.86), turn));
  }
  L.push(...o.more(base));
  return mergeGeometries(L);
}

/** Each city's plan; `top` is the colour of its chief temple's roof, its side's. */
const PLANS: Record<string, (top: string) => Plan> = {
  carthage: (top) => ({
    seed: 3, step: 2.25, red: 0.34, tall: 1.6, wall: 4.2,
    outline: [[-17, 12], [-9, 17], [2, 16], [12, 11], [19, 3], [17, -6], [10, -13], [1, -17], [-6, -14], [-13, -6], [-18, 2]],
    hills: [[-1, 4, 8, 6]], free: [[-1, 4, 3.9], [7, -6.5, 6.8], [2.4, -13, 3.4]],
    // The round harbour with its island, the long one before it.
    more: (b) => [
      temple(-1, 4.2, b + 5.6, 6.4, 4, 3.4, 0.25, top), ring(4.6, 6.2, 2.2, 7, b - 0.2, -6.5, shade(STONE, 1.1)), cylinder(4.7, 4.7, 0.5, 7, b + 0.75, 6.5, WATER, 30),
      cylinder(1.9, 1.9, 1.8, 7, b + 0.9, 6.5, shade(STONE, 1.15), 20), cylinder(1.1, 0.9, 3, 7, b + 2.4, 6.5, RED, 12),
      ...Array.from({ length: 14 }, (_, i) => ((a) => box(1.5, 0.3, 0.7, 7 + Math.cos(a) * 5.4, b + 2.15, 6.5 + Math.sin(a) * 5.4, shade(RED, 0.9), -a))((i / 14) * 2 * PI)),
      box(9, 0.5, 3.2, 1.6, b + 0.75, 13, WATER, -0.3),
    ],
  }),
  rome: (top) => ({
    seed: 11, step: 2.25, red: 0.86, tall: 1, wall: 3.8, outline: oval(17, 15, 22),
    hills: [[-6, -1, 4.6, 4.6], [-1, -6, 5, 3.8], [4, -1, 5, 3.4], [8, 5, 5.6, 3.6], [2, 8, 5.4, 3.4], [7, -7, 5, 3.2], [-4, 6, 4.8, 3]], free: [[-6, -1, 2.7], [-1.7, 0, 2.2]],
    more: (b) => [temple(-6, -1, b + 4.2, 5, 3.8, 3.2, -0.35, top), temple(-1, 8, b + 3, 3.6, 2.4, 2.2, 0.4), temple(-1, -6, b + 3.6, 3.4, 2.4, 2.2, 0.1), box(4.6, 0.14, 2.2, -1.7, b + 0.2, 0, shade(PLASTER, 1.25), -0.5)],
  }),
  "new-carthage": (top) => ({
    seed: 21, red: 0.4, wall: 3.4, outline: [[-11, 5], [-5, 9], [3, 9], [10, 5], [12, -1], [8, -7], [1, -9], [-6, -8], [-11, -3]],
    hills: [[5, -2, 4.4, 5], [-5, -3, 3.8, 3.6], [-3, 5, 3.6, 3], [3, 5, 3.4, 2.8]], free: [[5, -2, 2.6]],
    more: (b) => [temple(5, -2, b + 4.6, 4.4, 2.8, 2.6, 0.3, top), tower(-5, -3, b + 3.2, 2.2, 4)],
  }),
  saguntum: (top) => ({
    seed: 31, red: 0.45, wall: 3.8, outline: [[-14, -3], [-14, 3], [-8, 5.5], [2, 5], [10, 4.6], [14, 1.5], [11, -4], [2, -6], [-7, -5]],
    hills: [[-5, 0, 7, 7.5], [4, 0, 7, 5.5], [10, 0, 4, 3]], free: [[-5, 0, 4]],
    more: (b) => [tower(-14, -3, b, 4, 9), temple(-5, 0.4, b + 7, 4.2, 2.8, 2.6, 0.2, top), ...([[-8.6, -1.8], [-8, 2.6], [-2, 3], [-1.4, -2.2]] as Point[]).map(([x, y]) => tower(x, y, b + 4.6, 1.7, 3.6))],
  }),
  syracuse: (top) => ({
    seed: 41, red: 0.7, wall: 3.4, outline: [[-14, 1], [-10, 9], [0, 11], [7, 6], [7, 1], [12, -3], [14, -9], [10, -11], [6, -6], [0, -2], [-7, -4]],
    hills: [[-5, 5, 8, 4.4]], free: [[-4, 5.4, 2.8], [10.4, -7, 1.8]],
    more: (b) => [temple(10.4, -7, b, 4.6, 2.8, 2.8, 1, top), temple(-4, 5.4, b + 3.9, 4, 2.6, 2.4, 0.1, top)],
  }),
  massalia: (top) => ({
    seed: 51, red: 0.7, wall: 3, outline: [[-9, -1], [-7, 6], [1, 8], [8, 5], [9, -1], [4, -3.5], [-3, -3.5]],
    hills: [[-3, 3, 4.6, 3.6], [4, 3, 3.6, 2.6]], free: [[-3, 3, 2.3]],
    more: (b) => [temple(-3, 3, b + 3.3, 3.8, 2.4, 2.4, 0.1, top)],
  }),
  capua: (top) => ({ seed: 61, red: 0.85, wall: 3, outline: [[-8.5, -6], [-8.5, 6], [0, 6.6], [8.5, 6], [8.5, -6], [0, -6.4]], free: [[0, 0, 2.6]], more: (b) => [temple(0, 0, b, 4, 2.6, 2.4, 0, top)] }),
  tarentum: (top) => ({
    seed: 71, red: 0.75, wall: 3, outline: [[-10, 2], [-5, 5.6], [4, 5], [10, 1], [7, -3.6], [-2, -4.6], [-8, -2.6]],
    hills: [[-7, 1, 3.4, 2.4]], free: [[-6.4, 1, 1.9]], more: (b) => [temple(-6.4, 1, b + 2.2, 3.4, 2.2, 2.2, 0.2, top)],
  }),
};

export function cityShape(id: string, top: string): T.BufferGeometry {
  const plan = PLANS[id];
  if (!plan) throw new Error(`no model of the city ${id}`);
  return build(plan(top));
}
