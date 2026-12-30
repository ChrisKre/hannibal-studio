/**
 * TRIAL (banner workshop, #773): three new banners whose cloth hangs in the wind of src/kits/wind.ts. The look is `banner.look`:
 *   hanging   a long cloth on a cross bar; standard   a long flag flown from the side of the pole; roundel   a gilt portrait with streamers.
 * Every cloth keeps its length: a strip is laid piece by piece at an angle, never pushed out of place. Everything follows from the
 * stand, the wind and the second.
 */
import * as T from "three";
import style from "../../../data/block-style.json" with { type: "json" };
import { TILT } from "../../scene/block-ground.ts";
import { COLOURS, lookOfSide } from "../../scene/settings.ts";
import { flutterAt, gustAt } from "../wind.ts";
import { type Paints, signShapes } from "./draw.ts";
import { COMMANDERS, type LeaderStand } from "./index.ts";

const B = style.banner;
export type Look = "hanging" | "standard" | "roundel";
const LEAN = (B.lean_degrees * Math.PI) / 180;
const UP = 1 / Math.cos(TILT - LEAN);
/** From where the light comes, upper left and in front. */
const LIGHT = new T.Vector3(-0.62, 0.42, 0.66).normalize();
const GOLD = ["#3a240b", "#8a6020", "#c79a35", "#f6dc8c"].map((c) => new T.Color(c));
const [INK, SMALL] = ["#26170d", "#6b4a28"];
type Ctx = CanvasRenderingContext2D;
type V3 = [number, number, number];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const rnd = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const seedOf = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);

/** Measures of each look, in widths of today's cloth, from the foot of the pole. `strip`: middle of the name strip; `half`, `tall`: the box names keep clear of. */
const SHAPE: Record<Look, { pole: number; sign: number; strip: [number, number]; half: number; tall: number }> = {
  hanging: { pole: 2.3, sign: 0.62, strip: [0, 1.12], half: 0.68, tall: 2.9 },
  standard: { pole: 2.3, sign: 0.6, strip: [0.55, 0.92], half: 1.6, tall: 2.9 },
  roundel: { pole: 2.35, sign: 0.6, strip: [0, 1.08], half: 0.75, tall: 2.9 },
};

/** A cloth: a grid of points, `lay` puts each where it is now; `u` along, `v` across, both 0 to 1. */
interface Cloth { g: T.BufferGeometry; nu: number; nv: number; lay: (now: Now) => (i: number, j: number) => V3 }
interface Now { t: number; wind: number; gust: number; sx: number; sz: number; go: number; seed: number }
interface Made { o: T.Group; cloths: Cloth[]; strip: T.Mesh; seed: number; loose: { o: T.Object3D; k: number }[] }

function grid(nu: number, nv: number): T.BufferGeometry {
  const g = new T.BufferGeometry();
  const n = (nu + 1) * (nv + 1);
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3));
  const uv = new Float32Array(n * 2);
  const ix: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const k = i * (nv + 1) + j;
    uv.set([i / nu, 1 - j / nv], 2 * k);
    if (i < nu && j < nv) ix.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1);
  }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.setIndex(ix);
  return g;
}

/** Lays the cloth and lights it: warm where it turns to the light, deep where it turns away, a sheen on the crest of a fold. */
function lay(c: Cloth, now: Now): void {
  const at = c.lay(now);
  const { nu, nv, g } = c;
  const [p, col] = [g.attributes.position as T.BufferAttribute, g.attributes.color as T.BufferAttribute];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.setXYZ(i * (nv + 1) + j, ...at(i, j));
  const [a, b, n] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const get = (o: T.Vector3, i: number, j: number) => o.fromBufferAttribute(p, clamp(i, 0, nu) * (nv + 1) + clamp(j, 0, nv));
  const q = new T.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    get(a, i + 1, j).sub(get(q, i - 1, j));
    get(b, i, j - 1).sub(get(q, i, j + 1));
    n.crossVectors(a, b).normalize();
    if (n.z < 0) n.negate();
    const l = n.dot(LIGHT);
    const lit = 0.16 + 1.18 * clamp((l + 0.05) / 0.9) ** 1.35;
    const sheen = 0.5 * clamp((l - 0.8) / 0.2) ** 2;
    col.setXYZ(i * (nv + 1) + j, lit * 1.06 + sheen, lit + 0.86 * sheen, lit * 0.9 + 0.55 * sheen);
  }
  p.needsUpdate = col.needsUpdate = true;
}

