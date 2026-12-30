/** The invented fights of the trial: no battle of a film. */
import type { Order, Unit, Kind } from "./sim.ts";
const Y = [100, 0, -100];
/** The test fight: three units of foot against three; horse comes round the open end; the line rolls up from there. */
export const FIGHT: Order = { seconds: 42, seed: 4,
  units: [
    ...Y.map((y, i): Unit => ({ id: `c${i}`, side: "C", kind: "foot", way: [[-112, y], [200, y]], go: 0.4 + [0.5, 0, 0.9][i]!, on: `r${i}`, follow: 4.5, lose: { n: 3, from: 12, to: 27 } })),
    ...Y.map((y, i): Unit => ({ id: `r${i}`, side: "R", kind: "foot", way: [[105, y], [-200, y]], go: 0.8, halt: 60, lose: { n: [6, 7, 8][i]!, from: 11, to: [35, 32, 26][i]!, ...(i === 2 ? { burst: { n: 3, t: 21.65 } } : {}) }, breaks: { t: [33.5, 30, 25.5][i]!, spot: 1, to: [1, 0.25 * (1 - i)] } })),
    { id: "h", side: "C", kind: "horse", way: [[-230, -243], [-90, -253], [40, -240], [82, -198], [86, -100]], go: 6.5, on: "r2", off: { after: 4.6, way: [[175, -170], [250, -90], [330, 40]] } },
  ],
  shoves: [
    ...[0, 1, 2].flatMap((i) => [13, 17.2, 21.6].map((t, k) => ({ t: t + 0.5 * i, by: k === 1 && i !== 2 ? `r${i}` : `c${i}`, on: k === 1 && i !== 2 ? `c${i}` : `r${i}`, d: k === 1 && i !== 2 ? 9 : 13 }))),
    ...[0, 1].flatMap((i) => [25.6, 28.8].map((t) => ({ t: t + 0.4 * i, by: `c${i}`, on: `r${i}`, d: 12 }))), { t: 32, by: "c0", on: "r0", d: 12 }, { t: 21.75, by: "h", on: "r2", d: 15 }, { t: 24, by: "h", on: "r2", d: 9 },
  ] };
export const MARCH: Order = { seconds: 12, units: [{ id: "a", side: "C", kind: "foot", way: [[-150, 0], [200, 0]], go: 0.8, halt: 105 }], shoves: [] };
/** One unit of legion that is attacked by each kind in turn. */
const line = (n: number, t: number, spot = 1): Unit => ({ id: "r", side: "R", kind: "foot", way: [[60, 0], [-200, 0]], lose: { n, from: t - 6, to: t + 2 }, breaks: { t, spot, to: [1, 0] } });
const shove = (list: [number, number][]) => list.map(([t, d]) => ({ t, by: d > 0 ? "a" : "r", on: d > 0 ? "r" : "a", d: Math.abs(d) }));
const at = (kind: Kind, more: Partial<Unit> = {}): Unit => ({ id: "a", side: kind === "gauls" ? "G" : "C", kind, way: [[-150, 0], [200, 0]], go: 0.4, on: "r", ...more });
export const KINDS: Record<string, Order> = {
  foot: { seconds: 14, units: [at("foot", { way: [[-20, 0], [200, 0]] }), { ...line(3, 99), lose: { n: 3, from: 9, to: 13 } }], shoves: shove([[8.6, 9], [11.6, 9]]) },
  gauls: { seconds: 14, units: [at("gauls", { way: [[-48, 0], [200, 0]] }), { ...line(3, 99), lose: { n: 3, from: 7, to: 11 } }], shoves: shove([[7.6, 10], [9.6, 6], [12, -7]]) },
  legion: { seconds: 14, units: [{ id: "a", side: "R", kind: "legion", way: [[-18, 0], [200, 0]], go: 0.4, on: "r" }, { ...line(3, 99), side: "G", kind: "gauls", lose: { n: 3, from: 9, to: 13 } }], shoves: shove([[8.8, 7], [10.8, 7], [12.8, 7]]) },
  horse: { seconds: 14, units: [at("horse", { way: [[-95, -10], [200, 0]], off: { after: 1.1, way: [[-60, 90], [-150, 80], [-190, 0]] } }), { ...line(2, 99), lose: { n: 2, from: 6, to: 9 } }], shoves: [] },
  numidians: { seconds: 14, units: [at("numidians", { way: [[-200, 0], [200, 0]], go: 0, ring: { at: [-52, 0], r: [40, 62] } }), { ...line(2, 99), lose: { n: 2, from: 6, to: 12 } }], shoves: [] },
  elephants: { seconds: 14, units: [at("elephants", { way: [[-22, 0], [300, 0]], through: true, go: 0 }), { ...line(0, 99), lose: undefined }], shoves: [] },
};
/** Closed in on four sides: the gaps go, nobody inside can move. */
export const RING: Order = { seconds: 22, seed: 2,
  units: [
    { id: "r", side: "R", kind: "legion", way: [[50, 0], [250, 0]], lose: { n: 14, from: 8, to: 21 } },
    { id: "f", side: "G", kind: "gauls", way: [[128, 0], [-200, 0]], go: 0.3, on: "r" },
    { id: "l", side: "C", kind: "foot", way: [[0, 165], [0, -200]], go: 0.6, on: "r" },
    { id: "s", side: "C", kind: "foot", way: [[0, -165], [0, 200]], go: 1.2, on: "r" },
    { id: "b", side: "C", kind: "horse", way: [[-250, 0], [200, 0]], go: 5.2, on: "r" },
  ],
  shoves: [13.4, 16, 18.6].flatMap((t, i) => ["f", "l", "s", "b"].map((by, k) => ({ t: t + 0.4 * k, by, on: "r", d: 8 - i }))) };
/** The same order with nine large blocks for every unit of foot; of 25 fallen in small blocks 9 are left. */
export const large = (o: Order): Order => ({ ...o, units: o.units.map((u) => (u.kind === "foot" ? { ...u, kind: "big" as const, ...(u.lose ? { lose: { ...u.lose, n: Math.round((u.lose.n * 9) / 25), ...(u.lose.burst ? { burst: { ...u.lose.burst, n: 1 } } : {}) } } : {}) } : u)) });
