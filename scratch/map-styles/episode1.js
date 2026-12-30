/** What the looks of the first episode share: two views, the outline, the groups of endings, names that do not cover each other. */
import { at, blur, cell, H, MAP, W } from "./common.js";

export const TEXT = {
  title: ["Warum heißt", "dein Ort so?"],
  slav: "-ow und -itz", west: "-ingen und -heim",
  count: "3.071 Orte enden auf -ow oder -itz.", share: "95 % davon liegen östlich von 11° Ost.",
  ort: "Rund um Lüchow im Wendland",
  source: ["Daten: Overture Maps, © OpenStreetMap-Mitwirkende (ODbL).", "Umriss und Flüsse: Natural Earth."],
};
export const HOME = [11.15, 52.97];
const NEAR = 17;

/** Land: all of Germany, as in the other styles. Ort: about 110 km across, round Lüchow. */
export function view(d, name) {
  if (name !== "ort") return { near: false, k: MAP.k, x: MAP.x, y: MAP.y };
  const [cx, cy] = cell(d, ...HOME);
  return { near: true, k: NEAR, x: 1180 - cx * NEAR, y: H / 2 - cy * NEAR };
}
export const to = (v, x, y) => [v.x + x * v.k, v.y + y * v.k];
const trace = (v, lines, close) => {
  const p = new Path2D();
  for (const l of lines) { l.forEach(([x, y], i) => (i ? p.lineTo(...to(v, x, y)) : p.moveTo(...to(v, x, y)))); if (close) p.closePath(); }
  return p;
};
export const outline = (d, v) => trace(v, d.outline, true);
export const rivers = (d, v) => trace(v, d.rivers, false);

/** Places as objects, those in the picture only. `g`: 1 -ow, 2 -itz, 3 -ingen, 4 -heim, 0 other; `size`: 4 city to 1 hamlet. */
export function places(d, v) {
  return d.places.map(([name, x, y, g, size, people]) => { const p = to(v, x, y); return { name, x: p[0], y: p[1], g, size, people }; }).filter((p) => p.x > -60 && p.x < W + 60 && p.y > -30 && p.y < H + 30);
}

/** Of 100 places round about, how many have one of these endings: 0 to 1, smoothed over `sigma` km. */
export function share(d, groups, sigma) {
  const all = new Float32Array(d.w * d.h), some = new Float32Array(d.w * d.h);
  for (const [, x, y, g] of d.places) { const o = Math.min(d.h - 1, Math.floor(y)) * d.w + Math.min(d.w - 1, Math.floor(x)); if (o < 0) continue; all[o]++; if (groups.includes(g)) some[o]++; }
  const a = blur(all, d.w, d.h, sigma), s = blur(some, d.w, d.h, sigma);
  return s.map((q, i) => q / (a[i] + 0.002));
}
/** The sources in one line, or in two where the map comes close to them. */
export const source = (ctx, x, near) => (near ? T2(ctx, x) : ctx.fillText(TEXT.source.join(" "), x, 1020));
const T2 = (ctx, x) => TEXT.source.forEach((t, i) => ctx.fillText(t, x, 998 + i * 22));
export { at };

/** Gives out room: `take(x, y, w, h)` is false where something stands already. */
export function room(cellSize = 40) {
  const m = new Map();
  return (x, y, w, h) => {
    const ks = [];
    for (let i = Math.floor(x / cellSize); i <= Math.floor((x + w) / cellSize); i++) for (let j = Math.floor(y / cellSize); j <= Math.floor((y + h) / cellSize); j++) {
      const k = i * 1000 + j; ks.push(k);
      for (const b of m.get(k) ?? []) if (x < b[0] + b[2] && b[0] < x + w && y < b[1] + b[3] && b[1] < y + h) return false;
    }
    for (const k of ks) m.has(k) ? m.get(k).push([x, y, w, h]) : m.set(k, [[x, y, w, h]]);
    return true;
  };
}
/** First the endings, then the larger places. */
export const byWeight = (a, b) => (b.g === 1 || b.g === 2) - (a.g === 1 || a.g === 2) || b.size - a.size || b.people - a.people || (a.name < b.name ? -1 : 1);
export const ending = (p) => [0, 2, 3, 5, 4][p.g];
