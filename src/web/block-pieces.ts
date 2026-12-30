/**
 * TRIAL (workshop "Refine the block style", #773): blocks as cut pieces instead of cubes with a printed top. Every kind of
 * troops has a silhouette of its own, a pale slope that shows which way it looks, edges that catch the low sun and a sign in
 * relief. A piece fills the same box as today's block, so whatever moves a block moves it too. Off unless a page sets
 * `BlockRenderer.make`; no scene file and no film can.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import type { Block } from "../scene/blocks.ts";
import { COLOURS } from "../scene/settings.ts";
import { F, fades, many, two } from "./block-material.ts";

/** Which way blocks are drawn. shapes: each kind its silhouette; metal: how much the edges are bronze; tone: how light the tops are; edge: how wide the edges are; fill: how much larger than today a block is, so that a unit closes to one body; one: one sign over the whole unit, which breaks with it. */
export interface Make { shapes: boolean; metal: number; tone: number; gloss: number; relief: number; edge: number; fill: number; one?: boolean }
export const KINDS = ["foot", "light", "slingers", "horse", "numidians", "elephants", "baggage", "guard"] as const;
export type Kind = (typeof KINDS)[number];
const kindOf = (q: Block): Kind =>
  q.guard ? "guard" : q.mark === "dart" ? "light" : q.mark === "stone" ? "slingers" : q.mark === "tusk" ? "elephants" : q.mark === "pack" ? "baggage" : q.mark === "slash" ? (q.W / q.L < 0.5 ? "numidians" : "horse") : "foot";
const size = (id: string) => (style.pieces as unknown as Record<string, { block: number[] }>)[`block.${id}`]!.block as [number, number, number];
const SIZE = Object.fromEntries(KINDS.map((k) => [k, k === "guard" ? style.pieces["block.commander"].guard_block : size(k)])) as Record<Kind, [number, number, number]>;

type P2 = [number, number];
type P3 = [number, number, number];
/** Seen from above, x forward, in a box from -0.5 to 0.5; clockwise. */
function outline(kind: Kind, shapes: boolean, L: number, W: number): P2[] {
  const c = 0.09;
  const [a, b] = [(c * Math.min(L, W)) / L, (c * Math.min(L, W)) / W];
  const box: P2[] = [[0.5, 0.5 - b], [0.5 - a, 0.5], [-0.5 + a, 0.5], [-0.5, 0.5 - b], [-0.5, -0.5 + b], [-0.5 + a, -0.5], [0.5 - a, -0.5], [0.5, -0.5 + b]];
  if (!shapes) return box;
  if (kind === "horse") return [[0.5, 0.09], [0.2, 0.5], [-0.5 + a, 0.5], [-0.5, 0.5 - b], [-0.5, -0.5 + b], [-0.5 + a, -0.5], [0.2, -0.5], [0.5, -0.09]];
  if (kind === "numidians") return [[0.5, 0.1], [0.05, 0.5], [-0.3, 0.42], [-0.5, 0.18], [-0.5, -0.18], [-0.3, -0.42], [0.05, -0.5], [0.5, -0.1]];
  if (kind === "light") return [[0.5, 0.12], [-0.28, 0.5], [-0.5, 0.36], [-0.5, -0.36], [-0.28, -0.5], [0.5, -0.12]];
  if (kind === "slingers") return [[0.5, 0.24], [0.24, 0.5], [-0.24, 0.5], [-0.5, 0.24], [-0.5, -0.24], [-0.24, -0.5], [0.24, -0.5], [0.5, -0.24]];
  if (kind === "elephants") return [[0.5, 0.16], [0.36, 0.3], [0.2, 0.46], [-0.1, 0.5], [-0.38, 0.42], [-0.5, 0.2], [-0.5, -0.2], [-0.38, -0.42], [-0.1, -0.5], [0.2, -0.46], [0.36, -0.3], [0.5, -0.16]];
  return box;
}
const [SIDE, LID, EDGE, NOSE] = [0, 1, 2, 3];

