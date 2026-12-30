/** Coloured sand: one grain is 100 people, poured where they live. Cities become heaps. */
import { W, H, WORDS as T, ageT, blur, cell, CITIES, clamp, flat, hex, ramp, random } from "../common.js";
const COLOR = ramp(["#173a9e", "#2f6fd0", "#8fb4d8", "#f2e6d0", "#f5a742", "#e2562a", "#a81c2c"]);
const TABLE = hex("#d9d7d2");
export const name = "Farbiger Sand";

/** Where each grain lies, and its colour. People left over from a cell go on to the next, so none are lost. */
function grains(d) {
  const r = random(11), xs = [], ys = [], cs = [], as = [];
  let rest = 0;
  for (let i = 0; i < d.pop.length; i++) {
    if (!d.pop[i]) continue;
    rest += d.pop[i];
    const n = Math.floor(rest / 100); rest -= n * 100;
    const heap = 0.5 + Math.sqrt(d.pop[i] / 2600), age = d.age[i] / 100;
    for (let k = 0; k < n; k++) {
      const a = r() * 6.283, q = Math.sqrt(-2 * Math.log(1 - r() * 0.98)) * heap;
      const [x, y] = flat((i % d.w) + 0.5 + Math.cos(a) * q, Math.floor(i / d.w) + 0.5 + Math.sin(a) * q);
      xs.push(x); ys.push(y); as.push(age); cs.push(0.82 + r() * 0.36);
    }
  }
  return { n: xs.length, x: Float32Array.from(xs), y: Float32Array.from(ys), age: Float32Array.from(as), shade: Float32Array.from(cs) };
}

export function draw(ctx, d, S) {
  const g = grains(d), w = W * S, h = H * S, n = w * h;
  const c = new Float32Array(n * 3), count = new Float32Array(n);
  const drop = (X, Y, i) => {
    if (X < 0 || Y < 0 || X >= w || Y >= h) return;
    const o = (Y | 0) * w + (X | 0), q = COLOR(ageT(g.age[i])), s = g.shade[i];
    // The last grain lies on top.
    c[o * 3] = q[0] * s; c[o * 3 + 1] = q[1] * s; c[o * 3 + 2] = q[2] * s; count[o]++;
  };
  for (let i = 0; i < g.n; i++) {
    const X = g.x[i] * S, Y = g.y[i] * S;
    drop(X, Y, i);
    if (S > 1 && i % 2) drop(X + 1, Y, i);
    if (S > 1 && i % 3) drop(X, Y + 1, i);
  }
  // Heaps: the light comes from the upper left, over grains lying on grains.
  const heap = blur(count.map((v) => Math.min(v, 30)), w, h, 1.1 * S), broad = blur(count.map((v) => Math.min(v, 30)), w, h, 6 * S);
  const img = ctx.createImageData(w, h), p = img.data, r = random(4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, x1 = Math.min(w - 1, x + S), y1 = Math.min(h - 1, y + S), x0 = Math.max(0, x - S), y0 = Math.max(0, y - S);
    const slope = (heap[y1 * w + x1] - heap[y0 * w + x0]) * 0.12 + (broad[y1 * w + x1] - broad[y0 * w + x0]) * 0.75;
    const far = Math.max(0, y - 5 * S) * w + Math.max(0, x - 4 * S), shadow = clamp(broad[far] * 0.16 + heap[Math.max(0, y - 2 * S) * w + Math.max(0, x - 2 * S)] * 0.12, 0, 0.42);
    const noise = (r() + r() - 1) * 7;
    for (let k = 0; k < 3; k++) p[o * 4 + k] = count[o] ? c[o * 3 + k] * clamp(1.03 - slope, 0.66, 1.3) : TABLE[k] * (1 - shadow) + noise;
    p[o * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = "#23232b";
  ctx.font = "600 23px Bricolage Grotesque"; ctx.fillText(T.small, 88, 150);
  ctx.font = "800 112px Bricolage Grotesque"; ctx.letterSpacing = "-5px"; T.title.forEach((t, i) => ctx.fillText(t, 82, 318 + i * 108)); ctx.letterSpacing = "0px";
  ctx.font = "400 30px Bricolage Grotesque"; T.sub.forEach((t, i) => ctx.fillText(t, 88, 515 + i * 40));
  ctx.fillText("Ein Korn sind 100 Menschen", 88, 700);
  const q = random(9); for (let i = 0; i < 9000; i++) { const t = q(), y = q() + q() - 1; ctx.fillStyle = rgbOf(COLOR(t), 0.82 + q() * 0.36); ctx.fillRect(88 + t * 400, 770 + y * 13, 1.2, 1.2); }
  ctx.fillStyle = "#23232b"; ctx.font = "400 19px Bricolage Grotesque"; ctx.fillText(T.young, 88, 822); ctx.textAlign = "right"; ctx.fillText(T.old, 488, 822); ctx.textAlign = "left";
  ctx.font = "400 15px Bricolage Grotesque"; ctx.fillText(T.source, 88, 1020);
  ctx.font = "700 19px Bricolage Grotesque";
  for (const [n, lon, lat] of CITIES) { const [x, y] = flat(...cell(d, lon, lat)); ctx.strokeStyle = "#ffffffdd"; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.strokeText(n, x + 18, y + 6); ctx.fillText(n, x + 18, y + 6); }
}
const rgbOf = (c, s) => `rgb(${c.map((v) => Math.round(v * s)).join(",")})`;
