/** Episode 1, the stills of the storyboard (series/explainer/place-names/storyboard.md), as road signs at night. Look and helpers: names-night.ts. */
import { H, line, mix, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, border, both, idx, itz, luck, ow, places, proj, rivers, shape } from "./names.ts";
import { board, FACE, finish, heading, kindOf, lamps, night, ORANGE, PALE, placeSign, sheet, shine, SOURCES, tones, write, YELLOW } from "./names-night.ts";
declare const d3: any;
declare const DATA: any;

const OUT_ = { lamp: "#3a4350", plate: "#1c232d", ink: "#66758a" }, GREY = { lamp: "#8492a6", plate: "#5d6a7b", ink: "#0d1117" }, WHITE = "#ffffff", NEW = { lamp: "#d8dde4", plate: "#d8dde4", ink: "#14130c" }, PAPER = "#e9e1cf";
const paths: Record<string, Path2D> = Object.fromEntries(DATA.states.map((s: any) => [s.name, new Path2D(d3.geoPath(proj)(s.geometry))]));
const inState = (n: string) => { const s = DATA.states.find((q: any) => q.name === n); return (i: number) => d3.geoContains({ type: "Feature", geometry: s.geometry }, [places[i][1], places[i][2]]); };
const dark = (g: Ctx) => { g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); };
/** Up to scene 4 both endings are yellow; the still "04c" is the first with two colours. */
const still = (id: string, make: () => (g: Ctx) => void): Clip => ({ id, seconds: 1, make: () => { const f = make(); return (g) => { tones.apart = id >= "04c"; f(g); }; } });
const placeOf = (n: string, near?: P) => idx((p) => p[0] === n).sort((a, b) => (near ? Math.hypot(places[a][1] - near[0], places[a][2] - near[1]) - Math.hypot(places[b][1] - near[0], places[b][2] - near[1]) : places[b][3] - places[a][3]))[0];
const signAt = (l: Ctx, i: number, dx: number, dy: number, size: number, tone = kindOf(i)) => { l.fillStyle = tone.lamp; l.beginPath(); l.roundRect(at[i][0] - 8, at[i][1] - 5, 16, 10, 2); l.fill(); placeSign(l, places[i][0], at[i][0] + dx, at[i][1] + dy, size, tone); };
const post = (g: Ctx, x: number, y0: number, y1: number) => { g.fillStyle = "#2a323d"; g.fillRect(x - 9, y0, 18, y1 - y0); g.fillStyle = "#3b4655"; g.fillRect(x - 9, y0, 5, y1 - y0); };

