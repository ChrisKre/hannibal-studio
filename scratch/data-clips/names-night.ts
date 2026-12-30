/** Episode 1, the movements in the look Chris chose, "road signs at night". Look: scratch/map-styles/styles/ep1-schild.js; data and places: names.ts. */
import { clamp, de, ease, H, line, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, border, both, idx, itz, luck, ow, places, rivers, S, shape, west } from "./names.ts";
declare const d3: any;

// `lamp` is the colour of a sign too small to read, `plate` the ground of one that can be read.
export const YELLOW = { lamp: "#ffce00", plate: "#ffce00", ink: "#14130c" };
export const ORANGE = { lamp: "#ff7a1a", plate: "#ff7a1a", ink: "#14130c" };
export const PALE = "#cfe3ff", NIGHT_INK = "#aebccd", QUIET = "#748396", FACE = "Barlow Semi Condensed";
export const SOURCES = "Daten: Overture Maps, © OpenStreetMap-Mitwirkende (ODbL). Umriss und Flüsse: Natural Earth.";
/** The film shows both endings in yellow until its scene 4 tells them apart: `tones.apart = false` does that. */
export const tones = { apart: true };
export const kindOf = (i: number) => (places[i][4] === 1 || !tones.apart ? YELLOW : ORANGE);

export const sheet = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d")!; };
export const write = (g: Ctx, s: string, x: number, y: number, size: number, o: { color?: string; alpha?: number; weight?: number; align?: CanvasTextAlign } = {}) => {
  if (o.alpha === 0) return;
  g.save(); g.globalAlpha *= o.alpha ?? 1; g.font = `${o.weight ?? 500} ${size}px ${FACE}`; g.textAlign = o.align ?? "left"; g.textBaseline = "alphabetic"; g.fillStyle = o.color ?? NIGHT_INK; g.fillText(s, x, y + size * 0.34); g.restore();
};

let far: HTMLCanvasElement | undefined;
/** Land, rivers and every other place, at the scale of the country. */
export function night(g: Ctx, alpha = 1) {
  if (!far) {
    const l = sheet(); l.fillStyle = "#11161e"; l.fill(shape); l.strokeStyle = "#2c3746"; l.lineWidth = 1.2; l.stroke(shape);
    l.save(); l.clip(shape); l.strokeStyle = "#24435e"; l.lineWidth = 1.3; l.stroke(rivers); l.restore();
    l.fillStyle = "#7890a8"; at.forEach(([x, y], i) => { l.globalAlpha = 0.2 + luck[i] * 0.25; l.fillRect(x - 0.5, y - 0.5, 1, 1); });
    far = l.canvas;
  }
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = alpha; g.drawImage(far, 0, 0); g.restore();
}

let lampSheet: Ctx | undefined, haze: Ctx | undefined, noise: HTMLCanvasElement | undefined;
/** Draws what shines on its own sheet, then the sheet with its glow over the picture. */
export function shine(g: Ctx, paint: (l: Ctx) => void, wide = 16, strong = 0.5, tight = 0.45) {
  lampSheet ??= sheet(); haze ??= sheet(W / 4, H / 4);
  lampSheet.clearRect(0, 0, W, H); lampSheet.save(); paint(lampSheet); lampSheet.restore();
  g.save(); g.globalCompositeOperation = "lighter"; g.imageSmoothingQuality = "high";
  for (const [b, a] of [[3, tight], [wide, strong]]) { if (a < 0.01) continue; haze.clearRect(0, 0, W / 4, H / 4); haze.filter = `blur(${b / 4}px)`; haze.drawImage(lampSheet.canvas, 0, 0, W / 4, H / 4); haze.filter = "none"; g.globalAlpha = a; g.drawImage(haze.canvas, 0, 0, W, H); }
  g.restore(); g.drawImage(lampSheet.canvas, 0, 0);
}
export function finish(g: Ctx, words = SOURCES) {
  write(g, words, 88, 1040, 18, { color: QUIET });
  if (!noise) { const l = sheet(), img = l.createImageData(W, H); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < img.data.length; i += 4) { const n = r() + r() - 1; img.data[i] = img.data[i + 1] = img.data[i + 2] = n > 0 ? 255 : 0; img.data[i + 3] = Math.abs(n) * 9; } l.putImageData(img, 0, 0); noise = l.canvas; }
  g.drawImage(noise, 0, 0);
}

