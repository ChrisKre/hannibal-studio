/**
 * The woods of a block picture, all of them invented: close up trees in squares of 1 km, on the campaign map trees that keep
 * their size on the picture.
 */
import * as T from "three";
import { between, type BlockGround, CLOSE, type Footing, isOpen, WOOD_STEP } from "../scene/block-ground.ts";
import { type CityStand, MAP } from "../scene/block-map.ts";
import type { Plan } from "../scene/blocks.ts";
import { treeShape } from "./block-shapes.ts";
import { clamp, many, NOISE, shade, type Shader, two } from "./block-material.ts";
import { fbm, hash } from "./ground-shapes.ts";
import { DIR } from "./target.ts";

/** Leaves: a tree's crowns catch the light in small tufts. */
const leaves = (nz: T.Texture) => (q: Shader) => {
  q.uniforms.nz = { value: nz };
  q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 op;").replace("#include <begin_vertex>", "#include <begin_vertex>\nop=position;");
  q.fragmentShader = q.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec3 op;${NOISE}`)
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=.62+.76*n1(op.xz*13.+op.y*9.);")
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{vec2 a=op.xz*15.+vec2(op.y*11.,-op.y*7.);normal=normalize(normal+1.5*(vec3(n1(a),n1(a+31.7),n1(a+63.1))-.5)+.6*(vec3(n1(a*2.3),n1(a*2.3+17.),n1(a*2.3+41.))-.5));}`);
};

/** Trees stand in squares of 1 km. */
const KM = 1000;
const MAX_TREES = 100000;

interface Wood {
  m: Float32Array[];
  c: Float32Array[];
}

export class Woods {
  private readonly g: BlockGround;
  private readonly on: Footing;
  private readonly woods: T.InstancedMesh[];
  private readonly thin: T.InstancedMesh[];
  /** The campaign map's possible trees, the first ones shown first: x, y, height, turn, size, shade. */
  private map: Float32Array = new Float32Array(0);
  private clear = new Set<string>();
  private readonly trees = new Map<string, Wood>();
  private shown = "";

