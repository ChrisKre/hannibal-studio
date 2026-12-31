/**
 * Three ideas for the map of a battle, drawn with the studio's own renderer (docs/lab/battle-map.md):
 *   cut   the land is cut open along the line of attack, and the cut face shows the slope from the side with the same men on it
 *   sun   the field is a sundial: the light and the shadow are reckoned for place, day and Roman hour
 *   horn  a trumpet call runs over the measured ground at the speed of sound and dies where distance and land swallow it
 */
import * as T from "three";
import { loadSceneFile } from "/web/scene-load.ts";
import { drawFrame } from "/web/frame.ts";
import { credit } from "/web/ground.ts";
import { momentOf } from "/scene/model.ts";
import { beatOf, FILMS } from "/lab/scenes.ts";
const q0 = new URLSearchParams(location.search), F = FILMS[q0.get("film")!]!, W = +(q0.get("w") ?? 1920), H = (W * 9) / 16, u = H / 720;
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (t: number, a: number, b: number) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const { scene, assets } = await loadSceneFile(F.file, beatOf(F).script as any, null, {}, beatOf(F).seconds);
const view: any = assets.blocks, r: any = view.r, [cx, cy] = F.file.camera[0].look as [number, number], WIDE = F.file.camera[0].width_km * 1000, MPP = WIDE / W;
const height = (x: number, y: number): number => r.on.height(x, y);
view.ss = +(q0.get("ss") ?? 1.5);
if (q0.has("samples")) { const o = r.finish.open.bind(r.finish); r.finish.open = (...a: any[]) => { const rt = o(...a); if (rt.samples !== +q0.get("samples")!) { rt.samples = +q0.get("samples")!; rt.dispose(); } return rt; }; }
if (q0.has("shadow")) { const d = r.draw.bind(r); r.draw = (p: any, w: number, h: number, o: any) => d(p, w, h, { ...o, shadow: +q0.get("shadow")! }); }
const make = (w: number, h: number) => { const c = document.createElement("canvas"); [c.width, c.height] = [w, h]; return [c, c.getContext("2d")!] as const; };
const [canvas, ctx] = make(W, H); document.body.append(canvas);
const INK = "#f1e3bd";
function words(x: CanvasRenderingContext2D, text: string, px: number, py: number, size: number, alpha: number, colour = INK) {
  if (alpha < 0.01) return; x.save(); x.globalAlpha = alpha; x.font = `700 ${size * u}px Cinzel`; (x as any).letterSpacing = `${0.06 * size * u}px`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 0.26 * size * u; x.strokeStyle = "rgba(10,8,10,.82)"; x.strokeText(text, px, py); x.fillStyle = colour; x.fillText(text, px, py); x.restore();
}
/** A small parchment strip, bottom left or where asked. */
function strip(text: string, sub: string, px: number, py: number, alpha: number, middle = false) {
  if (alpha < 0.01) return; ctx.save(); ctx.globalAlpha = alpha; ctx.font = `800 ${21 * u}px "Alegreya Sans"`; const a = ctx.measureText(text).width; ctx.font = `500 ${15 * u}px "Alegreya Sans"`; const b = sub ? ctx.measureText(sub).width : 0, w = Math.max(a, b) + 34 * u, h = (sub ? 56 : 38) * u; if (middle) px = W / 2 - w / 2;
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12 * u; ctx.shadowOffsetY = 3 * u; ctx.fillStyle = "#e4d3a8"; ctx.fillRect(px, py, w, h); ctx.shadowColor = "transparent"; ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = 1.4 * u; ctx.strokeRect(px + 3 * u, py + 3 * u, w - 6 * u, h - 6 * u);
  ctx.fillStyle = "#2c2118"; ctx.textBaseline = "middle"; ctx.font = `800 ${21 * u}px "Alegreya Sans"`; ctx.fillText(text, px + 17 * u, py + (sub ? 20 : 19.5) * u); if (sub) { ctx.font = `500 ${15 * u}px "Alegreya Sans"`; ctx.fillText(sub, px + 17 * u, py + 40 * u); } ctx.restore();
}

