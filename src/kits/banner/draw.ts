/**
 * The commander's banner on the campaign map (#417, the side-flown standard since 30 Dec 2026): a long cloth with a portrait or a
 * letter flies from the side of a pole, under the sign of its side, and a strip of parchment carries the name and the number of men.
 * It stands at the head of the army and faces the camera; cloth.ts says how the cloth lies. Everything follows from the stand, the
 * wind and the second. The cloth is lit here and not by the sun of the scene, so that the side's colour reads in every light.
 */
import * as T from "three";
import style from "../../../data/block-style.json" with { type: "json" };
import { TILT } from "../../scene/block-ground.ts";
import { COLOURS, lookOfSide } from "../../scene/settings.ts";
import { gustAt } from "../wind.ts";
import { FLAG, flagAt, PIECES } from "./cloth.ts";
import { PENNANT } from "./gather.ts";
import { BANNER, COMMANDERS, type LeaderStand } from "./index.ts";

const B = style.banner;
/** How far the banner leans back, and how much taller it is made so that the slanted camera sees its true shape. */
const LEAN = (B.lean_degrees * Math.PI) / 180;
const UP = 1 / Math.cos(TILT - LEAN);
/** From where the light comes: upper left and in front. */
const LIGHT = new T.Vector3(-0.62, 0.42, 0.66).normalize();
const GOLD = B.gold.map((c) => new T.Color(c));
/** Lengths in widths of a banner: the pole's upper end, how large the sign on it is, and where the strip with the name begins, its middle's height and how far it is in front. */
const [POLE, SIGN, STRIP] = [2.3, { crescent: 0.6, eagle: 0.6, boar: 0.48 }, { x: -0.27, y: 0.92, z: 0.55 }];
/** How high the sign's middle is over the pole's end, by sign. */
const RISE = { crescent: 0.27, eagle: 0.5, boar: 0.42 };
type Ctx = CanvasRenderingContext2D;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const rnd = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const seedOf = (who: string) => [...who].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);

/** The right wing of Rome's eagle with half its tail, from the neck down, and its head, which looks to the right; about its middle. */
const WING: [number, number][] = [[0.07, 0.3], [0.16, 0.26], [0.3, 0.38], [0.46, 0.52], [0.62, 0.6], [0.66, 0.44], [0.58, 0.43], [0.62, 0.28], [0.52, 0.29], [0.53, 0.15], [0.42, 0.18], [0.4, 0.05], [0.3, 0.1], [0.22, -0.02], [0.14, -0.12], [0.1, -0.24], [0.22, -0.5], [0.08, -0.46]];
const HEAD: [number, number][] = [[-0.06, 0.48], [0, 0.5], [0.08, 0.49], [0.12, 0.43], [0.21, 0.38], [0.11, 0.36]];
/** A boar on a pole, looking to the right, for peoples whose standard it is taken to be: a guess (docs/features/renderer/README.md). */
const BOAR: [number, number][] = [[-0.62, 0.12], [-0.55, 0.26], [-0.42, 0.3], [-0.36, 0.42], [-0.26, 0.33], [-0.16, 0.46], [-0.06, 0.35], [0.05, 0.47], [0.14, 0.34], [0.26, 0.4], [0.32, 0.26], [0.46, 0.18], [0.66, 0.02], [0.64, -0.08], [0.5, -0.08], [0.52, 0.02], [0.44, -0.04], [0.36, -0.14], [0.36, -0.42], [0.24, -0.42], [0.2, -0.18], [-0.18, -0.16], [-0.24, -0.42], [-0.37, -0.42], [-0.38, -0.2], [-0.5, -0.06], [-0.58, 0.02], [-0.72, 0.0], [-0.72, 0.08]];
/** The outline of a side's sign, about its middle. */
export function signShapes(side: string): T.Shape[] {
  const look = lookOfSide(side).sign;
  if (look === "eagle") return [new T.Shape([...[...HEAD, ...WING, [0, -0.52] as const].map(([x, y]) => new T.Vector2(x, y)), ...WING.map(([x, y]) => new T.Vector2(-x, y)).reverse(), new T.Vector2(-0.09, 0.4)])];
  if (look === "boar") return [new T.Shape(BOAR.map(([x, y]) => new T.Vector2(x, y)).reverse())];
  const [crescent, disc] = [new T.Shape(), new T.Shape()];
  crescent.absarc(0, 0, 0.27, Math.PI * 0.94, Math.PI * 2.06, false);
  crescent.absarc(0, 0.12, 0.235, Math.PI * 1.98, Math.PI * 1.02, true);
  disc.absarc(0, 0.12, 0.12, 0, 2 * Math.PI, false);
  return [crescent, disc];
}

