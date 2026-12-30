/**
 * The last passes over a drawn block picture: the hollows, the ink and the grade. Numbers under `finish` in
 * data/block-style.json.
 */
import * as T from "three";
import type { Troops } from "../scene/model.ts";
import type { Hour } from "./block-light.ts";
import { F, FINISH, NOISE } from "./block-material.ts";
import { DIR } from "./target.ts";

// ---------- hollows, ink and the grade, over the finished picture
// A pixel's place comes from its whole number, never from a value the card interpolates: a card may round that differently
// from one run to the next, and whatever multiplies it (a grain) or sits on the edge between two pixels then changes.
// For the same reason both passes read whole pixels (texelFetch) and blend them themselves: places are counted in pixels of
// the finer picture, `q`, and a card's own smoothing tips a blend by a step now and then.
const DEPTH = `uniform highp sampler2D D;uniform vec2 size;uniform float near,far,lw,mpp;
ivec2 at(vec2 q){return ivec2(clamp(floor(q),vec2(0.),size-1.));}
float z(vec2 q){return near+texelFetch(D,at(q),0).r*(far-near);}`;
/**
 * Hollows and corners, at half size: how much of the land around rises above a place, in four rings. The turn of the rings
 * repeats every 4 x 4 pixels, so that the mean over 4 x 4 in POST_FS leaves no pattern.
 */
