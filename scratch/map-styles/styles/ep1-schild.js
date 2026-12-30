/** Road signs at night: every place in -ow or -itz is a small yellow place sign that throws the light back. Close up it can be read. */
import { cell, clamp, ease, grain, H, layer, MAP, mix, put, random, W } from "../common.js";
import { byWeight, HOME, outline, rivers, room, source, TEXT as T, view } from "../episode1.js";
const YELLOW = "#ffce00", ORANGE = "#ff7a1a", WHITE = "#cfe3ff", BLACK = "#14130c", FONT = "Barlow Semi Condensed";
export const name = "Ortsschild bei Nacht";
let memo;

function sign(l, x, y, w, h, r, border, color = YELLOW) {
  l.fillStyle = color; l.beginPath(); l.roundRect(x, y, w, h, r); l.fill();
  if (border > 0.3) { l.strokeStyle = BLACK; l.lineWidth = border; l.beginPath(); l.roundRect(x + border * 1.4, y + border * 1.4, w - border * 2.8, h - border * 2.8, r * 0.7); l.stroke(); }
}

/** Which names have room at town scale. They are chosen once, so that a flight does not make names jump. */
function named(ctx, d) {
  if (memo) return memo;
  const v = view(d, "ort"), take = room(), r = random(3);
  memo = d.places.map(([name, x, y, g, size, people]) => ({ name, x, y, g, size, people, own: g === 1 || g === 2, glint: r() })).sort(byWeight);
  for (const p of memo) {
    const X = v.x + p.x * v.k, Y = v.y + p.y * v.k;
    p.f = p.own ? 19 + p.size * 4 : 15 + (p.size > 2 ? 6 : 0); ctx.font = `${p.own ? 600 : 500} ${p.f}px ${FONT}`;
    // Room is given out over the whole country at town scale: signs then grow together and never overlap.
    p.w = ctx.measureText(p.name).width + (p.own ? p.f * 0.95 : 6); p.h = p.own ? p.f * 1.55 : p.f;
    p.named = take(X - p.w / 2 - 3, Y - (p.own ? p.h / 2 : p.h + 4) - 2, p.w + 6, p.h + 4);
  }
  return memo;
}

/** The view on the way from the country (0) to the town (1): the scale grows evenly, the town moves to its place. */
export function flight(d, t) {
  const [cx, cy] = cell(d, ...HOME), end = view(d, "ort"), k = MAP.k * (end.k / MAP.k) ** t, far = [MAP.x + cx * MAP.k, MAP.y + cy * MAP.k];
  return { k, x: mix(far[0], 1180, t) - cx * k, y: mix(far[1], H / 2, t) - cy * k };
}