/** The cloth's grid, not yet laid. */
function grid(): T.BufferGeometry {
  const [nu, nv] = PIECES;
  const g = new T.BufferGeometry();
  const n = (nu + 1) * (nv + 1);
  const uv = new Float32Array(n * 2);
  const corners: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const k = i * (nv + 1) + j;
    uv.set([i / nu, 1 - j / nv], 2 * k);
    if (i < nu && j < nv) corners.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1);
  }
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.setIndex(corners);
  return g;
}
/** Lights the cloth as it lies: warm where it turns to the light, deep where it turns away, a sheen on the crest of a fold. */
function light(g: T.BufferGeometry): void {
  const [nu, nv] = PIECES;
  const [p, c] = [g.attributes.position as T.BufferAttribute, g.attributes.color as T.BufferAttribute];
  const [a, b, n, q] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const get = (o: T.Vector3, i: number, j: number) => o.fromBufferAttribute(p, clamp(i, 0, nu) * (nv + 1) + clamp(j, 0, nv));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    get(a, i + 1, j).sub(get(q, i - 1, j));
    get(b, i, j - 1).sub(get(q, i, j + 1));
    n.crossVectors(a, b).normalize();
    if (n.z < 0) n.negate();
    const l = n.dot(LIGHT);
    const lit = 0.16 + 1.18 * clamp((l + 0.05) / 0.9) ** 1.35;
    const sheen = 0.5 * clamp((l - 0.8) / 0.2) ** 2;
    c.setXYZ(i * (nv + 1) + j, lit * 1.06 + sheen, lit + 0.86 * sheen, lit * 0.9 + 0.55 * sheen);
  }
  p.needsUpdate = c.needsUpdate = true;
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
  for (let i = 0; i < n.count; i++) c.set(B.wood[0]!).lerp(new T.Color(B.wood[1]!), clamp(0.18 + 0.8 * (n.getX(i) * LIGHT.x + n.getY(i) * LIGHT.y + n.getZ(i) * LIGHT.z))).toArray(col, 3 * i);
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

/** Threads of gold along the free edge. */
function fringe(x: Ctx, x0: number, y0: number, w: number, h: number, n: number): void {
  for (let i = 0; i < n; i++) {
    x.fillStyle = [B.gold[1]!, B.gold[2]!, "#a87722"][i % 3]!;
    x.fillRect(x0, y0 + ((i + 0.08) * h) / n, w * (0.9 + 0.1 * rnd(i, 2)), (0.84 * h) / n);
  }
  x.fillStyle = "#8a5f1c";
  x.fillRect(x0 - 3, y0, 9, h);
}

interface Banner {
  o: T.Group;
  /** The pole with its bands and sign, which one who shares another's pole does without. */
  staff: T.Group;
  /** The piece of pole under a banner that sits higher. */
  post: T.Mesh;
  cloth: T.BufferGeometry;
  strip: T.Mesh;
  tassel: T.Group;
  seed: number;
}
/** The outline of a side's cloth in shares of its length and height, from the upper corner at the pole: a straight edge for a fringe, two points under a boar, three for the others. */
const OUTLINE: Record<string, [number, number][]> = {
  eagle: [[0, 0], [0.95, 0], [0.95, 1], [0, 1]],
  boar: [[0, 0], [1, 0], [0.8, 0.5], [1, 1], [0, 1]],
  crescent: [[0, 0], [0.8, 0], [0.97, 0.165], [0.81, 0.333], [1, 0.5], [0.81, 0.667], [0.97, 0.835], [0.8, 1], [0, 1]],
};

export class Banners {
  private readonly scene: T.Scene;
  /** A surface that brings its own light in its points' colours, with or without a picture. */
  private readonly painted: (map?: T.Texture) => T.MeshBasicMaterial;
  private readonly mats: T.MeshBasicMaterial[] = [];
  private readonly made = new Map<string, Banner>();
  /** Strips by their words; a film changes them seldom. */
  private readonly strips = new Map<string, { mat: T.Material; wide: number; tall: number }>();
  constructor(scene: T.Scene, painted: (map?: T.Texture) => T.MeshBasicMaterial) {
    this.scene = scene;
    this.painted = (map) => {
      const m = painted(map);
      this.mats.push(m);
      return m;
    };
  }

  /** Makes the banners a scene shows; `draw` refuses a person without one. */
  async load(people: readonly string[]): Promise<void> {
    await Promise.all(people.map(async (who) => {
      if (this.made.has(who)) return;
      const file = `${who}-face.webp`;
      const face = COMMANDERS[who]!.from ? await new T.ImageLoader().loadAsync(`/portraits/${file}`).catch(() => { throw new Error(`the face data/portraits/${file} does not load`); }) : null;
      if (!this.made.has(who)) this.made.set(who, this.make(who, face));
    }));
  }
  private sheet(c: HTMLCanvasElement): T.Texture {
    const m = new T.CanvasTexture(c);
    m.colorSpace = T.SRGBColorSpace;
    m.anisotropy = 8;
    return m;
  }

