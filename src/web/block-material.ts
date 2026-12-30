/**
 * What every part of the block picture draws with: the noise sheet, the soft light on things, one way to write colour and
 * normal for the ink, and one way to draw many of a shape. Who changes this file changes the ground, the woods, the effects
 * and the blocks at once.
 */
import * as T from "three";
import style from "../../data/block-style.json" with { type: "json" };
import { H } from "../scene/blocks.ts";

export const clamp = (u: number) => Math.max(0, Math.min(1, u));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;

// ---------- noise, worked out once into a sheet that repeats every 64 steps; per pixel it took most of a picture's time
export const NOISE = `uniform sampler2D nz;float n1(vec2 p){return texture2D(nz,p/64.).g;}float fb(vec2 p){return texture2D(nz,p/64.).r;}`;
export function noiseSheet(): T.DataTexture {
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

/**
 * The air between the sun and the land, one set of values for every material: the shade of clouds that drift over the land, the
 * light in the middle of the picture, and lying snow. The light sets them before each picture (block-light.ts).
 */
export const AIR = {
  airN: { value: null as T.Texture | null }, airM: { value: new T.Matrix4() },
  /** Metres of one cloud and of the next larger one, how far between the two, how far the clouds have drifted. */
  airP: { value: new T.Vector4(1, 2, 0, 0) },
  /** The picture's size in pixels; how much of the light stays in the middle; how closed the sky is. */
  airF: { value: new T.Vector4(1, 1, 1, 0) },
  /** What is left of the sun and of the sky in the shade. */
  airS: { value: new T.Vector4(0.2, 0.4, 0.5, 0.7) },
  /** Lying snow. */
  airW: { value: 0 },
};
const { shade: SHADE, middle: MIDDLE } = style.air;
const AIR_GLSL = `uniform sampler2D airN;uniform mat4 airM;uniform vec4 airP,airF,airS;uniform float airW;
float airFb(vec2 p){return texture2D(airN,p/64.).r;}
float airClouds(vec2 w){vec2 d=vec2(airP.w,-.35*airP.w)+vec2(1.32,.45);float c=mix(airFb(w/airP.x+d),airFb(w/airP.y+d),airP.z);
return smoothstep(${SHADE.edge.map((v) => v.toFixed(4)).join()},c);}
float airLit(vec3 w){vec2 r=(gl_FragCoord.xy/airF.xy-vec2(.5))*vec2(${MIDDLE.stretch.map((v) => v.toFixed(4)).join()});
return max(airClouds(w.xz),airF.z*(1.-smoothstep(${MIDDLE.reach.map((v) => v.toFixed(4)).join()},length(r))))*(1.-airF.w);}
/** Snow lies on what looks up, in drifts first. */
float airSnow(vec2 w,float up,float unit){float n=airFb(w/(23.*unit))*.6+airFb(w/(5.*unit)+7.)*.4;return smoothstep(-.03,.07,mix(.22,.74,airW)-n)*smoothstep(.35,.75,up)*step(.001,airW);}`;
/** The sun only where the clouds let it through; lamps shine in the shade too. */
const LIGHTS_FRAGMENT = T.ShaderChunk.lights_fragment_begin
  .replace("vec3 geometryPosition = - vViewPosition;", "vec3 geometryPosition = - vViewPosition;\nfloat airUp = airLit((airM * vec4(geometryPosition, 1.)).xyz);")
  .replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color *= mix(airS.x, 1., airUp);")
  .replace(/#endif\s*#if defined\( RE_IndirectSpecular \)/, "irradiance *= mix(airS.yzw, vec3(1.), airUp);\n#endif\n#if defined( RE_IndirectSpecular )");

export type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };
/** Every material writes its colour and its normal in one pass: the ink needs both, and drawing twice costs twice. `inked`: false for what has edges of its own. `thing`: what stands on the land and stays itself where the land turns into a page (block-pale.ts). */
export const two = <M extends T.Material>(m: M, more?: (q: Shader) => void, inked = true, thing = false): M => {
  m.onBeforeCompile = (q: Shader) => {
    const lit = !(m instanceof T.MeshBasicMaterial);
    if (lit) Object.assign(q.uniforms, AIR);
    q.fragmentShader = q.fragmentShader
      .replace("#include <common>", `layout(location = 1) out highp vec4 outN;\n#include <common>${lit ? `\n${AIR_GLSL}` : ""}`)
      // What has no ink wears its side's colour, and a yellow sun would turn blue grey: it stands in whiter light.
      .replace("#include <lights_fragment_begin>", inked ? LIGHTS_FRAGMENT : LIGHTS_FRAGMENT.replace("mix(airS.x, 1., airUp);", "mix(airS.x, 1., airUp);\ndirectLight.color = mix(directLight.color, vec3(.62, .70, .80) * dot(directLight.color, vec3(.3, .59, .11)) * 1.1, .75);"))
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>\noutN = vec4(${m instanceof T.MeshBasicMaterial ? ".5,.5,1." : "normalize(normal) * .5 + .5"}, ${inked ? (thing ? ".9" : "1.") : ".5"});`);
    more?.(q);
  };
  // three.js tells programs apart by the text of onBeforeCompile alone, which is the same for every material here: without
  // a key of its own, what has no ink got the program of what has.
  m.customProgramCacheKey = () => `${inked} ${thing} ${more ?? ""}`;
  return m;
};
/** A number of data/block-style.json as GLSL. */
export const F = (v: number) => v.toFixed(4);
export const FINISH = style.finish;
/** Soft light on things: 64 shades from the darkest up, in place of a few hard steps. */
export const shade = (() => {
  const { darkest, curve } = FINISH.shade;
  const n = 64;
  const a = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = 255 * (darkest + (1 - darkest) * (i / (n - 1)) ** curve);
    a.set([v, v, v, 255], i * 4);
  }
  const t = new T.DataTexture(a, n, 1);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
})();

/**
 * What comes or goes is seen a little at a time, in its place and at its own size: of a thing that is half there every
 * second pixel is drawn, evenly spread, and the finer picture they are taken from makes one even veil of them.
 */
/** 1 while what is not really there is drawn (block-pale.ts): then how much of a thing is seen goes into its picture as a share, not as a grain. */
export const PALE = { paleOn: { value: 0 } };
export const fades = (q: Shader) => {
  Object.assign(q.uniforms, PALE);
  q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute float there;varying float seen;").replace("#include <begin_vertex>", "#include <begin_vertex>\nseen=there;");
  q.fragmentShader = q.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float seen;uniform float paleOn;float half2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}")
    .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(paleOn<.5&&seen<.999&&half2(.5*gl_FragCoord.xy)*.25+half2(gl_FragCoord.xy)+.03125>=seen)discard;")
    .replace(/outN = vec4\(.*\);/, (s) => `${s}\nif(paleOn>.5)outN.a=seen;`);
};

/** So many of one shape, none shown yet. `fading`: each has a share of itself to be seen (`fades`), its shadow too. */
export function many(scene: T.Scene, geo: T.BufferGeometry, mat: T.Material, n: number, fading = false): T.InstancedMesh {
  const o = new T.InstancedMesh(geo, mat, n);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  o.count = 0;
  // three.js sorts what it draws by this sphere and reckons it once, from the things in the first picture. A fixed one
  // keeps the order, and with it the pixels where two trees meet, the same whatever was drawn before.
  o.boundingSphere = new T.Sphere();
  if (fading) {
    geo.setAttribute("there", new T.InstancedBufferAttribute(new Float32Array(n).fill(1), 1));
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    depth.onBeforeCompile = fades;
    o.customDepthMaterial = depth;
  }
  scene.add(o);
  return o;
}