/** Darkens the foot, and the left side if asked, so that words can stand on a map full of names. */
const shade = (g: Ctx, left = false) => { const f = g.createLinearGradient(0, 960, 0, H); f.addColorStop(0, "rgba(7,9,13,0)"); f.addColorStop(0.5, "rgba(7,9,13,.95)"); g.fillStyle = f; g.fillRect(0, 960, W, 120); if (left) { const q = g.createLinearGradient(0, 0, 820, 0); q.addColorStop(0, "#07090d"); q.addColorStop(0.65, "rgba(7,9,13,.94)"); q.addColorStop(1, "rgba(7,9,13,0)"); g.fillStyle = q; g.fillRect(0, 0, 820, H); } };
/** A close view: `c` in the middle of the right side, `z` times the scale of the country. Signs that would touch stay lamps. */
function closeUp(g: Ctx, c: P, z: number, o: { first?: string[]; size?: number; only?: (i: number) => boolean; dimNames?: boolean; left?: number; mid?: P; shift?: Record<string, P> } = {}) {
  const m = proj(c) as P, mid = o.mid ?? [1290, 540], left = o.left ?? 60, v = (p: P): P => [mid[0] + (p[0] - m[0]) * z, mid[1] + (p[1] - m[1]) * z], tr = v([0, 0]);
  const own = (i: number) => places[i][4] === 1 || places[i][4] === 2, pen = sheet(), first = o.first ?? [];
  dark(g); g.save(); g.translate(tr[0], tr[1]); g.scale(z, z); g.fillStyle = "#11161e"; g.fill(shape); g.clip(shape); g.strokeStyle = "#24435e"; g.lineWidth = 7 / z; g.lineJoin = "round"; g.stroke(rivers); g.restore();
  const inside = idx(() => true).filter((i) => { const p = v(at[i]); return p[0] > left && p[0] < W && p[1] > 0 && p[1] < H; }), rank = (i: number) => (first.includes(places[i][0]) ? first.length - first.indexOf(places[i][0]) : 0);
  const spot = (i: number): P => { const p = v(at[i]), d = o.shift?.[places[i][0]] ?? [0, 0]; return [p[0] + d[0], p[1] + d[1]]; };
  const taken: number[][] = [], named: number[] = [];
  for (const i of inside.sort((a, b) => rank(b) - rank(a) || Number(own(b)) - Number(own(a)) || places[b][3] - places[a][3] || a - b)) {
    if (/^(Samtgemeinde|Gut )/.test(places[i][0])) continue;
    const big = rank(i) > 0, s = big ? (o.size ?? 46) : own(i) ? 23 + places[i][3] * 3 : 20, p = spot(i); pen.font = `600 ${s}px ${FACE}`;
    const w = pen.measureText(places[i][0]).width + (own(i) || big ? s : 0), r = [p[0] - w / 2 - 6, p[1] - s * 0.85 - 4, p[0] + w / 2 + 6, p[1] + s * 0.85 + 4];
    if (r[0] < left || r[2] > W - 10 || taken.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) continue;
    taken.push(r); named.push(i);
  }
  g.save(); for (const i of inside) { if (own(i)) continue; const p = v(at[i]); g.globalAlpha = 0.5; g.fillStyle = "#7890a8"; g.fillRect(p[0] - 2, p[1] - 2, 4, 4); } g.restore();
  if (o.dimNames !== false) for (const i of named) if (!own(i) && !rank(i)) write(g, places[i][0], v(at[i])[0], v(at[i])[1] - 16, 20, { color: "#8492a6", align: "center", alpha: 0.8 });
  const lit = o.only ?? (() => true);
  shine(g, (l) => {
    for (const i of inside) { if (!own(i)) continue; const p = v(at[i]), q = lit(i) ? kindOf(i) : OUT_; l.fillStyle = q.lamp; l.beginPath(); l.roundRect(p[0] - 6, p[1] - 4, 12, 8, 1.5); l.fill(); }
    for (const i of [...named].reverse()) { if (!own(i) && !rank(i)) continue; const p = spot(i), big = rank(i) > 0; placeSign(l, places[i][0], p[0], p[1], big ? (o.size ?? 46) : 23 + places[i][3] * 3, lit(i) || big ? (own(i) ? kindOf(i) : NEW) : OUT_); }
  }, 26, 0.24, 0);
  return v;
}
/** A grid of small signs, the first `on` of them in `tone`, the rest dark. */
function signGrid(l: Ctx, x: number, y: number, n: number, on: number, cols: number, tone = YELLOW, w = 34, h = 20, gap = 9, rest = OUT_) {
  for (let i = 0; i < n; i++) { const a = i < on ? tone : rest; board(l, x + (i % cols) * (w + gap), y + Math.floor(i / cols) * (h + gap), w, h, a, 1.6); }
}

