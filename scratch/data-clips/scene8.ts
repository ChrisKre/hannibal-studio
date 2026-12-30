/**
 * Scene 8 of the place names film, "Die Werkstatt der Namen": one road at night, one sign after the other, each with a trick of its own.
 * A passing car lights the next sign, so its light is the cut between two cases. Colours: yellow is an old name, white a name given by order, dark a name that is gone.
 *   SPEED=0.7 node voice.ts werkstatt-auswahl werkstatt-haken scene8 && node board-prep.ts && SET=scene8 SOUND=.cache/scene8.wav node render.ts
 */
import { clamp, ease, H, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, both, proj } from "./names.ts";
import { board, FACE, finish, kindOf, night, PALE, placeSign, sheet, shine, SOURCES, tones, write, YELLOW } from "./names-night.ts";
import { off, on, span, spoken } from "./spoken.ts";
declare const d3: any;
declare const DATA: any;

type Look = typeof YELLOW;
const GONE: Look = { lamp: "#3a4350", plate: "#1c232d", ink: "#66758a" }, GIVEN: Look = { lamp: "#d8dde4", plate: "#d8dde4", ink: "#14130c" }, SHEET = "#e9e1cf", INK = "#2c2822", LIT = "#ffffff", MID = 960;
const blend = (a: Look, b: Look, k: number): Look => ({ lamp: d3.interpolateRgb(a.lamp, b.lamp)(k), plate: d3.interpolateRgb(a.plate, b.plate)(k), ink: d3.interpolateRgb(a.ink, b.ink)(k) });
const wide = (s: string, size: number, pen = sheet(8, 8)) => { pen.font = `600 ${size}px ${FACE}`; return pen.measureText(s).width; };
/** A lamp that dies: 1, a few flickers, 0. */
const dying = (t: number, a: number) => (t < a ? 0 : t > a + 0.7 ? 1 : [0.7, 0.1, 0.8, 0.3, 0.9, 0.5, 1][Math.floor((t - a) * 10)]);

