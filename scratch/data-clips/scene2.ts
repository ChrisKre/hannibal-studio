/**
 * Scene 2 of the place names film, "Das Licht geht an", as one run on the spoken text. Look and helpers: names-night.ts.
 * Every movement hangs on a sentence (`on`) or on a word in it (`spoken`), so a new reading moves the pictures with it.
 *   node voice.ts licht-alle-orte licht-haken && node board-prep.ts && SET=scene2 node render.ts
 */
import { clamp, de, ease, H, line, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, border, both, idx, luck, places, proj, rivers, shape } from "./names.ts";
import { FACE, finish, night, PALE, placeSign, sheet, shine, SOURCES, tones, write, YELLOW } from "./names-night.ts";
declare const d3: any;
declare const DATA: any;
type Said = { beat: string; n: number; text: string; at: number; end: number };

const said = (beat: string, n = 1): Said => DATA.voice.sentences.find((s: Said) => s.beat === beat && s.n === n);
const on = (beat: string, n = 1) => said(beat, n).at, off = (beat: string, n = 1) => said(beat, n).end;
/** When a word is spoken: its place among the letters of its sentence. */
const spoken = (beat: string, n: number, w: string) => { const s = said(beat, n), i = s.text.indexOf(w); if (i < 0) throw new Error(`${w} is not in ${beat} ${n}`); return mix(s.at, s.end, i / s.text.length); };
const T0 = { suche: on("licht-suche"), an: on("licht-an"), hin: on("licht-hinsehen"), kante: on("licht-kante", 2), nur: on("licht-nur-namen"), zweifel: on("licht-zweifel"), strich: on("probe-strich", 2), alle: on("probe-alle"), nurL: on("probe-leuchtende"), zufall: on("probe-kein-zufall"), ddr: on("licht-ddr"), alt: on("licht-viel-aelter"), haken: on("licht-haken") };
/** The clock runs back from 1990, slowly at first, and gives way to the word "Mittelalter" when it is spoken. */
const clock = { from: 1990, to: 1100, a: T0.alt + 0.3, b: spoken("licht-viel-aelter", 1, "Mittelalter") }, clockAt = (year: number) => mix(clock.a, clock.b, Math.sqrt((clock.from - year) / (clock.from - clock.to)));
/** Up between a and a+up, down between b and b+down. */
const span = (t: number, a: number, b: number, up = 0.5, down = 0.5) => seg(t, a, a + up) * (1 - seg(t, b, b + down));
const WHITE = "#ffffff", EMPTY = { lamp: "#3a4350", plate: "#1c232d", ink: "#66758a" };

const wake = places.map((p, i) => 1.4 + (p[3] >= 3 ? luck[i] * 1.6 : 1.2 + luck[i] ** 0.8 * 9.4)), order = [...wake].sort(d3.ascending);
const cities = idx((p) => p[3] >= 3), away = border.map((p) => p), edgeX = (y: number) => { let k = 0; while (k < away.length - 2 && away[k + 1][1] < y) k++; const [a, b] = [away[k], away[k + 1]]; return y <= away[0][1] ? away[0][0] : mix(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1))); };
const near = both.filter((i) => Math.abs(at[i][0] - edgeX(at[i][1])) < 26), deep = both.filter((i) => !near.includes(i));
const ruler = d3.range(47.2, 55.15, 0.05).map((la: number) => proj([11, la]) as P), inner = (DATA.inner as P[]).map((p) => proj(p) as P);
const states = new Path2D(d3.geoPath(proj)({ type: "GeometryCollection", geometries: DATA.states.map((s: any) => s.geometry) }));
const E = idx((p) => p[1] >= 11), Ws = idx((p) => p[1] < 11), litE = both.filter((i) => places[i][1] >= 11), litW = both.filter((i) => places[i][1] < 11);
const one = (n: string) => idx((p) => p[0] === n).sort((a, b) => places[b][3] - places[a][3])[0], chem = one("Chemnitz"), goer = one("Görlitz");

