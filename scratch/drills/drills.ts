import { crescent, type Drill, L, legion, O, ring, rows, type Unit, wedge } from "./demo.ts";
export const bare = (): [number, number][] => { const o: [number, number][] = []; for (let x = -1700; x <= 1700; x += 55) for (let y = -1000; y <= 1000; y += 55) o.push([O[0] + x, O[1] + y]); return o; };
const N = 90, S = 270, E = 0, W = 180;
const HOW = ["lie", "sink", "break", "fade"] as const;
const death: Unit[] = HOW.flatMap((how, i) => {
  const x = (i - 1.5) * 430;
  const falls = [2, 3.4, 4.9, 6.2, 7.8, 9.2, 10.5, 12, 13.4].map((t) => ({ t: t + 0.12 * i, how }));
  return [
    { id: `a${i}`, side: "gauls", piece: "gauls" as const, n: 25, loose: 0.12, falls, fights: [[0.5, 99]] as [number, number][], keys: [{ t: 0, at: [x, 30] as [number, number], face: S, shape: rows(5) }, { t: 6.5, at: [x, 95] as [number, number], face: S, pace: 0.35 }, { t: 12, at: [x, 160] as [number, number], face: S, pace: 0.35 }] },
    { id: `b${i}`, side: "carthage", piece: "foot" as const, n: 25, fights: [[0.5, 99]] as [number, number][], keys: [{ t: 0, at: [x, -42] as [number, number], face: N, shape: rows(5) }, { t: 8, at: [x, -5] as [number, number], face: N, pace: 0.3 }] },
  ];
});
const sh = (n: number, at: [number, number], face: number, shape: Unit["keys"][0]["shape"], extra: Partial<Unit> = {}): Unit => ({ id: `u${at}`, side: "rome", piece: "foot", n, keys: [{ t: 0, at, face, shape: shape! }], ...extra });
export const DRILLS: Record<string, Drill> = {
  death: { end: 22, units: death },
  shapes: { end: 1, units: [
    sh(25, [-1050, 330], N, rows(5)), sh(25, [-420, 330], N, rows(9)), sh(25, [200, 330], N, rows(3)), sh(25, [840, 330], N, crescent(9, 1.7), { side: "gauls", piece: "gauls" }),
    sh(24, [-1050, -230], N, legion()), sh(21, [-420, -230], N, wedge), sh(25, [230, -330], N, ring), sh(25, [840, -230], N, rows(5, 1.75), { loose: 0.3 }),
  ] },
  approach: { end: 16, gear: true, units: [-1, 0, 1].flatMap((i): Unit[] => [
    sh(25, [i * 290, 30], S, rows(5), { id: `r${i}`, gear: "scutum", fights: [[0, 99]], falls: [{ t: 9 + i, how: "lie" }] }),
    sh(25, [i * 290, -44], N, rows(5), { id: `g${i}`, side: "gauls", piece: "gauls", gear: "gaul", loose: 0.12, fights: [[0, 99]], falls: [3, 6, 8.5, 11, 13.2].map((t) => ({ t: t + i * 0.7, how: "lie" as const })) }),
  ]) },
  relief: { end: 22, units: [
    ...[-1, 0, 1].flatMap((i): Unit[] => { const x = i * 560; return [
      { id: `h${i}`, side: "rome", piece: "foot", n: 15, fights: [[0, 9]], falls: [1.5, 3.4, 5.2, 7].map((t) => ({ t: t + i * 0.4, how: "lie" as const })), keys: [{ t: 0, at: [x, 0], face: N, shape: rows(5) }, { t: 9.5, at: [x, -420], face: N, pace: 0.85 }] },
      { id: `p${i}`, side: "rome", piece: "foot", n: 15, fights: [[8, 99]], keys: [{ t: 0, at: [x + 280, -330], face: N, shape: rows(5) }, { t: 5.5, at: [x + 280, 0], face: N, pace: 0.85 }] },
    ]; }),
    ...[-1, 0, 1, 2].map((i): Unit => ({ id: `c${i}`, side: "carthage", piece: "foot", n: 15, fights: [[0, 99]], falls: i === 2 ? [] : [{ t: 4 + i, how: "lie" }, { t: 13 + i, how: "lie" }], keys: [{ t: 0, at: [i * 375 - 180, 74], face: S, shape: rows(7) }] })),
  ] },
  join: { end: 16, units: [
    { id: "a", side: "carthage", piece: "foot", n: 14, fights: [[0, 99]], falls: [1.5, 3.2, 5].map((t) => ({ t, how: "lie" as const })), keys: [{ t: 0, at: [0, 0], face: N, shape: rows(5) }] },
    { id: "b", side: "carthage", piece: "foot", n: 15, fights: [[8, 99]], keys: [{ t: 0, at: [430, -430], face: N, shape: rows(5) }, { t: 1, at: [430, -300], face: 150, pace: 0.9 }, { t: 3.2, at: [0, -180], face: N, pace: 0.95 }] },
    { id: "g", side: "gauls", piece: "gauls", n: 25, loose: 0.12, fights: [[0, 99]], falls: [4, 9, 11, 13].map((t) => ({ t, how: "lie" as const })), keys: [{ t: 0, at: [0, 74], face: S, shape: rows(5) }] },
  ] },
  flank: { end: 24, units: [
    { id: "f", side: "carthage", piece: "foot", n: 25, fights: [[0, 99]], keys: [{ t: 0, at: [-150, -44], face: N, shape: rows(5) }] },
    { id: "r", side: "rome", piece: "foot", n: 20, fights: [[0, 99]], falls: [5, 13].map((t) => ({ t, how: "lie" as const })), keys: [{ t: 0, at: [-178, 30], face: S, shape: rows(4) }] },
    { id: "s", side: "rome", piece: "foot", n: 5, fights: [[0, 99]], falls: [8.6, 10.2, 19].map((t) => ({ t, how: "lie" as const })), keys: [{ t: 0, at: [-39, 30], face: S, shape: rows(1) }, { t: 5.2, at: [-14, 130], face: E, shape: rows(5) }] },
    { id: "k", side: "carthage", piece: "horse", n: 12, fights: [[6, 12], [17, 99]], keys: [{ t: 0, at: [900, 520], face: 215, shape: rows(4, 1.2, 1.28) }, { t: 1, at: [430, 190], face: 200, pace: 2.6 }, { t: 4, at: [75, 125], face: W, pace: 2.8 }, { t: 11.2, at: [560, 330], face: 20, pace: 2.2 }, { t: 15, at: [75, 125], face: W, pace: 2.8 }] },
  ] },
  reshape: { end: 26, units: [
    { id: "u", side: "rome", piece: "foot", n: 24, keys: [{ t: 0, at: [0, 60], face: N, shape: rows(6) }, { t: 2, at: [0, 60], face: N, shape: rows(12) }, { t: 7, at: [0, 200], face: N, shape: rows(3) }, { t: 13, at: [0, 60], face: N, shape: legion() }, { t: 19, at: [0, -40], face: N, shape: ring }] },
  ] },
  ratio: { end: 1, units: [
    ...Array.from({ length: 16 }, (_, i): Unit => ({ id: `r${i}`, side: "rome", piece: "foot", n: 25, keys: [{ t: 0, at: [430 + ((i % 8) - 3.5) * 285, -230 - Math.floor(i / 8) * 300], face: N, shape: rows(5) }] })),
    ...[0, 1, 2, 3].map((i): Unit => ({ id: `m${i}`, side: i % 3 ? "gauls" : "carthage", piece: i % 3 ? "gauls" : "foot", n: 25, loose: i % 3 ? 0.12 : 0, keys: [{ t: 0, at: [430 + (i - 1.5) * 285, i % 3 ? 130 : 200], face: S, shape: rows(5) }] })),
    ...[-1, 1].flatMap((w) => [0, 1].map((i): Unit => ({ id: `l${w}${i}`, side: "carthage", piece: "foot", n: 25, keys: [{ t: 0, at: [430 + w * (760 + i * 285), 330], face: S, shape: rows(5) }] }))),
    ...[[-1, 1], [1, 2]].map(([w, k], j): Unit => ({ id: `q${j}`, side: "rome", piece: "horse", n: k! * 10, keys: [{ t: 0, at: [430 + w! * 1500, -300], face: N, shape: rows(k! * 2 + 2, 1.2, 1.28) }] })),
    ...[-1, 1].map((w): Unit => ({ id: `z${w}`, side: "carthage", piece: "horse", n: 25, keys: [{ t: 0, at: [430 + w * 1500, 330], face: S, shape: rows(6, 1.2, 1.28) }] })),
  ] },
  kinds: { end: 1, gear: true, units: [
    sh(20, [-560, 60], S, rows(5), { gear: "scutum" }), sh(20, [-190, 60], S, rows(5), { side: "gauls", piece: "gauls", gear: "gaul", loose: 0.12 }), sh(20, [190, 60], S, rows(5), { side: "carthage", gear: "punic" }), 
    sh(20, [560, 60], S, rows(5), { side: "carthage", gear: "scutum" }),
  ] },
  wall: { end: 1, gear: true, units: [
    sh(25, [-420, 60], S, rows(5), { gear: "scutum" }), sh(25, [0, 60], S, rows(5, 1.02), { side: "gauls", piece: "gauls", gear: "gaul", hold: "wall" }), sh(25, [420, 60], S, rows(5, 1.02), { gear: "scutum", hold: "roof" }),
  ] },
};
