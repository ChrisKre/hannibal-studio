/**
 * Storyboard stills of the Caesar series on real heights: the wide map of Gaul, the middle map, and sketches of four close grounds.
 * window.still('BEAT') draws one of shots.js. Sizes, colours and light come from data/block-style.json through ../engine.js; heights from prep.py.
 * A sketch: the studio's own stages replace these grounds. What a picture invents is said in the storyboard, card by card.
 */
import { style, T, H, cl, mix, engine, grid, groundMesh, two, U, NOISE, grain, leaves, puffs, toon, blockMesh, inst, merge, mergeVertices, rect, box, cyl, roof, paint, SIDE, treeGeo } from "../engine.js";

for (const [n, f] of [["Gotisch", "GrenzeGotisch"], ["Fond", "Fondamento"], ["Alm", "Almendra-Bold"]]) document.fonts.add(await new FontFace(n, `url(/src/web/fonts/${f}.ttf)`).load());
const E = engine(), S = E.scene;
const bin = async (n, k) => { const r = await fetch(`/bin/${n}`); return k ? r.json() : new Float32Array(await r.arrayBuffer()); };
/** How high the measured heights stand, in cells: the far maps lift low land more, as the campaign map does. */
const RISE = { wide: (z) => Math.sqrt(z) * 0.13 + z * 0.0052, mid: (z) => z * 0.0062 + Math.sqrt(z) * 0.1, rhone: (z) => z * 0.05, saone: (z) => z * 0.2, battle: (z) => z * 0.5, hill: (z) => z * 0.32, veso: (z) => z * 0.22, camps: (z) => z * 0.2, mound: (z) => z * 1.1, rhine: (z) => z * 0.2 };
RISE.west = RISE.wide; RISE.ost = RISE.mid;
const FAR = ["wide", "mid", "west", "ost"], SEA = ["wide", "west"];
const G = {};
let g, V;
const lc = (c) => { const k = new T.Color(c); return new T.Vector3(k.r, k.g, k.b); };
const ovc = document.createElement("canvas");
ovc.width = 2560; ovc.height = 1844;
const O = ovc.getContext("2d"), ovt = new T.CanvasTexture(ovc);
ovt.minFilter = T.LinearFilter; ovt.generateMipmaps = false;
const load = async (id) => {
  if (G[id]) return G[id];
  const m0 = await bin(`${id}.json`, 1), Z = await bin(`${id}.z.f32`), D = await bin(`${id}.d.f32`);
  const m = { west: -m0.w / 2, north: m0.h / 2, w: m0.w, h: m0.h, cell: 1 }, far = FAR.includes(id);
  const zb = far ? 0 : m0.zmin, hz = grid(m, Z), wd = grid(m, D), gk = far ? 1 : 2.2;
  const ht = (x, y) => { const d = wd(x, y); return d < 0 ? (far ? Math.max(-1.4, d * 0.5) : RISE[id](Math.max(0, hz(x, y) - zb)) - 1.2) : RISE[id](Math.max(0, hz(x, y) - zb)) + (far ? 0.3 : 0); };
  const dt = new Uint8Array(D.length);
  for (let i = 0; i < D.length; i++) dt[i] = Math.max(0, Math.min(255, 128 + D[i] * 6));
  const dtx = new T.DataTexture(dt, m.w, m.h, T.RedFormat);
  dtx.unpackAlignment = 1; dtx.magFilter = dtx.minFilter = T.LinearFilter; dtx.needsUpdate = true;
  const X = { dt: { value: dtx }, ov: { value: ovt }, ob: { value: new T.Vector4(0, 0, 1, 1) }, sz: { value: new T.Vector2(m.w, m.h) }, gk: { value: gk }, gu: { value: far ? 0.8 : 1.4 }, snow: { value: SEA.includes(id) ? 15.5 : far ? 17.5 : 999 } };
  const mat = two(new T.MeshLambertMaterial({ color: 0xffffff }), (q) => {
    Object.assign(q.uniforms, U, X);
    q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;varying vec3 wn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;wn=normal;");
    q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 wp;varying vec3 wn;uniform float gk,gu,snow;uniform vec2 sz;uniform vec4 ob;uniform sampler2D dt,ov;${NOISE}`).replace("#include <map_fragment>", `{vec2 uv=vec2(wp.x/sz.x+.5,wp.z/sz.y+.5);float d=(texture2D(dt,uv).r*255.-128.)/6.;vec2 w=wp.xz/gk;float n=fb(w/5.),b=fb(w/16.+3.),l=fb(w/50.+9.);
vec3 c=mix(vec3(.112,.108,.056),vec3(.058,.074,.036),smoothstep(.36,.62,l));c*=.55+.5*n+.35*b;c*=.88+.24*n1(w*.9);c=mix(c,vec3(.15,.12,.08),smoothstep(.55,.75,fb(w/33.+20.))*.5);
float sl=1.-normalize(wn).y;float rk=smoothstep(${far ? ".06,.18" : ".22,.36"},sl+(n-.5)*.07);vec3 K=mix(vec3(.075,.070,.078),vec3(.19,.17,.145),n1(vec2(w.x/1.6+w.y/3.,wp.y)));c=mix(c,K,rk);c=mix(c,vec3(.52,.56,.62),smoothstep(snow,snow+5.,wp.y+4.*(n-.5)));
vec2 wa=w/.55;vec3 A=mix(vec3(.022,.044,.070),vec3(.046,.088,.120),fb(vec2(wa.x/40.,wa.y/14.)));A+=vec3(.07,.10,.11)*smoothstep(-5.*gk,-.5,d)*.6;c=mix(vec3(.20,.17,.12)*(.8+.4*n),c,smoothstep(.1,1.2*gk,d));c=mix(A,c,smoothstep(-.3,.3,d));
vec4 o=texture2D(ov,vec2((wp.x-ob.x)/ob.z+.5,(-wp.z-ob.y)/ob.w+.5));${far ? "o*=smoothstep(-1.6,-.4,d);" : ""}if(o.a>.004){vec3 oc=pow(o.rgb/max(o.a,.001)*o.a,vec3(2.2))*.62;c=mix(c,oc,o.a);}
diffuseColor.rgb=c*1.6;}`);
    grain(q, { unit: "gu", slope: far ? [0.04, 0.16] : [0.22, 0.36], amount: far ? style.finish.grain.campaign : style.finish.grain.close, mask: "smoothstep(-1.,2.,texture2D(dt,vec2(wp.x/sz.x+.5,wp.z/sz.y+.5)).r*255.-128.)" });
    q.fragmentShader = q.fragmentShader.replace("float gu=gu;vec2 gw=wp.xz/gu;", "vec2 gw=wp.xz/gu;");
  });
  const mesh = groundMesh(m, ht, mat);
  S.add(mesh);
  return (G[id] = { id, m, m0, ht, wd, hz, far, X, mesh });
};
const ll = (lon, lat) => [((lon - g.m0.lon0) * g.m0.kx) / g.m0.cell, ((lat - g.m0.lat0) * g.m0.ky) / g.m0.cell];
/** Places in a shot: degrees on the far maps, kilometres from the middle on close ground. */
const at = (p) => (g.far ? ll(p[0], p[1]) : [p[0] / g.m0.cell, p[1] / g.m0.cell]);
const spl = (P, n = 14) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const u = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); o.push([f(0), f(1)]); } } o.push(P[P.length - 1]); return o; };
const way = (pts) => {
  const P = spl(pts.map(at)), L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const l = L[L.length - 1];
  const pos = (s) => { s = Math.max(0, Math.min(l, s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const u = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), [a, b] = [P[i - 1], P[i]]; return { x: mix(a[0], b[0], u), y: mix(a[1], b[1], u), h: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  return { P, l, pos };
};
// ---------- things
const cm = toon(), lm = leaves(toon()), none = Array(1).fill({ x: 0, y: 0, z: -999, s: 0.001 });
const sh = (c, k) => new T.Color(c).multiplyScalar(k), WD = "#6b4a2e";
const house = (x, y, s, a) => merge([box(2.2 * s, 1.5 * s, 1.6 * s, x, 0.75 * s, -y, "#8f8066", a), roof(2.6 * s, 1.3 * s, 2.1 * s, x, 1.5 * s, -y, "#8a7040", a)]);
const MODELS = {
  village: () => merge([house(-2, 1, 1.25, 0.3), house(1.8, 1.6, 1.1, 1.4), house(0.4, -1.6, 1.3, -0.2), house(-2.2, -1.8, 0.95, 0.8)]),
  ruin: () => merge([[-2, 1], [1.8, 1.6], [0.4, -1.6], [-2.2, -1.8]].flatMap(([x, y], i) => [box(2.4, 0.5, 0.3, x, 0.25, -y - 0.8, "#17120f", 0.3 * i), box(0.3, 1.3, 0.3, x + 1, 0.6, -y, "#17120f"), box(0.3, 0.9, 0.3, x - 1, 0.4, -y + 0.5, "#17120f"), box(2.9, 0.1, 2.3, x, 0.06, -y, "#201a17", 0.3 * i)])),
  beam: () => merge([box(0.35, 3.4, 0.35, -1.3, 1.7, 1, "#c49a5c"), box(0.35, 3.4, 0.35, 1.3, 1.7, 1, "#c49a5c"), box(0.35, 3.4, 0.35, -1.3, 1.7, -1, "#c49a5c"), box(3.4, 0.35, 0.35, 0, 3.5, 1, "#d9b070"), box(3, 0.4, 2.4, 0, 0.2, 0, "#7d6b49")]),
  town: () => { const L = [paint(new T.CylinderGeometry(6.2, 8.6, 3, 30).translate(0, 0.6, 0), "#6d5c40")]; for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; L.push(box(1.9, 1.7, 0.7, Math.cos(a) * 5.9, 2.8, Math.sin(a) * 5.9, "#8f8574", -a + 1.57)); } for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 4.6 * Math.sqrt((i + 0.4) / 15); L.push(house(Math.cos(a) * r, Math.sin(a) * r, 0.62, i).translate(0, 2.1, 0)); } return merge(L); },
  tents: () => { const L = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; if (i % 13 === 0) continue; L.push(box(1.15, 1, 0.35, Math.cos(a) * 5, 0.5, Math.sin(a) * 5, WD, -a + 1.57)); } for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (Math.hypot(i, j) < 2.6) L.push(roof(1.4, 1.2, 1.2, i * 1.65 + 0.3 * H(i, j), 0.1, j * 1.65, "#b3a583", H(j, i))); return merge(L); },
  castra: () => { const L = []; for (let e = 0; e < 4; e++) for (let i = 0; i < 9; i++) { if (i === 4) continue; const u = -4.8 + i * 1.2, p = [[u, 5], [5, u], [u, -5], [-5, u]][e]; L.push(box(e % 2 ? 0.7 : 1.2, 0.9, e % 2 ? 1.2 : 0.7, p[0], 0.4, p[1], "#6d5c40")); } for (const x of [-3.4, -1.9, 1.9, 3.4]) for (const y of [-3.4, -1.9, 1.9, 3.4]) L.push(roof(1.2, 1, 0.9, x, 0.1, y, "#b3a583")); L.push(roof(2, 1.7, 1.7, 0, 0.1, 0, SIDE.R.f)); return merge(L); },
  boat: () => merge([box(5, 0.7, 1.4, 0, 0.4, 0, sh(WD, 1.2)), box(1, 1, 1.2, 2.4, 0.7, 0, sh(WD, 1.35)), box(1, 1, 1.2, -2.4, 0.7, 0, sh(WD, 1.35))]),
  raft: () => merge([-1.6, -0.8, 0, 0.8, 1.6].map((z) => box(5.2, 0.5, 0.7, 0, 0.3, z, sh(WD, 1.1 + 0.2 * Math.abs(z)))).concat(box(1.9, 1.4, 1.9, -0.8, 1.2, 0, SIDE.G.f), box(1.1, 1, 1.1, 1.3, 1, 0.4, sh(SIDE.G.f, 1.5)))),
  ship: () => merge([box(5.4, 1.1, 1.5, 0, 0.6, 0, sh(WD, 1.15)), box(1.2, 1.9, 1.3, -2.5, 1, 0, sh(WD, 1.3)), box(0.22, 5, 0.22, 0, 3, 0, WD), box(0.25, 3, 3.4, 0.25, 3.9, 0, "#d8c8a0")]),
  fort: () => merge([box(3.4, 3.4, 3.4, 0, 1.5, 0, "#7a6547"), box(3.9, 0.7, 3.9, 0, 3.4, 0, WD), roof(3, 1.6, 2.6, 0, 3.7, 0, SIDE.R.f)]),
  bank: () => merge([box(3.1, 1.6, 1.5, 0, 0.6, 0, "#7d6844"), box(3.1, 1.1, 0.3, 0, 1.8, 0.35, WD), box(3.1, 0.18, 1.1, 0, 0.12, 1.6, "#17120d")]),
  plank: () => merge([box(1.1, 0.35, 2.6, 0, 1.1, 0, sh(WD, 1.4)), box(0.3, 1.8, 0.3, 0, 0.4, 1, WD), box(0.3, 1.8, 0.3, 0, 0.4, -1, WD)]),
  sack: () => merge([0, 1, 2, 3, 4].map((i) => paint(new T.SphereGeometry(0.8, 9, 7).scale(1, 0.8, 0.8).translate([-0.9, 0.7, 0, -0.1, 1.6][i], [0.5, 0.5, 1.5, 0.5, 0.5][i], [0, 0.2, 0.1, 1.2, 1][i]), "#cdbb8e"))),
  arms: () => merge(Array.from({ length: 13 }, (_, i) => box(4.4, 0.16, 0.3, (H(i, 1) - 0.5) * 1.6, 0.3 + i * 0.14, (H(i, 2) - 0.5) * 1.6, i % 3 ? "#b9c0c8" : "#8a6a3a", H(i, 3) * 3.1))),
  grave: () => merge([box(3.6, 0.2, 1.5, 0, 0.1, 0, "#15100c"), box(3.6, 0.7, 0.9, 0, 0.35, 1.4, "#6b5638")]),
  wreck: () => merge([box(2.6, 0.5, 1.4, 0, 0.7, 0, sh(WD, 0.7), 0.4), cyl(0.9, 0.9, 0.2, 1.6, 0.2, 1, WD, 12), box(0.2, 0.2, 2.6, -1.4, 0.4, 0, WD)]),
};
const I = Object.fromEntries(Object.entries(MODELS).map(([k, f]) => [k, inst(S, f(), Array(k === "bank" ? 900 : 420).fill(none[0]), cm)]));
const TR = [0, 1, 2].map((k) => inst(S, treeGeo(k), Array(9000).fill(none[0]), lm));
const put = blockMesh(S, 9000), fire = puffs(S, "fire", 900), smoke = puffs(S, "smoke", 900, 1.9);
SIDE.N = SIDE.S; // never drawn
/** One unit in the pieces of data/block-style.json, w of the picture wide. */
const unit = (L, o) => {
  const p = style.pieces[o.id], k = (o.w * V) / (p.files * p.gap[1]), h = o.h ?? 0, [c, s] = [Math.cos(h), Math.sin(h)], sd = o.side ?? "G";
  for (let r = 0; r < (o.ranks ?? p.ranks); r++) for (let f = 0; f < p.files; f++) {
    const i = r * p.files + f;
    if (o.lost && H(i, 41) < o.lost) continue;
    let [dx, dy] = [-(r - ((o.ranks ?? p.ranks) - 1) / 2) * p.gap[0], ((p.files - 1) / 2 - f) * p.gap[1]];
    if (p.groups_of) (dx -= (Math.floor(r / 2) - 1) * 6), (dy -= (Math.floor(f / 2) - 1) * 7);
    const lo = (p.loose ?? 0) + (o.loose ?? 0);
    if (lo) (dx += (H(i, 5) - 0.5) * 2 * lo), (dy += (H(i, 14) - 0.5) * 2 * lo);
    const x = o.x + (dx * c - dy * s) * k, y = o.y + (dx * s + dy * c) * k, [bl, bw, bh] = p.block, hh = bh * k * (o.id === "block.gauls" ? 0.85 + 0.4 * H(i, 21) : 1);
    L.push({ x, y, z: Math.max(g.ht(x, y), g.far ? 0.2 : -9) + hh / 2, h, L: bl * k, W: bw * k, H: hh, sd, r: rect(sd, o.mark ?? p.mark), dead: o.dead });
  }
};
/** People who are no troops: small plain blocks, loose. */
const folk = (L, o) => { const s = o.s * V; for (let i = 0; i < o.n; i++) { const a = i * 2.4 + 1, r = Math.sqrt((i + 0.3) / o.n), x = o.x + Math.cos(a) * r * o.rx * V, y = o.y + Math.sin(a) * r * (o.ry ?? o.rx) * V, k = 0.55 + 0.5 * H(i, 3); L.push({ x, y, z: Math.max(g.ht(x, y), g.far ? 0.2 : -9) + s * k, h: H(i, 4) * 3, L: s * 0.7, W: s * 0.7, H: 2 * s * k, sd: o.side ?? "G", r: rect(o.side ?? "G", "none") }); } };
/** The trek: wagons (the kit's baggage piece stands in) with people beside them, along a way from the head back. */
const trek = (L, o) => { const w = way(o.way), d = o.gap * V, head = (o.head ?? 1) * w.l; for (let i = 0; i < o.n; i++) { const s = head - i * d; if (s < 0) break; const q = w.pos(s), j = (H(i, 7) - 0.5) * (o.wide ?? 0.012) * V, x = q.x - Math.sin(q.h) * j, y = q.y + Math.cos(q.h) * j; if (i % 3 === 2) folk(L, { x, y, n: 7, rx: o.w * 0.55, s: o.w * 0.13 }); else { const b = o.w * V; for (const u of [0.28, -0.3]) { const X = x + Math.cos(q.h) * u * b, Y = y + Math.sin(q.h) * u * b, H0 = (u > 0 ? 0.34 : 0.5) * b; L.push({ x: X, y: Y, z: Math.max(g.ht(X, Y), 0) + H0 / 2, h: q.h + (o.back ? 3.14 : 0), L: (u > 0 ? 0.36 : 0.62) * b, W: 0.4 * b, H: H0, sd: o.side ?? "G", r: rect(o.side ?? "G", u > 0 ? "none" : "pack") }); } } } };
const march = (L, o) => { const w = way(o.way), d = o.gap * V, head = (o.head ?? 1) * w.l; for (let i = 0; i < o.n; i++) { const s = head - i * d; if (s < 0) break; const q = w.pos(s); unit(L, { id: o.id ?? "block.legion", side: o.side ?? "R", w: o.w, x: q.x, y: q.y, h: q.h }); } };
const rounds = new T.Group();
S.add(rounds);
const round = (o) => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), sd = SIDE[o.side ?? "G"];
  x.fillStyle = sd.f; x.fillRect(0, 0, 256, 256); x.fillStyle = sd.l; x.font = `${o.sign.length > 1 ? 110 : 150}px Cinzel`; x.textAlign = "center"; x.fillText(o.sign, 128, o.sign.length > 1 ? 168 : 182);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const top = two(new T.MeshBasicMaterial({ map: t })), rim = toon({ vertexColors: false, color: style.pieces["block.person"].rim });
  const m = new T.Mesh(new T.CylinderGeometry(1, 1.08, 0.5, 40).rotateY(Math.PI / 2), [rim, top, rim]), r = ((o.w ?? 0.034) * V) / 2;
  m.castShadow = true; m.scale.setScalar(r); m.position.set(o.x, Math.max(0, ...[[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].map(([a, c]) => g.ht(o.x + a * r, o.y + c * r))) + r * 0.3, -o.y); rounds.add(m);
};
// ---------- painting on the ground
const pl = (P, c, w, d, close) => { const u = V / 1280; O.strokeStyle = c; O.lineWidth = w * u; O.setLineDash((d || []).map((q) => q * u)); O.beginPath(); P.forEach((p, i) => (i ? O.lineTo(p[0], p[1]) : O.moveTo(p[0], p[1]))); if (close) O.closePath(); O.stroke(); O.setLineDash([]); };
const LANDC = { G: "63,126,166", R: "176,55,44", A: "63,126,166", N: "214,178,96", D: "70,66,60", C: "58,124,78" };
const land = (q) => {
  const P = spl([...q.ring, q.ring[0]].map(at), 8), u = V / 1280, a = q.a ?? 0.34, trace = () => { O.beginPath(); P.forEach((p, i) => (i ? O.lineTo(p[0], p[1]) : O.moveTo(p[0], p[1]))); O.closePath(); };
  O.save(); trace(); O.clip(); O.fillStyle = `rgba(${LANDC[q.c]},${a})`; O.fillRect(-2000, -2000, 4000, 4000);
  if (q.c === "A") { O.strokeStyle = `rgba(${LANDC.R},${a + 0.12})`; O.lineWidth = 9 * u; for (let s = -3000; s < 3000; s += 30 * u) { O.beginPath(); O.moveTo(s, -1500); O.lineTo(s + 3000, 1500); O.stroke(); } }
  O.restore();
  if (q.edge !== 0) pl(P, `rgba(${LANDC[q.c === "A" ? "G" : q.c]},.95)`, 3.2, [9, 9], true);
};
const paintGround = (o, v) => {
  const rw = v.width * 1.1, rh = (rw * ovc.height) / ovc.width, k = ovc.width / rw;
  g.X.ob.value.set(v.x, v.y, rw, rh);
  O.setTransform(1, 0, 0, 1, 0, 0); O.clearRect(0, 0, ovc.width, ovc.height); O.setTransform(k, 0, 0, -k, ovc.width / 2 - v.x * k, ovc.height / 2 + v.y * k); O.lineJoin = O.lineCap = "round";
  (o.lands ?? []).forEach(land);
  for (const r of g.m0.rivers) { if (r.r > (SEA.includes(o.g) ? 6 : 8)) continue; const P = r.p.map((p) => [p[0] / g.m0.cell, p[1] / g.m0.cell]), hot = (o.glow ?? []).includes(r.n); if (hot) (pl(P, "rgba(255,190,80,.35)", 15), pl(P, "rgba(255,205,110,.9)", 6)); pl(P, "rgba(12,16,22,.7)", SEA.includes(o.g) ? 3.4 : 5); pl(P, "#5d9cc2", SEA.includes(o.g) ? 2 : 3.2); }
  for (const q of o.lines ?? []) {
    const P = way(q.way).P, w = q.w ?? 5;
    if (q.k === "plan") pl(P, "rgba(14,10,8,.72)", w + 4, [19, 13]), pl(P, "#ffb52e", w, [19, 13]);
    else if (q.k === "dim") pl(P, "rgba(150,140,120,.55)", w, [10, 14]);
    else if (q.k === "trail") pl(P, "rgba(179,154,110,.8)", w);
    else if (q.k === "road") pl(P, "rgba(20,14,8,.6)", w + 2), pl(P, "rgba(196,164,106,.95)", w);
    else if (q.k === "glow") pl(P, "rgba(255,190,80,.3)", w * 3.2), pl(P, "rgba(255,205,110,.95)", w);
    else if (q.k === "border") pl(P, "rgba(12,8,8,.8)", w + 4), pl(P, "#c9402f", w, q.d ?? [16, 10]);
  }
  for (const [x0, y0, r, c] of o.discs ?? []) { const [x, y] = at([x0, y0]), R = r * V, gr = O.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); O.fillStyle = gr; O.fillRect(x - R, y - R, 2 * R, 2 * R); }
  ovt.needsUpdate = true;
};
// ---------- words and signs over the picture
const TX = (x, s, X, Y, px, col, o = {}) => { x.font = `${px}px ${o.f || "Cinzel"}`; x.textAlign = o.al || "center"; x.lineJoin = "round"; x.letterSpacing = `${px * (o.sp ?? 0.05)}px`; x.lineWidth = px * 0.26; x.strokeStyle = "rgba(12,9,10,.86)"; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y); };
const sheet = (x, X, Y, w, h, un) => { x.save(); x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = 16 * un; const q = x.createLinearGradient(X, Y, X + w, Y + h); q.addColorStop(0, "#f0e2bb"); q.addColorStop(1, "#d9c08a"); x.fillStyle = q; x.fillRect(X, Y, w, h); x.restore(); x.strokeStyle = "#c4932f"; x.lineWidth = 2 * un; x.strokeRect(X + 5 * un, Y + 5 * un, w - 10 * un, h - 10 * un); };
/** A sign in the book style: a red title, lines below; bar: how much of the bread is left, 0 to 1. */
const sign = (x, o, w, h) => {
  const un = w / 1280, pT = (o.size ?? 30) * un, pL = pT * 0.62, pad = 20 * un;
  x.font = `${pT}px Alm`; x.letterSpacing = "0px"; let W = x.measureText(o.title).width; x.font = `${pL}px Fond`;
  for (const l of o.lines ?? []) W = Math.max(W, x.measureText(l).width);
  if (o.bar != null) W = Math.max(W, 190 * un);
  const H0 = pad * 1.5 + pT + (o.lines ?? []).length * pL * 1.35 + (o.bar != null ? 26 * un : 0), X = (o.at[0] * w) - (W + 2 * pad) * (o.ax ?? 0.5), Y = o.at[1] * h;
  sheet(x, X, Y, W + 2 * pad, H0, un); x.textAlign = "center"; const c = X + W / 2 + pad; x.fillStyle = "#26170d"; x.font = `${pT}px Alm`; x.fillText(o.title, c, Y + pad * 0.7 + pT * 0.85); x.fillStyle = "#26170d"; x.font = `${pL}px Fond`;
  (o.lines ?? []).forEach((l, i) => x.fillText(l, c, Y + pad * 0.7 + pT + pL * (1.05 + 1.35 * i)));
  if (o.bar != null) { const bw = W, by = Y + H0 - 32 * un; x.fillStyle = "rgba(90,54,20,.35)"; x.fillRect(X + pad, by, bw, 12 * un); x.fillStyle = "#b9862a"; x.fillRect(X + pad, by, bw * o.bar, 12 * un); }
};
/** Who leads: a cloth flown from the side of a pole (docs/decisions/2026-12-30-side-flown-standard.md), with a letter until a portrait is drawn. A sketch: the film's standard is src/kits/banner. */
const banner = (x, o, p, un) => {
  const s = (o.s ?? 52) * un, [X, Y] = p, top = Y - s * 2.1, l = s * 1.75, sd = SIDE[o.side ?? "R"], N = 14, wv = (u) => Math.sin(u * 5.2 + 0.6) * s * 0.075 * u;
  x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 8 * un; x.strokeStyle = style.banner.wood[1]; x.lineWidth = 4 * un; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, top - 10 * un); x.stroke();
  x.fillStyle = sd.f; x.beginPath(); for (let i = 0; i <= N; i++) x.lineTo(X + (l * i) / N, top + wv(i / N)); if (o.side && o.side !== "R") x.lineTo(X + l * 0.82, top + s / 2 + wv(1)); for (let i = N; i >= 0; i--) x.lineTo(X + (l * i) / N, top + s + wv(i / N)); x.closePath(); x.fill(); x.restore();
  x.strokeStyle = style.banner.gold[2]; x.lineWidth = 2.2 * un; for (const e of [3 * un, s - 3 * un]) { x.beginPath(); for (let i = 0; i <= N; i++) x.lineTo(X + (l * 0.98 * i) / N, top + e + wv(i / N)); x.stroke(); }
  x.fillStyle = style.banner.gold[3]; x.beginPath(); x.arc(X, top - 12 * un, 5 * un, 0, 7); x.fill();
  x.font = `${s * (o.letter.length > 1 ? 0.5 : 0.62)}px Cinzel`; x.letterSpacing = "0px"; x.textAlign = "center"; x.fillText(o.letter, X + s * 0.62, top + s * 0.73 + wv(0.35));
  if (o.name === "") return; const ph = 19 * un; x.font = `${13.5 * un}px Cinzel`; const pw = x.measureText(o.name).width + 16 * un, c = X + l * 0.5; x.fillStyle = style.banner.parchment[1]; x.fillRect(c - pw / 2, top - ph - 3 * un, pw, ph); x.strokeStyle = style.banner.gold[1]; x.lineWidth = 1.4 * un; x.strokeRect(c - pw / 2, top - ph - 3 * un, pw, ph); x.fillStyle = style.banner.ink; x.fillText(o.name, c, top - ph * 0.28 - 3 * un);
};
/** What somebody says, on a ribbon of parchment that runs out of the speaker (docs/decisions/2026-12-30-speech-on-a-ribbon.md); to: the ribbon's middle in shares of the picture. */
const ribbon = (x, o, p, w, h, un) => {
  const px = (o.size ?? 21) * un; x.save(); x.font = `${px}px Fond`; x.letterSpacing = "0px"; const W = Math.max(...o.t.map((t) => x.measureText(t).width)) + 52 * un, Hh = o.t.length * px * 1.25 + 16 * un, cx = o.to[0] * w, cy = o.to[1] * h, l = cx - W / 2, wv = (u) => Math.sin(u * 6.5 + 0.5) * 4.5 * un, N = 30, right = p[0] > cx;
  const a = right ? l + W : l; x.shadowColor = "rgba(0,0,0,.75)"; x.shadowBlur = 12 * un; x.fillStyle = "#d6bf91"; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo((p[0] + a) / 2, p[1], a, cy - Hh * 0.28); x.lineTo(a, cy + Hh * 0.28); x.quadraticCurveTo((p[0] + a) / 2, p[1] + 8 * un, p[0], p[1] + 5 * un); x.fill();
  const q = x.createLinearGradient(l, 0, l + W, 0); q.addColorStop(0, "#d9c391"); q.addColorStop(0.12, "#f3e4c0"); q.addColorStop(0.88, "#ecdcb4"); q.addColorStop(1, "#cbb27c"); x.fillStyle = q; x.beginPath(); for (let i = 0; i <= N; i++) x.lineTo(l + (W * i) / N, cy - Hh / 2 + wv(i / N)); if (!right) x.lineTo(l + W - 14 * un, cy); for (let i = N; i >= 0; i--) x.lineTo(l + (W * i) / N, cy + Hh / 2 + wv(i / N)); if (right) x.lineTo(l + 14 * un, cy); x.closePath(); x.fill(); x.shadowBlur = 0; x.strokeStyle = "#8a6020"; x.lineWidth = 1.6 * un; x.stroke();
  x.fillStyle = "#26170d"; x.textAlign = "center"; o.t.forEach((t, i) => x.fillText(t, cx, cy - Hh / 2 + 8 * un + px * (0.95 + 1.25 * i))); x.restore();
};
/** The moon as it stood: lit from the left while it wanes, k: the share of its face that is lit. */
const moon = (x, o, w, h) => { const un = w / 1280, r = (o.r ?? 34) * un, X = o.at[0] * w, Y = o.at[1] * h; x.save(); const gr = x.createRadialGradient(X, Y, r * 0.6, X, Y, r * 3); gr.addColorStop(0, "rgba(190,205,235,.35)"); gr.addColorStop(1, "rgba(190,205,235,0)"); x.fillStyle = gr; x.fillRect(X - 3 * r, Y - 3 * r, 6 * r, 6 * r); x.fillStyle = "#1a1e2a"; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.fillStyle = "#f3ecd6"; x.beginPath(); x.arc(X, Y, r, Math.PI / 2, Math.PI * 1.5); x.ellipse(X, Y, r * (1 - 2 * o.k), r, 0, Math.PI * 1.5, Math.PI / 2, true); x.fill(); x.strokeStyle = "rgba(240,230,200,.5)"; x.lineWidth = 1.4 * un; x.beginPath(); x.arc(X, Y, r, 0, 7); x.stroke(); x.restore(); };
/** Javelins on their way: the studio cannot draw them yet, so the board marks them as thin strokes. */
const javelins = (x, o, P, un) => { const [a, b] = [at(o.from), at(o.to)], n = o.n ?? 26; for (let i = 0; i < n; i++) { const j = (H(i, 1) - 0.5) * o.wide * V, nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny), u = 0.15 + 0.7 * H(i, 2), p = (t) => { const X = mix(a[0], b[0], t) + (nx / l) * j, Y = mix(a[1], b[1], t) + (ny / l) * j; return P(X, Y, mix(g.ht(...a), g.ht(...b), t) + 0.05 * V * (1 - (2 * t - 1) ** 2) + 0.01 * V); }; const [A, B] = [p(u - 0.045), p(u + 0.045)]; for (const [c, w] of [["rgba(10,8,8,.8)", 4], ["#f0e2bb", 1.9]]) { x.strokeStyle = c; x.lineWidth = w * un; x.beginPath(); x.moveTo(...A); x.lineTo(...B); x.stroke(); } } };

window.draw = async (o) => {
  const w = o.px ?? 1600, h = (w * 9) / 16;
  g = await load(o.g);
  for (const q of Object.values(G)) q.mesh.visible = q === g;
  const [cx, cy] = at(o.at); V = o.km / g.m0.cell;
  const v = { x: cx, y: cy, width: V, h0: g.ht(cx, cy) }, L = [], X = Object.fromEntries(Object.keys(I).map((k) => [k, []])), F = [], K = [], GL = [];
  paintGround(o, v);
  const p2 = (q) => { const [x, y] = at(q.p); return { ...q, x, y }; };
  (o.units ?? []).forEach((q) => { const u = p2(q); if (!q.line) return unit(L, u); for (let i = 0; i < q.line; i++) { const d = (i - (q.line - 1) / 2) * q.w * (q.sp ?? 1.12) * V; unit(L, { ...u, x: u.x - Math.sin(q.h ?? 0) * d, y: u.y + Math.cos(q.h ?? 0) * d }); } });
  (o.folk ?? []).forEach((q) => folk(L, p2(q))); (o.treks ?? []).forEach((q) => trek(L, q)); (o.marches ?? []).forEach((q) => march(L, q));
  rounds.clear(); (o.people ?? []).forEach((q) => round(p2(q)));
  for (const q of o.things ?? []) { const { x, y } = p2(q), s = ((q.w ?? 0.04) * V) / 12; X[q.m].push({ x, y, z: Math.max(g.ht(x, y), g.far ? 0.2 : -9) - 0.02 * s, s, h: q.h ?? 0, k: q.k ?? 1 }); }
  for (const q of o.walls ?? []) { const W = way(q.way), s = (q.w * V) / 3, n = Math.floor((W.l * (q.grow ?? 1)) / (3 * s)); for (let i = 0; i < n; i++) { const t = ((i + 0.5) * 3 * s) / W.l; if (q.gaps?.some(([b, e]) => t > b && t < e)) continue; const a = W.pos((i + 0.5) * 3 * s); X.bank.push({ x: a.x, y: a.y, z: g.ht(a.x, a.y), s, h: a.h + (q.flip ? Math.PI : 0) }); if (q.forts && i % q.forts === Math.floor(q.forts / 2)) X.fort.push({ x: a.x + Math.sin(a.h) * 2 * s * (q.flip ? -1 : 1), y: a.y - Math.cos(a.h) * 2 * s * (q.flip ? -1 : 1), z: g.ht(a.x, a.y), s: s * 0.95, h: a.h }); } }
  for (const q of o.bridges ?? []) { const W = way(q.way), s = (q.w * V) / 2.6, n = Math.floor((W.l * (q.grow ?? 1)) / (1.15 * s)), z0 = Math.max(g.ht(W.P[0][0], W.P[0][1]), g.ht(...W.P[W.P.length - 1])); for (let i = 0; i < n; i++) { if (q.gone && H(i, 6) < q.gone) continue; const a = W.pos((i + 0.5) * 1.15 * s); X.plank.push({ x: a.x, y: a.y, z: z0 - 1.1 * s, s, h: a.h }); } }
  for (const q of o.fires ?? []) { const { x, y } = p2(q), s = q.s * V, z = g.ht(x, y); for (let i = 0; i < 7; i++) { const u = H(i, x) ; F.push({ x: x + (H(i, 3) - 0.5) * 1.6 * s, y: y + (H(i, 9) - 0.5) * s, z: z + (0.3 + u * 1.8) * s, s: 0.62 * s * (1.05 - u), id: i }); } if (q.smoke !== 0) for (let i = 0; i < 10; i++) { const u = (i + H(i, y)) / 10; K.push({ x: x + u * 6 * s, y: y + u * 1.6 * s, z: z + (1 + u * 7) * s, s: (0.5 + 1.5 * u) * s * (q.smoke ?? 1), id: i }); } GL.push([x, y, z, s * 5, q.glow ?? 0.5]); }
  const ts = (g.far ? 0.0062 : (o.tree ?? 0.021)) * V, trees = [[], [], []], keep = [...L, ...Object.values(X).flat()], cell = new Set(keep.map((q) => `${Math.round(q.x / ts / 1.4)},${Math.round(q.y / ts / 1.4)}`)), roads = [...(o.lines ?? []), ...(o.treks ?? []), ...(o.marches ?? [])].map((q) => way(q.way).P).flat(); roads.forEach((q) => cell.add(`${Math.round(q[0] / ts / 1.4)},${Math.round(q[1] / ts / 1.4)}`));
  const near = (x, y) => { const [a, b] = [Math.round(x / ts / 1.4), Math.round(y / ts / 1.4)]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (cell.has(`${a + i},${b + j}`)) return true; return false; };
  const clear = (o.clear ?? []).map(([x, y, r]) => [...at([x, y]), r * V]);
  for (let i = 0; i < 30000; i++) { const x = cx + (H(i, 1) - 0.5) * V * 1.12, y = cy + (H(i, 2) - 0.5) * V * 0.86, e = g.far ? 34 : 26, q = Math.sin(x / e + 3 + 1.3 * Math.sin(y / e / 2.3)) * Math.sin(y / e / 0.8 + 1.1 * Math.sin(x / e / 1.7)) + Math.sin(x / e / 0.41 + y / e) * Math.sin(y / e / 0.5 + 1) * 0.7 + Math.sin(x / e / 0.16 + 2) * Math.sin(y / e / 0.19) * 0.5; if (q < (o.wood ?? 0.75) - (H(i, 12) < 0.05 ? 0.6 : 0) || g.wd(x, y) < (g.far ? 1.2 : 3) || (g.far && g.hz(x, y) > 1500) || near(x, y) || clear.some((c) => Math.hypot(c[0] - x, c[1] - y) < c[2])) continue; const l = trees[i % 3]; if (l.length < 9000 && (g.far || H(i, 9) < 0.5)) l.push({ x, y, z: g.ht(x, y) - 0.1 * ts, s: ts * (0.7 + 0.5 * H(i, 3)), h: i, k: 0.65 + 0.55 * H(i, 4) }); }
  TR.forEach((q, k) => q.set(trees[k])); for (const k in I) I[k].set(X[k].slice(0, k === "bank" ? 900 : 420)); put(L.slice(0, 9000)); fire.set(F); smoke.set(K);
  const q = E.draw(v, w, h, 2, { a: o.light ?? "evening" }, { ss: 1.5, pad: g.far ? 30 : 60, lw: g.far ? 0.8 : 1, nb: 2.6 }), x = q.x, un = q.un, P = (X0, Y0, Z0) => q.pr(X0, Y0, Z0 ?? Math.max(g.ht(X0, Y0), g.far ? 0 : -9));
  x.globalCompositeOperation = "lighter"; for (const [X0, Y0, Z0, r, a] of GL) { const [A, B] = P(X0, Y0, Z0), R = (r / V) * w, gr = x.createRadialGradient(A, B, 0, A, B, R); gr.addColorStop(0, `rgba(255,150,60,${a})`); gr.addColorStop(1, "rgba(255,90,20,0)"); x.fillStyle = gr; x.fillRect(A - R, B - R, 2 * R, 2 * R); } x.globalCompositeOperation = "source-over";
  if (o.spot) { const c2 = document.createElement("canvas"); c2.width = w; c2.height = h; const y = c2.getContext("2d"); y.filter = "saturate(.3) brightness(.42)"; y.drawImage(q.k, 0, 0); y.filter = `blur(${26 * un}px)`; y.globalCompositeOperation = "destination-out"; for (const [a, b, r, e] of o.spot) { const s = P(...at([a, b])); y.beginPath(); y.ellipse(s[0], s[1], r * w, r * w * (e ?? 0.8), 0, 0, 7); y.fill(); } x.drawImage(c2, 0, 0); }
  (o.throws ?? []).forEach((j) => javelins(x, j, P, un));
  for (const a of o.arrows ?? []) { const W = way(a.way), n = 40, R = []; for (let i = 0; i <= n; i++) { const s = W.pos((W.l * i) / n); R.push(P(s.x, s.y)); } const [e1, e0] = [R[n], R[n - 4]], an = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]), aw = (a.w ?? 7) * un, col = a.c ?? "#ffb52e"; for (const [c, k] of [["rgba(14,10,8,.75)", 4 * un], [col, 0]]) { x.strokeStyle = x.fillStyle = c; x.lineWidth = aw + k; x.lineCap = "round"; x.setLineDash(a.dash ? [16 * un, 13 * un] : []); x.beginPath(); R.slice(0, n - 1).forEach((r, i) => (i ? x.lineTo(...r) : x.moveTo(...r))); x.stroke(); x.setLineDash([]); x.beginPath(); const hl = aw * 3 + k; x.moveTo(e1[0] + Math.cos(an) * hl * 0.5, e1[1] + Math.sin(an) * hl * 0.5); x.lineTo(e1[0] - Math.cos(an - 0.5) * hl, e1[1] - Math.sin(an - 0.5) * hl); x.lineTo(e1[0] - Math.cos(an + 0.5) * hl, e1[1] - Math.sin(an + 0.5) * hl); x.fill(); } }
  for (const q of o.says ?? []) ribbon(x, q, P(...at(q.p)).map((v, i) => v + (i ? (q.up ?? 0) * -un : 0)), w, h, un); // behind the cloth, so that the letter stays free
  for (const b of o.banners ?? []) banner(x, b, P(...at(b.p)), un);
  for (const l of o.names ?? []) { const [A, B] = P(...at(l.p)); x.save(); x.translate(A + (l.dx ?? 0) * un, B + (l.dy ?? 0) * un); x.rotate(-(l.a ?? 0)); TX(x, l.t, 0, 0, (l.s ?? 15) * un, l.c === "river" ? "#a9d2e8" : l.c === "land" ? "#fbf0cf" : l.c === "mount" ? "#e9e4d8" : "#f1e2b8", { sp: l.sp ?? (l.c === "land" || l.c === "mount" ? 0.22 : 0.05), f: l.c === "river" ? "Aleg" : "Cinzel" }); x.restore(); }
  if (o.dim) { x.fillStyle = `rgba(6,6,10,${o.dim})`; x.fillRect(0, 0, w, h); }
  o.over?.({ x, w, h, un, P: (p, z) => P(...at(p), z), TX, sheet, sign: (s) => sign(x, s, w, h), SIDE, H });
  if (o.moon) moon(x, o.moon, w, h);
  for (const s of o.signs ?? []) sign(x, s, w, h);
  if (o.note) { x.font = `${14 * un}px Fond`; x.letterSpacing = "0px"; const W = x.measureText(o.note).width; sheet(x, 12 * un, h - 40 * un, W + 26 * un, 28 * un, un * 0.6); x.fillStyle = "#26170d"; x.textAlign = "left"; x.fillText(o.note, 25 * un, h - 21 * un); }
  return q.k;
};
const SHOTS = { ...(await import("./shots.js")).SHOTS, ...(await import("./shots-ariovist.js")).SHOTS };
window.still = (id, more = {}) => { if (!SHOTS[id]) throw new Error(`no shot ${id}`); return window.draw({ ...SHOTS[id], ...more }); };
window.ids = Object.keys(SHOTS);