type Tone = typeof YELLOW;
const between = (a: Tone, b: Tone, k: number): Tone => ({ lamp: d3.interpolateRgb(a.lamp, b.lamp)(k), plate: d3.interpolateRgb(a.plate, b.plate)(k), ink: d3.interpolateRgb(a.ink, b.ink)(k) });
export function board(l: Ctx, x: number, y: number, w: number, h: number, tone: Tone, edgeWidth: number) {
  l.fillStyle = tone.plate; l.beginPath(); l.roundRect(x, y, w, h, h * 0.16); l.fill();
  if (edgeWidth > 0.3) { l.strokeStyle = tone.ink; l.lineWidth = edgeWidth; l.beginPath(); l.roundRect(x + edgeWidth * 1.4, y + edgeWidth * 1.4, w - edgeWidth * 2.8, h - edgeWidth * 2.8, h * 0.11); l.stroke(); }
}
/** A place sign round its middle. `mark` turns the ending round: writing becomes ground. Returns its width. */
export function placeSign(l: Ctx, n: string, cx: number, cy: number, size: number, tone: Tone, o: { mark?: number; alpha?: number; left?: boolean } = {}) {
  l.save(); l.globalAlpha *= o.alpha ?? 1; l.font = `600 ${size}px ${FACE}`; l.textAlign = "left"; l.textBaseline = "alphabetic";
  const full = l.measureText(n).width, w = full + size * 0.95, h = size * 1.55, x = o.left ? cx : cx - w / 2, tx = x + size * 0.475, base = cy + size * 0.34;
  board(l, x, cy - h / 2, w, h, tone, size * 0.075);
  l.fillStyle = tone.ink; l.fillText(n, tx, base);
  const cut = (n.match(/(ow|itz)$/) ?? [""])[0], mark = o.mark ?? 0;
  if (mark > 0 && cut) {
    const sx = tx + l.measureText(n.slice(0, -cut.length)).width, ew = l.measureText(cut).width + size * 0.1, bx = sx + size * 0.015;
    l.beginPath(); l.rect(bx, cy - h, ew * mark, h * 2); l.clip();
    l.fillStyle = tone.ink; l.beginPath(); l.roundRect(bx, cy - size * 0.52, ew, size * 1.04, size * 0.1); l.fill(); l.fillStyle = tone.plate; l.fillText(cut, sx + size * 0.04, base);
  }
  l.restore(); return w;
}
/** The title is a place sign itself. */
export function heading(l: Ctx, lines: string[], alpha = 1, size = 74) {
  if (!alpha) return;
  l.save(); l.globalAlpha *= alpha; l.font = `600 ${size}px ${FACE}`; l.textAlign = "center"; l.textBaseline = "alphabetic";
  const w = Math.max(...lines.map((s) => l.measureText(s).width)) + size * 0.9, h = size * (0.62 + lines.length * 1.05);
  l.fillStyle = YELLOW.plate; l.beginPath(); l.roundRect(88, 80, w, h, 18); l.fill(); l.strokeStyle = l.fillStyle = YELLOW.ink; l.lineWidth = 6; l.beginPath(); l.roundRect(96, 88, w - 16, h - 16, 12); l.stroke();
  lines.forEach((s, i) => l.fillText(s, 88 + w / 2, 80 + size * (1.17 + i * 1.05))); l.restore();
}
/** Small signs, too small to read; each flares when it lights up. */
export function lamps(l: Ctx, list: number[], t = 99, from = 0, long = 0, scale = 1, dim = 1) {
  for (const i of list) {
    const k = clamp((t - from - luck[i] * long) / 0.5); if (k <= 0) continue;
    const s = scale * (1 + 1.5 * Math.sin(Math.PI * k) * (1 - k)); l.globalAlpha = dim * Math.min(1, k * 3) * (0.78 + luck[(i * 7) % luck.length] * 0.22); l.fillStyle = kindOf(i).lamp;
    l.beginPath(); l.roundRect(at[i][0] - 2.6 * s, at[i][1] - 1.7 * s, 5.2 * s, 3.4 * s, 0.6 * s); l.fill();
  }
  l.globalAlpha = 1;
}
function pale(g: Ctx, list: number[], t = 99, from = 0, long = 0) {
  g.save(); g.fillStyle = PALE;
  for (const i of list) { const k = clamp((t - from - luck[i] * long) / 0.5); if (k <= 0) continue; const q = 2.2 * (1 + 2 * Math.sin(Math.PI * k) * (1 - k)); g.globalAlpha = k * 0.95; g.fillRect(at[i][0] - q / 2, at[i][1] - q / 2, q, q); }
  g.restore();
}

