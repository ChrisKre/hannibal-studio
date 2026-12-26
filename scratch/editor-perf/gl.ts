/**
 * The throw-away WebGL2 prototype of the editor's picture (rhone-uebergang): the painted sheets and tiles as textures,
 * rivers as capsules, light, night, moods and paper in one last pass; marks and words by today's code (frame.ts) on a
 * canvas above. It reads the same Scene, Moment and Painted as the film. Not here: realms, coast, path, snow, relief mood.
 */
import { momentOf, type Moment, type Scene, type View } from "../scene/model.ts";
import { type Assets, drawFrame } from "../web/frame.ts";
import { landIn, type LandTile, levelsFor, paintTile, tilesFor } from "../web/land.ts";
import { banksIn, drawPainted, type Painted, type Sheet, smoothLines } from "../web/painted.ts";
import { type GL, program, texture } from "./gl-kit.ts";
import { landPainter } from "./land-gpu.ts";
import { kept, moments, open, settle, stats } from "./pages.ts";

const smooth = (t: number) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

const QUAD = `#version 300 es
uniform vec4 rect; /* west north width height, metres */ uniform vec4 cam; /* x y halfwidth halfheight, metres */ out vec2 uv; out vec2 at;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); uv=q; at=vec2(rect.x+q.x*rect.z, rect.y-q.y*rect.w); gl_Position=vec4((at-cam.xy)/cam.zw,0,1); }`;
const SHEET = `#version 300 es
precision highp float; uniform sampler2D tex; uniform float alpha; uniform int multiply; uniform vec4 hole; uniform float inHole; in vec2 uv; in vec2 at; out vec4 o;
void main(){ float a=alpha; if(at.x>hole.x&&at.x<hole.z&&at.y>hole.y&&at.y<hole.w) a*=inHole; vec4 c=texture(tex,uv)*a; o=multiply==1?vec4(1.-c.a+c.rgb,1):c; }`;
/** One stretch of river as a capsule; the four strokes of painted.ts drawLines as distances from its axis. */
const CAPSULE = `#version 300 es
layout(location=0) in vec4 seg; layout(location=1) in vec3 more; uniform vec4 cam; uniform vec2 px; uniform float mpu,u,km2Min,bankedAlpha; out vec2 p; flat out vec2 b; flat out vec2 wk;
void main(){ float km=more.x; float w=max(.5,(.45+.42*log2(max(1.,km/km2Min)))*min(2.2,max(1.,sqrt(70./mpu)))*1.6*u); wk=vec2(w,mix(1.,bankedAlpha,more.z));
 vec2 A=(seg.xy-cam.xy)/cam.zw*px*.5, B=(seg.zw-cam.xy)/cam.zw*px*.5; vec2 d=B-A; float l=length(d); d=l>1e-4?d/l:vec2(1,0); vec2 n=vec2(-d.y,d.x); float r=w*.5+7.*u;
 vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); vec2 at=(q.x<0.?A:B)+d*q.x*r+n*q.y*r; p=at-A; b=B-A; gl_Position=vec4(at/px*2.,0,1); }`;
const CAPSULE_F = `#version 300 es
precision highp float; uniform float u; in vec2 p; flat in vec2 b; flat in vec2 wk; out vec4 o;
float dist(vec2 q){ return length(q-b*clamp(dot(q,b)/max(1e-6,dot(b,b)),0.,1.)); }
float cov(float d,float h){ return clamp(h-d+.5,0.,1.); }
void main(){ float w=wk.x,d=dist(p); float s=1.6*u; float bank=1.-smoothstep(-1.7*s,1.7*s,d-(w*.5+2.*u)); float sh=dist(p+vec2(.2,-.1)*w);
 o=vec4(bank,cov(d,w*.5),cov(d,w*.275),min(cov(d,w*.5),cov(sh,max(.6*u,w*.12)*.5)))*wk.y; }`;