// ---- A sheet that lies on the ground under the men: the dial, the waves, the line of the cut are painted on it.
const SH = { w: 2048, h: 1400, x0: cx - WIDE * 0.53, y1: cy + WIDE * 0.38, mx: WIDE * 1.06, my: WIDE * 1.06 * (1400 / 2048) }, [sheetC, sx] = make(SH.w, SH.h), tex = new T.CanvasTexture(sheetC); tex.generateMipmaps = false; tex.minFilter = T.LinearFilter; tex.colorSpace = T.NoColorSpace;
{
  const NX = 200, NY = 138, geo = new T.PlaneGeometry(1, 1, NX, NY), p = geo.attributes.position!, uv = geo.attributes.uv!;
  for (let i = 0; i < p.count; i++) { const x = SH.x0 + uv.getX(i) * SH.mx, y = SH.y1 - (1 - uv.getY(i)) * SH.my; p.setXYZ(i, x, height(x, y) + 5, -y); }
  const m = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace("#include <common>", "layout(location = 1) out highp vec4 outN;\n#include <common>").replace("#include <opaque_fragment>", "#include <opaque_fragment>\noutN = vec4(0.);"); }; m.customProgramCacheKey = () => "sheet";
  const mesh = new T.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 5; r.scene.add(mesh);
}
const SX = (x: number) => ((x - SH.x0) / SH.mx) * SH.w, SY = (y: number) => ((SH.y1 - y) / SH.my) * SH.h, SK = SH.w / SH.mx;

let now = 0, hour: any = null;
const set = r.light.set.bind(r.light);

