/**
 * Direction 1, the block that crumbles. A block is a thousand men; 46 leave the Rhone, 26 reach Italy (Polybius 3.60 and 3.56,
 * facts `army-at-the-rhone`, `army-reaches-italy`). Every man who is lost is one little cube that breaks off and stays behind.
 * Where on the way they were lost, and which block lost how many, nobody knows: shared out here.
 */
import * as T from "three"; import way from "/lab/way.json" with { type: "json" };
import { open, camera, frame, words, fadeEnds, jpg, u, q0 } from "/lab/stagepage.ts"; import { Kit, Cubes, SIDES, cl, sm, mix, hash } from "/lab/kit.ts";
const CUT1 = 9, CUT2 = 22, END = 36, B = 250, GAP = 285, FILES = 4;
const FIRST = q0.get("part") === "a";   // the Rhone is another ground of the studio: filmed by itself
const s = await open({ stage: FIRST ? "rhone-crossing" : "alps", end: END, width: 11, middle: FIRST ? [0, 0] : [-21750, 5350], light: [{ at: 0, light: "day" }, { at: CUT1, light: "evening" }, { at: CUT2, light: "golden" }] }), r = s.r, on = (x: number, y: number): number => r.on.height(x, y);
const kit = new Kit(r.scene, 80), cubes = new Cubes(r.scene, 60000);

// ---- the army: 38 blocks of foot, 8 of horse (longer), in four files; horse ahead and behind
const N = 46, horse = (b: number) => b < 8, sign = (b: number) => (horse(b) ? 2 : 1), LOST_F = 18000, LOST_H = 2000;
const row = (b: number) => Math.floor(b / FILES), file = (b: number) => (b % FILES) - (b >= 44 ? 0.5 : (FILES - 1) / 2);
const lost = new Array(N).fill(0); for (const [is, total] of [[true, LOST_H], [false, LOST_F]] as const) { const l = [...Array(N).keys()].filter((b) => horse(b) === is), w = l.map((b) => 0.55 + 0.9 * hash(b, 41)), sum = w.reduce((a, c) => a + c, 0); let left = total; l.forEach((b, i) => { lost[b] = i === l.length - 1 ? left : Math.min(left, Math.round((total * w[i]!) / sum)); left -= lost[b]; }); }

// ---- which cubes go first: corners and edges, in lumps, and never one from under another
const order: Int16Array[] = []; for (let b = 0; b < N; b++) {
  const key = new Float32Array(1000); const [px, pz] = [hash(b, 1) > 0.5 ? 1 : -1, hash(b, 2) > 0.5 ? 1 : -1];
  for (let i = 0; i < 1000; i++) { const [x, y, z] = [i % 10, Math.floor(i / 100), Math.floor(i / 10) % 10], q = [(x - 4.5) * px, (z - 4.5) * pz], lump = hash(b * 13 + Math.floor((x + b) / 3), Math.floor(y / 2) + 7 * b, Math.floor((z + 2 * b) / 3)); key[i] = 0.62 * y + 0.55 * q[0]! + 0.42 * q[1]! + 0.06 * (q[0]! ** 2 + q[1]! ** 2) + 5.5 * lump + 0.5 * hash(i, b); }
  for (let y = 8; y >= 0; y--) for (let c = 0; c < 100; c++) key[y * 100 + c] = Math.min(key[y * 100 + c]!, key[(y + 1) * 100 + c]! - 0.01);
  const o = [...Array(1000).keys()].sort((a, c) => key[c]! - key[a]!), rank = new Int16Array(1000); o.forEach((i, k) => (rank[i] = k)); order.push(rank);
}

