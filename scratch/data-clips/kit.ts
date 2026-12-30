/** What every clip shares: the plain look, the map, text, time, and shapes that turn into bars and circles. */
declare const d3: any;
declare const DATA: any;

export const W = 1920, H = 1080;
export const C = { bg: "#ffffff", land: "#e4e6ea", ink: "#191919", ink2: "#666666", grid: "#e7e7e7", axis: "#c2c2c2", blue: "#257de0", orange: "#f47230", aqua: "#00b894" };
export const BLUES = ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"];
export type P = [number, number];
export type Ctx = CanvasRenderingContext2D;
/** `draw` gets the second and nothing else, so any frame can be drawn alone. */
export interface Clip { id: string; seconds: number; make(): (g: Ctx, t: number) => void }

// Time
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => { const k = clamp(x); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
/** 0 before `a`, 1 after `b`, smooth between. */
export const seg = (t: number, a: number, b: number) => ease((t - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

// Numbers and text
export const de = (x: number, digits = 0) => x.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export function text(g: Ctx, s: string, x: number, y: number, o: { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; alpha?: number; halo?: boolean } = {}) {
  if (o.alpha === 0) return;
  g.save();
  g.globalAlpha *= o.alpha ?? 1;
  g.font = `${o.weight ?? 500} ${o.size ?? 26}px Inter`;
  g.textAlign = o.align ?? "left";
  g.textBaseline = "middle";
  if (o.halo) { g.strokeStyle = "#fff"; g.lineWidth = 7; g.lineJoin = "round"; g.strokeText(s, x, y); }
  g.fillStyle = o.color ?? C.ink;
  g.fillText(s, x, y);
  g.restore();
}
export function head(g: Ctx, title: string, sub: string, source: string) {
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  text(g, title, 60, 66, { size: 50, weight: 700 });
  text(g, sub, 60, 122, { size: 28, color: C.ink2 });
  text(g, source, 60, 1048, { size: 20, color: C.ink2 });
}
export const OWID = "Quelle: Our World in Data (CC BY 4.0) nach Global Carbon Budget 2026";

// Data
export const row = (code: string, year: number) => {
  const c = DATA.countries[code], i = year - DATA.from;
  return { p: c?.p[i] as number | null, g: c?.g[i] as number | null, c: c?.c[i] as number | null };
};
export const perPerson = (code: string, year: number) => { const r = row(code, year); return r.c === null || !r.p ? null : (r.c * 1e6) / r.p; };
export const nameOf = (code: string) => DATA.countries[code].name as string;

// Map
export const equalEarth = (x0 = 60, y0 = 170, x1 = 1860, y1 = 1010) =>
  d3.geoEqualEarth().rotate([-11, 0]).fitExtent([[x0, y0], [x1, y1]], { type: "FeatureCollection", features: DATA.geo.map((s: any) => ({ type: "Feature", geometry: s.geometry })) });

const N = 160;
export interface Shape { code: string | null; path: Path2D; rings: P[][]; main: P[]; at: P; area: number }
/** Every country as rings on the picture, the largest ring apart: that one becomes the bar or the circle. */
export function shapes(proj: any): Shape[] {
  return DATA.geo.map((s: any) => {
    const raw: P[][] = [];
    const pen = { beginPath() {}, closePath() {}, arc() {}, moveTo(x: number, y: number) { raw.push([[x, y]]); }, lineTo(x: number, y: number) { raw[raw.length - 1].push([x, y]); } };
    d3.geoPath(proj, pen)(s.geometry);
    const path = new Path2D(d3.geoPath(proj)(s.geometry) ?? "");
    const sized = raw.map((r) => ({ r, a: d3.polygonArea(r) as number })).sort((a, b) => Math.abs(b.a) - Math.abs(a.a));
    if (!sized.length) return null;
    // A ring that turns the other way is a hole.
    const solid = sized.filter((x) => Math.sign(x.a) === Math.sign(sized[0].a));
    const main = resample(solid[0].r);
    return { code: s.code, path, main, rings: solid.slice(1).filter((x) => Math.abs(x.a) > 1).map((x) => x.r), at: d3.polygonCentroid(solid[0].r), area: d3.sum(solid, (x: any) => Math.abs(x.a)) };
  }).filter((s: any) => s && Number.isFinite(s.at[0])).sort((a: Shape, b: Shape) => b.area - a.area);
}
export function land(g: Ctx, all: Shape[], fill: (s: Shape) => string | null = () => C.land, alpha = 1) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha *= alpha; g.lineWidth = 1; g.strokeStyle = "#fff";
  for (const s of all) { const f = fill(s); if (f) { g.fillStyle = f; g.fill(s.path); g.stroke(s.path); } }
  g.restore();
}

// Shapes that change
function resample(ring: P[]): P[] {
  const r = [...ring, ring[0]], len = [0];
  for (let i = 1; i < r.length; i++) len.push(len[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
  const out: P[] = [];
  for (let k = 0, i = 1; k < N; k++) {
    const d = (len[len.length - 1] * k) / N;
    while (i < len.length - 1 && len[i] < d) i++;
    const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
    out.push([mix(r[i - 1][0], r[i][0], f), mix(r[i - 1][1], r[i][1], f)]);
  }
  return out;
}
export const circle = (x: number, y: number, r: number): P[] => d3.range(N).map((i: number) => [x + r * Math.cos((2 * Math.PI * i) / N), y + r * Math.sin((2 * Math.PI * i) / N)]);
export const rect = (x: number, y: number, w: number, h: number): P[] => resample([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

/** Turns `to` so that each point of the country walks the shortest way to it. */
export function aligned(from: P[], to: P[]): P[] {
  const target = Math.sign(d3.polygonArea(from)) === Math.sign(d3.polygonArea(to)) ? to : [...to].reverse();
  const norm = (r: P[]) => { const c = [d3.mean(r, (p: P) => p[0]), d3.mean(r, (p: P) => p[1])], s = d3.max(r, (p: P) => Math.hypot(p[0] - c[0], p[1] - c[1])) || 1; return r.map((p) => [(p[0] - c[0]) / s, (p[1] - c[1]) / s]); };
  const a = norm(from), b = norm(target);
  let best = 0, least = Infinity;
  for (let o = 0; o < N; o++) {
    let sum = 0;
    for (let i = 0; i < N; i++) { const q = b[(i + o) % N]; sum += (a[i][0] - q[0]) ** 2 + (a[i][1] - q[1]) ** 2; }
    if (sum < least) { least = sum; best = o; }
  }
  return target.map((_, i) => target[(i + best) % N]);
}
/** The country at `k` of its way into `to` (made by `aligned`): islands are drawn into it first. */
export function morph(g: Ctx, s: Shape, to: P[], k: number, fill: string, stroke = "#fff") {
  g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = 1;
  const pts = s.main.map((p, i) => [mix(p[0], to[i][0], k), mix(p[1], to[i][1], k)]);
  if (k < 0.7) {
    const m = k / 0.7, c = [d3.mean(pts, (p: P) => p[0]), d3.mean(pts, (p: P) => p[1])];
    g.beginPath();
    for (const r of s.rings) { r.forEach((p, i) => g[i ? "lineTo" : "moveTo"](mix(p[0], c[0], m), mix(p[1], c[1], m))); g.closePath(); }
    g.fill(); g.stroke();
  }
  g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath(); g.fill(); g.stroke();
}
export function dot(g: Ctx, x: number, y: number, r: number, fill: string, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#fff"; g.stroke(); g.restore();
}
export function line(g: Ctx, pts: P[], color: string, width: number, dash: number[] = []) {
  g.save(); g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1]));
  g.strokeStyle = color; g.lineWidth = width; g.lineJoin = g.lineCap = "round"; g.setLineDash(dash); g.stroke(); g.restore();
}