/** A sign whose plate keeps its size, whatever is written on it. */
function plate(l: Ctx, s: string, cx: number, cy: number, w: number, size: number, tone: Look, o: { left?: boolean; screws?: number[] } = {}) {
  const h = size * 1.55; board(l, cx - w / 2, cy - h / 2, w, h, tone, size * 0.075);
  l.font = `600 ${size}px ${FACE}`; l.textBaseline = "alphabetic"; l.textAlign = o.left ? "left" : "center"; l.fillStyle = tone.ink; l.fillText(s, o.left ? cx - w / 2 + size * 0.475 : cx, cy + size * 0.34);
}
function pole(g: Ctx, x: number, top: number) { g.fillStyle = "#2a323d"; g.fillRect(x - 10, top, 20, 930 - top); g.fillStyle = "#46536a"; g.fillRect(x - 10, top, 5, 930 - top); }
/** The verge of a country road at night, with its two reflector posts. */
function road(g: Ctx, poles: [number, number][]) {
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); const s = g.createLinearGradient(0, 560, 0, 930); s.addColorStop(0, "rgba(28,38,54,0)"); s.addColorStop(1, "rgba(28,38,54,0.75)"); g.fillStyle = s; g.fillRect(0, 560, W, 370);
  g.fillStyle = "#0c1118"; g.beginPath(); g.moveTo(0, 930); for (let x = 0; x <= W; x += 24) g.lineTo(x, 838 - 26 * Math.sin(x / 170) - 18 * Math.sin(x / 61 + 1) - 9 * Math.sin(x / 17)); g.lineTo(W, 930); g.fill();
  for (const [x, top] of poles) pole(g, x, top);
  g.fillStyle = "#10161c"; g.fillRect(0, 926, W, 154); g.strokeStyle = "#1c2720"; g.lineWidth = 3; g.beginPath(); for (let x = 4; x < W; x += 11) { const k = Math.sin(x * 12.9) * 0.5 + 0.5; g.moveTo(x, 930); g.lineTo(x + 5 * (k - 0.5), 918 - 14 * k); } g.stroke();
  for (const x of [150, 1770]) { g.fillStyle = "#59636f"; g.beginPath(); g.moveTo(x - 13, 935); g.lineTo(x - 11, 806); g.lineTo(x + 11, 796); g.lineTo(x + 13, 935); g.fill(); g.fillStyle = "#242c36"; g.fillRect(x - 12, 822, 24, 34); g.fillStyle = "#d8dde4"; g.fillRect(x - 5, 828, 10, 22); }
}
/** Strokes of a wide brush over a field, laid one under the other. `k` is how much of the way is done; the tip comes back. */
function brush(l: Ctx, x: number, y: number, w: number, h: number, k: number, color: string): P {
  const rows = 4, th = h / rows, n = clamp(k) * rows, end = (r: number) => (r % 2 ? 0 : 1); let tip: P = [x, y + th / 2];
  l.save(); l.strokeStyle = color; l.lineCap = "round"; l.lineWidth = th * 1.3;
  for (let r = 0; r < rows && r < n; r++) { const q = Math.min(1, n - r), a = x + (1 - end(r)) * w, b = mix(a, x + end(r) * w, q), yy = y + th * (r + 0.5); l.beginPath(); l.moveTo(a, yy); l.quadraticCurveTo((a + b) / 2, yy + 3, b, yy - 2); l.stroke(); tip = [b, yy]; }
  l.restore(); return tip;
}
function brushTool(g: Ctx, [x, y]: P, color: string, alpha = 1) { if (alpha <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(0.55); g.fillStyle = color; g.fillRect(-24, -6, 48, 34); g.fillStyle = "#8b95a3"; g.fillRect(-26, 26, 52, 20); g.fillStyle = "#6b4a2b"; g.beginPath(); g.roundRect(-11, 44, 22, 170, 9); g.fill(); g.restore(); }
/** A sheet lifted along a fold: what lies before the fold stays flat, what lies behind it is laid over, back side up. `n` points to the free side. */
function lifted(l: Ctx, x: number, y: number, w: number, h: number, n: P, d: number, front: (l: Ctx) => void, back = "#9aa3ae") {
  const far = 4000, m: P = [-n[1], n[0]], o: P = [n[0] * d, n[1] * d], half = (s: number) => { l.beginPath(); l.moveTo(o[0] + m[0] * far, o[1] + m[1] * far); l.lineTo(o[0] - m[0] * far, o[1] - m[1] * far); l.lineTo(o[0] - m[0] * far + n[0] * s * far, o[1] - m[1] * far + n[1] * s * far); l.lineTo(o[0] + m[0] * far + n[0] * s * far, o[1] + m[1] * far + n[1] * s * far); l.closePath(); };
  l.save(); half(-1); l.clip(); front(l); l.restore();
  l.save(); half(-1); l.clip(); l.transform(1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], 2 * d * n[0], 2 * d * n[1]);
  const s = l.createLinearGradient(o[0], o[1], o[0] + n[0] * 260, o[1] + n[1] * 260); s.addColorStop(0, "#68727e"); s.addColorStop(0.35, back); s.addColorStop(1, "#aeb6c0"); l.fillStyle = s; l.beginPath(); l.roundRect(x, y, w, h, h * 0.16); l.fill(); l.restore();
}
/** Words in front of the post, with the night behind them. */
function label(g: Ctx, s: string, y: number, size: number, o: { color?: string; weight?: number; alpha: number }) { if (o.alpha <= 0) return; g.save(); g.globalAlpha = o.alpha; g.font = `${o.weight ?? 500} ${size}px ${FACE}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.strokeStyle = "#0b0f16"; g.lineWidth = size * 0.55; g.strokeText(s, MID, y + size * 0.34); g.restore(); write(g, s, MID, y, size, { ...o, align: "center" }); }
const along = (s: string, k: number) => s.slice(0, Math.round(s.length * clamp(k)));

// Dobristroh: the proposals rattle through like departures, and the board stops at the one that was taken.
const CELLS = 11, CW = 92, CH = 132, WORDS: [number, string][] = [[0, ""], ...["Hirschfeld", "Hirschgrube", "Braunheide", "Braunfelde"].map((w) => [spoken("werkstatt-auswahl", 2, w) - 0.25, w.toUpperCase()] as [number, string]), [spoken("werkstatt-freienhufen", 1, "Freienhufen") - 0.5, "FREIENHUFEN"]];
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function cell(g: Ctx, x: number, y: number, from: string, to: string, k: number) {
  const half = (c: string, top: boolean, s: number, shade: number) => { g.save(); g.translate(x, y); g.scale(1, Math.max(0.001, s)); g.beginPath(); g.rect(0, top ? -CH / 2 : 1, CW - 6, CH / 2 - 1); g.clip(); g.fillStyle = top ? "#202833" : "#1a212b"; g.beginPath(); g.roundRect(0, -CH / 2, CW - 6, CH, 9); g.fill(); g.font = `600 104px ${FACE}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#eef2f7"; g.fillText(c, CW / 2 - 3, 36); g.fillStyle = `rgba(0,0,0,${shade})`; g.fillRect(0, -CH / 2, CW, CH); g.restore(); };
  half(to, true, 1, 0); half(from, false, 1, 0); if (k < 0.5) half(from, true, Math.cos(k * Math.PI), k); else half(to, false, -Math.cos(k * Math.PI), 1 - k);
}
function flaps(g: Ctx, t: number, y: number, alpha: number) {
  if (alpha <= 0) return; const l = sheet(CELLS * CW + 40, CH + 40), w = d3.bisector((q: any) => q[0]).right(WORDS, t) - 1, word = WORDS[w][1], old = w ? WORDS[w - 1][1] : "";
  l.fillStyle = "#0e131a"; l.beginPath(); l.roundRect(0, 0, CELLS * CW + 34, CH + 40, 16); l.fill();
  for (let i = 0; i < CELLS; i++) { const n = 6 + ((i * 5 + w * 3) % 5), s = (t - WORDS[w][0] - i * 0.018) / 0.055, j = Math.floor(s), a = old[i] ?? "", b = word[i] ?? "", ch = (q: number) => (q <= 0 ? a : q >= n ? b : ABC[(i * 7 + q * 11 + w * 5) % 26]); cell(l, 20 + i * CW, CH / 2 + 20, ch(j), ch(j + 1), a === b && w ? 0 : clamp(s) < 1 && s < 0 ? 0 : j >= n ? 0 : s - j); }
  g.save(); g.globalAlpha = alpha; g.drawImage(l.canvas, MID - (CELLS * CW + 34) / 2, y - (CH + 40) / 2); g.restore();
}
/** Rust from the screws and moss from the lower edge, painted on: an invented picture. */
const SPOTS = d3.range(150).map((i: number) => { const r = (k: number) => Math.abs(Math.sin(i * 127.1 + k * 311.7) * 43758.5) % 1, moss = i % 5 < 3; return { moss, x: moss ? r(1) ** 1.4 * (r(5) > 0.5 ? 1 : -1) : (r(5) > 0.5 ? 1 : -1) * (1 - 0.13 * r(1) ** 2), y: moss ? 1 - r(2) ** 2 * 0.55 : r(2) * 1.6 - 0.8, r: 5 + r(3) * 17, at: r(4), c: moss ? ["#4d6b2c", "#6a8438", "#39531f"][i % 3] : ["#8a4a1f", "#6d3512", "#a8622c"][i % 3] }; });
function aged(l: Ctx, cx: number, cy: number, w: number, h: number, k: number) { l.save(); l.beginPath(); l.roundRect(cx - w / 2, cy - h / 2, w, h, h * 0.16); l.clip(); for (const s of SPOTS) { const q = clamp((k * 1.3 - s.at) / 0.3); if (!q) continue; l.globalAlpha = 0.75 * q; l.fillStyle = s.c; l.beginPath(); l.ellipse(cx + s.x * w * 0.49, cy + s.y * h * 0.47, s.r * q * (s.moss ? 1.3 : 0.7), s.r * q * (s.moss ? 0.7 : 2.2), s.moss ? s.x * 2 : 0, 0, 7); l.fill(); } l.restore(); }
function dobristroh(g: Ctx, t: number) {
  const a = "werkstatt-auswahl", u = "werkstatt-unauffaellig", f = "werkstatt-freienhufen", dark = dying(t, spoken(a, 2, "neuen")), sign = span(t, on(u) + 0.2, on(f) - 0.5, 0.5, 0.4), took = seg(t, spoken(f, 1, "Freienhufen") + 1.2, spoken(f, 1, "Freienhufen") + 1.7), table = Math.max(span(t, spoken(a, 2, "Gespräch") - 0.4, on(u) - 0.1, 0.5, 0.4), seg(t, on(f) - 0.3, on(f) + 0.2)) * (1 - took);
  road(g, [[MID, 200]]);
  shine(g, (l) => { placeSign(l, "Dobristroh", MID, mix(430, 200, seg(t, spoken(a, 2, "neuen") + 0.5, spoken(a, 2, "Gespräch"))), mix(150, 92, seg(t, spoken(a, 2, "neuen") + 0.5, spoken(a, 2, "Gespräch"))), blend(YELLOW, GONE, dark)); }, 40, 0.3 * (1 - dark), 0);
  flaps(g, t, 455, table);
  if (sign) shine(g, (l) => { l.globalAlpha = sign; const y = 455 - (1 - sign) * 24, w = wide("Hirschfeld", 150) + 142; plate(l, "Hirschfeld", MID, y, w, 150, GIVEN); aged(l, MID, y, w, 232, clamp((t - on(u, 2)) / 3)); }, 40, 0.25, 0);
  label(g, "nur ein Vorschlag, Rost und Moos sind gemalt", 640, 36, { alpha: sign * seg(t, on(u, 2) + 0.4, on(u, 2) + 1) });
  if (took) { shine(g, (l) => { l.globalAlpha = took; placeSign(l, "Freienhufen", MID, 430, 150, GIVEN); }, 40, 0.28, 0); }
  const paper = seg(t, spoken(f, 1, "schreibt"), spoken(f, 1, "schreibt") + 0.6); if (paper) { const s = t - spoken(f, 1, "schreibt"); g.save(); g.globalAlpha = paper; g.translate(MID, 590); g.rotate(0.03 + 0.09 * Math.exp(-s * 1.6) * Math.cos(s * 5)); g.fillStyle = SHEET; g.fillRect(-330, 0, 660, 230); g.fillStyle = "#8a2f24"; g.beginPath(); g.arc(0, 16, 10, 0, 7); g.fill(); g.fillStyle = INK; g.font = `italic 700 58px "Liberation Serif", serif`; g.textAlign = "left"; const q = (t - spoken(f, 2, "„ließ")) / (off(f, 2) - spoken(f, 2, "„ließ")), whole = "„ließ die Seele kalt und leer“", said_ = along(whole, q); g.fillText(said_.slice(0, 15), -275, 105); g.fillText(said_.slice(15), -275, 175); g.restore(); }
}

