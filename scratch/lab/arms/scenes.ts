/** The four invented trials. None is a battle of a film. Choices are what the page lets the owner turn. */
import { type Order } from "./world.ts";
const foot = (o: Partial<Order> & Pick<Order, "id" | "side" | "at">): Order => ({ foe: o.side ? 0 : 1, kind: 0, files: 12, ranks: 6, h: o.side ? Math.PI : 0, room: [1.0, 1.25], arm: "sword", shield: 2, plan: "stand", ...o });
export const SECONDS = { horse: 31, missiles: 14, spear: 26, elephants: 27 };
/** 24 riders at 128 men on foot, twice. */
export const horse = (holds: boolean): Order[] => [
  foot({ id: "line", side: 0, at: [0, 0], h: Math.PI, files: 32, ranks: 4, room: [0.95, 1.1], arm: "spear", lose: holds ? [1, 10, 13] : [9, 12, 22], ...(holds ? {} : { breaks: { near: 27, spot: -0.3 } }) }),
  foot({ id: "horse", side: 1, foe: 0, kind: 1, at: [-62, 0], h: 0, files: 12, ranks: 2, room: [2.1, 8], arm: "javelin", shield: 1, ammo: 3, plan: "ride", charges: [0.5, 21], rally: 30 }),
];
/** The same line of Gauls under javelins, arrows and stones. */
export const missiles = (arm: "javelin" | "bow" | "sling"): Order[] => [
  foot({ id: "target", side: 1, at: [0, 0], files: 18, ranks: 4, room: [1.05, 1.35], lose: arm === "bow" ? [3, 3, 11] : [4, 3, 11] }),
  arm === "javelin" ? foot({ id: "light", side: 0, at: [-37, 0], files: 9, ranks: 2, room: [2, 2.6], arm, shield: 1, ammo: 3, plan: "throw", go: 0.2, dist: 20, until: 11, every: 2.4 })
    : foot({ id: "light", side: 0, at: [arm === "bow" ? -62 : -52, 0], files: 11, ranks: 2, room: arm === "bow" ? [1.5, 1.8] : [2.7, 3.2], arm, shield: 0, ammo: 5, plan: "throw", go: -1, dist: 0, until: 99, every: arm === "bow" ? 3 : 2.6 }),
];
export const spear = (long: boolean): Order[] => [
  foot({ id: "rome", side: 0, at: [-9, 0], files: 14, ranks: 5, room: [1.05, 1.2], arm: long ? "spear" : "sword", plan: "attack", go: 0.2, pace: 1.1, lose: [long ? 3 : 6, 7, 26] }),
  foot({ id: "gauls", side: 1, at: [7, 0], files: 14, ranks: 5, room: [1.05, 1.2], plan: "attack", go: 1, pace: 1.3, lose: [long ? 7 : 6, 7, 26] }),
];
/** Lanes between the companies, light troops in front of them, six elephants; `turn` of them go back. */
export const elephants = (turn: number): Order[] => [
  ...[-18, 0, 18].flatMap((y, i) => [foot({ id: `front${i}`, side: 0, at: [0, y], files: 11, ranks: 6, room: [1.0, 1.25] }), foot({ id: `back${i}`, side: 0, at: [-24, y], files: 11, ranks: 5, room: [1.0, 1.25] })]),
  ...[-27, -9, 9, 27].map((y, i) => foot({ id: `light${i}`, side: 0, foe: 2, at: [-2, y], files: 4, ranks: 3, room: [1.5, 1.7], arm: "javelin", shield: 1, ammo: 3, plan: "throw", go: 0, dist: 14, until: 10.6, every: 1.9, home: 34, lose: [1, 7, 10] })),
  { id: "beasts", side: 2, foe: 0, kind: 2, files: 6, ranks: 1, at: [52, 0], h: Math.PI, room: [9.5, 6], arm: "sword", shield: 0, plan: "drive", go: 0.3, ...(turn ? { turn: [turn, 6.5] as [number, number] } : {}) },
  ...[-1, 1].map((s) => ({ id: `numidians${s}`, side: 2 as const, foe: 0 as const, kind: 1 as const, files: 6, ranks: 2, at: [56, s * 42] as [number, number], h: Math.PI, room: [2.4, 4] as [number, number], arm: "javelin" as const, shield: 1 as const, ammo: 0, plan: "ride" as const, charges: [] })),
];