/** Foot, wall, edge and lid, every face flat, so that each turns to the sun in its own tone; the underside too, for a block that tips. */
function shape(kind: Kind, { shapes, edge }: Make): T.BufferGeometry {
  const [L, W, H] = SIZE[kind];
  const o = outline(kind, shapes, L, W);
  const s = Math.min(L, W);
  const e = edge * s;
  const nose = kind === "guard" || kind === "baggage" ? e : Math.max(2.4 * e, 0.17 * s);
  /** The outline drawn in by an edge `e` wide, at the front by `f`. */
  const ring = (y: number, d: number, f = d): P3[] => o.map(([x, z]) => [x > 0 ? x * (1 - (2 * f) / L) : x * (1 - (2 * d) / L), y, z * (1 - (2 * d) / W)]);
  const low = nose * 0.95;
  const dome = kind === "elephants" && shapes;
  const wall = ring(0, 0).map(([x, , z]): P3 => [x, 0.5 - (x > 0.5 - 1e-6 || (shapes && x > 0.3) ? Math.min(0.5, low / H) : e / H), z]);
  const rings: [P3[], number][] = [[ring(-0.62, 0), SIDE], [wall, SIDE]];
  if (dome) rings.push([ring(0.3, 0.12 * s, 0.13 * s), SIDE], [ring(0.44, 0.24 * s, 0.26 * s), EDGE], [ring(0.5, 0.36 * s, 0.4 * s), LID]);
  else rings.push([ring(0.5, e, nose), EDGE]);
  const [pos, part]: [number[], number[]] = [[], []];
  const tri = (a: P3, b: P3, c: P3, p: number) => (pos.push(...a, ...b, ...c), part.push(p, p, p));
  for (let j = 0; j + 1 < rings.length; j++) {
    const [[A], [B, p]] = [rings[j]!, rings[j + 1]!];
    A.forEach((a, i) => {
      const k = (i + 1) % A.length;
      const front = a[0] > 0.12 && A[k]![0] > 0.12 && p === EDGE;
      const q = front && !dome && kind !== "guard" && kind !== "baggage" ? NOSE : p;
      tri(a, A[k]!, B[k]!, q), tri(a, B[k]!, B[i]!, q);
    });
  }
  const top = rings[rings.length - 1]![0];
  top.forEach((a, i) => tri([0, 0.5, 0], a, top[(i + 1) % top.length]!, LID));
  rings[0]![0].forEach((a, i, all) => tri([0, -0.62, 0], all[(i + 1) % all.length]!, a, SIDE));
  const g = new T.BufferGeometry();
  // Outwards is what looks away from the middle: the winding is put right face by face.
  for (let i = 0; i < pos.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => new T.Vector3(pos[i + k]!, pos[i + k + 1]!, pos[i + k + 2]!)) as [T.Vector3, T.Vector3, T.Vector3];
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(a.clone().add(b).add(c)) < 0) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k]!, pos[i + 3 + k]!];
  }
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(part, 1));
  // Normals as they are at the piece's true proportions, handed over for a box one long, high and wide.
  g.computeVertexNormals();
  return g;
}