// ---- The sundial. Hours are Roman: twelve from sunrise to sunset, the sixth ends at noon.
const RAD = Math.PI / 180, ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"], ORD = ["Erste", "Zweite", "Dritte", "Vierte", "Fünfte", "Sechste", "Siebte", "Achte", "Neunte", "Zehnte", "Elfte", "Zwölfte"];
const hoursAt = (t: number): number => { const k = F.hours as [number, number][]; for (let i = 1; i < k.length; i++) if (t <= k[i]![0]) { const [a, b] = [k[i - 1]!, k[i]!], x = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (b[1] - a[1] > 3 ? x * x * (3 - 2 * x) : x); } return k.at(-1)![1]; };
function sunAt(h: number) { const [la, de] = [F.lat * RAD, F.sunDec * RAD], half = Math.acos(-Math.tan(la) * Math.tan(de)), ha = ((h - 6) / 6) * half, el = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ha)), east = -Math.cos(de) * Math.sin(ha), north = Math.sin(de) * Math.cos(la) - Math.cos(de) * Math.sin(la) * Math.cos(ha); return { el, az: Math.atan2(east, north) }; }
if (F.kind === "sun") r.light.set = (...a: any[]) => {
  const o = set(...a), s = sunAt(hoursAt(now)), e = Math.max(s.el, 8 * RAD), low = 1 - sm(s.el / RAD, 6, 48), S = r.light.sun, K = r.light.sky;
  o.dir = new T.Vector3(Math.cos(e) * Math.sin(s.az), Math.sin(e), -Math.cos(e) * Math.cos(s.az));
  const n = new T.Color(6.1, 5.3, 4.0), w = new T.Color(11.4, 6.1, 2.6); S.color.copy(n).lerp(w, low); K.color.setRGB(0.98 - 0.25 * low, 1.02 - 0.2 * low, 1.12); o.lift = 1.06; return hour = o;
}; else r.light.set = (...a: any[]) => (hour = set(...a));
function dial(t: number) {
  const [gx, gy] = F.dial as [number, number], X = SX(gx), Y = SY(gy), R = F.r * SK, h = hoursAt(t), in_ = sm(t, 0.3, 2.2), ray = (a: number, r0: number, r1: number) => { sx.beginPath(); sx.moveTo(X + Math.sin(a) * r0, Y - Math.cos(a) * r0); sx.lineTo(X + Math.sin(a) * r1, Y - Math.cos(a) * r1); };
  const sh = (hh: number) => sunAt(hh).az + Math.PI, un = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), arc = (a: number, b: number, r0: number, r1: number) => { sx.beginPath(); sx.arc(X, Y, r1, a - Math.PI / 2, b - Math.PI / 2); sx.arc(X, Y, r0, b - Math.PI / 2, a - Math.PI / 2, true); sx.closePath(); };
  const k = Math.min(11, Math.floor(h)); sx.save(); sx.globalAlpha = in_;
  const [A, B] = [un(sh(0.02)), un(sh(11.98))];
  // the band of the hours: those that are over are darker, the present one glows
  for (let i = 0; i < 12; i++) { const [a, b] = [un(sh(Math.max(0.02, i))), un(sh(Math.min(11.98, i + 1)))]; arc(a, b, R, R * 1.17); sx.fillStyle = i === k ? "rgba(255,206,120,.42)" : i < k ? "rgba(255,220,160,.13)" : "rgba(20,14,10,.20)"; sx.fill(); }
  sx.strokeStyle = "rgba(255,226,170,.62)"; sx.lineWidth = 3.2; for (const q of [1, 1.17]) { sx.beginPath(); sx.arc(X, Y, R * q, A - Math.PI / 2, B - Math.PI / 2); sx.stroke(); }
  for (let i = 0; i <= 12; i++) { ray(un(sh(cl(i, 0.02, 11.98))), R * (i === 6 ? 0.9 : 0.985), R * 1.17); sx.lineWidth = i === 6 ? 5 : 2.6; sx.stroke(); }
  sx.font = `700 ${R * 0.105}px Cinzel`; sx.textAlign = "center"; sx.textBaseline = "middle";
  for (let i = 0; i < 12; i++) { const a = un(sh(i + 0.5)), px = X + Math.sin(a) * R * 1.085, py = Y - Math.cos(a) * R * 1.085; sx.save(); sx.translate(px, py); sx.scale(1, 1.13); sx.fillStyle = i === k ? "rgba(255,240,205,1)" : "rgba(255,226,170,.75)"; sx.fillText(ROMAN[i]!, 0, 0); sx.restore(); }
  // the staff's shadow, softer the farther from it
  const a = sh(h), d = 0.0085; for (let i = 0; i < 6; i++) { const w = d * (0.6 + i * 0.35); sx.beginPath(); sx.moveTo(X, Y); sx.lineTo(X + Math.sin(a - w) * R * 1.17, Y - Math.cos(a - w) * R * 1.17); sx.lineTo(X + Math.sin(a + w) * R * 1.17, Y - Math.cos(a + w) * R * 1.17); sx.closePath(); sx.fillStyle = "rgba(4,3,8,.24)"; sx.fill(); }
  sx.restore();
}
if (F.kind === "sun") { const [gx, gy] = F.dial, m = new T.Mesh(new T.CylinderGeometry(9, 13, 300, 10).translate(0, 150, 0), new T.MeshBasicMaterial({ color: 0x5b3f22 })); m.material.onBeforeCompile = (q: any) => { q.fragmentShader = q.fragmentShader.replace("#include <common>", "layout(location = 1) out highp vec4 outN;\n#include <common>").replace("#include <opaque_fragment>", "#include <opaque_fragment>\noutN = vec4(.5,.5,1.,1.);"); }; m.position.set(gx, height(gx, gy), -gy); m.frustumCulled = false; r.scene.add(m); }