const FULL = `#version 300 es
out vec2 uv; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=q; gl_Position=vec4(q*2.-1.,0,1); }`;
const RIVER = `#version 300 es
precision highp float; uniform sampler2D mask; uniform vec3 c0,c1,c2,c3; uniform int multiply; in vec2 uv; out vec4 o;
void main(){ vec4 m=texture(mask,uv); if(multiply==1){ float a=m.r*.55; o=vec4(1.-a+c0*a,1); } else { vec3 c=mix(mix(c1,c2,m.b/max(m.g,1e-3)),c3,m.a/max(m.g,1e-3)); o=vec4(c*m.g,m.g); } }`;
const LAST = `#version 300 es
precision highp float; uniform sampler2D a,b,paper,haze; uniform float mixed; uniform vec2 grades; uniform float night; uniform vec3 nightC; uniform vec2 px;
uniform float danger; uniform vec3 spot; uniform float t; in vec2 uv; out vec4 o;
vec3 mul(vec3 b,vec3 s,float k){ return mix(b,b*s,k); }
vec3 soft(vec3 b,vec3 s,float k){ vec3 d=mix(((16.*b-12.)*b+4.)*b,sqrt(b),step(.25,b)); return mix(b,mix(b-(1.-2.*s)*b*(1.-b),b+(2.*s-1.)*(d-b),step(.5,s)),k); }
vec3 scr(vec3 b,vec3 s,float k){ return mix(b,b+s-b*s,k); }
vec3 ovl(vec3 b,vec3 s,float k){ return mix(b,mix(2.*b*s,1.-2.*(1.-b)*(1.-s),step(.5,b)),k); }
vec4 ramp(float t,vec4 p,vec4 q,vec4 r,float m){ t=clamp(t,0.,1.); return t<m?mix(p,q,t/m):mix(q,r,(t-m)/(1.-m)); }
float cone(vec2 p,vec2 c0,float r0,vec2 c1,float r1){ vec2 cd=c1-c0,pd=p-c0; float rd=r1-r0; float A=dot(cd,cd)-rd*rd,B=dot(pd,cd)+r0*rd,C=dot(pd,pd)-r0*r0; return (B-sqrt(max(0.,B*B-A*C)))/A; }
vec3 grade(vec3 c,float k,vec2 p){ if(k<=0.) return c; vec2 d=vec2(px.x,px.y*.3); vec4 g;
 c=mul(c,vec3(255,222,176)/255.,.55*k);
 g=ramp(dot(p,d)/dot(d,d),vec4(255,176,64,.6*k*255.)/255.,vec4(255,170,90,.2*k*255.)/255.,vec4(110,60,110,.35*k*255.)/255.,.55); c=soft(c,g.rgb,g.a);
 float r=length(p-vec2(-.08,.22)*px)/(.95*px.x); g=ramp(r,vec4(255,214,140,.42*k*255.)/255.,vec4(255,190,110,.12*k*255.)/255.,vec4(255,190,110,0)/255.,.5); c=scr(c,g.rgb,g.a);
 vec4 h=texture(haze,p/px); c=scr(c,h.rgb,h.a*.16*k);
 float v=clamp(cone(p,vec2(.42,.48)*px,min(px.x,px.y)*.35,px*.5,length(px)*.62),0.,1.); return mul(c,mix(vec3(1),vec3(255.-150.*k,255.-185.*k,255.-190.*k)/255.,v),1.); }
vec3 at(sampler2D s,float blur){ vec3 c=texture(s,uv).rgb; return blur>.003?mix(c,.5*(textureLod(s,uv,1.8).rgb+textureLod(s,uv,3.).rgb),blur):c; }
float sm(float t){ t=clamp(t,0.,1.); return t*t*(3.-2.*t); }
void main(){ vec2 p=vec2(uv.x,1.-uv.y)*px; float bl=danger>.003?danger*sm((length(p-spot.xy)-spot.z)/(px.x*.18)):0.;
 vec3 c=grade(at(a,bl),grades.x,p); if(mixed>.003) c=mix(c,grade(at(b,bl),grades.y,p),mixed);
 if(night>.003){ c=mul(c,nightC,night); c=ovl(c,vec3(150,150,230)/255.,.35*night); }
 if(danger>.003){ c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),.42*danger); c=mul(c,vec3(255,233,218)/255.,danger); float r=length(p/px*2.-1.); c=mix(c,vec3(22,10,4)/255.,danger*clamp(.92*pow(max(0.,r*(1.+.03*sin(t*4.2))-.3),1.15),0.,1.)); }
 o=vec4(c*texture(paper,vec2(uv.x,1.-uv.y)).rgb,1); }`;

