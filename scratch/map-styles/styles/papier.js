/** Cut paper: every sheet is a year and a half of age. The young cities stay open like holes, the old land piles up. */
import { W, H, WORDS as T, at, cell, CITIES, clamp, fields, flat, grain, layer, MAP, mix } from "../common.js";
export const SHEETS = ["#12545c", "#2f8583", "#8fbfa6", "#f1e3bf", "#f3b27a", "#e27a55", "#b8433f"];
export const STEPS = [0, 42, 43.5, 45, 46.5, 48, 49.5];
const GROUND = "#0c3d46", INK = "#f6ecd2";
export const name = "Papierschnitt";
/** `lift`: how high each sheet still hovers (0 lies, 1 out of sight); `light`: where the shadows fall, in radians; `x`, `zoom`: the view. */
export const STILL = { lift: STEPS.map(() => 0), light: 0.98, words: 1, flags: 1, zoom: 1, x: 0 };
let memo;

/** Each sheet cut once: from its age upwards, inside Germany. */
function cut(d, S) {
  if (memo?.S === S) return memo.sheets;
  const f = fields(d, 6);
  const sheets = STEPS.map((from, k) => {
    const l = layer(S), w = l.canvas.width, h = l.canvas.height, img = l.getImageData(0, 0, w, h), p = img.data;
    const c = [1, 3, 5].map((i) => parseInt(SHEETS[k].slice(i, i + 2), 16));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = (x / S - MAP.x) / MAP.k, gy = (y / S - MAP.y) / MAP.k;
      if (gx < 0 || gy < 0 || gx > d.w || gy > d.h) continue;
      const land = (at(f.land, d, gx, gy) - 0.5 - k * 0.03) * 5 * S;
      if (land <= 0) continue;
      const a = k ? Math.min(land, (at(f.age, d, gx, gy) - from) * 7 * S + 0.5) : land;
      if (a <= 0) continue;
      const o = (y * w + x) * 4; p[o] = c[0]; p[o + 1] = c[1]; p[o + 2] = c[2]; p[o + 3] = 255 * clamp(a);
    }
    l.putImageData(img, 0, 0);
    return l.canvas;
  });
  memo = { S, sheets };
  return sheets;
}

/** `S`: pixels per unit; `fine`: how much finer the sheets are cut, for a view that comes close. */
export function draw(ctx, d, S, see = STILL, fine = 1) {
  const sheets = cut(d, S * fine), mx = MAP.x + (d.w * MAP.k) / 2, my = H / 2, lx = Math.cos(see.light), ly = Math.sin(see.light);
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(mx + see.x, my); ctx.scale(see.zoom, see.zoom); ctx.translate(-mx, -my);
  const shadow = (a, blur, far) => { ctx.shadowColor = `rgba(0,18,22,${a})`; ctx.shadowBlur = blur * S * see.zoom; ctx.shadowOffsetX = far * lx * S * see.zoom; ctx.shadowOffsetY = far * ly * S * see.zoom; };
  sheets.forEach((c, k) => {
    const up = see.lift[k];
    if (up >= 1) return;
    ctx.save();
    ctx.globalAlpha = clamp((1 - up) * 3);
    ctx.translate(mx, my - up * 150); ctx.scale(1 + up * 0.3, 1 + up * 0.3); ctx.rotate((k % 2 ? 1 : -1) * up * 0.09); ctx.translate(-mx, -my);
    if (k === 0) { shadow(0.75, 38, 24); ctx.drawImage(c, 0, 0, W, H); }
    shadow(mix(0.55, 0.3, clamp(up * 3)), 9 + up * 90, 7.2 + up * 190); ctx.drawImage(c, 0, 0, W, H);
    if (up < 0.02) { shadow(0.4, 1.5, 1.6); ctx.drawImage(c, 0, 0, W, H); }
    ctx.restore();
  });
  ctx.font = "600 19px Fraunces";
  CITIES.forEach(([n, lon, lat], i) => {
    const show = clamp(see.flags * (CITIES.length + 2) - i, 0, 1), [x, y] = flat(...cell(d, lon, lat)), w = ctx.measureText(n).width + 20;
    if (!show) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(show, 1); ctx.globalAlpha = show;
    shadow(0.6, 5, 3.6);
    ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, -14); ctx.lineTo(12 + w, -14); ctx.lineTo(12 + w, 14); ctx.lineTo(12, 14); ctx.fill();
    ctx.shadowColor = "transparent"; ctx.fillStyle = "#12323a"; ctx.fillText(n, 21, 6);
    ctx.restore();
  });
  ctx.restore();
  ctx.globalAlpha = see.words; ctx.fillStyle = INK; ctx.font = "400 27px Fraunces"; ctx.fillText(T.small, 92, 160);
  shadow(0.6, 8, 5.8);
  ctx.font = "600 108px Fraunces"; ctx.letterSpacing = "-3px"; T.title.forEach((t, i) => ctx.fillText(t, 86, 322 + i * 112)); ctx.letterSpacing = "0px";
  SHEETS.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(122 + i * 58, 740, 36, 0, 7); ctx.fill(); });
  ctx.shadowColor = "transparent"; ctx.fillStyle = INK;
  ctx.font = "400 31px Fraunces"; T.sub.forEach((t, i) => ctx.fillText(t, 90, 520 + i * 42));
  ctx.font = "400 21px Fraunces"; ctx.fillText("unter 42 Jahre", 88, 820); ctx.textAlign = "right"; ctx.fillText("ab 49,5", 508, 820); ctx.textAlign = "left";
  ctx.font = "400 15px Fraunces"; ctx.globalAlpha = 0.75 * see.words; ctx.fillText(T.source + T.smooth, 90, 1020); ctx.globalAlpha = 1;
  grain(ctx, 13, 5);
}
