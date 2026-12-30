/** Scene 3 of the place names film, "Die Falschen": we attack our own map. Which signs shine on the wrong side? */
import { clamp, de, ease, H, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, border, both, idx, luck, places, proj } from "./names.ts";
import { FACE, night, PALE, placeSign, shine, SOURCES, write, YELLOW } from "./names-night.ts";
import { off, on, span, spoken } from "./spoken.ts";
import { blend, dying, edgeLine, GONE, INK, glows, LIT, marker, MID, one, paper, plate, road, scene, tag, TYPE, typed, wide, words } from "./parts.ts";
declare const d3: any;

const i3 = "falsche-im-westen", n3 = "falsche-namen", g3 = "falsche-geirrt", h3 = "falsche-ihlow", o3 = "falsche-ihlow-offen", u3 = "falsche-unecht", a3 = "falsche-au", s3 = "falsche-spur", b3 = "falsche-stuertz", f3 = "falsche-frage";
const astray = both.filter((i) => places[i][1] <= 11).sort((a, b) => luck[a] - luck[b]), home = both.filter((i) => places[i][1] > 11);
const FOUR: [string, number, number][] = [["Titz", 20, 46], ["Bitz", 60, 40], ["Schlitz", 60, 40], ["Ihlow", 70, -40]], four = FOUR.map(([n, dx, dy]) => ({ n, dx, dy, i: one(n, [7, 51]) }));
const ihlow = idx((p) => p[0] === "Ihlow"), lone = ihlow.find((i) => places[i][1] < 11)!, pair = ihlow.filter((i) => i !== lone).sort((a, b) => at[a][1] - at[b][1]);
function strays(g: Ctx, t: number) {
  night(g); const dim = 1 - 0.8 * seg(t, spoken(i3, 2, "Auch"), spoken(i3, 2, "Auch") + 0.8), from = spoken(i3, 2, "leuchtet"), to = spoken(i3, 2, "144") + 0.5, born = (r: number) => from + ((to - from) * r) / astray.length, near = seg(t, on(h3) - 0.4, on(h3) + 0.6), pale = clamp((t - on(u3, 2)) / 5);
  const ask = span(t, on(g3), on(h3) - 0.4, 0.3, 0.4), blink = ask ? 0.55 + 0.45 * Math.sin(t * 9) : 1;
  shine(g, (l) => glows(l, home, () => dim), 16, 0.5 * dim, 0.45 * dim); shine(g, (l) => { const rank = new Map(astray.map((i, r) => [i, r])); glows(l, astray, (i) => { const k = clamp((t - born(rank.get(i)!)) / 0.3); return k * (1 - 0.75 * near) * (1 - 0.6 * clamp(pale * 1.6 - luck[i] * 0.6)); }, 1.8); }, 20, 0.45, 0.3);
  if (ask || t < on(g3)) edgeLine(g, border.map((p, k) => [p[0] + ask * 9 * Math.sin(k * 0.9 + t * 8), p[1]] as P), 1, (1 - near) * (0.35 + 0.4 * ask));
  shine(g, (l) => { for (const q of four) { const s = spoken(n3, 2, q.n), a = seg(t, s, s + 0.3) * (q.i === lone ? 1 - near : 1 - near); if (!a) continue; l.globalAlpha = a; l.fillStyle = YELLOW.lamp; l.beginPath(); l.roundRect(at[q.i][0] - 8, at[q.i][1] - 5, 16, 10, 2); l.fill(); l.globalAlpha = 1; placeSign(l, q.n, at[q.i][0] + q.dx, at[q.i][1] + q.dy, 40, YELLOW, { alpha: a * blink }); } }, 24, 0.35, 0);
  // Three signs with one name
  const three = seg(t, spoken(h3, 2, "dreimal"), spoken(h3, 2, "dreimal") + 0.5) * (1 - seg(t, on(u3) - 0.3, on(u3) + 0.4)); if (three) { const west = seg(t, spoken(h3, 2, "Niedersachsen") - 0.3, spoken(h3, 2, "Niedersachsen") + 0.2), east = seg(t, spoken(h3, 2, "Brandenburg") - 0.5, spoken(h3, 2, "Brandenburg")), grey = seg(t, on(o3, 2), on(o3, 2) + 0.8);
    shine(g, (l) => { [lone, ...pair].forEach((i, r) => { const k = r ? east : west, y = at[i][1] + [-62, -64, 62][r], x = at[i][0] + [30, -30, 20][r]; l.globalAlpha = three; l.fillStyle = r ? YELLOW.lamp : d3.interpolateRgb(YELLOW.lamp, "#8492a6")(grey); l.beginPath(); l.roundRect(at[i][0] - 9, at[i][1] - 6, 18, 12, 2); l.fill(); l.globalAlpha = 1; placeSign(l, "Ihlow", x, y, mix(34, 56, k), r ? YELLOW : blend(YELLOW, { lamp: "#8492a6", plate: "#5d6a7b", ink: "#0d1117" }, grey), { alpha: three }); }); }, 26, 0.35, 0);
    tag(g, "?", at[lone][0] + 135, at[lone][1] - 62, 90, { color: PALE, weight: 600, alpha: grey * three }); }
  const count = astray.filter((_, r) => t > born(r)).length, c = span(t, from, on(g3) - 0.2, 0.3, 0.4); write(g, de(count), 88, 470, 190, { color: "#ffce00", weight: 600, alpha: c }); write(g, "leuchten auf der falschen Seite.", 88, 600, 38, { alpha: c });
  words(g, 500, "Haben wir uns geirrt?", [], ask); words(g, 470, "Dreimal derselbe Name.", ["Zweimal mitten im Licht,", "einmal weit weg davon."], span(t, spoken(h3, 2, "dreimal"), on(o3, 2) - 0.2)); words(g, 470, "Wissen wir nicht.", ["Woher das Ihlow im Westen seinen", "Namen hat, bleibt offen."], span(t, on(o3, 2), on(u3) - 0.3));
  words(g, 470, "Bekannte Ausreißer", ["Sie gelten der Forschung als unecht."], seg(t, on(u3) + 0.3, on(u3) + 0.9));
}
/** One pair of letters behind two ways of having come about. */
function twins(g: Ctx, t: number) {
  road(g, [[560, 480], [1360, 480]]); const s = 200, turn = clamp((t - spoken(a3, 2, "entstanden") + 0.4) / 0.9), face = turn > 0.5, c = Math.abs(Math.cos(turn * Math.PI)), same = seg(t, on(a3, 3), on(a3, 3) + 0.5), other = seg(t, spoken(a3, 3, "Herkunft") - 0.2, spoken(a3, 3, "Herkunft") + 0.4), w = wide("-ow", s) + s, right = seg(t, spoken(a3, 2, "auch") - 0.4, spoken(a3, 2, "auch") + 0.1);
  shine(g, (l) => { plate(l, "-ow", 560, 400, w, s, YELLOW); if (right) { l.save(); l.globalAlpha = right; l.translate(1360, 400); l.scale(Math.max(0.02, c), 1); plate(l, face ? "-ow" : "-au", 0, 0, w, s, blend(YELLOW, { lamp: "#a39a70", plate: "#a39a70", ink: "#14130c" }, 1)); l.restore(); } }, 40, 0.3, 0);
  write(g, "=", MID, 400, 170, { align: "center", color: LIT, weight: 600, alpha: same * (1 - other) }); write(g, "≠", MID, 400, 170, { align: "center", color: LIT, weight: 600, alpha: other });
  tag(g, "slawisch", 560, 640, 52, { align: "center", color: PALE, alpha: other }); tag(g, "deutsch", 1360, 640, 52, { align: "center", color: PALE, alpha: other });
}
// Shoe prints: one, then thousands in tracks, nearly all heading east.
const TRACKS = d3.range(38).map((i: number) => { const r = (k: number) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 24634.6) % 1, y = (i + r(1) * 0.6) / 38; return { x: r(2) * W, y: 320 + y ** 1.5 * 690, z: 0.22 + y ** 1.5 * 0.95, wrong: i % 20 === 7, at: r(3) }; });
function foot(l: Ctx, x: number, y: number, z: number, dir: number, a: number, left: boolean) { l.save(); l.translate(x, y); l.scale(z * dir, z * (left ? 0.75 : -0.75)); l.globalAlpha *= a; l.beginPath(); l.moveTo(-8, -10); l.bezierCurveTo(10, -16, 26, -24, 44, -17); l.bezierCurveTo(58, -11, 58, 9, 44, 14); l.bezierCurveTo(26, 19, 10, 12, -8, 10); l.closePath(); l.fill(); l.beginPath(); l.roundRect(-40, -11, 24, 22, [11, 3, 3, 11]); l.fill(); l.restore(); }
function steps(g: Ctx, t: number) {
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); const single = seg(t, on(s3) + 0.3, on(s3) + 1), all = clamp((t - spoken(s3, 2, "Tausende") + 0.2) / 2.2);
  shine(g, (l) => { l.fillStyle = "#ffce00"; foot(l, 860, 640, mix(3.4, 1.17, ease(all)), 1, single, true); if (all) for (const q of TRACKS) { const k = clamp((all * 1.4 - q.at) / 0.4); if (!k) continue; const gap = 105 * q.z, walk = (t - spoken(s3, 2, "Tausende")) * 1.6; for (let n = 0; n < W / gap + 2; n++) { const x = q.wrong ? W + 40 - n * gap : n * gap - 60, new_ = clamp((k * (W / gap + 3) + walk - n) / 2); if (new_) foot(l, x + (q.x % gap), q.y + (n % 2 ? 15 : -15) * q.z, q.z * 0.62, q.wrong ? -1 : 1, new_ * (0.3 + q.z * 0.5), n % 2 === 0); } } }, 20, 0.35, 0.1);
  write(g, "Eine Endung ist kein Beweis.", MID, 140, 76, { align: "center", color: LIT, weight: 600, alpha: span(t, spoken(s3, 1, "Eine"), on(s3, 2) + 0.2, 0.4, 0.4) }); write(g, "Sie ist eine Spur.", MID, 235, 60, { align: "center", color: "#ffce00", weight: 600, alpha: span(t, spoken(s3, 1, "sie ist"), on(s3, 2) + 0.2, 0.4, 0.4) });
  tag(g, "Tausende zeigen nach Osten.", MID, 150, 76, { align: "center", color: LIT, weight: 600, alpha: seg(t, spoken(s3, 2, "alle"), spoken(s3, 2, "alle") + 0.5) });
}
function office(g: Ctx, t: number) {
  night(g); const c = proj([13.4, 52.5]) as P, k = seg(t, on(b3) + 0.6, on(b3) + 2.4), end = seg(t, on(f3) - 0.3, on(f3) + 0.7), off_ = seg(t, on(f3), on(f3) + 1.2);
  shine(g, (l) => glows(l, both, (i) => { const d = Math.hypot(at[i][0] - c[0], at[i][1] - c[1]); return (1 - 0.92 * clamp(k * 2.2 - d / 150)) * (1 - off_); }), 16, 0.5 * (1 - off_), 0.45 * (1 - off_)); if (off_) { g.fillStyle = `rgba(7,9,13,${off_ * 0.85})`; g.fillRect(0, 0, W, H); }
  paper(g, 480, 450, 720, 240, -0.03, k * (1 - end), (q) => { marker(q, -300, -60, 610, 100, clamp((t - spoken(b3, 1, "Emil")) / 0.6)); typed(q, "Emil Stürtz", -290, 20, 86, 1, INK, true); });
  paper(g, 520, 690, 760, 150, 0.015, seg(t, spoken(b3, 2, "Verzeichnis") - 0.3, spoken(b3, 2, "Verzeichnis") + 0.3) * (1 - end), (q) => { typed(q, "Verzeichnis: ", -340, 16, 42); typed(q, "„erschöpfend“", 0, 16, 42, (t - spoken(b3, 2, "„ersch")) / 0.8, "#9c2f24", true); });
  if (end) { const hot = seg(t, spoken(f3, 2, "zwei") - 0.3, spoken(f3, 2, "zwei") + 0.4); shine(g, (l) => { l.globalAlpha = end; placeSign(l, "-ow", 660, 470, mix(190, 215, hot), YELLOW); l.globalAlpha = end; placeSign(l, "-itz", 1270, 470, mix(190, 215, hot), YELLOW); }, 50, 0.35 + 0.35 * hot, 0); write(g, "Was steht da, das er nicht lesen will?", MID, 760, 60, { align: "center", color: LIT, weight: 600, alpha: end * (1 - hot) }); write(g, "Was ist daran so gefährlich?", MID, 760, 60, { align: "center", color: LIT, weight: 600, alpha: hot }); }
}
export const SCENE3: Clip[] = [scene("szene-3", [
  { from: 0, draw: strays, words: SOURCES + " Die Kante ist gerechnet." }, { from: on(a3), draw: twins, words: "Schilder gezeichnet." }, { from: on(s3), draw: steps, cut: "dark", words: "Spuren gezeichnet." }, { from: on(b3), draw: office, cut: "dark", words: SOURCES + " Papier gezeichnet, Worte nach Lietz 2004, S. 51 und 52." },
], false)];
