/**
 * Draws the cities of the campaign map (#657): the land that rises under each, in the ground's own material, so that it is
 * the same rock and grass, and the pieces on it. What stands where is worked out in src/kits/cities/index.ts.
 */
import * as T from "three";
import style from "../../../data/block-style.json" with { type: "json" };
import { COLOURS } from "../../scene/settings.ts";
import type { Footing } from "../../scene/block-ground.ts";
import { CITY_WIDE, type CityStand, MAP } from "../../scene/block-map.ts";
import { cityLand, type CityLand, cityPieces, growing, type Piece, standsUp } from "./index.ts";
import { partShape } from "../../web/block-shapes.ts";

type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };
type Uniforms = Record<string, { value: any }>;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ss = (a: number, b: number, v: number) => ((u) => u * u * (3 - 2 * u))(clamp((v - a) / (b - a)));
const topOf = (side: string | null | undefined) => new T.Color(side ? COLOURS[side]!.top : MAP.city_free);

/** Directions for which the ground's shader knows how far a city's land reaches. */
const AROUND = 128;
/** The raised land is a sheet of so many cells, so many units from its middle to its edge. */
const [CELLS, HALF] = [150, 31];

/** GLSL for the ground and its shadow: the stage's own land is left out where a city's risen land lies in its place. */
export const HOLES = (n: number) => `uniform sampler2D rr;uniform vec4 rc[${n}];void hole(vec2 w){for(int i=0;i<${n};i++){vec4 o=rc[i];if(o.w<.5)continue;vec2 q=(w-o.xy)/o.z;float R=length(q);if(R>40.)continue;float r=texture2D(rr,vec2(atan(-q.y,q.x)/6.28318530718,(float(i)+.5)/${n}.)).r;if(R<r*1.38)discard;}}`;
export const holeUniforms = (n: number): Uniforms => {
  const reaches = new T.DataTexture(new Float32Array(AROUND * n), AROUND, n, T.RedFormat, T.FloatType);
  reaches.wrapS = T.RepeatWrapping;
  return { rr: { value: reaches }, rc: { value: Array.from({ length: n }, () => new T.Vector4()) } };
};