// Bluno: one letter struck out, two painted on, and the plate painted white.
function bluno(g: Ctx, t: number) {
  const b = "werkstatt-bluno", s = 210, grown = seg(t, spoken("werkstatt-bluno", 2, "wird"), spoken("werkstatt-bluno", 2, "Blunau")), w = wide("Blun", s) + mix(wide("o", s), wide("au", s), grown) + s * 0.95, h = s * 1.55, x0 = MID - w / 2 + s * 0.475, y = 430, ox = x0 + wide("Blun", s), k1 = seg(t, spoken(b, 2, "Bluno"), spoken(b, 2, "Bluno") + 0.5), k2 = clamp((t - spoken(b, 2, "wird")) / 0.5), k3 = clamp((t - spoken(b, 2, "Blunau")) / 0.6), k4 = clamp((t - spoken(b, 2, "und schon")) / 1.3);
  road(g, [[MID, 300]]); let tip: P = [0, 0];
  shine(g, (l) => {
    const tone = YELLOW; plate(l, k3 > 0 ? "Blun" : k2 >= 1 ? "Blun" : "Bluno", MID, y, w, s, tone, { left: true });
    if (k1 && k3 <= 0) { l.save(); l.strokeStyle = "#b3261e"; l.lineWidth = 16; l.lineCap = "round"; l.beginPath(); l.moveTo(ox - 8, y + 70); l.lineTo(mix(ox - 8, ox + 118, k1), mix(y + 70, y - 55, k1)); l.stroke(); l.restore(); }
    if (k2 > 0 && k3 <= 0) tip = brush(l, ox + 16, y - 74, 90, 160, k2, tone.plate);
    const au = wide("au", s); if (k3 > 0) { l.save(); l.beginPath(); l.rect(ox, y - h, au * k3 + 4, h * 2); l.clip(); l.font = `600 ${s}px ${FACE}`; l.textAlign = "left"; l.fillStyle = tone.ink; l.fillText("au", ox, y + s * 0.34); l.restore(); if (k3 < 1) tip = [ox + au * k3, y + 30 + 40 * Math.sin(k3 * 14)]; }
    if (k4 > 0) { l.save(); l.beginPath(); l.rect(0, 0, mix(MID - w / 2, MID + w / 2 + 6, k4), H); l.clip(); plate(l, "Blunau", MID, y, w, s, GIVEN, { left: true }); l.restore(); if (k4 < 1) tip = [mix(MID - w / 2, MID + w / 2, k4), y + 110 * Math.sin(k4 * 26)]; }
  }, 40, 0.3, 0);
  brushTool(g, tip, k4 > 0 ? GIVEN.plate : k3 > 0 ? INK : YELLOW.plate, tip[0] && k4 < 1 ? 1 : 0);
}