/** 1. Eight signs stand there, their endings turn round, those in -itz turn orange, and each shrinks into its place. */
const nightWord: Clip = { id: "s1-schild-wird-punkt", seconds: 11, make() {
  // Where a sign settles beside its point, so that neighbours do not cover each other.
  const beside: Record<string, P> = { Rathenow: [-40, -28], Teltow: [30, 28], Colditz: [10, -30], Zeitz: [-58, 0], Chemnitz: [10, 28] };
  const list = ["Teltow", "Görlitz", "Güstrow", "Chemnitz", "Rathenow", "Colditz", "Hagenow", "Zeitz"].map((n) => ({ n, i: idx((p) => p[0] === n).sort((a, b) => places[b][3] - places[a][3])[0] }));
  return (g, t) => {
    night(g, seg(t, 4.6, 5.8));
    shine(g, (l) => {
      heading(l, ["Was haben diese Orte", "gemeinsam?"], 1 - seg(t, 9, 9.3)); heading(l, ["Ihre Endung.", "Und ihre Gegend."], seg(t, 9.3, 9.7));
      list.forEach((o, r) => {
        const inn = seg(t, 0.3 + r * 0.16, 0.8 + r * 0.16), k = seg(t, 5.4 + r * 0.32, 6.9 + r * 0.32), [px, py] = at[o.i]; if (!inn) return;
        const x = 270 + (r % 2) * 400, y = 420 + Math.floor(r / 2) * 140, size = mix(66, 22, k);
        const tone = o.n.endsWith("itz") ? between(YELLOW, ORANGE, seg(t, 3.8, 4.4)) : YELLOW;
        if (k > 0.8) { l.save(); l.globalAlpha = seg(k, 0.8, 1); l.fillStyle = tone.lamp; l.beginPath(); l.roundRect(px - 6, py - 4, 12, 8, 1.5); l.fill(); l.restore(); }
        const [bx, by] = beside[o.n] ?? [0, -28];
        placeSign(l, o.n, mix(x, px + bx, k), mix(y, py + by, k) - Math.sin(Math.PI * k) * 90 + (1 - inn) * 20, size, tone, { mark: seg(t, 2.3 + r * 0.05, 2.9 + r * 0.05), alpha: inn });
      });
    }, 26, 0.24, 0);
    finish(g);
  };
} };