// ---------- the signs: red is the sign, green the same with soft shoulders, for the relief
const SIGNS = ["none", "x", "slash", "dart", "stone", "tusk", "pack", "x thin", "slash thin"];
function signSheet(): T.CanvasTexture {
  const S = 512;
  const c = document.createElement("canvas");
  [c.width, c.height] = [S * SIGNS.length, S];
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, S);
  x.globalCompositeOperation = "lighter";
  for (const soft of [false, true]) SIGNS.forEach((name, i) => {
    const [mk, thin] = name.split(" ");
    x.save();
    x.beginPath(), x.rect(i * S, 0, S, S), x.clip();
    x.translate(i * S, 0), x.scale(S / 800, S / 800);
    if (soft) x.filter = "blur(9px)";
    x.strokeStyle = x.fillStyle = soft ? "#0f0" : "#f00";
    x.lineCap = "butt", x.lineJoin = "miter", x.lineWidth = thin ? 58 : 92;
    x.beginPath();
    if (mk === "x" && thin) x.moveTo(40, 40), x.lineTo(760, 760), x.moveTo(760, 40), x.lineTo(40, 760);
    else if (mk === "x") x.moveTo(130, 130), x.lineTo(670, 670), x.moveTo(670, 130), x.lineTo(130, 670);
    if (mk === "slash" && thin) x.moveTo(40, 760), x.lineTo(760, 40);
    else if (mk === "slash") x.moveTo(130, 670), x.lineTo(670, 130);
    if (mk === "dart") x.moveTo(250, 170), x.lineTo(600, 400), x.lineTo(250, 630);
    if (mk === "tusk") x.moveTo(250, 210), x.quadraticCurveTo(600, 190, 680, 330), x.moveTo(250, 590), x.quadraticCurveTo(600, 610, 680, 470);
    if (mk === "pack") x.moveTo(270, 40), x.lineTo(270, 760), x.moveTo(530, 40), x.lineTo(530, 760);
    x.stroke();
    if (mk === "stone") x.beginPath(), x.arc(400, 400, 170, 0, 7), x.fill();
    x.restore();
  });
  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  t.flipY = false;
  return t;
}