/** A flag that flies east from its edge at (x0, y0): `long` and `tall`; `from`: height as a share of the hoist's at the free end. */
function flies(x0: number, y0: number, z0: number, long: number, tall: number, taper: number, still: number, seed: number, nu = 56, nv = 12): Cloth {
  const S = new Float64Array((nu + 1) * (nv + 1) * 3);
  return { g: grid(nu, nv), nu, nv, lay: (w) => {
    // Going east with the wind the flag slackens, going west it is drawn tight; and it stays back when the pole starts or stops.
    const f = clamp(w.wind * (0.72 + 0.62 * w.gust) - 0.42 * clamp(w.sx, -1, 1), 0.12, 1.25);
    const slack = 1 - clamp(f / 1.05);
    const d = long / nu;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      let [x, y, z] = [x0, y0 - v * tall, z0];
      for (let i = 0; i <= nu; i++) {
        S.set([x, y, z], 3 * (i * (nv + 1) + j));
        const s = i / nu;
        const free = clamp((s - still) / (1 - still));
        // The wave runs out along the cloth, a little later at its lower edge, so that folds lie aslant.
        const turn = (0.5 + 1.1 * f) * flutterAt(0.18 + 0.95 * free, w.t - 0.16 * v, w.seed + seed) * (0.1 + 0.9 * free) + 0.5 * w.sz * (0.3 + s);
        const down = slack * (0.06 + 0.72 * s * Math.sqrt(s)) + 0.06 * s + 0.12 * free * flutterAt(0.7, 0.55 * w.t + 0.5 * v, w.seed + seed + 3) + 0.16 * Math.abs(w.sx) * s;
        const [ct, cd] = [Math.cos(turn), Math.cos(down)];
        x += d * ct * cd;
        // The free end is narrower, and the lower edge comes up to it.
        y += -d * Math.sin(down) + (v - 0.5) * tall * (1 - taper) * (1 / nu);
        z += d * Math.sin(turn);
      }
    }
    return (i, j) => { const k = 3 * (i * (nv + 1) + j); return [S[k]!, S[k + 1]!, S[k + 2]!]; };
  } };
}

/** A cloth that hangs from a bar at height `y0`, `wide` by `long`: it swings after the pole, the wind bellies it and runs down it. `u` is down, `v` across. */
function hangs(y0: number, z0: number, wide: number, long: number, nu = 34, nv = 22): Cloth {
  const S = new Float64Array((nu + 1) * (nv + 1) * 3);
  return { g: grid(nu, nv), nu, nv, lay: (w) => {
    const f = w.wind * (0.5 + 0.9 * w.gust);
    const d = long / nu;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv - 0.5;
      let [x, y, z] = [v * wide, y0, z0];
      for (let i = 0; i <= nu; i++) {
        const s = i / nu;
        // Folds fall from the loops and open towards the hem; they drift slowly with the wind.
        const calm = clamp((s - 0.42) / 0.3);
        const fold = 0.06 * (0.1 + calm) * Math.sin(v * 15.5 + 0.9 * Math.sin(0.7 * w.t + w.seed) + 1.2 * s) + 0.06 * calm * Math.sin(v * 7 - 1.7 * w.t);
        S.set([x - 0.05 * s * v * wide, y, z + fold], 3 * (i * (nv + 1) + j));
        const free = clamp((s - 0.4) / 0.6);
        const east = 0.75 * w.sx * (0.5 + 0.7 * s) + 0.34 * f * s + 0.22 * f * free * flutterAt(0.75, 0.6 * w.t - 0.5 * s, w.seed + 5);
        const near = 0.12 * f * Math.sin(3 * s) + (0.2 + 0.9 * f) * 0.72 * flutterAt(free * 0.9, w.t - 0.35 * v, w.seed) * free - 0.45 * w.sz;
        x += d * Math.sin(east);
        y -= d * Math.cos(east) * Math.cos(near);
        z += d * Math.sin(near);
      }
    }
    return (i, j) => { const k = 3 * (i * (nv + 1) + j); return [S[k]!, S[k + 1]!, S[k + 2]!]; };
  } };
}

