/** Scene 4 of the place names film, "Der Mensch im Namen": signs are turned round, and somebody stands behind them. At the end the two endings get two colours. */
import { clamp, ease, H, line, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, both, idx, itz, luck, ow, places, proj } from "./names.ts";
import { night, ORANGE, PALE, placeSign, shine, SOURCES, write, YELLOW } from "./names-night.ts";
import { off, on, span, spoken } from "./spoken.ts";
import { backside, blend, dying, figure, glows, GONE, inside, LIT, MID, plate, road, scene, swimmer, tag, turning, wide, words, zoom } from "./parts.ts";
declare const d3: any;

const u4 = "sinn-umdrehen", b4 = "sinn-boehlitz", r4 = "sinn-bula", k4 = "sinn-bula-rund", l4 = "sinn-leute", o4 = "sinn-besitz", n4 = "sinn-norden-offen", e4 = "sinn-norden-ehrlich", q4 = "sinn-bobritz", z4 = "sinn-bobritz-indizien", m4 = "sinn-biber-merken", f4 = "sinn-farben", v4 = "sinn-versteckt", h4 = "sinn-haken";
const READ = "Lesung: Wenzel 2015, S. 398. ";
function buliz(g: Ctx, t: number) {
  const x = MID, y = 430, go = spoken(b4, 2, "Name") - 0.6, turn = seg(t, go, go + 1.1), peek = 0.16 * Math.sin(Math.PI * clamp((t - spoken(u4, 1, "umdrehen") + 0.5) / 1.6));
  road(g, [[x, 560]]); const w = wide("Böhlitz", 200) + 190, front = () => shine_(() => plate(g, "Böhlitz", 0, 0, w, 200, YELLOW));
  const shine_ = (f: () => void) => f(); turning(g, x, y, Math.max(turn, peek), front, () => { backside(g, 960, 440); const row = (s: string, yy: number, size: number, a: number, bold = 600) => write(g, s, 0, yy, size, { color: "#151a21", weight: bold, align: "center", alpha: a }); row("1222: Buliz", -120, 76, seg(t, spoken(b4, 2, "Buliz") - 0.2, spoken(b4, 2, "Buliz") + 0.3)); row("Bulici", 0, 118, seg(t, spoken(b4, 3, "Bulici") - 0.2, spoken(b4, 3, "Bulici") + 0.4)); row("die Leute des Bula", 125, 66, seg(t, spoken(b4, 3, "die Leute") - 0.2, spoken(b4, 3, "die Leute") + 0.4), 500); });
  if (turn < 0.5) shine(g, (l) => { l.globalAlpha = 0.9 * (1 - turn * 2); turning(l, x, y, Math.max(turn, peek), () => plate(l, "Böhlitz", 0, 0, w, 200, YELLOW), () => {}); }, 40, 0.3, 0);
}
/** Bula as we imagine him: round. `roll` turns him. */
function bula(g: Ctx, x: number, y: number, s: number, roll: number, color = PALE) { g.save(); g.translate(x, y - 100 * s); g.rotate(roll); g.scale(s, s); g.fillStyle = color; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill(); g.beginPath(); g.arc(0, -128, 46, 0, 7); g.fill(); g.strokeStyle = "#07090d"; g.globalAlpha *= 0.25; g.lineWidth = 7; g.beginPath(); g.moveTo(-96, 28); g.quadraticCurveTo(0, 62, 96, 28); g.stroke(); g.restore(); }
function round(g: Ctx, t: number) {
  road(g, [[560, 500]]); g.save(); g.translate(560, 400); backside(g, 620, 280); write(g, "Bulici", 0, -30, 90, { color: "#151a21", weight: 600, align: "center" }); write(g, "die Leute des Bula", 0, 70, 46, { color: "#151a21", align: "center" }); g.restore();
  const s = spoken(r4, 2, "kullern") - 0.3, k = clamp((t - s) / 2.4), way = Math.sin(Math.PI * k) * 210, come = seg(t, on(r4) - 0.1, on(r4) + 0.9), sure = seg(t, on(k4, 2), on(k4, 2) + 0.8);
  g.save(); g.globalAlpha = come * mix(1, 0.35, sure); bula(g, 1330 + way, 930, 1.45, way / 145); g.restore();
  tag(g, "Bula", 1330, 330, 92, { align: "center", color: LIT, weight: 600, alpha: span(t, on(r4), s - 0.4, 0.4, 0.3) }); tag(g, "„kullern“", 1330, 330, 80, { align: "center", color: LIT, weight: 600, alpha: span(t, s - 0.1, on(k4) - 0.3, 0.4, 0.3) });
  const guess = span(t, on(k4), on(k4, 2) - 0.1, 0.4, 0.4); tag(g, "ein runder Mann?", 1330, 330, 80, { align: "center", color: LIT, weight: 600, alpha: guess }); tag(g, "Nur unsere Vermutung", 1330, 410, 40, { align: "center", color: PALE, alpha: guess });
  tag(g, "Dann steht sein Name noch da.", 1330, 330, 66, { align: "center", color: LIT, weight: 600, alpha: seg(t, spoken(k4, 2, "steht") - 0.2, spoken(k4, 2, "steht") + 0.3) });
}
/** A sign whose first part is a person and whose second part is an ending. */
function personSign(g: Ctx, x: number, y: number, end: string, a: number, hot: number, color: typeof YELLOW) {
  if (!a) return; g.save(); g.globalAlpha = a; shine(g, (l) => { l.globalAlpha = a; plate(l, "", x, y, 760, 210, color); l.font = `600 180px "Barlow Semi Condensed"`; l.textAlign = "left"; l.fillStyle = color.ink; l.fillText(end, x + 10, y + 61); const c = color.ink; l.fillStyle = c; l.beginPath(); l.arc(x - 200, y - 62, 34, 0, 7); l.fill(); l.beginPath(); l.roundRect(x - 252, y - 18, 104, 120, [48, 48, 6, 6]); l.fill(); }, 40, 0.28, 0); g.restore();
  if (hot > 0) { g.save(); g.globalAlpha = hot; g.strokeStyle = LIT; g.lineWidth = 7; g.beginPath(); g.roundRect(x + 2, y - 106, 330, 212, 18); g.stroke(); g.restore(); }
}
function people(g: Ctx, t: number) {
  const one_ = 1 - seg(t, on(o4) - 0.5, on(o4)), two = seg(t, on(o4), on(o4) + 0.6); road(g, [[660, 440]]);
  personSign(g, 660, 380, "-itz", one_, span(t, spoken(l4, 2, "hinten"), on(o4) - 0.6, 0.3, 0.3), YELLOW); personSign(g, 660, 380, "-ov", two, span(t, spoken(o4, 1, "hinten"), off(o4, 1) + 0.6, 0.3, 0.3), YELLOW);
  tag(g, "älteste Schicht", 660, 690, 50, { align: "center", color: PALE, alpha: one_ * seg(t, spoken(l4, 1, "ältesten"), spoken(l4, 1, "ältesten") + 0.4) }); tag(g, "etwas später", 660, 690, 50, { align: "center", color: PALE, alpha: two * seg(t, spoken(o4, 1, "etwas"), spoken(o4, 1, "etwas") + 0.4) });
  const lead = seg(t, spoken(l4, 2, "ein Mensch") - 0.2, spoken(l4, 2, "ein Mensch") + 0.4);
  if (one_) { g.save(); g.globalAlpha = one_ * lead; figure(g, 1420, 892, 2.5); g.restore(); [[1250, 1.7], [1580, 1.8], [1130, 1.4], [1700, 1.5], [1340, 1.35], [1505, 1.4], [1800, 1.25]].forEach(([x, s], i) => { const k = seg(t, spoken(l4, 2, "seine Leute") - 0.5 + i * 0.12, spoken(l4, 2, "seine Leute") + i * 0.12); g.save(); g.globalAlpha = one_ * k * 0.75; figure(g, x + (1 - k) * (x > 1420 ? 160 : -160), 900, s); g.restore(); }); tag(g, "die Leute von …", 1450, 560, 66, { align: "center", color: LIT, weight: 600, alpha: one_ * seg(t, spoken(l4, 2, "seine Leute"), spoken(l4, 2, "seine Leute") + 0.4) }); }
  if (two) { const h = seg(t, spoken(o4, 2, "sondern") - 0.2, spoken(o4, 2, "sondern") + 0.8), x = 1520; g.save(); g.globalAlpha = two; if (h) { g.save(); g.translate(x, 930); g.scale(1, ease(h)); g.fillStyle = "#26303d"; g.fillRect(-20, -190, 300, 190); g.fillStyle = "#3b4a5e"; g.beginPath(); g.moveTo(-52, -190); g.lineTo(130, -330); g.lineTo(312, -190); g.fill(); g.fillStyle = "#ffdf9a"; g.fillRect(160, -140, 60, 60); g.fillStyle = "#161c25"; g.fillRect(40, -120, 70, 120); g.restore(); }
    figure(g, 1400, 892, 2.5); if (h > 0.6) { g.strokeStyle = PALE; g.lineWidth = 24; g.lineCap = "round"; g.beginPath(); g.moveTo(1435, 815); g.lineTo(mix(1440, 1500, seg(h, 0.6, 1)), 800); g.stroke(); } g.restore(); tag(g, "das Gut von …", 1510, 480, 66, { align: "center", color: LIT, weight: 600, alpha: h * two }); }
}
function gap_(g: Ctx, t: number) {
  night(g); const south = (i: number) => places[i][2] < 52, k = seg(t, spoken(n4, 2, "gilt") - 0.2, spoken(n4, 2, "gilt") + 0.8), n = seg(t, on(n4, 3), on(n4, 3) + 0.8), q = seg(t, on(e4), on(e4) + 0.7);
  shine(g, (l) => glows(l, both, (i) => (south(i) ? 1 : mix(0.8, 0.16, k) + 0.35 * n * (0.6 + 0.4 * Math.sin(t * 3 + luck[i] * 6)) * (1 - q))), 16, 0.4, 0.35);
  words(g, 430, "Eine Lücke", ["Unsere Quelle spricht nur über", "das altsorbische Gebiet."], span(t, spoken(n4, 1, "Lücke") - 0.2, on(n4, 3) - 0.3)); words(g, 430, "Der Norden", ["Fast alle -ow stehen hier. Vielleicht", "war es dort ähnlich."], seg(t, on(n4, 3), on(n4, 3) + 0.5)); write(g, "Belegen können wir es nicht.", 88, 640, 44, { color: LIT, weight: 600, alpha: seg(t, spoken(e4, 1, "belegen"), spoken(e4, 1, "belegen") + 0.4) });
  tag(g, "?", 1600, 215, 230, { align: "center", color: PALE, weight: 600, alpha: Math.max(n * 0.6, q) }); tag(g, "altsorbisches Gebiet", 1600, 610, 34, { align: "center", color: LIT, weight: 600, alpha: k });
}
function riddle(g: Ctx, t: number) {
  const two = seg(t, on(q4, 3) - 0.6, on(q4, 3)); road(g, [[MID, 300]]); const b = 0.5 + 0.18 * Math.sin(t * 7) + 0.12 * Math.sin(t * 17), a = seg(t, on(q4, 2) - 0.2, on(q4, 2) + 0.4);
  shine(g, (l) => { plate(l, "Bobritz", MID, 230, wide("Bobritz", 130) + 130, 130, blend(GONE, YELLOW, a * b)); }, 40, 0.25 * a, 0); tag(g, "südlich von Eilenburg, heute verschwunden", MID, 400, 36, { align: "center", color: PALE, alpha: a * (1 - two) });
  const bib = seg(t, on(q4, 3) - 0.1, on(q4, 3) + 0.6), man = seg(t, on(q4, 4) - 0.1, on(q4, 4) + 0.6), away = clamp((t - on(m4) - 0.3) / 3.6), river = seg(t, on(z4) + 0.6, on(z4) + 2.2), lean = seg(t, spoken(z4, 3, "Mann") - 0.3, spoken(z4, 3, "Mann") + 0.5);
  g.save(); g.lineCap = "round"; g.strokeStyle = d3.interpolateRgb("#1b2f42", "#3f8fd0")(river); g.lineWidth = 30; g.globalAlpha = Math.max(bib * 0.8, river); g.beginPath(); for (let x = -40; x <= 860; x += 20) { const y = 800 + 16 * Math.sin(x / 90 + t * 1.4); x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); g.restore();
  g.save(); g.globalAlpha = bib * mix(1, 0.55, lean * (1 - seg(t, on(m4), on(m4) + 0.4))); g.translate(480 - away * away * 1100, 735 + 8 * Math.sin(t * 2.2)); g.scale(-1, 1); swimmer(g, 0, 0, 1.55, PALE, 0.14 * Math.sin(t * 5)); g.restore();
  [[1480, 2.3], [1330, 1.7], [1630, 1.75], [1220, 1.4], [1740, 1.45]].forEach(([x, s], i) => { const k = seg(t, on(q4, 4) + i * 0.18, on(q4, 4) + 0.5 + i * 0.18), show = i ? spoken(q4, 4, "seine") - on(q4, 4) : 0, kk = i ? seg(t, on(q4, 4) + show + i * 0.1, on(q4, 4) + show + 0.5 + i * 0.1) : k; g.save(); g.globalAlpha = kk * mix(0.8, 1, lean); figure(g, x, 892, s * mix(1, 1.08, lean)); g.restore(); });
  tag(g, "voller Biber?", 460, 490, 62, { align: "center", color: LIT, weight: 600, alpha: bib * (1 - away) }); tag(g, "die Leute des Bobr?", 1480, 490, 62, { align: "center", color: LIT, weight: 600, alpha: man * (1 - away) });
  tag(g, "+ ein Fluss", 460, 565, 42, { align: "center", color: "#8cc4f5", weight: 600, alpha: seg(t, spoken(z4, 1, "Fluss"), spoken(z4, 1, "Fluss") + 0.4) * (1 - away) }); tag(g, SECOND, 1480, 565, 42, { align: "center", color: "#ffce00", weight: 600, alpha: seg(t, on(z4, 2) + 1, on(z4, 2) + 1.5) * (1 - away) });
  tag(g, "nicht entschieden", MID, 660, 48, { align: "center", color: LIT, weight: 600, alpha: seg(t, spoken(z4, 3, "entschieden"), spoken(z4, 3, "entschieden") + 0.4) * (1 - away) });
}
const SECOND = "+ die Namen der Nachbarorte";
const parallel = d3.range(5.9, 15.05, 0.1).map((lo: number) => proj([lo, 52])) as P[], au = ["Sachsen", "Brandenburg", "Sachsen-Anhalt", "Thüringen", "Mecklenburg-Vorpommern"].flatMap((n) => inside(n, idx((p) => /au$/.test(p[0]) && p[1] > 11.3)));
function colours(g: Ctx, t: number) {
  night(g); const s = spoken(f4, 1, "verschiedene"), k = clamp((t - s) / 1.8), low = seg(t, on(v4) - 0.3, on(v4) + 0.6), a = 1 - low, flip = (i: number) => clamp(k * 1.5 - luck[i] * 0.5);
  shine(g, (l) => { glows(l, ow, () => 1 - 0.35 * low, 1.1, () => YELLOW.lamp); glows(l, itz, () => 1 - 0.75 * low, 1.1, (i) => d3.interpolateRgb(YELLOW.lamp, ORANGE.lamp)(flip(i))); }, 16, 0.45, 0.4);
  if (low) { const go = spoken(v4, 2, "auf -au"); shine(g, (l) => glows(l, au, (i) => low * 0.75 * clamp((t - on(v4, 2) - luck[i] * 2.4) / 0.5) * (0.8 + 0.2 * Math.sin(t * 4 + luck[i] * 9)), 1.15, () => d3.interpolateRgb("#fff3b8", YELLOW.lamp)(seg(t, spoken(v4, 2, "früher"), off(v4, 2)))), 20, 0.4, 0.3); void go; }
  const north = seg(t, on(f4, 2) - 0.1, on(f4, 2) + 0.4) * a, southern = seg(t, spoken(f4, 2, "die -itz") - 0.1, spoken(f4, 2, "die -itz") + 0.4) * a; if (north) line(g, parallel, LIT, 2.5, [10, 10]);
  shine(g, (l) => { l.globalAlpha = a; placeSign(l, "-ow", 88, 400, 120, YELLOW, { left: true }); placeSign(l, "-itz", 88, 640, 120, blend(YELLOW, ORANGE, seg(k, 0, 0.5)), { left: true }); }, 30, 0.25 * a, 0);
  write(g, "91 von 100", 430, 375, 62, { color: LIT, weight: 600, alpha: north }); write(g, "nördlich des 52. Breitengrads", 430, 435, 36, { alpha: north }); write(g, "69 von 100", 430, 615, 62, { color: LIT, weight: 600, alpha: southern }); write(g, "südlich davon", 430, 675, 36, { alpha: southern });
  if (low) { const w = wide("-ow", 150) + 150, turn = clamp((t - spoken(v4, 2, "endeten") + 0.3) / 1), c = Math.abs(Math.cos(Math.PI * turn)); shine(g, (l) => { l.globalAlpha = low; l.translate(88 + w / 2, 450); l.scale(Math.max(0.03, c), 1); plate(l, turn > 0.5 ? "-ow" : "-au", 0, 0, w, 150, blend({ lamp: "#a39a70", plate: "#a39a70", ink: "#14130c" }, YELLOW, seg(turn, 0.5, 1))); }, 30, 0.2, 0); write(g, "Manche -au waren früher -ow.", 88, 650, 48, { color: LIT, weight: 600, alpha: seg(t, spoken(v4, 2, "endeten"), spoken(v4, 2, "endeten") + 0.4) }); write(g, "Welche genau, haben wir nicht gezählt.", 88, 715, 34, { alpha: seg(t, spoken(v4, 2, "endeten"), spoken(v4, 2, "endeten") + 0.4) }); }
}
function whereTo(g: Ctx, t: number) {
  road(g, [[520, 430], [1400, 430]]); const fade = 1 - 0.93 * seg(t, spoken(h4, 2, "wo sind"), off(h4, 2) + 1.2), a = seg(t, spoken(h4, 1, "ein Bula") - 0.2, spoken(h4, 1, "ein Bula") + 0.3), b = seg(t, spoken(h4, 1, "ein Bobr") - 0.2, spoken(h4, 1, "ein Bobr") + 0.3), c = seg(t, spoken(h4, 1, "ihre Leute") - 0.2, spoken(h4, 1, "ihre Leute") + 0.5);
  g.save(); g.globalAlpha = a * fade; bula(g, 520, 930, 1, 0); g.globalAlpha = b * fade; figure(g, 1400, 892, 2.4); g.globalAlpha = c * fade * 0.7; [[250, 1.5], [330, 1.8], [740, 1.7], [830, 1.4], [1180, 1.5], [1270, 1.8], [1540, 1.7], [1640, 1.4]].forEach(([x, s]) => figure(g, x, 898, s)); g.restore();
  shine(g, (l) => { l.globalAlpha = 0.25 + 0.75 * a; plate(l, "Böhlitz", 520, 360, 620, 170, ORANGE); l.globalAlpha = 0.25 + 0.75 * b; plate(l, "Bobritz", 1400, 360, 620, 170, ORANGE); }, 40, 0.3, 0);
}
export const SCENE4: Clip[] = [scene("szene-4", [
  { from: 0, draw: buliz, words: READ + "Schild gezeichnet." }, { from: on(r4), draw: round, words: READ + "Die Figur ist erfunden." }, { from: on(l4), draw: people, words: "Schilder und Figuren gezeichnet." },
  { from: on(n4), draw: gap_, cut: "dark", words: SOURCES + " Gebiet nur grob angedeutet, südlich von 52° Nord." }, { from: on(q4), draw: riddle, words: "Beide Deutungen: Wenzel 2015, S. 397. Ort und Fluss gezeichnet." }, { from: on(f4), draw: colours, cut: "dark", two: true, words: SOURCES }, { from: on(h4), draw: whereTo, two: true, words: "Figuren erfunden." },
], false)];
