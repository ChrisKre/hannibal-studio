/**
 * Throw-away (block trial, #438): the block style drawn by WebGL2 through three.js 0.170.
 * A picture follows from the scene, the second, the view and the size alone: no clock, no random numbers.
 */
// @ts-nocheck: three.js brings no types here
import * as T from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export const EX = 3; // how much the measured heights are raised
export const TILT = (60 * Math.PI) / 180; // the fixed high camera
export const H = (i: number, j = 0) => {
  const q = Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453;
  return q - Math.floor(q);
};
const clamp = (u: number) => Math.max(0, Math.min(1, u));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** The decided colours (docs/style.md): one empire, one colour. f top, d sides, l the mark. */
export const SIDES = {
  carthage: { f: "#1f4a2c", d: "#0f2616", l: "#e6d6ac" },
  gauls: { f: "#2a5876", d: "#132a3a", l: "#d9dcc8" },
  rome: { f: "#8f2a22", d: "#45130f", l: "#ecd9b4" },
};
/** The lights of the time track. Each number is mixed while the track moves. sun: direction towards it. */
const LIGHTS = {
  evening: { dir: [-0.72, 0.5, 0.32], sun: [4.9, 3.8, 2.7], sky: [0.85, 1.0, 1.35], earth: [0.3, 0.26, 0.36], tint: [1, 0.98, 0.98], lift: 0.9 },
  golden: { dir: [-0.8, 0.36, 0.3], sun: [5.8, 4.0, 2.4], sky: [1.05, 1.15, 1.5], earth: [0.4, 0.3, 0.34], tint: [1.04, 0.99, 0.92], lift: 1 },
  day: { dir: [-0.55, 0.78, 0.36], sun: [5.6, 5.1, 4.3], sky: [1.35, 1.5, 1.75], earth: [0.45, 0.42, 0.4], tint: [1, 1, 1], lift: 1 },
  night: { dir: [-0.5, 0.62, -0.42], sun: [1.35, 1.75, 2.4], sky: [0.5, 0.62, 0.86], earth: [0.13, 0.14, 0.2], tint: [0.84, 0.94, 1.04], lift: 1.1 },
};