/** Metal lit once: a dark foot, a warm middle, a bright edge towards the light. */
function gilt(g: T.BufferGeometry): T.BufferGeometry {
  g.computeVertexNormals();
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const [n, p] = [g.attributes.normal as T.BufferAttribute, g.attributes.position as T.BufferAttribute];
  const col = new Float32Array(n.count * 3);
  const c = new T.Color();
  for (let i = 0; i < n.count; i++) {
    const l = clamp(0.24 + 0.5 * (n.getX(i) * LIGHT.x + n.getY(i) * LIGHT.y + n.getZ(i) * LIGHT.z) + 0.3 * ((p.getY(i) - min.y) / Math.max(1e-6, max.y - min.y) - 0.35)) * 3;
    const k = Math.min(2, Math.floor(l));
    c.copy(GOLD[k]!).lerp(GOLD[k + 1]!, l - k).toArray(col, 3 * i);
  }
  g.setAttribute("color", new T.BufferAttribute(col, 3));
  return g;
}
/** Dark walnut, lit from the left. */
function walnut(g: T.BufferGeometry): T.BufferGeometry {
  const n = g.attributes.normal as T.BufferAttribute;
  const col = new Float32Array(n.count * 3);
  const c = new T.Color();
  for (let i = 0; i < n.count; i++) c.set("#24130a").lerp(new T.Color("#a06a3a"), clamp(0.18 + 0.8 * (n.getX(i) * LIGHT.x + n.getY(i) * LIGHT.y + n.getZ(i) * LIGHT.z))).toArray(col, 3 * i);
  g.setAttribute("color", new T.BufferAttribute(col, 3));
  return g;
}

// ---- What is painted -----------------------------------------------------------------------------------------------