export class Preview {
  readonly gl: GL;
  private readonly tex = new Map<object, WebGLTexture>();
  private readonly pr;
  private readonly river;
  private readonly a;
  private readonly b;
  private readonly mask;
  uploads = 0;
  bytes = 0;
  readonly canvas: HTMLCanvasElement;
  private readonly assets: Assets;
  constructor(canvas: HTMLCanvasElement, assets: Assets) {
    [this.canvas, this.assets] = [canvas, assets];
    const gl = (this.gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" })!);
    this.pr = { sheet: program(gl, QUAD, SHEET), capsule: program(gl, CAPSULE, CAPSULE_F), river: program(gl, FULL, RIVER), last: program(gl, FULL, LAST) };
    const p = assets.painted!;
    const lines = smoothLines(assets.rivers);
    const data: number[] = [];
    lines.forEach((l, i) => { for (let j = 0; j + 1 < l.length; j++) data.push(l[j]![0], l[j]![1], l[j + 1]![0], l[j + 1]![1], (l[j]![2] + l[j + 1]![2]) / 2, 0, p.banks?.banked[i] ? 1 : 0); });
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    for (const [loc, n, off] of [[0, 4, 0], [1, 3, 16]] as const) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 28, off); gl.vertexAttribDivisor(loc, 1); }
    gl.bindVertexArray(null);
    this.river = { vao, n: data.length / 7 };
    const target = (mips: boolean) => {
      const t = texture(gl);
      const [w, h] = [canvas.width, canvas.height];
      gl.texStorage2D(gl.TEXTURE_2D, mips ? 5 : 1, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mips ? gl.LINEAR : gl.NEAREST);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f };
    };
    [this.a, this.b, this.mask] = [target(true), target(true), target(false)];
  }
  /** A picture on the card, uploaded once, with mips. */
  private on(c: HTMLCanvasElement | ImageBitmap): WebGLTexture {
    let t = this.tex.get(c);
    if (!t) {
      const gl = this.gl;
      t = texture(gl);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      this.tex.set(c, t);
      this.uploads++;
      this.bytes += (c.width * c.height * 16) / 3;
    }
    return t;
  }
  private bind(unit: number, t: WebGLTexture) { this.gl.activeTexture(this.gl.TEXTURE0 + unit); this.gl.bindTexture(this.gl.TEXTURE_2D, t); }

  /** ground, land, rivers, woods under one light, into a target. */
  private ground(into: { t: WebGLTexture; f: WebGLFramebuffer }, p: Painted, view: View, scale: number, blurred: boolean) {
    const { gl, pr, canvas } = this;
    const [W, H] = [canvas.width, canvas.height];
    const cam = [view.x, view.y, ((W / scale) * view.mpu) / 2, ((H / scale) * view.mpu) / 2] as const;
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.f);
    gl.viewport(0, 0, W, H);
    const [r, g, b] = rgb(p.theme.outside) as [number, number, number];
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    const S = pr.sheet;
    const draw = (sh: Pick<Sheet, "canvas" | "west" | "north" | "mpp">, alpha: number, multiply = false, hole?: [number, number, number, number], inHole = 1) => {
      if (alpha <= 0.003) return;
      const t = this.on(sh.canvas);
      gl.useProgram(S.id);
      this.bind(0, t);
      gl.uniform1i(S.u("tex"), 0);
      gl.uniform4f(S.u("rect"), sh.west, sh.north, sh.canvas.width * sh.mpp, sh.canvas.height * sh.mpp);
      gl.uniform4f(S.u("cam"), ...cam);
      gl.uniform1f(S.u("alpha"), alpha);
      gl.uniform1i(S.u("multiply"), multiply ? 1 : 0);
      gl.uniform4f(S.u("hole"), ...(hole ?? ([1, 1, 0, 0] as const)));
      gl.uniform1f(S.u("inHole"), inHole);
      if (multiply) gl.blendFunc(gl.ZERO, gl.SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const near = p.nearGround ? smooth((40 - view.mpu) / 15) : 0;
    draw(p.wideGround, 1);
    if (p.nearGround) draw(p.nearGround, near);
    const lin = p.theme.land && p.landSource ? landIn(p.theme.land, view.mpu) : { land: 0, woods: 0 };
    const lv = levelsFor(view.mpu, scale);
    const tiles = (f: number, mpp: number) => (lin.land > 0.003 && f > 0.003 ? tilesFor(p.landSource!, p.theme, p.landTiles, view, W, H, scale, mpp, p.tilePainter) : []);
    const [fine, coarse] = [tiles(1, lv.fine), tiles(lv.f, lv.coarse)];
    const tile = (t: LandTile, c: LandTile["land"], alpha: number) => draw({ canvas: c, west: t.west, north: t.north, mpp: t.mpp }, alpha);
    for (const k of ["land", "hatch"] as const) { for (const t of fine) tile(t, t[k], lin.land * (1 - lv.f)); for (const t of coarse) tile(t, t[k], lin.land * lv.f); }
    // Rivers: every stretch into a mask of its own (the most of each stroke), then laid on the ground.
    const k = p.banks ? banksIn(view.mpu) : 0;
    const C = pr.capsule;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mask.f);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(C.id);
    gl.blendEquation(gl.MAX);
    gl.uniform4f(C.u("cam"), ...cam);
    gl.uniform2f(C.u("px"), W, H);
    for (const [n, v] of [["mpu", view.mpu], ["u", scale], ["km2Min", this.assets.rivers.km2Min], ["bankedAlpha", 1 - k]] as const) gl.uniform1f(C.u(n), v);
    gl.bindVertexArray(this.river.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.river.n);
    gl.bindVertexArray(null);
    gl.blendEquation(gl.FUNC_ADD);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.f);
    const R = pr.river;
    gl.useProgram(R.id);
    this.bind(0, this.mask.t);
    gl.uniform1i(R.u("mask"), 0);
    p.theme.river.forEach((c, i) => gl.uniform3f(R.u(`c${i}`), ...(rgb(c) as [number, number, number])));
    for (const m of [1, 0]) { gl.uniform1i(R.u("multiply"), m); if (m) gl.blendFunc(gl.ZERO, gl.SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (p.banks) { draw(p.banks.bank, k, true); draw(p.banks.water, k); }
    const fw = lin.land * lin.woods;
    if (fw < 0.997) {
      const n = p.nearWoods;
      if (n) { const [ew, eh] = [n.canvas.width * n.mpp, n.canvas.height * n.mpp]; draw(p.wideWoods, 1 - fw, false, [n.west + 0.06 * ew, n.north - 0.94 * eh, n.west + 0.94 * ew, n.north - 0.06 * eh], 1 - near); draw(n, near * (1 - fw)); }
      else draw(p.wideWoods, 1 - fw);
    }
    if (fw > 0.003) for (const t of fine) tile(t, t.woods, fw >= 0.997 ? 1 : fw);
    if (blurred) { this.bind(0, into.t); gl.generateMipmap(gl.TEXTURE_2D); }
  }

  draw(m: Moment, scale: number, view: View = m.view) {
    const { gl, assets, pr, canvas } = this;
    const pick = (r: string) => assets.paintings?.[r] ?? assets.painted!;
    const [p, q] = [pick(m.light.rung), pick(m.light.next)];
    const mixed = m.light.mix > 0.003 && m.light.next !== m.light.rung ? m.light.mix : 0;
    const danger = m.moods.find((k) => k.mood === "danger");
    const blurred = (danger?.strength ?? 0) > 0.003;
    this.ground(this.a, p, view, scale, blurred);
    if (mixed) this.ground(this.b, q, view, scale, blurred);
    const night = m.moods.filter((k) => k.mood === "night").reduce((k, x) => Math.max(k, x.strength), 0);
    const L = pr.last;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    gl.useProgram(L.id);
    const [W, H] = [canvas.width, canvas.height];
    const paper = p.paper.get(`${W}x${H}`);
    if (!paper) throw new Error("draw one frame of today's first: it makes the paper");
    [this.a.t, this.b.t, this.on(paper), this.on(p.haze)].forEach((t, i) => this.bind(i, t));
    ["a", "b", "paper", "haze"].forEach((n, i) => gl.uniform1i(L.u(n), i));
    gl.uniform1f(L.u("mixed"), mixed);
    const grade = (x: Painted) => x.theme.lights[x.rung].grade * (1 - 0.8 * night);
    gl.uniform2f(L.u("grades"), grade(p), grade(q));
    gl.uniform1f(L.u("night"), night);
    gl.uniform3f(L.u("nightC"), ...(rgb(p.theme.night) as [number, number, number]));
    gl.uniform2f(L.u("px"), W, H);
    gl.uniform1f(L.u("danger"), danger?.strength ?? 0);
    if (danger) gl.uniform3f(L.u("spot"), ((danger.x - view.x) / view.mpu) * scale + W / 2, ((view.y - danger.y) / view.mpu) * scale + H / 2, (danger.radius / view.mpu) * scale || W * 0.15);
    gl.uniform1f(L.u("t"), m.t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private readonly one = new Uint8Array(4);
  finish() { this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this.one); }
}

const say = (s: string) => fetch("/say", { method: "POST", body: s });
const next = () => new Promise<number>((r) => requestAnimationFrame(r));
const canvasOf = (w: number, h: number) => { const c = document.createElement("canvas"); [c.width, c.height] = [w, h]; return c; };
export const save = async (c: HTMLCanvasElement, name: string) => fetch(`/out/${name}`, { method: "POST", body: await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png")) });

/** Colour difference (CIE76, 0 to about 100; under 2 is hard to see) between two pictures, all pixels. */
export function difference(a: HTMLCanvasElement, b: HTMLCanvasElement) {
  const data = (c: HTMLCanvasElement) => { const k = canvasOf(c.width, c.height); const g = k.getContext("2d", { willReadFrequently: true })!; g.drawImage(c, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const [x, y] = [data(a), data(b)];
  const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const lab = (d: Uint8ClampedArray, i: number) => { const [r, g, bl] = [lin[d[i]!]!, lin[d[i + 1]!]!, lin[d[i + 2]!]!]; const [X, Y, Z] = [f((0.4124 * r + 0.3576 * g + 0.1805 * bl) / 0.95047), f(0.2126 * r + 0.7152 * g + 0.0722 * bl), f((0.0193 * r + 0.1192 * g + 0.9505 * bl) / 1.08883)]; return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)] as const; };
  const bins = new Uint32Array(2001);
  let [sum, same] = [0, 0];
  const n = x.length / 4;
  for (let i = 0; i < x.length; i += 4) {
    if (x[i] === y[i] && x[i + 1] === y[i + 1] && x[i + 2] === y[i + 2]) { same++; bins[0]!++; continue; }
    const [p, q] = [lab(x, i), lab(y, i)];
    const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    sum += d;
    bins[Math.min(2000, Math.round(d * 20))]!++;
  }
  const at = (k: number) => { let c = 0; for (let i = 0; i < bins.length; i++) if ((c += bins[i]!) >= k * n) return i / 20; return 100; };
  let over5 = 0;
  for (let i = 101; i < bins.length; i++) over5 += bins[i]!;
  return { same: Math.round((1000 * same) / n) / 10, mean: Math.round((100 * sum) / n) / 100, p95: at(0.95), p99: at(0.99), over5_percent: Math.round((1000 * over5) / n) / 10 };
}

export async function main() {
  const x = await open();
  const { assets, scene, scale, canvas, ctx } = x;
  const [W, H] = [canvas.width, canvas.height];
  const software = new URLSearchParams(location.search).has("software");
  const times = moments(x);
  const keep = kept(x);
  const [lightChange, dangerAt] = ["light", "danger"].map((n) => keep.find((k) => k.n === n)?.t ?? -1);
  const all = [...times, ...[lightChange!, dangerAt!].filter((t) => t > 0)];
  await settle(x, all);
  drawFrame(ctx, assets, scene, momentOf(scene, 1), scale);
  for (const p of Object.values(assets.paintings!)) drawPainted(ctx, p!, assets, scene, momentOf(scene, 1), scale);
  const t0 = performance.now();
  const g = canvasOf(W, H);
  g.style.cssText = "width:100vw;position:absolute;left:0;top:0";
  const top = canvasOf(W, H);
  top.style.cssText = g.style.cssText;
  document.body.append(g, top);
  const pre = new Preview(g, assets);
  const { drawFrame: marks } = (await import("/web/overlay.ts" as string)) as { drawFrame: typeof drawFrame };
  const over = top.getContext("2d")!;
  for (const t of all) pre.draw(momentOf(scene, t), scale);
  pre.finish();
  const upload = performance.now() - t0;
  const both = (t: number, view?: View) => { const m = momentOf(scene, t); pre.draw(m, scale, view ?? m.view); marks(over, assets, scene, m, scale, view); };
  const rows = [];
  for (const t of all) {
    const m = momentOf(scene, t);
    const [cpu, gpu]: [number[], number[]] = [[], []];
    for (let i = 0; i < (software ? 3 : 20); i++) { await next(); pre.finish(); const a = performance.now(); pre.draw(m, scale); cpu.push(performance.now() - a); pre.finish(); gpu.push(performance.now() - a); }
    marks(over, assets, scene, m, scale);
    const om: number[] = [];
    for (let i = 0; i < 10; i++) { const a = performance.now(); marks(over, assets, scene, m, scale); om.push(performance.now() - a); await next(); }
    // The two canvases as one picture, against today's drawing.
    drawFrame(ctx, assets, scene, m, scale);
    const joined = canvasOf(W, H);
    const j = joined.getContext("2d")!;
    j.drawImage(g, 0, 0);
    j.drawImage(top, 0, 0);
    const n = times.indexOf(t) < 0 ? (t === lightChange ? "light" : "danger") : String(times.indexOf(t));
    const tail = `${new URLSearchParams(location.search).get("scene")}-${W}x${H}-${n}.png`;
    if (keep.some((k) => k.n === n)) await Promise.all([save(joined, `gl-${tail}`), save(canvas, `canvas2d-${tail}`)]);
    const raw = new Uint8Array(W * H * 4);
    pre.gl.readPixels(0, 0, W, H, pre.gl.RGBA, pre.gl.UNSIGNED_BYTE, raw);
    const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", raw))].slice(0, 6).map((q) => q.toString(16).padStart(2, "0")).join("");
    const row = { n, sha, t: Math.round(t * 10) / 10, beat: m.beat.id, mix: Math.round(m.light.mix * 100) / 100, js_ms: stats(cpu).median, all_ms: stats(gpu).median, p95_ms: stats(gpu).p95, overlay_js_ms: stats(om).median, against_canvas2d: difference(canvas, joined) };
    rows.push(row);
    await say(JSON.stringify(row));
  }
  // Frames as they come: played, then panned and zoomed by the free camera.
  const run = async (f: (s: number) => void, ms: number) => { const gaps: number[] = []; let last = await next(); const s = last; while (last - s < ms) { f((last - s) / 1000); const now = await next(); gaps.push(now - last); last = now; } return stats(gaps); };
  const pace: Record<string, unknown> = {};
  for (const [i, t] of all.entries()) pace[`play from ${Math.round(t)}`] = await run((s) => both(Math.min(scene.seconds, t + s)), 700);
  const v0 = momentOf(scene, times[6]!).view;
  pace["pan and zoom"] = await run((s) => both(times[6]!, { x: v0.x + 1500 * Math.sin(s * 2), y: v0.y + 900 * Math.sin(s * 3), mpu: v0.mpu * (1 + 0.4 * Math.sin(s * 1.5)) }), 4000);
  // The land's tiles made by the card, against the page's own painter.
  const src = assets.painted!.landSource!;
  const c = canvasOf(8, 8);
  const lg = c.getContext("webgl2")!;
  const paint = landPainter(lg, src, assets.painted!.theme);
  const v = momentOf(scene, times[5]!).view;
  const tiles = [];
  for (const mpp of [2, 4, 8, 16]) {
    const [tx, ty] = [Math.floor(v.x / (512 * mpp)), Math.floor(v.y / (512 * mpp))];
    const [ms, buf]: [number[], Uint8Array] = [[], new Uint8Array(512 * 512 * 4)];
    for (let i = 0; i < (software ? 1 : 12); i++) { const a = performance.now(); const o = paint(tx + i, ty, mpp); lg.readPixels(0, 0, 1, 1, lg.RGBA, lg.UNSIGNED_BYTE, new Uint8Array(4)); ms.push(performance.now() - a); lg.deleteTexture(o.land); lg.deleteTexture(o.hatch); }
    paint(tx, ty, mpp);
    lg.readBuffer(lg.COLOR_ATTACHMENT0);
    lg.readPixels(0, 0, 512, 512, lg.RGBA, lg.UNSIGNED_BYTE, buf);
    const a = performance.now();
    const own = paintTile(src, assets.painted!.theme, tx, ty, mpp);
    const js = performance.now() - a;
    const want = (own.land as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, 512, 512).data;
    let [d, most, bad] = [0, 0, 0];
    for (let i = 0; i < 512 * 512; i++) { const al = want[4 * i + 3]! / 255; let e = 0; for (let ch = 0; ch < 3; ch++) e = Math.max(e, Math.abs(want[4 * i + ch]! * al - buf[4 * i + ch]!)); d += e; most = Math.max(most, e); if (e > 4) bad++; }
    tiles.push({ mpp, gpu_ms: stats(ms).median, js_ms: Math.round(js), mean_step: Math.round((100 * d) / 512 / 512) / 100, most: Math.round(most), over_4_percent: Math.round((1000 * bad) / 512 / 512) / 10 });
  }
  await say(JSON.stringify(tiles));
  await fetch("/result", { method: "POST", body: JSON.stringify({ upload_ms: Math.round(upload), textures: pre.uploads, texture_mb: Math.round(pre.bytes / 1e6), rows, pace, tiles }) });
}
