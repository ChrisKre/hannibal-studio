/**
 * The block style drawn by WebGL2 through three.js (#435): the raised ground of a stage, its water, invented woods, and
 * what the drawing plan (src/scene/blocks.ts) lists for a second. Colours, light and sizes come from
 * data/block-style.json. A picture follows from the plan, the size and the stage alone: no clock, no random numbers.
 *
 * The ground lies in squares of 100 cells, made when they are first in view, in one of a few finenesses by how close the
 * camera is; the colour is worked out per pixel from the stage's own cells, so a coarser square shows the same land.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import { between, type BlockGround, CLOSE, type Footing, footing, held, raised, TILT, WOOD_STEP } from "../scene/block-ground.ts";
import { type Block, H, type Plan, type Prop } from "../scene/blocks.ts";
import type { View } from "../scene/model.ts";
import { fbm, hash } from "./ground-shapes.ts";
import { boatShape, campShape, markAt, markSheet, raftShape, shipShape, sideColour, treeShape, tuskShape } from "./block-shapes.ts";

const clamp = (u: number) => Math.max(0, Math.min(1, u));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
type Light = { dir: number[]; sun: number[]; sky: number[]; earth: number[]; tint: number[]; lift: number };
const LIGHTS = style.lights as Record<string, Light>;

// ---------- noise, worked out once into a sheet that repeats every 64 steps; per pixel it took most of a picture's time
const NOISE = `uniform sampler2D nz;float n1(vec2 p){return texture2D(nz,p/64.).g;}float fb(vec2 p){return texture2D(nz,p/64.).r;}`;
function noiseSheet(): T.DataTexture {
  const N = 1024;
  const cell = (i: number, j: number) => H((i & 63) + 0.5, (j & 63) + 7.5);
  const v = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [f, g] = [x - i, y - j].map((q) => q * q * (3 - 2 * q)) as [number, number];
    return (cell(i, j) * (1 - f) + cell(i + 1, j) * f) * (1 - g) + (cell(i, j + 1) * (1 - f) + cell(i + 1, j + 1) * f) * g;
  };
  const px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [a, b] = [(x / N) * 64, (y / N) * 64];
    const n = v(a, b);
    const o = 4 * (y * N + x);
    px[o] = 255 * (0.5 * n + 0.28 * v(a * 2 + 3, b * 2 + 3) + 0.15 * v(a * 4 + 7, b * 4 + 7) + 0.07 * v(a * 8 + 1, b * 8 + 1));
    px[o + 1] = 255 * n;
    px[o + 3] = 255;
  }
  const t = new T.DataTexture(px, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };
/** Every material writes its colour and its normal in one pass: the ink needs both, and drawing twice costs twice. */
const two = <M extends T.Material>(m: M, more?: (q: Shader) => void): M => {
  m.onBeforeCompile = (q: Shader) => {
    q.fragmentShader = q.fragmentShader
      .replace("#include <common>", "layout(location = 1) out highp vec4 outN;\n#include <common>")
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\noutN = vec4(normalize(normal) * .5 + .5, 1.);");
    more?.(q);
  };
  return m;
};
const ramp = (a: number[]) => {
  const t = new T.DataTexture(new Uint8Array(a.flatMap((v) => [v, v, v, 255])), a.length, 1);
  t.minFilter = t.magFilter = T.NearestFilter;
  t.needsUpdate = true;
  return t;
};

