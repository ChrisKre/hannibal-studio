/** Embroidery on denim: one cross-stitch for 7 x 7 km. The more people, the fuller the stitch; the thread is their age. */
import { W, H, WORDS as T, ageT, cell, CITIES, clamp, flat, layer, MAP, put, random, squares } from "../common.js";
const THREAD = ["#8fd3e8", "#cfe8d5", "#fff3d6", "#ffd166", "#ff9f45", "#f4623a", "#d7263d"];
export const name = "Stickerei";

export function draw(ctx, d, S) {
  const w = W * S, h = H * S, img = ctx.createImageData(w, h), p = img.data, r = random(2);
  // Denim: a twill of light and dark threads.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / S, v = y / S, twill = Math.sin((u + v * 0.62) * 1.75) * 9 + Math.sin(u * 2.6) * 4, slub = Math.sin(u * 0.05 + Math.sin(v * 0.013) * 3) * 3, n = (r() - 0.5) * 22, o = (y * w + x) * 4;
    p[o] = 32 + twill + slub + n; p[o + 1] = 48 + twill + slub + n; p[o + 2] = 84 + twill * 1.2 + slub + n; p[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const l = layer(S), size = 7, all = squares(d, size).filter((q) => q.share > 0.12);
  l.lineCap = "round";
  const thread = (x0, y0, x1, y1, c, width) => {
    l.lineWidth = width; l.strokeStyle = shade(c, 0.62); l.beginPath(); l.moveTo(x0, y0); l.lineTo(x1, y1); l.stroke();
    l.lineWidth = width * 0.72; l.strokeStyle = c; l.beginPath(); l.moveTo(x0 - 0.15, y0 - 0.2); l.lineTo(x1 - 0.15, y1 - 0.2); l.stroke();
    l.lineWidth = width * 0.24; l.strokeStyle = shade(c, 1.28); l.beginPath(); l.moveTo(x0 - 0.3, y0 - 0.45); l.lineTo(x1 - 0.3, y1 - 0.45); l.stroke();
  };
  const cross = (cx, cy, half, c, width) => {
    const j = () => (r() - 0.5) * 0.7;
    thread(cx - half + j(), cy + half + j(), cx + half + j(), cy - half + j(), c, width);
    thread(cx - half + j(), cy - half + j(), cx + half + j(), cy + half + j(), c, width);
  };
  const color = (t) => THREAD[Math.round(clamp(t) * (THREAD.length - 1))];
  for (const q of all) {
    const t = clamp((Math.log10(q.pop / 49) - 1) / 2.4);
    cross(MAP.x + q.x * MAP.k, MAP.y + q.y * MAP.k, 1.7 + t * 2.1, color(ageT(q.age)), 1.1 + t * 2.3);
  }
  // Words in satin stitch: slanted threads inside the letters.
  const satin = (text, x, y, font, c) => {
    const m = layer(S); m.font = font; m.letterSpacing = "-1px"; m.fillStyle = c; m.fillText(text, x, y);
    m.globalCompositeOperation = "source-atop"; m.lineWidth = 0.9;
    for (let i = -200; i < 1300; i += 2.6) { m.strokeStyle = shade(c, 0.7); m.beginPath(); m.moveTo(x + i, y + 40); m.lineTo(x + i + 60, y - 140); m.stroke(); m.strokeStyle = shade(c, 1.12); m.beginPath(); m.moveTo(x + i + 1.2, y + 40); m.lineTo(x + i + 61.2, y - 140); m.stroke(); }
    l.drawImage(m.canvas, 0, 0, W, H);
  };
  T.title.forEach((t, i) => satin(t, 84, 322 + i * 112, "900 104px Fraunces", i ? "#f4623a" : "#fff3d6"));
  THREAD.forEach((c, i) => { for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) cross(98 + i * 56 + a * 9.4, 742 + b * 9.4, 3.8, c, 3.2); });
  ctx.shadowColor = "rgba(4,8,20,.8)"; ctx.shadowBlur = 3 * S; ctx.shadowOffsetX = 1.2 * S; ctx.shadowOffsetY = 1.8 * S; put(ctx, l); ctx.shadowColor = "transparent";
  ctx.fillStyle = "#fff3d6"; ctx.font = "400 25px Fraunces"; ctx.fillText(T.small, 90, 160);
  ctx.font = "400 31px Fraunces"; T.sub.forEach((t, i) => ctx.fillText(t, 90, 545 + i * 42));
  ctx.font = "400 20px Fraunces"; ctx.fillText(T.young, 90, 808); ctx.textAlign = "right"; ctx.fillText(T.old, 486, 808); ctx.textAlign = "left"; ctx.fillText("Volle Stiche: viele Menschen", 90, 856);
  ctx.globalAlpha = 0.8; ctx.font = "400 15px Fraunces"; ctx.fillText(T.source, 90, 1020); ctx.globalAlpha = 1;
  ctx.font = "600 18px Fraunces";
  for (const [n, lon, lat] of CITIES) { const [x, y] = flat(...cell(d, lon, lat)), q = ctx.measureText(n).width; ctx.fillStyle = "#fff8e8"; ctx.shadowColor = "rgba(4,8,20,.7)"; ctx.shadowBlur = 4 * S; ctx.fillRect(x + 14, y - 14, q + 16, 27); ctx.shadowColor = "transparent"; ctx.strokeStyle = "#d7263d"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; ctx.strokeRect(x + 16.5, y - 11.5, q + 11, 22); ctx.setLineDash([]); ctx.fillStyle = "#26365c"; ctx.fillText(n, x + 22, y + 6); }
}
const shade = (c, k) => `rgb(${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).join(",")})`;