// Luppa: the Wendish one is struck off, and then the German one has to lose its first half too.
function luppa(g: Ctx, t: number) {
  const b = "werkstatt-luppa", s = 104, L = 500, R = 1420, y = 430, cut = clamp((t - spoken(b, 2, "gestrichen")) / 0.5), dark = dying(t, spoken(b, 2, "gestrichen") + 0.7), ghost = span(t, spoken(b, 3, "noch ein"), on(b, 4) + 0.2, 0.5, 0.5), k = clamp((t - spoken(b, 4, "streicht")) / 1.3), rest = seg(t, spoken(b, 4, "übrig"), spoken(b, 4, "übrig") + 0.9), pull = seg(t, spoken(b, 2, "Deutschluppa"), spoken(b, 2, "gestrichen") - 0.6);
  road(g, [[L, 400], [R, 400]]); let tip: P = [0, 0];
  if (pull) { g.save(); g.strokeStyle = PALE; g.globalAlpha = (1 - dark) * 0.8; g.lineWidth = 4; g.setLineDash([4, 14]); g.lineCap = "round"; g.beginPath(); g.moveTo(L, 345); g.quadraticCurveTo((L + R) / 2, 160, mix(L, R, pull), mix(345, 340, pull) - Math.sin(Math.PI * pull) * 88); g.stroke(); g.restore(); write(g, "eingemeindet", MID, 195, 34, { align: "center", color: PALE, alpha: pull * (1 - dark) }); }
  const lw = wide("Wendischluppa", s) + s * 0.95, shut = 1 - ghost;
  shine(g, (l) => {
    if (shut > 0) { l.globalAlpha = shut * (dark >= 1 ? 1 - 0.55 * seg(t, on(b, 4), on(b, 4) + 1) : 1); plate(l, "Wendischluppa", L, y, lw, s, blend(YELLOW, GONE, dark)); if (cut) { l.strokeStyle = d3.interpolateRgb("#c9281e", "#4a2a2c")(dark); l.lineWidth = 15; l.lineCap = "round"; l.beginPath(); l.moveTo(L - lw / 2 + 24, y + 58); l.lineTo(mix(L - lw / 2 + 24, L + lw / 2 - 24, cut), mix(y + 58, y - 58, cut)); l.stroke(); } l.globalAlpha = 1; }
    const full = wide("Deutschluppa", s), w = mix(full, wide("Luppa", s), rest) + s * 0.95, d = wide("Deutsch", s), x = R - (full + s * 0.95) / 2 + s * 0.475;
    if (rest > 0) { plate(l, "", R, y, w, s, GIVEN); l.font = `600 ${s}px ${FACE}`; l.textAlign = "left"; l.fillStyle = GIVEN.ink; l.globalAlpha = 1; const from = x + d; const to = R - wide("Luppa", s) / 2; l.fillText(rest > 0.5 ? "Luppa" : "luppa", mix(from, to, rest), y + s * 0.34); }
    else { plate(l, "Deutschluppa", R, y, full + s * 0.95, s, YELLOW); if (k > 0) tip = brush(l, x + 12, y - 48, d - 26, 104, k, GIVEN.plate); }
  }, 36, 0.3, 0);
  if (ghost) { g.save(); g.globalAlpha = ghost; g.strokeStyle = PALE; g.lineWidth = 4; g.setLineDash([14, 12]); g.beginPath(); g.roundRect(L - 210, y - 80, 420, 160, 24); g.stroke(); g.restore(); write(g, "Luppa ?", L, y, s, { align: "center", weight: 600, color: PALE, alpha: ghost }); }
  brushTool(g, tip, GIVEN.plate, tip[0] ? 1 : 0);
}

