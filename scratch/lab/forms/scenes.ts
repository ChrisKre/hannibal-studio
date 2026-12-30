/** Three invented trials after passages of Caesar. No place, no real numbers; flat ground. */
import { type Order } from "../arms/world.ts"; import { formation } from "./sheet.ts";
const foot = (o: Partial<Order> & Pick<Order, "id" | "side" | "at">): Order => ({ foe: o.side ? 0 : 1, kind: 0, files: 12, ranks: 6, h: o.side ? Math.PI : 0, room: [1.0, 1.25], arm: "sword", shield: 2, plan: "stand", ...o });
export const SECONDS = { phalanx: 30, tortoise: 44, ring: 44 };
/** Romans against a wall of shields: with javelins first, or with no time for them. */
export const phalanx = (javelins: boolean): Order[] => [
  foot({ id: "rome", side: 0, at: [-24, 0], files: 18, ranks: 5, room: [1.05, 1.2], plan: "attack", go: 0.2, pace: 1.3, ammo: javelins ? 2 : 1, every: 1.6, volley: { at: javelins ? 17 : 15, ranks: 2, ...(javelins ? {} : { none: true }) }, lose: [javelins ? 3 : 6, 12, 30], ...(javelins ? {} : { leap: 4 }) }),
  javelins
    ? foot({ id: "helvetii", side: 1, at: [8, 0], files: 26, ranks: 6, room: [1.05, 1.25], form: formation("caesar", "helvetii", "phalanx", -58), plan: "attack", go: 0.2, pace: 0.7, lose: [10, 8, 30] })
    : foot({ id: "germans", side: 1, at: [14, 0], files: 26, ranks: 6, room: [1.0, 1.3], form: formation("caesar", "germans", "phalanx", -58), late: 14, plan: "attack", go: 0, pace: 2.6, lose: [5, 12, 30] }),
];
/** 48 men up to a rampart from which javelins and stones come: under one roof, or each for himself. */
export const tortoise = (roof: boolean): Order[] => [
  foot({ id: "seventh", side: 0, at: [-34, 0], files: 6, ranks: 8, room: [1.15, 1.35], ...(roof ? { form: formation("caesar", "romans", "tortoise", -54), late: 2.5 } : {}), plan: "attack", go: roof ? 6 : 2, pace: roof ? 1.0 : 1.3, stop: 31.8, lose: [roof ? 1 : 8, 8, 44] }),
  foot({ id: "above", side: 1, at: [0, 0], z: 2.4, files: 14, ranks: 1, room: [1.15, 1.2], arm: "javelin", shield: 1, ammo: 7, every: 4.2, go: 3 }),
  foot({ id: "stones", side: 1, at: [1.5, 0], z: 2.4, files: 13, ranks: 1, room: [1.15, 1.2], arm: "rock", shield: 0, ammo: 9, every: 3.6, go: 5 }),
];
/** A marching column is surrounded and forms a ring; it stays closed, or a part runs out. */
export const ring = (sally: boolean): Order[] => [
  foot({ id: "cohort", side: 0, at: [6, 0], files: 26, ranks: 3, room: [1.05, 1.25], form: formation("caesar", "romans", "ring", -54), late: 4, column: 4, plan: "ring", go: 0, pace: 1.3, lose: [sally ? 9 : 2, 14, 44], ...(sally ? { sally: [[16, 22, 20, 29]] as [number, number, number, number][] } : {}) }),
  ...([[1, 0.02, Math.PI - 0.02], [-1, Math.PI + 0.02, 2 * Math.PI - 0.02]] as const).map(([s, a0, a1], i) => foot({ id: `crowd${i}`, side: 1, at: [0, s * 34], files: 25, ranks: 3, h: -s * Math.PI / 2, room: [1.7, 2], arm: "javelin", shield: 1, ammo: 3, every: 8, plan: "mob", go: 1.5, dist: 13, arc: [a0, a1], lose: [sally ? 3 : 0, 20, 32] })),
];
