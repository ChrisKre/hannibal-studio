/** Lines of light: one line every few kilometres, as high as people live there, coloured by their age. `cam` turns and lifts the view. */
import { W, H, WORDS as T, ageT, cell, CITIES, clamp, fields, layer, put, ramp, rgb } from "../common.js";
const COLOR = ramp(["#38e1ff", "#5b8cff", "#a45cff", "#ff4d9d", "#ff8a3d", "#ffd84a"]);
export const name = "Lichtlinien";
export const STILL = { yaw: -0.3, tilt: 0.92, zoom: 1.13, x: 1310, y: 575, rise: 1, reveal: 1, words: 1 };
let memo;

export function draw(ctx, d, S, cam = STILL) {
  memo ??= fields(d, 2.6);
  const f = memo, wide = (memo.wide ??= fields(d, 5).age), STEP = 7;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), ct = Math.cos(cam.tilt), st = Math.sin(cam.tilt), D = 1500;
  const see = (x, y, z) => {
    const X = (x - d.w / 2) * cy - (y - d.h / 2) * sy, Y = (x - d.w / 2) * sy + (y - d.h / 2) * cy;
    const k = (D / (D - Y * st - z * ct)) * 1.13 * cam.zoom;
    return [cam.x + X * k, cam.y + (Y * ct - z * st) * k, k];
  };
  const lit = layer(S), rows = Math.floor(d.h / STEP);
  for (let r = 0; r < rows; r++) {
    const y = r * STEP + 3, line = [];
    const show = clamp(cam.reveal * (rows + 25) - r, 0, 25) / 25;
    if (!show) continue;
    let run = null;
    for (let x = 0; x < d.w; x += 1) {
      const o = y * d.w + x;
      if (f.land[o] < 0.5) { run = null; continue; }
      const z = 0.95 * f.pop[o] ** 0.56 * cam.rise * show;
      const q = see(x, y, z);
      if (!run) line.push((run = []));
      run.push([q[0], q[1], wide[o], q[2]]);
    }
    for (const run of line) {
      if (run.length < 3) continue;
      const path = new Path2D(); run.forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])));
      const fill = new Path2D(path); fill.lineTo(run.at(-1)[0], run.at(-1)[1] + 60); fill.lineTo(run[0][0], run[0][1] + 60);
      // What stands behind a crest is hidden by it.
      const g = lit.createLinearGradient(0, Math.min(...run.map((q) => q[1])), 0, Math.max(...run.map((q) => q[1])) + 14);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,.9)");
      lit.fillStyle = g; lit.fill(fill);
      for (let i = 0; i < run.length - 1; i += 4) {
        const part = run.slice(i, i + 5); lit.beginPath(); part.forEach((q, j) => (j ? lit.lineTo(q[0], q[1]) : lit.moveTo(q[0], q[1])));
        lit.strokeStyle = rgb(COLOR(ageT(part[0][2])), show); lit.lineWidth = 1.35 * Math.min(2, part[0][3]); lit.stroke();
      }
    }
  }
  put(ctx, lit);
  ctx.globalCompositeOperation = "lighter";
  for (const [b, a] of [[5, 0.75], [22, 0.6]]) { ctx.filter = `blur(${b * S}px)`; ctx.globalAlpha = a; put(ctx, lit); }
  // The night is laid over at the end, so that the black that hides lines does not show.
  ctx.filter = "none"; ctx.globalAlpha = 1; ctx.fillStyle = "#07070d"; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over";
  ctx.font = "500 18px Space Grotesk"; ctx.lineWidth = 1;
  for (const [n, lon, lat] of CITIES) {
    const [x, y] = cell(d, lon, lat), o = Math.round(y) * d.w + Math.round(x), z = 0.95 * f.pop[o] ** 0.56 * cam.rise;
    const a = clamp(cam.reveal * (rows + 25) - y / STEP - 15, 0, 10) / 10 * cam.words, p = see(x, y, z + 8), q = see(x, y, z + 30);
    ctx.globalAlpha = a; ctx.strokeStyle = "#ffffffaa"; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    ctx.strokeStyle = "#07070d"; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.strokeText(n, q[0] + 7, q[1] + 12); ctx.lineWidth = 1; ctx.fillStyle = "#fff"; ctx.fillText(n, q[0] + 7, q[1] + 12);
  }
  ctx.globalAlpha = cam.words; ctx.fillStyle = "#fff";
  ctx.font = "500 22px Space Grotesk"; ctx.fillText(T.small, 88, 150);
  ctx.font = "300 96px Space Grotesk"; ctx.letterSpacing = "-5px"; T.title.forEach((t, i) => ctx.fillText(t, 82, 300 + i * 108)); ctx.letterSpacing = "0px";
  ctx.font = "300 28px Space Grotesk"; ctx.fillStyle = "#c9c9da"; T.sub.forEach((t, i) => ctx.fillText(t, 88, 480 + i * 38));
  for (let i = 0; i < 400; i++) { ctx.fillStyle = rgb(COLOR(i / 400)); ctx.fillRect(88 + i, 800, 1.5, 4); }
  ctx.fillStyle = "#c9c9da"; ctx.font = "400 18px Space Grotesk"; ctx.fillText(T.young, 88, 836); ctx.textAlign = "right"; ctx.fillText(T.old, 488, 836); ctx.textAlign = "left";
  ctx.fillText("Höhe: wie viele Menschen dort leben", 88, 876);
  ctx.fillStyle = "#8a8a9c"; ctx.font = "400 15px Space Grotesk"; ctx.fillText(T.source + T.smooth, 88, 1020);
  ctx.globalAlpha = 1;
}