let settled: HTMLCanvasElement | undefined;
function snow(g: Ctx, t: number, alpha: number) {
  if (alpha <= 0.01) return;
  const paint = (l: Ctx, time: number) => { l.fillStyle = "#a9bdd2"; for (let i = 0; i < at.length; i++) { const k = (time - wake[i]) / 0.9; if (k <= 0) continue; const q = Math.min(1, k); l.globalAlpha = (0.35 + luck[i] * 0.5) * q; const e = 1.4 + (1 - q) * 1.4; l.fillRect(at[i][0] - e / 2, at[i][1] - e / 2 - (1 - q) ** 2 * 150, e, e); } l.globalAlpha = 1; };
  g.save(); g.globalAlpha = alpha;
  if (t > 14) { if (!settled) { const l = sheet(); paint(l, 99); settled = l.canvas; } g.drawImage(settled, 0, 0); } else { const l = sheet(); paint(l, t); g.drawImage(l.canvas, 0, 0); }
  g.restore();
}
const path = (pts: P[], k: number) => { const n = clamp(k) * (pts.length - 1), i = Math.floor(n), out = pts.slice(0, i + 1); if (i < pts.length - 1) out.push([mix(pts[i][0], pts[i + 1][0], n - i), mix(pts[i][1], pts[i + 1][1], n - i)]); return out; };
function marking(g: Ctx, k: number, alpha = 1) { if (k <= 0 || alpha <= 0) return; const p = path(border, k); g.save(); g.globalAlpha *= alpha; line(g, p, "#07090d", 13); line(g, p, WHITE, 6, [20, 15]); g.restore(); }
function halo(g: Ctx, s: string, x: number, y: number, size: number, o: { color?: string; align?: CanvasTextAlign; alpha?: number }) { if (!o.alpha) return; g.save(); g.globalAlpha = o.alpha; g.font = `600 ${size}px ${FACE}`; g.textAlign = o.align ?? "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "#07090d"; g.lineWidth = size * 0.3; g.strokeText(s, x, y); g.restore(); write(g, s, x, y, size, { ...o, weight: 600 }); }

// The scales. One grain stands for one of a hundred places.
const CX = 470, TOP = 420, ARM = 280, PAN = 150;
/** Load and time: the beam follows with a swing, so that a sudden load makes the pan crash down. */
function tiltAt(t: number, ev: [number, number][]) { let a = 0; for (const [when, to] of ev) { if (t <= when) break; const s = t - when; a = to + (a - to) * Math.exp(-s * 2.6) * Math.cos(s * 5.2); } return a; }
interface Grain { side: number; slot: number; start: number; from: P }
const grains = (east: number, a: number, b: number, e: number[], w: number[]): Grain[] => d3.range(100).map((i: number) => { const k = (i * 37) % 100, side = k < east ? 1 : -1, slot = side > 0 ? k : k - east, pool = side > 0 ? e : w; return { side, slot, start: mix(a, b, i / 100), from: at[pool[(i * 7919) % pool.length]] }; });
const FLY = 1.1, poured = grains(48, T0.alle + 0.6, on("probe-alle", 2) + 1.6, E, Ws), crash = off("probe-leuchtende", 2) + 0.5, lit = grains(95, crash, on("probe-leuchtende", 3) - 0.8, litE, litW);
const tips = lit.filter((q) => q.side > 0).map((q) => q.start + FLY);
function scales(g: Ctx, t: number, alpha: number) {
  if (alpha <= 0) return;
  const tilt = tiltAt(t, [[on("probe-alle", 2) + 1.6, -0.012], [T0.nurL + 0.5, 0], [tips[4], 0.07], [tips[25], 0.14], [tips[60], 0.21]]);
  const end = (s: number): P => [CX + s * ARM * Math.cos(tilt), TOP + s * ARM * Math.sin(tilt)], pan = (s: number): P => { const e = end(s); return [e[0], e[1] + PAN]; };
  g.save(); g.globalAlpha = alpha; g.lineCap = "round"; g.strokeStyle = "#5d6a7b"; g.lineWidth = 10; g.beginPath(); g.moveTo(CX, TOP); g.lineTo(CX, TOP + 400); g.moveTo(CX - 90, TOP + 400); g.lineTo(CX + 90, TOP + 400); g.stroke();
  for (const s of [-1, 1]) { const e = end(s), p = pan(s); g.lineWidth = 2; g.beginPath(); g.moveTo(p[0] - 110, p[1]); g.lineTo(e[0], e[1]); g.lineTo(p[0] + 110, p[1]); g.stroke(); }
  g.strokeStyle = "#aebccd"; g.lineWidth = 9; g.beginPath(); g.moveTo(...end(-1)); g.lineTo(...end(1)); g.stroke(); g.lineWidth = 6; for (const s of [-1, 1]) { const p = pan(s); g.beginPath(); g.moveTo(p[0] - 122, p[1]); g.lineTo(p[0] + 122, p[1]); g.stroke(); } g.fillStyle = "#aebccd"; g.beginPath(); g.arc(CX, TOP, 11, 0, 7); g.fill();
  const spot = (q: Grain): P => { const p = pan(q.side), c = 10; return [p[0] - 99 + (q.slot % c) * 22, p[1] - 11 - Math.floor(q.slot / c) * 14]; };
  const throwAll = (list: Grain[], color: string, gone: number) => { for (const q of list) { const k = clamp((t - q.start) / FLY); if (k <= 0) continue; const e = ease(k), to = spot(q), drop = Math.max(0, t - gone - (q.slot % 10) * 0.05), y = mix(q.from[1], to[1], e) - Math.sin(Math.PI * e) * 120 + drop * drop * 900, a = 1 - clamp(drop / 0.9); if (a <= 0) continue; g.globalAlpha = alpha * a; g.fillStyle = color; g.beginPath(); g.roundRect(mix(q.from[0], to[0], e) - 8, y - 5, 16, 10, 2); g.fill(); } };
  throwAll(poured, "#a9bdd2", T0.nurL + 0.2); g.restore();
  if (t > crash) shine(g, (l) => { const keep = g; g = l; throwAll(lit, YELLOW.lamp, 1e9); l.globalAlpha = 1; g = keep; }, 14, 0.4 * alpha, 0.3 * alpha);
  g.save(); g.globalAlpha = 1;
  // What we would expect if the ending meant nothing.
  const ghost = span(t, spoken("probe-leuchtende", 2, "müsste"), crash + 0.6, 0.6, 0.5) * alpha; if (ghost) { g.strokeStyle = PALE; g.setLineDash([7, 7]); g.lineWidth = 2; g.globalAlpha = ghost; for (const s of [-1, 1]) { const p = pan(s); g.strokeRect(p[0] - 109, p[1] - 74, 218, 70); } g.setLineDash([]); for (const s of [-1, 1]) write(g, "etwa 50?", pan(s)[0], pan(s)[1] - 40, 32, { align: "center", color: PALE }); }
  g.restore();
  const say = (n: number, s: number, a: number, color: string) => write(g, String(n), pan(s)[0], pan(s)[1] + 62, 84, { align: "center", weight: 600, color, alpha: a * alpha });
  const landed = (l: Grain[], s: number) => l.filter((q) => q.side === s && t > q.start + FLY * 0.9).length;
  const a1 = span(t, poured[0].start + FLY, T0.nurL + 0.1, 0.3, 0.3), a2 = seg(t, lit[0].start + FLY, lit[0].start + FLY + 0.3);
  if (a1) for (const s of [-1, 1]) say(landed(poured, s), s, a1, "#d5deea"); if (a2) for (const s of [-1, 1]) say(landed(lit, s), s, a2, s > 0 ? "#ffce00" : "#d5deea");
  for (const s of [-1, 1]) write(g, s > 0 ? "östlich" : "westlich", pan(s)[0], pan(s)[1] + 124, 30, { align: "center", alpha: Math.max(a1, a2) * alpha });
  write(g, "Von 100 Orten liegen", 88, 150, 44, { color: WHITE, weight: 600, alpha: a1 * alpha }); write(g, "Von 100 Orten auf -ow oder -itz liegen", 88, 150, 44, { color: WHITE, weight: 600, alpha: a2 * alpha });
}

// The first signs, seen from close by: names large enough to read, none over another.
const HOME = proj([13.05, 50.98]) as P, Z = 4.2, CAM: P = [1180, 560];
const readable: number[] = []; { const box: number[][] = []; for (const i of [chem, ...both.filter((i) => i !== chem && !/^(Groß|Klein|Neu|Alt)|[ (-]/.test(places[i][0])).sort((a, b) => places[b][3] - places[a][3] || luck[a] - luck[b])]) { const x = (at[i][0] - HOME[0]) * Z + CAM[0], y = (at[i][1] - HOME[1]) * Z + CAM[1], w = places[i][0].length * 9 + 26; if (x < 120 || x > W - 120 || y < 90 || y > H - 110 || box.some((b) => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < 62)) continue; box.push([x, y, w]); readable.push(i); if (readable.length > 34) break; } }

const run: Clip = { id: "szene-2", seconds: DATA.voice.seconds, make: () => { tones.apart = false; return (g, t) => {
  tones.apart = false;
  const zin = seg(t, spoken("licht-suche", 3, "Chemnitz") + 1.2, T0.an - 0.15) * (1 - seg(t, on("licht-an", 2) + 0.3, on("licht-an", 2) + 4)), z = Math.exp(Math.log(Z) * zin), c: P = [mix(HOME[0], CAM[0], 1 - zin), mix(HOME[1], CAM[1], 1 - zin)];
  const cam = (l: Ctx) => { if (zin > 0) l.setTransform(z, 0, 0, z, CAM[0] - c[0] * z, CAM[1] - c[1] * z); };
  const out1 = 1 - seg(t, on("licht-zweifel") + 0.8, off("licht-zweifel") + 0.6), again = seg(t, T0.nurL + 0.9, T0.nurL + 2.2), black = seg(t, T0.haken - 0.9, T0.haken + 0.3);
  const lights = t < T0.an ? 0 : Math.max(out1, again * 0.75 + seg(t, T0.zufall, T0.zufall + 1) * 0.25) * (1 - black), dusty = Math.max(1 - seg(t, T0.suche - 0.4, T0.suche + 1), seg(t, on("licht-zweifel", 2) - 0.6, on("licht-zweifel", 2) + 0.8) * (1 - seg(t, T0.nurL, T0.nurL + 1))) * (1 - black);
  // Ground
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); g.save(); cam(g); const land = seg(t, 0, 1.4);
  if (zin > 0.02) { g.globalAlpha = 1; g.fillStyle = "#11161e"; g.fill(shape); g.strokeStyle = "#2c3746"; g.lineWidth = 1.2 / z; g.stroke(shape); g.save(); g.clip(shape); g.fillStyle = "#7890a8"; const q = 1.1 / Math.sqrt(z); for (let i = 0; i < at.length; i++) { g.globalAlpha = 0.2 + luck[i] * 0.25; g.fillRect(at[i][0] - q / 2, at[i][1] - q / 2, q, q); } g.restore(); }
  else { g.save(); g.globalAlpha = land; g.fillStyle = "#11161e"; g.fill(shape); g.strokeStyle = "#2c3746"; g.lineWidth = 1.2; g.stroke(shape); g.restore(); const n = (1 - dusty) * (1 - black * 0.85); if (n > 0.01) { g.save(); const l = sheet(); night(l); g.globalAlpha = n; g.drawImage(l.canvas, 0, 0); g.restore(); } snow(g, t, dusty); }
  g.restore();
  if (black) { g.fillStyle = `rgba(7,9,13,${black * 0.8})`; g.fillRect(0, 0, W, H); }
  // "Schau dahin, wo es aufhört": what lies deep in the light goes down, what lies at its rim stays.
  const look = span(t, spoken("licht-hinsehen", 1, "sondern"), T0.kante - 2.6, 0.8, 1);
  // Rivers and today's borders, shown once and taken away.
  const wet = span(t, spoken("licht-nur-namen", 2, "Fluss") - 0.3, spoken("licht-nur-namen", 2, "Fluss") + 1, 0.25, 0.4), fence = span(t, spoken("licht-nur-namen", 2, "Landesgrenze") - 0.3, spoken("licht-nur-namen", 2, "Landesgrenze") + 1, 0.25, 0.4);
  if (wet) { g.save(); g.globalAlpha = wet; g.clip(shape); g.strokeStyle = "#4b9be0"; g.lineWidth = 5; g.lineJoin = "round"; g.stroke(rivers); g.restore(); }
  if (fence) { g.save(); g.globalAlpha = fence; g.strokeStyle = "#cfd6df"; g.lineWidth = 2.5; g.stroke(states); g.restore(); }
  if (lights > 0.01) shine(g, (l) => {
    l.save(); cam(l); const s = mix(1.05, 0.62, zin), first = T0.an + 0.1, long = 1.9;
    lamps_(l, deep, t, first, long, s, lights * mix(1, 0.25, look)); lamps_(l, near, t, first, long, s * mix(1, 1.35, look), lights); l.restore();
    if (zin > 0.02) readable.forEach((i, r) => { const a = seg(t, first + luck[i] * long, first + luck[i] * long + 0.3) * seg(zin, 0.94, 0.995), x = (at[i][0] - c[0]) * z + CAM[0], y = (at[i][1] - c[1]) * z + CAM[1]; if (a) placeSign(l, places[i][0], x, y, mix(20, r === 0 ? 46 : 32, zin), YELLOW, { alpha: a }); });
  }, 16, 0.5 * lights, 0.45 * lights);
  // The two endings we ask for
  const ask = span(t, T0.suche + 0.2, spoken("licht-suche", 3, "Chemnitz") + 1.4, 0.5, 0.5);
  if (ask) shine(g, (l) => {
    l.globalAlpha = ask; const a = seg(t, spoken("licht-suche", 2, "-ow"), spoken("licht-suche", 2, "-ow") + 0.3), b = seg(t, spoken("licht-suche", 3, "-itz") - 0.2, spoken("licht-suche", 3, "-itz") + 0.1);
    for (const [s, y, k] of [["-ow", 440, a], ["-itz", 640, b]] as [string, number, number][]) { placeSign(l, k ? s : "  ?  ", 88, y, 110, k ? YELLOW : EMPTY, { left: true, alpha: k ? 0.4 + 0.6 * k : 1 }); }
    for (const [i, w, dx, dy] of [[chem, "Chemnitz", -20, 42], [goer, "Görlitz", -20, -40]] as [number, string, number, number][]) { const k = seg(t, spoken("licht-suche", 3, w), spoken("licht-suche", 3, w) + 0.3); if (!k) continue; l.fillStyle = YELLOW.lamp; l.globalAlpha = ask * k; l.beginPath(); l.roundRect(at[i][0] - 7, at[i][1] - 5, 14, 10, 2); l.fill(); placeSign(l, w, at[i][0] + dx, at[i][1] + dy, 34, YELLOW); }
  }, 26, 0.35, 0.1);
  // The edge: drawn from north to south while the narrator names the country it crosses
  const drawn = (t - T0.kante - 0.4) / (off("licht-kante", 2) - T0.kante - 0.6), edgeA = Math.max(1 - seg(t, T0.nur + 0.4, T0.nur + 1.8), seg(t, T0.zufall, T0.zufall + 1.2));
  if (t > T0.kante) marking(g, t < T0.zweifel ? drawn : 1, edgeA);
  for (const [w, la] of [["Ostholstein", 54.1], ["Wendland", 53.05], ["Altmark", 52.55], ["Ostthüringen", 50.8], ["Oberpfalz", 49.75]] as [string, number][]) { const y = (proj([11.3, la]) as P)[1], a = span(t, spoken("licht-kante", 2, w), T0.nur + 0.2, 0.35, 0.8); halo(g, w, edgeX(y) - 34, y, 34, { color: WHITE, align: "right", alpha: a }); }
  // The ruler and the scales
  const rule = span(t, spoken("probe-strich", 2, "Strich"), T0.ddr - 0.6, 0.01, 0.6); if (rule) { g.save(); g.globalAlpha = rule; line(g, path(ruler.slice().reverse(), seg(t, spoken("probe-strich", 2, "Strich"), spoken("probe-strich", 2, "genau"))), WHITE, 3); g.restore(); write(g, "11° Ost", ruler[0][0] + 14, 1000, 28, { color: WHITE, alpha: rule * seg(t, spoken("probe-strich", 2, "elften"), spoken("probe-strich", 2, "elften") + 0.4) }); }
  halo(g, "unser Lineal, keine Grenze", ruler[0][0] - 24, 1000, 30, { color: WHITE, align: "right", alpha: span(t, spoken("probe-strich", 3, "keine Grenze"), T0.alle, 0.4, 0.4) });
  scales(g, t, span(t, on("probe-strich", 3) + 0.4, T0.ddr - 0.7, 0.8, 0.6));
  // The other border, and the clock that runs back past it
  const wall = span(t, spoken("licht-ddr", 1, "zwischen"), clockAt(1949) - 0.2, 0.01, 0.7); if (wall) { g.save(); g.globalAlpha = wall; const p = path(inner, (t - spoken("licht-ddr", 1, "zwischen")) / 1.8); line(g, p, "#07090d", 11); line(g, p, "#b9c3d0", 5); g.restore(); }
  { const a = span(t, spoken("licht-ddr", 1, "DDR") + 0.3, T0.alt, 0.5, 0.4); write(g, "Die innerdeutsche Grenze", 88, 470, 60, { color: "#d5deea", weight: 600, alpha: a }); write(g, "1949 bis 1990", 88, 545, 40, { alpha: a }); }
  if (t > T0.alt && t < T0.haken) { const stop = clock.b, k = clamp((t - clock.a) / (clock.b - clock.a)), a = seg(t, T0.alt, T0.alt + 0.4) * (1 - seg(t, T0.haken - 0.9, T0.haken - 0.4)), y = Math.round(mix(clock.from, clock.to, k * k)), m = seg(t, stop - 0.1, stop + 0.4); write(g, String(y), 88, 500, 190, { color: WHITE, weight: 600, alpha: a * (1 - m) }); write(g, "Mittelalter", 88, 500, 130, { color: WHITE, weight: 600, alpha: a * m }); write(g, "Damals entstanden solche Namen.", 88, 610, 38, { alpha: a * m }); }
  // Words on the left
  const count = d3.bisect(order, t - 0.6), n = span(t, 1.8, T0.suche - 0.3, 0.4, 0.5); if (n) { write(g, de(count), 88, 480, 170, { color: WHITE, weight: 600, alpha: n }); write(g, "Orte in Deutschland", 88, 600, 44, { alpha: n }); }
  { const v = span(t, on("licht-alle-orte", 3), T0.suche - 0.3, 0.6, 0.5) * 0.9; if (v) { const p = Math.sin(Math.PI * clamp((t - on("licht-alle-orte", 3)) / 2.4)); g.save(); g.fillStyle = "#e6eef8"; g.globalAlpha = v; for (const i of cities) { const r = 1.6 + 2.6 * p; g.beginPath(); g.arc(at[i][0], at[i][1], r, 0, 7); g.fill(); } g.restore(); } }
  { const f = on("licht-an", 2) + 2.2, a = span(t, f, T0.hin + 0.4, 0.5, 0.5); write(g, de(Math.round(both.length * ease((t - f) / 1.4))), 88, 480, 170, { color: "#ffce00", weight: 600, alpha: a }); write(g, "enden auf -ow oder -itz", 88, 600, 44, { alpha: a }); }
  { const a = span(t, on("licht-zweifel", 2), T0.strich - 0.5, 0.5, 0.5); write(g, "Gibt es im Osten", 88, 460, 76, { color: WHITE, weight: 600, alpha: a }); write(g, "einfach mehr Orte?", 88, 545, 76, { color: WHITE, weight: 600, alpha: a }); }
  { const a = span(t, T0.hin + 1, T0.nur - 0.2, 0.6, 0.5); write(g, "Wo hört es auf?", 88, 500, 90, { color: WHITE, weight: 600, alpha: a }); }
  { const a = span(t, on("licht-nur-namen") + 0.4, T0.zweifel + 0.4, 0.5, 0.5); write(g, "Nicht eingezeichnet.", 88, 460, 76, { color: WHITE, weight: 600, alpha: a }); write(g, "Hier stehen nur Namen.", 88, 545, 40, { alpha: a }); }
  { const a = seg(t, T0.haken + 0.2, T0.haken + 0.8); write(g, "Wer hat diese Kante", 88, 480, 76, { color: WHITE, weight: 600, alpha: a }); write(g, "gezogen?", 88, 565, 76, { color: WHITE, weight: 600, alpha: a }); }
  finish(g, SOURCES + (t > T0.kante && t < T0.nur + 1.8 || t > T0.zufall ? " Die Kante ist gerechnet." : "") + (t > T0.ddr && t < T0.haken ? " Innerdeutsche Grenze angenähert nach heutigen Landesgrenzen." : ""));
  const fade = Math.max(1 - seg(t, 0, 0.6), seg(t, DATA.voice.seconds - 0.8, DATA.voice.seconds - 0.1)); if (fade) { g.fillStyle = `rgba(7,9,13,${fade})`; g.fillRect(0, 0, W, H); }
}; } };
/** `lamps` of the look, for lists that are drawn at a strength of their own. */
function lamps_(l: Ctx, list: number[], t: number, from: number, long: number, scale: number, dim: number) {
  l.fillStyle = YELLOW.lamp; for (const i of list) { const k = clamp((t - from - luck[i] * long) / 0.5); if (k <= 0) continue; const s = scale * (1 + 1.5 * Math.sin(Math.PI * k) * (1 - k)); l.globalAlpha = dim * Math.min(1, k * 3) * (0.78 + luck[(i * 7) % luck.length] * 0.22); l.beginPath(); l.roundRect(at[i][0] - 2.6 * s, at[i][1] - 1.7 * s, 5.2 * s, 3.4 * s, 0.6 * s); l.fill(); }
  l.globalAlpha = 1;
}
export const SCENE2: Clip[] = [run];
