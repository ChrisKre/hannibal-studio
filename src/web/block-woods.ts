/**
 * The woods of a block picture, all of them invented: close up trees in squares of 1 km, on the campaign map trees that keep
 * their size on the picture.
 */
import * as T from "three";
import { type Country, LAND, TRACK_FAR, trackHalf, treesAt, wooded } from "../scene/country.ts";
import { between, type BlockGround, CLOSE, distance, type Footing, isOpen, WOOD_STEP } from "../scene/block-ground.ts";
import { type CityStand, MAP } from "../scene/block-map.ts";
import type { Plan } from "../scene/blocks.ts";
import { treeShape } from "./block-shapes.ts";
import { clamp, many, NOISE, shade, type Shader, two } from "./block-material.ts";
import { fbm, hash } from "./ground-shapes.ts";

/** Leaves: a tree's crowns catch the light in small tufts. */
const leaves = (nz: T.Texture) => (q: Shader) => {
  q.uniforms.nz = { value: nz };
  q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 op;").replace("#include <begin_vertex>", "#include <begin_vertex>\nop=position;");
  q.fragmentShader = q.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec3 op;${NOISE}`)
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=.62+.76*n1(op.xz*13.+op.y*9.);")
    // Snow lies on the crowns.
    .replace("#include <lights_toon_fragment>", "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.48,.57),airSnow(op.xz*9.,(vec4(normal,0.)*viewMatrix).y,1.)*.85);\n#include <lights_toon_fragment>")
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{vec2 a=op.xz*15.+vec2(op.y*11.,-op.y*7.);normal=normalize(normal+1.5*(vec3(n1(a),n1(a+31.7),n1(a+63.1))-.5)+.6*(vec3(n1(a*2.3),n1(a*2.3+17.),n1(a*2.3+41.))-.5));}`);
};