const HOLLOW_FS = `${DEPTH}
void main(){vec2 q=gl_FragCoord.xy*2.-.5,f=floor(mod(gl_FragCoord.xy,4.));float turn=(mod(f.x+f.y*4.,16.)+.5)/16.,d=z(q),oc=0.;vec4 R4=vec4(${FINISH.hollows.sizes.map(F)})*lw;
for(int k=0;k<4;k++){float R=k==0?R4.x:k==1?R4.y:k==2?R4.z:R4.w,s=0.;for(int i=0;i<4;i++){float an=(float(i)+turn+float(k)*.25)*.7854;vec2 g=vec2(cos(an),sin(an))*R;
s+=clamp((d-.5*(z(q+g)+z(q-g)))/(R*mpp)*1.5-.07,-.25,1.);}oc+=max(0.,s/4.);}
gl_FragColor=vec4(clamp(oc*${F(FINISH.hollows.strength)},0.,${F(FINISH.hollows.most)}));}`;
/** The last pass. The ink reaches whole pixels: depth is not smoothed between pixels, and an uneven reach drew dots on slopes. */
const WORLD = `uniform mat4 inv;uniform sampler2D gt;uniform vec4 gb;uniform float tm;
vec3 place(vec2 q){vec4 p=inv*vec4(q/size*2.-1.,(z(q)-near)/(far-near)*2.-1.,1.);return p.xyz/p.w;}
float shoreAt(vec2 w){return (texture2D(gt,(w-gb.xy)/gb.zw).r-128./255.)*1020.;}`;
const HEAD = `float d=z(q),a=z(q+vec2(e.x,0.)),b=z(q-vec2(e.x,0.)),c=z(q+vec2(0.,e.y)),f=z(q-vec2(0.,e.y));
float dd=(abs(a+b-2.*d)+abs(c+f-2.*d))/mpp;float E=smoothstep(2.2,6.,dd/w);
float dn=max(length(nn(q+vec2(e.x,0.))-nn(q-vec2(e.x,0.))),length(nn(q+vec2(0.,e.y))-nn(q-vec2(0.,e.y))));E=max(E,smoothstep(.75,1.15,dn)*.9);
float own=min(ink(q),min(min(ink(q+vec2(e.x,0.)),ink(q-vec2(e.x,0.))),min(ink(q+vec2(0.,e.y)),ink(q-vec2(0.,e.y)))));if(own<.75)E=0.;
float oc=0.,ow=1e-4;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 u=q+(vec2(float(i),float(j))-1.5)*2.;float k=1./(1.+max(0.,abs(z(u)-d)/(mpp*lw)-9.));oc+=k*texelFetch(A,at(u)/2,0).r;ow+=k;}oc=oc/ow*smoothstep(.04,.45,ink(q));`;
/** How each target grades: q the pixel, v its place 0 to 1, E the ink, oc the hollows, W the place on the ground. */
const GRADES = [``,
`vec3 o=soft(C,q);float cl=smoothstep(.40,.66,fb(W.xz/2300.+vec2(.37-tm*.002,1.9)));o*=mix(vec3(.62,.68,.80),vec3(1.06),cl);
o*=mix(vec3(1.),vec3(.17,.19,.27),oc);o=mix(o,vec3(.016,.012,.018),E*.42);
o*=1.18;o=o*(1.+o*.16)/(1.+o*.62);o=pow(clamp(o,0.,1.),vec3(1./2.2));float L=dot(o,vec3(.3,.59,.11));o=mix(vec3(L),o,1.10);
o=mix(o*vec3(.93,.98,1.07),o*vec3(1.04,1.0,.93),smoothstep(.10,.6,L));o=mix(o,o*o*(3.-2.*o),.50);
vec2 r=(v-.5)*vec2(1.2,1.05);o*=1.-.30*smoothstep(.35,.9,length(r));return o;`,
`vec3 o=soft(C,q);float cl=smoothstep(.44,.60,fb(W.xz/2600.+vec2(FOCUS)));vec2 r=(v-vec2(.52,.50))*vec2(1.25,1.15);cl=max(cl,1.-smoothstep(.20,.52,length(r)));
o*=mix(vec3(.23,.32,.50),vec3(1.16,1.09,1.02),cl);
o*=mix(vec3(1.),vec3(.12,.14,.24),oc);o=mix(o,vec3(.010,.008,.016),E*.42);
float sd=shoreAt(W.xz),mist=(1.-smoothstep(-40.,330.,sd))*smoothstep(.42,.72,fb(W.xz/760.+vec2(tm*.004,.7))+.22*(fb(W.xz/170.+4.)-.5));
o=mix(o,mix(vec3(.17,.20,.27),vec3(.62,.44,.27),cl),mist*.26*(1.-.65*(1.-smoothstep(.10,.36,length(r)))));
o*=1.12;o=o*(1.+o*.10)/(1.+o*.66);o=pow(clamp(o,0.,1.),vec3(1./2.2));float L=dot(o,vec3(.3,.59,.11));o=mix(vec3(L),o,1.02);
o=mix(o*vec3(.80,.95,1.20),o*vec3(1.05,1.0,.90),smoothstep(.10,.52,L));o=mix(o,o*o*(3.-2.*o),.62);
o*=1.-.50*smoothstep(.34,.92,length((v-.5)*vec2(1.25,1.1)));return o;`,
`vec2 wob=(vec2(n1(q/(9.*lw)),n1(q/(9.*lw)+30.))-.5)*2.6*lw;vec3 o=mix(soft(C,q),soft(C,q+wob),step(.75,ink(q)));vec2 pp=q/lw;
vec3 lit=pow(clamp(o*.72,0.,1.),vec3(1./2.2));float L=dot(lit,vec3(.3,.59,.11));
float g=fb(pp/38.)*.6+fb(pp/11.+9.)*.4;float St=5.,x=(L+.10*(g-.5))*St,fl=floor(x),fr=x-fl;float LQ=(fl+smoothstep(.30,.70,fr))/St;
vec3 hue=lit/max(L,.03);float cov=smoothstep(.05,.45,ink(q)),Lo=mix(L,LQ,.80*cov);vec3 pg=hue*Lo;pg=mix(vec3(dot(pg,vec3(.3,.59,.11))),pg,1.22);
pg*=1.-.16*cov*(1.-abs(fr*2.-1.));pg*=.90+.22*g;pg*=mix(vec3(1.),vec3(.44,.38,.36),oc*.9);
float fib=n1(pp*vec2(.9,.22))*.5+n1(pp*vec2(.2,.8)+7.)*.5,blot=fb(pp/150.+2.);vec3 skin=vec3(.93,.845,.665)*(.90+.12*fib+.13*(blot-.5));
vec3 co=1.-(1.-clamp(pg*1.22,0.,1.))*.93;co*=mix(vec3(1.),skin,.80);
co=mix(co,vec3(.13,.075,.04),clamp(E*1.05,0.,1.)*.88);
vec2 b2=min(v,1.-v)*vec2(size.x/size.y,1.);float ed=min(b2.x,b2.y);co*=mix(vec3(.74,.62,.47),vec3(1.),smoothstep(0.,.13,ed+.05*(blot-.5)));
return clamp(co,0.,1.);`];
const FINISH_NEW = `vec3 finish(vec2 q){vec2 v=q/size;float w=max(1.,floor(lw*INKW*(.7+.75*n1(q/(46.*lw)))+.5));vec2 e=vec2(w);${HEAD}vec3 W=place(q);${GRADES[DIR]}}`.replace("INKW", DIR === 3 ? "1.05" : F(FINISH.ink.width)).replace("FOCUS", "1.32,.45");
const POST_FS = `uniform sampler2D C,N,A;uniform float lift;uniform vec2 ss;uniform int sub;uniform vec3 tint;${DEPTH}
${NOISE}
vec3 soft(sampler2D S,vec2 q){vec2 i=floor(q-.5),f=q-.5-i;i+=.5;
return mix(mix(texelFetch(S,at(i),0).xyz,texelFetch(S,at(i+vec2(1.,0.)),0).xyz,f.x),mix(texelFetch(S,at(i+vec2(0.,1.)),0).xyz,texelFetch(S,at(i+1.),0).xyz,f.x),f.y);}
vec3 nn(vec2 q){return soft(N,q)*2.-1.;}
float ink(vec2 q){return texelFetch(N,at(q),0).a;}
float grit(uvec2 p){uint h=p.x*1597334677u^p.y*3812015801u;h=(h^(h>>15u))*2246822519u;h^=h>>13u;return float(h&65535u)/65535.;}
${DIR ? WORLD + FINISH_NEW : `vec3 finish(vec2 q){vec2 v=q/size;float w=max(1.,floor(lw*${F(FINISH.ink.width)}*(.7+.75*n1(q/(46.*lw)))+.5));vec2 e=vec2(w);
float d=z(q),a=z(q+vec2(e.x,0.)),b=z(q-vec2(e.x,0.)),c=z(q+vec2(0.,e.y)),f=z(q-vec2(0.,e.y));
float dd=(abs(a+b-2.*d)+abs(c+f-2.*d))/mpp;float E=smoothstep(2.2,6.,dd/w);
float dn=max(length(nn(q+vec2(e.x,0.))-nn(q-vec2(e.x,0.))),length(nn(q+vec2(0.,e.y))-nn(q-vec2(0.,e.y))));E=max(E,smoothstep(.75,1.15,dn)*.9);
float own=min(ink(q),min(min(ink(q+vec2(e.x,0.)),ink(q-vec2(e.x,0.))),min(ink(q+vec2(0.,e.y)),ink(q-vec2(0.,e.y)))));if(own>.25&&own<.75)E=0.;
float oc=0.,ow=1e-4;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 u=q+(vec2(float(i),float(j))-1.5)*2.;float k=1./(1.+max(0.,abs(z(u)-d)/(mpp*lw)-9.));oc+=k*texelFetch(A,at(u)/2,0).r;ow+=k;}
vec3 o=soft(C,q)*tint*lift*mix(vec3(1.),vec3(${FINISH.hollows.colour.map(F)}),oc/ow);
o=mix(o,vec3(.016,.012,.022),E*${F(FINISH.ink.strength)});o=pow(clamp(o,0.,1.),vec3(1./2.2));
float L=dot(o,vec3(.3,.59,.11));o=mix(vec3(L),o,.84);o=mix(o*vec3(.84,.94,1.12),o*vec3(1.1,1.0,.86),smoothstep(.12,.6,L));o=mix(o,o*o*(3.-2.*o),.55);
vec2 r=(v-.5)*vec2(1.25,1.1);o*=1.-.5*smoothstep(.3,.9,length(r));return o;}
`}
void main(){vec3 o=vec3(0.);for(int j=0;j<sub;j++)for(int i=0;i<sub;i++)o+=finish((floor(gl_FragCoord.xy)+(vec2(float(i),float(j))+.5)/float(sub))*ss);
o/=float(sub*sub);o+=(grit(uvec2(gl_FragCoord.xy))-.5)*.018;gl_FragColor=vec4(o,1.);}`;

