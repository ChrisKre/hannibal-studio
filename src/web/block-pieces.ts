/**
 * TRIAL (workshop "Refine the block style"): blocks as carved game pieces instead of cubes with a printed top. Each kind of
 * troops has a shape of its own, a front one can see, and a sign that stands in relief and catches the low sun. `make` names
 * the material. Used only when a page asks for it (BlockRenderer.make); nothing in a scene file or a film changes.
 */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import style from "../../data/block-style.json" with { type: "json" };
import { type Block, H } from "../scene/blocks.ts";
import { COLOURS } from "../scene/settings.ts";
import { fades, many, two } from "./block-material.ts";

export const MAKES = ["wood", "enamel", "stone", "shield", "cubes"] as const;
export type Make = (typeof MAKES)[number];
export const FRONTS = ["none", "edge", "wedge"] as const;
export type Front = (typeof FRONTS)[number];
/** What a part of the shape is painted as. */
const [SIDE, TOP, SIGN, EDGE, NOSE] = [0, 1, 2, 3, 4];
type P2 = [number, number];

/** A closed outline round the middle, `k` points, for a block L long and W wide, drawn in by `d`. x is forward. */
type Outline = (d: number) => P2[];
const rounded = (L: number, W: number, r: number, wedge = 0): Outline => (d) => {
  const [a, b, q] = [L / 2 - d, W / 2 - d, Math.max(0.02, r - d * 0.6)];
  const out: P2[] = [];
  const n = 4;
  // Corners in order: front left, back left, back right, front right (left is -z).
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const)
    for (let i = 0; i <= n; i++) {
      const w = ((from + i / n) * Math.PI) / 2;
      let [x, y] = [sx * (a - q) + q * Math.cos(w), sy * (b - q) + q * Math.sin(w)];
      if (wedge && x > 0) x -= wedge * L * (Math.abs(y) / b) * (x / a);
      out.push([x, y]);
    }
  return out;
};
const oval = (L: number, W: number, p: number): Outline => (d) =>
  Array.from({ length: 28 }, (_, i): P2 => {
    const w = (i / 28) * 2 * Math.PI;
    const s = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / p);
    return [(L / 2 - d) * s(Math.cos(w)), (W / 2 - d) * s(Math.sin(w))];
  });
const angled = (L: number, W: number, cut: number): Outline => (d) => {
  const [a, b] = [L / 2 - d, W / 2 - d];
  const c = cut * a;
  const P: P2[] = [[a, c], [c, b], [-c, b], [-a, c], [-a, -c], [-c, -b], [c, -b], [a, -c]];
  return P;
};

