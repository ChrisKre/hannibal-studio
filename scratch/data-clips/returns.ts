/**
 * Rüterberg comes back: five pictures of the same place, to set between the parts of the place names film. Drawn, like the opening, and with its tools.
 *   SET=returns node render.ts          the five clips
 * None depends on a spoken text, so each can stand wherever the script needs it.
 */
import { clamp, ease, H, mix, seg, W } from "./kit.ts";
import type { Clip, Ctx } from "./kit.ts";
import { write, YELLOW } from "./names-night.ts";
import { cam, field, fog, glow, LEAF, lens, old_, person, rnd, sky, swing, trees, village, wire } from "./opening.ts";
import { plate } from "./parts.ts";
declare const d3: any;

const FOOT = 862, year = (g: Ctx, s: string, t: number, a: number) => write(g, s, 96, 960, 96, { color: "#ffffff", weight: 600, alpha: seg(t, a, a + 0.4) });
export const ground = (g: Ctx, base: string, way: string) => { g.fillStyle = base; g.fillRect(-900, 752, W + 1800, 900); g.fillStyle = way; g.beginPath(); g.moveTo(930, 752); g.lineTo(1010, 752); g.lineTo(1900, 1500); g.lineTo(60, 1500); g.fill(); };
export const gatePosts = (g: Ctx, rise = 1) => { for (const x of [960 - LEAF - 24, 960 + LEAF]) { const h = 730 * rise; g.fillStyle = "#1c2531"; g.fillRect(x, 900 - h, 24, h); g.fillStyle = "rgba(190,206,226,.4)"; g.fillRect(x, 900 - h, 4, h); } };

// 1. The fence comes. Post by post, field by field, until the way out is a gate.
const DROPS = [1.4, 2.4, 3.3, 4.1];
function fenceComes(g: Ctx, t: number) {
  const shake = DROPS.reduce((q, a) => q + (t > a ? 7 * Math.exp(-(t - a) * 9) * Math.sin((t - a) * 70) : 0), 0);
  cam(g, mix(0.86, 1.06, ease(t / 10)), 960, 560 + shake, () => {
    const dusk = seg(t, 0, 7); sky(g, null, d3.interpolateRgb("#27324a", "#070b14")(dusk), d3.interpolateRgb("#b0705a", "#1a2738")(dusk)); glow(g, 1500, 660, 900, "255,150,90", 0.4 * (1 - dusk)); trees(g, 640, 2, 130, "#0c131e"); village(g, 742, (o) => seg(t, o * 5, o * 5 + 0.3)); fog(g, 500, t * 22, 0.7); ground(g, "#0d131b", "#1a222d");
    // From the outside in, left and right in turn.
    DROPS.forEach((a, n) => { const k = seg(t, a - 0.35, a), side = n % 2 ? 1 : -1, i = 1 - Math.floor(n / 2); if (!k) return; g.save(); g.globalAlpha = clamp(k * 3); g.drawImage(field(), 960 + side * (LEAF + 22) + (side > 0 ? i * 620 : -(i + 1) * 620), FOOT - 660 - 760 * (1 - k * k)); g.restore(); const x0 = 960 + side * (LEAF + 22) + (side > 0 ? i * 620 : -(i + 1) * 620); if (t > a) { wire(g, x0, x0 + 620 * seg(t, a, a + 0.5), 196); glow(g, x0 + 310, FOOT, 420, "190,204,224", 0.35 * Math.exp(-(t - a) * 6), 0.3); } });
    gatePosts(g, seg(t, 5.0, 5.4)); if (t > 5.5) { const open = 1 - ease((t - 6) / 2.4); g.save(); g.globalAlpha = seg(t, 5.5, 5.9); swing(g, 960 - LEAF, 1, open, 890); swing(g, 960 + LEAF, -1, open, 890); g.restore(); }
    fog(g, 720, -t * 46 + 700, 0.9, 1.3);
  }); year(g, "1967", t, 0.5); lens(g, t, 0.7);
}

