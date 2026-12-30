/** Episode 1, the place names: six movements on one frame. Germany stands on the right, as in the map looks; the words stand left. */
import { BLUES, C, clamp, de, dot, ease, H, line, mix, seg, text, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
declare const d3: any;
declare const DATA: any;
type Place = [name: string, lon: number, lat: number, size: number, kind: number];

export const S = DATA.show, OW = C.orange, ITZ = "#8a4fd0", WEST = C.blue, DUST = "#b9bec6", GROUND = "#eceef1";
export const places = DATA.places as Place[];
const SRC = "Orte: Overture Maps, OpenStreetMap-Mitwirkende (ODbL), 16. Dezember 2026";

// EPSG:3035, 1.16 pixels a kilometre, Germany's left edge at 1040 and its top at 38.
export const proj = d3.geoAzimuthalEqualArea().rotate([-10, -52]).scale(6371 * 1.16).translate([0, 0]).precision(0.1);
{ const b = d3.geoPath(proj).bounds({ type: "Feature", geometry: DATA.germany }); proj.translate([1040 - b[0][0], 38 - b[0][1]]); }
export const shape = new Path2D(d3.geoPath(proj)({ type: "Feature", geometry: DATA.germany }));
export const at = places.map((p) => proj([p[1], p[2]]) as P);
/** A number from 0 to 1 for each place, always the same, so that points light up in no telling order. */
export const luck = places.map((_, i) => { const x = Math.sin((i + 1) * 12.9898) * 43758.5453; return x - Math.floor(x); });
export const idx = (f: (p: Place) => boolean) => places.flatMap((p, i) => (f(p) ? [i] : []));
export const ow = idx((p) => p[4] === 1), itz = idx((p) => p[4] === 2), both = [...ow, ...itz], west = idx((p) => p[4] === 3);
export const border = (DATA.line as P[]).map((p) => proj(p) as P);
export const rivers = new Path2D(d3.geoPath(proj)({ type: "GeometryCollection", geometries: DATA.rivers.map((r: any) => r.geometry) }));

let dustLayer: HTMLCanvasElement | undefined;
function dust(g: Ctx, alpha: number) {
  if (!dustLayer) {
    dustLayer = document.createElement("canvas"); dustLayer.width = W; dustLayer.height = H;
    const d = dustLayer.getContext("2d")!; d.fillStyle = DUST; for (const [x, y] of at) d.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
  }
  g.save(); g.globalAlpha *= alpha; g.drawImage(dustLayer, 0, 0); g.restore();
}
function base(g: Ctx, alpha = 1, dusty = 1) {
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = alpha; g.fillStyle = GROUND; g.fill(shape); g.restore();
  if (dusty) dust(g, dusty * alpha);
}
function points(g: Ctx, list: number[], color: string, r = 2.6, alpha = 1) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha *= alpha; g.fillStyle = color; g.beginPath();
  for (const i of list) { const [x, y] = at[i]; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  g.fill(); g.restore();
}
/** Points that light up one after the other: each swells and settles. */
function light(g: Ctx, list: number[], color: string, t: number, from: number, long: number) {
  g.fillStyle = color;
  for (const i of list) { const k = clamp((t - from - luck[i] * long) / 0.5); if (k <= 0) continue; const r = 2.6 * (1 + 1.6 * Math.sin(Math.PI * k) * (1 - k)) * Math.min(1, k * 3); g.beginPath(); g.arc(at[i][0], at[i][1], r, 0, 7); g.fill(); }
}
function title(g: Ctx, lines: string[], alpha = 1) { lines.forEach((l, i) => text(g, l, 88, 120 + i * 68, { size: 58, weight: 700, alpha })); }
const say = (g: Ctx, s: string, y: number, alpha: number, o = {}) => text(g, s, 88, y, { size: 30, color: C.ink2, alpha, ...o });
function source(g: Ctx, s = SRC) { text(g, s, 88, 1040, { size: 18, color: C.ink2 }); }
/** A name with its ending in colour; `x` is its left edge or, with `mid`, its middle. */
function name(g: Ctx, n: string, x: number, y: number, size: number, color: string, k = 1, alpha = 1, mid = false) {
  const cut = (n.match(/(ow|itz|ingen|heim)$/) ?? [""])[0].length, stem = n.slice(0, n.length - cut), end = n.slice(n.length - cut);
  g.save(); g.globalAlpha *= alpha; g.font = `700 ${size}px Inter`; g.textBaseline = "middle"; g.textAlign = "left"; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.lineWidth = size * 0.22;
  const w = g.measureText(stem).width; if (mid) x -= g.measureText(n).width / 2;
  g.strokeText(n, x, y); g.fillStyle = C.ink; g.fillText(stem, x, y); g.fillStyle = d3.interpolateRgb(C.ink, color)(k); g.fillText(end, x + w, y); g.restore();
}

/** 1. Names stand written, their endings light up, and each shrinks into its point. */
const word: Clip = { id: "n1-wort-wird-punkt", seconds: 10, make() {
  const list = ["Teltow", "Görlitz", "Güstrow", "Chemnitz", "Rathenow", "Colditz", "Hagenow", "Zeitz"].map((n) => { const i = idx((p) => p[0] === n).sort((a, b) => places[b][3] - places[a][3])[0]; return { n, i, color: places[i][4] === 1 ? OW : ITZ }; });
  return (g, t) => {
    base(g, seg(t, 3.8, 4.8), seg(t, 4.2, 5.2));
    title(g, ["Was haben diese Orte", "gemeinsam?"], 1 - seg(t, 8.2, 8.6)); title(g, ["Ihre Endung.", "Und ihre Gegend."], seg(t, 8.5, 9));
    list.forEach((o, r) => {
      const inn = seg(t, 0.3 + r * 0.16, 0.8 + r * 0.16), k = seg(t, 4.6 + r * 0.32, 6 + r * 0.32), [px, py] = at[o.i];
      const x = 88 + (r % 2) * 390, y = 370 + Math.floor(r / 2) * 118;
      const size = mix(72, 20, k), w = size * o.n.length * 0.29, cx = mix(x, px - w, k), cy = mix(y, py - 18, k) - Math.sin(Math.PI * k) * 90;
      if (k > 0.75) dot(g, px, py, 7 * seg(k, 0.75, 1), o.color);
      name(g, o.n, cx, cy + (1 - inn) * 20, size, o.color, seg(t, 2.4, 3), inn);
    });
    source(g);
  };
} };

/** 2. Every place is dust; the endings light up in two colours, and the west answers. */
const lights: Clip = { id: "n2-lichter", seconds: 13, make: () => (g, t) => {
  base(g, 1, 1); title(g, ["Zwei Endungen,", "eine Seite der Karte"]);
  say(g, `Jeder graue Punkt ist ein Ort: ${de(S.places)}`, 270, seg(t, 0.4, 0.9));
  light(g, west, WEST, t, 8.6, 1.8); light(g, ow, OW, t, 1.8, 2); light(g, itz, ITZ, t, 4.8, 2);
  const row = (y: number, end: string, n: number, color: string, from: number, long: number) => { const a = seg(t, from, from + 0.4); if (!a) return; dot(g, 104, y, 13, color, a); text(g, end, 138, y, { size: 54, weight: 700, alpha: a }); text(g, de(Math.round(n * clamp((t - from) / long))), 880, y, { size: 54, weight: 700, align: "right", alpha: a }); };
  row(420, "-ow", S.endings.ow, OW, 1.8, 2.3); row(510, "-itz", S.endings.itz, ITZ, 4.8, 2.3); row(640, "-ingen, -heim", S.endings.ingen_heim, WEST, 8.6, 2.1);
  say(g, "Die einen liegen fast nur im Osten,", 760, seg(t, 11, 11.5)); say(g, "die anderen fast nur im Westen.", 802, seg(t, 11, 11.5));
  source(g);
} };

/** 3. The line where the endings stop draws itself; two rivers answer. */
const edge: Clip = { id: "n3-linie", seconds: 12, make: () => (g, t) => {
  base(g); points(g, west, WEST, 2.6, 1 - seg(t, 0, 0.8)); points(g, ow, OW); points(g, itz, d3.interpolateRgb(ITZ, OW)(seg(t, 0, 0.8)));
  title(g, ["Hier hört es auf"]);
  const run = seg(t, 1, 5), n = run * (border.length - 1), i = Math.floor(n), pts = border.slice(0, i + 1);
  if (i < border.length - 1) pts.push([mix(border[i][0], border[i + 1][0], n - i), mix(border[i][1], border[i + 1][1], n - i)]);
  const side = seg(t, 5.2, 6);
  if (side > 0) { g.save(); g.globalAlpha = side * 0.1; g.clip(shape); g.beginPath(); border.forEach((p, q) => g[q ? "lineTo" : "moveTo"](p[0], p[1])); g.lineTo(W, border[border.length - 1][1]); g.lineTo(W, border[0][1]); g.closePath(); g.fillStyle = OW; g.fill(); g.restore(); }
  const water = seg(t, 8.6, 9.6); if (water > 0) { g.save(); g.globalAlpha = water; g.clip(shape); g.strokeStyle = WEST; g.lineWidth = 5; g.lineJoin = g.lineCap = "round"; g.stroke(rivers); g.restore(); text(g, "Elbe", 1500, 318, { size: 24, weight: 700, halo: true, alpha: water, color: BLUES[5] }); text(g, "Saale", 1478, 640, { size: 24, weight: 700, halo: true, alpha: water, color: BLUES[5] }); }
  if (t > 1) { line(g, pts, "#fff", 11); line(g, pts, C.ink, 5); const e = pts[pts.length - 1]; if (run < 1) dot(g, e[0], e[1], 9, C.ink); }
  const L = S.line;
  text(g, `Jeder ${L.east_one_in}. Ort`, 88, 330, { size: 76, weight: 700, alpha: side }); say(g, "östlich der Linie endet auf -ow oder -itz.", 396, side);
  text(g, `Etwa jeder ${Math.round(L.west_one_in / 50) * 50}.`, 88, 520, { size: 76, weight: 700, alpha: seg(t, 6.6, 7.2) }); say(g, "Ort ist es westlich davon.", 586, seg(t, 6.6, 7.2));
  say(g, "Elbe und Saale laufen streckenweise mit.", 730, water, { color: BLUES[5], weight: 600 });
  say(g, "Die Linie ist gerechnet: Westlich von ihr endet im Umkreis", 930, side, { size: 22 }); say(g, "weniger als jeder 33. Ort so. Keine historische Grenze.", 962, side, { size: 22 });
  source(g, SRC + ". Flüsse: Natural Earth. Gerechnet von 50 bis 54,3 Grad Nord");
} };

/** 4. The points fall straight down and pile up: the map turns into a chart that keeps west and east. */
const fall: Clip = { id: "n4-karte-faellt", seconds: 12, make() {
  const bin = 14, across = 3, pitch = 4.4, floor = 985, count = new Map<number, number>();
  const items = [...both].sort((a, b) => at[b][1] - at[a][1]).map((i) => { const c = Math.floor((at[i][0] - 1040) / bin), n = count.get(c) ?? 0; count.set(c, n + 1); return { i, x: 1040 + c * bin + 2.4 + (n % across) * pitch, y: floor - 4 - Math.floor(n / across) * pitch }; });
  const towns: [string, number, number][] = [["Köln", 6.96, 50.94], ["Hannover", 9.73, 52.37], ["Berlin", 13.4, 52.52]];
  return (g, t) => {
    const down = seg(t, 1.4, 2.6) - seg(t, 9.6, 10.8);
    base(g, 1 - down * 0.75, 1 - down);
    { const a = 1 - seg(t, 0, 0.8); if (a) { g.save(); g.globalAlpha = a; line(g, border, C.ink, 5); g.restore(); } }
    title(g, ["Im Westen fast nichts,", "im Osten ein Berg"]);
    g.fillStyle = OW;
    for (const o of items) { const late = luck[o.i] * 0.9, k = clamp((t - 1.4 - late) / 1.5), kk = k * k - ease(clamp((t - 9.2 - late) / 1.4)) * (k >= 1 ? 1 : 0); g.beginPath(); g.arc(mix(at[o.i][0], o.x, kk), mix(at[o.i][1], o.y, kk), 2.5, 0, 7); g.fill(); }
    const a = seg(t, 3.6, 4.2) * (1 - seg(t, 8.8, 9.3));
    g.save(); g.globalAlpha = a; line(g, [[1040, floor], [1785, floor]], C.axis, 2); g.restore();
    for (const [n, lon, lat] of towns) { const p = proj([lon, lat]); g.save(); g.globalAlpha = a; line(g, [[p[0], floor], [p[0], floor + 10]], C.axis, 2); g.restore(); text(g, n, p[0], floor + 28, { size: 22, color: C.ink2, align: "center", alpha: a }); }
    text(g, `${de(S.east_of_11.both_percent)} %`, 88, 400, { size: 110, weight: 700, alpha: seg(t, 4.4, 5) }); say(g, "der Orte auf -ow und -itz liegen östlich", 486, seg(t, 4.4, 5)); say(g, "des 11. Längengrads.", 526, seg(t, 4.4, 5));
    text(g, `${de(S.east_of_11.all_percent)} %`, 88, 660, { size: 110, weight: 700, alpha: seg(t, 6.2, 6.8), color: "#8b9099" }); say(g, "sind es bei allen Orten.", 746, seg(t, 6.2, 6.8));
    source(g);
  };
} };

/** 5. The odd ones west of the line show themselves, one name after the other. */
const odd: Clip = { id: "n5-ausreisser", seconds: 12, make() {
  const far = both.filter((i) => places[i][1] < 10), pick = ["Titz", "Ihlow", "Urmitz", "Bitz", "Schlitz", "Merkenfritz", "Bomlitz", "Austerlitz"].map((n) => far.find((i) => places[i][0] === n)!).sort((a, b) => at[a][1] - at[b][1]);
  return (g, t) => {
    base(g); points(g, both, OW, 2.6, 1 - 0.8 * seg(t, 0.8, 1.6)); points(g, far, OW, mix(2.6, 6, seg(t, 1, 1.8)));
    title(g, ["Und die hier?"]); say(g, `${S.odd_ones_west_of_10} Orte weit im Westen enden genauso.`, 200, seg(t, 1.2, 1.7));
    pick.forEach((i, r) => {
      const a = seg(t, 2.2 + r * 0.7, 2.6 + r * 0.7), [x, y] = at[i], ly = 300 + r * 74; if (!a) return;
      const pulse = clamp((t - 2.2 - r * 0.7) / 0.9); g.save(); g.globalAlpha = 1 - pulse; g.beginPath(); g.arc(x, y, 6 + pulse * 40, 0, 7); g.strokeStyle = OW; g.lineWidth = 4; g.stroke();
      g.globalAlpha = a; line(g, [[420, ly], [mix(420, 900, a), ly], [mix(420, x, a), mix(ly, y, a)]], C.axis, 1.5); g.restore(); dot(g, x, y, 8, OW, a); name(g, places[i][0], 88, ly, 46, OW, 1, a);
    });
    say(g, "Die Endung allein beweist noch keine Herkunft.", 940, seg(t, 8.6, 9.2), { weight: 700, color: C.ink });
    source(g);
  };
} };

/** 6. A flight down to one town, until the names round it can be read. */
const flight: Clip = { id: "n6-flug", seconds: 12, make() {
  const home = places.findIndex((p) => p[0] === "Lüchow" && p[1] > 11), c = at[home], Z = 15, mid: P = [1290, 560];
  const view = (z: number, k: number, p: P): P => [mix(c[0], mid[0], k) + (p[0] - c[0]) * z, mix(c[1], mid[1], k) + (p[1] - c[1]) * z];
  const box = { x: 560, y: 60 }, order = idx(() => true).filter((i) => { const p = view(Z, 1, at[i]); return p[0] > 300 && p[0] < W + 100 && p[1] > -50 && p[1] < H + 50; });
  // Bigger places name themselves first; a name that would touch another one stays out.
  const taken: number[][] = [], named: { i: number; n: string }[] = [];
  for (const i of [...order].sort((a, b) => (a === home ? -1 : b === home ? 1 : places[b][3] - places[a][3] || Number(places[b][4] > 0) - Number(places[a][4] > 0) || a - b))) {
    const p = view(Z, 1, at[i]), s = i === home ? 44 : 24, n = places[i][0], w = n.length * s * 0.6, r = [p[0] - w / 2, p[1] - s - 14, p[0] + w / 2, p[1] + 10];
    if (r[0] < box.x + 60 || r[2] > W - 20 || r[1] < 20 || r[3] > H - 30 || n.length > 18 || taken.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) continue;
    taken.push(r); named.push({ i, n });
  }
  return (g, t) => {
    const k = seg(t, 1.6, 6), z = Math.exp(Math.log(Z) * k), L = S.luechow_15_km;
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    const o = view(z, k, [0, 0]);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate(o[0], o[1]); g.scale(z, z); g.fillStyle = GROUND; g.fill(shape); g.clip(shape); g.strokeStyle = "#b9d5f6"; g.lineWidth = mix(3, 9, k) / z; g.stroke(rivers); g.restore();
    for (let i = 0; i < places.length; i++) {
      const p = view(z, k, at[i]); if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) continue;
      const q = places[i][4]; if (!q) { const r = mix(0.6, 5, k); g.fillStyle = DUST; if (r < 1.2) g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); else { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); } }
    }
    for (const i of [...west, ...both]) { const p = view(z, k, at[i]); if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) continue; g.fillStyle = places[i][4] === 3 ? WEST : OW; g.globalAlpha = places[i][4] === 3 ? seg(t, 0, 0.8) : 1; g.beginPath(); g.arc(p[0], p[1], mix(2.6, 9, k), 0, 7); g.fill(); g.globalAlpha = 1; }
    named.forEach((m, r) => { const p = view(z, k, at[m.i]), a = m.i === home ? seg(t, 2, 3) : seg(t, 5.2 + (r / named.length) * 1.6, 5.7 + (r / named.length) * 1.6), s = m.i === home ? 44 : 24; if (a) name(g, m.n, p[0], p[1] - s * 0.55 - 14, s, places[m.i][4] === 3 ? WEST : OW, 1, a, true); });
    const g1 = g.createLinearGradient(0, 0, 760, 0); g1.addColorStop(0, "rgba(255,255,255,1)"); g1.addColorStop(0.72, "rgba(255,255,255,1)"); g1.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = g1; g.fillRect(0, 0, 760, H);
    title(g, ["Und wie heißt", "dein Ort?"]);
    text(g, `${L.ow_itz} von ${L.places}`, 88, 440, { size: 84, weight: 700, alpha: seg(t, 7.4, 8) }); say(g, "Orten rund um Lüchow", 516, seg(t, 7.4, 8)); say(g, "enden auf -ow oder -itz.", 556, seg(t, 7.4, 8)); say(g, "Umkreis: 15 Kilometer", 610, seg(t, 7.4, 8), { size: 22 });
    source(g, "Orte: Overture Maps, OpenStreetMap-Mitwirkende (ODbL)"); 
  };
} };

export const CLIPS: Clip[] = [word, lights, edge, fall, odd, flight];
