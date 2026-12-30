/** Two-colour print: one ink for each family of endings; the larger the dot, the more of the places round about have them. */
import { clamp, grain, H, layer, put, W } from "../common.js";
import { at as value, byWeight, ending, outline, places, rivers, room, share, source, TEXT as T, view } from "../episode1.js";
const PAPER = "#f3ecdc", RED = "#ff5038", BLUE = "#1d4fd1";
export const name = "Zweifarbdruck";
let memo;

export function draw(ctx, d, S, at) {
  const v = view(d, at), all = places(d, v).sort(byWeight), land = outline(d, v);
  memo ??= [share(d, [1, 2], 7), share(d, [3, 4], 7)];
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.clip(land); ctx.fillStyle = "#e9dfc8"; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = PAPER; ctx.lineWidth = v.near ? 9 : 2.2; ctx.lineJoin = "round"; ctx.stroke(rivers(d, v)); ctx.restore();
  // Where names will stand; both plates leave that paper free.
  const names = [], take = room();
  if (v.near) for (const p of all) {
    const f = p.g ? 24 + p.size * 5 : 14 + p.size * 3; ctx.font = `${p.g ? 700 : 500} ${f}px Space Grotesk`; const w = ctx.measureText(p.name).width;
    if (take(p.x - w / 2 - 6, p.y - f * 0.55, w + 12, f * 1.1)) names.push({ ...p, f, w });
  }
  const plate = (color, f, angle, pitch, dx, dy, words) => {
    const l = layer(S), c = Math.cos(angle), s = Math.sin(angle), n = Math.ceil(1500 / pitch);
    l.fillStyle = color; l.save(); l.translate(dx, dy); l.save(); l.clip(land); l.beginPath();
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const x = 1300 + (i * c - j * s) * pitch, y = 540 + (i * s + j * c) * pitch, gx = (x - v.x) / v.k, gy = (y - v.y) / v.k;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20 || gx < 0 || gy < 0 || gx >= d.w || gy >= d.h) continue;
      const r = 0.72 * Math.sqrt(clamp((value(f, d, gx, gy) - 0.015) / 0.5)) * pitch;
      if (r > 0.3) { l.moveTo(x + r, y); l.arc(x, y, r, 0, 7); }
    }
    l.fill(); l.restore();
    if (v.near) { l.globalCompositeOperation = "destination-out"; const g = l.createLinearGradient(0, 0, 660, 0); g.addColorStop(0, "#000"); g.addColorStop(0.8, "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); l.fillStyle = g; l.fillRect(-10, -10, 670, H + 20); l.globalCompositeOperation = "source-over"; l.fillStyle = color; }
    for (const p of names) if (p.x - p.w / 2 > 560) l.clearRect(p.x - p.w / 2 - 5, p.y - p.f * 0.52, p.w + 10, p.f * 1.04);
    words(l); l.restore();
    ctx.globalCompositeOperation = "multiply"; put(ctx, l); ctx.globalCompositeOperation = "source-over";
  };
  const s = v.near ? 0.6 : 1, y = v.near ? 420 : 560;
  const big = (l) => { l.font = `${112 * s}px Archivo Black`; l.letterSpacing = `${-4 * s}px`; T.title.forEach((t, i) => l.fillText(t, 82, 160 + (90 + i * 112) * s)); l.letterSpacing = "0px"; };
  const part = (l, own) => { for (const p of names) { if (p.x - p.w / 2 < 560) continue; const cut = p.name.length - ending(p), red = p.g === 1 || p.g === 2; l.font = `${p.g ? 700 : 500} ${p.f}px Space Grotesk`; const wa = l.measureText(p.name.slice(0, cut)).width, x = p.x - p.w / 2, b = p.y + p.f * 0.33; if (own) { if (red) l.fillText(p.name.slice(cut), x + wa, b); } else l.fillText(red ? p.name.slice(0, cut) : p.name, x, b); } };
  const pitch = v.near ? 26 : 7;
  plate(RED, memo[0], 0.26, pitch, 0, 0, (l) => { big(l); part(l, true); l.font = "50px Archivo Black"; l.fillText(T.slav, 84, y); });
  plate(BLUE, memo[1], 1.31, pitch, 3, -2, (l) => {
    big(l); part(l, false); l.font = "50px Archivo Black"; l.fillText(T.west, 84, y + 62); l.font = "500 26px Space Grotesk";
    if (v.near) l.fillText(T.ort, 86, y + 130); else { l.fillText(T.count, 86, y + 150); l.fillText(T.share, 86, y + 188); l.font = "500 21px Space Grotesk"; l.fillText("Große Punkte: jeder zweite Ort ringsum heißt so.", 86, y + 246); }
    l.font = "400 14px Space Grotesk"; source(l, 86, v.near);
  });
  grain(ctx, 24, 3);
}