const b_letter = still("01a-brief", () => (g) => {
  night(g, 0.55);
  shine(g, (l) => lamps(l, both.filter((i) => luck[i] < 0.35), 99, 0, 0, 1, 0.35), 16, 0.15, 0.2);
  g.save(); g.translate(520, 500); g.rotate(-0.035); g.shadowColor = "#000"; g.shadowBlur = 60; g.fillStyle = PAPER; g.fillRect(-400, -470, 800, 900); g.shadowBlur = 0;
  const w = (s: string, y: number, o = {}) => { g.font = `${(o as any).b ? 700 : 400} ${(o as any).z ?? 30}px "Courier New", "Liberation Mono", monospace`; g.fillStyle = (o as any).c ?? "#2c2822"; g.fillText(s, -330, y); };
  w("Geheim", -400, { b: 1, z: 40, c: "#9c2f24" }); w("14. Juni 1937", -330);
  ["Aus nationalpolitischen Gründen ist", "es dringend erwünscht, daß [...] die", "bestehenden wendischen Namen [...]", "", "nach und nach verschwinden", "", "und durch rein deutsche Namen [...]", "ersetzt werden."].forEach((s, i) => { if (i === 4) { g.fillStyle = "#ffce00"; g.fillRect(-338, -230 + i * 52 - 34, 500, 48); } w(s, -230 + i * 52, i === 4 ? { b: 1 } : {}); });
  w("Emil Stürtz", 290, { b: 1, z: 44 }); w("Gauleiter und Oberpräsident", 335, { z: 24 }); w("der Provinz Brandenburg", 367, { z: 24 });
  g.restore(); finish(g, "Nachgesetzt nach dem Abdruck bei Lietz 2004, S. 51 bis 52. Kein Faksimile.");
});
const b_question = still("01b-frage", () => (g) => {
  dark(g); post(g, 960, 680, H);
  board(g, 470, 380, 980, 320, { lamp: "#1a1d17", plate: "#17190f", ink: "#34342a" }, 14);
  g.font = `600 250px ${FACE}`; g.textBaseline = "alphabetic"; const full = g.measureText("Bötzow").width, x = 960 - full / 2, stem = g.measureText("Bötz").width; g.fillStyle = "#34342a"; g.fillText("Bötz", x, 628);
  shine(g, (l) => { l.font = `600 250px ${FACE}`; l.fillStyle = "#ffce00"; l.fillText("ow", x + stem, 628); }, 60, 0.7, 0.5);
  finish(g, "");
});
const b_dust = still("02a-staub", () => (g) => {
  dark(g); g.fillStyle = "#11161e"; g.fill(shape); g.strokeStyle = "#2c3746"; g.stroke(shape); g.fillStyle = "#a9bdd2"; at.forEach(([x, y], i) => { g.globalAlpha = 0.35 + luck[i] * 0.5; g.fillRect(x - 0.7, y - 0.7, 1.4, 1.4); }); g.globalAlpha = 1;
  write(g, "Fast 90.000 Orte", 88, 470, 92, { color: WHITE, weight: 600 }); write(g, "Jeder Punkt ist eine Stadt, ein Dorf oder ein Weiler.", 88, 550, 34); finish(g);
});
const b_edge = still("02b-kante", () => (g) => {
  night(g); shine(g, (l) => { lamps(l, both, 99, 0, 0, 1.15); placeSign(l, "-ow", 88, 420, 84, YELLOW, { left: true }); placeSign(l, "-itz", 88, 580, 84, YELLOW, { left: true }); });
  line(g, border, "#07090d", 13); line(g, border, "#ffffff", 6, [20, 15]); write(g, "Gut 3.000 Schilder. Und eine Kante, die niemand gezeichnet hat.", 88, 720, 34); finish(g, SOURCES + " Die Kante ist gerechnet.");
});
const b_scales = still("02c-waage", () => {
  const beam = (g: Ctx, y: number, e: number, title: string, tone: string, big: string) => {
    const tilt = Math.max(-0.2, Math.min(0.2, (e - 50) / 45 * 0.2)), cx = 470, L = 270; write(g, title, 88, y - 190, 40, { color: WHITE, weight: 600 });
    g.save(); g.translate(cx, y - 60); g.strokeStyle = "#5d6a7b"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 170); g.moveTo(-70, 170); g.lineTo(70, 170); g.stroke(); g.strokeStyle = "#aebccd"; g.beginPath(); g.moveTo(-L * Math.cos(tilt), -L * Math.sin(tilt)); g.lineTo(L * Math.cos(tilt), L * Math.sin(tilt)); g.stroke(); g.restore();
    for (const s of [-1, 1]) { const x = cx + s * L * Math.cos(tilt), yy = y - 60 + s * L * Math.sin(tilt); g.strokeStyle = "#5d6a7b"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x - 80, yy + 80); g.moveTo(x, yy); g.lineTo(x + 80, yy + 80); g.stroke(); const n = Math.round(s > 0 ? e : 100 - e); g.fillStyle = tone; for (let i = 0; i < n; i++) { g.globalAlpha = 0.9; g.fillRect(x - 74 + (i % 17) * 9, yy + 72 - Math.floor(i / 17) * 8, 6, 5); } g.globalAlpha = 1; g.strokeStyle = "#aebccd"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 92, yy + 81); g.lineTo(x + 92, yy + 81); g.stroke(); write(g, s > 0 ? "Osten" : "Westen", x, yy + 112, 26, { align: "center" }); }
    write(g, big, 960, y - 190, 40, { color: tone, weight: 600, align: "right" });
  };
  return (g) => {
    night(g); shine(g, (l) => lamps(l, both, 99, 0, 0, 0.9, 0.7)); const ruler = d3.range(47, 55.3, 0.1).map((la: number) => proj([11, la])); line(g, ruler, "#ffffff", 3); write(g, "11° Ost", ruler[0][0], 1010, 26, { align: "center", color: WHITE });
    beam(g, 330, 48.2, "Alle Orte", "#a9bdd2", "48 von 100 im Osten"); beam(g, 760, 95.3, "-ow und -itz", "#ffce00", "95 von 100 im Osten"); finish(g);
  };
});
const b_strays = still("03a-ausreisser", () => (g) => {
  night(g); shine(g, (l) => lamps(l, both.filter((i) => places[i][1] >= 11), 99, 0, 0, 1, 0.22), 16, 0.1, 0.1); shine(g, (l) => { lamps(l, both.filter((i) => places[i][1] < 11), 99, 0, 0, 1.7); for (const [n, x, y] of [["Ihlow", 60, -34], ["Titz", 30, 40], ["Bitz", 70, 30], ["Schlitz", 60, 38]] as [string, number, number][]) signAt(l, placeOf(n, [7, 51]), x, y, 34); }, 20, 0.45);
  write(g, "144", 88, 470, 190, { color: WHITE, weight: 600 }); write(g, "leuchten auch auf der falschen Seite.", 88, 600, 36); finish(g);
});
const b_ihlow = still("03b-ihlow", () => (g) => {
  night(g); shine(g, (l) => lamps(l, both, 99, 0, 0, 1, 0.25), 16, 0.1, 0.1); const l3 = idx((p) => p[0] === "Ihlow"); shine(g, (l) => l3.forEach((i) => { const w = places[i][1] < 11; signAt(l, i, w ? 20 : i === l3.filter((q) => places[q][1] > 11)[0] ? -20 : 10, w ? -48 : places[i][2] > 52 ? -48 : 48, 44, w ? GREY : YELLOW); }), 26, 0.4);
  write(g, "Dreimal derselbe Name.", 88, 470, 60, { color: WHITE, weight: 600 }); write(g, "Zweimal mitten im Licht, einmal weit weg davon.", 88, 545, 34); write(g, "?", at[l3.find((i) => places[i][1] < 11)!][0] + 110, at[l3.find((i) => places[i][1] < 11)!][1] - 48, 70, { color: PALE, weight: 600 }); finish(g);
});
const b_turned = still("04a-boehlitz", () => (g) => {
  dark(g); post(g, 520, 560, H); post(g, 1400, 560, H); shine(g, (l) => placeSign(l, "Böhlitz", 520, 450, 150, YELLOW, { mark: 1 }), 40, 0.35, 0);
  g.fillStyle = "#8a93a0"; g.beginPath(); g.roundRect(1075, 270, 650, 360, 26); g.fill(); g.strokeStyle = "#5d6672"; g.lineWidth = 8; g.beginPath(); g.roundRect(1090, 285, 620, 330, 18); g.stroke(); for (const x of [1120, 1680]) for (const y of [315, 585]) { g.fillStyle = "#4b535e"; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  write(g, "1222: Buliz", 1400, 370, 62, { color: "#151a21", weight: 600, align: "center" }); write(g, "Bulici", 1400, 460, 84, { color: "#151a21", weight: 600, align: "center" }); write(g, "die Leute des Bula", 1400, 550, 48, { color: "#151a21", align: "center" });
  g.strokeStyle = PALE; g.lineWidth = 4; g.beginPath(); g.arc(960, 455, 70, 3.6, 5.8); g.stroke(); g.fillStyle = PALE; g.beginPath(); g.moveTo(1040, 440); g.lineTo(1004, 424); g.lineTo(1032, 398); g.fill(); finish(g, "Lesung von Bulici: Wenzel 2015, S. 398.");
});
/** A plain beaver from the side: body, head, ear, teeth, flat tail. */
function beaver(g: Ctx, x: number, y: number, s: number, c: string) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(-70, 30); g.bezierCurveTo(-75, -35, -10, -55, 35, -30); g.bezierCurveTo(45, -52, 85, -48, 92, -18); g.bezierCurveTo(98, -2, 80, 10, 62, 8); g.bezierCurveTo(60, 25, 50, 32, 40, 34); g.lineTo(-70, 34); g.fill(); g.beginPath(); g.arc(52, -40, 8, 0, 7); g.fill();
  g.save(); g.translate(-100, 32); g.rotate(-0.12); g.beginPath(); g.ellipse(0, 0, 48, 13, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = "#ffffff"; g.fillRect(82, 5, 7, 11); g.fillStyle = "#07090d"; g.beginPath(); g.arc(74, -22, 4, 0, 7); g.fill(); g.strokeStyle = "#07090d"; g.lineWidth = 2; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(-100 + i * 16 - 8, 25); g.lineTo(-100 + i * 16 + 8, 41); g.stroke(); } g.restore();
}
const folk = (g: Ctx, x: number, y: number, s: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y - 62 * s, 15 * s, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 21 * s, y - 43 * s, 42 * s, 62 * s, [20 * s, 20 * s, 4, 4]); g.fill(); };
const b_riddle = still("04b-bobritz", () => (g) => {
  dark(g); post(g, 960, 330, H); shine(g, (l) => placeSign(l, "Bobritz", 960, 240, 120, { lamp: "#a88a14", plate: "#a88a14", ink: "#14130c" }, { mark: 1 }), 40, 0.25, 0);
  g.strokeStyle = "#24435e"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(170, 800); g.bezierCurveTo(330, 760, 480, 850, 740, 800); g.stroke(); beaver(g, 480, 700, 2, PALE); [[1270, 1], [1370, 1.35], [1475, 1], [1570, 0.85]].forEach(([x, s], i) => folk(g, x, 790, s * 1.35, i === 1 ? "#ffce00" : PALE));
  write(g, "Ein Platz voller Biber?", 460, 910, 48, { color: WHITE, weight: 600, align: "center" }); write(g, "Oder die Leute des Bobr?", 1430, 910, 48, { color: WHITE, weight: 600, align: "center" }); finish(g, "Beide Deutungen: Wenzel 2015, S. 397. Entschieden ist es nicht.");
});
const b_colours = still("04c-farben", () => (g) => {
  night(g); shine(g, (l) => { lamps(l, both, 99, 0, 0, 1.15); placeSign(l, "-ow", 88, 420, 84, YELLOW, { left: true }); placeSign(l, "-itz", 88, 600, 84, ORANGE, { left: true }); });
  write(g, "91 von 100 nördlich von 52° Nord", 330, 420, 36); write(g, "69 von 100 südlich davon", 330, 600, 36); line(g, d3.range(5.9, 15.05, 0.1).map((lo: number) => proj([lo, 52])), "#ffffff", 2, [10, 10]); finish(g);
});
const b_rivers2 = still("05a-fluesse", () => (g) => {
  night(g); g.save(); g.clip(shape); g.strokeStyle = "#4b9be0"; g.lineWidth = 6; g.lineJoin = g.lineCap = "round"; g.stroke(rivers); g.restore(); shine(g, (l) => lamps(l, both, 99, 0, 0, 1, 0.75)); line(g, border, "#07090d", 13); line(g, border, "#ffffff", 6, [20, 15]);
  for (const [s, x, y] of [["Elbe", 1440, 330], ["Saale", 1545, 668]] as [string, number, number][]) { g.font = `600 34px ${FACE}`; g.strokeStyle = "#07090d"; g.lineWidth = 9; g.lineJoin = "round"; g.strokeText(s, x, y + 11); write(g, s, x, y, 34, { color: "#8cc4f5", weight: 600 }); }
  write(g, "Seit etwa dem 8. Jahrhundert", 88, 430, 40); write(g, "Elbe-Saale-Linie", 88, 510, 88, { color: WHITE, weight: 600 }); write(g, "Westen: germanisch   ·   Osten: slawisch", 88, 595, 38, { color: "#8cc4f5" }); finish(g, SOURCES + " Die Kante ist gerechnet.");
});
const b_seam = still("05b-saum", () => (g) => { closeUp(g, [11.15, 52.97], 13, { mid: [960, 540] }); shade(g); finish(g, SOURCES); });
const b_layers = still("06-schichten", () => {
  const f = (re: RegExp) => idx((p) => re.test(p[0])), set: [string, string, number[]][] = [["-ingen, -ing", "#5bc0ff", f(/(ingen|ing)$/)], ["-rode, -rath, -rade", "#63d68b", f(/(rode|rath|rade)$/)], ["-by", "#ff6fa8", f(/by$/)]];
  return (g) => {
    night(g); shine(g, (l) => { for (const [, c, list] of set) { l.fillStyle = c; for (const i of list) l.fillRect(at[i][0] - (list.length < 100 ? 3.2 : 1.9), at[i][1] - (list.length < 100 ? 2.4 : 1.5), list.length < 100 ? 6.4 : 3.8, list.length < 100 ? 4.8 : 3); } lamps(l, both, 99, 0, 0, 0.8, 0.8); });
    shine(g, (l) => { set.forEach(([n, c], i) => placeSign(l, n, 88, 330 + i * 125, 60, { lamp: c, plate: c, ink: "#10141a" }, { left: true })); placeSign(l, "-ow", 88, 705, 60, YELLOW, { left: true }); placeSign(l, "-itz", 260, 705, 60, ORANGE, { left: true }); }, 26, 0.2, 0); write(g, "Ein Land aus Schichten", 88, 210, 70, { color: WHITE, weight: 600 }); finish(g);
  };
});
const b_claim = still("07a-boden", () => (g) => {
  dark(g); g.save(); g.fillStyle = PAPER; g.beginPath(); g.moveTo(250, 180); g.lineTo(1690, 150); g.lineTo(1670, 760); g.lineTo(270, 790); g.fill(); g.restore();
  g.fillStyle = "#2c2822"; g.font = `700 120px "Liberation Serif", serif`; g.textAlign = "center"; g.fillText("„urgermanischer", 950, 380); g.fillText("Boden“", 900, 520); g.textAlign = "left"; post(g, 1240, 820, H);
  shine(g, (l) => placeSign(l, "Bötzow", 1240, 740, 110, YELLOW, { mark: 1 }), 50, 0.6, 0.1); finish(g, "Die Worte: Lietz 2004, S. 47. Das Plakat ist gezeichnet, kein Dokument.");
});
const b_count146 = still("07b-146", () => (g) => {
  dark(g); write(g, "146 Orte auf dem Gebiet der späteren DDR", 88, 130, 62, { color: WHITE, weight: 600 }); const rows: [string, number][] = [["Sachsen", 79], ["Brandenburg", 54], ["Mecklenburg-Vorpommern", 9], ["Sachsen-Anhalt", 4], ["Thüringen", 0]];
  shine(g, (l) => { let y = 255; for (const [, n] of rows) { signGrid(l, 560, y, n, n, 27, NEW, 36, 22, 9); y += Math.max(1, Math.ceil(n / 27)) * 31 + 75; } }, 20, 0.35, 0.2); let y = 255; for (const [s, n] of rows) { write(g, s, 500, y + 12, 38, { align: "right" }); if (!n) write(g, "0", 560, y + 12, 60, { color: WHITE, weight: 600 }); y += Math.max(1, Math.ceil(n / 27)) * 31 + 75; }
  finish(g, "Gezählt von Lietz 2004, S. 49, in den Ländergrenzen vor 1952. Das Historische Ortsverzeichnis von Sachsen nennt rund 100 in heutigen Grenzen.");
});
const b_flap = still("08a-tafel", () => (g) => {
  dark(g); shine(g, (l) => placeSign(l, "Dobristroh", 960, 220, 90, OUT_), 10, 0.1, 0); const list = ["HIRSCHFELD", "HIRSCHGRUBE", "BRAUNHEIDE", "BRAUNFELDE", "FREIENHUFEN"];
  list.forEach((s, r) => { const hot = r === 4, y = 390 + r * 112, x0 = 960 - 5.5 * 92; for (let i = 0; i < 11; i++) { g.fillStyle = hot ? "#e4e8ee" : "#171d26"; g.beginPath(); g.roundRect(x0 + i * 92 + 4, y, 84, 96, 8); g.fill(); g.fillStyle = hot ? "#8a93a0" : "#07090d"; g.fillRect(x0 + i * 92 + 4, y + 47, 84, 3); if (s[i]) write(g, s[i], x0 + i * 92 + 46, y + 48, 74, { color: hot ? "#14130c" : "#7b8a9d", weight: 600, align: "center" }); } }); finish(g, "Die Vorschläge vom Herbst 1937: Lietz 2004, S. 57.");
});
const b_peel = still("08b-biber", () => (g) => {
  dark(g); shine(g, (l) => placeSign(l, "Babelsberg", 960, 500, 170, NEW), 40, 0.3, 0);
  g.fillStyle = "#07090d"; g.beginPath(); g.moveTo(1440, 340); g.lineTo(1440, 680); g.lineTo(1040, 680); g.closePath(); g.fill(); beaver(g, 1290, 600, 1.25, "#ffb27a"); g.fillStyle = "#aab2bd"; g.beginPath(); g.moveTo(1440, 340); g.lineTo(1040, 680); g.lineTo(1130, 410); g.closePath(); g.globalAlpha = 0.96; g.fill(); g.globalAlpha = 1;
  write(g, "„so viel wie Biberberg“", 960, 800, 60, { color: WHITE, weight: 600, align: "center" }); finish(g, "Lietz 2004, S. 59.");
});
const b_longer = still("08c-stuertz", () => (g) => {
  dark(g); g.save(); g.translate(960, 500); g.rotate(-0.02); g.fillStyle = PAPER; g.fillRect(-720, -210, 1440, 420); g.font = `700 150px "Courier New", "Liberation Mono", monospace`; g.textAlign = "left"; const w = g.measureText("Emil Sturtzimil").width, x = -w / 2; g.fillStyle = "#2c2822"; g.fillText("Emil Sturtz", x, 40); g.globalAlpha = 0.5; g.fillStyle = "#9c2f24"; g.fillText("imil", x + g.measureText("Emil Sturtz").width, 40); g.restore();
  write(g, "Er soll früher so geheißen haben.", 960, 800, 50, { color: WHITE, weight: 600, align: "center" }); finish(g, "Einzige Spur: Klee 2003, berichtet bei Lietz 2004, S. 51.");
});
const b_thuringia = still("09a-thueringen", () => { const inside = inState("Thüringen"), th = both.filter(inside); return (g) => {
  night(g, 0.6); g.save(); g.fillStyle = "#1d2836"; g.fill(paths["Thüringen"]); g.strokeStyle = "#ffce00"; g.lineWidth = 3; g.stroke(paths["Thüringen"]); g.restore(); shine(g, (l) => { lamps(l, both, 99, 0, 0, 1, 0.12); lamps(l, th, 99, 0, 0, 1.5); }, 22, 0.6);
  write(g, "Kein einziger.", 88, 470, 110, { color: WHITE, weight: 600 }); write(g, "In Thüringen wird aus ideologischen Gründen kein Ort umbenannt.", 88, 570, 34); finish(g, SOURCES + " Thüringen in heutigen Grenzen. Lietz 2004, S. 55."); }; });
