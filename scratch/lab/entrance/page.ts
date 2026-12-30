/**
 * Young Scipio's entrance (episode 5, `sohn-ritt` and `sohn-name`), drawn with the studio's own renderer. The studio's
 * plan for an empty scene is filled with riders and men worked out here; one thing is new: a sheet nobody sees, cut out as
 * a commander, that stands at the young man's feet and throws the long shadow. ?only=card: the same without it.
 */
import * as T from "three";
import { AIR } from "/web/block-material.ts";
import { loadSceneFile } from "/web/scene-load.ts";
import { drawFrame } from "/web/frame.ts";
import { momentOf } from "/scene/model.ts";
import { figure } from "/lab/figure.ts";
const q0 = new URLSearchParams(location.search), PLAIN = q0.get("only") === "card";
const W = 1920, H = 1080, MPU = 3.125, CUT = 27.2, END = 49;
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (t: number, a: number, b: number) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const h = (i: number, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453; return s - Math.floor(s); };
const NAME = 36.9;
const script: any = { title: "Auftritt", beats: [{ id: "ritt", text: "x", see: "the ride" }, { id: "name", text: "x", see: "the name" }] };
const file: any = {
  format: 1, title: "Auftritt", script: "still", stage: "ticino", timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a trial" },
  time: [{ at: "0", light: "day", hour: "unknown", assume: "no source gives the hour" }, { at: `${CUT}`, light: "golden", hour: "evening", assume: "no source gives the hour" }],
  camera: [{ at: "0", look: [0, 0], width_km: 4 }], sign_style: "ribbon",
  groups: [], texts: [], realms: [], troops: [{ at: "0", look: "men" }],
  signs: [{ id: "sohn", sign: "intro", from: `${NAME}`, to: `${END + 3}`, on: [-330 * MPU, -238 * MPU], beside: "below", of: "rome", words: "Publius Cornelius Scipio", lines: [{ words: "der Sohn, achtzehn Jahre alt", facts: ["son-saves-father"] }] }],
};