// Wiesa: the sign turns on its post, twice.
function wiesa(g: Ctx, t: number) {
  const b = "werkstatt-wiesa", y = 430, s = 180, w = wide("Rabental", s) + s * 0.95, one = clamp((t - spoken(b, 2, "Rabental") + 0.5) / 0.9), two = clamp((t - spoken(b, 2, "Altwiese") + 0.5) / 0.9), turn = ease(one) + ease(two), face = Math.floor(turn + 0.5), c = Math.cos((turn % 1) * Math.PI), sway = 0.02 * Math.sin((t - off(b, 1)) * 7) * span(t, spoken(b, 2, "dann"), spoken(b, 2, "wird"), 0.2, 0.2);
  road(g, [[MID, 280]]);
  shine(g, (l) => { l.translate(MID, y); l.rotate(sway); l.scale(Math.max(0.02, Math.abs(c)), 1); const dim = 1 - Math.abs(c), tone = face ? GIVEN : YELLOW; plate(l, ["Wiesa", "Rabental", "Altwiese"][face], 0, 0, w, s, { ...tone, plate: d3.interpolateRgb(tone.plate, "#20262e")(dim * 0.7) }); }, 40, 0.3 * Math.abs(c), 0);
  label(g, "zwei Jahre lang", 640, 40, { alpha: span(t, on(b, 2) + 0.2, spoken(b, 2, "Altwiese"), 0.4, 0.3) });
}