/** One of each shape, 1 by 1 by 1, its foot at 0. */
function shapeOf(kind: Piece["shape"]): T.BufferGeometry {
  if (kind === "roof") return partShape("tent");
  const g = kind === "box" ? new T.BoxGeometry(1, 1, 1) : kind === "cone" ? new T.ConeGeometry(0.5, 1, 6) : new T.CylinderGeometry(0.5, 0.5, 1, kind === "pole" ? 6 : 30);
  g.translate(0, 0.5, 0);
  return g;
}
/** Weathered like the land, by the same noise; darker at the foot; lit windows; and only what is far larger than a city casts a shadow on it. */
const patch = (U: Uniforms, noise: string) => (q: Shader) => {
  Object.assign(q.uniforms, U);
  q.vertexShader = q.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec4 tell;uniform vec3 sunward;varying vec2 lit;varying vec3 wq;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nlit=vec2(tell.x,mix(1.,.55+.45*position.y,tell.y));wq=vec3(tell.z,0.,tell.w)+position;")
    .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\nworldPosition.xyz+=sunward;\n#endif");
  q.fragmentShader = q.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec2 lit;varying vec3 wq;${noise}`)
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=lit.y*(.74+.3*fb(wq.xz*1.7+wq.y*.8)+.26*fb(wq.xz*.35+9.));")
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal=normalize(normal+.5*(vec3(fb(wq.xz*2.3+wq.y),fb(wq.zx*2.3+wq.y+7.),fb(wq.xz*2.1+19.))-.5));")
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=vec3(.95,.5,.15)*lit.x;");
};

export interface CityTools {
  scene: T.Scene;
  on: Footing;
  /** The ground's own material without its holes. */
  sheet: T.Material;
  /** A material of the studio with this change, without ink: houses this small would be nothing but lines. */
  toon: (more: (q: Shader) => void) => T.Material;
  noise: string;
  /** The ground's uniforms: noise, holes, and the towns' ground and light (src/web/block-land.ts). */
  U: Uniforms;
}
interface Standing {
  land: CityLand;
  pieces: Piece[];
  sheet: T.Mesh;
  key: string;
}

export class CityModels {
  private readonly o: CityTools;
  private readonly material: T.Material;
  private readonly sunward = { value: new T.Vector3() };
  private readonly shapes = new Map<Piece["shape"], T.InstancedMesh>();
  private readonly known = new Map<string, Standing>();
  private readonly index: T.BufferAttribute;
  private drawn = "";

  constructor(o: CityTools) {
    this.o = o;
    this.material = o.toon(patch({ nz: o.U.nz!, sunward: this.sunward }, o.noise));
    const ix = new Uint32Array(CELLS * CELLS * 6);
    for (let j = 0, n = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++, n += 6) {
      const a = j * (CELLS + 1) + i;
      ix.set([a, a + CELLS + 1, a + 1, a + CELLS + 1, a + CELLS + 2, a + 1], n);
    }
    this.index = new T.BufferAttribute(ix, 1);
  }

  /** `sun`: towards the sun, `night`: how dark it is, `box`: what of the stage the picture may show (west, south, east, north). */
  draw(list: CityStand[], sun: T.Vector3, night: number, box: number[]): void {
    const { U } = this.o;
    const [ground, colour, glow, holes] = [U.tw!.value as T.Vector4[], U.tc!.value as T.Vector4[], U.tl!.value as number[], U.rc!.value as T.Vector4[]];
    for (const v of [...ground, ...holes]) v.w = 0;
    for (const s of this.known.values()) s.sheet.visible = false;
    const seen = list.filter((c) => ((far) => c.x + far > box[0]! && c.x - far < box[2]! && c.y + far > box[1]! && c.y - far < box[3]!)((3 * HALF * c.wide) / CITY_WIDE));
    this.sunward.value.copy(sun).multiplyScalar((6 * MAP.city_tall * Math.max(0, ...seen.map((c) => c.wide))) / CITY_WIDE);
    const reaches = U.rr!.value as T.DataTexture;
    for (const c of seen) {
      const s = this.standing(c);
      const b = s.land;
      const { rise, built } = growing(c.shown);
      const [was, now] = [topOf(c.turn === undefined ? c.side : c.was), topOf(c.side)];
      const rgb = was.lerp(now, c.turn ?? 1);
      ground[c.seed]!.set(b.x, -b.y, c.reach * 1.02, c.shown * Math.min(1, 2 * Math.max(0.3 * rise, built)));
      colour[c.seed]!.set(rgb.r, rgb.g, rgb.b, c.seed / 8 + 0.07);
      glow[c.seed] = night * built * (1 - (c.burn ?? 0));
      for (let i = 0; i < AROUND; i++) (reaches.image.data as Float32Array)[c.seed * AROUND + i] = b.radius(((i + 0.5) / AROUND) * 2 * Math.PI);
      holes[c.seed]!.set(b.x, -b.y, b.k, rise > 0.001 ? 1 : 0);
      this.raise(s, rise);
      s.sheet.visible = rise > 0.001;
    }
    reaches.needsUpdate = true;
    const key = seen.map((c) => [c.id, c.x, c.y, c.wide, c.shown, c.side, c.was, c.turn, c.burn].join()).join(" ") + ` ${night}`;
    if (key !== this.drawn) this.place(seen, night);
    this.drawn = key;
  }

  /** The city at this size: its pieces are worked out again only when that changes. */
  private standing(c: CityStand): Standing {
    let s = this.known.get(c.id);
    const key = `${c.spot} ${c.wide}`;
    if (s?.key.startsWith(`${key} `)) return s;
    const land = cityLand(c, this.o.on);
    if (!s) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array((CELLS + 1) ** 2 * 3), 3));
      g.setIndex(this.index);
      const sheet = new T.Mesh(g, this.o.sheet);
      sheet.castShadow = sheet.receiveShadow = true;
      sheet.frustumCulled = false;
      this.o.scene.add(sheet);
      this.known.set(c.id, (s = { land, pieces: [], sheet, key: "" }));
    }
    s.land = land;
    s.pieces = cityPieces(land);
    s.key = `${key} `;
    return s;
  }

  /** Sets the sheet of land under a city to its height. */
  private raise(s: Standing, rise: number): void {
    const size = s.key.slice(0, s.key.lastIndexOf(" ") + 1);
    if (s.key === size + rise) return;
    s.key = size + rise;
    const b = s.land;
    const g = s.sheet.geometry;
    const p = g.attributes.position.array as Float32Array;
    for (let j = 0, o = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++, o += 3) {
      const [x, y] = [(i / CELLS - 0.5) * 2 * HALF, (0.5 - j / CELLS) * 2 * HALF];
      // Where nothing is raised the sheet dives under the land it would only repeat.
      const low = ss(1.42, 1.6, b.out(x, y)) * 0.35 * b.up;
      p[o] = b.x + x * b.k;
      p[o + 1] = b.height(x, y, rise) - low;
      p[o + 2] = -(b.y + y * b.k);
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  }

  private place(list: CityStand[], night: number): void {
    const of = new Map<Piece["shape"], { p: Piece; c: CityStand; b: CityLand; e: number; rise: number }[]>();
    for (const c of list) {
      const { land: b, pieces } = this.known.get(c.id)!;
      const { rise, built } = growing(c.shown);
      for (const p of pieces) {
        const e = standsUp(p.order, built);
        if (e < 0.001) continue;
        if (!of.has(p.shape)) of.set(p.shape, []);
        of.get(p.shape)!.push({ p, c, b, e, rise });
      }
    }
    for (const o of this.shapes.values()) o.count = 0;
    const [M, P, S, Y, Q, col, char] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0), new T.Quaternion(), new T.Color(), new T.Color(0.018, 0.015, 0.014)];
    for (const [shape, those] of of) {
      const o = this.room(shape, those.length);
      const tell = o.geometry.attributes.tell as T.InstancedBufferAttribute;
      those.forEach(({ p, c, b, e, rise }, i) => {
        const burn = c.burn ?? 0;
        // Fire brings down two thirds of what stands, by nearly half.
        const up = b.up * e * (1 - (((p.order * 57) % 1) > 0.3 ? 0.45 * burn : 0));
        const foot = p.level === undefined ? b.height(p.x, p.y, rise) : p.level;
        o.setMatrixAt(i, M.compose(P.set(b.x + p.x * b.k, foot + (p.z - p.deep) * up, -(b.y + p.y * b.k)), Q.setFromAxisAngle(Y, p.h), S.set(p.L * b.k, (p.H + p.deep) * up, p.W * b.k)));
        if (p.own) {
          // A new holder's colour runs through the city from its middle.
          const u = c.turn === undefined ? 1 : ss(p.order - 0.1, p.order + 0.1, c.turn * 1.2 - 0.1);
          col.copy(topOf(c.turn === undefined ? c.side : c.was)).lerp(topOf(c.side), u).multiplyScalar(1.5);
        } else col.set(p.colour).multiplyScalar(p.shade);
        if ((p.order * 91) % 1 > 0.12) col.lerp(char, 0.86 * burn);
        o.setColorAt(i, col);
        tell.setXYZW(i, p.lamp * night * (1 - burn), p.body ? 1 : 0, p.x, -p.y);
      });
      o.count = those.length;
      o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = tell.needsUpdate = true;
    }
  }

  /** The drawn pieces of one shape, with room for so many. */
  private room(shape: Piece["shape"], n: number): T.InstancedMesh {
    let o = this.shapes.get(shape);
    if (o && o.instanceMatrix.count >= n) return o;
    if (o) {
      this.o.scene.remove(o);
      o.geometry.dispose();
      o.dispose();
    }
    const most = Math.ceil(n * 1.3);
    const g = shapeOf(shape);
    g.setAttribute("tell", new T.InstancedBufferAttribute(new Float32Array(most * 4), 4));
    o = new T.InstancedMesh(g, this.material, most);
    o.setColorAt(0, new T.Color());
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    // A fixed sphere keeps the order in which three.js draws (see `many` in src/web/block-material.ts).
    o.boundingSphere = new T.Sphere();
    this.o.scene.add(o);
    this.shapes.set(shape, o);
    return o;
  }
}