// ---- The ride, worked out once from its first second, in fixed steps. Lengths are layout units.
type R = { side: string; x: number; y: number; vx: number; vy: number; h: number; walked: number; k: number; r0: number; a0: number; home: [number, number]; late: number; run: number; war: number };
const C: [number, number] = [215, 18], DT = 1 / 30, STEPS = Math.round(CUT / DT) + 2, SON = 0;
const rs: R[] = [];
const add = (side: string, x: number, y: number, hd: number, more: Partial<R> = {}) => rs.push({ side, x, y, vx: 0, vy: 0, h: hd, walked: 0, k: rs.length, r0: 0, a0: 0, home: [x, y], late: 0, run: -1, war: 0, ...more });
add("rome", -238, -6, 0);
for (let r = 0; r < 5; r++) for (let f = 0; f < 9; f++) add("rome", -318 - r * 34 + 11 * h(r * 9 + f, 1), (f - 4) * 28 + 9 * h(r * 9 + f, 2), 0, { late: 0.5 + r * 0.32 + 1.3 * h(r * 9 + f, 3) });
const GUARD = rs.length; for (const [x, y] of [[-20, 24], [24, 12], [2, -34]] as const) add("rome", C[0] + x * 1.25, C[1] + y * 1.25, Math.atan2(y, x), { war: 0.8 });
const FOE = rs.length; for (let i = 0; i < 66; i++) { const ring = i % 3, r0 = 98 + ring * 32 + 9 * h(i, 5), a0 = (i / 66) * 2 * Math.PI + 0.1 * h(i, 6); add("carthage", C[0] + r0 * Math.cos(a0), C[1] + r0 * Math.sin(a0), a0 + Math.PI / 2, { r0, a0 }); }
const track: Float32Array[] = [], N = 6;
const GO = 12, FOLLOW = 15.6;
for (let s = 0; s < STEPS; s++) {
  const t = s * DT, son = rs[SON]!, keep = new Float32Array(rs.length * N);
  for (const p of rs) {
    let [tx, ty, top] = [p.home[0], p.home[1], 0], acc = 40;
    if (p.k === SON) {
      // He rides up and down before his men, looks across, and goes.
      if (t < GO) { const u = t < 6.4 ? 0 : Math.sin(((t - 6.4) / (GO - 6.4)) * 2 * Math.PI); ty = p.home[1] + 78 * u; tx = p.home[0] + 6; top = t < 6.4 ? 0 : 34; }
      else { tx = C[0] - 42; ty = C[1] - 6; top = 33; acc = 22; }
    } else if (p.k < GUARD) {
      if (t > FOLLOW + p.late) { const a = 2 * Math.PI * h(p.k, 8), r = 62 + 60 * h(p.k, 9); tx = C[0] + r * Math.cos(a); ty = C[1] + r * Math.sin(a); top = 34; acc = 26; }
    } else if (p.k < FOE) { p.h += 0.25 * Math.sin(t * 0.8 + p.k * 2) * DT; }
    else {
      const d = Math.hypot(p.x - son.x, p.y - son.y);
      if (p.run < 0 && t > GO + 3 && (d < 74 + 36 * h(p.k, 7) || rs.some((o) => o.run >= 0 && t - o.run > 0.5 + 0.9 * h(p.k, 10) && o.k >= FOE && Math.hypot(o.x - p.x, o.y - p.y) < 40))) p.run = t;
      if (p.run >= 0) { const [ax, ay] = [p.x - C[0], p.y - C[1]], l = Math.hypot(ax, ay) || 1, away = [ax / l + 0.75, ay / l + 0.35 * Math.sign(ay)]; tx = p.x + 90 * away[0]!; ty = p.y + 90 * away[1]!; top = 33; acc = 45; }
      else { const w = 15 / p.r0, a = p.a0 + w * t + 0.05 * Math.sin(t * 0.6 + p.k), r = p.r0 + 8 * Math.sin(t * 0.7 + p.k * 1.7); tx = C[0] + r * Math.cos(a); ty = C[1] + r * Math.sin(a); top = 24; }
    }
    let [dx, dy] = [tx - p.x, ty - p.y]; const D = Math.hypot(dx, dy) || 1, v = Math.min(top, D * 1.6); [dx, dy] = [(dx / D) * v, (dy / D) * v];
    // Nobody rides through another, nor over the consul.
    if (top > 0) { for (const o of rs) if (o !== p) { const [ax, ay] = [p.x - o.x, p.y - o.y], l = Math.hypot(ax, ay); if (l < 29 && l > 0.01) { const f = (29 - l) * 2.6; dx += (ax / l) * f; dy += (ay / l) * f; } }
      const [ax, ay] = [p.x - C[0], p.y - C[1]], l = Math.hypot(ax, ay) || 1; if (l < 44) { dx += (ax / l) * (44 - l) * 3; dy += (ay / l) * (44 - l) * 3; } }
    const [ex, ey] = [dx - p.vx, dy - p.vy], e = Math.hypot(ex, ey) || 1, f = Math.min(1, (acc * DT) / e); p.vx += ex * f; p.vy += ey * f;
  }
  for (const p of rs) {
    p.x += p.vx * DT; p.y += p.vy * DT; const v = Math.hypot(p.vx, p.vy); p.walked += v * DT;
    const near = p.k >= FOE && p.run < 0; let want = p.h; if (v > 3) want = Math.atan2(p.vy, p.vx); else if (p.k < GUARD && p.k !== SON && t < FOLLOW) want = 0; else if (p.k < GUARD && t > 20) want = p.k === SON ? Math.atan2(C[1] - p.y, C[0] - p.x) : Math.atan2(p.y - C[1], p.x - C[0]);
    p.h += Math.atan2(Math.sin(want - p.h), Math.cos(want - p.h)) * Math.min(1, 5 * DT); p.war += ((near ? 0.55 : p.k === SON && t > 18 && t < 23 ? 1 : p.k >= GUARD && p.k < FOE ? (t < 21 ? 0.8 : 0) : 0) - p.war) * 2 * DT;
    keep.set([p.x, p.y, p.h, p.walked, v, p.war], p.k * N);
  }
  track.push(keep);
}