/** The land and the water, per pixel. gt: metres to the water (R, 4 m a step, 128 is the edge) and wood (G). */
const GROUND_FS = `vec3 land(vec2 w,float wood,float steep,float y){float n=fb(w/7.),b=fb(vec2(w.x/3.,w.y/9.)+4.),l=fb(w/42.+9.);
vec3 c=mix(vec3(.088,.090,.046),vec3(.052,.062,.034),smoothstep(.35,.65,fb(w/90.+2.)));c=mix(c,vec3(.034,.05,.026),wood*.8);
c*=.42+.55*n+.42*b+.5*(l-.4);c=mix(c,vec3(.12,.10,.065),smoothstep(.52,.72,fb(w/31.+20.))*.6);
c*=1.-.32*step(.66,n1(vec2(w.x*1.4,w.y*.34)))*step(.45,n1(w/6.));
return mix(c,mix(vec3(.075,.072,.082),vec3(.20,.185,.17),n1(vec2(w.x/5.+w.y/9.,y/30.))),smoothstep(.16,.24,steep+(fb(w/23.)-.5)*.1));}`;
const GROUND_MAIN = `{vec2 g=texture2D(gt,(wp.xz-gb.xy)/gb.zw).rg;float d=(g.r-128./255.)*1020.-wide;vec2 w=wp.xz/5.;
vec3 c=vec3(0.);if(d>-9.){float sl=1.-normalize(wn).y;c=land(w/grain.x,g.g,sl,wp.y);if(grain.z>0.)c=mix(c,land(w/grain.y,g.g,sl,wp.y),grain.z);
c=mix(c,vec3(.17,.145,.10)*(.7+.6*fb(w/7.)),1.-smoothstep(8.,42.,d+30.*(fb(w/7.)-.5)));}if(d<9.){
vec2 F=vec2(dot(wp.xz,flow),dot(wp.xz,vec2(-flow.y,flow.x)))/(5.*grain.x);
float open=smoothstep(-250.,-480.,d);vec3 A=mix(vec3(.030,.058,.088),vec3(.062,.118,.158),mix(fb(vec2(F.x/26.-tm*.35,F.y/6.)),.15+.6*fb(vec2(F.x/50.-tm*.1,F.y/34.)),open));A=mix(A,vec3(.075,.12,.13),smoothstep(-70.,0.,d)*.5);
A+=vec3(.26,.31,.35)*step(.86,n1(vec2(F.x/16.-tm*.55,F.y/1.5)))*step(.45,n1(F/40.))*(1.-smoothstep(1.,3.,grain.x));
A+=vec3(.24,.27,.28)*step(.5,n1(vec2(F.x/6.-tm*.8,F.y/3.)))*smoothstep(-11.,-3.,d)*.7;
c=mix(A,c,smoothstep(-2.,3.,d+5.*(n1(w/2.)-.5)));}diffuseColor.rgb=c*1.55;}`;

// ---------- the ink: edges where depth or direction jumps, hatching in the shade, the grade
const POST_FS = `varying vec2 v;uniform sampler2D C,N,D;uniform vec2 px;uniform float near,far,lw,mpp,lift;uniform vec3 tint;
${NOISE}
float z(vec2 u){return near+texture2D(D,u).r*(far-near);}
vec3 nn(vec2 u){return texture2D(N,u).xyz*2.-1.;}
void main(){vec2 q=v/px;float w=lw*(.7+.75*n1(q/(46.*lw)));vec2 e=px*w;
float d=z(v),a=z(v+vec2(e.x,0.)),b=z(v-vec2(e.x,0.)),c=z(v+vec2(0.,e.y)),f=z(v-vec2(0.,e.y));
float dd=(abs(a+b-2.*d)+abs(c+f-2.*d))/mpp;float E=smoothstep(2.2,6.,dd/w);
float dn=max(length(nn(v+vec2(e.x,0.))-nn(v-vec2(e.x,0.))),length(nn(v+vec2(0.,e.y))-nn(v-vec2(0.,e.y))));E=max(E,smoothstep(.75,1.15,dn)*.9);
vec3 o=texture2D(C,v).rgb*tint*lift;float L=dot(o,vec3(.3,.59,.11));
float hz=(q.x*.62+q.y)/(5.2*lw),wob=n1(q/(26.*lw))*2.2,s1=step(fract(hz+wob),.30+.25*n1(q/(9.*lw)));
float dark=1.-smoothstep(.035,.105,L);o=mix(o,vec3(.018,.016,.028),s1*dark*.5*step(.35,n1(q/(38.*lw))+dark*.35));
o=mix(o,vec3(.016,.012,.022),E);o=pow(max(o,0.),vec3(1./2.2));
L=dot(o,vec3(.3,.59,.11));o=mix(vec3(L),o,.84);o=mix(o*vec3(.84,.94,1.12),o*vec3(1.1,1.0,.86),smoothstep(.12,.6,L));o=mix(o,o*o*(3.-2.*o),.55);
vec2 r=(v-.5)*vec2(1.25,1.1);o*=1.-.5*smoothstep(.3,.9,length(r));o+=(fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(o,1.);}`;