// 2. The control: a person before the gate, a torch, a card, a leaf that opens just wide enough.
export function control(g: Ctx, t: number) {
  const walk = clamp(t / 2.6), out = seg(t, 5.4, 7.6), open = 0.42 * seg(t, 4.6, 5.4) * (1 - seg(t, 7.7, 8.25));
  cam(g, mix(1.08, 1.24, ease(t / 9)), 960, 600, () => {
    sky(g, [1360, 150]); trees(g, 640, 2, 130, "#0c131e"); village(g, 742, (o) => (o > 0.4 ? 1 : 0)); fog(g, 480, t * 22, 0.9); ground(g, "#0d131b", "#141c27");
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.drawImage(field(), 960 + s * (LEAF + 22) + (s > 0 ? i * 620 : -(i + 1) * 620), FOOT - 660);
    wire(g, -900, 960 - LEAF - 20, 196); wire(g, 960 + LEAF + 20, W + 900, 196); const inside = out > 0.55, who = () => { g.fillStyle = "#05070b"; person(g, mix(560, 830, walk) + 150 * out, mix(960, 846, out), mix(1.18, 0.86, out), { step: walk < 1 || (out > 0 && out < 1) ? t * 7 : 0.35, hat: 1 }); };
    if (inside) who(); swing(g, 960 - LEAF, 1, open, 890); swing(g, 960 + LEAF, -1, open, 890); gatePosts(g); glow(g, 960 - LEAF + 104, 58, 760, "255,236,196", 0.42); if (!inside) who();
    g.fillStyle = "#030508"; g.save(); g.translate(1120, 0); g.scale(-1, 1); person(g, 0, 985, 1.28, { cap: true, step: 0.3 }); g.restore(); const torch = seg(t, 2.7, 3.0) * (1 - seg(t, 4.4, 4.7)); if (torch) { g.save(); g.globalCompositeOperation = "lighter"; const b = g.createLinearGradient(1070, 730, 860, 760); b.addColorStop(0, `rgba(255,240,206,${0.75 * torch})`); b.addColorStop(1, `rgba(255,240,206,${0.1 * torch})`); g.fillStyle = b; g.beginPath(); g.moveTo(1070, 726); g.lineTo(858, 690); g.lineTo(858, 812); g.lineTo(1070, 740); g.fill(); g.restore(); glow(g, 886, 750, 170, "255,240,206", 0.7 * torch); g.fillStyle = "#efe6d0"; g.fillRect(876, 734, 34, 24); }
    fog(g, 720, -t * 46 + 700, 1, 1.3);
  }); lens(g, t, 0.78);
}

// 3. First light: the gate opens, as it does every morning, and somebody leaves.
function morning(g: Ctx, t: number) {
  const day = seg(t, 0, 6), open = ease((t - 1.6) / 3.6);
  cam(g, mix(1.26, 1.02, ease(t / 9)), 960, mix(560, 530, ease(t / 9)), () => {
    sky(g, null, d3.interpolateRgb("#0b1220", "#46607f")(day), d3.interpolateRgb("#27364b", "#e8b184")(day)); glow(g, 960, 700, 1100, "255,190,120", 0.55 * day); trees(g, 640, 2, 130, "#141d29"); village(g, 742, (o) => 1 - seg(t, 1 + o * 6, 1.2 + o * 6), "#0f1722"); fog(g, 470, t * 18, 1.5); ground(g, "#131b25", "#222d3a");
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.drawImage(field(), 960 + s * (LEAF + 22) + (s > 0 ? i * 620 : -(i + 1) * 620), FOOT - 660);
    wire(g, -900, 960 - LEAF - 20, 196); wire(g, 960 + LEAF + 20, W + 900, 196); const go = clamp((t - 3.6) / 5.4); if (go) { g.fillStyle = "#0a0f16"; person(g, 965 + 26 * Math.sin(go * 3), mix(790, 940, go), mix(0.44, 1.05, go), { step: t * 6.4, hat: 2 }); }
    swing(g, 960 - LEAF, 1, open, 890); swing(g, 960 + LEAF, -1, open, 890); gatePosts(g); fog(g, 700, -t * 40 + 700, 1.4, 1.3);
  }); lens(g, t, 0.5);
}