/** 2. The country lies in the dark; the signs of each ending light up, and the west answers. */
const nightLights: Clip = { id: "s2-lichter", seconds: 13, make: () => (g, t) => {
  night(g); pale(g, west, t, 8.6, 1.8);
  const row = (y: number, n: number, from: number, long: number) => write(g, de(Math.round(n * clamp((t - from) / long))), 790, y, 72, { color: "#fff", weight: 600, align: "right", alpha: seg(t, from, from + 0.4) });
  shine(g, (l) => {
    lamps(l, ow, t, 1.8, 2); lamps(l, itz, t, 4.8, 2); heading(l, ["Zwei Endungen,", "eine Seite der Karte"]);
    placeSign(l, "-ow", 88, 455, 58, YELLOW, { left: true, alpha: seg(t, 1.8, 2.2) }); placeSign(l, "-itz", 88, 570, 58, ORANGE, { left: true, alpha: seg(t, 4.8, 5.2) });
  });
  write(g, `Jeder Punkt ist ein Ort: ${de(S.places)}`, 88, 345, 32, { alpha: seg(t, 0.4, 0.9) });
  row(455, S.endings.ow, 1.8, 2.3); row(570, S.endings.itz, 4.8, 2.3); row(700, S.endings.ingen_heim, 8.6, 2.1);
  const w = seg(t, 8.6, 9); g.save(); g.globalAlpha = w; g.fillStyle = PALE; g.fillRect(88, 693, 14, 14); g.restore(); write(g, "-ingen, -heim", 122, 700, 50, { color: PALE, weight: 600, alpha: w });
  const a = seg(t, 11, 11.5); write(g, "Die einen liegen fast nur im Osten,", 88, 830, 34, { alpha: a }); write(g, "die anderen fast nur im Westen.", 88, 874, 34, { alpha: a });
  finish(g);
} };

/** 3. The line west of which the endings are rare draws itself as a road marking; two rivers answer. */
const nightEdge: Clip = { id: "s3-linie", seconds: 12, make: () => (g, t) => {
  night(g); const gone = 1 - seg(t, 0, 0.8); if (gone) { g.save(); g.globalAlpha = gone; pale(g, west); g.restore(); }
  const run = seg(t, 1, 5), n = run * (border.length - 1), i = Math.floor(n), pts = border.slice(0, i + 1);
  if (i < border.length - 1) pts.push([mix(border[i][0], border[i + 1][0], n - i), mix(border[i][1], border[i + 1][1], n - i)]);
  const side = seg(t, 5.2, 6), later = seg(t, 6.6, 7.2), water = seg(t, 8.6, 9.6);
  if (water) { g.save(); g.globalAlpha = water; g.clip(shape); g.strokeStyle = "#4b9be0"; g.lineWidth = 4.5; g.lineJoin = g.lineCap = "round"; g.stroke(rivers); g.restore(); }
  shine(g, (l) => { l.globalAlpha = 1; lamps(l, both); heading(l, ["Hier wird es selten"], 1, 84); });
  if (t > 1) { line(g, pts, "#07090d", 13); line(g, pts, "#ffffff", 6, [20, 15]); }
  for (const [s, x, y] of [["Elbe", 1452, 330], ["Saale", 1550, 668]] as [string, number, number][]) { if (!water) continue; g.save(); g.globalAlpha = water; g.font = `600 30px ${FACE}`; g.strokeStyle = "#07090d"; g.lineWidth = 8; g.lineJoin = "round"; g.strokeText(s, x, y + 10); g.restore(); write(g, s, x, y, 30, { color: "#8cc4f5", weight: 600, alpha: water }); }
  write(g, `Jeder ${S.line.east_one_in}. Ort`, 88, 350, 92, { color: "#fff", weight: 600, alpha: side }); write(g, "östlich der Linie endet auf -ow oder -itz.", 88, 422, 34, { alpha: side });
  write(g, `Etwa jeder ${Math.round(S.line.west_one_in / 50) * 50}.`, 88, 550, 92, { color: "#fff", weight: 600, alpha: later }); write(g, "Ort ist es westlich davon.", 88, 622, 34, { alpha: later });
  write(g, "Elbe und Saale laufen streckenweise mit.", 88, 760, 34, { color: "#8cc4f5", weight: 600, alpha: water });
  write(g, "Die Linie ist gerechnet: Westlich von ihr endet im Umkreis", 88, 920, 25, { alpha: side }); write(g, "weniger als jeder 33. Ort so. Keine historische Grenze.", 88, 954, 25, { alpha: side });
  finish(g, SOURCES + " Gerechnet von 50 bis 54,3 Grad Nord.");
} };