/** Noise is worked out once into a sheet that repeats every 64 steps; working it out per pixel took most of a picture's time. */
const NOISE = `uniform sampler2D nz;float n1(vec2 p){return texture2D(nz,p/64.).g;}float fb(vec2 p){return texture2D(nz,p/64.).r;}`;
let noiseSheet = null;
function noise() {
  if (noiseSheet) return noiseSheet;
  const N = 1024;
  const cell = (i, j) => H((i & 63) + 0.5, (j & 63) + 7.5);
  const v = (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [f, g] = [x - i, y - j].map((q) => q * q * (3 - 2 * q));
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
  return (noiseSheet = t);
}

/** Every material writes its colour and its normal in one pass: the ink needs both, and drawing twice costs twice. */
const two = (m, more?) => {
  m.onBeforeCompile = (q) => {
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
const paint = (g, c) => {
  if (!g.attributes.normal) g.computeVertexNormals();
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  const k = new T.Color();
  const p = g.attributes.position;
  for (let i = 0; i < n; i++) {
    k.set(typeof c === "function" ? c(p.getX(i), p.getY(i), p.getZ(i)) : c);
    a.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  return g;
};

// ---------- shapes, all one unit big or in the block's own units
function treeShape(k: number) {
  const L = [];
  const n = 4 + (k % 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + k;
    const r = i ? 0.3 + 0.12 * H(i, k) : 0;
    const s = i ? 0.3 + 0.1 * H(i, k + 9) : 0.42;
    const g = new T.IcosahedronGeometry(1, 1);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    const q = mergeVertices(g);
    const p = q.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const [x, y, z] = [p.getX(j), p.getY(j), p.getZ(j)];
      const e = 1 + 0.22 * Math.sin(x * 7 + i * 3 + k) * Math.sin(y * 8 + i) + 0.1 * Math.sin(z * 11 + k);
      p.setXYZ(j, x * e * s + Math.cos(a) * r, y * e * s * 0.85 + (i ? 0.5 + 0.2 * H(i, k + 4) : 0.8), z * e * s + Math.sin(a) * r);
    }
    q.computeVertexNormals();
    const c = new T.Color("#33472a").lerp(new T.Color("#5a6632"), H(i, k + 2));
    // What looks steeply down is never seen from the high camera.
    const nm = q.attributes.normal;
    const ix = [...q.index.array];
    q.setIndex(ix.filter((_, i) => { const f = i - (i % 3); return nm.getY(ix[f]) + nm.getY(ix[f + 1]) + nm.getY(ix[f + 2]) > -1.2; }));
    L.push(paint(q, (_x, y) => c.clone().multiplyScalar(0.5 + 0.6 * clamp(y - 0.3))));
  }
  return mergeGeometries(L);
}
const box = (l, h, w, x, y, z, c) => {
  const g = new T.BoxGeometry(l, h, w);
  g.translate(x, y, z);
  return paint(g, c);
};
/** A hull, 1 long along x: planks darker inside, a stem at each end. */
function boatShape(wide: number) {
  const s = new T.Shape();
  const w = wide / 2;
  s.moveTo(-0.5, 0);
  s.quadraticCurveTo(-0.3, w, 0, w);
  s.quadraticCurveTo(0.3, w, 0.5, 0);
  s.quadraticCurveTo(0.3, -w, 0, -w);
  s.quadraticCurveTo(-0.3, -w, -0.5, 0);
  const hull = new T.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false, curveSegments: 7 });
  hull.rotateX(-Math.PI / 2);
  const inn = new T.ShapeGeometry(s, 7);
  inn.rotateX(-Math.PI / 2);
  inn.scale(0.86, 1, 0.74);
  inn.translate(0, 0.153, 0);
  const L = [paint(hull, "#6b4c2e"), paint(inn, "#1c130c")];
  for (const x of [-0.22, 0.02, 0.26]) L.push(box(0.035, 0.02, wide * 0.8, x, 0.165, 0, "#7d5b38"));
  return mergeGeometries(L);
}
/** A raft, 1 long: logs across, earth on top, a rail on both sides (Polybius, Livy: covered with earth). */
function raftShape() {
  const L = [];
  for (let i = 0; i < 9; i++) L.push(box(0.1, 0.1, 0.56 + 0.05 * H(i), -0.44 + i * 0.11, 0.03, 0, i & 1 ? "#5a3f27" : "#46301d"));
  const g = new T.BoxGeometry(0.93, 0.06, 0.46, 14, 1, 7);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.035 + 0.03 * H(Math.round(p.getX(i) * 40), Math.round(p.getZ(i) * 40)));
  g.translate(0, 0.1, 0);
  L.push(paint(g, (x, _y, z) => new T.Color("#54422a").multiplyScalar(0.75 + 0.5 * H(Math.round(x * 30), Math.round(z * 30)))));
  for (const z of [-0.25, 0.25]) L.push(box(0.98, 0.045, 0.035, 0, 0.13, z, "#8a7044"));
  return mergeGeometries(L);
}
function tuskShape() {
  const c = new T.QuadraticBezierCurve3(new T.Vector3(-6, 0, 0), new T.Vector3(5, -3, 0), new T.Vector3(9, 3, 0));
  return paint(new T.TubeGeometry(c, 6, 1.8, 5), "#d8cba6");
}