const MOST = 3000;
const PER = { cTop: 3, cSide: 3, cSign: 3, rect: 4, say: 4 } as const;
export class Pieces {
  private readonly meshes = new Map<Kind, T.InstancedMesh>();
  private readonly mat: T.Material;
  private readonly scene: T.Scene;
  private readonly make: Make;
  constructor(scene: T.Scene, nz: T.Texture, make: Make) {
    [this.scene, this.make] = [scene, make];
    this.mat = two(new T.MeshPhongMaterial({ color: 0xffffff, specular: 0xffffff, shininess: 26, flatShading: false }), (q) => {
      Object.assign(q.uniforms, { signs: { value: signSheet() }, grainN: { value: nz } });
      q.vertexShader = q.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float part;attribute vec3 cTop,cSide,cSign;attribute vec4 rect,say;varying vec3 pT,pS,pM,pO,pX,pZ;varying vec4 pR,pSay;varying float pPart;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\npT=cTop;pS=cSide;pM=cSign;pSay=say;pPart=part;pO=position;pR=rect;pX=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*vec3(1.,0.,0.));pZ=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*vec3(0.,0.,1.));");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform sampler2D signs,grainN;varying vec3 pT,pS,pM,pO,pX,pZ;varying vec4 pR,pSay;varying float pPart;
vec2 sgn(vec2 u){return texture2D(signs,vec2((pR.z+clamp(u.x,.002,.998))/${F(SIGNS.length)},u.y)).rg*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);}
float gn(vec2 p){return texture2D(grainN,p/64.).r;}`)
        .replace("#include <color_fragment>", `int pt=int(pPart+.5);vec2 su=pR.w>1.5?(pO.xz+.5+pR.xy)/pR.w:(pO.xz-vec2(-.06,0.))/.74+.5;
vec2 sg=pt==0?vec2(0.):sgn(su)*pSay.x;float grain=gn(pO.xz*vec2(4.,26.)+pSay.z*61.)-.5;
vec3 bronze=vec3(.52,.34,.13),b=pt==0?pS*1.5:pT*${F(make.tone)}*(1.+.30*grain);
if(pt>1)b=mix(pT*1.12,bronze*.8,${F(make.metal)});if(pt==3)b=mix(b,pM*.86,pSay.w);if(pt>1&&pR.z<.5)b=pS*1.4;
if(pt==1||pt>1&&pR.w>1.5)b=mix(b,pM,sg.x);
b*=(.94+.12*pSay.z)*(1.-.66*pSay.y);b=mix(b,vec3(dot(b,vec3(.3,.59,.11))),.35*pSay.y);
if(pt==0)b*=mix(.45,1.,smoothstep(-.5,.05,pO.y));diffuseColor.rgb=b;`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
if(pt==1){float st=${F(1 / 46)};vec2 g=vec2(sgn(su+vec2(st,0.)).g-sgn(su-vec2(st,0.)).g,sgn(su+vec2(0.,st)).g-sgn(su-vec2(0.,st)).g)*pSay.x;normal=normalize(normal-${F(make.relief)}*(g.x*pX+g.y*pZ));}`)
        .replace("#include <specularmap_fragment>", `float specularStrength=${F(make.gloss)}*(pt==2?1.:pt==0?.1:.4)*(1.-pSay.y);`)
        // A side keeps its colour in a yellow sun, as the men do.
        .replace("mix(airS.x, 1., airUp);", "mix(airS.x, 1., airUp);\ndirectLight.color = mix(directLight.color, vec3(.70,.70,.68)*dot(directLight.color, vec3(.3,.59,.11))*1.1, .6);")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=diffuseColor.rgb*(pt==3||sg.x>.5?.2:.12);");
      fades(q);
    });
  }
  private mesh(kind: Kind): T.InstancedMesh {
    let o = this.meshes.get(kind);
    if (!o) {
      const g = shape(kind, this.make);
      for (const [k, n] of Object.entries(PER)) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(MOST * n), n));
      this.meshes.set(kind, (o = many(this.scene, g, this.mat, MOST, true)));
    }
    return o;
  }
  draw(list: readonly Block[], turn: (q: Block) => T.Quaternion): void {
    for (const o of this.meshes.values()) o.count = 0;
    const [M, P, S, c] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Color()];
    list.forEach((q, n) => {
      const kind = kindOf(q);
      const k = q.guard || q.fallen ? 1 : this.make.fill;
      const o = this.mesh(kind);
      const i = o.count++;
      const put = (name: keyof typeof PER, v: number[]) => (o.geometry.attributes[name] as T.InstancedBufferAttribute).array.set(v, i * PER[name]);
      const col = COLOURS[q.side]!;
      const rgb = (v: string) => c.set(v).toArray() as number[];
      put("cTop", rgb(col.top)), put("cSide", rgb(q.guard ? style.pieces["block.commander"].guard_rim : col.side)), put("cSign", rgb(col.mark));
      // One sign over the whole unit: which column and row of it this block carries, and of how many.
      // Where each block began in its unit: a trial's guess of five files, as every fight so far has them.
      const mine = this.make.one && q.act && q.front !== undefined && q.part[2] === 1 && (kind === "foot" || kind === "horse");
      const [u, v, su] = mine ? [(4 - q.act!.rank) / 5, (q.act!.id % 5) / 5, 0.2] : (q.part as [number, number, number, number]);
      const wide = su < 1 ? 1 / su : 1;
      put("rect", [u * wide, v * wide, Math.max(0, SIGNS.indexOf(wide > 2 && q.mark !== "none" ? `${q.mark} thin` : q.mark)), wide]);
      put("say", [q.guard ? 0 : mine ? 1 : (q.front ?? 1), q.fallen ?? 0, ((n * 37) % 64) / 64, q.guard || q.mark === "pack" ? 0 : wide > 1 ? +(u + su > 0.99) : (q.front ?? 1)]);
      (o.geometry.attributes.there!.array as Float32Array)[i] = (q.there ?? 1) * (q.act?.shown ?? 1);
      o.setMatrixAt(i, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.set(q.L * k, q.H, q.W * k)));
    });
    for (const o of this.meshes.values()) {
      o.instanceMatrix.needsUpdate = true;
      for (const k of [...Object.keys(PER), "there"]) o.geometry.attributes[k]!.needsUpdate = true;
    }
  }
}