// ---- the way
const P = way as [number, number][], L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1]! + Math.hypot(P[i]![0] - P[i - 1]![0], P[i]![1] - P[i - 1]![1]));
const TOP = L[P.findIndex((p, i) => i > 60 && Math.hypot(p[0] + 21750, p[1] - 5350) < 160)]!;
const along = (d: number) => { let i = 0; while (i < P.length - 2 && L[i + 1]! < d) i++; const f = cl((d - L[i]!) / (L[i + 1]! - L[i]!)), a = P[i]!, b = P[i + 1]!; return [mix(a[0], b[0], f), mix(a[1], b[1], f)] as const; };
const dirAt = (d: number) => { const a = along(d - 330), b = along(d + 330); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
const PLAIN: [number, number] = [31000, -1700], MEADOW: [number, number] = JSON.parse(q0.get("m") ?? "[-3500,-9000]");
type St = { x: number; y: number; z: number; h: number; up: T.Vector3 };
const stand = (x: number, y: number, h: number, walk: number, b: number): St => {
  const R = B * 0.42, [a, c, d, e] = [on(x + R, y), on(x - R, y), on(x, y + R), on(x, y - R)], up = new T.Vector3((c - a) / (2 * R), 2.6, (d - e) / (2 * R)).normalize(), step = Math.abs(Math.sin(walk * 0.021 + b * 1.7)) * 13 * cl(walk / 60);
  return { x, y, z: (a + c + d + e) / 4 - 14 + step, h, up: up.applyAxisAngle(new T.Vector3(Math.cos(h), 0, -Math.sin(h)), 0.035 * Math.sin(walk * 0.021 + b * 1.7)) };
};
const HEAD0 = TOP + 700, SPEED = 205;
const inPass = (b: number, t: number): St => { const d = HEAD0 + SPEED * (t - CUT1) - row(b) * GAP + 28 * (hash(b, 3) - 0.5), a = dirAt(d), [x, y] = along(d), o = -file(b) * GAP; return stand(x - Math.sin(a) * o, y + Math.cos(a) * o, a, 5000 + d, b); };
const inPlain = (b: number, t: number): St => { const go = sm(t, CUT2 - 5, CUT2 + 3.6), x = PLAIN[0] - row(b) * GAP + 5.5 * GAP - 1500 * (1 - go), y = PLAIN[1] - file(b) * GAP; return stand(x, y, 0, go > 0.999 ? 0 : 1500 * go, b); };
const inMeadow = (b: number): St => { const a = -0.2, [x, y] = [-(row(b) - 5.5) * GAP, -file(b) * GAP]; return stand(MEADOW[0] + x * Math.cos(a) - y * Math.sin(a), MEADOW[1] + x * Math.sin(a) + y * Math.cos(a), a, 0, b); };
const LEN = (b: number) => (horse(b) ? 1.12 : 1), WID = (b: number) => (horse(b) ? 0.72 : 1), TALL = (b: number) => (horse(b) ? 1.08 : 0.92);
/** When the k-th man of a block is gone: a few before the pass is seen, most on it, in jolts. */
const goes = (b: number, k: number) => { const f = k / lost[b]!, jolt = 0.8 * Math.sin(f * 21 + b); return CUT1 - 5 + 17 * f ** 0.9 + 0.35 * jolt * Math.sin(Math.PI * cl(f)); };

const Q = new T.Quaternion(), QY = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), V = new T.Vector3(), E = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
const pose = (q: St) => { Q.setFromUnitVectors(UP, q.up).multiply(QY.setFromAxisAngle(UP, q.h)); E[0]!.set(1, 0, 0).applyQuaternion(Q); E[1]!.set(0, 1, 0).applyQuaternion(Q); E[2]!.set(0, 0, 1).applyQuaternion(Q); };
const cell = (b: number, i: number, q: St, spread = 1): [number, number, number] => { const [a, c, d] = [((i % 10) - 4.5) * 0.1 * B * LEN(b) * spread, ((Math.floor(i / 100) + 0.5) * 0.1 * B * TALL(b)) * (1 + (spread - 1) * 1.25), ((Math.floor(i / 10) % 10) - 4.5) * 0.1 * B * WID(b) * spread]; return [q.x + a * E[0]!.x + c * E[1]!.x + d * E[2]!.x, q.z + a * E[0]!.y + c * E[1]!.y + d * E[2]!.y, -q.y + a * E[0]!.z + c * E[1]!.z + d * E[2]!.z]; };