// ---- The call: its strength in every cell, reckoned beforehand by sound.py (dB below the call at 100 m, four steps a dB).
const LOSS = F.kind === "horn" ? new Uint8Array(await (await fetch(`/lab/data/${F.sound}.bin`)).arrayBuffer()) : null, SPEED = 340, GW = 512, GH = 350, [wc, wx] = make(GW, GH), wi = wx.createImageData(GW, GH);
/** Down to 24 dB below the call at 100 m it is plain, at 36 dB it is gone in the noise: a choice, not a measurement. */
/** The loss, smoothed over about 100 m and read between the cells: a wave does not end on a line. */
const SOFT = LOSS ? (() => { const g = [1, 4, 6, 4, 1].map((v) => v / 16); let a = Float32Array.from(LOSS, (v) => v / 4); for (let n = 0; n < 2; n++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(a.length); for (let y = 0; y < 450; y++) for (let x = 0; x < 800; x++) { let v = 0; for (let k = -2; k <= 2; k++) v += g[k + 2]! * a[cl(y + k * dy!, 0, 449) * 800 + cl(x + k * dx!, 0, 799)]!; b[y * 800 + x] = v; } a = b; } return a; })() : null;
const heard = (x: number, y: number) => { const a = cl((x + 8000) / 20 - 0.5, 0, 798.99), b = cl((4500 - y) / 20 - 0.5, 0, 448.99), i = Math.floor(a), j = Math.floor(b), [f, h] = [a - i, b - j], at = (p: number, q: number) => SOFT![(j + q) * 800 + i + p]!; return 1 - sm((at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - h) + (at(0, 1) * (1 - f) + at(1, 1) * f) * h, 24, 36); };
const field = LOSS ? Float32Array.from({ length: GW * GH }, (_, k) => heard(SH.x0 + ((k % GW) + 0.5) / GW * SH.mx, SH.y1 - (Math.floor(k / GW) + 0.5) / GH * SH.my)) : null;
function waves(t: number) {
  const [px, py] = F.post as [number, number], d = wi.data; d.fill(0);
  for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) {
    const x = SH.x0 + ((i + 0.5) / GW) * SH.mx, y = SH.y1 - ((j + 0.5) / GH) * SH.my, far = Math.hypot(x - px, y - py), e = field![k]!; let ring = 0, after = 0;
    for (const [at] of F.calls) { const lead = (t - at) * SPEED - far; if (lead > 0 && t > at) { ring += Math.exp(-(((lead - 26) / 26) ** 2)) + 0.5 * Math.exp(-(((lead - 130) / 26) ** 2)) + 0.28 * Math.exp(-(((lead - 235) / 26) ** 2)); after = Math.max(after, 1 - sm(lead, 0, 2600)); } }
    const v = e * (0.95 * ring + 0.20 * after), dark = (1 - e) * after * 0.42;
    d[4 * k] = v > dark ? 255 : 6; d[4 * k + 1] = v > dark ? 214 : 8; d[4 * k + 2] = v > dark ? 132 : 22; d[4 * k + 3] = 255 * cl(Math.max(v, dark) * sm(far, 30, 120));
  }
  wx.putImageData(wi, 0, 0); sx.save(); sx.imageSmoothingQuality = "high"; sx.drawImage(wc, 0, 0, SH.w, SH.h); sx.restore();
}