const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement("canvas"); [c.width, c.height] = [Math.round(w), Math.round(h)]; return [c, c.getContext("2d")!]; };
const hex = (c: string, k: number, a = 1) => { const n = [1, 3, 5].map((i) => clamp(Math.round(parseInt(c.slice(i, i + 2), 16) * k), 0, 255)); return `rgba(${n.join()},${a})`; };
/** Dyed wool: the side's colour, richer in the middle, a woven pattern of leaves tone on tone, threads, and wear at the edges. */
function dye(x: Ctx, w: number, h: number, top: string): void {
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, hex(top, 1.3)); g.addColorStop(0.5, hex(top, 1.12)); g.addColorStop(1, hex(top, 0.92));
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  const m = 64;
  for (let r = 0; r * m * 0.86 < h + m; r++) for (let c = -1; c * m < w + m; c++) {
    const [cx, cy] = [(c + (r % 2) / 2) * m, r * m * 0.86];
    x.save(); x.translate(cx, cy);
    x.fillStyle = hex(top, 2.1, 0.2);
    for (const a of [-0.75, 0, 0.75]) { x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(-9, -4, 0, -21); x.quadraticCurveTo(9, -4, 0, 14); x.fill(); x.restore(); }
    x.beginPath(); x.arc(0, 18, 3.4, 0, 7); x.fill();
    x.restore();
  }
  const d = x.getImageData(0, 0, w, h);
  for (let i = 0, yy = 0; yy < d.height; yy++) for (let xx = 0; xx < d.width; xx++, i += 4) {
    const s = 1 + 0.07 * Math.sin(yy * 2.1) * Math.sin(xx * 2.1) + 0.1 * (rnd(xx, yy) - 0.5) + 0.06 * (rnd(Math.floor(xx / 3), yy) - 0.5);
    for (let k = 0; k < 3; k++) d.data[i + k]! *= s;
  }
  x.putImageData(d, 0, 0);
}
/** Gold thread along a path: a dark couching under it, the thread, and its stitches. */
function thread(x: Ctx, path: () => void, wide: number): void {
  x.lineJoin = "round";
  for (const [c, w, dash] of [["rgba(20,8,2,.55)", wide * 1.9, []], ["#9a6a20", wide, []], ["#f0cf78", wide * 0.62, [wide * 1.1, wide * 0.42]]] as const) {
    x.strokeStyle = c; x.lineWidth = w; x.setLineDash([...dash]); path(); x.stroke();
  }
  x.setLineDash([]);
}
/** Keeps only what lies inside the outline (shares of the sheet), then works its edge in gold. */
function cutTo(x: Ctx, w: number, h: number, pts: readonly (readonly [number, number])[], thick: number): void {
  const path = (inset = 0) => () => {
    const [mx, my] = [w / 2, h / 2];
    x.beginPath();
    pts.forEach(([a, b], i) => { const [px, py] = [a * w, b * h]; const [dx, dy] = [mx - px, my - py]; const l = Math.hypot(dx, dy); x[i ? "lineTo" : "moveTo"](px + (dx / l) * inset * 1.3, py + (dy / l) * inset * 1.3); });
    x.closePath();
  };
  x.globalCompositeOperation = "destination-in"; path()(); x.fillStyle = "#000"; x.fill();
  x.globalCompositeOperation = "source-atop";
  x.strokeStyle = "rgba(12,5,3,.62)"; x.lineWidth = thick * 5.4; path()(); x.stroke();
  x.globalCompositeOperation = "source-over";
}
/** The portrait, or the letter, in a round field worked in gold. */
function medal(x: Ctx, cx: number, cy: number, r: number, face: HTMLImageElement | null, who: { name: string; letter?: string }, top: string): void {
  x.save();
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip();
  const g = x.createRadialGradient(cx - 0.25 * r, cy - 0.3 * r, 0, cx, cy, r);
  g.addColorStop(0, hex(top, 1.9)); g.addColorStop(1, hex(top, 0.5));
  x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  if (face) { x.filter = "brightness(1.14) contrast(1.04)"; x.drawImage(face, 14, 14, 416, 416, cx - 1.02 * r, cy - 0.98 * r, 2.04 * r, 2.04 * r); x.filter = "none"; }
  else {
    const l = who.letter ?? who.name[0]!;
    x.font = `800 ${(l.length < 2 ? 1.35 : 1) * r}px Cinzel`; x.textAlign = "center"; x.textBaseline = "alphabetic";
    const y = cy + (l.length < 2 ? 0.47 : 0.35) * r;
    x.lineJoin = "round"; x.strokeStyle = "rgba(20,8,2,.7)"; x.lineWidth = 0.13 * r; x.strokeText(l, cx, y + 0.02 * r);
    const q = x.createLinearGradient(0, cy - 0.6 * r, 0, cy + 0.6 * r);
    q.addColorStop(0, "#fff0b4"); q.addColorStop(0.5, "#ecc862"); q.addColorStop(1, "#b9862a");
    x.fillStyle = q; x.fillText(l, cx, y);
  }
  const v = x.createRadialGradient(cx, cy, 0.62 * r, cx, cy, r);
  v.addColorStop(0, "rgba(16,8,4,0)"); v.addColorStop(1, "rgba(16,8,4,.45)");
  x.fillStyle = v; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  x.restore();
}
/** The side's sign in gold embroidery, `s` high. */
function badge(x: Ctx, side: string, cx: number, cy: number, s: number): void {
  for (const sh of signShapes(side)) {
    const p = sh.getPoints(20);
    const path = () => { x.beginPath(); p.forEach((q, i) => x[i ? "lineTo" : "moveTo"](cx + q.x * s, cy - q.y * s)); x.closePath(); };
    path(); x.fillStyle = "#d9ab48"; x.fill();
    thread(x, path, Math.max(2, 0.035 * s));
  }
}

