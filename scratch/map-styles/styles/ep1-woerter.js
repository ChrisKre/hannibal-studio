/** A map of words: the country is written in the endings of its places; close up the names stand there in full. */
import { H, W } from "../common.js";
import { byWeight, ending, outline, places, rivers, room, source, TEXT as T, view } from "../episode1.js";
const INK = "#16161a", COLOR = ["#a9a7a2", "#e4002b", "#ff6a13", "#1746d1", "#0a93c4"];
export const name = "Wortkarte";

export function draw(ctx, d, S, at) {
  const v = view(d, at), all = places(d, v).sort(byWeight), take = room();
  ctx.fillStyle = "#f4f2ed"; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = "#fff"; const land = outline(d, v); ctx.fill(land); ctx.clip(land); ctx.strokeStyle = "#cfe0ea"; ctx.lineWidth = v.near ? 7 : 1.6; ctx.lineJoin = "round"; ctx.stroke(rivers(d, v)); ctx.restore();
  if (!v.near) {
    ctx.fillStyle = "#c9c6bf"; for (const p of all) if (!p.g) ctx.fillRect(p.x - 0.4, p.y - 0.4, 0.8, 0.8);
    const lit = all.filter((p) => p.g), words = ["", "ow", "itz", "ingen", "heim"];
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    // Large words where there is room, small ones in what is left, a dot for the rest: every place leaves a mark.
    for (const p of lit) for (const f of [15, 11, 8, 0]) {
      ctx.fillStyle = COLOR[p.g];
      if (!f) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.1, 0, 7); ctx.fill(); break; }
      ctx.font = `700 ${f}px Inter Tight`; const w = ctx.measureText(words[p.g]).width;
      if (take(p.x - w / 2 - 0.6, p.y - f * 0.36, w + 1.2, f * 0.72)) { ctx.fillText(words[p.g], p.x, p.y); break; }
    }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  } else {
    // First the dots, so that none lies on a name.
    const set = [];
    for (const p of all) {
    const f = p.g ? 26 + p.size * 5 : 15 + p.size * 3, cut = p.name.length - ending(p), a = p.name.slice(0, cut), b = p.g ? p.name.slice(cut) : "";
    ctx.font = `${p.g ? 700 : 400} ${f}px Inter Tight`; const wa = ctx.measureText(a).width, w = wa + ctx.measureText(b).width;
    if (take(p.x - w / 2 - 4, p.y - f * 0.5, w + 8, f)) set.push({ ...p, a, b, wa, w, f });
    else { ctx.fillStyle = COLOR[p.g]; ctx.beginPath(); ctx.arc(p.x, p.y, p.g ? 4 : 1.6, 0, 7); ctx.fill(); }
    }
    for (const { a, b, wa, w, f, ...p } of set) {
    ctx.font = `${p.g ? 700 : 400} ${f}px Inter Tight`; ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.lineJoin = "round"; if (p.g) ctx.strokeText(p.name, p.x - w / 2, p.y + f * 0.34);
    ctx.fillStyle = p.g ? INK : COLOR[0]; ctx.fillText(a, p.x - w / 2, p.y + f * 0.34); ctx.fillStyle = COLOR[p.g]; ctx.fillText(b, p.x - w / 2 + wa, p.y + f * 0.34);
    }
  }
  if (v.near) { const g = ctx.createLinearGradient(0, 0, 640, 0); g.addColorStop(0, "#f4f2ed"); g.addColorStop(0.68, "rgba(244,242,237,.95)"); g.addColorStop(1, "rgba(244,242,237,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 640, H); }
  const s = v.near ? 0.62 : 1;
  ctx.fillStyle = INK; ctx.font = `900 ${126 * s}px Inter Tight`; ctx.letterSpacing = `${-6 * s}px`; T.title.forEach((t, i) => ctx.fillText(t, 82, 160 + (92 + i * 122) * s)); ctx.letterSpacing = "0px";
  const y = v.near ? 420 : 560; let x = 88;
  ctx.font = "900 62px Inter Tight"; ctx.letterSpacing = "-2px"; for (const [t, c] of [["-ow", 1], ["-itz", 2]]) { ctx.fillStyle = COLOR[c]; ctx.fillText(t, x, y); x += ctx.measureText(t).width + 26; } x = 88;
  for (const [t, c] of [["-ingen", 3], ["-heim", 4]]) { ctx.fillStyle = COLOR[c]; ctx.fillText(t, x, y + 70); x += ctx.measureText(t).width + 26; } ctx.letterSpacing = "0px";
  ctx.fillStyle = INK; ctx.font = "500 28px Inter Tight";
  if (v.near) ctx.fillText(T.ort, 88, y + 140); else { ctx.fillText(T.count, 88, y + 160); ctx.fillText(T.share, 88, y + 200); }
  ctx.fillStyle = "#77746d"; ctx.font = "400 15px Inter Tight"; source(ctx, 88, v.near);
}