  private make(who: string, face: HTMLImageElement | null): Banner {
    const p = COMMANDERS[who]!;
    const { sign } = lookOfSide(p.side);
    const o = new T.Group();
    const add = (g: T.BufferGeometry, m: T.Material, to: T.Object3D = o) => {
      const e = new T.Mesh(g, m);
      e.frustumCulled = false;
      to.add(e);
      return e;
    };
    // Nothing here casts a shadow: at this size it would lie over a whole coast, and the pole's would read as a route.
    const metal = this.painted();
    const staff = new T.Group();
    o.add(staff);
    // The pole, thinner upwards, with gilt bands and an iron foot; the sign of its side on a knob; three rings that hold the cloth.
    add(walnut(new T.CylinderGeometry(0.026, 0.038, POLE, 14).translate(0, POLE / 2, 0)), metal, staff);
    const post = add(walnut(new T.CylinderGeometry(0.038, 0.04, 1, 14).translate(0, -0.5, 0)), metal);
    for (const y of [0.42, 0.5, POLE - 0.05]) add(gilt(new T.CylinderGeometry(0.045, 0.045, 0.035, 14).translate(0, y, 0)), metal, staff);
    add(gilt(new T.ConeGeometry(0.05, 0.2, 12).rotateX(Math.PI).translate(0, 0.02, 0)), metal, staff);
    add(gilt(new T.SphereGeometry(0.075, 16, 12).scale(1, 0.8, 1).translate(0, POLE + 0.02, 0)), metal, staff);
    for (const s of signShapes(p.side)) add(gilt(new T.ExtrudeGeometry(s, { depth: 0.05, bevelThickness: 0.035, bevelSize: 0.03, bevelOffset: -0.012, bevelSegments: 4, curveSegments: 24 }).scale(SIGN[sign], SIGN[sign], 1).translate(0, POLE + 0.07 + RISE[sign] * SIGN[sign], -0.02)), metal, staff);
    for (const y of [2.08, 1.72, 1.36]) add(gilt(new T.TorusGeometry(0.05, 0.014, 8, 16).translate(0.02, y, 0.03)), metal);
    const tassel = new T.Group();
    tassel.position.set(0.02, POLE - 0.06, 0.06);
    add(gilt(new T.CylinderGeometry(0.012, 0.012, 0.24, 6).translate(0, -0.12, 0)), metal, tassel);
    add(gilt(new T.SphereGeometry(0.04, 10, 8).translate(0, -0.24, 0)), metal, tassel);
    add(gilt(new T.ConeGeometry(0.052, 0.17, 10).translate(0, -0.33, 0)), metal, tassel);
    o.add(tassel);

    const { top, stripe } = COLOURS[p.side]!;
    const [w, h] = [1280, 640];
    const [c, x] = canvas(w, h);
    const edge = OUTLINE[sign]!;
    dye(x, w, h, top);
    if (stripe) for (const v of [0.17, 0.83]) { x.fillStyle = hex(stripe, 1.2, 0.92); x.fillRect(0, (v - 0.085) * h, w, 0.17 * h); }
    cutTo(x, w, h, edge, 9);
    x.globalCompositeOperation = "source-atop";
    thread(x, () => { x.beginPath(); edge.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](18 + a * w * 0.955, h / 2 + (b - 0.5) * h * 0.89)); x.closePath(); }, 9);
    badge(x, p.side, sign === "boar" ? 850 : 885, 335, sign === "crescent" ? 330 : sign === "boar" ? 235 : 250);
    x.globalCompositeOperation = "source-over";
    medal(x, 330, h / 2, 262, face, p, top);
    thread(x, () => { x.beginPath(); x.arc(330, h / 2, 264, 0, 7); }, 15);
    if (sign === "eagle") fringe(x, 0.95 * w, 0, 0.05 * w, h, 24);
    const cloth = grid();
    add(cloth, this.painted(this.sheet(c)));

    const strip = add(new T.PlaneGeometry(1, 1), metal);
    strip.geometry.setAttribute("color", new T.BufferAttribute(new Float32Array(12).fill(1), 3));
    o.visible = false;
    this.scene.add(o);
    return { o, staff, post, cloth, strip, tassel, seed: seedOf(who) };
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
    font(m, 66, 800);
    if (line) wide = Math.max(wide, m.measureText(line).width);
    const [w, h, e] = [Math.ceil(wide + 190), line ? 214 : 146, 58];
    const [c, x] = canvas(w, h);
    const sag = 7;
    // The two ends lie folded behind the strip and hang a little lower.
    const tone = (q: Ctx, k: number) => { const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hex(B.parchment[0]!, k)); g.addColorStop(0.6, hex(B.parchment[1]!, k)); g.addColorStop(1, hex(B.parchment[2]!, k)); return g; };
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
    font(x, 92, 800); x.fillStyle = B.ink; x.fillText(name, w / 2 + 2, 97);
    font(x, 66, 800); x.fillStyle = B.line; if (line) x.fillText(line, w / 2 + 1, 166);
    const tall = (B.strip_height * h) / 196;
    p = { mat: this.painted(this.sheet(c)), wide: (tall * w) / h, tall };
    this.strips.set(key, p);
    return p;
  }


  /** A small banner's strip is larger for its cloth, so that the name can still be read. */
  private static stripScale = (l: Pick<LeaderStand, "large" | "shared">) => mix(mix(B.strip_small, 1, l.large), PENNANT.strip, l.shared ?? 0);

  /** How far it reaches to the left and right of its pole and upwards, and where the pole ends, in metres. */
  size(l: Pick<LeaderStand, "name" | "number" | "large" | "side" | "alpha" | "shared" | "lift">): { left: number; right: number; low: number; tall: number; top: number } {
    const strip = this.words(l.name, l.number).wide * Banners.stripScale(l);
    const s = l.side * l.alpha;
    const [up, shared] = [(l.lift ?? 0) * l.alpha, l.shared ?? 0];
    return { low: shared * (up + 0.7 * s), left: s * BANNER.left, right: s * Math.max(BANNER.right, STRIP.x + strip), tall: up + s * mix(BANNER.tall, POLE, shared), top: up + s * POLE };
  }

  /** The banners made so far. */
  get things(): T.Object3D[] {
    return [...this.made.values()].map((b) => b.o);
  }
  /** `wind`: how hard it blows (`Air.wind`); `night`: 0 to 1, in the moon's light a banner is darker and cooler, but still readable. */
  draw(list: readonly LeaderStand[], t: number, wind: number, night: number): void {
    for (const m of this.mats) m.color.setRGB(1 - 0.45 * night, 1 - 0.4 * night, 1 - 0.28 * night);
    for (const b of this.made.values()) b.o.visible = false;
    for (const l of list) {
      const b = this.made.get(l.person);
      if (!b) throw new Error(`the banner of ${l.person} is not loaded`);
      const p = this.words(l.name, l.number);
      const k = Banners.stripScale(l);
      const shared = l.shared ?? 0;
      b.strip.material = p.mat;
      b.strip.scale.set(p.wide * k, p.tall * k, 1);
      b.strip.position.set(STRIP.x + (p.wide * k) / 2, mix(STRIP.y, PENNANT.y, shared), STRIP.z);
      const swing = l.swing ?? [0, 0];
      const gust = gustAt(t, b.seed);
      flagAt({ t, wind, gust, swing, seed: b.seed }, (b.cloth.attributes.position as T.BufferAttribute).array as Float32Array);
      light(b.cloth);
      b.tassel.rotation.z = 0.95 * swing[0] + 0.2 * wind * (0.6 + gust) + 0.08 * Math.sin(3.1 * t + b.seed);
      b.o.visible = true;
      // It is set up out of the ground and taken down into it: a thing on the land does not fade. Whoever carries it walks: it dips a little with every step.
      const s = l.side * l.alpha;
      b.o.position.set(l.x, l.z + 0.012 * s * l.go * Math.abs(Math.sin(5.2 * t)), -l.y);
      b.o.scale.set(s, s * UP, s);
      const sway = (l.tilt ?? 0) - 0.13 * swing[0] + 0.014 * l.go * Math.sin(5.2 * t) + 0.008 * wind * Math.sin(1.3 * t + b.seed);
      b.o.rotation.set(-LEAN, 0, sway);
      // Up its pole, over the pennants on it or as one of them.
      const lift = (l.lift ?? 0) * l.alpha * UP;
      b.o.position.add(new T.Vector3(-Math.sin(sway) * lift, Math.cos(sway) * Math.cos(LEAN) * lift, -Math.cos(sway) * Math.sin(LEAN) * lift));
      b.staff.scale.set(1 - shared, 1, 1 - shared);
      b.staff.visible = shared < 0.99;
      b.post.visible = lift > 0 && b.staff.visible;
      b.post.scale.set(1 - shared, lift / (s * UP) || 1, 1 - shared);
    }
  }
}