const b_days = still("09b-guentersmark", () => (g) => {
  dark(g); shine(g, (l) => { placeSign(l, "Güntheritz", 400, 330, 76, OUT_); placeSign(l, "Rackwitz", 400, 500, 76, OUT_); placeSign(l, "Güntersmark", 960, 415, 84, NEW); placeSign(l, "Güntheritz", 1530, 330, 76, ORANGE, { mark: 1 }); placeSign(l, "Rackwitz", 1530, 500, 76, ORANGE, { mark: 1 }); }, 30, 0.35, 0);
  for (let i = 0; i < 39; i++) { g.fillStyle = "#d8dde4"; g.globalAlpha = 0.35 + (0.6 * i) / 39; g.fillRect(400 + i * 29, 690, 22, 60); } g.globalAlpha = 1; write(g, "1. April 1939", 400, 800, 34); write(g, "10. Mai 1939", 1528, 800, 34, { align: "right" }); write(g, "39 Tage", 960, 640, 60, { color: WHITE, weight: 600, align: "center" }); finish(g, "Lietz 2004, S. 55, 60 und 75.");
});
const b_back = still("10a-zurueck", () => (g) => {
  dark(g); write(g, "Wer bekommt seinen Namen zurück?", 88, 130, 66, { color: WHITE, weight: 600 }); shine(g, (l) => { signGrid(l, 88, 330, 79, 62, 13, YELLOW, 50, 30, 11, NEW); signGrid(l, 1050, 330, 54, 14, 13, YELLOW, 50, 30, 11, NEW); }, 22, 0.35, 0.2);
  write(g, "Sachsen", 88, 270, 50, { weight: 600 }); write(g, "Brandenburg", 1050, 270, 50, { weight: 600 }); write(g, "62 von 79", 88, 720, 96, { color: "#ffce00", weight: 600 }); write(g, "14 von 54", 1050, 720, 96, { color: "#ffce00", weight: 600 }); finish(g, "Lietz 2004, S. 49, in den Ländergrenzen vor 1952.");
});
const b_marx = still("10b-karl-marx-stadt", () => (g) => {
  night(g, 0.8); const c = placeOf("Chemnitz"); shine(g, (l) => lamps(l, both.filter((i) => i !== c), 99, 0, 0, 1, 0.45), 16, 0.3, 0.3); shine(g, (l) => { l.fillStyle = "#d8dde4"; l.beginPath(); l.roundRect(at[c][0] - 9, at[c][1] - 6, 18, 12, 2); l.fill(); placeSign(l, "Karl-Marx-Stadt", 480, 560, 96, NEW); placeSign(l, "Chemnitz", 480, 380, 96, OUT_); }, 26, 0.25, 0);
  line(g, [[870, 560], [1180, 560], [at[c][0] - 14, at[c][1]]], PALE, 2); write(g, "10. Mai 1953", 120, 240, 46, { color: WHITE, weight: 600 }); finish(g);
});
const b_fence = still("11a-zaun", () => (g) => {
  const v = closeUp(g, [11.19, 53.15], 34, { first: ["Rüterberg"], size: 60, dimNames: true, mid: [1160, 540], only: () => false }), p = v(proj([11.19, 53.15]) as P); g.save(); g.strokeStyle = "#cfd6df"; g.lineWidth = 3; const R = 215;
  g.beginPath(); g.ellipse(p[0], p[1], R, R * 0.62, 0, 0.12, Math.PI * 2 - 0.12); g.stroke(); g.beginPath(); g.ellipse(p[0], p[1] - 16, R, R * 0.62, 0, 0.12, Math.PI * 2 - 0.12); g.stroke(); for (let a = 0.14; a < 6.16; a += 0.13) { const x = p[0] + R * Math.cos(a), y = p[1] + R * 0.62 * Math.sin(a); g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y - 26); g.stroke(); } g.restore();
  shade(g, true); write(g, "23 Uhr", 88, 470, 120, { color: WHITE, weight: 600 }); write(g, "Das Tor ist zu.", 88, 570, 40); finish(g, SOURCES + " Der Zaun ist ein Zeichen, nicht sein Verlauf.");
});
const b_republic = still("11b-dorfrepublik", () => (g) => {
  dark(g); post(g, 760, 600, H); post(g, 1160, 600, H); shine(g, (l) => { board(l, 480, 270, 960, 360, NEW, 14); l.fillStyle = NEW.ink; l.textAlign = "center"; l.font = `600 170px ${FACE}`; l.fillText("Rüterberg", 960, 470); l.font = `600 66px ${FACE}`; l.fillText("Dorfrepublik 1967–1989", 960, 570); }, 50, 0.4, 0.1); finish(g, "Schild gezeichnet, nicht nach einem Foto.");
});
const b_rest = still("12a-65-bleiben", () => (g) => {
  dark(g); write(g, "146 umbenannt. 65 heißen noch so.", 88, 130, 66, { color: WHITE, weight: 600 }); shine(g, (l) => signGrid(l, 88, 240, 146, 81, 24, YELLOW, 58, 38, 14, NEW), 22, 0.35, 0.2);
  write(g, "81 alter Name zurück", 88, 720, 60, { color: "#ffce00", weight: 600 }); write(g, "65 neuer Name geblieben", 960, 720, 60, { color: "#d8dde4", weight: 600 }); finish(g, "Lietz 2004, S. 49 und 50. Stand 2004, danach nicht geprüft.");
});
const b_three = still("12b-drei-namen", () => (g) => { closeUp(g, [13.0, 52.56], 30, { first: ["Bötzow", "Kartzow", "Buchow-Karpzow"], size: 62, mid: [960, 540], shift: { "Buchow-Karpzow": [-190, -70], Kartzow: [120, 40] } }); shade(g); finish(g, SOURCES); });
const b_end = still("12c-ende", () => (g) => { closeUp(g, [11.35, 51.6], 11, { mid: [960, 540] }); g.fillStyle = "rgba(7,9,13,.55)"; g.fillRect(0, 0, W, H); shine(g, (l) => placeSign(l, "Wie endet dein Ort?", 960, 540, 130, YELLOW), 50, 0.5, 0.1); shade(g); finish(g, SOURCES); });

export const BOARD: Clip[] = [b_letter, b_question, b_dust, b_edge, b_scales, b_strays, b_ihlow, b_turned, b_riddle, b_colours, b_rivers2, b_seam, b_layers, b_claim, b_count146, b_flap, b_peel, b_longer, b_thuringia, b_days, b_back, b_marx, b_fence, b_republic, b_rest, b_three, b_end];