// ---- the fall of every man lost on the pass: worked out once, in fixed steps
const DT = 1 / 30, KEEP = 100, falls: { b: number; i: number; at: number; tr: Float32Array; n: number }[] = [];
for (let b = 0; b < N; b++) { const by = new Int16Array(1000); order[b]!.forEach((k, i) => (by[k] = i)); for (let k = 0; k < lost[b]; k++) {
  const at = goes(b, k); if (FIRST || at < CUT1 - 5.5 || at > CUT2) continue; const i = by[k]!, q = inPass(b, at), q2 = inPass(b, at + 0.05); pose(q); let [x, y, z] = cell(b, i, q); const c0 = V.set(x - q.x, 0, z + q.y).normalize();
  let vx = (q2.x - q.x) * 20 * 0.8 + c0.x * (60 + 170 * hash(i, b, 1)), vz = -(q2.y - q.y) * 20 * 0.8 + c0.z * (60 + 170 * hash(i, b, 2)), vy = 60 + 160 * hash(i, b, 3); const tr = new Float32Array(KEEP * 3), hs = B * 0.045; let n = 0;
  for (; n < KEEP; n++) {
    tr[n * 3] = x; tr[n * 3 + 1] = y; tr[n * 3 + 2] = z; vy -= 1500 * DT; x += vx * DT; y += vy * DT; z += vz * DT; const g = on(x, -z) + hs;
    if (y < g) { const e = 14, [gx, gz] = [(on(x + e, -z) - on(x - e, -z)) / (2 * e), (on(x, -z - e) * -1 + on(x, -z + e)) / (2 * e) * -1]; y = g; const steep = Math.hypot(gx, gz); vy = vy < -160 ? -vy * 0.24 : 0;
      if (vy === 0) { const pull = 900; vx -= pull * cl(gx, -1.2, 1.2) * DT; vz -= pull * cl(gz, -1.2, 1.2) * DT; } const rub = Math.max(0, 1 - (steep > 0.75 ? 1.6 : 5.5) * DT); vx *= rub; vz *= rub; const v = Math.hypot(vx, vz); if (v > 520) { vx *= 520 / v; vz *= 520 / v; } if (v < 16 && vy === 0 && n > 8) { n++; break; } }
  }
  falls.push({ b, i, at, tr, n });
} }

// ---- in the plain: twenty of the ragged blocks give their men to the other twenty-six
const stay: number[] = [], give: number[] = []; for (const is of [true, false]) { const l = [...Array(N).keys()].filter((b) => horse(b) === is); const keep = is ? [0, 1, 2, 3, 5, 6] : l.filter((b) => row(b) >= 2 && row(b) <= 6); for (const b of l) (keep.includes(b) ? stay : give).push(b); }
const moves: { b: number; i: number; to: number; j: number; at: number; arc: number }[] = [];
for (const is of [true, false]) { const from = give.filter((b) => horse(b) === is).flatMap((b) => [...Array(1000).keys()].filter((i) => order[b]![i]! >= lost[b]).sort((x, y) => Math.floor(y / 100) - Math.floor(x / 100) || hash(x, b) - hash(y, b)).map((i) => ({ b, i })));
  const holes = stay.filter((b) => horse(b) === is).flatMap((b) => [...Array(1000).keys()].filter((i) => order[b]![i]! < lost[b]).map((j) => ({ to: b, j }))).sort((a, c) => Math.floor(a.j / 100) - Math.floor(c.j / 100) || hash(a.j, a.to) - hash(c.j, c.to));
  if (from.length !== holes.length) throw new Error(`${from.length} men for ${holes.length} places`); from.forEach((f, k) => moves.push({ ...f, ...holes[k]!, at: CUT2 + 4.3 + 3.9 * (k / from.length) + 0.5 * hash(k, 5), arc: 220 + 330 * hash(k, 6) })); }
const gone = new Set(give);
console.log("lost", lost.reduce((a, c) => a + c, 0), "falls", falls.length, "moves", moves.length);

