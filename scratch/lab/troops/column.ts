/**
 * node column.ts OUT (with LAND set): an army over the Col Clapier, twice, on the same way in the same time: by the studio's own code (src/scene/host.ts)
 * and as men who walk behind each other. One unit is a man of 1.75 m as the campaign map draws him, so 1 unit is about 68 m of land.
 */
import { mkdirSync, writeFileSync } from "node:fs"; import style from "../../../data/block-style.json" with { type: "json" };
import { momentOf, resolve, type SceneFile, type Script } from "../../../src/scene/model.ts"; import { marching } from "../../../src/scene/blocks.ts"; import { H } from "../../../src/scene/blocks.ts"; import { march, packOf } from "../../../src/scene/column.ts";
import { along, height, LONG, route, slopes } from "./land.ts"; import { DT, newFeet, POSE, type Walks, walkOn } from "./sim.ts";
const out = process.argv[2]!, WIDE = 14000, U = (0.0085 * WIDE) / 1.75, SECONDS = 60, F = SECONDS * 30, S0 = 7000, S1 = 10300, GO = 2, THERE = 25, RAISE = 1.25, LOW = 1500, FOOT = 38000, HORSE = 8000;
mkdirSync(out, { recursive: true });
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const hz = (x: number, y: number) => ((height(x * U, y * U) - LOW) * RAISE) / U;
/** The ground between its cells, or a man would hop. */
const up = (x: number, y: number) => { const c = 20 / U, [i, j] = [Math.floor(x / c), Math.floor(y / c)], [u, v] = [x / c - i, y / c - j]; return (hz(i * c, j * c) * (1 - u) + hz((i + 1) * c, j * c) * u) * (1 - v) + (hz(i * c, (j + 1) * c) * (1 - u) + hz((i + 1) * c, (j + 1) * c) * u) * v; };

// ---- As today
const script = { title: "t", beats: [{ id: "k", text: "Sie gehen.", see: "They march", pace: { seconds: SECONDS + 4, sentences: [0] } }] } as unknown as Script;
const mid = along((S0 + S1) / 2);
const scene = resolve({ format: 1, title: "t", script: "t", stage: "toy", route: { id: "col-clapier", keys: [] }, timing: { words_per_minute: 120, pause: 0, tail: 1, how: "test" }, camera: [{ at: "k", look: [mid.x, mid.y], width_km: WIDE / 1000 }], texts: [], troops: [{ at: "k", look: "men" }],
  groups: [{ id: "h", element: "counter.column", side: "carthage", for: "x", count: 1, basis: "invented", men: [{ at: "k", foot: FOOT, horse: HORSE, assume: "test" }], keys: [{ at: "k", seconds: 0, along: [S0 / LONG, S0 / LONG], alpha: 1 }, { at: `k +${GO}`, seconds: THERE - GO, along: [S1 / LONG, S1 / LONG], ease: "linear" }] }] } as unknown as SceneFile, script, route);
const flat = { map: true, height: () => 0, shore: () => 12800 };
const old: number[][][] = [];
for (let k = 0; k < F; k++) old.push((momentOf(scene, k / 30).marks.length ? marching(scene, scene.file.groups[0]!, momentOf(scene, k / 30).marks[0]!, k / 30, WIDE, flat) : []).filter((w) => w.id >= 0).map((w) => [w.id, w.x / U, w.y / U, -w.h, w.go, w.shown, w.pack ? 2 : w.horse ? 1 : 0]));
const ids = [...new Set(old.flat().map((w) => w[0]!))].sort((a, b) => a - b), N = ids.length;

