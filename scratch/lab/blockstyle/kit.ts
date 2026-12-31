/**
 * One block for three trials: a thousand men, so ten by ten by ten little cubes. From afar it reads as one solid body, close
 * up as the men it stands for; its sign is made of men too. It can lose cubes (crumble.ts), be stacked (towers.ts) and
 * glow from within where it is pressed (press.ts). Drawn inside the studio's own picture: its light, shadows and finish.
 */
import * as T from "three";
import { shade, two } from "/web/block-material.ts";
import style from "/data/block-style.json" with { type: "json" };

export const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (t: number, a: number, b: number) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const hash = (i: number, j = 0, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + 3.3) * 43758.5453; return s - Math.floor(s); };
export const SIDES: any = (style as any).sides;
const lin = (hex: string) => new T.Color(hex);

export interface Piece { x: number; y: number; z: number; L: number; W: number; H: number; h?: number; side: string; sign?: 0 | 1 | 2; up?: T.Vector3; spin?: T.Quaternion; low?: number; glow?: number[]; core?: number; seed?: number; there?: number; bright?: number }

const GLSL = `varying vec3 lp,ln;varying vec4 inf,gl4;varying vec2 cr;
float hs(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 heat(float h){return vec3(1.9,.20,.03)*smoothstep(0.,.45,h)+vec3(1.5,1.05,.12)*smoothstep(.3,.8,h)+vec3(.9,1.1,1.0)*smoothstep(.75,1.15,h);}`;
/** Everything on a block that is not its light: the men as a fine grid, the sign, the dark sides, the glow. */
const BODY = `vec3 q=clamp(lp+.5,0.,.9999),an=abs(ln);bool tp=ln.y>.62;vec2 fu=an.y>.62?q.xz:an.x>an.z?q.zy:q.xy;
vec2 g=fu*10.,c=floor(g),f=fract(g),w=max(fwidth(g),vec2(1e-4));float px=max(w.x,w.y),vis=1.-smoothstep(.16,.34,px);
float gd=min(min(f.x,1.-f.x)/w.x,min(f.y,1.-f.y)/w.y);float groove=(1.-smoothstep(.35,1.5,gd))*vis;
float tone=hs(vec3(c,inf.w*7.+floor(an.x*2.+an.y*5.)));vec3 col=vColor.rgb;
bool sg=tp&&((inf.x>.5&&abs(c.x-c.y)<.5)||(inf.x>.5&&inf.x<1.5&&abs(c.x+c.y-9.)<.5));
if(!tp)col*=.50;if(sg)col=vec3(.80,.64,.38);
float rim=tp?1.-smoothstep(0.,1.,min(min(q.x,1.-q.x),min(q.z,1.-q.z))*10./max(.55,1.3*px)):0.;if(!sg)col=mix(col,col*2.1+.03,rim*.55*inf.y);
col*=mix(1.,.80+.42*tone,.35+.65*vis);col*=1.-.62*groove;col*=1.-.72*inf.z;diffuseColor.rgb=col;`;
const GLOW = `{vec3 qq=lp+.5;float k=6.;vec4 ed=vec4(exp(-k*(1.-qq.x)),exp(-k*qq.x),exp(-k*(1.-qq.z)),exp(-k*qq.z));
vec4 near4=pow(ed,vec4(2.6));float e=dot(gl4,ed)*.55+dot(gl4*gl4,near4)*.9;float cell=.72+.56*tone;
totalEmissiveRadiance+=heat((e*(tp?1.:.75)+cr.x*.85)*cell*(1.-.55*groove))*cr.y;}`;