{ const clear: [number, number][] = []; for (const [x, y] of P) for (let a = -900; a <= 900; a += 150) for (let c = -900; c <= 900; c += 150) clear.push([x + a, y + c]); if (FIRST) clear.length = 0; for (const [X, Y] of FIRST ? [MEADOW] : [PLAIN]) for (let a = -2500; a <= 2500; a += 90) for (let c = -950; c <= 950; c += 90) clear.push([X + a, Y + c]); r.plant(clear); }
const col = new T.Color(SIDES.carthage.top), top = [col.r * 1.5, col.g * 1.5, col.b * 1.5] as const;
const colour = (b: number, i: number, k = 1): [number, number, number] => { const [x, y, z] = [i % 10, Math.floor(i / 100), Math.floor(i / 10) % 10], tone = (0.8 + 0.42 * hash(i, b, 9)) * k; if (y === 9 && (x === z || (sign(b) === 1 && x + z === 9))) return [0.8 * k, 0.64 * k, 0.38 * k]; return [top[0] * tone, top[1] * tone, top[2] * tone]; };
const ed = new Float32Array(9), LOW = new T.Quaternion(), EX = new T.Vector3();
const put = (x: number, y: number, z: number, b: number, c: readonly [number, number, number], size = 0.985) => { const [l, t, w] = [0.1 * B * LEN(b) * size, 0.1 * B * TALL(b) * size, 0.1 * B * WID(b) * size]; ed.set([E[0]!.x * l, E[0]!.y * l, E[0]!.z * l, E[1]!.x * t, E[1]!.y * t, E[1]!.z * t, E[2]!.x * w, E[2]!.y * w, E[2]!.z * w]); cubes.add(x, y, z, ed, ...c); };
const has = new Uint8Array(1000);
/** A block that lacks some of its men: only those are drawn that can be seen. */
function ragged(b: number, q: St, spread = 1): void {
  pose(q); for (let i = 0; i < 1000; i++) { if (!has[i]) continue; const [x, y, z] = [i % 10, Math.floor(i / 100), Math.floor(i / 10) % 10]; if (spread === 1 && x > 0 && x < 9 && y > 0 && y < 9 && z > 0 && z < 9 && has[i - 1] && has[i + 1] && has[i - 10] && has[i + 10] && has[i - 100] && has[i + 100]) continue; const [X, Y, Z] = cell(b, i, q, spread); put(X, Y, Z, b, colour(b, i)); }
}
const whole = (b: number, q: St) => ({ x: q.x, y: q.y, z: q.z, h: q.h, up: q.up, L: B * LEN(b), W: B * WID(b), H: B * TALL(b), side: "carthage", sign: sign(b) as 1 | 2, seed: b });

