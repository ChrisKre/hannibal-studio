/** What the drawn scenes of the film share: paper, typed words, envelope, desk, signs with dirt, water, and the plain backgrounds. */
import { clamp, ease, H, mix, seg, W } from "./kit.ts";
import type { Ctx } from "./kit.ts";
import { FACE, sheet } from "./names-night.ts";
import { blend, INK, plate, stamp, TYPE } from "./parts.ts";
import { BLACK, fog, glow, old_, rnd, trees } from "./opening.ts";

export const DIM = { lamp: "#2a250f", plate: "#2a250f", ink: "#0f0e08" };
export const all = (g: Ctx, c: string) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
/** Old paper with fibres and stains, drawn once. */
let stock: HTMLCanvasElement | undefined;
export const sheetPaper = () => { if (stock) return stock; const l = sheet(1500, 1900); l.fillStyle = "#e4d9bf"; l.fillRect(0, 0, 1500, 1900); for (let i = 0; i < 5200; i++) { l.strokeStyle = `rgba(${rnd(i) > 0.5 ? "255,250,232" : "110,88,54"},${0.05 + 0.1 * rnd(i, 1)})`; l.lineWidth = 1; const x = rnd(i, 2) * 1500, y = rnd(i, 3) * 1900; l.beginPath(); l.moveTo(x, y); l.lineTo(x + (rnd(i, 4) - 0.5) * 26, y + (rnd(i, 5) - 0.5) * 26); l.stroke(); } for (let i = 0; i < 9; i++) { const x = rnd(i, 6) * 1500, y = rnd(i, 7) * 1900, r = 160 + 300 * rnd(i, 8), s = l.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, "rgba(140,104,52,.13)"); s.addColorStop(1, "rgba(140,104,52,0)"); l.fillStyle = s; l.fillRect(0, 0, 1500, 1900); } return (stock = l.canvas); };
/** Typed as by a machine: every letter a little off its line, some struck harder. */
export const strike = (g: Ctx, s: string, x: number, y: number, size: number, n: number, o: { bold?: boolean; color?: string } = {}) => { g.font = `${o.bold ? 700 : 400} ${size}px ${TYPE}`; g.textBaseline = "alphabetic"; g.textAlign = "left"; const w = g.measureText("m").width; for (let i = 0; i < Math.min(n, s.length); i++) { g.save(); g.globalAlpha *= 0.78 + 0.22 * rnd(i, size); g.fillStyle = o.color ?? INK; g.fillText(s[i], x + i * w, y + (rnd(i, 3) - 0.5) * size * 0.07); g.restore(); } return w; };
export const lampOver = (g: Ctx, x: number, y: number, r: number, a = 0.5) => glow(g, x, y, r, "255,204,132", a);
export function envelope(g: Ctx, x: number, y: number, s: number, turn: number, o: { secret?: number; open?: number; letter?: number } = {}) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 40; g.shadowOffsetY = 18;
  if (o.open) { g.fillStyle = "#a88d5c"; g.beginPath(); g.moveTo(-330, -210); g.lineTo(0, -210 - 210 * o.open); g.lineTo(330, -210); g.fill(); } g.fillStyle = "#8f774c"; g.fillRect(-330, -210, 660, 420); g.shadowColor = "transparent";
  if (o.letter !== undefined) { g.save(); g.beginPath(); g.rect(-900, -2000, 1800, 2205); g.clip(); g.drawImage(sheetPaper(), 0, 0, 1500, 1000, -300, -205 - 620 * o.letter, 600, 400); g.fillStyle = "rgba(60,50,34,.5)"; for (let i = 0; i < 7; i++) g.fillRect(-250, -150 - 620 * o.letter + i * 40, 500 - 170 * rnd(i, 6), 9); g.restore(); }
  g.fillStyle = "#c3a874"; g.beginPath(); g.moveTo(-330, 210); g.lineTo(-330, -210); g.lineTo(0, o.letter === undefined ? -210 : 40); g.lineTo(330, -210); g.lineTo(330, 210); g.fill(); if (o.letter === undefined) { g.fillRect(-330, -210, 660, 420); g.strokeStyle = "rgba(80,58,24,.35)"; g.lineWidth = 3; g.strokeRect(-322, -202, 644, 404); g.fillStyle = "rgba(60,46,24,.55)"; for (let i = 0; i < 3; i++) g.fillRect(-60, 20 + i * 44, 270 - i * 60, 8); } else { g.strokeStyle = "rgba(80,58,24,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-330, -210); g.lineTo(0, 40); g.lineTo(330, -210); g.stroke(); }
  if (o.secret) stamp(g, "Geheim", -150, -100, 62, o.secret); g.restore();
}
export const wood = (g: Ctx) => { all(g, "#1c120b"); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${i % 2 ? "0,0,0" : "120,78,42"},${0.08 + 0.12 * rnd(i, 2)})`; g.lineWidth = 2 + 5 * rnd(i, 3); const y = -80 + i * 22; g.beginPath(); g.moveTo(-300, y); g.bezierCurveTo(500, y + 30 * (rnd(i) - 0.5), 1300, y + 40 * (rnd(i, 1) - 0.5), W + 300, y); g.stroke(); } };
export const grime = (g: Ctx, w: number, z: number, seed = 0) => { for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(40,30,8,${0.05 + 0.13 * rnd(i, 4 + seed)})`; g.beginPath(); g.ellipse((rnd(i, seed) - 0.5) * w, (rnd(i, 1 + seed) - 0.5) * z, 3 + 24 * rnd(i, 2) ** 3, 2 + 12 * rnd(i, 3) ** 3, rnd(i, 5) * 3, 0, 7); g.fill(); } };
/** A place sign as a thing: post, plate, dirt, a light that falls on it. `lit` 0 dark to 1 bright; `words` false leaves the plate empty. */
export function thing(g: Ctx, name: string, x: number, y: number, w: number, size: number, lit: number, o: { post?: boolean; words?: boolean; seed?: number; ink?: number } = {}) {
  const h = size * 1.55, tone = blendTo(lit); g.save(); g.translate(x, y); if (o.post !== false) { g.fillStyle = "#1d242d"; g.fillRect(-size * 0.07, h / 2 - 6, size * 0.14, 1400); g.fillStyle = "rgba(190,206,226,.16)"; g.fillRect(-size * 0.07, h / 2 - 6, size * 0.03, 1400); }
  plate(g, "", 0, 0, w, size, tone); if (o.words !== false) { g.font = `600 ${size}px ${FACE}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = `rgba(20,19,12,${o.ink ?? 1})`; g.fillText(name, 0, size * 0.34); }
  g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h * 0.16); g.clip(); grime(g, w, h, o.seed ?? 0); g.restore(); g.restore();
}
const blendTo = (k: number) => blend(DIM, old_, clamp(k));
/** Night behind a sign: a line of trees and fog. */
export function dusk(g: Ctx, t: number, seed = 13, y = 960) { all(g, BLACK); trees(g, y, seed, 200, "#0a0f17"); fog(g, y - 330, t * 50, 0.8, 1.25); }
/** Water that glitters between y and the lower edge. */
export function water(g: Ctx, t: number, y: number, x = 960, wide = 420, low = "#070c13") { const w = g.createLinearGradient(0, y, 0, H); w.addColorStop(0, "#2a4058"); w.addColorStop(1, low); g.fillStyle = w; g.fillRect(-900, y, W + 1800, H + 600); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 80; i++) { const q = i / 80, f = 0.35 + 0.65 * rnd(i, Math.floor(t * 6)), v = 60 + q * wide; g.fillStyle = `rgba(178,204,234,${0.2 * f})`; g.fillRect(x - (v * f) / 2 + 60 * (rnd(i, 9) - 0.5), y + 6 + q * q * (H - y), v * f, 2 + q * 2); } g.restore(); }
/** The edges of a picture sink into the dark. */
export function edges(g: Ctx, a = 0.95, x = 960, y = 540, r = 1120, rgb = "8,5,2") { const d = g.createRadialGradient(x, y, r * 0.2, x, y, r); d.addColorStop(0, `rgba(${rgb},0)`); d.addColorStop(1, `rgba(${rgb},${a})`); g.fillStyle = d; g.fillRect(0, 0, W, H); }
void [ease, mix, seg];
