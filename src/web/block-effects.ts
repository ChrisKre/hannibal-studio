/**
 * What effects, camps and cities put on the ground (`Camps` of src/kits/kit.ts), and the dust of a fight: pieces, smoke, flames.
 * What they are and where they stand is worked out in src/kits/; here they are drawn.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import type { Camps, Part, Puff, Shield } from "../kits/kit.ts";
import type { Footing } from "../scene/block-ground.ts";
import type { Plan } from "../scene/blocks.ts";
import { COLOURS, lookOfSide, menLight } from "../scene/settings.ts";
import { partShape } from "./block-shapes.ts";
import type { Hour, Lamp } from "./block-light.ts";
import { many, shade, two } from "./block-material.ts";
import { looseShield, SHIELD_LIGHT } from "./troops.ts";

/** Flames glow and smoke covers: soft puffs that face the camera, shaped by their number alone. */
const PUFF_VS = "in vec3 own;out vec2 u;out vec3 k;void main(){u=uv*2.-1.;k=own;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);c.xy+=position.xy*s*SIZE;c.z+=s*2.;gl_Position=projectionMatrix*c;}";
const PUFF_FS = `precision highp float;in vec2 u;in vec3 k;layout(location=0) out highp vec4 oc;layout(location=1) out highp vec4 on;uniform sampler2D nz;uniform float pale;
void main(){vec2 q=u*.045+vec2(k.x*.137,k.x*.291);float n=texture(nz,q).r,r=length(u*vec2(1.1,.95))+(n-.5)*1.5,a=1.-smoothstep(.05,.8,r);a*=(1.-smoothstep(.75,1.,length(u)))*k.y;on=vec4(0.);`;
const DUST_FS = `${PUFF_FS}float l=clamp(.55+2.2*(n-texture(nz,q+vec2(-.012,.014)).r)+.25*(u.y-u.x),0.,1.);oc=vec4(mix(vec3(.105,.078,.048),vec3(.33,.265,.175),l)*pale*a,a);}`;
/** Dust lies flat, low over the ground: the men stand out of it. */
const DUST_VS = "in vec3 own;out vec2 u;out vec3 k;void main(){u=uv*2.-1.;k=own;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x*SIZE,0.,-position.y*SIZE,1.);}";
/** Foam lies on the water in broken flecks. */
const FOAM_FS = `${PUFF_FS}a*=smoothstep(.33,.62,n+.36*(1.-length(u))*k.y);oc=vec4(vec3(.60,.66,.68)*pale*a,a);}`;
const FLAME_FS = `${PUFF_FS}vec3 c=mix(vec3(.75,.10,.015),vec3(1.9,.95,.28),a*a);oc=vec4(c*a*.45,0.);}`;
const SMOKE_FS = `${PUFF_FS}float l=clamp(.5+2.6*(n-texture(nz,q+vec2(-.012,.014)).r)+.28*(u.y-u.x),0.,1.);oc=vec4(mix(vec3(.022,.020,.026),vec3(.175,.150,.140),l)*pale*a*.8+(k.z<0.?mix(vec3(.10,.098,.10),vec3(.40,.375,.35),l)*pale*a*.8:vec3(.62,.21,.045)*k.z*(.35+.9*l)*a*.8),a*.8);}`;
const SHADOW_FS = `${PUFF_FS}oc=vec4(vec3(.010,.013,.022)*a*.30,a*.30);}`;

const MAX_PARTS = 2000;
/** Boxes also build whole cities (src/kits/growth/). */
const MAX_BOXES = 8000;
const MAX_PUFFS = 3000;
const MAX_DUST = 6000;
const MAX_SHIELDS = 1000;

export class Effects {
  private readonly scene: T.Scene;
  private readonly on: Footing;
  private readonly nz: T.Texture;
  private readonly parts: Record<Part["shape"], T.InstancedMesh>;
  private readonly flames: T.InstancedMesh;
  private readonly smoke: T.InstancedMesh;
  /** The shade that smoke throws on the land. */
  private readonly shadows: T.InstancedMesh;
  private dusty: T.InstancedMesh | null = null;
  /** White water, made when a picture first has some. */
  private foamy: T.InstancedMesh | null = null;
  /** Loose shields, long and round, made when a picture first has one. */
  private loose: Record<string, T.InstancedMesh> | null = null;