interface Ring { d: number; y: (x: number) => number; part: number }
/** Walls from ring to ring and a flat lid over the last one. */
function loft(o: Outline, rings: Ring[], lid: number, rough = 0, breaks: number[] = []): T.BufferGeometry {
  const [pos, part, edge]: [number[], number[], number[]] = [[], [], []];
  const R = rings.map((r, j) => o(r.d).map(([x, z], i): [number, number, number] => {
    const k = rough * (j ? 1 : 0.6);
    const [a, b] = [x + k * (H(i, j * 7 + 1) - 0.5), z + k * (H(i, j * 7 + 2) - 0.5)];
    return [a, r.y(a) + k * 0.5 * (H(i, j * 7 + 3) - 0.5), b];
  }));
  const tri = (a: number[], b: number[], c: number[], p: number, e = 0) => (pos.push(...a, ...b, ...c), part.push(p, p, p), edge.push(e, e, e));
  for (let j = 0; j + 1 < R.length; j++)
    for (let i = 0, n = R[j]!.length; i < n; i++) {
      const [a, b, c, d] = [R[j]![i]!, R[j]![(i + 1) % n]!, R[j + 1]![(i + 1) % n]!, R[j + 1]![i]!];
      tri(a, c, b, rings[j + 1]!.part), tri(a, d, c, rings[j + 1]!.part);
    }
  const top = R[R.length - 1]!;
  const m = top.reduce((q, p) => q.map((v, i) => v + p[i]! / top.length), [0, 0, 0]);
  if (!breaks.length) top.forEach((p, i) => tri(m, top[(i + 1) % top.length]!, p, lid));
  else {
    // Cut across into strips, so that a lid that bends towards the front stays clean.
    const y = rings[rings.length - 1]!.y;
    const xs = [...new Set([...top.map((p) => p[0]), ...breaks])].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1]! > 1e-4);
    const ends = (x: number): P2 => {
      let [lo, hi] = [Infinity, -Infinity];
      top.forEach(([ax, , az], i) => {
        const [bx, , bz] = top[(i + 1) % top.length]!;
        if (x < Math.min(ax, bx) - 1e-6 || x > Math.max(ax, bx) + 1e-6) return;
        for (const z of Math.abs(bx - ax) < 1e-6 ? [az, bz] : [az + ((bz - az) * (x - ax)) / (bx - ax)]) (lo = Math.min(lo, z)), (hi = Math.max(hi, z));
      });
      return [lo, hi];
    };
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b] = [xs[i]!, xs[i + 1]!];
      const [[a0, a1], [b0, b1]] = [ends(a), ends(b)];
      tri([a, y(a), a0], [b, y(b), b1], [b, y(b), b0], lid), tri([a, y(a), a0], [a, y(a), a1], [b, y(b), b1], lid);
    }
  }
  // The underside, seen when a block tips over.
  const low = R[0]!;
  low.forEach((p, i) => tri([0, p[1], 0], p, low[(i + 1) % low.length]!, SIDE));
  return shapeOf(pos, part);
}
function shapeOf(pos: number[], part: number[]): T.BufferGeometry {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(part, 1));
  g.computeVertexNormals();
  return g;
}
/** A strip along a line, standing `up` out of the ground it lies on. */
function strip(line: P2[], w: number, on: (x: number, z: number) => number, up: number, part = SIGN): T.BufferGeometry {
  const L: T.BufferGeometry[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i]!, line[i + 1]!];
    const l = Math.hypot(bx - ax, bz - az);
    const [ux, uz] = [(bx - ax) / l, (bz - az) / l];
    const [ea, eb] = [i ? w * 0.25 : 0, i + 2 < line.length ? w * 0.25 : 0];
    const P = (s: number, side: number, h: number, k = 1): number[] => {
      const x = ax + ux * s - uz * side * (w / 2) * k, z = az + uz * s + ux * side * (w / 2) * k;
      return [x, on(x, z) + h, z];
    };
    const [s0, s1, k] = [-ea, l + eb, 0.62];
    const [a, b, c, d] = [P(s0, -1, -0.3), P(s1, -1, -0.3), P(s1, 1, -0.3), P(s0, 1, -0.3)];
    const [A, B, C, D] = [P(s0 + 0.2 * w, -1, up, k), P(s1 - 0.2 * w, -1, up, k), P(s1 - 0.2 * w, 1, up, k), P(s0 + 0.2 * w, 1, up, k)];
    const q = (a: number[], b: number[], c: number[], d: number[]) => [...a, ...c, ...b, ...a, ...d, ...c];
    const pos = [...q(A, B, C, D), ...q(b, a, A, B).reverse2(), ...q(c, b, B, C).reverse2(), ...q(d, c, C, D).reverse2(), ...q(a, d, D, A).reverse2()];
    L.push(shapeOf(pos, new Array(pos.length / 3).fill(part)));
  }
  return mergeGeometries(L);
}
declare global { interface Array<T> { reverse2(): T[] } }
// Turns a list of corners round, so that the sides look outwards.
Object.defineProperty(Array.prototype, "reverse2", { value: function (this: number[]) { const o: number[] = []; for (let i = this.length - 3; i >= 0; i -= 3) o.push(this[i]!, this[i + 1]!, this[i + 2]!); return o; }, configurable: true });