/**
 * How many times finer a picture of h rows is drawn, and at how many points along each side of a pixel it is finished.
 * Men and the living mass are a few pixels wide: finished at one point, they flicker as soon as the camera moves in.
 * Small pictures are drawn up to three times finer for them. Blocks keep one point, and so does the editor without a graphics card.
 */
export function fineness(look: Troops, ss: number, h: number): [ss: number, points: number] {
  if (look === "blocks" || ss <= 1) return [ss, 1];
  const fine = Math.max(ss, Math.min(3, 2160 / h));
  return [fine, Math.ceil(fine)];
}

export class Finish {
  private readonly post: T.ShaderMaterial;
  private readonly hollow: T.ShaderMaterial;
  private readonly sheet: T.Mesh;
  private readonly flat = new T.Scene();
  private readonly flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private rt: T.WebGLRenderTarget | null = null;
  /** The hollows, at half the size of `rt`. */
  private half: T.WebGLRenderTarget | null = null;

  constructor(nz: T.Texture) {
    this.post = new T.ShaderMaterial({
      uniforms: { nz: { value: nz }, C: { value: null }, N: { value: null }, A: { value: null }, D: { value: null }, size: { value: new T.Vector2() }, near: { value: 1 }, far: { value: 2 }, lw: { value: 1 }, mpp: { value: 1 }, lift: { value: 1 }, ss: { value: new T.Vector2() }, sub: { value: 1 }, inv: { value: new T.Matrix4() }, gt: { value: null }, gb: { value: new T.Vector4() }, tm: { value: 0 }, tint: { value: new T.Vector3(1, 1, 1) } },
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: POST_FS,
      depthTest: false,
      depthWrite: false,
    });
    // The hollows read the same depth, camera and line width: one set of values for both passes.
    this.hollow = new T.ShaderMaterial({
      uniforms: Object.fromEntries(["D", "size", "near", "far", "lw", "mpp"].map((k) => [k, this.post.uniforms[k]!])),
      vertexShader: this.post.vertexShader,
      fragmentShader: HOLLOW_FS,
      depthTest: false,
      depthWrite: false,
    });
    this.sheet = new T.Mesh(new T.PlaneGeometry(2, 2), this.post);
    this.flat.add(this.sheet);
  }