export class Flown {
  private readonly scene: T.Scene;
  private readonly paints: Paints;
  private readonly look: Look;
  private readonly made = new Map<string, Made>();
  private readonly strips = new Map<string, { mat: T.Material; wide: number; tall: number }>();
  constructor(scene: T.Scene, paints: Paints, look: Look) {
    this.scene = scene;
    this.paints = paints;
    this.look = look;
  }
  async load(people: readonly string[]): Promise<void> {
    await Promise.all(people.map(async (who) => {
      if (this.made.has(who)) return;
      const face = FACES.has(who) ? await new T.ImageLoader().loadAsync(`/portraits/${who}-face.webp`) : null;
      if (!this.made.has(who)) this.made.set(who, this.make(who, face));
    }));
  }
  private sheet(c: HTMLCanvasElement): T.Texture {
    const m = new T.CanvasTexture(c);
    m.colorSpace = T.SRGBColorSpace;
    m.anisotropy = 8;
    return m;
  }

  private make(who: string, face: HTMLImageElement | null): Made {
    const p = COMMANDERS[who]! as { name: string; side: string; letter?: string };
    const top = COLOURS[p.side]!.top;
    const kind = lookOfSide(p.side).sign;
    const S = SHAPE[this.look];
    const o = new T.Group();
    const add = (g: T.BufferGeometry, m: T.Material | T.Material[], to: T.Object3D = o) => { const e = new T.Mesh(g, m); e.frustumCulled = false; to.add(e); return e; };
    const metal = this.paints.painted();
    // The pole, thinner upwards, with gilt bands, its foot, and the sign of the side on a small knob.
    add(walnut(new T.CylinderGeometry(0.026, 0.038, S.pole, 14).translate(0, S.pole / 2, 0)), metal);
    for (const y of [0.42, 0.5, S.pole - 0.05]) add(gilt(new T.CylinderGeometry(0.045, 0.045, 0.035, 14).translate(0, y, 0)), metal);
    add(gilt(new T.ConeGeometry(0.05, 0.2, 12).rotateX(Math.PI).translate(0, 0.02, 0)), metal);
    add(gilt(new T.SphereGeometry(0.075, 16, 12).scale(1, 0.8, 1).translate(0, S.pole + 0.02, 0)), metal);
    for (const s of signShapes(p.side)) add(gilt(new T.ExtrudeGeometry(s, { depth: 0.05, bevelThickness: 0.035, bevelSize: 0.03, bevelOffset: -0.012, bevelSegments: 4, curveSegments: 24 }).scale(S.sign, S.sign, 1).translate(0, S.pole + 0.07 + (kind === "crescent" ? 0.27 : kind === "eagle" ? 0.5 : 0.42) * S.sign, -0.02)), metal);
    const seed = seedOf(who);
    const cloths: Cloth[] = [];
    const loose: Made["loose"] = [];
    const cloth = (c: Cloth, w: number, h: number, paint: (x: Ctx, w: number, h: number) => void, turned = false) => {
      const [k, x] = canvas(w, h);
      paint(x, w, h);
      if (turned) { const uv = c.g.attributes.uv as T.BufferAttribute; for (let i = 0; i < uv.count; i++) { const [a, b] = [uv.getX(i), uv.getY(i)]; uv.setXY(i, 1 - b, 1 - a); } }
      add(c.g, this.paints.painted(this.sheet(k)));
      cloths.push(c);
    };
    const tassel = (x: number, y: number, z: number, long: number) => {
      const t = new T.Group();
      t.position.set(x, y, z);
      add(gilt(new T.CylinderGeometry(0.012, 0.012, long, 6).translate(0, -long / 2, 0)), metal, t);
      add(gilt(new T.SphereGeometry(0.04, 10, 8).translate(0, -long, 0)), metal, t);
      add(gilt(new T.ConeGeometry(0.052, 0.17, 10).translate(0, -long - 0.09, 0)), metal, t);
      o.add(t);
      loose.push({ o: t, k: 0.8 + 0.4 * rnd(x * 10, seed) });
    };
    if (this.look === "hanging") {
      add(walnut(new T.CylinderGeometry(0.03, 0.03, 1.24, 12).rotateZ(Math.PI / 2).translate(0, 2.15, 0.05)), metal);
      for (const x of [-0.64, 0.64]) add(gilt(new T.SphereGeometry(0.062, 14, 10).translate(x, 2.15, 0.05)), metal);
      for (const x of [-0.42, -0.14, 0.14, 0.42]) add(gilt(new T.CylinderGeometry(0.042, 0.042, 0.06, 12).rotateZ(Math.PI / 2).translate(x, 2.15, 0.05)), metal);
      for (const x of [-0.6, 0.6]) tassel(x, 2.13, 0.1, 0.3);
      const [w, h] = [640, 1100];
      const pts = kind === "eagle" ? [[0, 0], [1, 0], [1, 0.9], [0, 0.9]] as const : kind === "boar" ? [[0, 0], [1, 0], [1, 1], [0.5, 0.82], [0, 1]] as const : [[0, 0], [1, 0], [1, 0.8], [0.835, 0.97], [0.667, 0.82], [0.5, 1], [0.333, 0.82], [0.165, 0.97], [0, 0.8]] as const;
      cloth(hangs(2.15, 0.1, 1, 1.72), w, h, (x) => {
        dye(x, w, h, top);
        cutTo(x, w, h, pts, 9);
        x.globalCompositeOperation = "source-atop";
        const k = 1.0;
        thread(x, () => { x.beginPath(); pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](w / 2 + (a - 0.5) * w * 0.9 * k, 32 + b * h - (b > 0.5 ? 62 : 0))); x.closePath(); }, 9);
        x.globalCompositeOperation = "source-over";
        medal(x, w / 2, 315, 246, face, p, top);
        thread(x, () => { x.beginPath(); x.arc(w / 2, 315, 248, 0, 7); }, 15);
        if (kind === "eagle") fringe(x, 0, 0.9 * h, w, 0.1 * h, 26, false);
      }, true);
    } else if (this.look === "standard") {
      const [w, h] = [1280, 640];
      const pts = kind === "eagle" ? [[0, 0], [0.95, 0], [0.95, 1], [0, 1]] as const : kind === "boar" ? [[0, 0], [1, 0], [0.78, 0.5], [1, 1], [0, 1]] as const : [[0, 0], [0.8, 0], [0.97, 0.165], [0.81, 0.333], [1, 0.5], [0.81, 0.667], [0.97, 0.835], [0.8, 1], [0, 1]] as const;
      for (const y of [2.08, 1.72, 1.36]) add(gilt(new T.TorusGeometry(0.05, 0.014, 8, 16).translate(0.02, y, 0.03)), metal);
      tassel(0.02, S.pole - 0.06, 0.06, 0.24);
      cloth(flies(0.03, 2.2, 0.05, 1.95, 1, 0.8, 0.5, 1), w, h, (x) => {
        dye(x, w, h, top);
        // Broad band of gold cloth between the portrait and the free end.
        cutTo(x, w, h, pts, 9);
        x.globalCompositeOperation = "source-atop";
        thread(x, () => { x.beginPath(); pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](18 + a * w * 0.955, h / 2 + (b - 0.5) * h * 0.89)); x.closePath(); }, 9);
        badge(x, p.side, 885, 335, kind === "crescent" ? 330 : 250);
        x.globalCompositeOperation = "source-over";
        medal(x, 330, h / 2, 262, face, p, top);
        thread(x, () => { x.beginPath(); x.arc(330, h / 2, 264, 0, 7); }, 15);
        if (kind === "eagle") fringe(x, 0.95 * w, 0, 0.05 * w, h, 24, true);
      });
    } else {
      // Two streamers fly from behind the gilt ring, one over the other.
      for (const [i, [y, z, long, tall]] of ([[2.12, -0.06, 1.85, 0.42], [1.68, -0.1, 1.55, 0.38]] as const).entries()) {
        const [w, h] = [1280, 288];
        const pts = kind === "eagle" ? [[0, 0], [0.96, 0.04], [0.96, 0.96], [0, 1]] as const : [[0, 0], [1, 0.05], [0.88, 0.5], [1, 0.95], [0, 1]] as const;
        cloth(flies(0.12, y, z, long, tall, 0.62, 0.12, 11 + 7 * i, 60, 8), w, h, (x) => {
          dye(x, w, h, top);
          cutTo(x, w, h, pts, 7);
          x.globalCompositeOperation = "source-atop";
          for (const v of [0.13, 0.87]) thread(x, () => { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, (v < 0.5 ? 0.17 : 0.83) * h); }, 9);
          x.globalCompositeOperation = "source-over";
          if (kind === "eagle") fringe(x, 0.96 * w, 0.04 * h, 0.04 * w, 0.92 * h, 22, true);
        });
      }
      const [k, x] = canvas(640, 640);
      medal(x, 320, 320, 300, face, p, top);
      const disc = add(new T.CircleGeometry(0.5, 64).translate(0, 1.74, 0.12), this.paints.painted(this.sheet(k)));
      disc.geometry.setAttribute("color", new T.BufferAttribute(new Float32Array(66 * 3).fill(1.06), 3));
      add(gilt(new T.TorusGeometry(0.52, 0.036, 16, 72).translate(0, 1.74, 0.12)), metal);
      add(gilt(new T.TorusGeometry(0.455, 0.013, 8, 72).translate(0, 1.74, 0.15)), metal);
      for (let q = 0; q < 12; q++) add(gilt(new T.SphereGeometry(0.026, 8, 6).translate(0.52 * Math.sin((q * Math.PI) / 6), 1.74 + 0.52 * Math.cos((q * Math.PI) / 6), 0.18)), metal);
      add(new T.CircleGeometry(0.52, 40).translate(0, 1.74, -0.02), this.paints.toon("#2a180c"));
      for (const q of [-0.36, 0.36]) tassel(q, 1.36, 0.08, 0.16);
    }
    const strip = add(new T.PlaneGeometry(1, 1), this.paints.painted());
    strip.position.set(S.strip[0], S.strip[1], 0.55);
    strip.geometry.setAttribute("color", new T.BufferAttribute(new Float32Array(12).fill(1), 3));
    o.visible = false;
    this.scene.add(o);
    return { o, cloths, strip, seed, loose };
  }

  /** The name on a short strip of parchment with curled, forked ends, and under it the number of men. */
  private words(name: string, line: string): { mat: T.Material; wide: number; tall: number } {
    const key = `${name}|${line}`;
    let p = this.strips.get(key);
    if (p) return p;
    const [, m] = canvas(8, 8);
    const font = (x: Ctx, size: number, weight: number) => { x.font = `${weight} ${size}px Cinzel`; (x as Ctx & { letterSpacing: string }).letterSpacing = `${0.045 * size}px`; };
    font(m, 92, 800);
    let wide = m.measureText(name).width;
    font(m, 50, 700);
    if (line) wide = Math.max(wide, m.measureText(line).width);
    const [w, h, e] = [Math.ceil(wide + 190), line ? 196 : 146, 58];
    const [c, x] = canvas(w, h);
    const sag = 7;
    // The two ends lie folded behind the strip and hang a little lower.
    const tone = (q: Ctx, k: number) => { const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hex("#f3e4c0", k)); g.addColorStop(0.6, hex("#ecdcb4", k)); g.addColorStop(1, hex("#d6bf91", k)); return g; };
    const edge = (q: Ctx) => { q.strokeStyle = "rgba(90,54,20,.85)"; q.lineWidth = 5; q.lineJoin = "round"; q.stroke(); };
    for (const s of [-1, 1]) {
      const X = (v: number) => (s < 0 ? v : w - v);
      x.beginPath(); x.moveTo(X(4), 24); x.lineTo(X(e + 34), 24); x.lineTo(X(e + 34), h - 5); x.lineTo(X(4), h - 5); x.lineTo(X(30), h / 2 + 10); x.closePath();
      x.fillStyle = tone(x, 0.72); x.fill(); edge(x);
      x.beginPath(); x.moveTo(X(e), h - 22); x.lineTo(X(e + 34), h - 22); x.lineTo(X(e + 34), h - 5); x.closePath(); x.fillStyle = "#5a3614"; x.fill();
    }
    x.beginPath(); x.moveTo(e, 5); x.quadraticCurveTo(w / 2, 5 + sag, w - e, 5); x.lineTo(w - e, h - 22); x.quadraticCurveTo(w / 2, h - 22 + sag, e, h - 22); x.closePath();
    x.fillStyle = tone(x, 1); x.fill();
    x.save(); x.clip();
    for (let i = 0; i < 1400; i++) { x.fillStyle = rnd(i, 3) > 0.5 ? "rgba(96,56,18,.07)" : "rgba(255,250,225,.12)"; x.fillRect(rnd(i, 1) * w, rnd(i, 2) * h, 2 + 14 * rnd(i, 4), 1.6); }
    for (const s of [0, 1]) { const g = x.createLinearGradient(s ? w - e : e, 0, s ? w - e - 40 : e + 40, 0); g.addColorStop(0, "rgba(96,56,18,.38)"); g.addColorStop(1, "rgba(96,56,18,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    x.restore(); edge(x);
    x.textAlign = "center";
    font(x, 92, 800); x.fillStyle = INK; x.fillText(name, w / 2 + 2, 97);
    font(x, 50, 700); x.fillStyle = SMALL; if (line) x.fillText(line, w / 2 + 1, 152);
    const tall = (0.45 * h) / 196;
    p = { mat: this.paints.painted(this.sheet(c)), wide: (tall * w) / h, tall };
    this.strips.set(key, p);
    return p;
  }

  private static scale = (l: Pick<LeaderStand, "large">) => mix(1.4, 1, l.large);
  size(l: Pick<LeaderStand, "name" | "number" | "large" | "side" | "alpha">): { half: number; tall: number } {
    const p = this.words(l.name, l.number);
    const S = SHAPE[this.look];
    return { half: l.side * l.alpha * Math.max(S.half, (p.wide * Flown.scale(l)) / 2), tall: l.side * l.alpha * S.tall };
  }

  draw(list: readonly LeaderStand[], t: number, wind = 0.5): void {
    for (const b of this.made.values()) b.o.visible = false;
    for (const l of list) {
      const b = this.made.get(l.person);
      if (!b) throw new Error(`the banner of ${l.person} is not loaded`);
      const p = this.words(l.name, l.number);
      const k = Flown.scale(l);
      b.strip.material = p.mat;
      b.strip.scale.set(p.wide * k, p.tall * k, 1);
      const [sx, sz] = [l.swing?.[0] ?? 0, l.swing?.[1] ?? 0];
      const now: Now = { t, wind, gust: gustAt(t, b.seed), sx, sz, go: l.go, seed: b.seed };
      for (const c of b.cloths) lay(c, now);
      for (const q of b.loose) q.o.rotation.z = 0.95 * q.k * sx + 0.2 * wind * (0.6 + now.gust) + 0.08 * Math.sin(3.1 * t * q.k + b.seed);
      b.o.visible = true;
      // Whoever carries it walks: it dips a little with every step.
      const s = l.side * l.alpha;
      b.o.position.set(l.x, l.z + 0.012 * s * l.go * Math.abs(Math.sin(5.2 * t)), -l.y);
      b.o.scale.set(s, s * UP, s);
      b.o.rotation.set(-LEAN, 0, 0.13 * -sx + 0.014 * l.go * Math.sin(5.2 * t) + 0.008 * wind * Math.sin(1.3 * t + b.seed));
    }
  }
}
const FACES = new Set(["hannibal", "publius-scipio", "scipio-africanus"]);
/** Threads of gold along an edge. */
function fringe(x: Ctx, x0: number, y0: number, w: number, h: number, n: number, side: boolean): void {
  for (let i = 0; i < n; i++) {
    x.fillStyle = ["#b9862a", "#d9ab48", "#a87722"][i % 3]!;
    const s = (side ? h : w) / n;
    side ? x.fillRect(x0, y0 + (i + 0.08) * s, w * (0.9 + 0.1 * rnd(i, 2)), 0.84 * s) : x.fillRect(x0 + (i + 0.08) * s, y0, 0.84 * s, h * (0.9 + 0.1 * rnd(i, 2)));
  }
  x.fillStyle = "#8a5f1c";
  side ? x.fillRect(x0 - 3, y0, 9, h) : x.fillRect(x0, y0 - 3, w, 9);
}