/** A round knob. */
const knob = (x: number, z: number, r: number, y: number, up: number, part = SIGN) => {
  const g = new T.SphereGeometry(r, 14, 6, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, up / r, 1).translate(x, y, z).toNonIndexed();
  return shapeOf([...g.attributes.position!.array], new Array(g.attributes.position!.count).fill(part));
};

export type Kind = "foot" | "light" | "slingers" | "horse" | "numidians" | "elephants" | "baggage" | "guard";
/** Which kind a block of the plan is: its sign, and for horse whether it is the long light one. */
export const kindOf = (q: Block): Kind =>
  q.guard ? "guard" : q.mark === "dart" ? "light" : q.mark === "stone" ? "slingers" : q.mark === "tusk" ? "elephants" : q.mark === "pack" ? "baggage" : q.mark === "slash" ? (q.W / q.L < 0.5 ? "numidians" : "horse") : "foot";
const sized = (id: string) => (style.pieces as unknown as Record<string, { block: [number, number, number] }>)[id]!.block;
const SIZE: Record<Kind, [number, number, number]> = {
  foot: sized("block.foot"), light: sized("block.light"), slingers: sized("block.slingers"), horse: sized("block.horse"), numidians: sized("block.numidians"),
  elephants: sized("block.elephants"), baggage: sized("block.baggage"), guard: (style.pieces["block.commander"].guard_block as [number, number, number]),
};
const SHIELDS: Record<string, "round" | "long" | "angled"> = { carthage: "round", rome: "long", gauls: "angled" };

