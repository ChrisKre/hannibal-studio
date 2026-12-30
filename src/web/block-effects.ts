/**
 * What effects, camps and cities put on the ground (`Camps` of src/kits/kit.ts), and the dust of a fight: pieces, smoke, flames.
 * What they are and where they stand is worked out in src/kits/; here they are drawn.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import type { Camps, Part, Puff } from "../kits/kit.ts";
import type { Footing } from "../scene/block-ground.ts";
import type { Plan } from "../scene/blocks.ts";
import { partShape } from "./block-shapes.ts";
import { many, shade, two } from "./block-material.ts";
import { DIR } from "./target.ts";

/** Flames glow and smoke covers: soft puffs that face the camera, shaped by their number alone. */
const PUFF_VS = "in vec2 own;out vec2 u;out vec2 k;void main(){u=uv*2.-1.;k=own;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);c.xy+=position.xy*s*SIZE;c.z+=s*2.;gl_Position=projectionMatrix*c;}";
const PUFF_FS = `precision highp float;in vec2 u;in vec2 k;layout(location=0) out highp vec4 oc;layout(location=1) out highp vec4 on;uniform sampler2D nz;uniform float pale;
void main(){vec2 q=u*.045+vec2(k.x*.137,k.x*.291);float n=texture(nz,q).r,r=length(u*vec2(1.1,.95))+(n-.5)*1.5,a=1.-smoothstep(.05,.8,r);a*=(1.-smoothstep(.75,1.,length(u)))*k.y;on=vec4(0.);`;
const DUST_FS = `${PUFF_FS}float l=clamp(.55+2.2*(n-texture(nz,q+vec2(-.012,.014)).r)+.25*(u.y-u.x),0.,1.);oc=vec4(mix(vec3(.105,.078,.048),vec3(.33,.265,.175),l)*pale*a,a);}`;
/** Dust lies flat, low over the ground: the men stand out of it. */
const DUST_VS = "in vec2 own;out vec2 u;out vec2 k;void main(){u=uv*2.-1.;k=own;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x*SIZE,0.,-position.y*SIZE,1.);}";
const FLAME_FS = `${PUFF_FS}vec3 c=${DIR ? "mix(vec3(.85,.11,.012),vec3(1.6,.62,.10),a*a)" : "mix(vec3(.75,.10,.015),vec3(1.9,.95,.28),a*a)"};oc=vec4(c*a*${DIR === 3 ? ".75*vec3(1.,.62,.5)" : DIR ? ".62" : ".45"},0.);}`;
const SMOKE_FS = `${PUFF_FS}float l=clamp(.5+2.6*(n-texture(nz,q+vec2(-.012,.014)).r)+.28*(u.y-u.x),0.,1.);oc=vec4(mix(vec3(.022,.020,.026),vec3(.175,.150,.140),l)*pale*a*.8,a*.8);}`;

const SHADOW_FS = `${PUFF_FS}oc=vec4(vec3(.010,.013,.022)*a*.30,a*.30);}`;
/** Smoke with a lit and a dark side of its own; `sunny` its light, `dim` its dark. */
const SMOKE_NEW = (sunny: string, dim: string, thick: string) => `precision highp float;in vec2 u;in vec2 k;layout(location=0) out highp vec4 oc;layout(location=1) out highp vec4 on;uniform sampler2D nz;uniform float pale;
float bump(vec2 p){return texture(nz,p*.050+vec2(k.x*.137,k.x*.291)).r*.65+texture(nz,p*.13+vec2(k.x*.21,k.x*.17)).r*.35;}
void main(){float n=bump(u),r=length(u)+(n-.5)*1.15,a=1.-smoothstep(.42,.88,r);a*=(1.-smoothstep(.80,1.,length(u)))*k.y;if(a<.004)discard;on=vec4(0.,0.,0.,a);
float l=.46+2.4*(n-bump(u+vec2(-.16,.11)))+.42*(-u.x*.85+u.y*.35);l=smoothstep(.0,1.,l);oc=vec4(mix(${dim},${sunny},l)*a*${thick},a*${thick});}`;
const MAX_PARTS = 2000;
/** Boxes also build whole cities (src/kits/growth/). */
const MAX_BOXES = 8000;
const MAX_PUFFS = 3000;
const LAMP = DIR === 2 ? 80000 : DIR === 3 ? 12000 : 46000;
const MAX_DUST = 6000;