const { scene, assets } = await loadSceneFile(file, script, null, {}, { ritt: CUT, name: END - CUT + 4 });
const view: any = assets.blocks, r: any = view.r;
// The wood keeps clear of the riders and of the army; it stays at the edges.
{ const p: [number, number][] = []; for (let x = -560; x <= 620; x += 22) for (let y = -300; y <= 330; y += 22) if (h(x, y) < 0.97 || Math.abs(y) < 200) p.push([x * MPU, y * MPU]); r.plant(p); }
await view.load(["publius-scipio", "scipio-africanus"]);
const ground = (x: number, y: number): number => r.on.height(x * MPU, y * MPU);
const BIG = 1.6, RL = 24 * 0.66 * MPU * BIG, FL = 14 * 0.66 * MPU * 1.12;
const rider = (x: number, y: number, hd: number, k: number, side: string, walked: number, v: number, war: number, shown = 1, size = 1) => ({ of: "x/0", x: x * MPU, y: y * MPU, z: ground(x, y) + 15, h: -hd, L: RL * size, W: RL * 0.55, H: 30, side, mark: "slash", part: [0, 0, 1, 1], front: 1, act: { kind: "rider", id: k, rank: 0, unit: side === "rome" ? 1 : 2, shown, walked: walked * MPU, go: cl(v / 12), war, flee: 0, lunge: 0, pace: (v * MPU) / RL * 1.6 } });

// ---- The evening: the army stands in rows before the two.
const FATHER: [number, number] = [-384, -168], BOY: [number, number] = [-306, -206], SHADOW = (46 * Math.PI) / 180;
const men: any[] = [];
{ const [ux, uy] = [Math.cos(SHADOW), Math.sin(SHADOW)], look = Math.atan2(-uy, -ux); let k = 0;
  for (const [a0, b0] of [[150, -300], [290, -300], [430, -300], [570, -300], [150, -470], [290, -470], [430, -470], [570, -470], [430, -640], [240, 300], [380, 300], [520, 300], [660, 300], [380, 470], [520, 470], [795, -170], [795, 0], [795, 170]] as const) for (let i = 0; i < 7; i++) for (let j = 0; j < 11; j++) {
    const [a, b] = [a0 + i * 12.8, b0 + (j - 5) * 12.4], [x, y] = [BOY[0] + a * ux - b * uy, BOY[1] + a * uy + b * ux]; k++;
    if (Math.abs(x) > 700 || Math.abs(y) > 480) continue;
    men.push({ of: "h/0", x: x * MPU, y: y * MPU, z: ground(x, y) + 12, h: -look + 0.06 * (h(k, 3) - 0.5), L: FL, W: FL, H: 22, side: "rome", mark: "x", part: [0, 0, 1, 1], front: i === 0 ? 1 : 0, act: { kind: "man", id: 5000 + k, rank: i, unit: 9, shown: 1, walked: 0, go: 0, war: 0, flee: 0, lunge: 0 } });
  } }

// ---- The long shadow.
const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 1536; const tex = new T.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
const sheet = new T.Mesh(new T.PlaneGeometry(2 / 3, 1).translate(0, 0.5, 0), new T.MeshBasicMaterial({ map: tex, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: T.DoubleSide }));
sheet.castShadow = true; sheet.frustumCulled = false; sheet.visible = false; r.scene.add(sheet);
let now = 0;
const long = (t: number) => (PLAIN ? 0 : 46 + 800 * (0.12 * sm(t, 30.5, 34.5) + 0.88 * sm(t, 33.5, 45.5)));
const sunUp = (t: number) => (27 - 10 * sm(t, CUT, 44)) * (Math.PI / 180);
const set = r.light.set.bind(r.light);
r.light.set = (...a: any[]) => { const o = set(...a); if (now >= CUT) { const e = sunUp(now); o.dir = new T.Vector3(-Math.cos(e) * Math.cos(SHADOW), Math.sin(e), Math.cos(e) * Math.sin(SHADOW)); r.light.sun.color.multiplyScalar(1.2 + 0.9 * sm(now, CUT, 44)); } return o; };
const air = r.light.air.bind(r.light); r.light.air = (...a: any[]) => { air(...a); if (now >= CUT) AIR.airS.value.x = Math.max(AIR.airS.value.x, 0.8); };