/** Cells along one side of a square of ground. */
const SQUARE = 100;
/** Squares kept at most; those longest out of view go first. */
const KEEP = 500;
/** Trees stand in squares of 1 km. */
const KM = 1000;
const MAX_BLOCKS = 6000;
const MAX_TREES = 100000;

interface Level {
  w: number;
  h: number;
  cell: number;
  z: Float32Array;
  shore: Float32Array;
}
interface Square {
  mesh: T.Mesh;
  used: number;
}
interface Wood {
  m: Float32Array[];
  c: Float32Array[];
}

/** True when the browser draws WebGL with the processor: slow, and said on the page. */
export function drawsOnProcessor(gl: WebGL2RenderingContext): boolean {
  const e = gl.getExtension("WEBGL_debug_renderer_info");
  return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

export class BlockRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly on: Footing;
  /** Whether the graphics card draws. */
  readonly card: boolean;
  private readonly g: BlockGround;
  private readonly R: T.WebGLRenderer;
  private readonly scene = new T.Scene();
  private readonly levels: Level[] = [];
  private readonly squares = new Map<string, Square>();
  private readonly index: T.BufferAttribute;
  private readonly groundMat: T.Material;
  private readonly U: Record<string, { value: any }>;
  private readonly sun = new T.DirectionalLight(0xffffff, 1);
  private readonly sky = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  private readonly woods: T.InstancedMesh[];
  private readonly thin: T.InstancedMesh[];
  private readonly props: Record<Prop["kind"], T.InstancedMesh>;
  private readonly blocks: T.InstancedMesh;
  private readonly marks: T.InstancedBufferAttribute;
  private readonly post: T.ShaderMaterial;
  private readonly flat = new T.Scene();
  private readonly flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly cam = new T.OrthographicCamera(-1, 1, 1, -1, 10, 1);
  private rt: T.WebGLRenderTarget | null = null;
  private clear = new Set<string>();
  private readonly trees = new Map<string, Wood>();
  private shown = "";
  private frame = 0;
  private size = [1, 1];

  constructor(g: BlockGround) {
    this.g = g;
    this.on = footing(g);
    this.canvas = document.createElement("canvas");
    this.R = new T.WebGLRenderer({ canvas: this.canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.card = !drawsOnProcessor(this.R.getContext() as WebGL2RenderingContext);
    this.R.shadowMap.enabled = true;
    this.R.shadowMap.type = T.PCFShadowMap;
    this.R.shadowMap.autoUpdate = false;
    this.R.toneMapping = T.NoToneMapping;
    this.R.outputColorSpace = T.LinearSRGBColorSpace;
    this.scene.background = new T.Color(0x05060a);

    // The stage's cells, and the same land in cells twice, four times … as large.
    let l: Level = { w: g.w, h: g.h, cell: g.cell, z: g.z, shore: g.shore };
    this.levels.push(l);
    while (Math.min(l.w, l.h) > 60) this.levels.push((l = halved(l)));

    const nz = noiseSheet();
    const px = new Uint8Array(g.w * g.h * 2);
    const [ww, wh] = [Math.ceil(g.w / WOOD_STEP), Math.ceil(g.h / WOOD_STEP)];
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const o = j * g.w + i;
      px[2 * o] = Math.max(0, Math.min(255, Math.round(128 + g.shore[o]! / 4)));
      px[2 * o + 1] = 255 * between(g.wood, ww, wh, 0, 0, WOOD_STEP, i + 0.5, -(j + 0.5));
    }
    const gt = new T.DataTexture(px, g.w, g.h, T.RGFormat);
    gt.magFilter = T.LinearFilter;
    gt.minFilter = T.LinearMipmapLinearFilter;
    gt.generateMipmaps = true;
    gt.unpackAlignment = 1;
    gt.needsUpdate = true;
    this.U = {
      nz: { value: nz }, tm: { value: 0 }, flow: { value: new T.Vector2(-0.69, 0.73) }, gt: { value: gt }, wide: { value: 0 },
      gb: { value: new T.Vector4(g.west, -g.north, g.w * g.cell, g.h * g.cell) }, grain: { value: new T.Vector3(1, 2, 0) },
    };
    this.groundMat = two(new T.MeshLambertMaterial({ color: 0xffffff }), (q) => {
      Object.assign(q.uniforms, this.U);
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;varying vec3 wn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;wn=normal;");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 wp;varying vec3 wn;uniform float tm,wide;uniform vec2 flow;uniform vec3 grain;uniform sampler2D gt;uniform vec4 gb;${NOISE}\n${GROUND_FS}`)
        .replace("#include <map_fragment>", GROUND_MAIN);
    });
    const ix = new Uint16Array(SQUARE * SQUARE * 6);
    for (let j = 0, o = 0; j < SQUARE; j++) for (let i = 0; i < SQUARE; i++, o += 6) {
      const a = j * (SQUARE + 1) + i;
      ix.set([a, a + SQUARE + 1, a + 1, a + SQUARE + 1, a + SQUARE + 2, a + 1], o);
    }
    this.index = new T.BufferAttribute(ix, 1);

    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target, this.sky);

    const wood = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp([40, 40, 40, 130, 130, 255, 255, 255]) }));
    this.woods = [0, 1, 2, 3].map((k) => this.many(treeShape(k), wood, MAX_TREES / 4));
    this.thin = [0, 1, 2, 3].map((k) => this.many(treeShape(k, false), wood, MAX_TREES / 4));
    this.props = { canoe: this.many(boatShape(), wood, 400), raft: this.many(raftShape(), wood, 200), ship: this.many(shipShape(), wood, 100), tusk: this.many(tuskShape(), wood, 400), camp: this.many(campShape(), wood, 40) };

    // One cube for every block; its top shows its part of the mark sheet, its sides the side's dark colour.
    const cube = new T.BoxGeometry(1, 1, 1);
    const uv = cube.attributes.uv;
    for (let i = 0; i < 24; i++) i >= 8 && i < 12 ? uv.setXY(i, uv.getX(i), 1 - uv.getY(i)) : uv.setXY(i, -1, -1);
    this.marks = new T.InstancedBufferAttribute(new Float32Array(MAX_BLOCKS * 4), 4);
    cube.setAttribute("rect", this.marks);
    const mat = two(new T.MeshToonMaterial({ gradientMap: ramp([60, 60, 130, 130, 255, 255, 255, 255]), color: 0xffffff }), (q) => {
      q.uniforms.at = { value: sheet };
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 rect;varying vec2 tuv;varying float top;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntop=step(0.,uv.x);tuv=rect.xy+uv*rect.zw;");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D at;varying vec2 tuv;varying float top;")
        .replace("#include <map_fragment>", "vec3 mk=vec3(0.);if(top>.5){mk=texture2D(at,tuv).rgb;diffuseColor.rgb=mk;}")
        .replace("#include <color_fragment>", "if(top<.5){\n#include <color_fragment>\n}")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=mk*.16;");
    });
    const sheet = markSheet();
    this.blocks = this.many(cube, mat, MAX_BLOCKS);
    this.blocks.setColorAt(0, new T.Color());

    this.post = new T.ShaderMaterial({
      uniforms: { nz: { value: nz }, C: { value: null }, N: { value: null }, D: { value: null }, px: { value: new T.Vector2() }, near: { value: 1 }, far: { value: 2 }, lw: { value: 1 }, mpp: { value: 1 }, lift: { value: 1 }, tint: { value: new T.Vector3(1, 1, 1) } },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: POST_FS,
      depthTest: false,
      depthWrite: false,
    });
    this.flat.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.post));
  }

  private many(geo: T.BufferGeometry, mat: T.Material, n: number): T.InstancedMesh {
    const o = new T.InstancedMesh(geo, mat, n);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.count = 0;
    this.scene.add(o);
    return o;
  }

  /** Trees keep clear of these places (src/scene/blocks.ts `clearings`). */
  plant(clear: readonly (readonly [number, number])[]): void {
    this.clear = new Set(clear.map(([x, y]) => `${Math.round(x / 60)},${Math.round(y / 60)}`));
    this.trees.clear();
    this.shown = "";
  }

  // ---------- the camera
  /** The land under the middle of the picture, evened out over a kilometre or two, so that the camera glides over hills. */
  private floor(x: number, y: number): number {
    const l = this.levels.find((q) => q.cell >= 600) ?? this.levels.at(-1)!;
    const at = (a: Float32Array) => between(a, l.w, l.h, this.g.west, this.g.north, l.cell, x, y);
    return raised(at(l.z), at(l.shore));
  }
  /** Points the camera at a view for a picture of w × h; `px` and `ground` answer for the last one. */
  aim(view: View, w: number, h: number): void {
    const v = held(this.g, view, w, h);
    const wide = v.mpu * 720 * Math.max(1, w / h);
    const tall = (wide * h) / w;
    const back = 12000 + tall;
    const y0 = this.floor(v.x, v.y);
    Object.assign(this.cam, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2, near: 100, far: 2 * back });
    this.cam.position.set(v.x, y0 + Math.sin(TILT) * back, -v.y + Math.cos(TILT) * back);
    this.cam.lookAt(v.x, y0, -v.y);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    this.size = [w, h];
  }
  /** Picture pixels of a place in stage metres, on the ground or at a height. */
  px(x: number, y: number, z = this.on.height(x, y)): [number, number] {
    const p = new T.Vector3(x, z, -y).project(this.cam);
    return [((p.x + 1) / 2) * this.size[0]!, ((1 - p.y) / 2) * this.size[1]!];
  }
  /** The place on the ground a pixel shows: down the line of sight until the land is met. */
  ground(px: number, py: number): [number, number] {
    const p = new T.Vector3((px / this.size[0]!) * 2 - 1, 1 - (py / this.size[1]!) * 2, -1).unproject(this.cam);
    const [dy, dz] = [-Math.sin(TILT), -Math.cos(TILT)];
    let s = 0;
    for (let k = 0; k < 60; k++) s += (p.y + dy * s - this.on.height(p.x, -(p.z + dz * s))) * 0.8;
    return [p.x, -(p.z + dz * s)];
  }

  // ---------- the ground in view
  private square(level: number, i: number, j: number): Square {
    const key = `${level},${i},${j}`;
    let q = this.squares.get(key);
    if (q) return q;
    const l = this.levels[level]!;
    const n = SQUARE + 1;
    const [pos, nor] = [new Float32Array(n * n * 3), new Float32Array(n * n * 3)];
    const at = (a: number, b: number) => {
      const o = Math.max(0, Math.min(l.h - 1, b)) * l.w + Math.max(0, Math.min(l.w - 1, a));
      return raised(l.z[o]!, l.shore[o]!);
    };
    for (let b = 0, o = 0; b < n; b++) for (let a = 0; a < n; a++, o += 3) {
      const [u, v] = [Math.min(l.w - 1, i * SQUARE + a), Math.min(l.h - 1, j * SQUARE + b)];
      pos[o] = this.g.west + (u + 0.5) * l.cell;
      pos[o + 1] = at(u, v);
      pos[o + 2] = -(this.g.north - (v + 0.5) * l.cell);
      const [dx, dz] = [at(u - 1, v) - at(u + 1, v), at(u, v - 1) - at(u, v + 1)];
      const k = 1 / Math.hypot(dx, 2 * l.cell, dz);
      nor[o] = dx * k;
      nor[o + 1] = 2 * l.cell * k;
      nor[o + 2] = dz * k;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
    geo.setIndex(this.index);
    const mesh = new T.Mesh(geo, this.groundMat);
    mesh.receiveShadow = mesh.castShadow = true;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    q = { mesh, used: 0 };
    this.squares.set(key, q);
    return q;
  }
  private showGround(box: number[], mpu: number): void {
    const level = Math.max(0, Math.min(this.levels.length - 1, Math.ceil(Math.log2(mpu / 10 / (this.g.cell / 20)))));
    const l = this.levels[level]!;
    const side = SQUARE * l.cell;
    for (const q of this.squares.values()) q.mesh.visible = false;
    const [i0, i1] = [Math.max(0, Math.floor((box[0]! - this.g.west) / side)), Math.min(Math.ceil(l.w / SQUARE) - 1, Math.floor((box[2]! - this.g.west) / side))];
    const [j0, j1] = [Math.max(0, Math.floor((this.g.north - box[3]!) / side)), Math.min(Math.ceil(l.h / SQUARE) - 1, Math.floor((this.g.north - box[1]!) / side))];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = this.square(level, i, j);
      q.mesh.visible = true;
      q.used = this.frame;
    }
    if (this.squares.size > KEEP)
      for (const [k, q] of [...this.squares].sort((a, b) => a[1].used - b[1].used).slice(0, this.squares.size - KEEP)) {
        if (q.used === this.frame) break;
        this.scene.remove(q.mesh);
        // The index is shared by every square.
        q.mesh.geometry.index = null;
        q.mesh.geometry.dispose();
        this.squares.delete(k);
      }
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
        if (this.cleared(x, y)) continue;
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
  private cleared(x: number, y: number): boolean {
    const [i, j] = [Math.round(x / 60), Math.round(y / 60)];
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (a * a + b * b < 9 && this.clear.has(`${i + a},${j + b}`)) return true;
    return false;
  }
  private showWoods(box: number[], mpu: number): void {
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

  // ---------- a picture
  /** Draws the plan into this.canvas, w × h pixels. `ss`: how many times finer it is drawn before it is made smaller. */
  draw(p: Plan, w: number, h: number, o: { ss?: number; shadow?: number } = {}): void {
    this.frame++;
    const ss = o.ss ?? 1.5;
    const [W, Hh] = [Math.round(w * ss), Math.round(h * ss)];
    if (!this.rt || this.rt.width !== W || this.rt.height !== Hh) {
      this.rt?.dispose();
      this.rt = new T.WebGLRenderTarget(W, Hh, { count: 2, type: T.HalfFloatType, depthTexture: new T.DepthTexture(W, Hh, T.FloatType), minFilter: T.LinearFilter });
      this.rt.textures[1]!.type = T.UnsignedByteType;
    }
    this.aim(p.view, w, h);
    const { x, y, mpu } = held(this.g, p.view, w, h);
    const { cam, sun, sky, post } = this;
    const [wide, tall] = [cam.right - cam.left, cam.top - cam.bottom];
    const y0 = this.floor(x, y);

    // Light: two rungs mixed, night over them.
    const [a, b, n] = [LIGHTS[p.light.rung]!, LIGHTS[p.light.next]!, LIGHTS.night!];
    const m3 = (k: "dir" | "sun" | "sky" | "earth" | "tint") => a[k].map((q, i) => mix(mix(q, b[k][i]!, p.light.mix), n[k][i]!, p.light.night)) as [number, number, number];
    const dir = new T.Vector3(...m3("dir")).normalize();
    sun.color.setRGB(...m3("sun"));
    sky.color.setRGB(...m3("sky"));
    sky.groundColor.setRGB(...m3("earth"));
    post.uniforms.tint!.value.set(...m3("tint"));
    post.uniforms.lift!.value = mix(mix(a.lift, b.lift, p.light.mix), n.lift, p.light.night);
    this.U.tm!.value = p.t;
    // Rivers keep a readable width on wide pictures; the land's grain grows with the picture, two sizes mixed.
    this.U.wide!.value = Math.max(0, 2.2 * mpu - 14);
    const g = Math.max(0, Math.log2(mpu / 7));
    this.U.grain!.value.set(2 ** Math.floor(g), 2 ** (Math.floor(g) + 1), g % 1);

    // Raised land leans in from below the picture, and shadows fall in from outside it.
    const reach = tall / 2 / Math.sin(TILT);
    const box = [x - wide / 2 - 300, y - reach - 500 - 0.1 * tall, x + wide / 2 + 300, y + reach + 300];
    this.showGround(box, mpu);
    this.showWoods(box, mpu);

    const sm = o.shadow ?? 3072;
    if (sun.shadow.mapSize.x !== sm) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(sm, sm);
    }
    // Shadows cover the view and a margin; the middle snaps to whole texels so that edges do not crawl.
    const r = Math.hypot(wide / 2, reach) + 150;
    const st = (2 * r) / sm;
    const right = new T.Vector3(0, 1, 0).cross(dir).normalize();
    const upv = dir.clone().cross(right);
    const c = new T.Vector3(x, y0, -y);
    const [cu, cv] = [c.dot(right), c.dot(upv)];
    c.addScaledVector(right, Math.round(cu / st) * st - cu).addScaledVector(upv, Math.round(cv / st) * st - cv);
    const off = 6000 + r;
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(dir, off);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 100, far: 2 * off });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -6 / (2 * off);
    sun.shadow.normalBias = st * 1.5;
    this.R.shadowMap.needsUpdate = true;

    this.place(p.blocks, p.props);
    this.R.setSize(w, h, false);
    this.R.setRenderTarget(this.rt);
    this.R.render(this.scene, cam);
    const u = post.uniforms;
    u.C!.value = this.rt.textures[0];
    u.N!.value = this.rt.textures[1];
    u.D!.value = this.rt.depthTexture;
    u.px!.value.set(1 / W, 1 / Hh);
    u.near!.value = cam.near;
    u.far!.value = cam.far;
    u.lw!.value = (1.15 * Hh) / 1080;
    u.mpp!.value = wide / W;
    this.R.setRenderTarget(null);
    this.R.render(this.flat, this.flatCam);
  }

  private place(list: Block[], props: Prop[]): void {
    const [M, P, S, Y, X, Z, up] = [new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3()];
    const [qa, qb, col] = [new T.Quaternion(), new T.Quaternion(), new T.Color()];
    const turn = (o: Block | Prop) => {
      if (o.up) qa.setFromUnitVectors(Y, up.set(...o.up));
      else qa.identity();
      qa.multiply(qb.setFromAxisAngle(Y, -o.h));
      if (o.pitch) qa.multiply(qb.setFromAxisAngle(Z, o.pitch));
      if (o.roll) qa.multiply(qb.setFromAxisAngle(X, o.roll));
      return qa;
    };
    const n: Record<string, number> = { canoe: 0, raft: 0, ship: 0, tusk: 0, camp: 0 };
    for (const q of props) this.props[q.kind].setMatrixAt(n[q.kind]!++, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.setScalar(q.s)));
    for (const [k, o] of Object.entries(this.props)) {
      o.count = n[k]!;
      o.instanceMatrix.needsUpdate = true;
    }
    const many = Math.min(list.length, MAX_BLOCKS);
    for (let i = 0; i < many; i++) {
      const q = list[i]!;
      this.blocks.setMatrixAt(i, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.set(q.L, q.H, q.W)));
      this.blocks.setColorAt(i, col.set(sideColour(q.side)).multiplyScalar(1.5));
      this.marks.array.set(markAt(q.side, q.mark, q.part), i * 4);
    }
    this.blocks.count = many;
    this.blocks.instanceMatrix.needsUpdate = true;
    this.blocks.instanceColor!.needsUpdate = true;
    this.marks.needsUpdate = true;
  }
}

/** The same land in cells twice as large. */
function halved(l: Level): Level {
  const [w, h] = [l.w >> 1, l.h >> 1];
  const [z, shore] = [new Float32Array(w * h), new Float32Array(w * h)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = 2 * j * l.w + 2 * i;
    z[j * w + i] = (l.z[o]! + l.z[o + 1]! + l.z[o + l.w]! + l.z[o + l.w + 1]!) / 4;
    shore[j * w + i] = (l.shore[o]! + l.shore[o + 1]! + l.shore[o + l.w]! + l.shore[o + l.w + 1]!) / 4;
  }
  return { w, h, cell: l.cell * 2, z, shore };
}