  /** What a picture of w × h pixels is drawn into, `ss` times finer. */
  open(w: number, h: number, ss: number): T.WebGLRenderTarget {
    const [W, Hh] = [Math.round(w * ss), Math.round(h * ss)];
    if (!this.rt || this.rt.width !== W || this.rt.height !== Hh) {
      this.rt?.dispose();
      this.rt = new T.WebGLRenderTarget(W, Hh, { count: 2, type: T.HalfFloatType, depthTexture: new T.DepthTexture(W, Hh, T.FloatType), minFilter: T.LinearFilter });
      this.rt.textures[1]!.type = T.UnsignedByteType;
      this.half?.dispose();
      this.half = new T.WebGLRenderTarget(W >> 1, Hh >> 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    }
    return this.rt;
  }

  /** Finishes what was drawn into `open`'s target by this camera, onto the renderer's own canvas. `sub`: points along each side of a pixel. */
  draw(R: T.WebGLRenderer, cam: T.OrthographicCamera, w: number, h: number, sub: number, hour: Hour, land?: Record<string, { value: any }>, t = 0): void {
    const { post } = this;
    const rt = this.rt!;
    const [W, Hh] = [rt.width, rt.height];
    const u = post.uniforms;
    u.inv!.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();
    if (land) (u.gt!.value = land.gt!.value), u.gb!.value.copy(land.gb!.value);
    u.tm!.value = t;
    u.tint!.value.set(...hour.tint);
    u.lift!.value = hour.lift;
    u.C!.value = rt.textures[0];
    u.N!.value = rt.textures[1];
    u.D!.value = rt.depthTexture;
    u.size!.value.set(W, Hh);
    u.near!.value = cam.near;
    u.far!.value = cam.far;
    u.ss!.value.set(W / w, Hh / h);
    u.sub!.value = sub;
    u.lw!.value = (1.15 * Hh) / 1080;
    u.mpp!.value = (cam.right - cam.left) / W;
    u.A!.value = null;
    this.sheet.material = this.hollow;
    R.setRenderTarget(this.half);
    R.render(this.flat, this.flatCam);
    this.sheet.material = post;
    u.A!.value = this.half!.texture;
    R.setRenderTarget(null);
    R.render(this.flat, this.flatCam);
  }

  close(): void {
    this.rt?.dispose();
    this.half?.dispose();
  }
}
