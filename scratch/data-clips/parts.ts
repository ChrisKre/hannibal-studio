/** What the scenes of the place names film share: the road at night, signs, brushes, papers, figures, a zoom down to the villages, and the cut from one picture to the next. */
import { clamp, ease, H, line, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { at, both, idx, luck, places, proj, rivers, shape } from "./names.ts";
import { board, FACE, finish, kindOf, night, PALE, placeSign, sheet, shine, SOURCES, tones, write, YELLOW } from "./names-night.ts";
declare const d3: any;
declare const DATA: any;

export type Look = typeof YELLOW;
export const GONE: Look = { lamp: "#3a4350", plate: "#1c232d", ink: "#66758a" }, GIVEN: Look = { lamp: "#d8dde4", plate: "#d8dde4", ink: "#14130c" }, SHEET = "#e9e1cf", INK = "#2c2822", LIT = "#ffffff", MID = W / 2;
export const blend = (a: Look, b: Look, k: number): Look => ({ lamp: d3.interpolateRgb(a.lamp, b.lamp)(k), plate: d3.interpolateRgb(a.plate, b.plate)(k), ink: d3.interpolateRgb(a.ink, b.ink)(k) });
export const wide = (s: string, size: number, pen = sheet(8, 8)) => { pen.font = `600 ${size}px ${FACE}`; return pen.measureText(s).width; };
/** A lamp that dies: 1, a few flickers, 0. */
export const dying = (t: number, a: number) => (t < a ? 0 : t > a + 0.7 ? 1 : [0.7, 0.1, 0.8, 0.3, 0.9, 0.5, 1][Math.floor((t - a) * 10)]);

/** A sign whose plate keeps its size, whatever is written on it. */
export function plate(l: Ctx, s: string, cx: number, cy: number, w: number, size: number, tone: Look, o: { left?: boolean; screws?: number[] } = {}) {
  const h = size * 1.55; board(l, cx - w / 2, cy - h / 2, w, h, tone, size * 0.075);
  l.font = `600 ${size}px ${FACE}`; l.textBaseline = "alphabetic"; l.textAlign = o.left ? "left" : "center"; l.fillStyle = tone.ink; l.fillText(s, o.left ? cx - w / 2 + size * 0.475 : cx, cy + size * 0.34);
}
export function pole(g: Ctx, x: number, top: number) { g.fillStyle = "#2a323d"; g.fillRect(x - 10, top, 20, 930 - top); g.fillStyle = "#46536a"; g.fillRect(x - 10, top, 5, 930 - top); }
/** The verge of a country road at night, with its two reflector posts. */
export function road(g: Ctx, poles: [number, number][]) {
  g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); const s = g.createLinearGradient(0, 560, 0, 930); s.addColorStop(0, "rgba(28,38,54,0)"); s.addColorStop(1, "rgba(28,38,54,0.75)"); g.fillStyle = s; g.fillRect(0, 560, W, 370);
  g.fillStyle = "#0c1118"; g.beginPath(); g.moveTo(0, 930); for (let x = 0; x <= W; x += 24) g.lineTo(x, 838 - 26 * Math.sin(x / 170) - 18 * Math.sin(x / 61 + 1) - 9 * Math.sin(x / 17)); g.lineTo(W, 930); g.fill();
  for (const [x, top] of poles) pole(g, x, top);
  g.fillStyle = "#10161c"; g.fillRect(0, 926, W, 154); g.strokeStyle = "#1c2720"; g.lineWidth = 3; g.beginPath(); for (let x = 4; x < W; x += 11) { const k = Math.sin(x * 12.9) * 0.5 + 0.5; g.moveTo(x, 930); g.lineTo(x + 5 * (k - 0.5), 918 - 14 * k); } g.stroke();
  for (const x of [150, 1770]) { g.fillStyle = "#59636f"; g.beginPath(); g.moveTo(x - 13, 935); g.lineTo(x - 11, 806); g.lineTo(x + 11, 796); g.lineTo(x + 13, 935); g.fill(); g.fillStyle = "#242c36"; g.fillRect(x - 12, 822, 24, 34); g.fillStyle = "#d8dde4"; g.fillRect(x - 5, 828, 10, 22); }
}
/** Strokes of a wide brush over a field, laid one under the other. `k` is how much of the way is done; the tip comes back. */
export function brush(l: Ctx, x: number, y: number, w: number, h: number, k: number, color: string): P {
  const rows = 4, th = h / rows, n = clamp(k) * rows, end = (r: number) => (r % 2 ? 0 : 1); let tip: P = [x, y + th / 2];
  l.save(); l.strokeStyle = color; l.lineCap = "round"; l.lineWidth = th * 1.3;
  for (let r = 0; r < rows && r < n; r++) { const q = Math.min(1, n - r), a = x + (1 - end(r)) * w, b = mix(a, x + end(r) * w, q), yy = y + th * (r + 0.5); l.beginPath(); l.moveTo(a, yy); l.quadraticCurveTo((a + b) / 2, yy + 3, b, yy - 2); l.stroke(); tip = [b, yy]; }
  l.restore(); return tip;
}
export function brushTool(g: Ctx, [x, y]: P, color: string, alpha = 1) { if (alpha <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(0.55); g.fillStyle = color; g.fillRect(-24, -6, 48, 34); g.fillStyle = "#8b95a3"; g.fillRect(-26, 26, 52, 20); g.fillStyle = "#6b4a2b"; g.beginPath(); g.roundRect(-11, 44, 22, 170, 9); g.fill(); g.restore(); }
/** A sheet lifted along a fold: what lies before the fold stays flat, what lies behind it is laid over, back side up. `n` points to the free side. */
export function lifted(l: Ctx, x: number, y: number, w: number, h: number, n: P, d: number, front: (l: Ctx) => void, back = "#9aa3ae") {
  const far = 4000, m: P = [-n[1], n[0]], o: P = [n[0] * d, n[1] * d], half = (s: number) => { l.beginPath(); l.moveTo(o[0] + m[0] * far, o[1] + m[1] * far); l.lineTo(o[0] - m[0] * far, o[1] - m[1] * far); l.lineTo(o[0] - m[0] * far + n[0] * s * far, o[1] - m[1] * far + n[1] * s * far); l.lineTo(o[0] + m[0] * far + n[0] * s * far, o[1] + m[1] * far + n[1] * s * far); l.closePath(); };
  l.save(); half(-1); l.clip(); front(l); l.restore();
  l.save(); half(-1); l.clip(); l.transform(1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], 2 * d * n[0], 2 * d * n[1]);
  const s = l.createLinearGradient(o[0], o[1], o[0] + n[0] * 260, o[1] + n[1] * 260); s.addColorStop(0, "#68727e"); s.addColorStop(0.35, back); s.addColorStop(1, "#aeb6c0"); l.fillStyle = s; l.beginPath(); l.roundRect(x, y, w, h, h * 0.16); l.fill(); l.restore();
}
/** Words in front of the post, with the night behind them. */
export function label(g: Ctx, s: string, y: number, size: number, o: { color?: string; weight?: number; alpha: number }) { if (o.alpha <= 0) return; g.save(); g.globalAlpha = o.alpha; g.font = `${o.weight ?? 500} ${size}px ${FACE}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.strokeStyle = "#0b0f16"; g.lineWidth = size * 0.55; g.strokeText(s, MID, y + size * 0.34); g.restore(); write(g, s, MID, y, size, { ...o, align: "center" }); }
export const along = (s: string, k: number) => s.slice(0, Math.round(s.length * clamp(k)));

export function swimmer(g: Ctx, x: number, y: number, s: number, c: string, flap = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 95, 52, -0.08, 0, 7); g.fill(); g.beginPath(); g.ellipse(104, -34, 44, 36, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(144, -24, 22, 18, 0, 0, 7); g.fill(); g.beginPath(); g.arc(84, -66, 13, 0, 7); g.fill();
  g.save(); g.translate(-84, 8); g.rotate(0.12 + flap); g.beginPath(); g.ellipse(-68, 0, 72, 22, 0, 0, 7); g.fill(); g.strokeStyle = "#07090d"; g.globalAlpha *= 0.35; g.lineWidth = 3; for (const q of [-105, -80, -55]) { g.beginPath(); g.moveTo(q, -14); g.lineTo(q + 16, 14); g.stroke(); } g.restore();
  g.fillStyle = "#07090d"; g.beginPath(); g.arc(114, -44, 5.5, 0, 7); g.fill(); g.beginPath(); g.arc(163, -28, 6, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(143, -10, 9, 17); g.fillRect(154, -10, 9, 17); g.restore();
}
export const figure = (g: Ctx, x: number, y: number, s: number) => { g.fillStyle = PALE; g.beginPath(); g.arc(x, y - 62 * s, 15 * s, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 21 * s, y - 43 * s, 42 * s, 62 * s, [20 * s, 20 * s, 4, 4]); g.fill(); };

// Papers
export const TYPE = `"Courier New", "Liberation Mono", monospace`;
/** A sheet of paper round its middle; `draw` writes on it with the middle as the origin. */
export function paper(g: Ctx, x: number, y: number, w: number, h: number, turn: number, alpha: number, draw: (g: Ctx) => void, color = SHEET) {
  if (alpha <= 0) return; g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(turn); g.shadowColor = "#000"; g.shadowBlur = 50; g.fillStyle = color; g.fillRect(-w / 2, -h / 2, w, h); g.shadowBlur = 0; g.textAlign = "left"; g.textBaseline = "alphabetic"; draw(g); g.restore();
}
/** Typed words, of which the share `k` is there already. */
export function typed(g: Ctx, s: string, x: number, y: number, size: number, k = 1, color = INK, bold = false) { if (k <= 0) return; g.font = `${bold ? 700 : 400} ${size}px ${TYPE}`; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(along(s, k), x, y); }
export function marker(g: Ctx, x: number, y: number, w: number, h: number, k: number, color = "#ffce00") { if (k <= 0) return; g.fillStyle = color; g.fillRect(x, y, w * clamp(k), h); }
/** Words with the night behind them, wherever they stand. */
export function tag(g: Ctx, s: string, x: number, y: number, size: number, o: { color?: string; weight?: number; align?: CanvasTextAlign; alpha?: number } = {}) { if (o.alpha !== undefined && o.alpha <= 0) return; g.save(); g.globalAlpha *= o.alpha ?? 1; g.font = `${o.weight ?? 500} ${size}px ${FACE}`; g.textAlign = o.align ?? "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.strokeStyle = "#07090d"; g.lineWidth = size * 0.36; g.strokeText(s, x, y + size * 0.34); g.restore(); write(g, s, x, y, size, o); }
/** The large words at the left of a map: a line, and smaller ones under it. */
export function words(g: Ctx, y: number, big: string, small: string[], alpha: number, size = 84, color = LIT) { write(g, big, 88, y, size, { color, weight: 600, alpha }); small.forEach((s, i) => write(g, s, 88, y + size * 0.78 + 22 + i * 48, 36, { alpha })); }

// Maps
export const states = Object.fromEntries(DATA.states.map((s: any) => [s.name, new Path2D(d3.geoPath(proj)(s.geometry))])) as Record<string, Path2D>;
const probe = sheet(8, 8);
export const inside = (name: string, list: number[]) => list.filter((i) => probe.isPointInPath(states[name], at[i][0], at[i][1]));
export const one = (n: string, near?: P) => idx((p) => p[0] === n).sort((a, b) => (near ? Math.hypot(places[a][1] - near[0], places[a][2] - near[1]) - Math.hypot(places[b][1] - near[0], places[b][2] - near[1]) : places[b][3] - places[a][3]))[0];
/** Lamps at their places in any strength, colour and size; `f` gives each its strength. */
export function glows(l: Ctx, list: number[], f: (i: number) => number, scale = 1, tone: (i: number) => string = (i) => kindOf(i).lamp) { for (const i of list) { const a = f(i); if (a <= 0.01) continue; l.globalAlpha = Math.min(1, a) * (0.78 + luck[(i * 7) % luck.length] * 0.22); l.fillStyle = tone(i); l.beginPath(); l.roundRect(at[i][0] - 2.6 * scale, at[i][1] - 1.7 * scale, 5.2 * scale, 3.4 * scale, 0.6 * scale); l.fill(); } l.globalAlpha = 1; }
export const partOf = (pts: P[], k: number) => { const n = clamp(k) * (pts.length - 1), i = Math.floor(n), out = pts.slice(0, i + 1); if (i < pts.length - 1) out.push([mix(pts[i][0], pts[i + 1][0], n - i), mix(pts[i][1], pts[i + 1][1], n - i)]); return out; };
export function edgeLine(g: Ctx, pts: P[], k = 1, alpha = 1) { if (k <= 0 || alpha <= 0) return; const p = partOf(pts, k); g.save(); g.globalAlpha *= alpha; line(g, p, "#07090d", 13); line(g, p, LIT, 6, [20, 15]); g.restore(); }
type ZoomHow = { first?: string[]; size?: number; left?: number; shift?: Record<string, P>; own?: (i: number) => boolean; scale?: number };
/** A flight from the whole country (k = 0) down to `c` (k = 1), where the signs can be read. Which signs are named is worked out once. */
export function zoom(c: P, Z: number, mid: P, o: ZoomHow = {}) {
  const m = proj(c) as P, own = o.own ?? ((i: number) => places[i][4] === 1 || places[i][4] === 2), first = o.first ?? [], left = o.left ?? 40, pen = sheet(8, 8), f = o.scale ?? 1;
  const view = (k: number) => { const z = Math.exp(Math.log(Z) * k); return (p: P): P => [mix(m[0], mid[0], k) + (p[0] - m[0]) * z, mix(m[1], mid[1], k) + (p[1] - m[1]) * z]; };
  const end = view(1), rank = (i: number) => (first.includes(places[i][0]) ? first.length - first.indexOf(places[i][0]) : 0), sizeOf = (i: number) => (rank(i) ? (o.size ?? 46) : (own(i) ? 23 + places[i][3] * 3 : 20) * f);
  const spot = (i: number, k = 1): P => { const p = view(k)(at[i]), d = o.shift?.[places[i][0]] ?? [0, 0]; return [p[0] + d[0] * k, p[1] + d[1] * k]; };
  const taken: number[][] = [], named: number[] = [];
  for (const i of idx(() => true).filter((i) => { const p = end(at[i]); return p[0] > left && p[0] < W && p[1] > 0 && p[1] < H - 60; }).sort((a, b) => rank(b) - rank(a) || Number(own(b)) - Number(own(a)) || places[b][3] - places[a][3] || a - b)) {
    if (/^(Samtgemeinde|Gut )/.test(places[i][0])) continue; const s = sizeOf(i), p = spot(i); pen.font = `600 ${s}px ${FACE}`; const w = pen.measureText(places[i][0]).width + (own(i) || rank(i) ? s : 0), r = [p[0] - w / 2 - 6, p[1] - s * 0.85 - 4, p[0] + w / 2 + 6, p[1] + s * 0.85 + 4];
    if (r[0] < left || r[2] > W - 10 || taken.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) continue; taken.push(r); named.push(i);
  }
  /** `lit` is the strength of each sign, `tone` its colour, `names` how far the small names have come. */
  const draw = (g: Ctx, k: number, q: { names?: number; lit?: (i: number) => number; tone?: (i: number) => Look; dust?: number } = {}) => {
    const v = view(k), z = Math.exp(Math.log(Z) * k), tr = v([0, 0]), names = q.names ?? seg(k, 0.8, 1), lit = q.lit ?? (() => 1), tone = q.tone ?? kindOf, seen = (p: P) => p[0] > -80 && p[0] < W + 80 && p[1] > -40 && p[1] < H + 40;
    g.fillStyle = "#07090d"; g.fillRect(0, 0, W, H); g.save(); g.translate(tr[0], tr[1]); g.scale(z, z); g.fillStyle = "#11161e"; g.fill(shape); g.strokeStyle = "#2c3746"; g.lineWidth = 1.2 / z; g.stroke(shape); g.clip(shape); g.strokeStyle = "#24435e"; g.lineWidth = mix(1.3, 7, k) / z; g.lineJoin = "round"; g.stroke(rivers); g.restore();
    g.save(); g.fillStyle = "#7890a8"; const e = mix(1, 4, k); for (let i = 0; i < at.length; i++) { if (own(i)) continue; const p = v(at[i]); if (!seen(p)) continue; g.globalAlpha = (0.2 + luck[i] * 0.25 + 0.2 * k) * (q.dust ?? 1); g.fillRect(p[0] - e / 2, p[1] - e / 2, e, e); } g.restore();
    if (names > 0) for (const i of named) if (!own(i) && !rank(i)) write(g, places[i][0], v(at[i])[0], v(at[i])[1] - 16, 20 * f, { color: "#8492a6", align: "center", alpha: 0.8 * names });
    shine(g, (l) => {
      const s = mix(1, 2.3, k); for (const i of both) { if (!own(i)) continue; const p = v(at[i]), a = lit(i); if (!seen(p)) continue; l.globalAlpha = 1; l.fillStyle = a < 1 ? d3.interpolateRgb(GONE.lamp, tone(i).lamp)(a) : tone(i).lamp; l.beginPath(); l.roundRect(p[0] - 2.6 * s, p[1] - 1.7 * s, 5.2 * s, 3.4 * s, 0.6 * s); l.fill(); }
      l.globalAlpha = 1; if (names > 0) for (const i of [...named].reverse()) { if (!own(i) && !rank(i)) continue; const p = spot(i, k), a = lit(i); placeSign(l, places[i][0], p[0], p[1], sizeOf(i) * mix(0.6, 1, names), a < 1 ? blend(GONE, tone(i), a) : tone(i), { alpha: names }); }
    }, mix(16, 26, k), mix(0.5, 0.24, k), 0.45 * (1 - k));
  };
  return { view, spot, draw, named };
}

// From one picture to the next
export interface Case { from: number; draw: (g: Ctx, t: number) => void; words?: string; /** How it comes in: a passing car, a short dark moment, or nothing at all where the picture goes on. */ cut?: "car" | "dark" | "none"; two?: boolean }
const PASS = 1.1, DARK = 0.45;
/** The light of a car passes from left to right; behind it stands the next picture. */
function passing(g: Ctx, x: number) { g.save(); g.globalCompositeOperation = "lighter"; const s = g.createLinearGradient(x - 420, 0, x + 300, 0); s.addColorStop(0, "rgba(255,244,214,0)"); s.addColorStop(0.55, "rgba(255,244,214,0.42)"); s.addColorStop(0.62, "rgba(255,250,235,0.6)"); s.addColorStop(1, "rgba(255,244,214,0)"); g.fillStyle = s; g.fillRect(x - 420, 0, 720, H); g.restore(); }
const veil = (g: Ctx, a: number) => { if (a > 0) { g.fillStyle = `rgba(7,9,13,${a})`; g.fillRect(0, 0, W, H); } };
/** A whole scene: one picture after the other, each from its spoken sentence on. `apart`: both endings have their own colour. */
export const scene = (id: string, list: Case[], apart = true): Clip => ({ id, seconds: DATA.voice.seconds, make: () => (g, t) => {
  const n = list.findIndex((c, i) => t < (list[i + 1]?.from ?? 1e9) - 0.2), now = list[n], next = list[n + 1], long = next ? { car: PASS, dark: DARK, none: 0 }[next.cut ?? "car"] : 0, k = next && long ? clamp((t - (next.from - 0.2 - long)) / long) : 0, said_ = k > 0.5 ? next : now, two = (c: Case) => { tones.apart = c.two ?? apart; };
  two(now); now.draw(g, t);
  if (k > 0 && next.cut === "dark") veil(g, ease(k)); else if (k > 0) { const x = mix(-300, W + 420, k); g.save(); g.beginPath(); g.rect(0, 0, Math.max(0, x), H); g.clip(); two(next); next.draw(g, t); g.restore(); passing(g, x); }
  if (now.cut === "dark" && n > 0) veil(g, 1 - seg(t, now.from - 0.2, now.from + DARK));
  finish(g, said_.words ?? SOURCES); veil(g, Math.max(1 - seg(t, 0, 0.8), seg(t, DATA.voice.seconds - 0.8, DATA.voice.seconds - 0.1)));
} });

// Things that come in more than one scene
/** A light switch on the wall; `off` tips the rocker, 0 is on. */
export function wallSwitch(g: Ctx, x: number, y: number, s: number, off: number, tone = "#ffce00") {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "#c9cfd6"; g.beginPath(); g.roundRect(-130, -130, 260, 260, 26); g.fill(); g.fillStyle = "#9aa3ae"; g.beginPath(); g.roundRect(-88, -88, 176, 176, 12); g.fill();
  const s1 = g.createLinearGradient(0, -82, 0, 82); s1.addColorStop(0, d3.interpolateRgb("#f3f5f7", "#b6bdc6")(off)); s1.addColorStop(1, d3.interpolateRgb("#b6bdc6", "#f3f5f7")(off)); g.fillStyle = s1; g.beginPath(); g.roundRect(-82, -82, 164, 164, 9); g.fill();
  g.fillStyle = off < 0.5 ? tone : "#3a4350"; g.beginPath(); g.arc(0, 52, 8, 0, 7); g.fill(); g.restore();
}
/** A hand from the right with one finger out, its tip at x, y. */
export function hand(g: Ctx, x: number, y: number, s: number, color = "#5d6a7b") {
  g.save(); g.translate(x, y); g.rotate(-0.12); g.scale(s, s); g.fillStyle = color; g.beginPath(); g.roundRect(0, -17, 150, 34, 17); g.fill(); for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(92 + i * 7, 14 + i * 27, 78, 31, 15); g.fill(); } g.beginPath(); g.roundRect(120, -26, 135, 126, 34); g.fill(); g.save(); g.translate(150, -20); g.rotate(-0.5); g.beginPath(); g.roundRect(-52, -20, 100, 32, 16); g.fill(); g.restore();
  g.fillStyle = "#2a323d"; g.beginPath(); g.roundRect(240, -34, 900, 142, 10); g.fill(); g.fillStyle = "#d8dde4"; g.fillRect(238, -28, 16, 130); g.restore();
}
/** A sign turned round its post by `turn` (0 front, 1 back); what is behind it comes as `back`. */
export function turning(l: Ctx, x: number, y: number, turn: number, front: () => void, back: () => void) { const c = Math.cos(Math.PI * clamp(turn)); l.save(); l.translate(x, y); l.scale(Math.max(0.03, Math.abs(c)), 1); (c > 0 ? front : back)(); l.restore(); }
/** The bare back of a sign round the origin. */
export function backside(l: Ctx, w: number, h: number) { l.fillStyle = "#8a93a0"; l.beginPath(); l.roundRect(-w / 2, -h / 2, w, h, 22); l.fill(); l.strokeStyle = "#5d6672"; l.lineWidth = 7; l.beginPath(); l.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 14); l.stroke(); l.fillStyle = "#4b535e"; for (const p of [-1, 1]) for (const q of [-1, 1]) { l.beginPath(); l.arc(p * (w / 2 - 40), q * (h / 2 - 40), 8, 0, 7); l.fill(); } }
/** Many small signs in rows. `tone` gives each its look, or nothing. */
export function signRows(l: Ctx, x: number, y: number, n: number, perRow: number, w: number, gap: number, tone: (i: number) => Look | undefined) { const h = w * 0.62; for (let i = 0; i < n; i++) { const c = tone(i); if (!c) continue; l.fillStyle = c.plate; l.beginPath(); l.roundRect(x + (i % perRow) * (w + gap), y + Math.floor(i / perRow) * (h + gap), w, h, h * 0.18); l.fill(); } }
/** Lines of writing one cannot read, for papers whose words we do not show. */
export function blindLines(g: Ctx, x: number, y: number, widths: number[], gap = 44, color = "#b9ae93") { g.fillStyle = color; widths.forEach((w, r) => g.fillRect(x, y + r * gap, w, 11)); }
/** A stamp that hits the paper at `k` = 1. */
export function stamp(g: Ctx, s: string, x: number, y: number, size: number, k: number, color = "#9c2f24", turn = -0.12) { if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(turn); const z = mix(2.2, 1, clamp(k)); g.scale(z, z); g.globalAlpha *= clamp(k); g.font = `700 ${size}px ${FACE}`; const w = g.measureText(s).width + size; g.strokeStyle = g.fillStyle = color; g.lineWidth = size * 0.1; g.beginPath(); g.roundRect(-w / 2, -size * 0.8, w, size * 1.6, size * 0.2); g.stroke(); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(s, 0, size * 0.34); g.restore(); }