/** 5. The odd ones in the west switch on, one sign after the other. */
const nightOdd: Clip = { id: "s5-ausreisser", seconds: 12, make() {
  const away = both.filter((i) => places[i][1] < 10), pick = ["Titz", "Ihlow", "Urmitz", "Bitz", "Schlitz", "Merkenfritz", "Bomlitz", "Austerlitz"].map((n) => away.find((i) => places[i][0] === n)!).sort((a, b) => at[a][1] - at[b][1]);
  const rest = both.filter((i) => places[i][1] >= 10);
  return (g, t) => {
    night(g);
    const dim = 1 - 0.8 * seg(t, 0.8, 1.6), ends: number[] = [];
    shine(g, (l) => { lamps(l, rest, 99, 0, 0, 1, dim); }, 16, 0.5 * dim, 0.45 * dim);
    shine(g, (l) => {
      heading(l, ["Und die hier?"], 1, 84); lamps(l, away, 99, 0, 0, mix(1, 2.2, seg(t, 1, 1.8)));
      pick.forEach((i, r) => { const a = seg(t, 2.2 + r * 0.7, 2.6 + r * 0.7); ends[r] = 88 + placeSign(l, places[i][0], 88, 350 + r * 72, 38, kindOf(i), { left: true, mark: 1, alpha: a }); });
    }, 18, 0.45);
    pick.forEach((i, r) => {
      const s = t - 2.2 - r * 0.7, a = seg(s, 0, 0.4), [x, y] = at[i], ly = 350 + r * 72; if (!a) return;
      const pulse = clamp(s / 0.9), c = kindOf(i).lamp;
      g.save(); g.globalAlpha = 0.55 * a; line(g, [[ends[r] + 14, ly], [mix(ends[r] + 14, 800, a), ly], [mix(ends[r] + 14, x, a), mix(ly, y, a)]], PALE, 1.4); g.globalAlpha = 1 - pulse; g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 6 + pulse * 40, 0, 7); g.stroke(); g.restore();
      g.fillStyle = c; g.beginPath(); g.roundRect(x - 9, y - 6, 18, 12, 2); g.fill();
    });
    write(g, `${S.odd_ones_west_of_10} Orte weit im Westen enden genauso.`, 88, 272, 34, { alpha: seg(t, 1.2, 1.7) });
    write(g, "Die Endung allein beweist noch keine Herkunft.", 88, 950, 36, { color: "#fff", weight: 600, alpha: seg(t, 8.6, 9.2) });
    finish(g);
  };
} };

