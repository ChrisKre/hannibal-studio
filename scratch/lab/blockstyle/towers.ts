/**
 * Direction 2, the land raises its blocks. Every thousand men who could bear arms in Italy is one block (Polybius 2.24, the
 * muster of 225 BC, read in translation; his items add up to 770,000 when the allies with the consuls are counted once).
 * Then what two years with Hannibal cost: at least a hundred thousand (`goldsworthy-hundred-thousand-lost`).
 * The towers stand where each people lived, roughly; from which people the hundred fell nobody says: shared out here.
 */
import * as T from "three";
import { open, camera, frame, words, fadeEnds, jpg, u } from "/lab/stagepage.ts"; import { Kit, cl, sm, mix, hash, type Piece } from "/lab/kit.ts";
const END = 34, B = 11500, G = 12100, GROW = 3.2, RATE = 3.6, FALL = 18.5;
export const tm = (lon: number, lat: number): [number, number] => { const d = Math.PI / 180, l = (lon - 4) * d, f = lat * d, R = 6371000 * 0.992, b = Math.cos(f) * Math.sin(l); return [0.5 * R * Math.log((1 + b) / (1 - b)), R * (Math.atan2(Math.tan(f), Math.cos(l)) - 41 * d)]; };
const LAND: { name: string; n: number; at: [number, number]; lab?: [number, number] }[] = [
  { name: "Römer und Kampaner", n: 327, at: tm(12.55, 41.85) }, { name: "Latiner", n: 85, at: tm(13.45, 41.35) }, { name: "Samniten", n: 77, at: tm(14.65, 41.35) },
  { name: "Apulien", n: 66, at: tm(17.35, 40.65) }, { name: "Lukaner", n: 33, at: tm(15.85, 40.3) }, { name: "Marser und Nachbarn", n: 24, at: tm(13.85, 42.2) },
  { name: "Etrusker und Sabiner", n: 54, at: tm(11.35, 42.95) }, { name: "Umbrer", n: 20, at: tm(12.65, 43.25) }, { name: "Veneter und Cenomanen", n: 20, at: tm(11.2, 45.3) }, { name: "weitere Verbündete", n: 64, at: tm(11.75, 42.15) },
];
const HAN = tm(16.15, 41.28), s = await open({ stage: "campaign", end: END, width: 1100, middle: tm(13.6, 42), light: [{ at: 0, light: "day" }, { at: 21, light: "day" }, { at: 27, light: "golden" }], realms: [] }), r = s.r;
const kit = new Kit(r.scene, 1200), base = (p: [number, number]) => Math.max(0, r.on.height(...p));
// Who falls: half citizens, half allies, from the top.
const fall = LAND.map((_, i) => (i === 0 ? 50 : 0)); { let k = 50; const rest = LAND.slice(1).reduce((a, l) => a + l.n, 0); LAND.forEach((l, i) => { if (i) { fall[i] = Math.min(k, Math.round((50 * l.n) / rest)); } }); fall[1]! += 50 - fall.slice(1).reduce((a, c) => a + c, 0); }
interface Down { t0: number; from: [number, number, number]; to: [number, number]; spin: T.Vector3; turns: number; h: number }
const downs = new Map<string, Down>(); let kth = 0;
LAND.forEach((l, i) => { for (let k = 0; k < fall[i]!; k++) { const id = l.n - 1 - k, [x, y] = l.at, a = 2 * Math.PI * hash(kth, 3) , far = (i === 0 ? 3.1 : 2.6) * G + 3.4 * G * hash(kth, 4); let to: [number, number] = [x + Math.cos(a) * far, y + Math.sin(a) * far * 0.9]; for (let q = 0; q < 14 && (r.on.height(...to) < 8 || LAND.some((o) => Math.hypot(o.at[0] - to[0], o.at[1] - to[1]) < 2.3 * G) || Math.hypot(HAN[0] - to[0], HAN[1] - to[1]) < 3 * G); q++) { const b = a + (q + 1) * 0.9; to = [x + Math.cos(b) * far * (1 + 0.06 * q), y + Math.sin(b) * far * (1 + 0.06 * q)]; } downs.set(`${i}/${id}`, { t0: 0, from: [0, 0, 0], to, spin: new T.Vector3(hash(kth, 5) - 0.5, 0, hash(kth, 6) - 0.5).normalize(), turns: 1 + Math.floor(2 * hash(kth, 7)), h: 6.28 * hash(kth, 8) }); kth++; } });
{ const l = [...downs.values()]; l.forEach((d, k) => (d.t0 = FALL + 4.2 * ((k * 0.618) % 1) ** 0.8)); }
/** How many layers a tower has at t: layer after layer, each with its own push out of the ground. */
const layers = (t: number, most: number, late: number) => { const v = cl((t - GROW - late) * RATE, 0, most), f = v - Math.floor(v); return Math.floor(v) + sm(f, 0, 0.75); };
const LATE = LAND.map((_, i) => 0.25 * i), full = (n: number) => Math.ceil(n / 9);
const place = (k: number): [number, number] => [((k % 3) - 1) * G, (Math.floor(k / 3) - 1) * -G];
const FILL = [4, 7, 1, 3, 5, 6, 8, 0, 2];
let now = 0; const draw = r.draw.bind(r);
r.draw = (p: any, ...rest: any[]) => {
  const t = now, l: Piece[] = [];
  LAND.forEach((o, i) => { const z0 = base(o.at) - 1500, tall = full(o.n), up = layers(t, tall, LATE[i]!); if (up <= 0) return;
    for (let k = 0; k < o.n; k++) { const lay = Math.floor(k / 9), [dx, dy] = place(FILL[k % 9]!), z = z0 + (lay - tall + up) * B; const d = downs.get(`${i}/${k}`), x = o.at[0] + dx, y = o.at[1] + dy; if (z + B < z0 - 2 * B) continue;
      if (d && t > d.t0) { const q = cl((t - d.t0) / 1.55), g = r.on.height(...d.to), flat = q * (1.15 - 0.15 * q), zz = q < 1 ? z + 0.7 * B * Math.sin(Math.PI * Math.min(1, q * 2.2)) * (q < 0.4545 ? 1 : 0) - (z - g) * q * q : g; const spin = new T.Quaternion().setFromAxisAngle(d.spin, q * d.turns * Math.PI * 2); l.push({ x: mix(x, d.to[0], flat), y: mix(y, d.to[1], flat), z: zz - (q >= 1 ? 1200 : 0), L: B, W: B, H: mix(B, B * 0.55, sm(q, 0.9, 1)), h: q * d.h, side: "rome", sign: 1, low: 0.62 * sm(t, d.t0 + 1.4, d.t0 + 2.4), spin: q < 1 ? spin : undefined, seed: k }); }
      else l.push({ x, y, z, L: B, W: B, H: B * 0.985, side: "rome", sign: 1, bright: 1 + 0.75 * sm(t, 23, 30), seed: (k * 7) % 89 }); } });
  { const z0 = base(HAN) - 1000, q = sm(t, 0.6, 1.8); for (let k = 0; k < 44; k++) { const [dx, dy] = place(FILL[k % 9]!); if (q > 0) l.push({ x: HAN[0] + dx, y: HAN[1] + dy, z: z0 + Math.floor(k / 9) * B - (1 - q) * 5 * B, L: B, W: B, H: B * 0.985, side: "carthage", sign: Math.floor(k / 9) === 4 ? 2 : 1, seed: k }); } }
  kit.set(l); draw(p, ...rest);
};
const set = r.light.set.bind(r.light); r.light.set = (...a: any[]) => { const o = set(...a), q = sm(now, 21, 31), e = mix(43, 33, q) * (Math.PI / 180), az = mix(218, 274, q) * (Math.PI / 180); o.dir = new T.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)).normalize(); return o; };
{ const c: [number, number][] = []; for (const o of [...LAND.map((l) => l.at), HAN]) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) c.push([o[0] + a * 7000, o[1] + b * 7000]); r.plant(c); }
const cam = (t: number) => t < 20 ? camera([{ at: 1.2, look: [HAN[0] - 40000, HAN[1] + 30000], km: 620 }, { at: 9, look: tm(13.9, 42.35), km: 1120 }], t) : camera([{ at: 24.5, look: tm(13.9, 42.35), km: 1120 }, { at: END + 1, look: [HAN[0] - 135000, HAN[1] + 75000], km: 800 }], t);
const de = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");
(window as any).draw = async (t: number) => {
  now = t; frame(s, t, cam(t)); const c = s.ctx;
  const top = (at: [number, number], h: number): [number, number] => { const [x, y] = r.px(at[0], at[1], base(at) + h) as [number, number]; const [X, Y] = [x, y]; const k = 1; return [(X * k) / u, (Y * k) / u]; };
  { const [x, y] = top([HAN[0], HAN[1]], 5.6 * B); words(c, "Hannibal", x, y - 36, 19, sm(t, 1.6, 2.3)); words(c, "44.000", x, y - 16, 17, sm(t, 1.6, 2.3), { colour: "#bfe0b4" }); }
  LAND.forEach((o, i) => { const lay = layers(t, full(o.n), LATE[i]!), a = sm(lay, 0.4, 1) * (1 - sm(t, 15.5, 17)); if (a <= 0 || (i === 7 && t > 9)) return; const [x, y] = top(o.at, (lay + 0.9) * B), size = i === 0 ? 17 : 11.5; if (o.n > 30) words(c, o.name, x, y - size - 13, size, a * sm(t, 9.5, 11)); words(c, de(Math.round(Math.min(o.n, lay * 9)) * 1000), x, y - 10, size, a, { colour: "#ffd9b0" }); });
  const sum = LAND.reduce((q, o, i) => q + Math.min(o.n, layers(t, full(o.n), LATE[i]!) * 9), 0), gone = [...downs.values()].filter((d) => t > d.t0 + 0.4).length;
  words(c, de(Math.round(sum - gone) * 1000), 1235, 78, 50, sm(t, GROW, GROW + 0.8), { align: "right" }); words(c, t < FALL ? "Männer, die Waffen tragen können" : gone < 100 ? "Trebia · Trasimenischer See · Cannae" : "sind noch da", 1235, 106, 16.5, sm(t, GROW + 0.4, GROW + 1.2), { align: "right", colour: "#e6d6ac" });
  fadeEnds(c, Math.max(1 - sm(t, 0, 0.8), sm(t, END - 0.9, END - 0.1))); return jpg(s.canvas);
};