function shape(kind: Kind, make: Make, front: Front, people: string): T.BufferGeometry {
  const [L, W, tall] = SIZE[kind];
  const s = Math.min(L, W) / 14;
  const L2 = L / 2;
  const nose = front === "none" ? 0 : front === "edge" ? 0.2 : 0.17;
  const wedge = front === "wedge" ? 0.26 : 0;
  const foot = kind === "foot" || kind === "guard";
  const cut = L2 - nose * L;
  /** How high the lid is over a place: it falls towards the front edge; a horse's rises to the front, an elephant's back is round. */
  const lid = (x: number, z = 0): number => {
    if (make === "shield" && foot) return tall * (1 + 0.16 * (1 - (2 * x / L) ** 2 * 0.6 - (2 * z / W) ** 2 * 0.6));
    if (kind === "elephants") return tall * (1.06 - 0.3 * Math.abs((2 * z) / W) ** 2.4 - 0.16 * Math.abs((2 * x) / L) ** 3);
    const fall = front === "edge" && x > cut ? (x - cut) * (kind === "horse" || kind === "numidians" ? 1.0 : 0.95) : 0;
    const rise = kind === "horse" || kind === "numidians" ? 0.1 * (x + L2) * (x > cut && front === "edge" ? 1 : 1) : 0;
    return tall + rise - Math.min(fall, tall * 0.55);
  };
  const o: Outline =
    make === "shield" && foot
      ? people === "round" ? oval(L * 1.02, W * 1.02, 2.3) : people === "long" ? rounded(L * 0.82, W, 3.4) : angled(L, W, 0.46)
      : kind === "slingers" ? oval(L, W, 2.2) : rounded(L, W, (make === "stone" ? 0.7 : 1.5) * s, wedge);
  const bevel = (make === "stone" ? 0.55 : 1.05) * s;
  const parts: T.BufferGeometry[] = [];
  const rough = make === "stone" ? 1.05 * s : 0;
  const straight = kind !== "elephants" && !(make === "shield" && foot);
  // The body. The front slope needs corners where it begins, so the lid is a grid cut to the outline.
  const y0 = -0.12 * tall;
  const wall: Ring[] = [
    { d: -0.35 * s, y: () => y0, part: SIDE },
    { d: -0.35 * s, y: () => 0.12 * tall, part: SIDE },
    { d: 0, y: () => 0.2 * tall, part: make === "enamel" ? EDGE : SIDE },
    { d: 0, y: (x) => lid(x) - bevel, part: SIDE },
    { d: bevel, y: (x) => lid(x), part: EDGE },
  ];
  if (!straight) for (const w of wall.slice(3)) w.part = w.part;
  const dense: Outline = (d) => {
    // More points along the long sides, so that the slope at the front shows on the walls too.
    const p = o(d), out: P2[] = [];
    p.forEach(([x, z], i) => {
      const [u, v] = p[(i + 1) % p.length]!;
      const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / (2.4 * s)));
      for (let k = 0; k < n; k++) out.push([x + ((u - x) * k) / n, z + ((v - z) * k) / n]);
    });
    return out;
  };
  const curved = (r: Ring): Ring => r;
  if (straight) parts.push(loft(dense, wall.map(curved), TOP, rough, rough ? [] : [cut]));
  else {
    // A domed lid: more rings, each on the dome.
    const inner = Math.min(L, W) / 2;
    const dome = [0.2, 0.42, 0.64, 0.84].map((k): Ring => ({ d: bevel + (inner - bevel) * k, y: () => 0, part: TOP }));
    parts.push(domed(dense, [...wall.slice(0, 3), { d: 0, y: (x) => lid(x, 0) - bevel, part: SIDE }, { d: bevel, y: () => 0, part: EDGE }, ...dome], lid, bevel));
  }
  // The painted slope at the front.
  const w2 = W / 2;
  if (front === "edge" && straight) {
    const y = (x: number) => lid(x) + 0.12 * s;
    const [a, b, m] = [cut + 0.35 * s, L2 - bevel * 1.05, w2 - bevel * 1.25];
    const Q = [[a, y(a), -m], [b, y(b), -m], [b, y(b), m], [a, y(a), m]];
    parts.push(shapeOf([...Q[0]!, ...Q[2]!, ...Q[1]!, ...Q[0]!, ...Q[3]!, ...Q[2]!], new Array(6).fill(NOSE)));
  }
  if (front === "wedge" && straight) {
    const e = 2.1 * s;
    const p = (z: number, back: number): number[] => { const x = L2 - bevel * 1.1 - wedge * L * (Math.abs(z) / w2) * 0.96 - back; return [x, lid(x) + 0.12 * s, z]; };
    const m = w2 - bevel * 1.3;
    for (const [z0, z1] of [[-m, 0], [0, m]] as const) parts.push(shapeOf([...p(z0, e), ...p(z1, 0), ...p(z0, 0), ...p(z0, e), ...p(z1, e), ...p(z1, 0)], new Array(6).fill(NOSE)));
  }
  // The sign, in relief.
  const on = (x: number, z: number) => (straight ? lid(Math.min(x, L2)) : lid(x, z));
  const up = (make === "stone" ? 0.35 : 0.95) * s;
  const thick = 2.05 * s;
  const mid = front === "none" || !straight ? 0 : (-nose * L) / 2;
  const [A, B] = [L2 * 0.62 - Math.abs(mid) * 0.8, W * 0.3];
  const line = (...p: P2[]) => parts.push(strip(p, thick, on, up));
  if (make === "shield" && foot) {
    if (people === "long") line([-L2 * 0.62, 0], [L2 * 0.62, 0]);
    if (people === "angled") line([0, -W * 0.36], [0, W * 0.36]);
    parts.push(knob(0, 0, 2.5 * s, on(0, 0) - 0.2, 2.1 * s));
    if (people === "round") for (let i = 0; i < 8; i++) { const w = (i / 8) * 2 * Math.PI; parts.push(knob(4.5 * s * Math.cos(w), 4.5 * s * Math.sin(w), 0.62 * s, on(4.5 * s * Math.cos(w), 4.5 * s * Math.sin(w)) - 0.1, 0.6 * s)); }
  } else if (kind === "foot") line([mid - A, -B], [mid + A, B]), line([mid - A, B], [mid + A, -B]);
  else if (kind === "horse" || kind === "numidians") line([mid - A * 1.05, B], [mid + A * 1.05, -B]);
  else if (kind === "light") line([mid - A * 0.35, -B * 0.95], [mid + A * 0.75, 0], [mid - A * 0.35, B * 0.95]);
  else if (kind === "slingers") parts.push(knob(mid, 0, 2.3 * s, on(mid, 0) - 0.1, 1.9 * s));
  else if (kind === "baggage") for (const x of [-L * 0.2, L * 0.12]) line([x, -W * 0.44], [x, W * 0.44]);
  else if (kind === "elephants") {
    // A pad with a girth over the back, and two tusks that rise before the head.
    line([-L * 0.2, -W * 0.46], [-L * 0.2, 0], [-L * 0.2, W * 0.46]);
    line([L * 0.12, -W * 0.46], [L * 0.12, 0], [L * 0.12, W * 0.46]);
    for (const z of [-1, 1]) {
      const c = new T.QuadraticBezierCurve3(new T.Vector3(L2 - 2, tall * 0.42, z * W * 0.2), new T.Vector3(L2 + 7, tall * 0.2, z * W * 0.26), new T.Vector3(L2 + 11.5, tall * 0.62, z * W * 0.15));
      const g = new T.TubeGeometry(c, 8, 1.7, 7).toNonIndexed();
      parts.push(shapeOf([...g.attributes.position!.array], new Array(g.attributes.position!.count).fill(NOSE)));
    }
    // Ears.
    for (const z of [-1, 1]) {
      const g = new T.SphereGeometry(1, 10, 8).scale(1.7, 7, 6).rotateX(-z * 0.5).translate(L * 0.3, tall * 0.74, z * (w2 + 1.5)).toNonIndexed();
      parts.push(shapeOf([...g.attributes.position!.array], new Array(g.attributes.position!.count).fill(SIDE)));
    }
  }
  const g = mergeGeometries(parts);
  g.scale(1 / L, 1 / L, 1 / L);
  // The plan gives a block's middle: the lowest visible point is half a height below it.
  g.translate(0, -tall / L / 2, 0);
  return g;
}
function domed(o: Outline, rings: Ring[], lid: (x: number, z: number) => number, bevel: number): T.BufferGeometry {
  const R = rings.map((r, j) => o(rings[0]!.d).map((_, i, all): [number, number, number] => {
    // The same number of points on every ring: drawn in towards the middle in place of being cut anew.
    const base = o(0);
    const p = base[Math.floor((i / all.length) * base.length)]!;
    const far = Math.max(...base.map(([x, z]) => Math.min(Math.abs(x), Math.abs(z)))) || 1;
    void far;
    const half = Math.min(...[Math.max(...base.map(([x]) => x)), Math.max(...base.map(([, z]) => z))]);
    const k = 1 - r.d / half;
    const [x, z] = [p[0] * k, p[1] * k];
    return [x, j < 3 ? r.y(x) : j === 3 ? lid(x, z) - bevel : lid(x, z), z];
  }));
  const [pos, part]: [number[], number[]] = [[], []];
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0, n = R[j]!.length; i < n; i++) {
    const [a, b, c, d] = [R[j]![i]!, R[j]![(i + 1) % n]!, R[j + 1]![(i + 1) % n]!, R[j + 1]![i]!];
    pos.push(...a, ...c, ...b, ...a, ...d, ...c);
    for (let k = 0; k < 6; k++) part.push(rings[j + 1]!.part);
  }
  const top = R[R.length - 1]!;
  const m = [0, lid(0, 0), 0];
  top.forEach((p, i) => (pos.push(...m, ...top[(i + 1) % top.length]!, ...p), part.push(TOP, TOP, TOP)));
  return shapeOf(pos, part);
}