  constructor(scene: T.Scene, g: BlockGround, on: Footing, nz: T.Texture) {
    this.g = g;
    this.on = on;
    const leaf = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade }), leaves(nz));
    this.woods = [0, 1, 2, 3].map((k) => many(scene, treeShape(k), leaf, MAX_TREES / 4));
    this.thin = [0, 1, 2, 3].map((k) => many(scene, treeShape(k, false), leaf, MAX_TREES / 4));
    if (g.map) this.candidates();
  }

  /** Trees keep clear of these places (src/scene/blocks.ts `clearings`). */
  plant(clear: readonly (readonly [number, number])[]): void {
    this.clear = new Set(clear.map(([x, y]) => `${Math.round(x / 60)},${Math.round(y / 60)}`));
    this.trees.clear();
    this.shown = "";
  }

  /** Prototype: big old trees, slim ones by the water, small ones between. */
  private size(S: T.Vector3, k: number, r: number, d: number): T.Vector3 {
    const h = hash(k, r, 84);
    if (d < 260 && hash(k, r, 90) > 0.72) return S.set(0.62, 1.75, 0.62).multiplyScalar(CLOSE.tree * (0.8 + 0.3 * h));
    return S.setScalar((0.5 + 0.95 * h * h + 0.25 * hash(k, r, 91)) * CLOSE.tree);
  }
  private tint(k: number, r: number, x: number, y: number, s: number): [number, number, number] {
    const z = fbm(x / 20, y / 20, 22, 177), q = hash(k, r, 92);
    const c = q > 0.95 ? [1.6, 1.15, 0.66] : z + 0.25 * (q - 0.5) > 0.54 ? [1.16, 1.08, 0.80] : z + 0.25 * (q - 0.5) < 0.44 ? [0.72, 0.98, 0.86] : [0.98, 1.06, 0.84];
    const l = (0.78 + 0.62 * (s - 0.6) / 0.6);
    return c.map((v, i) => v * l * (DIR === 3 ? 1.9 : DIR === 2 ? [0.86, 0.9, 1.05][i]! : 1.08)) as [number, number, number];
  }
  /** Prototype: bushes at the edge of woods, along the banks and in loose groups in the open; the same shapes, small. */
  private scrub(i: number, j: number, m: number[][], c: number[][]): void {
    const gap = 21, g = this.g;
    const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    for (let r = Math.ceil((j * KM) / gap); r * gap < (j + 1) * KM; r++) for (let k = Math.ceil((i * KM) / gap); k * gap < (i + 1) * KM; k++) {
      const x = (k + (hash(k, r, 101) - 0.5) * 0.95) * gap, y = (r + (hash(k, r, 102) - 0.5) * 0.95) * gap;
      if (x < g.west || y > g.north || x > g.west + g.w * g.cell || y < g.north - g.h * g.cell) continue;
      const d = this.on.shore(x, y);
      if (d < 16) continue;
      const near = fbm(x / 20, y / 20, 34, 171), loose = fbm(x / 20, y / 20, 9, 173);
      const p = (DIR === 3 ? 0.45 : 1) * ((near > 0.55 ? 0.45 : near > 0.51 ? 0.2 : 0) + (d < 85 ? 0.2 * (loose > 0.5 ? 2 : 0.15) : 0) + (loose > 0.64 ? 0.5 : loose > 0.6 ? 0.15 : 0.004));
      if (hash(k, r, 103) > p || this.near(x, y, 1)) continue;
      const o = Math.floor(hash(k, r, 85) * 4) & 3, z = (0.13 + 0.27 * hash(k, r, 104) ** 2) * CLOSE.tree * 1.1;
      M.compose(P.set(x, this.on.height(x, y) - 1, -y), Q.setFromAxisAngle(Y, hash(k, r, 86) * 6.28), S.set(z, z * 0.8, z));
      m[o]!.push(...M.elements);
      const [a, b, e] = this.tint(k, r, x, y, 0.6 + 0.6 * hash(k, r, 87)), q = 0.95;
      c[o]!.push(a * q * 1.1, b * q, e * q);
    }
  }
  /** Whether a clearing lies within so many steps of 60 m. */
  private near(x: number, y: number, n: number): boolean {
    const [i, j] = [Math.round(x / 60), Math.round(y / 60)];
    for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (this.clear.has(`${i + a},${j + b}`)) return true;
    return false;
  }

  // ---------- the woods in view: the film's invented forest, and small groves so that the close plain is not bare
  private wood(i: number, j: number): Wood {
    const key = `${i},${j}`;
    let q = this.trees.get(key);
    if (q) return q;
    const m: number[][] = [[], [], [], []];
    const c: number[][] = [[], [], [], []];
    const [gap, row] = [CLOSE.tree_spacing, CLOSE.tree_spacing * 0.82];
    const g = this.g;
    const [ww, wh] = [Math.ceil(g.w / WOOD_STEP), Math.ceil(g.h / WOOD_STEP)];
    const M = new T.Matrix4();
    const [P, Q, S, Y] = [new T.Vector3(), new T.Quaternion(), new T.Vector3(), new T.Vector3(0, 1, 0)];
    // Rows and columns are counted over the whole stage, so a wood does not end at a square's edge.
    for (let r = Math.ceil((j * KM) / row); r * row < (j + 1) * KM; r++)
      for (let k = Math.ceil((i * KM) / gap); k * gap < (i + 1) * KM; k++) {
        if (hash(k, r, 83) > 0.6) continue;
        const x = (k + (r & 1) * 0.5 + (hash(k, r, 81) - 0.5) * 0.8) * gap;
        const y = r * row + (hash(k, r, 82) - 0.5) * 0.8 * gap;
        if (x < g.west || y > g.north || x > g.west + g.w * g.cell || y < g.north - g.h * g.cell) continue;
        const d = this.on.shore(x, y);
        if (d < 45) continue;
        const grove = fbm(x / 20, y / 20, 34, 171) > 0.6 || (d < 170 && fbm(x / 20, y / 20, 12, 172) > 0.54);
        if (!grove && between(g.wood, ww, wh, g.west, g.north, WOOD_STEP * g.cell, x, y) < 0.5) continue;
        if (this.cleared(x, y) || isOpen(g, x, y)) continue;
        const o = Math.floor(hash(k, r, 85) * 4) & 3;
        M.compose(P.set(x, this.on.height(x, y) - 2, -y), Q.setFromAxisAngle(Y, hash(k, r, 86) * 6.28), DIR ? this.size(S, k, r, d) : S.setScalar((0.7 + 0.7 * hash(k, r, 84)) * CLOSE.tree));
        m[o]!.push(...M.elements);
        const s = 0.6 + 0.6 * hash(k, r, 87);
        if (DIR) c[o]!.push(...this.tint(k, r, x, y, s));
        else c[o]!.push(s, s, s);
      }
    if (DIR) this.scrub(i, j, m, c);
    q = { m: m.map((a) => new Float32Array(a)), c: c.map((a) => new Float32Array(a)) };
    this.trees.set(key, q);
    return q;
  }
  private cleared(x: number, y: number): boolean {
    const [i, j] = [Math.round(x / 60), Math.round(y / 60)];
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (a * a + b * b < 9 && this.clear.has(`${i + a},${j + b}`)) return true;
    return false;
  }
  /** The trees of a close picture. */
  show(box: number[], mpu: number): void {
    // Wide pictures show woods as dark ground: a tree would be two or three pixels. In between the trees grow out of it,
    // so that a zoom shows no wood jump into the picture.
    const grown = Math.ceil(64 * clamp((CLOSE.trees_from_mpu - mpu) / (CLOSE.trees_from_mpu - CLOSE.trees_full_mpu))) / 64;
    const far = grown === 0;
    const thin = mpu > 10;
    const key = far ? "" : `${thin} ${grown} ${box.map((q) => Math.floor(q / KM)).join()}`;
    if (key === this.shown && key) return;
    this.shown = key;
    for (const o of [...this.woods, ...this.thin]) o.count = 0;
    if (far) return;
    const L: Wood[] = [];
    for (let j = Math.floor(box[1]! / KM); j <= Math.floor(box[3]! / KM); j++) for (let i = Math.floor(box[0]! / KM); i <= Math.floor(box[2]! / KM); i++) L.push(this.wood(i, j));
    (thin ? this.thin : this.woods).forEach((o, k) => {
      if (!o.instanceColor) o.setColorAt(0, new T.Color());
      let n = 0;
      for (const q of L) {
        const c = q.m[k]!.length / 16;
        if (n + c > MAX_TREES / 4) break;
        o.instanceMatrix.array.set(q.m[k]!, n * 16);
        o.instanceColor!.array.set(q.c[k]!, n * 3);
        n += c;
      }
      // The first three columns turn and size a tree; the fourth is its place.
      if (grown < 1) for (let i = 0, a = o.instanceMatrix.array; i < n; i++) for (let e = 0; e < 11; e++) a[i * 16 + e] *= grown;
      o.count = n;
      for (const a of [o.instanceMatrix, o.instanceColor!]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
    });
  }

  private candidates(): void {
    const g = this.g;
    const [ww, wh] = [Math.ceil(g.w / WOOD_STEP), Math.ceil(g.h / WOOD_STEP)];
    const L: number[] = [];
    for (let i = 0; i < 260000; i++) {
      const [x, y] = [g.west + hash(i, 1, 91) * g.w * g.cell, g.north - hash(i, 2, 91) * g.h * g.cell];
      if (between(g.wood, ww, wh, g.west, g.north, WOOD_STEP * g.cell, x, y) < 0.5 || this.on.shore(x, y) < 4000) continue;
      L.push(x, y, this.on.height(x, y) - 150, hash(i, 3, 91) * 6.28, 0.75 + 0.5 * hash(i, 4, 91), 1 + 0.7 * hash(i, 5, 91), i / 260000, i & 3);
    }
    this.map = new Float32Array(L);
  }
  /** Trees keep their size on the picture: as the camera comes nearer more of them grow between the others. */
  showMap(p: Plan, cities: CityStand[], towns: [number, number, number][], box: number[], wide: number): void {
    const clear = [...cities.map((c) => [c.x, c.y, c.reach * 1.9 * c.shown]), ...towns, ...p.units.map((q) => [q[0], q[1], 0.016 * wide])] as [number, number, number][];
    // The exact view: kept trees of a view that is only nearly the same would make a picture depend on the one before.
    const key = [box, wide, clear].join();
    if (key === this.shown) return;
    this.shown = key;
    const dense = Math.min(1, 0.19 * (820000 / wide) ** 1.15);
    const size = MAP.tree * wide;
    const n = [0, 0, 0, 0];
    const A = this.map;
    for (const o of this.thin) if (!o.instanceColor) o.setColorAt(0, new T.Color());
    for (let i = 0; i < A.length; i += 8) {
      const r = A[i + 6]!;
      if (r > dense) break;
      const [x, y] = [A[i]!, A[i + 1]!];
      if (x < box[0]! || x > box[2]! || y < box[1]! || y > box[3]!) continue;
      let s = size * A[i + 4]! * clamp((dense - r) / (0.15 * dense));
      for (const [cx, cy, cr] of clear) if (Math.abs(x - cx) < 1.4 * cr && Math.abs(y - cy) < 1.4 * cr) s *= clamp((Math.hypot(x - cx, y - cy) / cr - 1) / 0.3);
      if (s < 0.05 * size) continue;
      const k = A[i + 7]!;
      if (n[k]! >= MAX_TREES / 4) continue;
      const o = this.thin[k]!;
      const m = o.instanceMatrix.array;
      const at = n[k]!++ * 16;
      const [c, d] = [Math.cos(A[i + 3]!) * s, Math.sin(A[i + 3]!) * s];
      m[at] = c; m[at + 1] = 0; m[at + 2] = -d; m[at + 3] = 0;
      m[at + 4] = 0; m[at + 5] = s; m[at + 6] = 0; m[at + 7] = 0;
      m[at + 8] = d; m[at + 9] = 0; m[at + 10] = c; m[at + 11] = 0;
      m[at + 12] = x; m[at + 13] = A[i + 2]!; m[at + 14] = -y; m[at + 15] = 1;
      o.instanceColor!.array.fill(A[i + 5]!, (at / 16) * 3, (at / 16) * 3 + 3);
    }
    this.thin.forEach((o, k) => {
      o.count = n[k]!;
      for (const a of [o.instanceMatrix, o.instanceColor!]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n[k]! * a.itemSize);
        a.needsUpdate = true;
      }
    });
  }
}