/** 6. The flight down to one town, until the signs can be read. */
const nightFlight: Clip = { id: "s6-flug", seconds: 12, make() {
  const home = places.findIndex((p) => p[0] === "Lüchow" && p[1] > 11), c = at[home], Z = 15, mid: P = [1290, 560], pen = sheet();
  const view = (z: number, k: number, p: P): P => [mix(c[0], mid[0], k) + (p[0] - c[0]) * z, mix(c[1], mid[1], k) + (p[1] - c[1]) * z];
  const own = (i: number) => places[i][4] === 1 || places[i][4] === 2, sizeOf = (i: number) => (i === home ? 44 : own(i) ? 21 + places[i][3] * 4 : 19);
  // Names are chosen once, for the end of the flight: Lüchow, then the endings, then the bigger places. A name that would touch another stays out.
  const taken: number[][] = [], named = new Map<number, number>();
  const near = idx(() => true).filter((i) => { const p = view(Z, 1, at[i]); return p[0] > 560 && p[0] < W + 60 && p[1] > -20 && p[1] < H + 20; });
  for (const i of near.sort((a, b) => Number(b === home) - Number(a === home) || Number(own(b)) - Number(own(a)) || places[b][3] - places[a][3] || a - b)) {
    const p = view(Z, 1, at[i]), s = sizeOf(i); pen.font = `600 ${s}px ${FACE}`;
    const w = pen.measureText(places[i][0]).width + (own(i) ? s * 0.95 : 0), up = own(i) ? s * 0.78 : s + 9, down = own(i) ? s * 0.78 : 7, r = [p[0] - w / 2 - 4, p[1] - up - 3, p[0] + w / 2 + 4, p[1] + down + 3];
    if (places[i][0].startsWith("Samtgemeinde")) continue; // a district, not a place
    if (r[0] < 740 || r[2] > W + 40 || taken.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) continue;
    taken.push(r); named.set(i, named.size);
  }
  return (g, t) => {
    const k = seg(t, 1.6, 6), z = Math.exp(Math.log(Z) * k), grow = z / Z, L = S.luechow_15_km, o = view(z, k, [0, 0]), read = seg(t, 5, 6.2), nums = seg(t, 7.4, 8);
    const inside = (p: P) => p[0] > -100 && p[0] < W + 100 && p[1] > -40 && p[1] < H + 40;
    g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H);
    g.save(); g.translate(o[0], o[1]); g.scale(z, z); g.fillStyle = "#11161e"; g.fill(shape); g.strokeStyle = "#2c3746"; g.lineWidth = 1.2 / z; g.stroke(shape); g.clip(shape); g.strokeStyle = "#24435e"; g.lineWidth = mix(1.3, 6, k) / z; g.lineJoin = "round"; g.stroke(rivers); g.restore();
    g.save();
    for (let i = 0; i < places.length; i++) {
      if (own(i)) continue; const p = view(z, k, at[i]); if (!inside(p)) continue;
      const w = places[i][4] === 3, q = mix(w ? 2.2 : 1, w ? 6 : 4, k); g.globalAlpha = w ? 0.95 : 0.2 + luck[i] * 0.25 + 0.3 * k; g.fillStyle = w ? PALE : "#7890a8"; g.fillRect(p[0] - q / 2, p[1] - q / 2, q, q);
      if (read && named.has(i)) write(g, places[i][0], p[0], p[1] - 17, 19, { color: w ? PALE : "#8492a6", align: "center", alpha: read / g.globalAlpha > 1 ? 1 : read });
    }
    g.restore();
    shine(g, (l) => {
      for (const i of both) {
        const p = view(z, k, at[i]); if (!inside(p)) continue; const tone = kindOf(i), s = mix(1, 2.4, k);
        l.globalAlpha = 1; l.fillStyle = tone.lamp; l.beginPath(); l.roundRect(p[0] - 2.6 * s, p[1] - 1.7 * s, 5.2 * s, 3.4 * s, 0.6 * s); l.fill();
      }
      // The signs swell out of their points, smaller places first, so that Lüchow lies on top.
      for (const [i, r] of [...named].reverse()) { if (!own(i)) continue; const p = view(z, k, at[i]), a = i === home ? seg(t, 2, 3) : seg(t, 4.4 + (r / named.size) * 1.6, 5 + (r / named.size) * 1.6); if (a) placeSign(l, places[i][0], p[0], p[1], sizeOf(i) * (i === home ? 1 : Math.max(0.3, grow)), kindOf(i), { alpha: a }); }
    }, mix(16, 26, k), mix(0.5, 0.24, k), 0.45 * (1 - k));
    const fade = g.createLinearGradient(0, 0, 780, 0); fade.addColorStop(0, "rgba(7,9,13,1)"); fade.addColorStop(0.8, "rgba(7,9,13,1)"); fade.addColorStop(1, "rgba(7,9,13,0)"); g.save(); g.globalAlpha = Math.min(1, k * 3); g.fillStyle = fade; g.fillRect(0, 0, 780, H); g.restore();
    shine(g, (l) => { heading(l, ["Und wie heißt", "dein Ort?"], 1, 84); }, 26, 0.3, 0);
    write(g, `${L.ow_itz} von ${L.places}`, 88, 460, 100, { color: "#fff", weight: 600, alpha: nums }); write(g, "Orten rund um Lüchow", 88, 545, 36, { alpha: nums }); write(g, "enden auf -ow oder -itz.", 88, 590, 36, { alpha: nums }); write(g, "Umkreis: 15 Kilometer", 88, 650, 26, { color: QUIET, alpha: nums });
    finish(g, "Daten: Overture Maps, © OpenStreetMap-Mitwirkende (ODbL).");
  };
} };

export const NIGHT: Clip[] = [nightWord, nightLights, nightEdge, nightOdd, nightFlight];