// ---- Man behind man
const men = Math.round(FOOT / 500), ride = Math.round(HORSE / 500), plan = march(men, ride, packOf(men + ride), false).sort((a, b) => a.back - b.back);
const G = (style.campaign.men.gap * WIDE) / U;
interface Walker extends Walks { s: number; q: number; vs: number; vq: number; kind: number; unit: number; lane: number; rank: number; own: number[]; cs: number; cq: number; ds: number; dq: number; on: boolean; home: boolean }
let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const s0 = S0 / U, s1 = S1 / U;
/** The way without its smallest bends: places beside a sharp bend would fall on each other. */
const line = Array.from({ length: Math.ceil((LONG / U) * 4) + 1 }, (_, i) => { const l = Array.from({ length: 17 }, (_, j) => along((i / 4 + (j - 8) * 0.75) * U)); return [l.reduce((a, p) => a + p.x, 0) / 17 / U, l.reduce((a, p) => a + p.y, 0) / 17 / U] as const; });
const at = (s: number, q: number) => {
  const f = (v: number) => { const i = clamp(Math.floor(v * 4), 0, line.length - 2), u = clamp(v * 4 - i); return [line[i]![0] * (1 - u) + line[i + 1]![0] * u, line[i]![1] * (1 - u) + line[i + 1]![1] * u] as const; };
  const [p, a, b] = [f(s), f(s - 2.5), f(s + 2.5)], h = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return { x: p[0] - Math.sin(h) * q, y: p[1] + Math.cos(h) * q, h };
};
/** How many go side by side: the steeper the hillside and the climb, the fewer. How wide the path was nobody knows: a guess from the slope. */
const files = (s: number) => { let n = 0; for (const d of [-60, 0, 60]) { const { up, across } = slopes(s * U + d); n += clamp(5 - 8 * Math.max(0, across - 0.12) - 5 * Math.max(0, up - 0.12), 2.4, 5) / 3; } return n; };
/** Uphill is slower: Tobler's function, as the studio's routes use it, softened by half. */
const pace = (s: number) => Math.sqrt(Math.exp(-3.5 * Math.abs(clamp(slopes(s * U).up, -0.3, 0.4) + 0.05)) / Math.exp(-0.175));
const tab = Array.from({ length: Math.ceil(LONG / U) + 1 }, (_, i) => [files(i), pace(i)]), pick = (s: number, c: number) => { const i = clamp(Math.floor(s), 0, tab.length - 2), u = clamp(s - i); return tab[i]![c]! * (1 - u) + tab[i + 1]![c]! * u; };
const units = [...Map.groupBy(plan, (p) => p.unit).values()];
const all: Walker[] = units.flatMap((u, n) => {
  // The camp lies on both sides of the way, the first to go at its gate; the same at the other end, the first to come farthest on.
  const side = n % 2 ? -1 : 1, row = n >> 1, rows = Math.ceil(units.length / 2);
  return u.map((p, i) => {
    const w = 5, [a, b] = [Math.floor(i / w), i % w], horse = p.kind === "f" ? 1 : 1.6, own = Array.from({ length: 6 }, R);
    const cs = s0 - 1 - row * 7 - a * G * horse * 1.05 + (own[0]! - 0.5) * 0.25, cq = side * (2.2 + b * G * horse * 1.05) + (own[1]! - 0.5) * 0.25;
    const ds = s1 + (rows - 1 - row) * 7 - a * G * horse * 1.05 + (own[2]! - 0.5) * 0.3, dq = side * (2.2 + (w - 1 - b) * G * horse * 1.05) + (own[3]! - 0.5) * 0.3;
    const c = at(cs, cq);
    return { ...c, h: c.h + (own[4]! - 0.5) * 2.5, vx: 0, vy: 0, phase: R() * 6.28, guard: 0, feet: newFeet(c.x, c.y, c.h), s: cs, q: cq, vs: 0, vq: 0, kind: p.kind === "f" ? 0 : p.kind === "h" ? 1 : 2, unit: n, lane: (p.lane * WIDE) / U / (G * 5), rank: p.row, own, cs, cq, ds, dq, on: false, home: false };
  });
});
const N2 = all.length, V0 = ((S1 - S0) / U / (THERE - GO)) * 1.13, frames: Float32Array[] = [];
const pose = (o: Float32Array, i: number, x: number, y: number, h: number, lean: number, feet: number[][], kind: number, go: number, own: number) => o.set([x, y, h, lean, 0, 0, 0, ...feet[0]!, ...feet[1]!, 0, 0, 0, 0, go, 0, own, up(x, y), kind], i * POSE);
for (let k = 0; k < F * 2; k++) {
  const t = k * DT;
  if (k % 2 === 0) { const o = new Float32Array(N2 * POSE); all.forEach((m, i) => pose(o, i, m.x, m.y, m.h, 0.04 * Math.hypot(m.vx, m.vy) + 0.35 * Math.max(0, slopes(m.s * U).up) * Math.min(1, m.vs), m.feet.map((f) => [f.x, f.y, up(f.x, f.y) + (f.up ? 0.1 * Math.sin(Math.PI * f.u) : 0)]), m.kind, 1, m.own[5]!)); frames.push(o); }
  // A unit sets off when the one before it has gone by.
  units.forEach((_, n) => { const mine = all.filter((m) => m.unit === n), before = all.filter((m) => m.unit === n - 1); if (!mine[0]!.on && t > GO && before.every((m) => m.on && m.s > mine[0]!.cs + 2.5 && (m.home || Math.abs(m.q) < 2.2))) mine.forEach((m) => (m.on = true)); });
  for (const m of all) {
    if (!m.on) continue;
    const wide = ((pick(m.s + 1.2, 0) - 1) * G * 1.05) / 2, own = 0.96 + 0.1 * m.own[0]!, end = m.ds - m.s < 5 || m.home;
    let want = V0 * pick(m.s, 1) * own * (m.kind === 2 && pick(m.s, 1) < 0.8 ? 0.92 : 1), q = clamp(m.lane * wide * 2, -wide, wide) + 0.12 * Math.sin(t * (0.3 + 0.3 * m.own[1]!) + 6 * m.own[2]!);
    // Out of the camp by rows; whoever is still beside the way goes to it first.
    if (!end && Math.abs(m.q) > wide + 0.8) want *= clamp(1.25 - 0.3 * (Math.abs(m.q) - wide), 0.5, 1);
    if (end) { m.home = true; want = clamp((m.ds - m.s) * 0.9, -1, want); q = m.dq * clamp(1.3 - Math.max(0, m.ds - m.s) / 5); }
    // He keeps his distance to whoever goes before him, the first of a unit a larger one: he sees him slow down and slows down too.
    let room = Infinity; const horse = m.kind ? 1.5 : 1;
    for (const o of all) if (o !== m && o.on && o.s > m.s && o.s - m.s < 5 && Math.abs(o.q - m.q) < 0.5 * G + 0.12 && !(o.home && !m.home && Math.abs(o.q) > wide + 0.5)) room = Math.min(room, o.s - m.s - G * (o.kind ? 1.6 : horse) * (o.unit !== m.unit && !m.home ? 2.1 : 1) + 0.9 * (o.vs - 0) * 0.45);
    if (room < Infinity) want = Math.min(want, Math.max(0, room) / 0.45);
    m.vs += clamp((want - m.vs) * 3, -3.2, 2) * DT; m.vq += clamp((clamp((q - m.q) * 1.6, -2, 2) - m.vq) * 4, -2.5, 2.5) * DT;
  }
  for (const m of all) if (m.on) { m.s += m.vs * DT; m.q += m.vq * DT; }
  for (let it = 0; it < 4; it++) for (let i = 0; i < N2; i++) for (let j = i + 1; j < N2; j++) {
    const [a, b] = [all[i]!, all[j]!], ds = a.s - b.s; if (ds > 1.6 || ds < -1.6) continue;
    const dq = a.q - b.q, long = a.kind || b.kind ? 1.75 : 1, d = Math.hypot(ds / long, dq), D = G * 0.86; if (d >= D) continue;
    const e = ((D - d) / (d || 1)) * 0.1, [wa, wb] = a.on === b.on ? [1, 1] : a.on ? [2, 0] : [0, 2];
    // On a path one gives way to the side, not backwards.
    a.s += ds * e * 0.5 * wa; b.s -= ds * e * 0.5 * wb; a.q += dq * e * wa; b.q -= dq * e * wb;
  }
  for (const m of all) {
    const to = at(m.s, m.q), p = { x: m.x + (to.x - m.x) * 0.16, y: m.y + (to.y - m.y) * 0.16, h: to.h }, [vx, vy] = [(p.x - m.x) / DT, (p.y - m.y) / DT]; m.vx += (vx - m.vx) * 0.12; m.vy += (vy - m.vy) * 0.12; m.x = p.x; m.y = p.y;
    const v = Math.hypot(m.vx, m.vy), look = v > 0.3 ? Math.atan2(m.vy, m.vx) : m.home || !m.on ? p.h + (m.own[4]! - 0.5) * 2.5 + 0.4 * Math.sin(t * 0.3 + 6 * m.own[3]!) : m.h;
    m.h += clamp(wrap(look - m.h) * 5, -4, 4) * DT;
    walkOn(m, 0.35, m.own[5]!, (f) => { for (const o of all) if (o.unit === m.unit && o !== m && Math.abs(o.s - m.s) < 1 && Math.abs(o.q - m.q) < 1) f(o.phase); });
  }
}
// ---- Both as poses, padded to one length; who is not there lies far away
const L = Math.max(N, N2), one = new Float32Array(L * POSE * F), two = new Float32Array(L * POSE * F);
old.forEach((list, k) => { const o = one.subarray(k * L * POSE, (k + 1) * L * POSE); for (let i = 0; i < L; i++) o[i * POSE] = 1e5; for (const [id, x, y, h, go, , kind] of list as [number, number, number, number, number, number, number][]) { const i = ids.indexOf(id), ph = (k / 30 / 0.42 + H(id * 4, 8) * 2) * Math.PI, sw = Math.sin(ph) * 0.62 * go, [c, q] = [Math.cos(h), Math.sin(h)]; pose(o, i, x, y, h, 0.1 * go, [1, -1].map((s) => { const f = Math.sin(sw * s) * 0.79, [a, b] = [x + c * f - q * 0.15 * s, y + q * f + c * 0.15 * s]; return [a, b, up(x, y) + (1 - Math.cos(sw)) * 0.79]; }), kind, 1, H(id, 13)); } });
frames.forEach((f, k) => { const o = two.subarray(k * L * POSE, (k + 1) * L * POSE); for (let i = 0; i < L; i++) o[i * POSE] = 1e5; o.set(f); });
writeFileSync(`${out}/today.bin`, one); writeFileSync(`${out}/new.bin`, two);
function measure(p: Float32Array) {
  const g = (k: number, i: number, c: number) => p[(k * L + i) * POSE + c]!; let [most, sum, jerk, spin, n, slip, way] = [0, 0, 0, 0, 0, 0, 0];
  for (let k = 2; k < F; k++) { let now = 0;
    for (let i = 0; i < L; i++) { if (g(k, i, 0) > 9e4 || g(k - 1, i, 0) > 9e4 || g(k - 2, i, 0) > 9e4) continue; n++;
      const v = [0, 1].map((c) => (g(k, i, c) - g(k - 1, i, c)) * 30), w = [0, 1].map((c) => (g(k - 1, i, c) - g(k - 2, i, c)) * 30), d = Math.hypot(v[0]!, v[1]!) / 30;
      if (Math.hypot(v[0]! - w[0]!, v[1]! - w[1]!) * 30 > 8) jerk++; if (Math.abs(wrap(g(k, i, 2) - g(k - 1, i, 2))) * 30 > 6.5) spin++;
      if (d * 30 > 0.4) { way += d; const s = (c: number) => Math.hypot(g(k, i, c) - g(k - 1, i, c), g(k, i, c + 1) - g(k - 1, i, c + 1)); slip += Math.min(s(7), s(10)); }
      if (k % 5 === 0) for (let j = i + 1; j < L; j++) if (Math.hypot(g(k, i, 0) - g(k, j, 0), g(k, i, 1) - g(k, j, 1)) < 0.4) now++; }
    sum += now; most = Math.max(most, now); }
  return { "pairs inside each other, mean": +(sum / (F / 5)).toFixed(1), "at worst": most, "seconds beyond a human's push, per man and minute": +((jerk / n) * 60).toFixed(2), "seconds of spinning, per man and minute": +((spin / n) * 60).toFixed(2), "cm the standing foot slides per metre": +((slip / way) * 100).toFixed(1) };
}
const [a, b] = [measure(one), measure(two)]; console.table({ today: a, new: b }); writeFileSync(`${out}/measured.json`, JSON.stringify({ today: a, new: b }, null, 1));
for (const t of [0, 5, 10, 20, 30, 40, 50, 59]) { const s = all.length && frames[t * 30]!; console.log(t, "men today", old[t * 30]!.length, "new", N2, s ? "" : ""); }
console.log("last man home", all.filter((m) => m.home).length, "of", N2, "span", Math.min(...all.map((m) => m.s)).toFixed(0), Math.max(...all.map((m) => m.s)).toFixed(0), "s0", s0.toFixed(0), "s1", s1.toFixed(0), "V0", V0.toFixed(2));
// The land of the picture, every 20 m
const box = { w: 620, h: 420, i: 270, j: 260 }, z = new Float32Array(box.w * box.h);
for (let j = 0; j < box.h; j++) for (let i = 0; i < box.w; i++) z[j * box.w + i] = hz((-36000 + (box.i + i) * 20) / U, (17000 - (box.j + j) * 20) / U);
writeFileSync(`${out}/land.bin`, z);
const c = along(8300), sides = Array(L).fill(2), [x, y] = [c.x / U + 6, c.y / U - 1];
writeFileSync(`${out}/../column.json`, JSON.stringify({ fine: 0.6, px: 0.75, sides, bins: ["today.bin", "new.bin"], labels: ["Today: the studio’s column over the Col Clapier", "New trial: man behind man, the path sets how many abreast"], far: 85, land: { w: box.w, h: box.h, west: (-36000 + box.i * 20) / U, north: (17000 - box.j * 20) / U, cell: 20 / U }, cam: [[0, x, y, 108, 60, 0, up(x, y)]] }));
if (process.env.DEBUG) { units.forEach((_, n) => { const m = all.filter((q) => q.unit === n); console.log(n, m.length, m[0]!.kind, m.map((q) => `${q.on ? "" : "x"}${q.s.toFixed(0)}/${q.q.toFixed(1)}`).join(" ")); }); }
if (process.env.DEBUG) for (let k = 0; k < F; k += 90) { const p = two.subarray(k * L * POSE), hit: string[] = []; for (let i = 0; i < N2; i++) for (let j = i + 1; j < N2; j++) if (Math.hypot(p[i * POSE]! - p[j * POSE]!, p[i * POSE + 1]! - p[j * POSE + 1]!) < 0.4) hit.push(`${all[i]!.unit}${all[j]!.unit}`); console.log(k / 30, hit.length, Object.entries(Object.groupBy(hit, (q) => q)).map(([a, b]) => `${a}:${b!.length}`).join(" ")); }
{ const gone = (p: Float32Array, i: number, k: number) => Math.hypot(p[(k * L + i) * POSE]! - p[((F - 1) * L + i) * POSE]!, p[(k * L + i) * POSE + 1]! - p[((F - 1) * L + i) * POSE + 1]!); const done = (p: Float32Array, n: number) => { for (let k = 0; k < F; k++) { let far = 0; for (let i = 0; i < n; i++) if (gone(p, i, k) > 1.5) far++; if (far < 0.1 * n) return k / 30; } return Infinity; }; console.log("nine in ten are where they end: today", done(one, N).toFixed(0), "s, new", done(two, N2).toFixed(0), "s"); }