// 4. One post through the years: the old name is unscrewed, the new one comes, and the seasons pass over it.
function years(g: Ctx, t: number) {
  const off_ = seg(t, 2.6, 3.7), on_ = seg(t, 3.9, 4.5), hit = t > 4.5 ? 0.02 * Math.exp(-(t - 4.5) * 5) * Math.sin((t - 4.5) * 40) : 0, run = clamp((t - 5.6) / 5.4), season = run * 6, cold = run > 0 && run < 1 ? 0.5 - 0.5 * Math.cos(season * Math.PI * 2) : 0;
  sky(g, null, d3.interpolateRgb("#0d1524", "#3a4a60")(0.55 * cold), d3.interpolateRgb("#33455c", "#8d9db0")(0.55 * cold)); trees(g, 760, 13, 200, d3.interpolateRgb("#0a1018", "#5d6b7c")(0.35 * cold)); fog(g, 560, t * (run > 0 && run < 1 ? 260 : 40), 0.9, 1.2);
  cam(g, mix(1, 1.12, ease(t / 12)), 960, 500, () => {
    g.fillStyle = "#28313c"; g.fillRect(944, 430, 32, 900); const w = 1160, h = 172; g.save(); g.translate(960, 500);
    if (off_ < 1) { g.save(); g.translate(-w / 2 + 60, 0); g.rotate(0.9 * off_ * off_); g.translate(w / 2 - 60, 900 * off_ ** 2.4); plate(g, "Wendisch Wehningen", 0, 0, w, h * 0.7, old_); g.restore(); }
    if (on_) { g.save(); g.translate(0, -760 * (1 - on_)); g.rotate(hit); plate(g, "Rüterberg", 0, 0, w, h, YELLOW); g.save(); g.globalAlpha = 0.55 * run; g.fillStyle = "#4a3d18"; for (let i = 0; i < 90; i++) { if (rnd(i, 7) > run) continue; g.beginPath(); g.ellipse((rnd(i) - 0.5) * w * 0.96, (rnd(i, 1) - 0.5) * h * 1.35, 2 + 16 * rnd(i, 2) ** 3, 2 + 7 * rnd(i, 3) ** 2, rnd(i, 5) * 3, 0, 7); g.fill(); } g.restore(); g.fillStyle = "#eef4fb"; const snow = 26 * cold; if (snow > 1) { g.beginPath(); g.roundRect(-w / 2 + 14, -h * 0.775 - snow + 4, w - 28, snow, 12); g.fill(); } g.restore(); }
    g.restore();
  });
  if (cold > 0.05) { g.fillStyle = "#ffffff"; for (let i = 0; i < 260; i++) { g.globalAlpha = cold * (0.25 + 0.6 * rnd(i, 2)); const v = 260 + 420 * rnd(i, 3); g.fillRect((((rnd(i) * W + t * 180) % W) + W) % W, (rnd(i, 1) * H + t * v) % H, 3 + 4 * rnd(i, 4), 3 + 4 * rnd(i, 4)); } g.globalAlpha = 1; }
  const n = t < 4 ? "1938" : String(Math.round(mix(1938, 1989, run))); year(g, n, t, 0.6); lens(g, t, 0.72);
}

