/**
 * The new opening of the place names film: a village at night whose gate falls shut. Told in pictures that fill the frame, with almost no words.
 * Everything here is drawn. Photos and film are laid over it by scratch/footage-cut.
 *   cp opening-a.json .cache/opening.json && node opening-prep.ts && SET=opening node render.ts
 */
import { clamp, ease, H, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx, P } from "./kit.ts";
import { FACE, sheet, write, YELLOW } from "./names-night.ts";
import { off, on, span, spoken } from "./spoken.ts";
import { blend, GONE, plate, TYPE, wide } from "./parts.ts";
declare const d3: any;

export const rnd = (i: number, k = 0) => Math.abs(Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453) % 1, BLACK = "#05070b";
export const cam = (g: Ctx, z: number, x: number, y: number, draw: () => void) => { g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-x, -y); draw(); g.restore(); };
export const glow = (g: Ctx, x: number, y: number, r: number, rgb: string, a: number, flat = 1) => { if (a <= 0) return; g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.scale(1, flat); const s = g.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, `rgba(${rgb},${a})`); s.addColorStop(0.35, `rgba(${rgb},${a * 0.35})`); s.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = s; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };

// Fog: one long strip of soft clouds that drifts, tiled.
const fogStrip = once(() => { const l = sheet(2400, 420); for (let i = 0; i < 90; i++) { const x = rnd(i) * 2400, y = 90 + rnd(i, 1) * 240, r = 90 + rnd(i, 2) * 190; for (const o of [-2400, 0, 2400]) { const s = l.createRadialGradient(x + o, y, 0, x + o, y, r); s.addColorStop(0, "rgba(150,176,206,.10)"); s.addColorStop(1, "rgba(150,176,206,0)"); l.fillStyle = s; l.fillRect(x + o - r, y - r, 2 * r, 2 * r); } } const m = l.createLinearGradient(0, 0, 0, 420); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(0.5, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)"); l.globalCompositeOperation = "destination-in"; l.fillStyle = m; l.fillRect(0, 0, 2400, 420); return l.canvas; });
export const fog = (g: Ctx, y: number, x: number, a: number, s = 1) => { g.save(); g.globalAlpha = a; const w = 2400 * s, o = ((x % w) + w) % w; for (let q = -o - w; q < W * 2; q += w) g.drawImage(fogStrip(), q, y, w, 420 * s); g.restore(); };
const grainTiles = once(() => d3.range(6).map((n: number) => { const l = sheet(480, 270), d = l.createImageData(480, 270); for (let i = 0; i < d.data.length; i += 4) { const v = Math.floor(rnd(i / 4, n + 1) * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 13; } l.putImageData(d, 0, 0); return l.canvas; }) as HTMLCanvasElement[]);
export function lens(g: Ctx, t: number, dark = 0.62) {
  const s = g.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1180); s.addColorStop(0, "rgba(0,0,0,0)"); s.addColorStop(1, `rgba(0,0,0,${dark})`); g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = "overlay"; g.imageSmoothingEnabled = false; const n = Math.floor(t * 15); g.drawImage(grainTiles()[n % 6], -rnd(n) * 40, -rnd(n, 1) * 40, W + 80, H + 80); g.restore();
}
export function sky(g: Ctx, moon: P | null, top = "#070b14", low = "#1a2738") { const s = g.createLinearGradient(0, 0, 0, 760); s.addColorStop(0, top); s.addColorStop(1, low); g.fillStyle = s; g.fillRect(-900, -600, W + 1800, H + 1200); if (moon) { glow(g, moon[0], moon[1], 620, "120,150,190", 0.34); g.fillStyle = "#dfe8f2"; g.beginPath(); g.arc(moon[0], moon[1], 30, 0, 7); g.fill(); } }
export function trees(g: Ctx, y: number, seed: number, h: number, color: string, from = -900, to = W + 900) { g.fillStyle = color; g.beginPath(); g.moveTo(from, y + 400); for (let x = from, i = 0; x <= to; x += 9, i++) { const n = Math.sin(x / 190 + seed) * 0.5 + Math.sin(x / 73 + seed * 2.1) * 0.3 + Math.sin(x / 23 + seed) * 0.12 + rnd(i, seed) * 0.13; g.lineTo(x, y - h * (0.55 + 0.45 * n)); } g.lineTo(to, y + 400); g.fill(); }

// The village: gabled houses, each window with its own moment to go dark.
interface House { x: number; w: number; h: number; z: number; win: { x: number; y: number; out: number }[] }
const houses: House[] = d3.range(9).map((i: number) => { const w = 210 + rnd(i, 3) * 110, h = 110 + rnd(i, 4) * 40; return { x: -260 + i * 285 + rnd(i, 5) * 90, w, h, z: rnd(i, 6), win: d3.range(3).filter((k: number) => rnd(i * 7 + k, 8) > 0.28).map((k: number) => ({ x: (k - 1) * w * 0.29, y: k === 1 && rnd(i, 9) > 0.4 ? -h - 34 : -h * 0.56, out: rnd(i * 5 + k, 11) })) }; });
export function village(g: Ctx, y: number, lit: (out: number) => number, shade = "#0a0f17", s = 1) {
  for (const o of houses) { g.save(); g.translate(o.x, y + o.z * 18); g.scale(s, s); g.fillStyle = shade; g.fillRect(-o.w / 2, -o.h, o.w, o.h + 60); g.beginPath(); g.moveTo(-o.w / 2 - 16, -o.h); g.lineTo(-o.w * 0.12, -o.h - o.w * 0.44); g.lineTo(o.w * 0.12, -o.h - o.w * 0.44); g.lineTo(o.w / 2 + 16, -o.h); g.fill(); g.fillRect(o.w * 0.14, -o.h - o.w * 0.5, 22, 60);
    g.strokeStyle = "rgba(122,150,184,.22)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-o.w / 2 - 16, -o.h); g.lineTo(-o.w * 0.12, -o.h - o.w * 0.44); g.lineTo(o.w * 0.12, -o.h - o.w * 0.44); g.stroke();
    for (const q of o.win) { const a = lit(q.out); g.fillStyle = "#121a25"; g.fillRect(q.x - 15, q.y - 20, 30, 40); if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = "#ffcf7d"; g.fillRect(q.x - 15, q.y - 20, 30, 40); g.restore(); glow(g, q.x, q.y, 120, "255,176,84", 0.42 * a); } g.strokeStyle = shade; g.lineWidth = 3; g.beginPath(); g.moveTo(q.x, q.y - 20); g.lineTo(q.x, q.y + 20); g.moveTo(q.x - 15, q.y - 4); g.lineTo(q.x + 15, q.y - 4); g.stroke(); } g.restore(); }
}
// Expanded metal, the stuff of that fence; one leaf of the gate and one field of the fence.
const mesh = (l: Ctx, x: number, y: number, w: number, h: number, s: number, color: string, lw: number) => { l.save(); l.beginPath(); l.rect(x, y, w, h); l.clip(); l.strokeStyle = color; l.lineWidth = lw; l.beginPath(); for (let q = -h; q < w + h; q += s) { l.moveTo(x + q, y); l.lineTo(x + q + h * 0.6, y + h); l.moveTo(x + q, y); l.lineTo(x + q - h * 0.6, y + h); } l.stroke(); l.restore(); };
export const LEAF = 470, TALL = 620;
const leaf = once(() => { const l = sheet(LEAF, TALL); mesh(l, 8, 8, LEAF - 16, TALL - 16, 17, "rgba(150,168,190,.62)", 1.6); l.strokeStyle = "#7f8da0"; l.lineWidth = 14; l.strokeRect(9, 9, LEAF - 18, TALL - 18); l.lineWidth = 9; l.beginPath(); l.moveTo(9, TALL / 2); l.lineTo(LEAF - 9, TALL / 2); l.moveTo(12, TALL - 12); l.lineTo(LEAF - 12, TALL / 2); l.moveTo(12, TALL / 2); l.lineTo(LEAF - 12, 12); l.stroke(); l.strokeStyle = "rgba(214,226,240,.5)"; l.lineWidth = 2; l.strokeRect(4, 4, LEAF - 8, TALL - 8); return l.canvas; });
/** A leaf that hangs at x and stands open by `turn` (0 shut, 1 wide open, away from us). */
export function swing(g: Ctx, x: number, side: number, turn: number, ground: number) { const a = turn * 1.32, n = 47, dw = LEAF / n; let px = x; for (let i = 0; i < n; i++) { const d = ((i + 0.5) / n) * LEAF, deep = 1 / (1 + (d * Math.sin(a)) / 900), nx = x + side * (i + 1) * dw * Math.cos(a) * deep, h = TALL * deep, y = ground - 26 - h - (1 - deep) * -60; g.drawImage(leaf(), i * dw, 0, dw, TALL, Math.min(px, nx) - 0.4, y, Math.abs(nx - px) + 0.8, h); px = nx; } }
export const field = once(() => { const l = sheet(620, 660); mesh(l, 0, 26, 620, 634, 17, "rgba(118,136,158,.5)", 1.5); l.fillStyle = "#5a6778"; l.fillRect(0, 22, 620, 7); l.fillRect(0, 330, 620, 5); l.fillRect(0, 0, 18, 660); l.fillStyle = "rgba(200,214,232,.35)"; l.fillRect(0, 0, 4, 660); return l.canvas; });
export function wire(g: Ctx, x0: number, x1: number, y: number) { g.strokeStyle = "rgba(150,166,186,.6)"; g.lineWidth = 2; for (const d of [0, 20, 40]) { g.beginPath(); g.moveTo(x0, y - d); g.lineTo(x1, y - d); for (let x = x0 + d; x < x1; x += 44) { g.moveTo(x - 6, y - d - 7); g.lineTo(x + 6, y - d + 7); g.moveTo(x + 6, y - d - 7); g.lineTo(x - 6, y - d + 7); } g.stroke(); } }
function tower(g: Ctx, x: number, y: number, s: number, lamp: number, aim: number) {
  g.save(); g.translate(x, y); g.scale(s, s); if (lamp > 0) { g.save(); g.globalCompositeOperation = "lighter"; g.translate(0, -432); g.rotate(aim); const b = g.createLinearGradient(0, 0, 1500, 0); b.addColorStop(0, `rgba(214,230,255,${0.42 * lamp})`); b.addColorStop(1, "rgba(214,230,255,0)"); g.fillStyle = b; g.beginPath(); g.moveTo(0, -7); g.lineTo(1500, -150); g.lineTo(1500, 150); g.lineTo(0, 7); g.fill(); g.restore(); }
  g.fillStyle = "#0b1018"; g.fillRect(-52, -390, 104, 460); g.fillRect(-86, -486, 172, 100); g.fillRect(-98, -500, 196, 16); g.fillStyle = "rgba(255,214,140,.5)"; for (const q of [-68, -20, 28]) g.fillRect(q, -462, 40, 40); g.fillStyle = "#0b1018"; g.fillRect(-10, -456, 22, 60); g.beginPath(); g.arc(1, -456, 13, 0, 7); g.fill(); g.strokeStyle = "#0b1018"; g.lineWidth = 5; g.strokeRect(-90, -526, 180, 28); if (lamp) glow(g, 0, -432, 90, "230,240,255", 0.9 * lamp); g.restore();
}

// 1. The gate falls shut, and one window after the other goes dark.
const SHUT = 4.5;
export function gateShut(g: Ctx, t: number) {
  const hit = t - SHUT, shake = hit > 0 ? 13 * Math.exp(-hit * 6) * Math.sin(hit * 62) : 0, z = mix(1.02, 1.3, ease(t / 9.5)), k = clamp((t - 0.4) / (SHUT - 0.4)), open = 1 - k * k * (1.9 - 0.9 * k), back = hit > 0 ? 0.035 * Math.exp(-hit * 5) * Math.abs(Math.sin(hit * 17)) : 0;
  cam(g, z, 960 + shake * 0.5, mix(520, 560, ease(t / 9)) + shake, () => {
    sky(g, [1185, 130]); trees(g, 640, 2, 130, "#0c131e"); village(g, 742, (o) => 1 - seg(t, 5.2 + o * 2.6, 5.32 + o * 2.6)); fog(g, 480, t * 22, 0.9);
    g.fillStyle = "#0d131b"; g.fillRect(-900, 752, W + 1800, 900); g.fillStyle = "#141c27"; g.beginPath(); g.moveTo(930, 752); g.lineTo(1010, 752); g.lineTo(1900, 1500); g.lineTo(60, 1500); g.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.drawImage(field(), 960 + s * (LEAF + 22) + (s > 0 ? i * 620 : -(i + 1) * 620), 862 - 660);
    wire(g, -900, 960 - LEAF - 20, 196); wire(g, 960 + LEAF + 20, W + 900, 196);
    swing(g, 960 - LEAF, 1, Math.max(0, open) + back, 890); swing(g, 960 + LEAF, -1, Math.max(0, open * 0.92 + 0.08 * (1 - k)) + back, 890);
    g.fillStyle = "#1c2531"; for (const x of [960 - LEAF - 24, 960 + LEAF]) { g.fillRect(x, 170, 24, 730); g.fillStyle = "rgba(190,206,226,.4)"; g.fillRect(x, 170, 4, 730); g.fillStyle = "#1c2531"; }
    // The lamp over the gate.
    g.fillStyle = "#1c2531"; g.fillRect(960 - LEAF - 16, 40, 8, 140); g.fillRect(960 - LEAF - 16, 40, 120, 7); const f = hit > 0 && hit < 0.5 ? 0.45 + 0.55 * rnd(Math.floor(t * 24)) : 1; glow(g, 960 - LEAF + 104, 58, 560, "255,236,196", 0.5 * f); g.fillStyle = "#fff3d6"; g.fillRect(960 - LEAF + 84, 48, 40, 9);
    if (hit > 0) glow(g, 960, 640, 320, "255,240,210", 0.3 * Math.exp(-hit * 7)); fog(g, 700, -t * 46 + 700, 1.1, 1.3);
  }); lens(g, t, 0.75);
}
// 2. Along the fence: the river, the tower, the houses behind the mesh.
function along_(g: Ctx, t: number) {
  const s = t - 8.5, x = s * 62; sky(g, null); glow(g, 420, 380, 800, "120,150,190", 0.22);
  const w = g.createLinearGradient(0, 560, 0, 700); w.addColorStop(0, "#22344a"); w.addColorStop(1, "#0d1622"); trees(g, 566, 5, 46, "#0d1520"); g.fillStyle = w; g.fillRect(0, 566, W, 150); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 70; i++) { const y = 570 + i * 2, a = 0.5 * (0.4 + 0.6 * rnd(i, Math.floor(t * 7) + 2)); g.fillStyle = `rgba(178,204,234,${a * 0.42})`; const q = 24 + i * 1.3 + 26 * rnd(i, Math.floor(t * 7)); g.fillRect(420 - x * 0.04 - q / 2, y, q, 2); } g.restore();
  g.save(); g.translate(-x * 0.5 + 100, 0); tower(g, 1560, 800, 1.02, 0.95, 2.72 + 0.32 * Math.sin(s * 0.75)); g.restore(); g.save(); g.translate(-x * 0.8 + 120, 0); village(g, 800, (o) => (o > 0.5 ? 0.9 : 0), "#080c13", 1.05); g.restore(); fog(g, 520, x * 1.4, 1);
  g.fillStyle = "#090d13"; g.fillRect(0, 812, W, 300); for (let i = -1; i < 6; i++) g.drawImage(field(), i * 700 - ((x * 2.6) % 700), 200, 700, 830); wire(g, -20, W + 20, 196); write(g, "Szenen gezeichnet, nicht nach Fotos", 64, 1032, 24, { alpha: 0.7 * span(t, 9.2, 13, 0.4, 0.4) });
  // A post passes close to the lens.
  const near = 2500 - x * 7.5; g.save(); g.filter = "blur(16px)"; g.fillStyle = "#020305"; g.fillRect(near, -40, 130, H + 80); g.fillRect(near - 2900 + 5200, -40, 130, H + 80); g.restore(); lens(g, t);
}
// 3. A torch on an identity card, then into our eyes.
function card(g: Ctx, t: number) {
  const s = t - 14.15, up = seg(t, 16.35, 16.75), white = seg(t, 16.8, 17.3), x = mix(760, 960, seg(s, 0, 0.7)) + 30 * Math.sin(s * 1.7) + up * 260, y = 590 + 18 * Math.sin(s * 2.3) - up * 380; g.fillStyle = "#030406"; g.fillRect(0, 0, W, H);
  cam(g, mix(1, 1.1, s / 3.3), 960, 540, () => {
    g.save(); g.translate(900, 620 + (1 - seg(s, 0, 0.6)) * 260); g.rotate(-0.07 + 0.012 * Math.sin(s * 3)); g.fillStyle = "#6d5546"; g.beginPath(); g.roundRect(-20, 120, 300, 700, 90); g.fill(); g.fillStyle = "#26384f"; g.beginPath(); g.roundRect(-330, -240, 660, 440, 18); g.fill(); g.fillStyle = "#d9d3c2"; g.beginPath(); g.roundRect(-312, -224, 624, 408, 8); g.fill(); g.strokeStyle = "rgba(90,84,70,.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -224); g.lineTo(0, 184); g.stroke();
    g.fillStyle = "#8d8a80"; g.fillRect(-280, -180, 190, 240); g.fillStyle = "#3a3c40"; g.beginPath(); g.arc(-185, -86, 46, 0, 7); g.fill(); g.beginPath(); g.ellipse(-185, 46, 82, 82, 0, Math.PI, 0); g.fill(); g.fillStyle = "#77705f"; [[-60, 0], [-20, 1], [40, 2]].forEach(([, i]) => g.fillRect(-280, 86 + (i as number) * 32, 230 - (i as number) * 40, 9)); for (let i = 0; i < 7; i++) g.fillRect(36, -170 + i * 44, 240 - 70 * rnd(i, 4), 9); g.strokeStyle = "#8b3a30"; g.lineWidth = 6; g.globalAlpha = 0.75; g.beginPath(); g.arc(205, 112, 52, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = "#7a6152"; g.beginPath(); g.roundRect(40, 128, 88, 190, 44); g.fill(); g.restore();
  });
  const d = g.createRadialGradient(x, y, 60, x, y, 560); d.addColorStop(0, "rgba(3,4,6,0)"); d.addColorStop(0.45, "rgba(3,4,6,.35)"); d.addColorStop(1, "rgba(3,4,6,.985)"); g.fillStyle = d; g.fillRect(0, 0, W, H); glow(g, x, y, 560, "255,238,200", 0.3 + 0.7 * up);
  if (up) { g.save(); g.globalCompositeOperation = "lighter"; glow(g, 1180, 330, 260 + 1500 * white, "255,248,230", up); g.fillStyle = `rgba(255,250,238,${white * 0.92})`; g.fillRect(0, 0, W, H); g.restore(); } lens(g, t);
}
// People as dark shapes against a light: head, shoulders, coat.
/** A peaked cap from the side, looking right: a flat crown that rises to the front, and a band. */
const capPath = (g: Ctx) => { g.beginPath(); g.moveTo(-27, -308); g.lineTo(-27, -324); g.quadraticCurveTo(-42, -332, -40, -340); g.quadraticCurveTo(-6, -347, 27, -363); g.quadraticCurveTo(43, -366, 41, -352); g.quadraticCurveTo(36, -334, 28, -326); g.lineTo(28, -310); g.closePath(); };
export function person(g: Ctx, x: number, y: number, s: number, o: { step?: number; cap?: boolean; hat?: number } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); if (o.step !== undefined) { const a = Math.sin(o.step) * 26; g.lineWidth = 25; g.lineCap = "round"; g.strokeStyle = g.fillStyle as string; g.beginPath(); g.moveTo(-6, -120); g.lineTo(-6 + a, -8); g.moveTo(6, -120); g.lineTo(6 - a, -8); g.stroke(); }
  g.beginPath(); g.moveTo(-44, -100); g.bezierCurveTo(-52, -190, -58, -246, -22, -262); g.lineTo(22, -262); g.bezierCurveTo(58, -246, 52, -190, 44, -100); g.fill(); g.fillRect(-12, -284, 24, 30); g.beginPath(); g.ellipse(0, -305, 25, 31, 0, 0, 7); g.fill();
  if (o.cap) { capPath(g); g.fill(); g.beginPath(); g.moveTo(2, -318); g.quadraticCurveTo(34, -318, 47, -303); g.quadraticCurveTo(24, -308, 2, -308); g.fill(); } else if (o.hat === 1) { g.beginPath(); g.ellipse(0, -326, 28, 20, 0, 0, 7); g.fill(); g.fillRect(-4, -326, 42, 7); } else if (o.hat === 2) { g.beginPath(); g.ellipse(0, -300, 33, 36, 0, 0, 7); g.fill(); } g.restore();
}
// 4. The date, typed on black, then people on their way to a lit door.
function date_(g: Ctx, t: number) {
  const a = on("raum-genug"), go = spoken("raum-genug", 1, "wollen") - 0.5; if (t < go) { g.fillStyle = BLACK; g.fillRect(0, 0, W, H); const s = "8. November 1989", k = clamp((t - a - 0.1) / 1.5), n = Math.floor(k * s.length); g.font = `700 118px ${TYPE}`; g.textBaseline = "alphabetic"; const w = g.measureText(s).width, x = W / 2 - w / 2; cam(g, mix(1, 1.05, (t - a) / 3), W / 2, H / 2, () => { g.font = `700 118px ${TYPE}`; g.fillStyle = "#e9e1cf"; g.fillText(s.slice(0, n), x, 575); if (Math.floor(t * 3) % 2 || k < 1) g.fillRect(x + g.measureText(s.slice(0, n)).width + 8, 490, 8, 100); }); lens(g, t); return; }
  const s = t - go; cam(g, mix(1.0, 1.16, s / 6), mix(960, 1060, s / 6), 560, () => {
    sky(g, null, "#05080e", "#101a28"); trees(g, 600, 9, 120, "#080d14"); g.fillStyle = "#0a0f16"; g.fillRect(1010, 300, 1200, 560); g.beginPath(); g.moveTo(960, 310); g.lineTo(1090, 130); g.lineTo(2300, 130); g.lineTo(2300, 310); g.fill(); g.fillStyle = "#0c1118"; g.fillRect(-900, 850, W + 1800, 600);
    glow(g, 1300, 700, 820, "255,186,100", 0.5); g.save(); g.globalCompositeOperation = "lighter"; const f = g.createLinearGradient(0, 850, 0, 1120); f.addColorStop(0, "rgba(255,196,116,.55)"); f.addColorStop(1, "rgba(255,196,116,0)"); g.fillStyle = f; g.beginPath(); g.moveTo(1200, 850); g.lineTo(1400, 850); g.lineTo(1660, 1150); g.lineTo(760, 1150); g.fill(); g.restore(); g.fillStyle = "#ffd694"; g.fillRect(1200, 520, 200, 330); for (const x of [1560, 1720]) { g.fillStyle = "#f2b765"; g.fillRect(x, 500, 96, 130); g.fillStyle = "#0a0f16"; g.fillRect(x + 45, 500, 6, 130); }
    for (let i = 0; i < 13; i++) { const v = s * (118 + 20 * rnd(i, 2)) - i * 74 + 560, x = 330 + v - 120, y = 868 + (i % 3) * 22; if (x > 1290 || x < -400) continue; const z = 0.92 + (i % 3) * 0.07, far = clamp((x - 1190) / 100); g.fillStyle = "#04060a"; g.globalAlpha = 1 - far * 0.5; person(g, x, y, z, { step: s * 6.4 + i * 1.9, hat: Math.floor(rnd(i, 3) * 3) }); g.globalAlpha = 1; }
    fog(g, 690, s * 60, 0.9, 1.1);
  }); lens(g, t, 0.75);
}
// 5. The room, seen from behind; then the men with the caps.
export const heads = d3.range(4).flatMap((r: number) => d3.range(17 - r * 3).map((i: number) => ({ r, x: (i - (16 - r * 3) / 2) * (132 + r * 58) + (rnd(i, r) - 0.5) * 46, hat: rnd(i, r + 5) > 0.8 ? 2 : 0, n: rnd(i, r + 9), y: (rnd(i, r + 2) - 0.5) * 26 })));
export function room(g: Ctx, t: number, dx: number, z: number, lamp: number) {
  g.fillStyle = "#0b0806"; g.fillRect(0, 0, W, H); const lx = 960 + lamp - dx * 0.2; glow(g, lx, 330, 1050, "255,190,104", 0.75); g.fillStyle = "rgba(255,206,140,.14)"; g.fillRect(-10, 640, W + 20, 6);
  g.fillStyle = "#120c08"; g.fillRect(960 - 330 - dx * 0.22, 610, 660, 150); g.strokeStyle = "#1c140d"; g.lineWidth = 5; g.beginPath(); g.moveTo(960 - dx * 0.2, -20); g.lineTo(lx, 200); g.stroke(); g.fillStyle = "#1e150d"; g.beginPath(); g.moveTo(lx - 92, 250); g.lineTo(lx - 28, 192); g.lineTo(lx + 28, 192); g.lineTo(lx + 92, 250); g.fill(); g.fillStyle = "#fff0c8"; g.beginPath(); g.ellipse(lx, 252, 86, 13, 0, 0, 7); g.fill();
  for (let r = 0; r < 4; r++) { const par = 0.35 + r * 0.32, s = (0.95 + r * 0.52) * mix(1, z, 0.3 + r * 0.25), y = 960 + r * 170 * z, c = ["#2a1c11", "#1d130b", "#120b06", "#070403"][r]; for (const q of heads) if (q.r === r) { g.fillStyle = c; const x = 960 + q.x * mix(1, z, 0.5 + r * 0.2) - dx * par + 4 * Math.sin(t * (0.5 + q.n) + q.n * 9); person(g, x, y + q.y * s, s, { hat: q.hat }); g.strokeStyle = `rgba(255,190,110,${0.42 - r * 0.09})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + q.y * s - 305 * s, (q.hat ? 33 : 25) * s, (q.hat ? 36 : 31) * s, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } }
}
function hall(g: Ctx, t: number) { const s = t - 26, l = 34 * Math.sin(s * 1.1) * Math.exp(-s * 0.1); room(g, t, s * 26, 1 + s * 0.035, l); lens(g, t); }
export function officers(g: Ctx, t: number) {
  const s = t - on("raum-offizier", 2) + 0.15, l = 24 * Math.sin(s * 1.1 + 2), two = seg(t, spoken("raum-offizier", 2, "Chef") - 0.5, spoken("raum-offizier", 2, "Chef") + 0.5); g.save(); g.filter = "blur(7px)"; room(g, t, -120 - s * 14, 1.05, l); g.restore();
  const p = (x: number, z: number, a: number) => { g.save(); g.globalAlpha = a; g.fillStyle = "#050302"; person(g, x, 1500, z, { cap: true }); g.strokeStyle = "rgba(255,196,120,.62)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 40 * z, 1500 - 340 * z); g.quadraticCurveTo(x - 6 * z, 1500 - 347 * z, x + 27 * z, 1500 - 363 * z); g.quadraticCurveTo(x + 43 * z, 1500 - 366 * z, x + 41 * z, 1500 - 352 * z); g.stroke(); g.restore(); }; p(mix(1500, 1395, ease(s / 4)), 3.5, 1); if (two) p(mix(140, 500, two), 3.05, 1); lens(g, t, 0.8);
}
// 6. A sheet of paper goes from hand to hand. What it says stays unsaid.
export function sheetOf(g: Ctx, x: number, y: number, s: number, turn: number) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.shadowColor = "rgba(255,214,150,.55)"; g.shadowBlur = 60; g.fillStyle = "#efe6d0"; g.fillRect(-105, -148, 210, 296); g.shadowBlur = 0; g.fillStyle = "rgba(90,78,58,.42)"; for (let i = 0; i < 11; i++) g.fillRect(-80, -112 + i * 21, 160 - 60 * rnd(i, 3), 6); g.restore(); }
function hand_(g: Ctx, x: number, y: number, side: number, s: number) { g.save(); g.translate(x, y); g.scale(side * s, s); g.fillStyle = "#1a110a"; g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(60, -52, 130, -44, 190, -14); g.lineTo(640, 150); g.lineTo(560, 340); g.lineTo(150, 78); g.bezierCurveTo(90, 70, 40, 60, 14, 26); g.fill(); g.beginPath(); g.roundRect(-34, -14, 120, 34, 17); g.fill(); g.strokeStyle = "rgba(255,196,120,.42)"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(60, -52, 130, -44, 190, -14); g.lineTo(640, 150); g.stroke(); g.restore(); }
function passing_(g: Ctx, t: number) {
  const s = t - 36.1; g.save(); g.filter = "blur(10px)"; room(g, t, 60 + s * 40, 1.1, 14 * Math.sin(s)); g.restore(); const k = seg(s, 0.7, 1.7), x = mix(700, 1180, k), y = 620 - 60 * Math.sin(Math.PI * k);
  sheetOf(g, x, y, 1.55, mix(-0.16, 0.13, k)); hand_(g, mix(700, 610, k) - 150 - 260 * seg(s, 1.7, 2.3), 700 + 30 * k, -1, 1); hand_(g, mix(1500, 1330, seg(s, 0.3, 1.1)) + (k ? (x - 1180) * 0.4 * k : 0), 700, 1, 1); lens(g, t);
}
export function leader(g: Ctx, t: number) {
  const s = t - on("raum-papier", 2), x = 1180 - s * 9; g.fillStyle = "#0b0806"; g.fillRect(0, 0, W, H); glow(g, 1180, 330, 1150, "255,190,104", 0.95); cam(g, mix(1, 1.13, s / 7), 1060, 500, () => { g.fillStyle = "#060403"; person(g, x, 1420, 3.1); sheetOf(g, x - 250, 700, 0.95, -0.12 + 0.02 * Math.sin(s * 2)); g.fillStyle = "#060403"; g.save(); g.translate(x - 130, 760); g.rotate(-0.32); g.beginPath(); g.roundRect(-120, -34, 300, 74, 36); g.fill(); g.restore(); });
  for (let i = 0; i < 7; i++) { g.fillStyle = "#040302"; person(g, -60 + i * 330 - s * 34, 1520 + (i % 2) * 40, 2.3, { hat: i % 3 === 1 ? 2 : 0 }); } lens(g, t);
  write(g, "Hans Rasenberger", 96, 940, 54, { color: "#ffffff", weight: 600, alpha: span(t, spoken("raum-papier", 2, "Hans"), 42.6, 0.4, 0.4) });
}
// 7. A calendar page that has not been torn off yet. The 8th was a Wednesday.
function calendar(g: Ctx, t: number) {
  const s = t - 45.3, lift = seg(t, 50.3, 51.75), z = mix(1, 1.42, ease(s / 7)); g.fillStyle = "#0c0906"; g.fillRect(0, 0, W, H); glow(g, 960, 420, 900, "255,196,120", 0.36);
  const page = (l: Ctx, n: string, day: string) => { l.fillStyle = "#e6dcc4"; l.fillRect(-230, -270, 460, 560); l.textAlign = "center"; l.textBaseline = "alphabetic"; l.fillStyle = "#2a2620"; l.font = `600 58px ${FACE}`; l.fillText("November", 0, -190); l.font = `600 330px ${FACE}`; l.fillText(n, 0, 128); l.font = `500 50px ${FACE}`; l.fillText(day, 0, 226); };
  cam(g, z, 960, 540, () => { g.save(); g.translate(960, 540); g.shadowColor = "#000"; g.shadowBlur = 60; g.fillStyle = "#3a2a1c"; g.fillRect(-262, -340, 524, 660); g.shadowBlur = 0; g.fillStyle = "#8b2f24"; g.fillRect(-240, -322, 480, 52); page(g, "9", "Donnerstag");
    const flap = 0.012 * Math.sin(t * 5) + lift, cut = 290 - flap * 330; g.save(); g.beginPath(); g.rect(-232, -270, 464, 270 + cut); g.clip(); page(g, "8", "Mittwoch"); g.restore(); if (lift > 0) { const h = flap * 330 * 0.8, q = g.createLinearGradient(0, cut - h, 0, cut); q.addColorStop(0, "#c9bd9f"); q.addColorStop(0.75, "#f3ead5"); q.addColorStop(1, "#a59a80"); g.fillStyle = q; g.fillRect(-232, cut - h, 464, h); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(-232, cut, 464, 16); } g.restore(); }); lens(g, t, 0.85);
}
// 8. Headlights find the sign, far down the road, and come up to it.
export const old_: typeof YELLOW = { lamp: "#e8bb00", plate: "#e8bb00", ink: "#14130c" };
function drive(g: Ctx, t: number) {
  const s = t - 51.85, far = mix(26, 1.55, 1 - (1 - clamp(s / 7.6)) ** 2.6), hz = 520 + 3 * Math.sin(s * 5) * (1 - clamp(s / 7)); sky(g, null, "#04060a", "#0d141e"); trees(g, hz + 16, 13, 90, "#060a10");
  g.fillStyle = "#070a0e"; g.fillRect(0, hz, W, H); g.fillStyle = "#11161d"; g.beginPath(); g.moveTo(852, hz); g.lineTo(872, hz); g.lineTo(1650, H); g.lineTo(-700, H); g.fill(); const lit = g.createRadialGradient(820, H + 60, 80, 820, 760, 900); lit.addColorStop(0, "rgba(255,236,196,.26)"); lit.addColorStop(1, "rgba(255,236,196,0)"); g.fillStyle = lit; g.fillRect(0, hz, W, H);
  const run = (26 - far) * 5.2; for (let i = 0; i < 26; i++) { const d = ((i * 3 - run) % 78 + 78) % 78 + 0.9, y = hz + 620 / d, y2 = hz + 620 / (d + 1.1), c = (q: number) => 862 - (q - hz) * 0.66; if (y2 > H) continue; g.fillStyle = `rgba(236,232,218,${0.75 * clamp(5 / d)})`; g.beginPath(); g.moveTo(c(y) - 26 / d, y); g.lineTo(c(y) + 26 / d, y); g.lineTo(c(y2) + 26 / (d + 1.1), y2); g.lineTo(c(y2) - 26 / (d + 1.1), y2); g.fill(); }
  for (let i = 0; i < 9; i++) { const d = ((i * 9 - run) % 81 + 81) % 81 + 1.2, x = 862 + 2100 / d, y = hz + 560 / d; if (x > W + 700) continue; g.fillStyle = "#11171f"; g.beginPath(); g.moveTo(x - 60 / d, y); g.lineTo(x - 34 / d, y - 900 / d); g.lineTo(x + 34 / d, y - 900 / d); g.lineTo(x + 60 / d, y); g.fill(); g.beginPath(); g.ellipse(x, y - 1300 / d, 420 / d, 560 / d, 0, 0, 7); g.fill(); g.fillStyle = `rgba(255,236,200,${0.10 * clamp(6 / d)})`; g.fillRect(x - 40 / d, y - 800 / d, 22 / d, 800 / d); }
  const x = mix(862 + 1100 / far, 1040, seg(s, 5, 7.6)), y = mix(hz - 60 / far, 470, seg(s, 5, 7.6)), z = 1.75 / far, b = clamp(0.1 + 1.5 / far + 0.25 * seg(s, 1, 2)); g.save(); g.translate(x, y); g.rotate(0.012 * Math.sin(s * 2.1)); g.scale(z, z); g.fillStyle = "#28303a"; g.fillRect(-9, 80, 18, 900); const w = wide("Rüterberg", 150) + 150; plate(g, "Rüterberg", 0, 0, w, 150, blend(GONE, old_, b)); g.restore(); glow(g, x, y, 420 * z + 60, "255,206,60", 0.34 * b); fog(g, 420, s * 90, 0.9, 1.2); lens(g, t, 0.8);
}
// 9. Under the name, the older one.
function beneath(g: Ctx, t: number) {
  const s = t - 59.6, b = "schild-1938", sw = 0.01 * Math.sin(s * 1.5), a = on(b, 2) - 0.2, d = spoken(b, 3, "verschwunden") + 0.2, dead = t > d ? [0.5, 0.9, 0.15, 0.7, 0.1, 0.4, 0][Math.min(6, Math.floor((t - d) * 7))] : 1, old = seg(t, a, a + 0.9) * dead, dim = 1 - 0.62 * seg(t, d + 0.8, 72.8);
  g.fillStyle = BLACK; g.fillRect(0, 0, W, H); trees(g, 960, 13, 200, "#080c12"); fog(g, 640, s * 50, 0.7, 1.2); cam(g, mix(1.02, 1.2, ease(s / 13.5)), 960, 520, () => { g.save(); g.translate(960, 500); g.rotate(sw); g.fillStyle = "#232b35"; g.fillRect(-16, 170, 32, 900); const w = 1400, z = 238; plate(g, "", 0, 0, w, z, { ...old_, plate: d3.interpolateRgb("#0b0a05", "#e3b600")(dim * (1 - 0.5 * old)) });
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `600 262px ${FACE}`; g.fillStyle = "#14130c"; g.globalAlpha = 1 - 0.8 * old; g.fillText("Rüterberg", 0, 88); g.globalAlpha = 1; if (old > 0) { g.font = `600 158px ${FACE}`; g.save(); g.shadowColor = "#fff2b8"; g.shadowBlur = 46; g.fillStyle = `rgba(255,250,222,${old})`; g.fillText("Wendisch Wehningen", 0, 54); g.fillText("Wendisch Wehningen", 0, 54); g.restore(); }
    // Dirt and scratches, so that it is a thing and not a letter plate.
    g.save(); g.beginPath(); g.roundRect(-w / 2, -z * 0.775, w, z * 1.55, 50); g.clip(); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(40,30,8,${0.05 + 0.13 * rnd(i, 4)})`; g.beginPath(); g.ellipse((rnd(i) - 0.5) * w, (rnd(i, 1) ** 0.6 - 0.45) * z * 1.6, 3 + 26 * rnd(i, 2) ** 3, 2 + 13 * rnd(i, 3) ** 3, rnd(i, 5) * 3, 0, 7); g.fill(); } const sh = g.createLinearGradient(-w / 2, -200, w / 2, 200); sh.addColorStop(0, "rgba(0,0,0,.55)"); sh.addColorStop(0.45, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.45)"); g.fillStyle = sh; g.fillRect(-w / 2, -200, w, 400); g.restore(); g.restore(); });
  glow(g, 960, 500, 900, "255,200,50", 0.14 * dim + 0.18 * old); lens(g, t, 0.8);
}
// 10. Thousands of signs in the night. The camera draws back, and they go out, faster and faster.
const NAMED = ["Dobristroh", "Byhleguhre", "Bluno", "Nowawes", "Wendischluppa", "Saultitz", "Wiesa", "Güntheritz", "Rackwitz", "Horka", "Goyatz", "Zschorno"];
const signs = d3.range(2600).map((i: number) => { const n = i < NAMED.length, d = n ? 4.5 - i * 1.35 : -9 + 150 * rnd(i, 1) ** 1.2, x = n ? (i % 2 ? 1 : -1) * (1.5 + ((i * 7) % 5) * 0.75) : (rnd(i, 2) - 0.5) * 230; return { i, d, x, y: (rnd(i, 3) - 0.5) * 0.7, n: n ? NAMED[i] : "", out: n ? 0.06 + 0.8 * (((i * 5) % 12) / 12) : 0.1 + 0.9 * Math.sqrt(rnd(i, 4)) }; }).sort((a: any, b: any) => b.d - a.d);
const DIE = [75.4, 84.2], outAt = (o: number) => mix(DIE[0], DIE[1], 1 - (1 - o) ** 1.7);
function thousands(g: Ctx, t: number) {
  const s = t - 72.95, back = 17 * clamp(s / 11) ** 1.15, up = mix(0.35, 4.6, ease(s / 10)), hz = mix(560, 250, ease(s / 9)); g.fillStyle = BLACK; g.fillRect(0, 0, W, H); const all = 1 - seg(t, 76, 84); glow(g, 960, hz, 1300, "92,108,140", 0.12 + 0.12 * all, 0.4);
  for (const q of signs) { const d = q.d + back, k = 900 / d, x = 960 + q.x * k, y = hz + (up + q.y) * k * 0.62; if (d < 1.6 || x < -300 || x > W + 300 || y > H + 200 || (!q.n && Math.abs(x - 960) < 60 * k * 0.03 && d < 6)) continue; const o = outAt(q.out), a = t < o ? 1 : t < o + 0.28 ? [0.2, 0.9, 0.4, 0.05][Math.floor((t - o) / 0.07)] ?? 0 : 0, h = k * 0.34, w = h * 2.6, veil_ = clamp((d - 1.6) / 1.2); g.globalAlpha = veil_; const c = d3.interpolateRgb("#12161c", "#ffce00")(a * clamp(40 / d + 0.35));
    if (q.n && h > 14) { const z = h * 0.9; g.save(); g.fillStyle = "#1a212a"; g.fillRect(x - z * 0.05, y, z * 0.1, z * 2.2); plate(g, q.n, x, y, wide(q.n, z) + z, z, blend(GONE, YELLOW, a)); g.restore(); if (a) glow(g, x, y, z * 4, "255,200,40", 0.2 * a); } else { g.fillStyle = c; if (h > 5) { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h * 0.16); g.fill(); if (h > 14) { g.strokeStyle = "#14130c"; g.lineWidth = h * 0.05; g.beginPath(); g.roundRect(x - w / 2 + h * 0.08, y - h * 0.42, w - h * 0.16, h * 0.84, h * 0.12); g.stroke(); } g.fillStyle = "#10141a"; g.fillRect(x - h * 0.05, y + h / 2, h * 0.1, h); } else g.fillRect(x - w / 2, y - h / 2, Math.max(1.6, w), Math.max(1, h)); if (a > 0.5 && i_(q.i)) glow(g, x, y, h * 5 + 8, "255,196,40", 0.22 * a); } }
  g.globalAlpha = 1; fog(g, hz - 60, s * 40, 0.55, 1.2); lens(g, t, 0.7);
}
const i_ = (i: number) => i % 4 === 0;
// 11. One sign alone, the question, silence, the title.
const END = 95;
function alone(g: Ctx, t: number) {
  g.fillStyle = "#030406"; g.fillRect(0, 0, W, H); const q = off("schild-frage"), s = t - 85.4, gone = t > 90.1 ? [0.2, 0.9, 0.1, 0.6, 0][Math.min(4, Math.floor((t - 90.1) * 9))] : 1, a = (s < 0.35 ? [0.3, 0.9, 0.5][Math.floor(s * 9)] ?? 1 : 1) * gone; void q;
  cam(g, mix(1, 1.32, clamp(s / 5)), 960, 500, () => { g.fillStyle = "#141a22"; g.fillRect(948, 560, 24, 700); plate(g, "", 960, 500, 560, 150, blend({ lamp: "#0b0e13", plate: "#0b0e13", ink: "#0b0e13" }, YELLOW, a)); }); glow(g, 960, 500, 760, "255,200,40", 0.3 * a); fog(g, 560, s * 34, 0.5 * a + 0.08, 1.2);
  const k = seg(t, 91.0, 91.9), z = 1 + (t - 91) * 0.012; if (k) cam(g, z, 960, 540, () => write(g, "Warum heißt dein Ort so?", 960, 580, 138, { color: "#ffce00", weight: 600, align: "center", alpha: k })); lens(g, t);
}

const LIST: [number, (g: Ctx, t: number) => void][] = [[0, gateShut], [8.5, along_], [14.15, card], [17.6, date_], [25.75, hall], [on("raum-offizier", 2) - 0.15, officers], [36.0, passing_], [on("raum-papier", 2) - 0.1, leader], [45.25, calendar], [51.85, drive], [59.55, beneath], [72.95, thousands], [85.4, alone]];
export const OPENING: Clip[] = [{ id: "opening", seconds: END, make: () => (g, t) => {
  const [, draw] = LIST[LIST.findLastIndex(([a]) => t >= a)]; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); draw(g, t); const v = Math.max(1 - seg(t, 0, 0.9), seg(t, 94.2, 94.95), t > 84.6 && t < 85.4 ? 1 : 0, t > 51.72 && t < 51.95 ? 1 : 0); if (v) { g.fillStyle = `rgba(0,0,0,${v})`; g.fillRect(0, 0, W, H); }
} }];