// ---------- the marks, one picture for all sides
const MARKS = ["x", "slash", "tusk", "none"];
const SIDE_IDS = Object.keys(SIDES);
function atlas() {
  const S = 512;
  const c = document.createElement("canvas");
  [c.width, c.height] = [S * MARKS.length, S * SIDE_IDS.length];
  const x = c.getContext("2d");
  SIDE_IDS.forEach((sd, j) =>
    MARKS.forEach((mk, i) => {
      x.save();
      x.beginPath();
      x.rect(i * S, j * S, S, S);
      x.clip();
      x.translate(i * S, j * S);
      x.scale(S / 800, S / 800);
      const o = SIDES[sd];
      x.fillStyle = o.f;
      x.fillRect(0, 0, 800, 800);
      for (let k = 0; k < 200; k++) {
        x.fillStyle = `rgba(${k & 1 ? "0,0,0" : "255,240,200"},${0.03 + 0.05 * H(k, 2)})`;
        x.save();
        x.translate(H(k, 3) * 800, H(k, 4) * 800);
        x.rotate(-0.7);
        x.fillRect(0, 0, 60 + H(k, 5) * 200, 3 + H(k, 6) * 7);
        x.restore();
      }
      x.strokeStyle = o.l;
      x.lineCap = mk === "tusk" ? "round" : "butt";
      x.beginPath();
      if (mk === "x") { x.lineWidth = 78; x.moveTo(90, 90); x.lineTo(710, 710); x.moveTo(710, 90); x.lineTo(90, 710); }
      if (mk === "slash") { x.lineWidth = 84; x.moveTo(110, 690); x.lineTo(690, 110); }
      if (mk === "tusk") { x.lineWidth = 74; x.moveTo(330, 250); x.quadraticCurveTo(640, 230, 690, 350); x.moveTo(330, 550); x.quadraticCurveTo(640, 570, 690, 450); }
      x.stroke();
      x.lineWidth = 34;
      x.strokeRect(17, 17, 766, 766);
      x.restore();
    }),
  );
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = false;
  return t;
}
export const markRect = (side: string, mark: string, u = 0, v = 0, su = 1, sv = 1) => [
  (MARKS.indexOf(mark) + u) / MARKS.length, (SIDE_IDS.indexOf(side) + v) / SIDE_IDS.length, su / MARKS.length, sv / SIDE_IDS.length,
];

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

export interface Thing { kind: "canoe" | "raft" | "tusk"; x: number; y: number; z: number; h: number; s: number; roll?: number; pitch?: number; k?: number }
export interface Block { x: number; y: number; z: number; h: number; L: number; H: number; W: number; side: string; rect: number[]; roll?: number; pitch?: number; up?: [number, number, number]; k?: number }

