/** Scene 5 of the place names film, "Der Saum": the edge becomes an old border between languages, and the border becomes a seam. */
import { clamp, ease, H, line, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, border, both, idx, luck, places, proj, rivers, shape } from "./names.ts";
import { kindOf, night, ORANGE, PALE, placeSign, shine, SOURCES, write, YELLOW } from "./names-night.ts";
import { off, on, span, spoken } from "./spoken.ts";
import { edgeLine, figure, glows, GONE, INK, LIT, marker, MID, one, paper, partOf, plate, road, scene, tag, typed, wide, words, zoom } from "./parts.ts";
declare const d3: any;

const c5 = "saum-wanderung", l5 = "saum-linie", w5 = "saum-antwort", m5 = "saum-keine-mauer", n5 = "saum-nachbarn", v5 = "saum-keine-vorfahren", b5 = "saum-burgen", s5 = "saum-verstummt", q5 = "saum-frage", h5 = "saum-haken";
const east = both.filter((i) => places[i][1] > 11), come_ = east.filter((i) => luck[i] < 0.42);
const pale5 = (l: Ctx, p: P, a: number, s = 1) => { l.globalAlpha = a; l.beginPath(); l.arc(p[0], p[1], 2.6 * s, 0, 7); l.fill(); };
function arrive(g: Ctx, t: number) {
  night(g); const go = on(c5) + 0.6, line_ = seg(t, on(l5) + 0.6, on(l5) + 3), river = seg(t, spoken(l5, 2, "nach zwei Flüssen") - 0.2, spoken(l5, 2, "nach zwei Flüssen") + 1), band = seg(t, on(w5) - 0.1, on(w5) + 1.2), home = seg(t, on(w5, 2) - 0.2, on(w5, 2) + 1.4);
  if (river) { g.save(); g.clip(shape); g.globalAlpha = river; g.strokeStyle = "#4b9be0"; g.lineWidth = 6; g.lineJoin = g.lineCap = "round"; g.stroke(rivers); g.restore(); }
  if (home < 1) shine(g, (l) => { l.fillStyle = PALE; for (const i of come_) { const k = clamp((t - go - luck[(i * 3) % luck.length] * 5.2) / 3.4); if (!k) continue; const e = ease(k), a = at[i], from: P = [a[0] + 330 + luck[(i * 5) % luck.length] * 260, a[1] + (luck[(i * 11) % luck.length] - 0.35) * 230]; pale5(l, [mix(from[0], a[0], e) + 14 * Math.sin(k * 9 + i) * (1 - k), mix(from[1], a[1], e) + 14 * Math.cos(k * 7 + i) * (1 - k)], seg(k, 0, 0.15) * (1 - home), mix(1.5, 1.1, e)); } }, 16, 0.35, 0.2);
  if (home) shine(g, (l) => glows(l, both, () => home, 1.05), 16, 0.4, 0.35);
  if (band && band < 1.01) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = band * 0.3 * (1 - 0.6 * home); line(g, border, "#cfe3ff", 46); g.restore(); } edgeLine(g, border, line_);
  const cap = span(t, on(c5) + 1.2, on(l5) - 0.4); words(g, 430, "Slawen wandern ein", ["ungefähr zweite Hälfte des", "ersten Jahrtausends"], cap); write(g, "Weg und Zahl der Punkte sind gezeichnet, nicht belegt.", 88, 680, 34, { color: PALE, alpha: cap });
  const el = span(t, on(l5) + 1, on(w5) - 0.3); write(g, "Seit etwa dem 8. Jahrhundert", 88, 400, 42, { alpha: el }); write(g, "Eine Sprachgrenze", 88, 490, 84, { color: LIT, weight: 600, alpha: el * (1 - river) }); write(g, "Elbe-Saale-Linie", 88, 490, 84, { color: LIT, weight: 600, alpha: el * river });
  tag(g, "slawisch", 1660, 560, 44, { align: "center", color: LIT, weight: 600, alpha: el * seg(t, spoken(l5, 2, "slawische"), spoken(l5, 2, "slawische") + 0.4) }); tag(g, "germanisch", 1230, 560, 44, { align: "center", color: LIT, weight: 600, alpha: el * seg(t, spoken(l5, 2, "germanische"), spoken(l5, 2, "germanische") + 0.4) });
  tag(g, "Elbe", 1420, 330, 34, { color: "#8cc4f5", weight: 600, alpha: river }); tag(g, "Saale", 1545, 668, 34, { color: "#8cc4f5", weight: 600, alpha: river });
  words(g, 470, "Eine alte Sprachgrenze", ["Man sieht sie bis heute an den Ortsnamen."], seg(t, spoken(w5, 2, "alte") - 0.2, spoken(w5, 2, "alte") + 0.4), 78);
}
const wend = zoom([11.155, 52.945], 34, [MID, 540], { first: ["Lübbow", "Teplingen", "Lüchow"], size: 52, left: 20, shift: { Teplingen: [-250, 60], Lübbow: [150, 0] } });
const lub = one("Lübbow", [11.18, 52.91]), tep = one("Teplingen", [11.15, 52.91]), DEEP: typeof YELLOW = { lamp: "#5bc0ff", plate: "#5bc0ff", ink: "#10141a" };
const germ = idx((p) => p[4] === 3);
function seam(g: Ctx, t: number) {
  const k = seg(t, on(m5) + 0.2, on(m5) + 4), walk = clamp((t - on(n5) - 0.3) / 4.2), near = seg(t, on(n5) - 0.8, on(n5) + 0.4);
  wend.draw(g, k, { lit: (i) => (near ? mix(1, i === lub ? 1 : 0.35, near) : 1) }); edgeLine(g, border, 1, 1 - seg(k, 0, 0.25));
  const a = wend.spot(lub, k), b = wend.spot(tep, k), n = seg(k, 0.8, 1); if (n) {
    const pts = d3.range(0, 1.001, 0.025).map((q: number) => [mix(a[0], b[0], q), mix(a[1], b[1], q) + 90 * Math.sin(Math.PI * q)] as P);
    if (near) { g.save(); g.globalAlpha = near; line(g, pts, "#07090d", 22); line(g, pts, "#46536a", 14); g.restore(); const done = partOf(pts, walk); if (done.length > 1) line(g, done, d3.interpolateRgb("#ffce00", "#5bc0ff")(seg(walk, 0.4, 0.6)), 7); const e = done[done.length - 1]; figure(g, e[0], e[1] - 12, 1.1 + 0.03 * Math.sin(t * 9)); }
    shine(g, (l) => { for (const i of germ) if (wend.named.includes(i)) placeSign(l, places[i][0], ...wend.spot(i, k), i === tep ? 52 : 34, DEEP, { alpha: n * (i === tep ? 1 : mix(1, 0.35, near)) }); if (near) placeSign(l, "Lübbow", a[0], a[1], 52, YELLOW); }, 26, 0.22, 0);
    const wave = (p: P, c: string, o: number) => { if (o <= 0) return; g.save(); g.globalAlpha = o; g.strokeStyle = c; g.lineWidth = 5; for (let r = 0; r < 3; r++) { const q = (t * 0.8 + r / 3) % 1; g.globalAlpha = o * (1 - q); g.beginPath(); g.ellipse(p[0], p[1], 120 + q * 90, 50 + q * 60, 0, 0, 7); g.stroke(); } g.restore(); }; wave(a, "#ffce00", near * (1 - seg(walk, 0.3, 0.6))); wave(b, "#5bc0ff", seg(walk, 0.55, 0.8));
  }
  const top_ = span(t, spoken(m5, 2, "Saum") - 0.2, on(n5) + 5.5), dark5 = g.createLinearGradient(0, 0, 0, 260); dark5.addColorStop(0, "rgba(7,9,13,1)"); dark5.addColorStop(0.7, "rgba(7,9,13,.85)"); dark5.addColorStop(1, "rgba(7,9,13,0)"); g.save(); g.globalAlpha = top_; g.fillStyle = dark5; g.fillRect(0, 0, W, 260); g.restore();
  tag(g, "Kein Strich, ein Saum", MID, 100, 84, { align: "center", color: LIT, weight: 600, alpha: span(t, spoken(m5, 2, "Saum") - 0.2, on(n5) + 5.5) });
}
function today(g: Ctx, t: number) {
  road(g, [[MID, 480]]); shine(g, (l) => plate(l, "Chemnitz", MID, 380, wide("Chemnitz", 200) + 200, 200, ORANGE), 40, 0.3, 0);
  for (let i = 0; i < 7; i++) { const dir = i % 2 ? -1 : 1, s = 1.6 + (i % 3) * 0.35, x = ((((dir * t * (62 + i * 9) + i * 331) % 2300) + 2300) % 2300) - 190; g.save(); g.globalAlpha = 0.95; figure(g, x, 895 + (i % 3) * 14 + 4 * Math.abs(Math.sin(t * 4 + i)), s); g.restore(); }
  tag(g, "Stammt von Slawen ab?", MID, 110, 78, { align: "center", color: LIT, weight: 600, alpha: span(t, on(v5) + 0.8, on(v5, 2) + 0.4) }); tag(g, "Die Karte zählt Namen, keine Vorfahren.", MID, 110, 78, { align: "center", color: LIT, weight: 600, alpha: seg(t, spoken(v5, 2, "denn"), spoken(v5, 2, "denn") + 0.5) });
}
const burg = zoom([12.585, 51.42], 26, [1230, 520], { first: ["Taucha", "Eilenburg", "Püchau"], size: 54, left: 640 });
const three5 = ["Taucha", "Eilenburg", "Püchau"].map((n) => one(n, [12.6, 51.42]));
function castle(g: Ctx, x: number, y: number, s: number, c: string) { g.fillStyle = c; const b = (q: number, y0: number, w: number, h: number) => { g.fillRect(x + q * s, y + y0 * s, w * s, h * s); }; b(-70, -60, 140, 60); b(-86, -110, 42, 110); b(44, -110, 42, 110); b(-26, -140, 52, 140); for (const q of [-86, -58, 44, 72]) b(q, -124, 14, 16); for (const q of [-26, -7, 12]) b(q, -156, 14, 18); g.fillStyle = "#07090d"; b(-12, -34, 24, 34); }
function castles(g: Ctx, t: number) {
  const k = seg(t, on(b5), on(b5) + 3), spread = seg(t, spoken(b5, 2, "wird jetzt"), spoken(b5, 2, "beherrscht")); burg.draw(g, k, { lit: (i) => (three5.includes(i) ? 0 : mix(1, 0.7, k)), dust: 0.7 });
  const seen_ = seg(k, 0.85, 1); three5.forEach((i, r) => { const w = spoken(b5, 2, ["Taucha", "Eilenburg und", "Püchau"][r]), a = seen_ * seg(t, w - 0.2, w + 0.3), p = burg.spot(i, k); if (!a) return; const R = 60 + 330 * spread, s = g.createRadialGradient(p[0], p[1], 10, p[0], p[1], R); s.addColorStop(0, `rgba(216,221,228,${0.42 * a})`); s.addColorStop(1, "rgba(216,221,228,0)"); g.fillStyle = s; g.fillRect(p[0] - R, p[1] - R, R * 2, R * 2); });
  three5.forEach((i, r) => { const w = spoken(b5, 2, ["Taucha", "Eilenburg und", "Püchau"][r]), a = seen_ * seg(t, w - 0.2, w + 0.3), p = burg.spot(i, k); if (!a) return; g.save(); g.globalAlpha = a; castle(g, p[0], p[1] - 44, 0.85, "#d8dde4"); g.restore(); tag(g, places[i][0], p[0], p[1], 54, { align: "center", color: LIT, weight: 600, alpha: a }); });
  const s = g.createLinearGradient(0, 0, 700, 0); s.addColorStop(0, "rgba(7,9,13,1)"); s.addColorStop(0.75, "rgba(7,9,13,.9)"); s.addColorStop(1, "rgba(7,9,13,0)"); g.save(); g.globalAlpha = k; g.fillStyle = s; g.fillRect(0, 0, 700, H); g.restore(); words(g, 440, "10. Jahrhundert", ["Drei Orte, von denen aus", "das Land beherrscht wird.", "Die Herren sind Deutsche."], seg(k, 0.6, 1), 72);
}
// Voices: a coarse grid of the eastern signs. In the Lausitz (drawn as a circle, not its border) they go on.
const lau5 = proj([14.25, 51.5]) as P, voices: number[] = []; for (const i of [...east].sort((a, b) => luck[a] - luck[b])) if (voices.every((q) => Math.hypot(at[i][0] - at[q][0], at[i][1] - at[q][1]) > 33)) voices.push(i);
function silence(g: Ctx, t: number) {
  const go = on(s5) + 0.8, long = on(s5, 2) + 3.2 - go, letter_ = span(t, spoken(q5, 2, "1937") - 1.2, on(h5) - 0.5, 1, 0.5), look = ease(clamp((t - on(h5) + 0.2) / 3.4));
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); g.save(); g.translate(look * 420, 0); g.translate(1200, 540); g.scale(1 + look * 0.5, 1 + look * 0.5); g.translate(-1200, -540); night(g); const mute = seg(t, on(q5) - 0.4, on(q5) + 0.4);
  shine(g, (l) => { l.translate(0, 0); glows(l, both, () => mix(0.32, 1, mute) * (1 - 0.6 * letter_), 1.05); }, 16, 0.4 * mix(0.4, 1, mute), 0.3);
  g.save(); g.strokeStyle = PALE; g.lineWidth = 2.6; g.lineCap = "round"; voices.forEach((i) => { const [x, y] = at[i], here = Math.hypot(x - lau5[0], y - lau5[1]) < 42, flat = here ? 0 : clamp((t - go - luck[(i * 13) % luck.length] * long) / 1.4), a = 11 * (1 - flat); g.globalAlpha = here ? 1 : mix(0.9, 0.0, seg(flat, 0.7, 1)); g.beginPath(); for (let q = -14; q <= 14; q += 1.5) { const yy = y + a * Math.sin(q * 0.55 + t * 9 + i) * Math.cos((q / 14) * 1.5); q === -14 ? g.moveTo(x + q, yy) : g.lineTo(x + q, yy); } g.stroke(); }); g.restore();
  tag(g, "Lausitz", lau5[0], lau5[1] + 66, 34, { align: "center", color: LIT, weight: 600, alpha: seg(t, spoken(s5, 2, "Lausitz") - 0.2, spoken(s5, 2, "Lausitz") + 0.3) * (1 - mute) }); g.restore();
  words(g, 430, "Die Sprache verstummt", ["nicht an einem Tag,", "sondern über Jahrhunderte"], span(t, on(s5) + 0.5, on(s5, 2) - 0.2), 74); words(g, 430, "Die Sorben", ["haben ihre Sprachen", "bis heute bewahrt."], span(t, spoken(s5, 2, "die Sorben") - 0.2, on(q5) - 0.4), 84); words(g, 470, "Nur die Schilder sind noch da.", [], span(t, on(q5) + 0.4, on(q5, 2) - 0.1), 72);
  if (letter_) paper(g, mix(1430, 1370, letter_), 560, 620, 780, -0.06, letter_ * 0.88, (q) => { typed(q, "Geheim", -260, -300, 40, 1, "#9c2f24", true); typed(q, "14. Juni 1937", -260, -230, 30); for (let r = 0; r < 8; r++) { q.fillStyle = "#b9ae93"; q.fillRect(-260, -150 + r * 44, [520, 470, 505, 440, 515, 480, 350, 200][r], 11); } marker(q, -268, 214, 330, 56, 1); typed(q, "Emil Stürtz", -260, 256, 46, 1, INK, true); });
  words(g, 470, "Was ist daran gefährlich?", [], letter_, 76); words(g, 470, "Und der Westen?", [], seg(t, spoken(h5, 1, "nur der") - 0.2, spoken(h5, 1, "nur der") + 0.4), 96);
}
export const SCENE5: Clip[] = [scene("szene-5", [
  { from: 0, draw: arrive, words: SOURCES + " Kante gerechnet, Wanderung gezeichnet." }, { from: on(m5), draw: seam, cut: "none", words: SOURCES + " Der Weg ist erfunden." }, { from: on(v5), draw: today, words: "Menschen gezeichnet." },
  { from: on(b5), draw: castles, words: "Orte: Overture Maps, © OpenStreetMap-Mitwirkende (ODbL). Burgen und Lichtkreise gezeichnet, keine Grenzen." }, { from: on(s5), draw: silence, cut: "dark", words: SOURCES + " Stimmen erfunden, Lausitz nur angedeutet." },
])];