// On the pass the sun stands in the south-west and higher, so that the way lies in the light.
const set = r.light.set.bind(r.light); r.light.set = (...a: any[]) => { const o = set(...a); if (now >= CUT1 && now < CUT2) { o.dir = new T.Vector3(-0.62, 0.62, 0.48).normalize(); r.light.sun.color.multiplyScalar(1.05); } return o; };
const HERO = 21; let now = 0; const draw = r.draw.bind(r);
r.draw = (p: any, ...rest: any[]) => {
  const t = now, big: any[] = []; cubes.begin(); p.air.lies = t >= CUT1 && t < CUT2 ? 0.42 : 0;
  if (t < CUT1) { const open_ = sm(t, 0.5, 2.0) * (1 - sm(t, 3.6, 5.0)); for (let b = 0; b < N; b++) { const q = inMeadow(b); if (b === HERO && open_ > 0.001) { has.fill(1); ragged(b, q, 1 + 0.5 * open_); } else big.push(whole(b, q)); } }
  else if (t < CUT2) {
    for (let b = 0; b < N; b++) { const q = inPass(b, t); let n = 0; for (let i = 0; i < 1000; i++) { const k = order[b]![i]!; has[i] = k >= lost[b] || goes(b, k) > t ? 1 : 0; n += has[i]!; } if (n === 1000) big.push(whole(b, q)); else ragged(b, q); }
    for (const f of falls) { const a = (t - f.at) / DT; if (a < 0) continue; const k = Math.min(f.n - 1, Math.floor(a)), k1 = Math.min(f.n - 1, k + 1), g = a - Math.floor(a), o = f.tr, x = mix(o[k * 3]!, o[k1 * 3]!, g), y = mix(o[k * 3 + 1]!, o[k1 * 3 + 1]!, g), z = mix(o[k * 3 + 2]!, o[k1 * 3 + 2]!, g), turn = (Math.min(a, f.n) * (0.10 + 0.16 * hash(f.i, f.b, 4))); LOW.setFromAxisAngle(EX.set(hash(f.i, 1) - 0.5, hash(f.i, 2) * 0.6, hash(f.i, 3) - 0.5).normalize(), turn); for (const [j, v] of [[0, [1, 0, 0]], [1, [0, 1, 0]], [2, [0, 0, 1]]] as const) E[j]!.set(...(v as [number, number, number])).applyQuaternion(LOW); put(x, y, z, f.b, colour(f.b, f.i, 1.15 - 0.2 * cl(a / 60))); }
  } else {
    const st = [...Array(N).keys()].map((b) => inPlain(b, t)), filled = moves.length && t > moves[moves.length - 1]!.at + 2.2;
    if (filled) for (const b of stay) big.push(whole(b, st[b]!));
    else { const left = new Map<number, Set<number>>(), came = new Map<number, Set<number>>(); for (const m of moves) { if (t >= m.at) { if (!left.has(m.b)) left.set(m.b, new Set()); left.get(m.b)!.add(m.i); } if (t >= m.at + 1.3) { if (!came.has(m.to)) came.set(m.to, new Set()); came.get(m.to)!.add(m.j); } }
      for (let b = 0; b < N; b++) { for (let i = 0; i < 1000; i++) has[i] = (order[b]![i]! >= lost[b] && !left.get(b)?.has(i)) || came.get(b)?.has(i) ? 1 : 0; ragged(b, st[b]!); }
      for (const m of moves) { const k = (t - m.at) / 1.3; if (k < 0 || k >= 1) continue; pose(st[m.b]!); const a = cell(m.b, m.i, st[m.b]!); pose(st[m.to]!); const c = cell(m.to, m.j, st[m.to]!), e = k * k * (3 - 2 * k); put(mix(a[0], c[0], e), mix(a[1], c[1], e) + m.arc * 4 * k * (1 - k), mix(a[2], c[2], e), m.to, colour(m.to, m.j)); } }
  }
  cubes.end(); kit.set(big); draw(p, ...rest);
};
const heroAt = inMeadow(HERO);
const cam = (t: number) => t < CUT1 ? camera([{ at: 3.2, look: [heroAt.x + 40, heroAt.y + 60], km: 1.35 }, { at: 8.6, look: [MEADOW[0], MEADOW[1] - 100], km: 7.4 }], t) : t < CUT2 ? camera([{ at: CUT1 + 1.5, look: [-21500, 5120], km: 3.6 }, { at: CUT1 + 9, look: [-21250, 5000], km: 8.8 }], t) : camera([{ at: CUT2, look: [PLAIN[0], PLAIN[1]], km: 6.2 }, { at: END + 2, look: [PLAIN[0], PLAIN[1]], km: 5.2 }], t);
const de = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");
const alive = (t: number) => { let n = 0; for (let b = 0; b < N; b++) for (let k = 0; k < lost[b]; k++) if (goes(b, k) <= t) n++; return 46000 - n; };
(window as any).draw = async (t: number) => {
  now = t; frame(s, t, cam(t)); const c = s.ctx;
  if (t < CUT1) { words(c, "1 Block", 205, 330, 46, sm(t, 1.2, 2) * (1 - sm(t, 4.6, 5.4))); words(c, "1.000 Mann", 205, 368, 26, sm(t, 1.6, 2.4) * (1 - sm(t, 4.6, 5.4)), { colour: "#e6d6ac" }); words(c, "46.000", 640, 96, 46, sm(t, 7, 8)); words(c, "an der Rhône", 640, 132, 24, sm(t, 7, 8), { colour: "#e6d6ac" }); }
  else if (t < CUT2) { words(c, de(alive(t)), 640, 96, 46); }
  else { const q = sm(t, CUT2 + 0.3, CUT2 + 1); words(c, "26.000", 640, 96, 46, q); words(c, "in Italien", 640, 132, 24, q, { colour: "#e6d6ac" });
    // The empty places of the twenty.
    const g = sm(t, CUT2 + 8.5, CUT2 + 10.2); if (g > 0) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = 1.6 * u; c.strokeStyle = `rgba(240,222,176,${0.8 * g})`; c.setLineDash([5 * u, 4 * u]); for (const b of give) { const q = inPlain(b, t), [a, d] = [(B * LEN(b)) / 2, (B * WID(b)) / 2], pts = [[a, d], [-a, d], [-a, -d], [a, -d]].map(([x, y]) => s.view.px([q.x + x!, q.y + y!]) as [number, number]); c.beginPath(); pts.forEach((v, i) => (i ? c.lineTo(...v) : c.moveTo(...v))); c.closePath(); c.stroke(); } c.restore(); } }
  fadeEnds(c, Math.max(1 - sm(t, 0, 0.6), t < CUT1 ? sm(t, CUT1 - 0.45, CUT1 - 0.03) : 1 - sm(t, CUT1, CUT1 + 0.5), t < CUT2 ? (t > CUT1 ? sm(t, CUT2 - 0.45, CUT2 - 0.03) : 0) : 1 - sm(t, CUT2, CUT2 + 0.5), sm(t, END - 0.8, END - 0.1)) * (t < CUT1 && t > 0.6 && t < CUT1 - 0.45 ? 0 : 1)); return jpg(s.canvas);
};
