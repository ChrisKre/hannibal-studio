/** Cut paper: each sheet lies where more of the places end in -ow or -itz. The edge of the pile is where these names stop. */
import { clamp, grain, H, layer, W } from "../common.js";
import { at as value, byWeight, ending, outline, places, rivers, room, share, source, TEXT as T, view } from "../episode1.js";
const SHEETS = ["#f3e6c6", "#f7c873", "#f09a4a", "#de6440", "#b23a3c", "#7c2340"], STEPS = [0.03, 0.08, 0.15, 0.25, 0.35], GROUND = "#0d4049", LAND = "#1f6a6e", CREAM = "#f6ecd2";
export const name = "Papierschnitt";
let memo;

export function draw(ctx, d, S, at) {
  const v = view(d, at), land = outline(d, v), f = (memo ??= share(d, [1, 2], 7)), shadow = (a, b, far) => { ctx.shadowColor = `rgba(20,14,16,${a})`; ctx.shadowBlur = b * S; ctx.shadowOffsetX = far * 0.6 * S; ctx.shadowOffsetY = far * S; };
  const big = v.near ? 2.4 : 1;
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, W, H);
  shadow(0.7, 34, 18); ctx.fillStyle = LAND; ctx.fill(land); shadow(0.5, 6, 4); ctx.fill(land); ctx.shadowColor = "transparent";
  ctx.save(); ctx.clip(land); ctx.strokeStyle = "#2f8287"; ctx.lineWidth = v.near ? 8 : 1.8; ctx.lineJoin = "round"; ctx.stroke(rivers(d, v)); ctx.restore();
  STEPS.forEach((from, k) => {
    const l = layer(S), w = l.canvas.width, h = l.canvas.height, img = l.getImageData(0, 0, w, h), p = img.data, c = [1, 3, 5].map((i) => parseInt(SHEETS[k].slice(i, i + 2), 16));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = (x / S - v.x) / v.k, gy = (y / S - v.y) / v.k;
      if (gx < 0 || gy < 0 || gx > d.w || gy > d.h) continue;
      const a = (value(f, d, gx, gy) - from) * 120 * S * (v.near ? 8 : 1) + 0.5;
      if (a <= 0) continue;
      const o = (y * w + x) * 4; p[o] = c[0]; p[o + 1] = c[1]; p[o + 2] = c[2]; p[o + 3] = 255 * clamp(a);
    }
    l.putImageData(img, 0, 0);
    const m = layer(S); m.save(); m.clip(land); m.drawImage(l.canvas, 0, 0, W, H); m.restore();
    shadow(0.5, 9 * big, 6 * big); ctx.drawImage(m.canvas, 0, 0, W, H); shadow(0.4, 1.6, 1.4); ctx.drawImage(m.canvas, 0, 0, W, H); ctx.shadowColor = "transparent";
  });
  const all = places(d, v).sort(byWeight);
  if (v.near) {
    const take = room();
    const set = [];
    for (const p of all) {
      const own = p.g === 1 || p.g === 2, size = own ? 20 + p.size * 4 : 14 + p.size * 3; ctx.font = `600 ${size}px Fraunces`; const w = ctx.measureText(p.name).width + (own ? size * 0.9 : 6), h = size * (own ? 1.5 : 1);
      if (p.x - w / 2 < 540) continue;
      if (!take(p.x - w / 2 - 3, p.y - h / 2 - 3, w + 6, h + 6)) { ctx.fillStyle = own ? "#fffaf0" : "rgba(10,30,34,.45)"; ctx.beginPath(); ctx.arc(p.x, p.y, own ? 5 : 2, 0, 7); ctx.fill(); continue; }
      set.push({ p, own, size, w, h });
    }
    // The names last, so that no dot lies on them.
    for (const { p, own, size, w, h } of set) {
      ctx.font = `600 ${size}px Fraunces`;
      if (own) { shadow(0.6, 6, 5); ctx.fillStyle = "#fffaf0"; ctx.fillRect(p.x - w / 2, p.y - h / 2, w, h); ctx.shadowColor = "transparent"; }
      const cut = p.name.length - (own ? ending(p) : 0), x = p.x - w / 2 + (own ? size * 0.45 : 3), dark = value(f, d, (p.x - v.x) / v.k, (p.y - v.y) / v.k) > 0.03;
      ctx.fillStyle = own || dark ? "#12323a" : "#d5e6da"; ctx.fillText(p.name.slice(0, cut), x, p.y + size * 0.33); if (own) { ctx.fillStyle = "#c8372f"; ctx.fillText(p.name.slice(cut), x + ctx.measureText(p.name.slice(0, cut)).width, p.y + size * 0.33); }
    }
  }
  const s = v.near ? 0.6 : 1, y = v.near ? 420 : 560;
  if (v.near) { const g = ctx.createLinearGradient(0, 0, 640, 0); g.addColorStop(0, GROUND); g.addColorStop(0.72, "rgba(13,64,73,.96)"); g.addColorStop(1, "rgba(13,64,73,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 640, H); }
  ctx.fillStyle = CREAM; shadow(0.6, 8, 5); ctx.font = `600 ${114 * s}px Fraunces`; ctx.letterSpacing = `${-3 * s}px`; T.title.forEach((t, i) => ctx.fillText(t, 84, 160 + (90 + i * 118) * s)); ctx.letterSpacing = "0px";
  STEPS.forEach((_, i) => { ctx.fillStyle = SHEETS[i]; ctx.beginPath(); ctx.arc(120 + i * 56, y + 20, 34, 0, 7); ctx.fill(); }); ctx.shadowColor = "transparent";
  ctx.fillStyle = CREAM; ctx.font = "400 22px Fraunces"; (v.near ? ["3 bis über 35 von 100 Orten", "enden auf -ow oder -itz"] : ["3 bis über 35 von 100 Orten enden auf -ow oder -itz"]).forEach((t, i) => ctx.fillText(t, 88, y + 96 + i * 28));
  ctx.font = "400 29px Fraunces"; if (v.near) ctx.fillText(T.ort, 88, y + 184); else { ctx.fillText(T.count, 88, y + 164); ctx.fillText(T.share, 88, y + 204); }
  ctx.globalAlpha = 0.75; ctx.font = "400 15px Fraunces"; source(ctx, 88, v.near); ctx.globalAlpha = 1;
  grain(ctx, 12, 5);
}