/** Light, wear and gleam by material. pale: what shows where the paint is worn, or the metal. */
const LOOK: Record<Make, { pale: string; grain: number; wear: number; shine: number; gloss: number; side: number; top: number }> = {
  wood: { pale: "#c9a26a", grain: 0.34, wear: 0.5, shine: 0.1, gloss: 18, side: 1.7, top: 1.12 },
  enamel: { pale: "#c08a3c", grain: 0.08, wear: 0.12, shine: 0.75, gloss: 42, side: 1.35, top: 1.1 },
  stone: { pale: "#a99c86", grain: 0.42, wear: 0.72, shine: 0, gloss: 4, side: 1.5, top: 1.05 },
  cubes: { pale: "#c9a26a", grain: 0.2, wear: 0.3, shine: 0.1, gloss: 18, side: 1.7, top: 1.12 },
  shield: { pale: "#b98d4a", grain: 0.2, wear: 0.2, shine: 0.4, gloss: 30, side: 1.6, top: 1.12 },
};
const MOST = 2500;

export class Pieces {
  private readonly meshes = new Map<string, T.InstancedMesh>();
  private readonly mat: T.Material;
  private readonly scene: T.Scene;
  readonly make: Make;
  readonly front: Front;
  constructor(scene: T.Scene, nz: T.Texture, make: Make, front: Front) {
    this.scene = scene;
    this.make = make;
    this.front = front;
    const k = LOOK[make];
    const F = (v: number) => v.toFixed(4);
    const metal = make === "enamel" || make === "shield";
    this.mat = two(new T.MeshPhongMaterial({ color: 0xffffff, specular: 0xffffff, shininess: k.gloss }), (q) => {
      Object.assign(q.uniforms, { grainN: { value: nz }, pale: { value: new T.Color(k.pale) } });
      q.vertexShader = q.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float part;attribute vec3 cTop,cSide,cSign;attribute vec4 say;varying vec3 vT,vS,vM,vO,vN2;varying vec4 vSay;varying float vPart;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>\nvT=cTop;vS=cSide;vM=cSign;vSay=say;vPart=part;vO=position;vN2=normal;if(part>1.5&&part<2.5&&say.x<.5)transformed=vec3(0.,-.05,0.);`);
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D grainN;uniform vec3 pale;varying vec3 vT,vS,vM,vO,vN2;varying vec4 vSay;varying float vPart;float gn(vec2 p){return texture2D(grainN,p/64.).r;}")
        .replace("#include <color_fragment>", `#include <color_fragment>
int pt=int(vPart+.5);vec2 g=abs(vN2.y)>.55?vO.xz:abs(vN2.x)>abs(vN2.z)?vO.zy:vO.xy;g+=vSay.z*vec2(37.,19.);
float fine=gn(g*${make === "wood" ? "vec2(9.,95.)" : "vec2(46.)"}),broad=gn(g*${make === "wood" ? "vec2(5.,16.)" : "vec2(13.)"}+9.);
vec3 b=pt==0?vS*${F(k.side)}:pt==1?vT*${F(k.top)}:pt==2?vM:pt==3?${metal ? "pale" : "mix(vT*1.25,pale,.38)"}:vM;
${metal ? "if(pt==2||pt==4)b=mix(vM,pale,pt==2?.45:.3);" : ""}
b*=1.+${F(k.grain)}*((fine-.5)*2.+(broad-.5)*1.4);
float worn=smoothstep(${F(1 - k.wear * 0.62)},${F(1.12 - k.wear * 0.62)},fine*.45+broad*.75);
b=mix(b,pale*(.65+.5*fine),worn*(pt==3?.9:pt==0?.35:.5)*${metal ? "0." : "1."});
${make === "cubes" ? "if(pt!=2&&pt!=4){vec2 c10=(abs(vN2.y)>.55?vO.xz:abs(vN2.x)>abs(vN2.z)?vO.zy:vO.xy)*10.+.5,f1=max(fwidth(c10),vec2(1e-5)),e1=abs(fract(c10)-.5);vec2 l1=smoothstep(vec2(.5)-.09-f1*.5,vec2(.5)-.03,e1);float fd=1.-smoothstep(.22,.5,max(f1.x,f1.y));b*=mix(.93,(1.-.62*max(l1.x,l1.y))*(.86+.28*fract(sin(dot(floor(c10)+vSay.z*50.,vec2(12.99,78.23)))*4375.5)),fd);}" : ""}
b*=.93+.14*vSay.z;b*=1.-.62*vSay.y;b=mix(b,vec3(dot(b,vec3(.3,.59,.11))),.35*vSay.y);
// Earth has splashed up the foot of a block, and its lower part lies in its neighbours' shade.
if(pt==0){float low=smoothstep(-.52,-.1,vO.y);b=mix(mix(b,vec3(.12,.085,.05),.55),b,low);}
diffuseColor.rgb=b;`)
        .replace("#include <specularmap_fragment>", `#include <specularmap_fragment>\nspecularStrength=${F(k.shine)}*(${metal ? "vPart>1.5?1.:.35" : "1."})*(1.-vSay.y);`)
        // A side keeps its colour in a yellow sun, as the men do.
        .replace("mix(airS.x, 1., airUp);", "mix(airS.x, 1., airUp);\ndirectLight.color = mix(directLight.color, vec3(.70,.70,.70)*dot(directLight.color, vec3(.3,.59,.11))*1.15, .55);")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=diffuseColor.rgb*(vPart>1.5&&vPart<2.5||vPart>3.5?.22:.10);");
      fades(q);
    }, true);
  }
  private mesh(kind: Kind, people: string): T.InstancedMesh {
    const key = `${kind} ${this.make === "shield" && kind === "foot" ? people : ""}`;
    let o = this.meshes.get(key);
    if (!o) {
      const g = shape(kind, this.make, this.front, people);
      for (const [k, n] of [["cTop", 3], ["cSide", 3], ["cSign", 3], ["say", 4]] as const) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(MOST * n), n));
      this.meshes.set(key, (o = many(this.scene, g, this.mat, MOST, true)));
    }
    return o;
  }
  draw(list: readonly Block[], turn: (q: Block) => T.Quaternion): void {
    for (const o of this.meshes.values()) o.count = 0;
    const [M, P, S, c] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Color()];
    list.forEach((q, n) => {
      const kind = kindOf(q);
      const o = this.mesh(kind, SHIELDS[q.side] ?? "round");
      const i = o.count++;
      const a = o.geometry.attributes;
      const col = COLOURS[q.side] ?? { top: "#c9ab74", side: "#7d6538", mark: "#c9ab74" };
      const put = (name: string, v: string) => (a[name] as T.InstancedBufferAttribute).array.set(c.set(v).toArray(), i * 3);
      put("cTop", q.guard ? col.top : col.top), put("cSide", q.guard ? style.pieces["block.commander"].guard_rim : col.side), put("cSign", col.mark);
      (a.say as T.InstancedBufferAttribute).array.set([kind === "elephants" ? 1 : q.mark === "none" || q.guard ? 0 : (q.front ?? 1) > 0.5 ? 1 : 0, q.fallen ?? 0, H(n, 77), 0], i * 4);
      (a.there!.array as Float32Array)[i] = q.there ?? 1;
      o.setMatrixAt(i, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.setScalar(q.L)));
    });
    for (const o of this.meshes.values()) {
      o.instanceMatrix.needsUpdate = true;
      for (const k of ["cTop", "cSide", "cSign", "say", "there"]) o.geometry.attributes[k]!.needsUpdate = true;
    }
  }
}