// Byhleguhre: unscrewed, dropped, and the sword behind its new name.
function sword(g: Ctx, k: number, glint: number) {
  if (k <= 0) return; g.save(); g.globalAlpha = clamp(k * 1.5); g.translate(MID, 430); g.rotate(-0.13); g.translate((1 - k) * -260, 0);
  g.fillStyle = "#9fb0c4"; g.beginPath(); g.moveTo(-560, -24); g.lineTo(700, -17); g.lineTo(790, 0); g.lineTo(700, 17); g.lineTo(-560, 24); g.fill(); g.fillStyle = "#61728a"; g.fillRect(-560, -5, 1230, 10);
  g.fillStyle = "#c7a24a"; g.beginPath(); g.roundRect(-586, -112, 34, 224, 14); g.fill(); g.fillStyle = "#5b3a22"; g.beginPath(); g.roundRect(-740, -19, 160, 38, 10); g.fill(); g.fillStyle = "#c7a24a"; g.beginPath(); g.arc(-758, 0, 34, 0, 7); g.fill();
  if (glint > 0 && glint < 1) { const x = mix(-540, 760, glint), s = g.createLinearGradient(x - 90, 0, x + 90, 0); s.addColorStop(0, "rgba(255,255,255,0)"); s.addColorStop(0.5, "rgba(255,255,255,0.95)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.fillRect(x - 90, -20, 180, 40); }
  g.restore();
}
function gero(g: Ctx, t: number) {
  const b = "werkstatt-gero", y = 430, s = 160, w = wide("Byhleguhre", s) + s * 0.95, h = s * 1.55, a = spoken(b, 1, "Byhleguhre") - 1.1, r1 = clamp((t - a) / 0.55), r2 = clamp((t - a - 0.95) / 0.35), drop = Math.max(0, t - a - 1.3), swing = r1 >= 1 ? 0.34 * (1 - Math.exp(-(t - a - 0.55) * 4) * Math.cos((t - a - 0.55) * 9)) : 0, come = seg(t, spoken(b, 1, "Geroburg") - 0.15, spoken(b, 1, "Geroburg") + 0.35);
  road(g, [[MID, 280]]); g.fillStyle = "#2a323d"; g.fillRect(MID - 330, y - 8, 660, 16);
  sword(g, seg(t, spoken(b, 2, "Markgraf") - 0.2, spoken(b, 2, "Markgraf") + 0.7), clamp((t - on(b, 3) - 0.6) / 1.1));
  const px = MID - w / 2 + 44, screw = (l: Ctx, x: number, yy: number, q: number, home: number) => { l.save(); l.translate(x, yy); l.rotate(q * 14 + home); l.fillStyle = "#77818d"; l.beginPath(); l.arc(0, 0, 13, 0, 7); l.fill(); l.fillStyle = "#23292f"; l.fillRect(-10, -2.5, 20, 5); l.restore(); };
  if (y + drop * drop * 1500 < 1400) shine(g, (l) => { l.translate(px, y + drop * drop * 1500); l.rotate(swing + drop * 0.5); l.translate(-px, -y); plate(l, "Byhleguhre", MID, y, w + 60, s, YELLOW); if (r2 < 1) screw(l, px - 34, y, r2, 0.4); if (r1 < 1) screw(l, MID + w / 2 - 10, y, r1, 1.1); }, 40, 0.3, 0);
  if (r1 >= 1) { const q = t - a - 0.55; screw(g, MID + w / 2 + q * 90, y - 200 * q + 900 * q * q, q * 2, 0); } if (r2 >= 1) screw(g, px - 60 - drop * 80, y - 220 * drop + 900 * drop * drop, drop * 2, 0);
  if (come) shine(g, (l) => { l.globalAlpha = come; l.translate(MID, y); l.scale(1.12 - 0.12 * come, 1.12 - 0.12 * come); l.translate(-MID, -y); placeSign(l, "Geroburg", MID, y, s, GIVEN); }, 40, 0.28, 0);
  label(g, "940", 700, 150, { color: LIT, weight: 600, alpha: seg(t, spoken(b, 2, "940") - 0.2, spoken(b, 2, "940") + 0.3) }); label(g, "Markgraf Gero gegen den Bund der Wenden", 805, 36, { alpha: seg(t, spoken(b, 2, "Bund"), spoken(b, 2, "Bund") + 0.5) });
}

// Nowawes: pasted over with Babelsberg, but the paste does not hold.
function swimmer(g: Ctx, x: number, y: number, s: number, c: string, flap = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 95, 52, -0.08, 0, 7); g.fill(); g.beginPath(); g.ellipse(104, -34, 44, 36, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(144, -24, 22, 18, 0, 0, 7); g.fill(); g.beginPath(); g.arc(84, -66, 13, 0, 7); g.fill();
  g.save(); g.translate(-84, 8); g.rotate(0.12 + flap); g.beginPath(); g.ellipse(-68, 0, 72, 22, 0, 0, 7); g.fill(); g.strokeStyle = "#07090d"; g.globalAlpha *= 0.35; g.lineWidth = 3; for (const q of [-105, -80, -55]) { g.beginPath(); g.moveTo(q, -14); g.lineTo(q + 16, 14); g.stroke(); } g.restore();
  g.fillStyle = "#07090d"; g.beginPath(); g.arc(114, -44, 5.5, 0, 7); g.fill(); g.beginPath(); g.arc(163, -28, 6, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(143, -10, 9, 17); g.fillRect(154, -10, 9, 17); g.restore();
}
const figure = (g: Ctx, x: number, y: number, s: number) => { g.fillStyle = PALE; g.beginPath(); g.arc(x, y - 62 * s, 15 * s, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 21 * s, y - 43 * s, 42 * s, 62 * s, [20 * s, 20 * s, 4, 4]); g.fill(); };
function nowawes(g: Ctx, t: number) {
  const b = "werkstatt-nowawes", v = "werkstatt-biber", d = "werkstatt-da-ist-er", y = 400, s = 170, w = wide("Babelsberg", s) + s * 0.95, h = s * 1.55, x = MID - w / 2, settle = seg(t, spoken(b, 2, "Siedler") - 0.3, off(b, 2)), leave = 1 - seg(t, on(v), on(v) + 1), wet = seg(t, on(d) - 1.2, on(d) - 0.2);
  const stick = clamp((t - spoken(b, 3, "heißt") + 0.6) / 1.5), loose = seg(t, spoken(v, 1, "slawischer"), spoken(v, 1, "slawischer") + 0.8) * 0.16 + seg(t, spoken(v, 1, "Biberberg"), spoken(v, 1, "Biberberg") + 0.7) * 0.14 + seg(t, on(d) - 0.7, on(d) + 0.3) * 0.34, bob = Math.sin(t * 6) * 0.012 * clamp(loose * 6);
  road(g, [[MID, 300]]);
  if (settle && leave) { g.save(); g.globalAlpha = leave; for (let i = 0; i < 9; i++) { const q = clamp(settle * 9 - i), hx = 300 + i * 165 + (i > 3 ? 0 : 0), hh = 92 * ease(q); if (!q || Math.abs(hx - MID) < 40) continue; g.fillStyle = "#1a2431"; g.fillRect(hx - 52, 930 - hh, 104, hh); g.beginPath(); g.moveTo(hx - 64, 930 - hh); g.lineTo(hx, 930 - hh - 58 * q); g.lineTo(hx + 64, 930 - hh); g.fill(); g.fillStyle = "#e8c66a"; g.globalAlpha = leave * clamp(q * 2 - 1); g.fillRect(hx - 30, 930 - hh + 30, 18, 24); g.fillRect(hx + 12, 930 - hh + 30, 18, 24); g.globalAlpha = leave; } g.restore();
    g.save(); g.globalAlpha = leave * (1 - seg(t, on(b, 3), on(b, 3) + 0.8)); for (let i = 0; i < 6; i++) { const q = (t - spoken(b, 2, "Siedler") + 0.4 - i * 0.35) / 3.4; if (q > 0 && q < 1) figure(g, mix(1990, 380 + i * 165, ease(q)), 912 - Math.abs(Math.sin(q * 20)) * 7, 0.8); } g.restore(); }
  const jump = t - off(d) - 0.35, swim = jump > 0.7;
  if (wet) { g.save(); g.globalAlpha = wet; g.fillStyle = "#0f2233"; g.fillRect(0, 880, W, 200); g.strokeStyle = "#4b9be0"; g.lineWidth = 7; g.lineCap = "round"; for (const [yy, p] of [[884, 0], [930, 2]]) { g.beginPath(); for (let q = 0; q <= W; q += 12) g[q ? "lineTo" : "moveTo"](q, yy + 9 * Math.sin(q / 58 + t * 2.4 + p)); g.stroke(); g.globalAlpha = wet * 0.4; } g.restore(); }
  const peek = seg(t, on(d) - 0.35, on(d) + 0.4), bx = MID + 205, by = y + 78;
  shine(g, (l) => {
    plate(l, "Nowawes", MID, y, w, s, YELLOW);
    if (stick > 0) {
      if (peek && jump <= 0) { l.save(); l.beginPath(); l.roundRect(x, y - h / 2, w, h, 40); l.clip(); swimmer(l, bx, by + (1 - peek) * 170, 1.15, "#c98a55", 0); l.restore(); }
      if (stick < 1) lifted(l, x, y - h / 2, w, h, [0.996, 0.087], (x * 0.996 + (y - h / 2) * 0.087) + stick * (w + 50), (q) => plate(q, "Babelsberg", MID, y, w, s, GIVEN));
      else { const n: P = [0.96, -0.28], far = (x + w) * n[0] + (y - h / 2) * n[1], near = x * n[0] + (y + h / 2) * n[1]; lifted(l, x, y - h / 2, w, h, n, far - (loose + bob) * (far - near), (q) => plate(q, "Babelsberg", MID, y, w, s, GIVEN)); }
    }
  }, 40, 0.28, 0);
  if (jump > 0) { const q = clamp(jump / 0.7), jx = swim ? 1165 + 150 + (jump - 0.7) * 330 : mix(bx, 1315, q), jy = swim ? 868 + 6 * Math.sin(t * 5) : mix(by, 868, q * q) - Math.sin(Math.PI * q) * 110; g.save(); if (swim) { g.beginPath(); g.rect(0, 0, W, 888); g.clip(); } swimmer(g, jx, jy, 1.15, "#c98a55", swim ? 0.25 * Math.sin(t * 9) : 0); g.restore(); if (swim && jump < 1.5) { g.save(); g.strokeStyle = "#a9d3f5"; g.lineWidth = 6; g.lineCap = "round"; const k = (jump - 0.7) / 0.8; g.globalAlpha = 1 - k; for (const a of [-1.1, -0.6, 0, 0.6, 1.1]) { g.beginPath(); g.moveTo(1315 + Math.sin(a) * (60 + 60 * k), 875 - Math.cos(a) * (40 + 90 * k)); g.lineTo(1315 + Math.sin(a) * (85 + 90 * k), 875 - Math.cos(a) * (65 + 125 * k)); g.stroke(); } g.restore(); } }
  label(g, "tschechisch für „Neuendorf“", 620, 44, { color: PALE, alpha: span(t, spoken(b, 2, "Neuendorf") - 0.4, on(b, 3) + 0.4, 0.4, 0.4) });
  label(g, "1. April 1938", 640, 60, { color: LIT, weight: 600, alpha: span(t, on(b, 3) + 0.4, on(v) + 0.4, 0.4, 0.5) });
  label(g, "so viel wie „Biberberg“", 745, 60, { color: PALE, weight: 600, alpha: span(t, spoken(v, 1, "Biberberg") - 0.2, on(d) + 0.8, 0.4, 0.5) });
}

// Stürtz: his own name grows, and stands there like the villages' names, with a question mark.
function stuertz(g: Ctx, t: number) {
  const b = "werkstatt-sturtzimil", q = "werkstatt-eine-quelle", grow = clamp((t - spoken(b, 2, "Sturtzimil") + 0.5) / 1.1), swap = seg(t, spoken(b, 2, "anders"), spoken(b, 2, "anders") + 0.4), out = seg(t, on(q, 2) - 0.6, on(q, 2) + 0.1), inn = seg(t, on(b) - 0.4, on(b) + 0.4);
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H);
  if (out < 1) { g.save(); g.globalAlpha = inn * (1 - out); g.translate(MID, 470); g.rotate(-0.02); g.shadowColor = "#000"; g.shadowBlur = 50; g.fillStyle = SHEET; g.fillRect(-740, -220, 1480, 440); g.shadowBlur = 0; g.font = `700 150px "Courier New", "Liberation Mono", monospace`; g.textAlign = "left"; const cw = g.measureText("m").width, x = -cw * mix(5.5, 7.5, swap);
    g.fillStyle = INK; [..."Emil St"].forEach((c, i) => g.fillText(c, x + i * cw, 45)); g.globalAlpha *= 1 - swap; g.fillText("ü", x + 7 * cw, 45); g.globalAlpha = inn * (1 - out) * swap; g.fillStyle = "#9c2f24"; g.fillText("u", x + 7 * cw, 45); g.globalAlpha = inn * (1 - out); g.fillStyle = INK; [..."rtz"].forEach((c, i) => g.fillText(c, x + (8 + i) * cw, 45)); g.fillStyle = "#9c2f24"; [...along("imil", grow)].forEach((c, i) => g.fillText(c, x + (11 + i) * cw, 45)); if (grow < 1 && swap > 0.9 && Math.floor(t * 4) % 2 === 0) g.fillRect(x + (11 + Math.round(4 * grow)) * cw, 62, cw * 0.9, 8);
    g.restore(); }
  write(g, "nach Klee, zitiert bei Lietz", MID, 800, 40, { align: "center", alpha: span(t, on(b, 3) + 0.2, on(q, 2) - 0.4, 0.4, 0.4) }); write(g, "Eine einzige Spur.", MID, 880, 56, { align: "center", color: LIT, weight: 600, alpha: span(t, on(q) + 0.2, on(q, 2) - 0.4, 0.4, 0.4) });
  const two = seg(t, on(q, 2), on(q, 2) + 0.6), last = seg(t, spoken(q, 2, "dasselbe") - 0.3, spoken(q, 2, "dasselbe") + 0.4);
  if (two) { shine(g, (l) => { l.globalAlpha = two; placeSign(l, "Sturtzimil", MID, 280, 130, blend(YELLOW, GONE, last * 0.85)); l.globalAlpha = last; placeSign(l, "Stürtz", MID, 720, 130, GIVEN); }, 40, 0.26, 0); write(g, "?", MID, 500, 190, { align: "center", color: LIT, weight: 600, alpha: two }); write(g, "wenn die Spur stimmt", MID, 890, 38, { align: "center", alpha: last }); }
}

// The hook: the map lies in the dark, and one state at its rim still shines.
const th = new Path2D(d3.geoPath(proj)(DATA.states.find((s: any) => s.name === "Thüringen").geometry)), test = sheet(8, 8), inTh = both.filter((i) => test.isPointInPath(th, at[i][0], at[i][1]));
function hook(g: Ctx, t: number) {
  night(g, 0.55); const a = seg(t, on("werkstatt-haken") + 0.3, on("werkstatt-haken") + 1.6);
  g.save(); g.globalAlpha = a; g.fillStyle = "#2c2a1a"; g.fill(th); g.restore(); shine(g, (l) => { l.globalAlpha = a; l.strokeStyle = "#e8d28a"; l.lineWidth = 2.5; l.stroke(th); for (const i of inTh) { l.fillStyle = kindOf(i).lamp; l.beginPath(); l.roundRect(at[i][0] - 4, at[i][1] - 2.6, 8, 5.2, 1); l.fill(); } }, 24, 0.6 * a, 0.5 * a);
  write(g, "Hat denn niemand", 88, 480, 84, { color: LIT, weight: 600, alpha: seg(t, on("werkstatt-haken"), on("werkstatt-haken") + 0.5) }); write(g, "Nein gesagt?", 88, 575, 84, { color: LIT, weight: 600, alpha: seg(t, spoken("werkstatt-haken", 1, "Nein") - 0.2, spoken("werkstatt-haken", 1, "Nein") + 0.3) });
}

const CASES: { from: number; draw: (g: Ctx, t: number) => void; words: string }[] = [
  { from: 0, draw: dobristroh, words: "Vorschläge und Gedicht nach Lietz. Schilder und Zettel gezeichnet." }, { from: on("werkstatt-bluno"), draw: bluno, words: "Schild gezeichnet." }, { from: on("werkstatt-luppa"), draw: luppa, words: "Nach dem Historischen Ortsverzeichnis von Sachsen. Schilder gezeichnet." }, { from: on("werkstatt-wiesa"), draw: wiesa, words: "Nach dem Historischen Ortsverzeichnis von Sachsen. Schild gezeichnet." },
  { from: on("werkstatt-gero"), draw: gero, words: "Schilder und Schwert gezeichnet." }, { from: on("werkstatt-nowawes"), draw: nowawes, words: "Schild, Häuser und Biber gezeichnet." }, { from: on("werkstatt-sturtzimil"), draw: stuertz, words: "Blatt und Schilder gezeichnet." }, { from: on("werkstatt-haken"), draw: hook, words: SOURCES },
];
const PASS = 1.1;
/** The light of a car passes from left to right; behind it stands the next sign. */
function passing(g: Ctx, x: number) { g.save(); g.globalCompositeOperation = "lighter"; const s = g.createLinearGradient(x - 420, 0, x + 300, 0); s.addColorStop(0, "rgba(255,244,214,0)"); s.addColorStop(0.55, "rgba(255,244,214,0.42)"); s.addColorStop(0.62, "rgba(255,250,235,0.6)"); s.addColorStop(1, "rgba(255,244,214,0)"); g.fillStyle = s; g.fillRect(x - 420, 0, 720, H); g.restore(); }
const works: Clip = { id: "szene-8", seconds: DATA.voice.seconds, make: () => (g, t) => {
  tones.apart = true; const n = CASES.findIndex((c, i) => t < (CASES[i + 1]?.from ?? 1e9) - 0.2), next = CASES[n + 1], a = next ? next.from - 0.2 - PASS : 1e9, k = clamp((t - a) / PASS);
  CASES[n].draw(g, t);
  if (k > 0) { const x = mix(-300, W + 420, k); g.save(); g.beginPath(); g.rect(0, 0, Math.max(0, x), H); g.clip(); next.draw(g, t); g.restore(); passing(g, x); }
  finish(g, k > 0.5 ? next.words : CASES[n].words);
  const fade = Math.max(1 - seg(t, 0, 0.8), seg(t, DATA.voice.seconds - 0.8, DATA.voice.seconds - 0.1)); if (fade) { g.fillStyle = `rgba(7,9,13,${fade})`; g.fillRect(0, 0, W, H); }
} };
export const SCENE8: Clip[] = [works];