function rounded(r: number, seg: number): T.BufferGeometry {
  const g = new T.BoxGeometry(1, 1, 1, seg, seg, seg), p = g.attributes.position!, n = g.attributes.normal!, v = new T.Vector3(), c = new T.Vector3();
  // The outer ring of points moves out to the rounding, the rest lies flat.
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const s = (a: number) => (Math.abs(a) > 0.499 ? Math.sign(a) * 0.5 : Math.abs(a) > 0.5 - 1.5 / seg ? Math.sign(a) * (0.5 - r) : a); v.set(s(v.x), s(v.y), s(v.z));
    c.set(cl(v.x, -0.5 + r, 0.5 - r), cl(v.y, -0.5 + r, 0.5 - r), cl(v.z, -0.5 + r, 0.5 - r)); v.sub(c); if (v.length() > 1e-6) v.normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

export class Kit {
  readonly mesh: T.InstancedMesh; readonly max: number; private info: T.InstancedBufferAttribute; private glow: T.InstancedBufferAttribute; private core: T.InstancedBufferAttribute;
  constructor(scene: T.Scene, max: number) {
    this.max = max;
    const geo = rounded(0.035, 5), I = (n: number) => new T.InstancedBufferAttribute(new Float32Array(max * n), n);
    geo.setAttribute("info", (this.info = I(4))); geo.setAttribute("glow", (this.glow = I(4))); geo.setAttribute("core", (this.core = I(2)));
    const mat = two(new T.MeshToonMaterial({ gradientMap: shade, color: 0xffffff }), (q) => {
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 info,glow;attribute vec2 core;varying vec3 lp,ln;varying vec4 inf,gl4;varying vec2 cr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nlp=position;ln=normal;inf=info;gl4=glow;cr=core;");
      q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\n${GLSL}`).replace("#include <color_fragment>", BODY).replace("#include <emissivemap_fragment>", GLOW);
    }, false);
    this.mesh = new T.InstancedMesh(geo, mat, max); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.setColorAt(0, new T.Color()); this.mesh.boundingSphere = new T.Sphere(); scene.add(this.mesh);
  }
  set(list: Piece[]): void {
    const M = new T.Matrix4(), P = new T.Vector3(), S = new T.Vector3(), Y = new T.Vector3(0, 1, 0), qa = new T.Quaternion(), qb = new T.Quaternion(), C = new T.Color(), off = new T.Vector3(); if (list.length > this.max) throw new Error("too many blocks");
    list.forEach((b, i) => {
      if (b.up) qa.setFromUnitVectors(Y, b.up); else qa.identity(); if (b.spin) qa.multiply(b.spin); qa.multiply(qb.setFromAxisAngle(Y, b.h ?? 0));
      off.set(0, b.H / 2, 0); if (!b.spin) off.applyQuaternion(qa); P.set(b.x, b.z, -b.y).add(off);
      this.mesh.setMatrixAt(i, M.compose(P, qa, S.set(b.L, b.H, b.W))); C.copy(lin(SIDES[b.side].top)).multiplyScalar(1.5 * (b.bright ?? 1)); this.mesh.setColorAt(i, C);
      this.info.setXYZW(i, b.sign ?? 0, b.there ?? 1, b.low ?? 0, b.seed ?? i % 97); const g = b.glow ?? [0, 0, 0, 0]; this.glow.setXYZW(i, g[0]!, g[1]!, g[2]!, g[3]!); this.core.setXY(i, b.core ?? 0, 1);
    });
    this.mesh.count = list.length; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = this.info.needsUpdate = this.glow.needsUpdate = this.core.needsUpdate = true;
  }
}

/** The single men: little cubes, each in one colour. */
export class Cubes {
  readonly mesh: T.InstancedMesh; readonly m: Float32Array; readonly c: Float32Array; n = 0;
  constructor(scene: T.Scene, max: number) {
    this.mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), two(new T.MeshToonMaterial({ gradientMap: shade }), undefined, false), max); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.setColorAt(0, new T.Color()); this.mesh.boundingSphere = new T.Sphere(); this.m = this.mesh.instanceMatrix.array as Float32Array; this.c = this.mesh.instanceColor!.array as Float32Array; scene.add(this.mesh);
  }
  begin(): void { this.n = 0; }
  /** Centre in three.js axes, the three edge vectors (columns of the matrix), colour. */
  add(x: number, y: number, z: number, e: ArrayLike<number>, r: number, g: number, b: number): void { const o = this.n * 16, m = this.m; m[o] = e[0]!; m[o + 1] = e[1]!; m[o + 2] = e[2]!; m[o + 3] = 0; m[o + 4] = e[3]!; m[o + 5] = e[4]!; m[o + 6] = e[5]!; m[o + 7] = 0; m[o + 8] = e[6]!; m[o + 9] = e[7]!; m[o + 10] = e[8]!; m[o + 11] = 0; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1; const p = this.n * 3; this.c[p] = r; this.c[p + 1] = g; this.c[p + 2] = b; this.n++; }
  end(): void { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true; }
}