const draw = r.draw.bind(r);
r.draw = (p: any, ...rest: any[]) => {
  const t = now; sheet.visible = false;
  if (t < CUT) {
    const K = track[Math.min(STEPS - 1, Math.round(t / DT))]!;
    for (const q of rs) { const o = q.k * N; p.blocks.push(rider(K[o]!, K[o + 1]!, K[o + 2]!, q.k + 1, q.side, K[o + 3]!, K[o + 4]!, K[o + 5]!, 1, q.k === SON ? 1.25 : 1)); }
    p.portraits.push({ person: "publius-scipio", cut: "near", x: C[0] * MPU, y: (C[1] - 12) * MPU, z: ground(C[0], C[1] - 12), side: 46 * MPU });
    // Dust where horses go fast: one puff a rider every second.
    for (const q of rs) for (let b = 0; b < 4; b++) { const s = Math.floor(t + h(q.k, 20)) - b - h(q.k, 20); if (s < 0 || s > t) continue; const o = q.k * N, L = track[Math.round(s / DT)]!, v = L[o + 4]!; if (v < 9) continue; const age = (t - s) / 4; p.dust.push({ x: L[o]! * MPU, y: L[o + 1]! * MPU, r: (13 + 24 * age) * MPU, id: q.k * 7 + b, alpha: 0.5 * cl(v / 32) * (1 - age) * cl(age * 6) }); }
    p.dust.length = Math.min(p.dust.length, 380);
  } else {
    p.blocks.push(...men);
    p.portraits.push({ person: "publius-scipio", cut: "near", x: FATHER[0] * MPU, y: FATHER[1] * MPU, z: ground(...FATHER), side: 52 * MPU });
    const up = sm(t, NAME - 0.5, NAME + 0.5);
    if (up < 0.98) p.blocks.push(rider(BOY[0], BOY[1], 0.6, 1, "rome", 0, 0, 0, 1 - up, 1.35));
    if (up > 0.02) p.portraits.push({ person: "scipio-africanus", cut: "near", x: BOY[0] * MPU, y: BOY[1] * MPU, z: ground(...BOY), side: 62 * MPU * up });
    const len = long(t);
    if (!PLAIN && len > 60) { figure(cv, t); tex.needsUpdate = true; const e = sunUp(t); sheet.visible = true; sheet.position.set(BOY[0] * MPU, ground(...BOY) - 4, -BOY[1] * MPU); sheet.rotation.y = -(Math.PI / 2 - SHADOW) ; sheet.scale.set(len * MPU, len * MPU * Math.tan(e), 1); }
  }
  draw(p, ...rest);
};
view.ss = +(q0.get("ss") ?? 1.5);
const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = [W, H]; document.body.append(canvas); const ctx = canvas.getContext("2d")!, u = H / 720;
/** The light leaves everything but him: a dark veil with a hole that goes with him and widens when the others follow. */
function pool(t: number): void {
  const k = 0.5 * sm(t, 10.6, 13.5) * (1 - sm(t, 20.5, 24.5)); if (k < 0.01) return;
  const K = track[Math.round(t / DT)]!, [x, y] = view.px([K[0]! * MPU, K[1]! * MPU]) as [number, number], R = (120 + 330 * sm(t, 18.5, 24)) * u, g = ctx.createRadialGradient(x, y, 0.25 * R, x, y, 1.5 * R);
  g.addColorStop(0, "rgba(7,8,16,0)"); g.addColorStop(1, `rgba(7,8,16,${k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = "soft-light"; const w = ctx.createRadialGradient(x, y, 0, x, y, R); w.addColorStop(0, `rgba(255,216,140,${0.55 * k})`); w.addColorStop(1, "rgba(255,216,140,0)"); ctx.fillStyle = w; ctx.fillRect(0, 0, W, H); ctx.restore();
}
(window as any).draw = async (t: number) => {
  now = t; ctx.setTransform(1, 0, 0, 1, 0, 0); drawFrame(ctx, assets, scene, momentOf(scene, t), u); if (t < CUT) pool(t);
  const dark = Math.max(1 - sm(t, 0, 0.9), sm(t, CUT - 1.1, CUT - 0.05) * (t < CUT ? 1 : 0), t >= CUT ? 1 - sm(t, CUT, CUT + 1.2) : 0, sm(t, END - 0.9, END - 0.1)); if (dark > 0) { ctx.fillStyle = `rgba(4,4,8,${dark})`; ctx.fillRect(0, 0, W, H); }
  return canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
};