// ---- The cut. The same scene is drawn a second time by a camera that looks level at the cut face, with all that lies before it left out.
const STRIP = Math.round((F.strip ?? 0) * (H / 1080)), LEAN = 9 * RAD, side = new T.OrthographicCamera(-WIDE / 2, WIDE / 2, 1, -1, 100, 30000);
const base = F.kind === "cut" ? Math.min(...Array.from({ length: 200 }, (_, i) => height(cx - WIDE / 2 + (i / 199) * WIDE, F.at))) : 0, UNDER = 96 * (H / 1080) * MPP;
const sideY = (z: number) => STRIP - ((z - base) * Math.cos(LEAN) + UNDER) / MPP;
const [sideC, sc] = make(W, Math.max(1, STRIP)), [mainC, mc] = make(W, H);
function drawSide(m: any) {
  const tall = STRIP * MPP, B = 9000, mid = base + (tall / 2 - UNDER) / Math.cos(LEAN);
  Object.assign(side, { top: tall / 2, bottom: -tall / 2 }); side.position.set(cx, mid + Math.sin(LEAN) * B, -F.at + Math.cos(LEAN) * B); side.lookAt(cx, mid, -F.at); side.updateProjectionMatrix(); side.updateMatrixWorld();
  const rt = r.finish.open(W, STRIP, 2), bg = r.scene.background; r.scene.background = new T.Color(0.045, 0.05, 0.075); r.R.clippingPlanes = [new T.Plane(new T.Vector3(0, 0, -1), -F.at)];
  r.R.shadowMap.needsUpdate = false; r.R.setSize(W, STRIP, false); r.R.setRenderTarget(rt); r.R.render(r.scene, side); r.finish.draw(r.R, side, W, STRIP, 2, hour); r.R.clippingPlanes = []; r.scene.background = bg;
  sc.drawImage(r.canvas, 0, 0, W, STRIP);
  // the cut face: earth, with layers that follow the ground
  const top = (i: number) => sideY(height(cx - WIDE / 2 + (i / W) * WIDE, F.at)); sc.save(); sc.beginPath(); sc.moveTo(0, STRIP); for (let i = 0; i <= W; i += 4) sc.lineTo(i, top(i)); sc.lineTo(W, STRIP); sc.closePath(); const g = sc.createLinearGradient(0, STRIP * 0.35, 0, STRIP); g.addColorStop(0, "#5a4128"); g.addColorStop(1, "#1d130c"); sc.fillStyle = g; sc.fill(); sc.clip();
  for (let l = 1; l < 14; l++) { sc.beginPath(); for (let i = 0; i <= W; i += 6) { const y = top(i) + l * 17 * (H / 1080) * (1 + 0.05 * l) + 4 * u * Math.sin(i / (90 * u) + l * 2.1) * Math.min(1, l / 3); i ? sc.lineTo(i, y) : sc.moveTo(i, y); } sc.strokeStyle = l % 3 ? "rgba(20,12,7,.34)" : "rgba(196,150,92,.20)"; sc.lineWidth = (l % 3 ? 2.2 : 3.4) * u * 0.7; sc.stroke(); }
  sc.restore(); sc.beginPath(); for (let i = 0; i <= W; i += 4) i ? sc.lineTo(i, top(i)) : sc.moveTo(i, top(i)); sc.strokeStyle = "rgba(240,214,150,.9)"; sc.lineWidth = 1.8 * u; sc.stroke();
}
function cutFrame(t: number, m: any) {
  const o = sm(t, F.open[0], F.open[1]) * (1 - sm(t, F.shut[0], F.shut[1])); drawFrame(mc, assets, scene, m, u);
  const edge = Array.from({ length: 121 }, (_, i) => view.px([cx - WIDE / 2 + (i / 120) * WIDE, F.at]) as [number, number]);
  if (o < 0.002) { ctx.drawImage(mainC, 0, 0); return o; }
  drawSide(m); const GAP = Math.round((F.gap ?? F.strip) * (H / 1080)), G = GAP * o, up = 0.5 * G, dn = G - up, lo = Math.max(...edge.map((p) => p[1])), hi = Math.min(...edge.map((p) => p[1])), y0 = (lo + hi) / 2 + GAP / 2 - STRIP;
  const px = sc.getImageData(W >> 1, 1, 1, 1).data; ctx.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`; ctx.fillRect(0, 0, W, y0 + 2); ctx.fillStyle = "#1d130c"; ctx.fillRect(0, y0 + 2, W, H); ctx.drawImage(sideC, 0, y0);
  for (const [s, shift] of [[-1, -up], [1, dn]] as const) {
    ctx.save(); ctx.translate(0, shift); ctx.beginPath(); ctx.moveTo(-20, edge[0]![1]); for (const p of edge) ctx.lineTo(p[0], p[1]); ctx.lineTo(W + 20, edge[120]![1]); ctx.lineTo(W + 20, s < 0 ? -H : 2 * H); ctx.lineTo(-20, s < 0 ? -H : 2 * H); ctx.closePath();
    ctx.shadowColor = `rgba(0,0,0,${0.85 * Math.min(1, o * 3)})`; ctx.shadowBlur = 22 * u; ctx.fillStyle = "#0a0a0c"; ctx.fill(); ctx.shadowColor = "transparent"; ctx.save(); ctx.clip(); ctx.drawImage(mainC, 0, 0); ctx.restore();
    ctx.beginPath(); edge.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.strokeStyle = "rgba(240,214,150,.75)"; ctx.lineWidth = 1.6 * u; ctx.stroke(); ctx.restore();
  }
  for (const [text, x, a, b, up = 62] of F.names) words(ctx, text, (x - cx) / MPP + W / 2, y0 + sideY(height(x, F.at)) - up * u, 15, sm(t, a, a + 0.8) * (1 - sm(t, b, b + 0.8)) * o);
  return o;
}

r.plant([...r.on.map ? [] : (() => { const p: [number, number][] = []; for (let x = cx - WIDE * 0.42; x <= cx + WIDE * 0.42; x += 90) for (let y = cy - WIDE * 0.24; y <= cy + WIDE * 0.24; y += 90) p.push([x, y]); return p; })()]); view.r.plant = () => {};
(window as any).draw = async (t: number) => {
  now = t; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); sx.clearRect(0, 0, SH.w, SH.h);
  const m = momentOf(scene, t);
  if (F.kind === "sun") dial(t); if (F.kind === "horn") waves(t);
  if (F.kind === "cut" && F.open[1] > 1) { const k = sm(t, 1.6, 3.6) * (1 - sm(t, F.shut[1] - 0.2, F.shut[1] + 1)); if (k > 0) { sx.save(); sx.strokeStyle = "rgba(255,226,160,.95)"; sx.lineWidth = 5; sx.beginPath(); sx.moveTo(SX(cx - WIDE / 2), SY(F.at)); sx.lineTo(SX(cx - WIDE / 2 + WIDE * k), SY(F.at)); sx.stroke(); sx.restore(); } }
  if (F.kind !== "cut" || t < 9 || t > F.shut[0]) tex.needsUpdate = true;
  if (F.kind === "cut") { const o = cutFrame(t, m); strip("Schnitt durch den Hang", "Höhe dreifach gezeichnet", 34 * u, H - 92 * u, o); if (o > 0.002) { ctx.textBaseline = "alphabetic"; credit(ctx, u); } }
  else {
    drawFrame(ctx, assets, scene, m, u);
    for (const [text, x, y, a, b] of F.names) { const p = view.px([x, y]); words(ctx, text, p[0], p[1], 16, sm(t, a, a + 0.8) * (1 - sm(t, b, b + 0.8))); }
    if (F.kind === "sun") { const h = hoursAt(t), k = Math.min(11, Math.floor(h)); strip(`${ORD[k]} Stunde`, F.file.stage === "ilipa" ? (k < 1 ? "Rom hat gegessen, Hasdrubals Heer nicht" : `Hasdrubals Heer: ${k} ${k === 1 ? "Stunde" : "Stunden"} ohne Essen`) : "Kampf seit der siebten Stunde", 34 * u, H - 84 * u, sm(t, 1, 2), true); }
    // Whose ears the sound of the film has: the loudness of the call follows the loss reckoned at that place (call.py).
    for (const [a, b, text] of F.hears ?? []) strip(text, "Hell: zu hören. Dunkel: verschluckt", 34 * u, H - 92 * u, sm(t, a, a + 0.6) * (1 - sm(t, b, b + 0.6)));
  }
  const dark = Math.max(1 - sm(t, 0, 0.7), sm(t, F.seconds - 0.8, F.seconds - 0.1)); if (dark > 0 && F.open?.[1] !== 0.1 && !q0.has("nofade")) { ctx.fillStyle = `rgba(4,4,8,${dark})`; ctx.fillRect(0, 0, W, H); }
  return canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
};