/** Trees stand in squares of 1 km. */
const KM = 1000;
const MAX_TREES = 100000;
/** Numbers kept of each tree of a closer campaign view. */
const FIELDS = 11;
/** Metres of a cell in which it is kept how far the nearest place is that troops pass. */
const PASS = 60;
const smooth = (u: number) => u * u * (3 - 2 * u);
/** Where trees may stand: metres between them, and how many places of the whole wood one step is at a level. */
const lattice = (level: number) => ({ gap: CLOSE.tree_spacing, row: CLOSE.tree_spacing * 0.82, step: 2 ** level });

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
  /** The woods of a closer campaign view, and metres to its tracks (src/scene/country.ts). */
  private grown: { wood: Float32Array; track: Uint8Array } | null = null;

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
    this.stands.clear();
    this.passes = null;
    this.shown = "";
  }

  private asked: Country | null = null;
  /** The land's own woods from here on, or null: the woods as ever. */
  country(c: Country | null, grown: { wood: Float32Array; track: Uint8Array } | null): void {
    this.asked = c;
    if (!grown && !this.grown) return;
    this.grown = grown;
    this.stands.clear();
    this.shown = "";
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
        M.compose(P.set(x, this.on.height(x, y) - 2, -y), Q.setFromAxisAngle(Y, hash(k, r, 86) * 6.28), S.setScalar((0.7 + 0.7 * hash(k, r, 84)) * CLOSE.tree));
        m[o]!.push(...M.elements);
        const s = 0.6 + 0.6 * hash(k, r, 87);
        c[o]!.push(s, s, s);
      }
    q = { m: m.map((a) => new Float32Array(a)), c: c.map((a) => new Float32Array(a)) };
    this.trees.set(key, q);
    return q;
  }
  /**
   * The trees of a square of a closer campaign view: x, y, height, turn, size, shade, shape, rank. The same places as in `wood`, and at
   * level 0 the same trees. Of four trees that stand together one goes on to the next level, so what is left of a wood on a wide picture
   * stands as evenly as the whole wood; the rank says how early a tree gives way.
   */
  private stand(level: number, I: number, J: number): Float32Array {
    const key = `${level} ${I},${J}`;
    let q = this.stands.get(key);
    if (q) return q;
    const { gap, row, step } = lattice(level);
    const side = KM * 2 ** level;
    const g = this.g;
    const grown = this.grown!;
    const [ww, wh] = [Math.ceil(g.w / WOOD_STEP), Math.ceil(g.h / WOOD_STEP)];
    const L: number[] = [];
    for (let R = Math.ceil((J * side) / (row * step)); R * row * step < (J + 1) * side; R++)
      for (let K = Math.ceil((I * side) / (gap * step)); K * gap * step < (I + 1) * side; K++) {
        let [k, r] = [K, R];
        for (let l = level; l > 0; l--) {
          const c = Math.floor(hash(k, r, 600 + l) * 4) & 3;
          [k, r] = [2 * k + (c & 1), 2 * r + (c >> 1)];
        }
        // Close up as many as in `wood`; those that stand on wide pictures only grow in between.
        const more = hash(k, r, 83) > 0.6;
        if (hash(k, r, 83) > 0.85) continue;
        const x = (k + (r & 1) * 0.5 + (hash(k, r, 81) - 0.5) * 0.8) * gap;
        const y = r * row + (hash(k, r, 82) - 0.5) * 0.8 * gap;
        if (x < g.west || y > g.north || x > g.west + g.w * g.cell || y < g.north - g.h * g.cell) continue;
        const d = this.on.shore(x, y);
        if (d < 45) continue;
        if (between(grown.wood, ww, wh, g.west, g.north, WOOD_STEP * g.cell, x, y) < 0.5) {
          const grove = fbm(x / 20, y / 20, 34, 171) > 0.6 || (d < 170 && fbm(x / 20, y / 20, 12, 172) > 0.54);
          if (!grove || !wooded(this.asked!, x, y)) continue;
        }
        if (this.cleared(x, y) || isOpen(g, x, y)) continue;
        // How many levels up it still stands.
        let [n, a, b] = [level, K, R];
        while (n < 8) {
          const c = Math.floor(hash(a >> 1, b >> 1, 601 + n) * 4) & 3;
          if ((a & 1) !== (c & 1) || (b & 1) !== c >> 1) break;
          [n, a, b] = [n + 1, a >> 1, b >> 1];
        }
        if (more && n === 0) continue;
        const track = grown.track[Math.min(g.h - 1, Math.floor((g.north - y) / g.cell)) * g.w + Math.min(g.w - 1, Math.floor((x - g.west) / g.cell))]!;
        L.push(x, y, this.on.height(x, y), hash(k, r, 86) * 6.28, 0.7 + 0.7 * hash(k, r, 84), 0.6 + 0.6 * hash(k, r, 87), Math.floor(hash(k, r, 85) * 4) & 3, 0.25 ** (n + 1) * (1 + 3 * hash(k, r, 611)), track, this.passed(x, y), more ? 1 : 0);
      }
    q = new Float32Array(L);
    this.stands.set(key, q);
    return q;
  }
  /** Metres to the nearest place troops pass at any second of the scene. */
  private passed(x: number, y: number): number {
    const g = this.g;
    const [w, h] = [Math.ceil((g.w * g.cell) / PASS), Math.ceil((g.h * g.cell) / PASS)];
    if (!this.passes) {
      const on = new Uint8Array(w * h);
      for (const q of this.clear) {
        const [i, j] = q.split(",").map(Number) as [number, number];
        const [a, b] = [Math.round(i - g.west / PASS), Math.round(g.north / PASS - j)];
        if (a >= 0 && b >= 0 && a < w && b < h) on[b * w + a] = 1;
      }
      this.passes = distance(w, h, (i) => on[i] === 1);
    }
    return PASS * this.passes[Math.min(h - 1, Math.max(0, Math.round((g.north - y) / PASS))) * w + Math.min(w - 1, Math.max(0, Math.round((x - g.west) / PASS)))]!;
  }
  private passes: Float32Array | null = null;
  private readonly stands = new Map<string, Float32Array>();
  /** The trees of a closer campaign view: fewer and larger ones the wider the picture, so that every wood keeps its place and its size. */
  private showCountry(box: number[], mpu: number, clear: readonly (readonly [number, number, number])[]): void {
    const { size, dense } = treesAt(mpu);
    const key = [box, mpu, clear].join();
    if (key === this.shown) return;
    this.shown = key;
    const level = Math.min(8, Math.floor(-Math.log(dense) / Math.log(4) + 1e-9));
    const side = KM * 2 ** level;
    const [thin, half] = [mpu > 10, trackHalf(mpu)];
    for (const o of [...this.woods, ...this.thin]) o.count = 0;
    const set = thin ? this.thin : this.woods;
    for (const o of set) if (!o.instanceColor) o.setColorAt(0, new T.Color());
    const n = [0, 0, 0, 0];
    for (let j = Math.floor(box[1]! / side); j <= Math.floor(box[3]! / side); j++) for (let i = Math.floor(box[0]! / side); i <= Math.floor(box[2]! / side); i++) {
      const A = this.stand(level, i, j);
      for (let q = 0; q < A.length; q += FIELDS) {
        const rank = A[q + 7]!;
        // It gives way over a stretch of the zoom, never at once.
        const there = dense >= 1 ? 1 : clamp((dense - rank) / (0.3 * dense));
        if (there <= 0) continue;
        const [x, y, k] = [A[q]!, A[q + 1]!, A[q + 6]!];
        let s = size * A[q + 4]! * smooth(there) * (A[q + 10] ? smooth(clamp((mpu - 9) / 9)) : 1);
        if (A[q + 8]! < TRACK_FAR) s *= clamp((A[q + 8]! - half - 6) / (0.45 * size));
        // A unit is drawn larger than life on a wide picture, and so is the open ground along its way: in every second of the scene the same.
        s *= clamp((A[q + 9]! - LAND.woods.troops * mpu) / (0.6 * size));
        for (const [cx, cy, cr] of clear) if (Math.abs(x - cx) < 1.3 * cr && Math.abs(y - cy) < 1.3 * cr) s *= clamp((Math.hypot(x - cx, y - cy) / cr - 1) / 0.25);
        if (s < 0.05 * size || n[k]! >= MAX_TREES / 4) continue;
        const o = set[k]!;
        const m = o.instanceMatrix.array;
        const at = n[k]!++ * 16;
        const [c, d] = [Math.cos(A[q + 3]!) * s, Math.sin(A[q + 3]!) * s];
        m[at] = c; m[at + 1] = 0; m[at + 2] = -d; m[at + 3] = 0;
        m[at + 4] = 0; m[at + 5] = s; m[at + 6] = 0; m[at + 7] = 0;
        m[at + 8] = d; m[at + 9] = 0; m[at + 10] = c; m[at + 11] = 0;
        m[at + 12] = x; m[at + 13] = A[q + 2]! - 0.05 * s; m[at + 14] = -y; m[at + 15] = 1;
        o.instanceColor!.array.fill(A[q + 5]!, at / 16 * 3, at / 16 * 3 + 3);
      }
    }
    if (this.stands.size > 6000) this.stands.clear();
    set.forEach((o, k) => {
      o.count = n[k]!;
      for (const a of [o.instanceMatrix, o.instanceColor!]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n[k]! * a.itemSize);
        a.needsUpdate = true;
      }
    });
  }
  private cleared(x: number, y: number): boolean {
    const [i, j] = [Math.round(x / 60), Math.round(y / 60)];
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (a * a + b * b < 9 && this.clear.has(`${i + a},${j + b}`)) return true;
    return false;
  }
  /** The trees of a close picture. */
  show(box: number[], mpu: number, clear: readonly (readonly [number, number, number])[] = []): void {
    if (this.grown) return this.showCountry(box, mpu, clear);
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