// 5. One view, four years: the border closes in. Posts, then low wire and people who leave, then the high fence, then a heavier one.
const YEARS: [number, string][] = [[0, "1945"], [6, "1952"], [13, "1967"], [19, "1988"]];
export function closingIn(g: Ctx, t: number) {
  const n = YEARS.findLastIndex(([a]) => t >= a), since = t - YEARS[n][0], knock = (a: number) => (t > a ? 6 * Math.exp(-(t - a) * 9) * Math.sin((t - a) * 70) : 0), shake = [14.2, 14.9, 15.6, 16.3, 20.4, 21.1, 21.8, 22.5].reduce((q, a) => q + knock(a), 0);
  const gone = (o: number) => (o < 0.34 ? 1 - seg(t, 9.2 + o * 6, 9.35 + o * 6) : 1), night_ = [0.25, 0.55, 0.8, 1][n];
  cam(g, mix(0.88, 1.04, ease(t / 25)), 960, 540 + shake, () => {
    sky(g, null, d3.interpolateRgb("#1f2c42", "#070b14")(night_), d3.interpolateRgb("#6d6f7c", "#1a2738")(night_)); trees(g, 640, 2, 130, "#0c131e"); village(g, 742, gone); fog(g, 500, t * 22, 0.8); ground(g, "#0d131b", "#1a222d");
    // 1945: striped posts to the left, to the right and behind the houses.
    for (let i = 0; i < 11; i++) { const back = i > 6, a = 1.2 + i * 0.32, k = seg(t, a, a + 0.25), x = back ? 420 + (i - 7) * 360 : i < 4 ? -120 + i * 170 : 1500 + (i - 4) * 210, y = back ? 700 : 830 + ((i * 37) % 50), h = back ? 62 : 176, w = back ? 7 : 16; if (!k) continue; g.save(); g.translate(x, y - 240 * (1 - k)); g.globalAlpha = clamp(k * 2) * (1 - 0.8 * seg(t, 13.4, 16)); for (let q = 0; q < 8; q++) { g.fillStyle = q % 2 ? "#b9c2cd" : "#39434f"; g.fillRect(-w / 2, -h + (q * h) / 8, w, h / 8 + 0.5); } g.restore(); }
    // 1952: a low wire fence, and a cart that leaves with people beside it.
    const low = seg(t, 6.8, 9) * (1 - seg(t, 14, 16.2)); if (low) { g.save(); g.globalAlpha = low; g.strokeStyle = "rgba(170,184,202,.8)"; g.lineWidth = 3; for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { g.fillStyle = "#4a5665"; g.fillRect(960 + s * (430 + i * 130) - 5, 700, 10, 162); } for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(960 + s * 430, 722 + r * 34); g.lineTo(960 + s * 1700, 722 + r * 34); g.stroke(); } } g.restore(); }
    const leave = clamp((t - 8.4) / 5); if (leave > 0 && leave < 1) { g.save(); g.globalAlpha = Math.min(1, leave * 6, (1 - leave) * 6); const z = mix(0.5, 1.5, leave), x = 960 + 60 * leave, y = mix(770, 1010, leave); g.translate(x, y); g.scale(z, z); g.fillStyle = "#04060a"; g.fillRect(-90, -120, 180, 56); g.fillRect(-70, -178, 62, 62); g.fillRect(-4, -160, 74, 42); g.fillRect(-46, -206, 34, 30); g.strokeStyle = "#04060a"; g.lineWidth = 9; for (const q of [-58, 58]) { g.beginPath(); g.arc(q, -38, 34, 0, 7); g.stroke(); } for (const [q, h, hat] of [[-150, 0.62, 1], [135, 0.6, 2], [185, 0.4, 0]]) person(g, q, 0, h, { step: t * 6 + q, hat }); g.restore(); }
    // 1967: the high fence and its gate. 1988: heavier posts, a second rail, brighter lamps.
    [14.2, 14.9, 15.6, 16.3].forEach((a, i) => { const k = seg(t, a - 0.35, a), side = i % 2 ? 1 : -1, r = 1 - Math.floor(i / 2), x0 = 960 + side * (LEAF + 22) + (side > 0 ? r * 620 : -(r + 1) * 620); if (!k) return; g.drawImage(field(), x0, FOOT - 660 - 760 * (1 - k * k)); if (t > a) wire(g, x0, x0 + 620 * seg(t, a, a + 0.5), 196); });
    const up = seg(t, 16.5, 16.9); if (up) { gatePosts(g, up); if (t > 16.9) { const open = 1 - ease((t - 17) / 1.7); swing(g, 960 - LEAF, 1, open, 890); swing(g, 960 + LEAF, -1, open, 890); } }
    [20.4, 21.1, 21.8, 22.5].forEach((a, i) => { const k = seg(t, a - 0.3, a), side = i % 2 ? 1 : -1, x0 = 960 + side * (LEAF + 34 + (1 - Math.floor(i / 2)) * 520); if (!k) return; for (let q = 0; q < 2; q++) { const x = x0 + side * q * 260, h = 900 * k; g.fillStyle = "#2c3744"; g.fillRect(x - 21, 900 - h, 42, h); g.fillStyle = "rgba(206,220,238,.45)"; g.fillRect(x - 21, 900 - h, 6, h); g.fillStyle = "#2c3744"; g.fillRect(Math.min(x, x + side * 260), 250, 260, 16 * k); g.fillRect(Math.min(x, x + side * 260), 560, 260, 16 * k); } glow(g, x0, 20, 620, "226,236,255", 0.5 * k); });
    fog(g, 720, -t * 46 + 700, 0.9, 1.3);
  }); write(g, YEARS[n][1], 96, 960, 96, { color: "#ffffff", weight: 600, alpha: seg(since, 0.2, 0.6) }); lens(g, t, 0.7);
}

const shotOf = (id: string, seconds: number, draw: (g: Ctx, t: number) => void): Clip => ({ id, seconds, make: () => (g, t) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); draw(g, t); const v = Math.max(1 - seg(t, 0, 0.5), seg(t, seconds - 0.5, seconds - 0.04)); if (v) { g.fillStyle = `rgba(0,0,0,${v})`; g.fillRect(0, 0, W, H); } } });
export const RETURNS: Clip[] = [shotOf("zaun-1967", 10, fenceComes), shotOf("kontrolle", 9, control), shotOf("morgen", 9, morning), shotOf("schild-jahre", 12, years), shotOf("grenze-jahre", 25, closingIn)];