  constructor(scene: T.Scene, on: Footing, nz: T.Texture) {
    this.scene = scene;
    this.on = on;
    this.nz = nz;
    const plain = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade, side: T.DoubleSide }));
    const part = (k: Part["shape"]) => many(scene, partShape(k), plain, k === "box" ? MAX_BOXES : MAX_PARTS);
    this.parts = { stake: part("stake"), pole: part("pole"), tent: part("tent"), box: part("box"), wheel: part("wheel"), hood: part("hood") };
    for (const q of Object.values(this.parts)) q.setColorAt(0, new T.Color());
    this.shadows = this.puffs(SHADOW_FS, "5.2", false, nz, MAX_PUFFS, DUST_VS);
    (this.shadows.material as T.Material).side = T.DoubleSide;
    this.shadows.renderOrder = 0.5;
    this.smoke = this.puffs(SMOKE_FS, "5.6", false, nz);
    this.flames = this.puffs(FLAME_FS, "4.6", true, nz);
  }

  private puffs(fragmentShader: string, size: string, glows: boolean, nz: T.Texture, n = MAX_PUFFS, vertexShader = PUFF_VS): T.InstancedMesh {
    const g = new T.PlaneGeometry(1, 1);
    g.setAttribute("own", new T.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    const m = new T.ShaderMaterial({
      glslVersion: T.GLSL3, transparent: true, depthWrite: false, defines: { SIZE: size },
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: glows ? T.OneFactor : T.OneMinusSrcAlphaFactor,
      uniforms: { nz: { value: nz }, pale: { value: 1 } }, vertexShader, fragmentShader,
    });
    const o = many(this.scene, g, m, n);
    o.castShadow = o.receiveShadow = false;
    // Smoke first, flames shine over it.
    o.renderOrder = glows ? 2 : 1;
    return o;
  }

  /** What stands on the ground and burns there, without the shade it throws. */
  get things(): T.InstancedMesh[] {
    return [...Object.values(this.parts), this.smoke, this.flames];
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
        own.setXYZ(i, q.id, q.alpha, 0);
      });
      o.count = list.length;
      o.instanceMatrix.needsUpdate = own.needsUpdate = true;
    }
  }

  /** White water round the boats, under them. */
  foam(list: readonly Puff[], hour: Hour): void {
    if (list.length > MAX_PUFFS) throw new Error(`too much foam: ${list.length} puffs, at most ${MAX_PUFFS}`);
    if (list.length && !this.foamy) {
      this.foamy = this.puffs(FOAM_FS, "3.2", false, this.nz, MAX_PUFFS, DUST_VS);
      (this.foamy.material as T.Material).side = T.DoubleSide;
      this.foamy.renderOrder = 0.4;
    }
    if (!this.foamy) return;
    const [o, M] = [this.foamy, new T.Matrix4()];
    const own = o.geometry.attributes.own!;
    list.forEach((q, i) => {
      o.setMatrixAt(i, M.makeScale(q.s, q.s, q.s).setPosition(q.x, q.z + 1.5, -q.y));
      own.setXYZ(i, q.id % 1000, q.alpha, 0);
    });
    o.count = list.length;
    o.instanceMatrix.needsUpdate = own.needsUpdate = true;
    (o.material as T.ShaderMaterial).uniforms.pale!.value = Math.max(0.3, hour.bright);
  }

  /** The shade of smoke, where the sun's way through each puff meets the land. */
  private shade(list: readonly Puff[], hour: Hour): void {
    const [o, M] = [this.shadows, new T.Matrix4()];
    const own = o.geometry.attributes.own!;
    const { dir } = hour;
    list.forEach((q, i) => {
      const f = Math.min(3.2, 1 / dir.y) * Math.max(0, q.z - this.on.height(q.x, q.y));
      const [x, y] = [q.x - dir.x * f, q.y + dir.z * f];
      o.setMatrixAt(i, M.makeScale(q.s, q.s, q.s).setPosition(x, this.on.height(x, y) + (this.on.map ? 400 : 9), -y));
      own.setXYZ(i, q.id, q.alpha * (1 - 0.7 * hour.night), 0);
    });
    o.count = list.length;
    o.instanceMatrix.needsUpdate = own.needsUpdate = true;
  }

  /** The shields on nobody's arm, each as its side carries them. */
  private shields(list: readonly Shield[]): void {
    if (list.length > MAX_SHIELDS) throw new Error(`too many loose shields: ${list.length}, at most ${MAX_SHIELDS}`);
    if (list.length && !this.loose) {
      // Without ink, as the men who carried them.
      const plain = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade, side: T.DoubleSide }), undefined, false);
      this.loose = Object.fromEntries([true, false].flatMap((long) => Object.entries(looseShield(long)).map(([k, g]) => [`${long} ${k}`, many(this.scene, g, plain, MAX_SHIELDS)])));
      for (const o of Object.values(this.loose)) o.setColorAt(0, new T.Color());
    }
    if (!this.loose) return;
    for (const o of Object.values(this.loose)) o.count = 0;
    const [M, X, Y, Z, col] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Color()];
    for (const q of list) {
      const c = COLOURS[q.side];
      if (!c) continue;
      Y.set(q.out[0], q.out[2], -q.out[1]).normalize();
      X.set(q.long[0], q.long[2], -q.long[1]);
      Z.crossVectors(X, Y).normalize();
      X.crossVectors(Y, Z);
      M.makeBasis(X, Y, Z).scale(new T.Vector3(q.tall, q.tall, q.tall)).setPosition(q.x, q.z, -q.y);
      for (const [k, colour] of [["shield", c.top], ["bars", c.stripe], ["rim", c.mark]] as const) {
        if (!colour) continue;
        const o = this.loose[`${lookOfSide(q.side).men !== "spearman"} ${k}`]!;
        o.setMatrixAt(o.count, M);
        o.setColorAt(o.count++, col.set(colour).multiplyScalar(SHIELD_LIGHT[k] * menLight(q.side)));
      }
    }
    for (const o of Object.values(this.loose)) o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = true;
  }

  /** `lamps`: the fires' light, which smoke catches too. */
  draw(c: Camps, hour: Hour, lamps: readonly Lamp[]): void {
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
        const warm = lamps.reduce((k, l) => k + (l.k * l.r * l.r) / (l.r * l.r + 9 * ((q.x - l.x) ** 2 + (q.y - l.y) ** 2 + (q.z - l.z) ** 2)), 0);
        // A pale puff says so by a number below nothing: it catches no fire's light.
        own.array.set([q.id, q.alpha, q.pale ? -1 : warm], i * 3);
      });
      o.count = list.length;
      o.instanceMatrix.needsUpdate = own.needsUpdate = true;
    }
    this.shade(c.smoke, hour);
    this.shields(c.shields ?? []);
    // Smoke has no light of its own: it is as bright as the hour, but stays readable at night, and its fire lights it from below.
    (this.smoke.material as T.ShaderMaterial).uniforms.pale!.value = style.fire.smoke * Math.max(0.42, hour.bright);
  }
}