export class Effects {
  private readonly scene: T.Scene;
  private readonly on: Footing;
  private readonly nz: T.Texture;
  private readonly parts: Record<Part["shape"], T.InstancedMesh>;
  private readonly flames: T.InstancedMesh;
  private readonly smoke: T.InstancedMesh;
  private dusty: T.InstancedMesh | null = null;
  private shadows: T.InstancedMesh | null = null;
  private readonly lamps: T.PointLight[] = [];

  constructor(scene: T.Scene, on: Footing, nz: T.Texture) {
    this.scene = scene;
    this.on = on;
    this.nz = nz;
    const plain = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade, side: T.DoubleSide }));
    const part = (k: Part["shape"]) => many(scene, partShape(k), plain, k === "box" ? MAX_BOXES : MAX_PARTS);
    this.parts = { stake: part("stake"), pole: part("pole"), tent: part("tent"), box: part("box"), wheel: part("wheel"), hood: part("hood") };
    for (const q of Object.values(this.parts)) q.setColorAt(0, new T.Color());
    this.smoke = this.puffs(DIR === 2 ? SMOKE_NEW("vec3(.62,.40,.25)", "vec3(.035,.036,.050)", ".62") : DIR === 3 ? SMOKE_NEW("vec3(.62,.58,.50)", "vec3(.20,.19,.20)", ".75") : DIR ? SMOKE_NEW("vec3(.36,.335,.31)", "vec3(.045,.045,.055)", ".55") : SMOKE_FS, "5.6", false, nz);
    this.flames = this.puffs(FLAME_FS, "4.6", true, nz);
    if (DIR) {
      this.shadows = this.puffs(SHADOW_FS, "5.2", false, nz, MAX_PUFFS, DUST_VS);
      (this.shadows.material as T.Material).side = T.DoubleSide;
      this.shadows.renderOrder = 0.5;
      for (let i = 0; i < 4; i++) scene.add((this.lamps[i] = new T.PointLight(0xffffff, 0, 0, 1.6)));
    }
  }

  private puffs(fragmentShader: string, size: string, glows: boolean, nz: T.Texture, n = MAX_PUFFS, vertexShader = PUFF_VS): T.InstancedMesh {
    const g = new T.PlaneGeometry(1, 1);
    g.setAttribute("own", new T.InstancedBufferAttribute(new Float32Array(n * 2), 2));
    const m = new T.ShaderMaterial({
      glslVersion: T.GLSL3, transparent: true, depthWrite: false, defines: { SIZE: size },
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: glows ? T.OneFactor : T.OneMinusSrcAlphaFactor,
      uniforms: { nz: { value: nz }, pale: { value: 1 } }, vertexShader, fragmentShader,
      // What smoke covers has no ink and no hollows of its own: the ink's sheet keeps in its alpha how far it is covered.
      ...(DIR && !glows ? { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor } : {}),
    });
    const o = many(this.scene, g, m, n);
    o.castShadow = o.receiveShadow = false;
    // Smoke first, flames shine over it.
    o.renderOrder = glows ? 2 : 1;
    return o;
  }

  /** Dust over the fight. */
  dust(list: Plan["dust"]): void {
    if (list.length > MAX_DUST) throw new Error(`too much dust: ${list.length} puffs, at most ${MAX_DUST}`);
    if (list.length && !this.dusty) {
      this.dusty = this.puffs(DUST_FS, "2.4", false, this.nz, MAX_DUST, DUST_VS);
      (this.dusty.material as T.Material).side = T.DoubleSide;
    }
    if (this.dusty) {
      const [o, M] = [this.dusty, new T.Matrix4()];
      const own = o.geometry.attributes.own!;
      list.forEach((q, i) => {
        o.setMatrixAt(i, M.makeScale(q.r, q.r, q.r).setPosition(q.x, this.on.height(q.x, q.y) + 13, -q.y));
        own.setXY(i, q.id, q.alpha);
      });
      o.count = list.length;
      o.instanceMatrix.needsUpdate = own.needsUpdate = true;
    }
  }

  /** `bright`: the hour beside an evening. */
  draw(c: Camps, bright: number, dir?: T.Vector3): void {
    if (this.shadows && dir) {
      const o = this.shadows, own = o.geometry.attributes.own!, K = new T.Matrix4();
      c.smoke.forEach((q, i) => {
        const g = this.on.height(q.x, q.y), f = Math.min(3.2, 1 / dir.y) * Math.max(0, q.z - g), [x, y] = [q.x - dir.x * f, q.y + dir.z * f];
        o.setMatrixAt(i, K.makeScale(q.s, q.s, q.s).setPosition(x, this.on.height(x, y) + 9, -y));
        own.setXY(i, q.id, q.alpha);
      });
      o.count = c.smoke.length;
      o.instanceMatrix.needsUpdate = own.needsUpdate = true;
      // The largest fires light what stands round them: lamps gathered over 90 m.
      const heaps: { x: number; y: number; z: number; r: number; w: number }[] = [];
      for (const q of c.glows) {
        const h = heaps.find((e) => Math.hypot(e.x / e.w - q.x, e.y / e.w - q.y) < 160), w = q.alpha;
        if (h) (h.x += q.x * w), (h.y += q.y * w), (h.z += q.z * w), (h.r = Math.max(h.r, q.r)), (h.w += w);
        else heaps.push({ x: q.x * w, y: q.y * w, z: q.z * w, r: q.r, w });
      }
      heaps.sort((a, b) => b.w - a.w);
      this.lamps.forEach((l, i) => {
        const h = heaps[i];
        l.intensity = h ? LAMP * Math.min(1.4, 0.5 + 0.1 * h.w) : 0;
        l.color.setRGB(1, 0.42, 0.12);
        if (h) l.position.set(h.x / h.w, h.z / h.w + 55, -h.y / h.w);
      });
    }
    const [M, P, S, Y, qa, qb, up, col] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0), new T.Quaternion(), new T.Quaternion(), new T.Vector3(), new T.Color()];
    const n = { stake: 0, pole: 0, tent: 0, box: 0, wheel: 0, hood: 0 };
    for (const q of c.parts) {
      if (n[q.shape] === (q.shape === "box" ? MAX_BOXES : MAX_PARTS)) throw new Error("too many camps in one picture");
      if (q.up) qa.setFromUnitVectors(Y, up.set(...q.up));
      else qa.identity();
      const o = this.parts[q.shape];
      o.setMatrixAt(n[q.shape], M.compose(P.set(q.x, q.z, -q.y), qa.multiply(qb.setFromAxisAngle(Y, -q.h)), S.set(q.L, q.H, q.W)));
      o.setColorAt(n[q.shape]++, col.set(q.colour).multiplyScalar(q.shade));
    }
    for (const [k, o] of Object.entries(this.parts)) {
      o.count = n[k as Part["shape"]];
      o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = true;
    }
    for (const [o, list] of [[this.smoke, c.smoke], [this.flames, c.flames]] as [T.InstancedMesh, Puff[]][]) {
      if (list.length > MAX_PUFFS) throw new Error("too much fire and smoke in one picture");
      const own = o.geometry.attributes.own;
      list.forEach((q, i) => {
        o.setMatrixAt(i, M.compose(P.set(q.x, q.z, -q.y), qa.identity(), S.setScalar(q.s)));
        own.array.set([q.id, q.alpha], i * 2);
      });
      o.count = list.length;
      o.instanceMatrix.needsUpdate = own.needsUpdate = true;
    }
    // Smoke has no light of its own: it is as bright as the hour, but stays readable at night.
    (this.smoke.material as T.ShaderMaterial).uniforms.pale!.value = style.fire.smoke * Math.max(0.8, bright);
  }
}