export async function createLook(base: string, get = async (n: string) => (await fetch(`${base}/${n}`)).arrayBuffer()) {
  const json = async (n) => JSON.parse(new TextDecoder().decode(await get(n)));
  const [nm, nz, ng, fm, fz, fg, tr] = await Promise.all([json("near.json"), get("near.z.bin"), get("near.g.bin"), json("far.json"), get("far.z.bin"), get("far.g.bin"), get("trees.bin")]);
  const near = { ...nm, z: new Uint16Array(nz), g: new Uint8Array(ng) };
  const far = { ...fm, z: new Uint16Array(fz), g: new Uint8Array(fg) };
  const trees = new Float32Array(tr);

  const canvas = document.createElement("canvas");
  const R = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.shadowMap.autoUpdate = false;
  R.toneMapping = T.NoToneMapping;
  R.outputColorSpace = T.LinearSRGBColorSpace;
  R.info.autoReset = false;

  // ---------- heights and water: x east, z south, in stage metres
  const inside = (m, x, y) => x > m.west + m.cell && x < m.west + (m.w - 1) * m.cell && y < m.north - m.cell && y > m.north - (m.h - 1) * m.cell;
  const sample = (m, a, n, k, x, y) => {
    const u = (x - m.west) / m.cell - 0.5;
    const v = (m.north - y) / m.cell - 0.5;
    const i = Math.max(0, Math.min(m.w - 2, Math.floor(u)));
    const j = Math.max(0, Math.min(m.h - 2, Math.floor(v)));
    const [f, g] = [clamp(u - i), clamp(v - j)];
    const q = (p, r) => a[(r * m.w + p) * n + k];
    return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g;
  };
  const at = (x, y) => (inside(near, x, y) ? near : far);
  /** Metres to the river's edge, less than 0 on the water. */
  const shore = (x, y) => { const m = at(x, y); return (sample(m, m.g, 2, 0, x, y) - 128) * m.dist; };
  /** The same from the coarse ground, which knows the distance further out (2 km). */
  const shoreWide = (x, y) => (sample(far, far.g, 2, 0, x, y) - 128) * far.dist;
  const lift = (z, d) => z * EX - 7 * (1 - clamp((d + 8) / 36)); // the banks stand over the water
  const height = (x, y) => { const m = at(x, y); return lift(sample(m, m.z, 1, 0, x, y) / 10 - 10, shore(x, y)); };

  const scene = new T.Scene();
  scene.background = new T.Color(0x05060a);
  const U = { nz: { value: noise() }, tm: { value: 0 }, flow: { value: new T.Vector2(-0.69, 0.73) }, hole: { value: new T.Vector4(near.west + near.cell, -near.north + near.cell, near.west + (near.w - 1) * near.cell, -near.north + (near.h - 1) * near.cell) } };
  const ground = (m, cut) => {
    const g = new T.PlaneGeometry(1, 1, m.w - 1, m.h - 1);
    const p = g.attributes.position;
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
      const k = j * m.w + i;
      p.setXYZ(k, m.west + (i + 0.5) * m.cell, lift(m.z[k] / 10 - 10, (m.g[2 * k] - 128) * m.dist), -(m.north - (j + 0.5) * m.cell));
    }
    g.computeVertexNormals();
    // Cut into strips of the index so that only the part in view is drawn.
    const tx = new T.DataTexture(m.g, m.w, m.h, T.RGFormat);
    tx.magFilter = T.LinearFilter;
    tx.minFilter = T.LinearFilter;
    tx.needsUpdate = true;
    const mat = two(new T.MeshLambertMaterial({ color: 0xffffff }), (q) => {
      Object.assign(q.uniforms, U, { gt: { value: tx }, gb: { value: new T.Vector4(m.west, -m.north, m.w * m.cell, m.h * m.cell) }, ds: { value: m.dist * 255 } });
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;varying vec3 wn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;wn=normal;");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 wp;varying vec3 wn;uniform float tm,ds;uniform vec2 flow;uniform sampler2D gt;uniform vec4 gb,hole;${NOISE}`)
        .replace("#include <map_fragment>", `{${cut ? "if(wp.x>hole.x&&wp.x<hole.z&&wp.z>hole.y&&wp.z<hole.w)discard;" : ""}
vec2 g=texture2D(gt,(wp.xz-gb.xy)/gb.zw).rg;float d=(g.r-128./255.)*ds;vec2 w=wp.xz/5.;
vec3 c=vec3(0.);if(d>-9.){float n=fb(w/7.),b=fb(vec2(w.x/3.,w.y/9.)+4.),l=fb(w/42.+9.);
c=mix(vec3(.088,.090,.046),vec3(.052,.062,.034),smoothstep(.35,.65,fb(w/90.+2.)));c=mix(c,vec3(.034,.05,.026),g.g*.8);
c*=.42+.55*n+.42*b+.5*(l-.4);c=mix(c,vec3(.12,.10,.065),smoothstep(.52,.72,fb(w/31.+20.))*.6);
c*=1.-.32*step(.66,n1(vec2(w.x*1.4,w.y*.34)))*step(.45,n1(w/6.));
float sl=1.-normalize(wn).y;c=mix(c,mix(vec3(.075,.072,.082),vec3(.20,.185,.17),n1(vec2(w.x/5.+w.y/9.,wp.y/30.))),smoothstep(.16,.24,sl+(fb(w/23.)-.5)*.1));
c=mix(c,vec3(.17,.145,.10)*(.7+.6*n),1.-smoothstep(8.,42.,d+30.*(n-.5)));}if(d<9.){
vec2 F=vec2(dot(wp.xz,flow),dot(wp.xz,vec2(-flow.y,flow.x)))/5.;
vec3 A=mix(vec3(.030,.058,.088),vec3(.062,.118,.158),fb(vec2(F.x/26.-tm*.35,F.y/6.)));A=mix(A,vec3(.075,.12,.13),smoothstep(-70.,0.,d)*.5);
A+=vec3(.26,.31,.35)*step(.86,n1(vec2(F.x/16.-tm*.55,F.y/1.5)))*step(.45,n1(F/40.));
A+=vec3(.24,.27,.28)*step(.5,n1(vec2(F.x/6.-tm*.8,F.y/3.)))*smoothstep(-11.,-3.,d)*.7;
c=mix(A,c,smoothstep(-2.,3.,d+5.*(n1(w/2.)-.5)));}diffuseColor.rgb=c*1.55;}`);
    });
    // One set of points, cut into squares of the index, so that only the squares in view are drawn.
    const all = g.index.array;
    const Q = 50;
    const parts = [];
    for (let j = 0; j < m.h - 1; j += Q) for (let i = 0; i < m.w - 1; i += Q) {
      const [w, h] = [Math.min(Q, m.w - 1 - i), Math.min(Q, m.h - 1 - j)];
      const ix = new Uint32Array(w * h * 6);
      for (let r = 0; r < h; r++) ix.set(all.subarray(((j + r) * (m.w - 1) + i) * 6, ((j + r) * (m.w - 1) + i + w) * 6), r * w * 6);
      const q = new T.BufferGeometry();
      for (const k of ["position", "normal"]) q.setAttribute(k, g.attributes[k]);
      q.setIndex(new T.BufferAttribute(ix, 1));
      // Without this, three.js measures all 700,000 shared points once for every square, the first time it is shown.
      q.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
      const o = new T.Mesh(q, mat);
      o.receiveShadow = true;
      o.castShadow = !cut;
      o.frustumCulled = false;
      scene.add(o);
      parts.push({ o, x0: m.west + i * m.cell, x1: m.west + (i + w + 1) * m.cell, y1: m.north - j * m.cell, y0: m.north - (j + h + 1) * m.cell });
    }
    return parts;
  };
  const grounds = [...ground(near, false), ...ground(far, true)];
  /** The box of the ground a view can show: raised land leans in from below, and shadows fall in from outside. */
  const cullGround = (B) => {
    for (const p of grounds) p.o.visible = p.x1 > B[0] && p.x0 < B[2] && p.y1 > B[1] && p.y0 < B[3];
  };

  const sun = new T.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 2;
  const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  scene.add(sun, sun.target, hemi);

  // ---------- things in numbers: one draw call per shape
  const GM = ramp([60, 60, 130, 130, 255, 255, 255, 255]);
  const toon = () => two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp([40, 40, 40, 130, 130, 255, 255, 255]) }));
  const many = (geo, mat, n) => {
    const o = new T.InstancedMesh(geo, mat, n);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.count = 0;
    scene.add(o);
    return o;
  };
  const woodMat = toon();
  const woods = [0, 1, 2, 3].map((k) => many(treeShape(k), woodMat, Math.ceil(trees.length / 12) + 4));
  const props = { canoe: many(boatShape(0.42), woodMat, 400), raft: many(raftShape(), woodMat, 200), tusk: many(tuskShape(), woodMat, 400) };
  const MAXB = 20000;
  const cube = new T.BoxGeometry(1, 1, 1);
  const uv = cube.attributes.uv;
  for (let i = 0; i < 24; i++) i >= 8 && i < 12 ? uv.setXY(i, uv.getX(i), 1 - uv.getY(i)) : uv.setXY(i, -1, -1);
  const rects = new T.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4);
  cube.setAttribute("rect", rects);
  const blockMat = two(new T.MeshToonMaterial({ gradientMap: GM, color: 0xffffff }), (q) => {
    q.uniforms.at = { value: atlas() };
    q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 rect;varying vec2 tuv;varying float top;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntop=step(0.,uv.x);tuv=rect.xy+uv*rect.zw;");
    q.fragmentShader = q.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D at;varying vec2 tuv;varying float top;")
      .replace("#include <map_fragment>", "vec3 mk=vec3(0.);if(top>.5){mk=texture2D(at,tuv).rgb;diffuseColor.rgb=mk;}")
      .replace("#include <color_fragment>", "if(top<.5){\n#include <color_fragment>\n}")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=mk*.16;");
  });
  const blocks = many(cube, blockMat, MAXB);
  blocks.setColorAt(0, new T.Color());

  const [Y, XA, ZA] = [new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1)];
  const [up, qa, qb, M, P, S, col] = [new T.Vector3(), new T.Quaternion(), new T.Quaternion(), new T.Matrix4(), new T.Vector3(), new T.Vector3(), new T.Color()];
  const turn = (o) => {
    if (o.up) qa.setFromUnitVectors(Y, up.set(...o.up));
    else qa.identity();
    qa.multiply(qb.setFromAxisAngle(Y, -o.h));
    if (o.pitch) qa.multiply(qb.setFromAxisAngle(ZA, o.pitch));
    if (o.roll) qa.multiply(qb.setFromAxisAngle(XA, o.roll));
    return qa;
  };

  // Trees lie in squares of 1 km; a picture draws only the squares it can show.
  const KM = 1000;
  let wood = new Map();
  let shown = "";
  /** Trees keep clear of where the scene's things stand and go. */
  function plant(clear: [number, number, number][]) {
    const raw = new Map();
    for (let i = 0; i < trees.length / 3; i++) {
      const [x, y, s] = [trees[3 * i], trees[3 * i + 1], trees[3 * i + 2]];
      if (clear.some((c) => (x - c[0]) ** 2 + (y - c[1]) ** 2 < c[2] ** 2)) continue;
      const key = `${Math.floor(x / KM)},${Math.floor(y / KM)}`;
      let L = raw.get(key);
      if (!L) raw.set(key, (L = { x: Math.floor(x / KM) * KM, y: Math.floor(y / KM) * KM, m: [[], [], [], []], c: [[], [], [], []] }));
      M.compose(P.set(x, height(x, y) - 2, -y), qa.setFromAxisAngle(Y, H(i, 7) * 6.28), S.setScalar(s * 40));
      L.m[i & 3].push(...M.elements);
      const c = 0.6 + 0.6 * H(i, 3);
      L.c[i & 3].push(c, c, c);
    }
    for (const L of raw.values()) [L.m, L.c] = [L.m.map((a) => new Float32Array(a)), L.c.map((a) => new Float32Array(a))];
    wood = raw;
    shown = "";
  }
  const cullTrees = (B) => {
    const L = [...wood.entries()].filter(([, q]) => q.x + KM > B[0] && q.x < B[2] && q.y + KM > B[1] && q.y < B[3]);
    const key = L.map((q) => q[0]).join(" ");
    if (key === shown) return;
    shown = key;
    woods.forEach((o, k) => {
      if (!o.instanceColor) o.setColorAt(0, col);
      let n = 0;
      for (const [, q] of L) {
        o.instanceMatrix.array.set(q.m[k], n * 16);
        o.instanceColor.array.set(q.c[k], n * 3);
        n += q.m[k].length / 16;
      }
      o.count = n;
      for (const a of [o.instanceMatrix, o.instanceColor]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
    });
  };

  // ---------- the passes
  const post = new T.ShaderMaterial({
    uniforms: { nz: { value: noise() }, C: { value: null }, N: { value: null }, D: { value: null }, px: { value: new T.Vector2() }, near: { value: 1 }, far: { value: 2 }, lw: { value: 1 }, mpp: { value: 1 }, lift: { value: 1 }, tint: { value: new T.Vector3(1, 1, 1) } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: POST_FS,
    depthTest: false,
    depthWrite: false,
  });
  const flat = new T.Scene();
  flat.add(new T.Mesh(new T.PlaneGeometry(2, 2), post));
  const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 10, 1);
  let rt = null;

  function draw(v: { x: number; y: number; width: number }, w: number, h: number, t: number, light, things: Thing[], list: Block[], o: { ss?: number; shadow?: number } = {}) {
    const ss = o.ss ?? 1;
    const [W, Hh] = [Math.round(w * ss), Math.round(h * ss)];
    if (!rt || rt.width !== W || rt.height !== Hh) {
      rt?.dispose();
      rt = new T.WebGLRenderTarget(W, Hh, { count: 2, type: T.HalfFloatType, depthTexture: new T.DepthTexture(W, Hh, T.FloatType), minFilter: T.LinearFilter });
      rt.textures[1].type = T.UnsignedByteType;
    }
    const sm = o.shadow ?? 3072;
    if (sun.shadow.mapSize.x !== sm) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(sm, sm);
    }
    R.info.reset();
    // Light: two rungs mixed, night over them.
    const [a, b, n] = [LIGHTS[light.rung], LIGHTS[light.next], LIGHTS.night];
    const m3 = (k) => a[k].map((q, i) => mix(mix(q, b[k][i], light.mix), n[k][i], light.night));
    const dir = up.set(...m3("dir")).normalize().clone();
    sun.color.setRGB(...m3("sun"));
    hemi.color.setRGB(...m3("sky"));
    hemi.groundColor.setRGB(...m3("earth"));
    post.uniforms.tint.value.set(...m3("tint"));
    post.uniforms.lift.value = mix(mix(a.lift, b.lift, light.mix), n.lift, light.night);
    U.tm.value = t;

    const tall = (v.width * h) / w;
    const y0 = height(v.x, v.y);
    const hh = tall / 2 / Math.sin(TILT);
    const B = [v.x - v.width / 2 - 300, v.y - hh - 500, v.x + v.width / 2 + 300, v.y + hh + 300];
    cullGround(B);
    cullTrees(B);
    // Shadows cover the view and a margin; the middle snaps to whole texels so that edges do not crawl.
    const r = Math.hypot(v.width / 2, hh) + 150;
    const st = (2 * r) / sm;
    const right = P.set(0, 1, 0).cross(dir).normalize().clone();
    const upv = dir.clone().cross(right);
    const c = new T.Vector3(v.x, y0, -v.y);
    const [cu, cv] = [c.dot(right), c.dot(upv)];
    c.addScaledVector(right, Math.round(cu / st) * st - cu).addScaledVector(upv, Math.round(cv / st) * st - cv);
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(dir, 6000);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1000, far: 11000 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = st * 1.5;
    R.shadowMap.needsUpdate = true;

    const n3 = { canoe: 0, raft: 0, tusk: 0 };
    for (const q of things) {
      M.compose(P.set(q.x, q.z, -q.y), turn(q), S.setScalar(q.s));
      props[q.kind].setMatrixAt(n3[q.kind], M);
      props[q.kind].setColorAt(n3[q.kind]++, col.setScalar(q.k ?? 1));
    }
    for (const k in props) {
      props[k].count = n3[k];
      props[k].instanceMatrix.needsUpdate = true;
      if (props[k].instanceColor) props[k].instanceColor.needsUpdate = true;
    }
    list.forEach((q, i) => {
      M.compose(P.set(q.x, q.z, -q.y), turn(q), S.set(q.L, q.H, q.W));
      blocks.setMatrixAt(i, M);
      blocks.setColorAt(i, col.set(SIDES[q.side].d).multiplyScalar(1.5));
      rects.array.set(q.rect, i * 4);
    });
    blocks.count = list.length;
    blocks.instanceMatrix.needsUpdate = true;
    blocks.instanceColor.needsUpdate = true;
    rects.needsUpdate = true;

    Object.assign(cam, { left: -v.width / 2, right: v.width / 2, top: tall / 2, bottom: -tall / 2, near: 100, far: 24000 });
    cam.position.set(v.x, y0 + Math.sin(TILT) * 12000, -v.y + Math.cos(TILT) * 12000);
    cam.lookAt(v.x, y0, -v.y);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    R.setSize(w, h, false);
    R.setRenderTarget(rt);
    R.render(scene, cam);
    const u = post.uniforms;
    u.C.value = rt.textures[0];
    u.N.value = rt.textures[1];
    u.D.value = rt.depthTexture;
    u.px.value.set(1 / W, 1 / Hh);
    u.near.value = cam.near;
    u.far.value = cam.far;
    u.lw.value = (1.15 * Hh) / 1080;
    u.mpp.value = v.width / W;
    R.setRenderTarget(null);
    R.render(flat, flatCam);
  }
  const pt = new T.Vector3();
  /** Stage metres (and a height over the ground) to picture pixels, for what is drawn over it. */
  const project = (x, y, z, w, h) => {
    pt.set(x, z, -y).project(cam);
    return [((pt.x + 1) / 2) * w, ((1 - pt.y) / 2) * h];
  };
  /** Picture pixels back to the ground: walk down the view until the land is met. */
  const pick = (px, py, w, h) => {
    const p = new T.Vector3((px / w) * 2 - 1, 1 - (py / h) * 2, -1).unproject(cam);
    const d = new T.Vector3(0, -Math.sin(TILT), -Math.cos(TILT));
    let s = 0;
    for (let k = 0; k < 40; k++) s += (p.y + d.y * s - height(p.x, -(p.z + d.z * s))) * 0.9;
    return [p.x, -(p.z + d.z * s)];
  };
  /** Wait until the picture is really done: read one pixel back. */
  const px1 = new Uint8Array(4);
  const finish = () => { const gl = R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); };
  return { canvas, R, scene, draw, project, pick, finish, height, shore, shoreWide, plant, trees: trees.length / 3 };
}