/** `t`: country 0 to town 1; `light(x, y)`: how brightly a place (in km) is lit; `title` and `words`: how clearly the writing shows; `itz`: a colour of its own for -itz (in a still: `@land+orange`). */
export function draw(ctx, d, S, at, see) {
  const [where, tint] = (at ?? "").split("+"), itz = (tint === "orange" ? ORANGE : see?.itz) ?? YELLOW, color = (p) => (p.g === 2 ? itz : YELLOW);
  at = where;
  see ??= { t: at === "ort" ? 1 : 0, light: () => 1, title: 1, words: 1 };
  const v = flight(d, see.t), z = v.k / view(d, "ort").k, all = named(ctx, d), read = ease((see.t - 0.62) / 0.33), grow = ease((see.t - 0.1) / 0.9), near = see.t > 0.5;
  ctx.fillStyle = "#07090d"; ctx.fillRect(0, 0, W, H);
  const land = outline(d, v);
  ctx.fillStyle = "#11161e"; ctx.fill(land); ctx.strokeStyle = "#2c3746"; ctx.lineWidth = 1.2; ctx.stroke(land);
  ctx.save(); ctx.clip(land); ctx.strokeStyle = "#24435e"; ctx.lineWidth = mix(1.3, 5, grow); ctx.lineJoin = "round"; ctx.stroke(rivers(d, v)); ctx.restore();
  const lit = layer(S), top = [];
  lit.textAlign = ctx.textAlign = "center";
  for (const p of all) {
    const x = v.x + p.x * v.k, y = v.y + p.y * v.k;
    if (x < -120 || x > W + 120 || y < -40 || y > H + 40) continue;
    const a = see.light(p.x, p.y);
    if (p.own) { if (p.named && see.t > 0) top.push([p, x, y, a]); else { const s = mix(1, 1.9, grow); lit.globalAlpha = a * (0.72 + p.glint * 0.28); sign(lit, x - 2.6 * s, y - 1.7 * s, 5.2 * s, 3.4 * s, 0.6 * s, 0, color(p)); } continue; }
    const q = mix(p.g ? 2 : 0.9, 3.6, grow);
    ctx.globalAlpha = p.g ? 0.25 + 0.75 * a : 0.2 + p.glint * 0.25 + 0.3 * grow; ctx.fillStyle = p.g ? WHITE : "#7890a8"; ctx.fillRect(x - q / 2, y - q / 2, q, q);
    if (read && p.named) { ctx.globalAlpha = read; ctx.font = `500 ${p.f * z}px ${FONT}`; ctx.fillStyle = p.g ? WHITE : "#7f8ea3"; ctx.fillText(p.name, x, y - 6); }
  }
  for (const [p, x, y, a] of top.reverse()) {
    const w = Math.max(5.2, p.w * z), h = Math.max(3.4, p.h * z);
    lit.globalAlpha = a; sign(lit, x - w / 2, y - h / 2, w, h, h * 0.16, p.f * 0.075 * z * read, color(p));
    if (read) { lit.globalAlpha = read; lit.fillStyle = BLACK; lit.font = `600 ${p.f * z}px ${FONT}`; lit.fillText(p.name, x, y + p.f * z * 0.34); }
  }
  ctx.globalCompositeOperation = "lighter";
  for (const [b, a] of [[3, 0.45 * (1 - grow)], [mix(16, 26, grow), mix(0.5, 0.22, grow)]]) { if (a < 0.01) continue; ctx.filter = `blur(${b * S}px)`; ctx.globalAlpha = a; put(ctx, lit); }
  ctx.filter = "none"; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; put(ctx, lit);
  if (read) { ctx.globalAlpha = read; const g = ctx.createLinearGradient(0, 0, 640, 0); g.addColorStop(0, "rgba(7,9,13,.97)"); g.addColorStop(0.7, "rgba(7,9,13,.93)"); g.addColorStop(1, "rgba(7,9,13,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 640, H); }
  // The title is a place sign itself.
  const s = mix(1, 0.62, ease(see.t)), w = 700 * s, glow = layer(S);
  if (see.title) {
    sign(glow, 88, 130, w, 330 * s, 26 * s, 8 * s); glow.fillStyle = BLACK; glow.textAlign = "center"; glow.font = `600 ${122 * s}px ${FONT}`; T.title.forEach((t, i) => glow.fillText(t, 88 + w / 2, 130 + (142 + i * 126) * s));
    ctx.globalAlpha = 0.3 * see.title; ctx.filter = `blur(${40 * S}px)`; put(ctx, glow); ctx.filter = "none"; ctx.globalAlpha = see.title; put(ctx, glow);
  }
  ctx.textAlign = "left"; ctx.globalAlpha = see.words;
  const y = near ? 400 : 560;
  ctx.font = `600 31px ${FONT}`;
  if (itz === YELLOW) { sign(ctx, 90, y, 34, 22, 4); ctx.fillStyle = "#fff"; ctx.fillText(T.slav, 142, y + 22); }
  else { sign(ctx, 90, y, 34, 22, 4); sign(ctx, 250, y, 34, 22, 4, 0, itz); ctx.fillStyle = "#fff"; ctx.fillText("-ow", 142, y + 22); ctx.fillText("-itz", 302, y + 22); }
  ctx.fillStyle = WHITE; ctx.fillRect(102, y + 56, 10, 10); ctx.fillText(T.west, 142, y + 72);
  ctx.fillStyle = "#aebccd"; ctx.font = `500 28px ${FONT}`;
  if (near) ctx.fillText(T.ort, 90, y + 130); else { ctx.fillText(T.count, 90, y + 150); ctx.fillText(T.share, 90, y + 188); }
  ctx.fillStyle = "#748396"; ctx.font = `500 16px ${FONT}`; source(ctx, 90, near); ctx.globalAlpha = 1;
  grain(ctx, 9, 5);
}
