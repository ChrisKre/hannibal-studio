/**
 * Every kind of troops and people on open ground: sizes and marks from data/block-style.json, the land of the Rhône trial.
 * window.troops(LIST, VIEW, t) draws; LIST: { id: "block.foot", side: "C", x, y, h, s, sign }.
 */
import { style, T, H, cl, mix, engine, groundMesh, two, U, NOISE, grain, leaves, GM, toon, blockMesh, inst, treeGeo, rect, SIDE, portrait } from "./engine.js";

export const E = engine();
const m = { west: -900, north: 600, w: 451, h: 301, cell: 4 };
export const ht = (x, y) => 5 * Math.sin(x / 170 + 1) * Math.sin(y / 130) + 1.6 * Math.sin(x / 41) * Math.sin(y / 37 + 2);
const land = two(new T.MeshLambertMaterial({ color: 0xffffff }), (q) => {
  Object.assign(q.uniforms, U);
  q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;varying vec3 wn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;wn=normal;");
  // The same land as scratch/block-trial/look.ts, without river, rock and wood.
  q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 wp;varying vec3 wn;${NOISE}`).replace("#include <map_fragment>", `{vec2 w=wp.xz/2.2;
float n=fb(w/7.),b=fb(vec2(w.x/3.,w.y/9.)+4.),l=fb(w/42.+9.);
vec3 c=mix(vec3(.088,.090,.046),vec3(.052,.062,.034),smoothstep(.35,.65,fb(w/90.+2.)));
c*=.42+.55*n+.42*b+.5*(l-.4);c=mix(c,vec3(.12,.10,.065),smoothstep(.52,.72,fb(w/31.+20.))*.6);
c*=.86+.28*n1(w*1.3);diffuseColor.rgb=c*1.55;}`);
  grain(q, { unit: "1.1", slope: [0.3, 0.4], amount: style.finish.grain.close });
});
E.scene.add(groundMesh(m, ht, land));
const put = blockMesh(E.scene, 3000);
export const TREES = [];
for (let i = 0; i < 900; i++) {
  const [x, y] = [mix(-620, 620, H(i, 1)), mix(-400, 400, H(i, 2))];
  if (Math.abs(x) < 285 && Math.abs(y) < 135) continue; // room for the units
  if (i > 170 && Math.sin(x / 90 + 1) * Math.sin(y / 70) + 0.5 * Math.sin(x / 37) * Math.sin(y / 31 + 1) < 0.12) continue; // woods, and single trees between
  TREES.push({ x, y, z: ht(x, y) - 1, s: 17 + 10 * H(i, 3), h: i, k: 0.7 + 0.5 * H(i, 4) });
}
export const woods = [0, 1, 2, 3].map((k) => inst(E.scene, treeGeo(k), TREES.filter((_, i) => (i & 3) === k), leaves(toon())));

// ---------- the portrait square and the round pieces
const P = style.pieces["block.commander"].portrait;
const heroes = {};
for (const who of Object.keys(style.portraits.people)) E.scene.add((heroes[who] = await portrait(who, P)));
const signs = {
  messenger: (x) => { x.moveTo(110, 330); x.quadraticCurveTo(260, 340, 350, 170); x.moveTo(265, 190); x.lineTo(360, 160); x.lineTo(385, 260); },
  scout: (x) => { x.moveTo(100, 256); x.quadraticCurveTo(256, 90, 412, 256); x.quadraticCurveTo(256, 422, 100, 256); x.moveTo(300, 256); x.arc(256, 256, 44, 0, 7); },
  "standard bearer": (x) => { x.moveTo(190, 400); x.lineTo(190, 120); x.lineTo(370, 180); x.lineTo(190, 245); },
  guide: (x) => { for (const a of [1.57, 3.67, 5.76]) { x.moveTo(256, 256); x.lineTo(256 + 140 * Math.cos(a), 256 + 140 * Math.sin(a)); } },
};
const rounds = new T.Group();
E.scene.add(rounds);
const round = (o) => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = SIDE[o.side].f;
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = x.fillStyle = SIDE[o.side].l;
  x.lineWidth = 34;
  x.lineJoin = x.lineCap = "round";
  if (signs[o.sign]) { x.beginPath(); signs[o.sign](x); x.stroke(); }
  else { x.font = "300px Cinzel"; x.textAlign = "center"; x.fillText(o.sign, 256, 365); }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  const r = style.pieces["block.person"].round / 2;
  const top = two(new T.MeshToonMaterial({ map: t, gradientMap: GM }));
  const rim = two(new T.MeshToonMaterial({ color: style.pieces["block.person"].rim, gradientMap: GM }));
  const g = new T.Group();
  g.add(new T.Mesh(new T.CylinderGeometry(r * 1.12, r * 1.12, 7, 40).translate(0, 3.5, 0), rim));
  g.add(new T.Mesh(new T.CylinderGeometry(r, r, 2, 40).rotateY(Math.PI / 2).translate(0, 7.6, 0), [rim, top, rim]));
  g.children.forEach((q) => (q.castShadow = true));
  g.position.set(o.x, ht(o.x, o.y), -o.y);
  rounds.add(g);
};

const block = (out, o, dx, dy, [L, W, h], r, extra) => {
  const [c, s] = [Math.cos(o.h ?? 0), Math.sin(o.h ?? 0)];
  const [x, y] = [o.x + dx * c + dy * s, o.y - dx * s + dy * c];
  out.push({ x, y, z: ht(x, y) + h / 2, h: o.h ?? 0, L, W, H: h, sd: o.side, r, ...extra });
};
/** The blocks of one unit, as data/block-style.json says. Every block carries the mark; `whole` lays one over the unit (campaign map). */
export const unit = (out, o) => {
  const p = style.pieces[o.id];
  for (let r = 0; r < p.ranks; r++) for (let f = 0; f < p.files; f++) {
    const k = r * p.files + f;
    let [dx, dy] = [-(r - (p.ranks - 1) / 2) * p.gap[0], ((p.files - 1) / 2 - f) * p.gap[1]];
    if (p.groups_of) { // a chessboard: the middle row of groups stands off to the side
      const [a, b] = [Math.floor(r / 2), Math.floor(f / 2)];
      dx -= (a - 1) * 9;
      dy -= (b - 1) * 13 + (a === 1 ? 9.5 : -3);
    }
    if (p.loose) (dx += (H(k, 5) - 0.5) * 2 * p.loose), (dy += (H(k, 14) - 0.5) * 2 * p.loose);
    const size = [...p.block];
    if (o.id === "block.gauls") size[2] *= 0.85 + 0.4 * H(k, 21);
    block(out, o, dx, dy, size, p.each || !o.whole ? rect(o.side, p.mark) : rect(o.side, p.mark, (p.ranks - 1 - r) / p.ranks, f / p.files, 1 / p.ranks, 1 / p.files));
    if (p.mark === "tusk") for (const v of [-6, 6]) block(out, o, dx + p.block[0] / 2 + 6, dy + v, [13, 3.4, 3.4], rect(o.side, "x", 0.49, 0.49, 0.02, 0.02), { tusk: true });
  }
};
const commander = (out, o) => {
  const hero = heroes[o.who ?? "hannibal"];
  hero.visible = true;
  hero.position.set(o.x, ht(o.x, o.y), -o.y);
  const p = style.pieces["block.commander"];
  const n = o.guard ?? p.guard;
  const ring = style.portraits.plate.ring;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 2 * Math.PI;
    const g = { ...o, x: o.x + Math.cos(a) * P * ring[0], y: o.y + Math.sin(a) * P * ring[1], h: -a };
    block(out, g, 0, 0, p.guard_block, rect(o.side, "none"), { rim: true });
  }
};
window.troops = (list, v, t = 2, o = {}) => {
  for (const h of Object.values(heroes)) h.visible = false;
  rounds.clear();
  const out = [];
  for (const q of list) q.id === "block.person" ? round(q) : q.id === "block.commander" ? commander(out, q) : unit(out, q);
  put(out);
  woods.forEach((w) => (w.visible = o.trees !== 0));
  const w = o.w ?? 1920;
  const q = E.draw({ ...v, h0: ht(v.x, v.y) }, w, (w * 9) / 16, t, { a: o.light ?? "evening" }, { ss: o.ss ?? 1.5, pad: 60 });
  o.after?.(q); // what is painted on top, the glow of a fire
  return q.k;
};
window.VIEWS = { far: 900, middle: 400, close: 230 };
