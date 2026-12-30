/** Scene 1 of the place names film, "Die Meldung": a letter lies on the dark country, and the signs begin to flicker. */
import { clamp, ease, H, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, both, idx, luck, places, proj } from "./names.ts";
import { FACE, night, PALE, placeSign, shine, write, YELLOW } from "./names-night.ts";
import { off, on, span, spoken } from "./spoken.ts";
import { blend, GONE, INK, inside, glows, LIT, marker, MID, one, paper, plate, road, scene, SHEET, states, tag, TYPE, typed, wide, zoom } from "./parts.ts";
declare const d3: any;

const a1 = "meldung-1937", v1 = "meldung-verschwinden", w1 = "meldung-wendisch", l1 = "meldung-listen", r1 = "meldung-antwort", q1 = "meldung-frage";
const LAUSITZ = proj([14.25, 51.55]) as P, brb = inside("Brandenburg", idx((p) => p[3] >= 1)), wet = { lamp: "#4b9be0", plate: "#1f4f7d", ink: "#e6f1fb" };
// Where the letters fly: spots spread over today's Brandenburg, each far from the ones before. The real districts of 1937 are not drawn.
const desks: number[] = [brb[0]]; { const far_ = brb.map((i) => Math.hypot(at[i][0] - at[brb[0]][0], at[i][1] - at[brb[0]][1])); while (desks.length < 34) { const k = d3.maxIndex(far_), n = brb[k]; desks.push(n); brb.forEach((i, q) => { far_[q] = Math.min(far_[q], Math.hypot(at[i][0] - at[n][0], at[i][1] - at[n][1])); }); } }
const FLICKER: [string, number, number, typeof YELLOW][] = [["Byhleguhre", 1240, 330, YELLOW], ["Dobristroh", 1560, 450, YELLOW], ["Goyatz", 1190, 560, YELLOW], ["Bluno", 1640, 690, YELLOW], ["Fluss", 1300, 800, wet], ["Bach", 1700, 270, wet], ["Zschorno", 1420, 640, YELLOW]];
/** The letter, set again after the print in Lietz; `t` types it. */
function letter(g: Ctx, t: number) {
  const x = -350, size = 32, date = spoken(a1, 1, "vierzehnten"), name = spoken(a1, 2, "Emil"), body = on(v1);
  // Blind lines stand for the text until it is spoken.
  const blind = 1 - seg(t, body - 0.6, body); if (blind) { g.save(); g.globalAlpha *= 0.3 * blind; g.fillStyle = INK; [[-236, 640], [-188, 590], [-140, 655], [-92, 610], [-44, 640], [4, 560], [52, 625], [100, 380]].forEach(([y, w]) => g.fillRect(x, y, w, 13)); g.restore(); }
  typed(g, "Geheim", x, -370, 42, seg(t, spoken(a1, 1, "geheimen") - 0.3, spoken(a1, 1, "geheimen")), "#9c2f24", true);
  marker(g, x - 8, -328, 270, 42, clamp((t - date) / 0.5)); typed(g, "14. Juni 1937", x, -296, size, 1, INK, true);
  const row = (s: string, y: number, from: number, long = 0.9, bold = false) => typed(g, s, x, y, size, (t - from) / long, INK, bold);
  row("Aus nationalpolitischen Gründen ist", -215, body - 0.2, 1.4); row("es dringend erwünscht, daß [...] die", -167, body + 1.1); row("bestehenden wendischen Namen [...]", -119, body + 1.9);
  marker(g, x - 8, -56, 520, 46, clamp((t - spoken(v1, 1, "nach und nach")) / 1.1)); row("nach und nach verschwinden", -22, body + 2.7, 0.8, true);
  marker(g, x - 8 + 172, 22, 260, 44, clamp((t - spoken(w1, 2, "rein deutsche")) / 0.7), "#ffffff"); row("und durch rein deutsche Namen [...]", 55, body + 3.4); row("ersetzt werden.", 103, body + 4.2, 0.4);
  marker(g, x - 8, 210, 330, 56, clamp((t - name) / 0.5)); typed(g, "Emil Stürtz", x, 252, 46, 1, INK, true); typed(g, "Gauleiter und Oberpräsident", x, 300, 25); typed(g, "der Provinz Brandenburg", x, 334, 25);
}
function report(g: Ctx, t: number) {
  night(g, 0.55); const w = seg(t, on(w1), on(w1) + 0.8), fly = clamp((t - on(l1) - 0.1) / 0.7), here = seg(t, 0.2, 1.4), only = span(t, on("meldung-merken") - 0.3, on(v1) - 0.5, 0.5, 0.5);
  shine(g, (l) => glows(l, both, (i) => (luck[i] < 0.4 ? 0.22 : 0.1)), 16, 0.12, 0.2);
  // The land the word points at; how far Sorbian was spoken then is not drawn.
  const glow = w * (1 - seg(t, on(l1) + 0.5, on(l1) + 1.2)); if (glow) { const s = g.createRadialGradient(LAUSITZ[0], LAUSITZ[1], 0, LAUSITZ[0], LAUSITZ[1], 95); s.addColorStop(0, `rgba(255,206,0,${0.5 * glow})`); s.addColorStop(1, "rgba(255,206,0,0)"); g.fillStyle = s; g.fillRect(LAUSITZ[0] - 100, LAUSITZ[1] - 100, 200, 200); tag(g, "Lausitz", LAUSITZ[0], LAUSITZ[1] + 92, 32, { align: "center", color: LIT, weight: 600, alpha: glow }); }
  const f = span(t, spoken(v1, 2, "Dörfer") - 0.9, on(w1) - 0.1, 0.3, 0.4); if (f) shine(g, (l) => FLICKER.forEach(([n, x, y, c], i) => { const go = t - spoken(v1, 2, n === "Fluss" ? "Flüsse" : n === "Bach" ? "Bäche" : "Dörfer") + 0.5; if (go < 0) return; const b = [1, 0.2, 0.9, 0.5, 1, 0.15, 0.8, 0.35][Math.floor(t * 9 + i * 3) % 8]; placeSign(l, n, x, y, 44, blend(GONE, c, 0.25 + b * 0.75), { alpha: f }); }), 24, 0.25 * f, 0);
  if (fly < 1) paper(g, mix(520, 1200, fly * fly), mix(H + 560, 500, here) - fly * 40, 800, 900, -0.035 * (1 - fly), here * (1 - fly), (q) => { q.scale(1 - fly * 0.8, 1 - fly * 0.8); letter(q, t); });
  if (only) { g.save(); g.fillStyle = `rgba(7,9,13,${0.92 * only})`; g.beginPath(); g.rect(0, 0, W, H); g.fill(); g.restore(); const k = ease(only); paper(g, mix(520, MID, k), mix(690, 520, k), mix(500, 1120, k), mix(110, 300, k), -0.035 * (1 - k), only, (q) => { marker(q, -480 * k - 20, -80, 960 * k + 40, 150, 1); q.font = `700 ${mix(46, 138, k)}px ${TYPE}`; q.textAlign = "center"; q.fillStyle = INK; q.fillText("Emil Stürtz", 0, mix(15, 46, k)); }); }
  // "wendisch" comes loose and floats over the country.
  if (w && glow) { const k = seg(t, on(w1) + 0.5, on(w1) + 1.9); tag(g, "„wendisch“", mix(640, LAUSITZ[0], k), mix(385, LAUSITZ[1] - 112, k) - Math.sin(Math.PI * k) * 80, mix(34, 60, k), { align: "center", color: "#ffce00", weight: 600, alpha: glow * seg(t, on(w1) + 0.3, on(w1) + 0.6) }); }
  if (fly > 0) {
    const s = t - on(l1), grown = seg(t, on(l1) + 0.3, on(l1) + 1.4), b = proj([13.4, 52.4]) as P, z = mix(1, 2.7, grown), tr = (p: P): P => [mix(b[0], 1180, grown) + (p[0] - b[0]) * z, mix(b[1], 520, grown) + (p[1] - b[1]) * z];
    g.fillStyle = `rgba(7,9,13,${grown})`; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = grown; const o = tr([0, 0]); g.translate(o[0], o[1]); g.scale(z, z); g.fillStyle = "#11161e"; g.fill(states.Brandenburg); g.strokeStyle = "#3b4a5e"; g.lineWidth = 1; g.stroke(states.Brandenburg); g.restore();
    desks.forEach((i, r) => { const k = clamp((s - 0.7 - r * 0.045) / 0.9), p = tr(at[i]); if (!k) return; const e = ease(k), x = mix(300, p[0], e), y = mix(500, p[1], e) - Math.sin(Math.PI * e) * 130, open = seg(s, 2.6 + r * 0.05, 3 + r * 0.05); g.save(); g.translate(x, y); g.rotate((1 - e) * 2 * (r % 2 ? 1 : -1)); g.fillStyle = SHEET; const h = mix(18, 46, open); g.fillRect(-15, -h / 2, 30, h); g.fillStyle = "#8d8573"; for (let n = 0; n < 5; n++) if (open > n / 5) g.fillRect(-10, -h / 2 + 7 + n * 8, 20, 1.6); if (!open) { g.strokeStyle = "#8d8573"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-15, -9); g.lineTo(0, 2); g.lineTo(15, -9); g.stroke(); } g.restore(); });
    write(g, "An alle Landräte", 88, 460, 80, { color: LIT, weight: 600, alpha: grown }); write(g, "Jeder soll seine Liste schreiben.", 88, 545, 38, { alpha: seg(t, on(l1, 2), on(l1, 2) + 0.5) });
  }
}
const down = zoom([13.0, 52.56], 30, [1330, 540], { first: ["Bötzow", "Kartzow", "Buchow-Karpzow"], size: 60, left: 800, shift: { "Buchow-Karpzow": [-60, -70], Kartzow: [90, 50] } });
const three: [string, string][] = [["Bötzow", "Bötzow"], ["Karpzow", "Buchow-Karpzow"], ["Kartzow", "Kartzow"]];
function answer(g: Ctx, t: number) {
  const k = seg(t, on(r1) + 0.2, on(r1) + 3.2), lit = (n: string) => { const e = three.find((x) => x[1] === n); return e ? 0.15 + 0.85 * seg(t, spoken(r1, 2, e[0]), spoken(r1, 2, e[0]) + 0.3) : 0.12; };
  down.draw(g, k, { lit: (i) => mix(0.25, lit(places[i][0]), k), dust: 0.6 });
  const s = g.createLinearGradient(0, 0, 860, 0); s.addColorStop(0, "rgba(7,9,13,1)"); s.addColorStop(0.8, "rgba(7,9,13,.92)"); s.addColorStop(1, "rgba(7,9,13,0)"); g.save(); g.globalAlpha = seg(k, 0.2, 0.7); g.fillStyle = s; g.fillRect(0, 0, 860, H); g.restore();
  paper(g, 410, 500, 640, 760, -0.02, seg(t, on(r1) + 1.2, on(r1) + 2), (q) => {
    typed(q, "Kreis Osthavelland", -275, -300, 34, 1, INK, true); typed(q, "10. August 1937", -275, -250, 28);
    three.forEach(([n], r) => { const y = -140 + r * 80, on_ = spoken(r1, 2, n), stem = n.slice(0, -2); typed(q, stem, -275, y, 58, (t - on_) / 0.4, INK, true); q.font = `700 58px ${TYPE}`; const w = q.measureText(stem).width, ow_ = seg(t, spoken(r1, 2, "auf o"), spoken(r1, 2, "auf o") + 0.4); if (t > on_ + 0.4) { marker(q, -275 + w - 2, y - 48, 78, 62, ow_); typed(q, "ow", -275 + w, y, 58, 1, INK, true); } });
    const f = spoken(r1, 3, "„Ich"), long = off(r1, 3) - f; q.strokeStyle = "#b9ae93"; q.lineWidth = 2; q.beginPath(); q.moveTo(-275, 85); q.lineTo(275, 85); q.stroke(); ["„Ich halte aber eine", "Änderung nicht für", "notwendig.“"].forEach((x, r) => typed(q, x, -275, 155 + r * 58, 42, (t - f - (long * r) / 3) / (long / 3), INK, true));
  });
}
function question(g: Ctx, t: number) {
  road(g, [[MID, 430]]); const w = wide("Bötzow", 250) + 250, x = MID - wide("Bötzow", 250) / 2, out = seg(t, spoken(q1, 2, "zwei") - 0.4, spoken(q1, 2, "zwei") + 0.4), stem = wide("Bötz", 250), dim = { lamp: "#17190f", plate: "#17190f", ink: "#34342a" };
  shine(g, (l) => plate(l, "Bötzow", MID, 460, w, 250, blend(YELLOW, dim, out)), 40, 0.3 * (1 - out), 0); if (out) shine(g, (l) => { l.globalAlpha = out; l.font = `600 250px ${FACE}`; l.fillStyle = "#ffce00"; l.textAlign = "left"; l.textBaseline = "alphabetic"; l.fillText("ow", x + stem, 545); }, 60, 0.7 * out, 0.5 * out);
}
export const SCENE1: Clip[] = [scene("szene-1", [
  { from: 0, draw: report, words: "Brief nachgesetzt nach dem Abdruck bei Lietz 2004, S. 51 bis 52. Kein Faksimile. Lausitz und Kreise nur angedeutet." },
  { from: on(r1), draw: answer, cut: "none", words: "Lietz 2004, S. 54 und 74. Liste gezeichnet. Orte von heute: Overture Maps, © OpenStreetMap-Mitwirkende (ODbL)." },
  { from: on(q1), draw: question, words: "" },
], false)];
