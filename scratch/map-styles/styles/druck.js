/** Two-colour print: one ink for how many people, one for how old. Dots, overprint and a plate that sits slightly off. */
import { W, H, WORDS as T, ageT, at, cell, CITIES, clamp, fields, flat, grain, layer, MAP, put } from "../common.js";
const PAPER = "#f3ecdc", RED = "#ff5a43", BLUE = "#1d4fd1";
export const name = "Zweifarbdruck";

export function draw(ctx, d, S) {
  const f = fields(d, 3.2);
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const plate = (color, angle, pitch, size, dx, dy, words) => {
    const l = layer(S);
    l.fillStyle = color; l.translate(dx, dy);
    const c = Math.cos(angle), s = Math.sin(angle), n = Math.ceil(1400 / pitch);
    l.beginPath();
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const x = 1400 + (i * c - j * s) * pitch, y = 540 + (i * s + j * c) * pitch;
      const gx = (x - MAP.x) / MAP.k, gy = (y - MAP.y) / MAP.k;
      if (gx < 0 || gy < 0 || gx >= d.w || gy >= d.h || at(f.land, d, gx, gy) < 0.5) continue;
      const r = size(gx, gy) * pitch;
      if (r > 0.25) { l.moveTo(x + r, y); l.arc(x, y, r, 0, 7); }
    }
    l.fill();
    // Both plates leave the names free, so that they stand on bare paper.
    l.font = "700 19px Space Grotesk";
    for (const [n, lon, lat] of CITIES) { const [x, y] = flat(...cell(d, lon, lat)); l.clearRect(x + 16, y - 13, l.measureText(n).width + 12, 25); }
    words(l);
    ctx.globalCompositeOperation = "multiply"; put(ctx, l); ctx.globalCompositeOperation = "source-over";
  };
  const big = (l) => { l.font = "112px Archivo Black"; l.letterSpacing = "-4px"; T.title.forEach((t, i) => l.fillText(t, 80, 320 + i * 106)); };
  plate(RED, 0.26, 7.4, (x, y) => 0.08 + 0.64 * clamp(ageT(at(f.age, d, x, y))) ** 1.15, 0, 0, (l) => {
    big(l);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { l.beginPath(); l.arc(92 + i * 44 + (j % 2) * 0, 742 + j * 7.4, 0.8 + (i / 8) * 4.4, 0, 7); l.fill(); for (let k = 1; k < 6; k++) { l.beginPath(); l.arc(92 + i * 44 + k * 7.4, 742 + j * 7.4, 0.8 + (i / 8) * 4.4, 0, 7); l.fill(); } }
    l.beginPath(); l.arc(1870, 60, 22, 0, 7); l.fill();
  });
  plate(BLUE, 1.31, 6.2, (x, y) => 0.7 * clamp(Math.log10(1 + at(f.pop, d, x, y) / 60) / 1.75) ** 1.35, 4, -3, (l) => {
    big(l);
    l.letterSpacing = "0px"; l.font = "500 30px Space Grotesk"; T.sub.forEach((t, i) => l.fillText(t, 88, 540 + i * 40));
    l.font = "700 21px Space Grotesk"; l.fillText(T.small.toUpperCase(), 88, 150);
    l.fillText("Rot: wie alt", 88, 716); l.font = "500 19px Space Grotesk"; l.fillText(T.young, 88, 822); l.textAlign = "right"; l.fillText(T.old, 482, 822); l.textAlign = "left";
    l.font = "700 21px Space Grotesk"; l.fillText("Blau: wie viele Menschen", 88, 880);
    l.font = "400 14px Space Grotesk"; l.fillText(T.source + T.smooth, 88, 1020);
    l.beginPath(); l.arc(1852, 60, 22, 0, 7); l.fill();
    l.font = "700 19px Space Grotesk";
    for (const [n, lon, lat] of CITIES) { const [x, y] = flat(...cell(d, lon, lat)); l.fillText(n, x + 22, y + 5); }
  });
  grain(ctx, 26, 3);
}
