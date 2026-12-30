/** The invented fight of the trial: three units of each side, 96 men each. No battle of a film. */
import { type Order } from "./sim.ts";
const R = (id: string, y: number, dx: number, way: Order["way"], men: number): Order => ({ id, side: 0, files: 12, ranks: 8, at: [-19 + dx, y], h: 0, way, lose: { from: 13, to: 36, men } });
const B = (id: string, y: number, dx: number, t: number, spot: number, men: number): Order => ({ id, side: 1, files: 12, ranks: 8, at: [6 + dx, y], h: Math.PI, way: [{ t: 7, to: [-1 + dx, y], pace: 1.3 }], lose: { from: 12, to: t, men }, breaks: { t, spot } });
export const SECONDS = 48;
export const FIGHT: Order[] = [
  R("r1", 15.5, -1, [{ t: 0.6, to: [30, 15.5], pace: 1.35 }], 5), R("r2", 0, 0, [{ t: 0.3, to: [30, 0], pace: 1.35 }], 6), R("r3", -15.5, -2, [{ t: 0.9, to: [30, -15.5], pace: 1.4 }], 4),
  B("b1", 15.5, 1, 37.5, 1, 9), B("b2", 0, 0, 36, 1, 11), B("b3", -15.5, 0.5, 34, 1, 12),
];
