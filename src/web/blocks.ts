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
import { between, type BlockGround, CLOSE, type Footing, footing, held, isOpen, raised, TILT, WOOD_STEP } from "../scene/block-ground.ts";
import { type Block, H, type Plan, type Portrait, type Prop } from "../scene/blocks.ts";
import { Banners } from "../kits/banner/draw.ts";
import type { Camps, Part, Puff, Soil } from "../kits/kit.ts";
import { raisedOn } from "../kits/rampart/ground.ts";
import { CITY_IDS, COLOURS, REALMS } from "../scene/settings.ts";
import { type CityStand, MAP, type Realms } from "../scene/block-map.ts";
import { CityModels, HOLES, holeUniforms } from "../kits/cities/draw.ts";
import type { Troops, View } from "../scene/model.ts";
import { fbm, hash } from "./ground-shapes.ts";
import { TRAIL_GLSL } from "../kits/trail/ground.ts";
import { TroopFigures } from "./troops.ts";
import { boatShape, markAt, markSheet, partShape, PLAIN, raftShape, shipShape, sideColour, treeShape, tuskShape } from "./block-shapes.ts";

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
/** Every material writes its colour and its normal in one pass: the ink needs both, and drawing twice costs twice. `inked`: false for what has edges of its own. */
const two = <M extends T.Material>(m: M, more?: (q: Shader) => void, inked = true): M => {
  m.onBeforeCompile = (q: Shader) => {
    q.fragmentShader = q.fragmentShader
      .replace("#include <common>", "layout(location = 1) out highp vec4 outN;\n#include <common>")
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>\noutN = vec4(${m instanceof T.MeshBasicMaterial ? ".5,.5,1." : "normalize(normal) * .5 + .5"}, ${inked ? "1." : ".5"});`);
    more?.(q);
  };
  return m;
};
/** A number of data/block-style.json as GLSL. */
const F = (v: number) => v.toFixed(4);
const FINISH = style.finish;
/** Soft light on things: 64 shades from the darkest up, in place of a few hard steps. */
const shade = (() => {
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
 * The grain of rock and grass: a height for a place p, in steps of the drawing. It only turns the light; the ground stays
 * as it was measured. `rough`: the slope of that height at a place, for one size of grain.
 */
const GRAIN = `float gRock(vec2 p){vec2 k=vec2(fb(p/29.+5.),fb(p/33.+17.))-.5;vec2 q=p+20.*k;float big=fb(p/37.+3.),part=smoothstep(.34,.66,fb(p/61.+11.));
float ri=1.-abs(fb(vec2(q.x+q.y*.45,q.y*.9-q.x*.3)/vec2(17.,25.)+3.)-.5)*3.2;return 11.*big+mix(1.2,3.8,part)*ri*(.35+.65*fb(p/9.+40.))+mix(1.8,5.,part)*fb(q/7.)+mix(.7,1.5,part)*fb(p/2.4);}
float gGrass(vec2 p){return .75*fb(p/2.3)+2.2*fb(p/8.)+3.2*fb(p/25.+7.);}
vec2 rough(vec2 w,float steep,vec2 rocky){float rk=smoothstep(rocky.x,rocky.y,steep+(fb(w/23.)-.5)*.05);vec2 e=vec2(.9,0.),r=vec2(0.),g=vec2(0.);
if(rk>.01){float o=gRock(w);r=vec2(gRock(w+e),gRock(w+e.yx))-o;}if(rk<.99){float o=gGrass(w);g=vec2(gGrass(w+e),gGrass(w+e.yx))-o;}
return mix(g*${F(FINISH.grain.grass)},r*${F(FINISH.grain.rock)},rk)/.9;}`;
/** Two sizes of grain mixed as the camera moves away, like the land's colour. unit: metres of the ground for one step. */
const grained = (unit: number, rocky: [number, number], amount: number, land: string) => `#include <normal_fragment_maps>
{float dry=${land};if(dry>0.){float st=1.-normalize(wn).y;vec2 rk=vec2(${F(rocky[0])},${F(rocky[1])}),dh=rough(wp.xz/(${F(unit)}*grain.x),st,rk);
if(grain.z>0.)dh=mix(dh,rough(wp.xz/(${F(unit)}*grain.y),st,rk),grain.z);dh*=dry*${F(amount)};normal=normalize(normal-(viewMatrix*vec4(dh.x,0.,dh.y,0.)).xyz);}}`;

/** Leaves: a tree's crowns catch the light in small tufts. */
const leaves = (nz: T.Texture) => (q: Shader) => {
  q.uniforms.nz = { value: nz };
  q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 op;").replace("#include <begin_vertex>", "#include <begin_vertex>\nop=position;");
  q.fragmentShader = q.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec3 op;${NOISE}`)
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=.62+.76*n1(op.xz*13.+op.y*9.);")
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{vec2 a=op.xz*15.+vec2(op.y*11.,-op.y*7.);normal=normalize(normal+1.5*(vec3(n1(a),n1(a+31.7),n1(a+63.1))-.5)+.6*(vec3(n1(a*2.3),n1(a*2.3+17.),n1(a*2.3+41.))-.5));}`);
};

/** The land and the water, per pixel. gt: metres to the water (R, 4 m a step, 128 is the edge) and wood (G). */
const GROUND_FS = `uniform vec2 rocky;uniform float alp;vec3 land(vec2 w,float wood,float steep,float y){float n=fb(w/7.),b=fb(vec2(w.x/3.,w.y/9.)+4.),l=fb(w/42.+9.);
vec3 c=mix(vec3(.088,.090,.046),vec3(.052,.062,.034),smoothstep(.35,.65,fb(w/90.+2.)));c=mix(c,vec3(.034,.05,.026),wood*.8);
c*=.42+.55*n+.42*b+.5*(l-.4);c=mix(c,vec3(.12,.10,.065),smoothstep(.52,.72,fb(w/31.+20.))*.6);
c*=.86+.28*n1(w*1.3);
return mix(c,mix(vec3(.075,.072,.082),mix(vec3(.20,.185,.17),vec3(.150,.152,.160),alp),n1(vec2(w.x/5.+w.y/9.,y/30.))),smoothstep(rocky.x,rocky.y,steep+(fb(w/23.)-.5)*.1));}`;
const GROUND_MAIN = `{vec2 g=texture2D(gt,(wp.xz-gb.xy)/gb.zw).rg;float d=(g.r-128./255.)*1020.-wide;vec2 w=wp.xz/5.;
vec3 c=vec3(0.);if(d>-9.){float sl=1.-normalize(wn).y;c=land(w/grain.x,g.g,sl,wp.y);if(grain.z>0.)c=mix(c,land(w/grain.y,g.g,sl,wp.y),grain.z);
c=mix(c,vec3(.17,.145,.10)*(.7+.6*fb(w/7.)),1.-smoothstep(8.,42.,d+30.*(fb(w/7.)-.5)));}if(d<9.){
vec2 F=vec2(dot(wp.xz,flow),dot(wp.xz,vec2(-flow.y,flow.x)))/(5.*grain.x);
float open=smoothstep(-250.,-480.,d);vec3 A=mix(vec3(.030,.058,.088),vec3(.062,.118,.158),mix(fb(vec2(F.x/26.-tm*.35,F.y/6.)),.15+.6*fb(vec2(F.x/50.-tm*.1,F.y/34.)),open));A=mix(A,vec3(.075,.12,.13),smoothstep(-70.,0.,d)*.5);
A+=vec3(.26,.31,.35)*step(.86,n1(vec2(F.x/16.-tm*.55,F.y/1.5)))*step(.45,n1(F/40.))*(1.-smoothstep(1.,3.,grain.x));
A+=vec3(.24,.27,.28)*step(.5,n1(vec2(F.x/6.-tm*.8,F.y/3.)))*smoothstep(-11.,-3.,d)*.7;
c=mix(A,c,smoothstep(-2.,3.,d+5.*(n1(w/2.)-.5)));}diffuseColor.rgb=c*1.55;}`;

/** Cities whose land the ground colours: fields and roads around them, and the holder's colour at their walls (#521). tw: place,
 * reach, how far shown; tc: the holder's colour and the city's own number. Fields and roads are invented. */
const TOWNS = Math.max(1, CITY_IDS.length);
/** Small towns whose ground the map colours. */
const SMALL_TOWNS = 64;
/** The colour of one of the two realms; a series without realms never shows it. */
const realmColour = (i: 0 | 1) => new T.Color(COLOURS[REALMS[i]]?.top ?? "#808080");
/** The campaign map's ground, per pixel, in km. gt: km to the coast (R, 100 m a step, 128 is the edge), wood (G), km to the
 * nearest river line (B) and the river's size (A). rt: the realms (src/scene/block-map.ts). px: km of one layout unit. On a close view, under 460 km wide,
 * a river is drawn wider: there the story is told along it. */
const MAP_FS = `uniform sampler2D rt;uniform float px,ra;uniform vec3 cC,cR;
vec3 land(vec2 w,float wood){float n=fb(w/5.),b=fb(w/16.+3.),l=fb(w/50.+9.);vec3 c=mix(vec3(.112,.104,.056),vec3(.060,.070,.036),max(smoothstep(.36,.62,l),wood*.8));
c*=.55+.5*n+.35*b;c*=.88+.24*n1(w*.9);return mix(c,vec3(.15,.12,.08),smoothstep(.52,.72,fb(w/33.+20.))*.6);}
float stripes(vec2 k,float p){return step(.5,fract((k.x+k.y)/p));}
uniform vec4 tw[${TOWNS}],tc[${TOWNS}];uniform float tl[${TOWNS}];uniform vec4 tn[${SMALL_TOWNS}];uniform vec3 tk[${SMALL_TOWNS}];float inCity;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 towns(vec3 c,vec2 w,float steep){inCity=0.;for(int i=0;i<${TOWNS};i++){vec4 o=tw[i];if(o.w<.01)continue;vec2 q=(w-o.xy)/o.z;float R=length(q);if(R>3.)continue;
float s=tc[i].a,n=fb(q*7.+s*9.),flat_=(1.-smoothstep(.10,.22,steep))*o.w;
vec2 g=q*1.15+s*3.7+.35*vec2(fb(q*1.3+s),fb(q*1.3+s+5.)),b=floor(g);float t=1.57*h2(b+s);vec2 f=mat2(cos(t),sin(t),-sin(t),cos(t))*q*vec2(1.,1.)*mix(4.2,5.6,h2(b+3.)),id=floor(f*vec2(1.,1.7)),e=fract(f*vec2(1.,1.7));
float p=h2(id+b*7.+s),k=h2(id*1.7+b+s+2.),in_=step(p,.72*(1.-smoothstep(1.5,2.75,R+.6*(n-.5))))*smoothstep(1.02,1.12,R)*smoothstep(0.,.07,min(min(e.x,1.-e.x),min(e.y,1.-e.y)));
vec3 F=k<.3?vec3(.150,.116,.052):k<.55?vec3(.082,.088,.036):k<.8?vec3(.058,.076,.034):vec3(.122,.092,.056);F*=(.72+.55*n)*(.9+.2*step(.5,fract(e.y*4.)));
c=mix(c,F,in_*flat_*.8);
for(int j=0;j<3;j++){float A=6.283*(float(j)+.75*h2(vec2(s*5.,float(j))))/3.+.30*sin(R*2.1+s*9.+float(j));float a=atan(q.y,q.x)-A;a=abs(atan(sin(a),cos(a)))*R;
c=mix(c,vec3(.185,.150,.100)*(.75+.5*n),(1.-smoothstep(.022,.045,a+.02*(n-.5)))*(1.-smoothstep(2.,2.9,R))*o.w*.85);}
float l=dot(c,vec3(.3,.59,.11));c=mix(c,tc[i].rgb*(.5+3.6*l),(1.-smoothstep(1.05,1.55,R+.45*(n-.5)))*o.w*.62);
inCity=max(inCity,(1.-smoothstep(1.,1.2,R))*o.w);c=mix(c,vec3(.165,.128,.085)*(.6+.7*n),(1.-smoothstep(.72,1.,R+.2*(n-.5)))*o.w*.85);c+=vec3(.55,.27,.075)*tl[i]*(1.-smoothstep(.2,1.25,R))*(.4+.9*n);}
for(int i=0;i<${SMALL_TOWNS};i++){vec4 o=tn[i];if(o.w<.01)break;vec2 q=(w-o.xy)/o.z;float R=length(q);if(R>1.5)continue;
c=mix(c,tk[i]*(.5+3.6*dot(c,vec3(.3,.59,.11))),(1.-smoothstep(.62,1.12,R+.6*(fb(q*5.+o.xy)-.5)))*o.w*.86);}return c;}`;
const MAP_MAIN = `{vec2 uv=(wp.xz-gb.xy)/gb.zw;vec4 G=texture2D(gt,uv);float d=(G.r*255.-128.)*.1;vec2 k=wp.xz/1000.;float gk=grain.x;vec2 w=k/gk;
float n=fb(w/5.);if(grain.z>0.)n=mix(n,fb(k/grain.y/5.),grain.z);vec3 c=land(w,G.g);if(grain.z>0.)c=mix(c,land(k/grain.y,G.g),grain.z);
float sl=1.-normalize(wn).y;c=mix(c,mix(vec3(.075,.070,.078),vec3(.19,.17,.145),n1(vec2(w.x/1.6+w.y/3.,wp.y/1000.))),smoothstep(.05,.16,sl+(n-.5)*.07));
c=mix(c,vec3(.52,.56,.62),smoothstep(19.,24.,wp.y/1000.+4.*(n-.5)));c=mix(vec3(.20,.17,.12)*(.8+.4*n),c,smoothstep(.2,2.*gk,d+(n-.5)*2.*gk));
vec4 rv=texture2D(rt,uv);float dd=max(rv.x,rv.y);bool second=rv.y>rv.x;float lum=dot(c,vec3(.3,.59,.11));
vec3 rl=second?cR*.74+.004:cC*1.3+vec3(.0,.008,.002);float q=log2(px),pf=13.*exp2(floor(q));float str=mix(1.,mix(stripes(k,pf),stripes(k,pf*2.),fract(q)),clamp(rv.z,0.,1.));
float a=(second?.34:.415)+.5*exp(-max(dd,0.)/(16.*px));c=mix(c,rl*(.42+lum*3.6)*1.2,smoothstep(-.4*px,.4*px,dd)*a*ra*str);${TRAIL_GLSL}c=towns(c,wp.xz,sl);
float rs=G.a,lim=mix(.27,.447,smoothstep(.47,1.25,px)),half_=(.5+1.3*rs)*px*(1.+2.6*(1.-smoothstep(.10,.36,px)))*smoothstep(lim-.03,lim,rs),e=G.b*25.5;
if(half_>0.&&inCity<.5){c=mix(c,vec3(.004,.005,.007),(1.-smoothstep(half_+.3*px,half_+1.1*px,e))*.75);c=mix(c,vec3(.050,.135,.235),1.-smoothstep(half_-.3*px,half_+.3*px,e));}
vec2 wa=w/.55;vec3 A=mix(vec3(.022,.044,.070),vec3(.046,.088,.120),fb(vec2(wa.x/40.-tm*.03,wa.y/14.)));A+=vec3(.05,.08,.09)*.55*step(.76,n1(vec2(wa.x/7.-tm*.2,wa.y/1.2)))*step(.55,n1(wa/21.));
A+=vec3(.07,.10,.11)*smoothstep(-min(9.*gk,12.),-1.,d)*(.6+.4*step(.5,fract(d/(2.4*gk)+n*.9)));c=mix(A,c,smoothstep(-.35,.35,d+(n-.5)*gk));diffuseColor.rgb=c*1.6;}`;
/** Snow begins at a height as it is drawn: a map that raises its heights less has it on the same mountains. */
const mapMain = (heights = 1) => (heights === 1 ? MAP_MAIN : MAP_MAIN.replace("smoothstep(19.,24.,wp.y/1000.", `smoothstep(19.,24.,wp.y/${F(1000 * heights)}`));

/** The trodden ground of up to eight camps: a place in the camp's own units (xy), metres of one of them, 1 a palisade, 2 a square. */
const CAMPS = 8;
const SOIL_FS = `uniform vec4 cp[${CAMPS}];
vec3 soil(vec3 c,vec2 w){for(int i=0;i<${CAMPS};i++){vec4 o=cp[i];if(o.w<.5)break;vec2 q=(w-o.xy)/o.z*vec2(1.,-1.);if(max(abs(q.x),abs(q.y))>66.)continue;float d;
if(o.w>1.5)d=59.-max(abs(q.x),abs(q.y));else{q.y*=1.12;float a=atan(q.y,q.x);d=53.*(1.+.045*sin(a*2.+1.2)+.03*sin(a*5.+1.))-length(q);}
float n=fb(q/5.+7.);c=mix(c,vec3(.150,.099,.051)*(.62+.7*n),smoothstep(-1.5,1.5,d+4.*(n-.5)));}return c;}`;

/** Flames glow and smoke covers: soft puffs that face the camera, shaped by their number alone. */
/** Ground that fights have trodden bare. */
const TRODDEN_MAIN = "\nif(tro>.5){vec2 k=(wp.xz-trb.xy)/trb.zw;if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){float q=texture2D(tr,k).r;q=smoothstep(.06,.95,q*(.55+.9*fb(wp.xz/26.))+.12*(q>0.?n1(wp.xz/7.)-.5:0.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.105,.062)*(.6+.8*fb(wp.xz/14.+3.)),.78*q);}}";
const PUFF_VS = "in vec2 own;out vec2 u;out vec2 k;void main(){u=uv*2.-1.;k=own;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);c.xy+=position.xy*s*SIZE;c.z+=s*2.;gl_Position=projectionMatrix*c;}";
const PUFF_FS = `precision highp float;in vec2 u;in vec2 k;layout(location=0) out highp vec4 oc;layout(location=1) out highp vec4 on;uniform sampler2D nz;uniform float pale;
void main(){vec2 q=u*.045+vec2(k.x*.137,k.x*.291);float n=texture(nz,q).r,r=length(u*vec2(1.1,.95))+(n-.5)*1.5,a=1.-smoothstep(.05,.8,r);a*=(1.-smoothstep(.75,1.,length(u)))*k.y;on=vec4(0.);`;
const DUST_FS = `${PUFF_FS}float l=clamp(.55+2.2*(n-texture(nz,q+vec2(-.012,.014)).r)+.25*(u.y-u.x),0.,1.);oc=vec4(mix(vec3(.105,.078,.048),vec3(.33,.265,.175),l)*pale*a,a);}`;
/** Dust lies flat, low over the ground: the men stand out of it. */
const DUST_VS = "in vec2 own;out vec2 u;out vec2 k;void main(){u=uv*2.-1.;k=own;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x*SIZE,0.,-position.y*SIZE,1.);}";
const FLAME_FS = `${PUFF_FS}vec3 c=mix(vec3(.75,.10,.015),vec3(1.9,.95,.28),a*a);oc=vec4(c*a*.45,0.);}`;
const SMOKE_FS = `${PUFF_FS}float l=clamp(.5+2.6*(n-texture(nz,q+vec2(-.012,.014)).r)+.28*(u.y-u.x),0.,1.);oc=vec4(mix(vec3(.022,.020,.026),vec3(.175,.150,.140),l)*pale*a*.8,a*.8);}`;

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
/** A block's top: its sign as far as it carries one, and one edge that is smoothed and equally wide everywhere (own: sign, gold rim). */
const TOP_FS = `vec3 mk=vec3(0.);if(top>.5){vec3 plain=texture2D(at,vec2((${F(PLAIN[0])}+cell.x)/${F(PLAIN[1])},tuv.y)).rgb;mk=mix(plain,texture2D(at,tuv).rgb,own.x);
vec2 one=max(fwidth(cell),vec2(1e-5)),d=min(cell,1.-cell)/one;float e=1.-smoothstep(ew-.8,ew+.8,min(d.x,d.y));e*=ew>0.?smoothstep(4.,9.,min(1./one.x,1./one.y)/ew):0.;
mk=mix(mk,mix(plain*${F(style.blocks.edge.tone)},rim,own.y),e*.85)*lit;diffuseColor.rgb=mk;}`;
/** The last pass. The ink reaches whole pixels: depth is not smoothed between pixels, and an uneven reach drew dots on slopes. */
const POST_FS = `uniform sampler2D C,N,A;uniform float lift;uniform vec2 ss;uniform int sub;uniform vec3 tint;${DEPTH}
${NOISE}
vec3 soft(sampler2D S,vec2 q){vec2 i=floor(q-.5),f=q-.5-i;i+=.5;
return mix(mix(texelFetch(S,at(i),0).xyz,texelFetch(S,at(i+vec2(1.,0.)),0).xyz,f.x),mix(texelFetch(S,at(i+vec2(0.,1.)),0).xyz,texelFetch(S,at(i+1.),0).xyz,f.x),f.y);}
vec3 nn(vec2 q){return soft(N,q)*2.-1.;}
float ink(vec2 q){return texelFetch(N,at(q),0).a;}
float grit(uvec2 p){uint h=p.x*1597334677u^p.y*3812015801u;h=(h^(h>>15u))*2246822519u;h^=h>>13u;return float(h&65535u)/65535.;}
vec3 finish(vec2 q){vec2 v=q/size;float w=max(1.,floor(lw*${F(FINISH.ink.width)}*(.7+.75*n1(q/(46.*lw)))+.5));vec2 e=vec2(w);
float d=z(q),a=z(q+vec2(e.x,0.)),b=z(q-vec2(e.x,0.)),c=z(q+vec2(0.,e.y)),f=z(q-vec2(0.,e.y));
float dd=(abs(a+b-2.*d)+abs(c+f-2.*d))/mpp;float E=smoothstep(2.2,6.,dd/w);
float dn=max(length(nn(q+vec2(e.x,0.))-nn(q-vec2(e.x,0.))),length(nn(q+vec2(0.,e.y))-nn(q-vec2(0.,e.y))));E=max(E,smoothstep(.75,1.15,dn)*.9);
float own=min(ink(q),min(min(ink(q+vec2(e.x,0.)),ink(q-vec2(e.x,0.))),min(ink(q+vec2(0.,e.y)),ink(q-vec2(0.,e.y)))));if(own>.25&&own<.75)E=0.;
float oc=0.,ow=1e-4;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 u=q+(vec2(float(i),float(j))-1.5)*2.;float k=1./(1.+max(0.,abs(z(u)-d)/(mpp*lw)-9.));oc+=k*texelFetch(A,at(u)/2,0).r;ow+=k;}
vec3 o=soft(C,q)*tint*lift*mix(vec3(1.),vec3(${FINISH.hollows.colour.map(F)}),oc/ow);
o=mix(o,vec3(.016,.012,.022),E*${F(FINISH.ink.strength)});o=pow(clamp(o,0.,1.),vec3(1./2.2));
float L=dot(o,vec3(.3,.59,.11));o=mix(vec3(L),o,.84);o=mix(o*vec3(.84,.94,1.12),o*vec3(1.1,1.0,.86),smoothstep(.12,.6,L));o=mix(o,o*o*(3.-2.*o),.55);
vec2 r=(v-.5)*vec2(1.25,1.1);o*=1.-.5*smoothstep(.3,.9,length(r));return o;}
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

/** Cells along one side of a square of ground. */
const SQUARE = 100;
/** Squares kept at most; those longest out of view go first. */
const KEEP = 500;
/** Trees stand in squares of 1 km. */
const KM = 1000;
const MAX_BLOCKS = 6000;
const MAX_PARTS = 2000;
/** Boxes also build whole cities (src/kits/growth/). */
const MAX_BOXES = 8000;
const MAX_PUFFS = 3000;
const MAX_DUST = 6000;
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

/** What draws WebGL here, as the browser names it: the graphics card, or a program on the processor. */
function drawerOf(gl: WebGL2RenderingContext): string {
  const e = gl.getExtension("WEBGL_debug_renderer_info");
  return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** True when the browser draws WebGL with the processor: slow, and said on the page. */
export function drawsOnProcessor(gl: WebGL2RenderingContext): boolean {
  return /swiftshader|llvmpipe|software|basic render/i.test(drawerOf(gl));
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
  /** How strongly the sky lights the picture, times the light's own. */
  private readonly fill: number;
  private readonly sun = new T.DirectionalLight(0xffffff, 1);
  private readonly sky = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  private readonly woods: T.InstancedMesh[];
  private readonly thin: T.InstancedMesh[];
  private readonly props: Record<Prop["kind"], T.InstancedMesh>;
  private readonly parts: Record<Part["shape"], T.InstancedMesh>;
  private readonly flames: T.InstancedMesh;
  private readonly smoke: T.InstancedMesh;
  private readonly blocks: T.InstancedMesh;
  private readonly marks: T.InstancedBufferAttribute;
  /** How far each block has fallen: its top darkens with its sides. */
  private readonly fallen: T.InstancedBufferAttribute;
  /** How much of its sign each block carries, and whether its edge is gold. */
  private readonly own: T.InstancedBufferAttribute;
  /** How wide a block's edge is, in pixels of the finer picture. */
  private readonly edge = { value: 1 };
  /** Each main character's two pictures, loaded before the first picture that shows them. */
  private readonly faces = new Map<string, Promise<T.Texture>>();
  private readonly plates = new Map<string, T.Group>();
  /** Who leads an army on the campaign map; the page writes names round them. */
  readonly banners: Banners;
  private readonly cities: CityModels | null = null;
  /** The campaign map's ground throws no shadow where a city's own land lies in its place. */
  private readonly groundDepth: T.Material | null = null;
  private shownRealms: string | null = "";
  private sheets = new Map<string, T.DataTexture>();
  private passing: T.DataTexture | null = null;
  /** The campaign map's possible trees, the first ones shown first: x, y, height, turn, size, shade. */
  private map: Float32Array = new Float32Array(0);
  private readonly post: T.ShaderMaterial;
  private readonly hollow: T.ShaderMaterial;
  private readonly sheet: T.Mesh;
  private readonly flat = new T.Scene();
  private readonly flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly cam = new T.OrthographicCamera(-1, 1, 1, -1, 10, 1);
  readonly drawer: string;
  private rt: T.WebGLRenderTarget | null = null;
  /** The hollows, at half the size of `rt`. */
  private half: T.WebGLRenderTarget | null = null;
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
    const gl = this.R.getContext() as WebGL2RenderingContext;
    this.card = !drawsOnProcessor(gl);
    this.drawer = drawerOf(gl);
    this.banners = new Banners(this.scene, {
      toon: (color) => two(new T.MeshToonMaterial({ color, gradientMap: shade })),
      flat: (map) => two(new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.5 })),
    });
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
    const map = g.map;
    const ch = map ? 4 : 2;
    const px = new Uint8Array(g.w * g.h * ch);
    const [ww, wh] = [Math.ceil(g.w / WOOD_STEP), Math.ceil(g.h / WOOD_STEP)];
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
      const o = j * g.w + i;
      px[ch * o] = Math.max(0, Math.min(255, Math.round(128 + g.shore[o]! / (map ? 100 : 4))));
      if (map) {
        px[4 * o + 2] = Math.min(255, Math.round(map.river[o]! / 100));
        px[4 * o + 3] = 255 * Math.min(1, map.size[o]!);
      }
      px[ch * o + 1] = 255 * between(g.wood, ww, wh, 0, 0, WOOD_STEP, i + 0.5, -(j + 0.5));
    }
    const gt = new T.DataTexture(px, g.w, g.h, map ? T.RGBAFormat : T.RGFormat);
    gt.magFilter = T.LinearFilter;
    gt.minFilter = T.LinearMipmapLinearFilter;
    gt.generateMipmaps = true;
    gt.unpackAlignment = 1;
    gt.needsUpdate = true;
    // Mountains: meadows reach up steeper slopes, the rock is grey, and the sky lights what the sun does not reach.
    const high = !map && g.raise !== CLOSE.heights;
    const rocky = (high ? CLOSE.mountains.rock_from : [0.16, 0.24]) as [number, number];
    this.fill = high ? CLOSE.mountains.sky : 1;
    this.U = {
      rocky: { value: new T.Vector2(...rocky) }, alp: { value: high ? 1 : 0 },
      nz: { value: nz }, tm: { value: 0 }, flow: { value: new T.Vector2(-0.69, 0.73) }, gt: { value: gt }, wide: { value: 0 },
      gb: { value: new T.Vector4(g.west, -g.north, g.w * g.cell, g.h * g.cell) }, grain: { value: new T.Vector3(1, 2, 0) },
      cp: { value: Array.from({ length: CAMPS }, () => new T.Vector4()) },
      tw: { value: Array.from({ length: TOWNS }, () => new T.Vector4()) }, tc: { value: Array.from({ length: TOWNS }, () => new T.Vector4()) },
      tl: { value: Array(TOWNS).fill(0) }, tn: { value: Array.from({ length: SMALL_TOWNS }, () => new T.Vector4()) }, tk: { value: Array.from({ length: SMALL_TOWNS }, () => new T.Color()) }, ...holeUniforms(TOWNS),
      tr: { value: null }, trb: { value: new T.Vector4(0, 0, 1, 1) }, tro: { value: 0 },
      rt: { value: null }, px: { value: 1 }, ra: { value: 0 }, cC: { value: realmColour(0) }, cR: { value: realmColour(1) },
    };
    const holes = HOLES(TOWNS);
    const ground = (whole: boolean) => two(new T.MeshLambertMaterial({ color: 0xffffff }), (q) => {
      Object.assign(q.uniforms, this.U);
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;varying vec3 wn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;wn=normal;");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 wp;varying vec3 wn;uniform float tm,wide;uniform vec2 flow;uniform vec3 grain;uniform sampler2D gt;uniform vec4 gb;uniform sampler2D tr;uniform vec4 trb;uniform float tro;${NOISE}\n${GRAIN}\n${map ? MAP_FS : GROUND_FS}\n${SOIL_FS}\n${whole ? "" : holes}`)
        .replace("#include <map_fragment>", `${whole ? "" : "hole(wp.xz);"}${map ? mapMain(g.drawn?.heights) : GROUND_MAIN + TRODDEN_MAIN}\ndiffuseColor.rgb=soil(diffuseColor.rgb,wp.xz);`)
        // Water has no grain. The land's rock begins where its colour does.
        .replace("#include <normal_fragment_maps>", map
          ? grained(800, [0.03, 0.14], FINISH.grain.campaign, "smoothstep(-.3,.7,(texture2D(gt,(wp.xz-gb.xy)/gb.zw).r*255.-128.)*.1)")
          : grained(2.5, rocky, FINISH.grain.close, "smoothstep(0.,8.,(texture2D(gt,(wp.xz-gb.xy)/gb.zw).r-128./255.)*1020.-wide)"));
    });
    // Only the campaign map has cities, and so holes.
    this.groundMat = ground(!map);
    const ix = new Uint16Array(SQUARE * SQUARE * 6);
    for (let j = 0, o = 0; j < SQUARE; j++) for (let i = 0; i < SQUARE; i++, o += 6) {
      const a = j * (SQUARE + 1) + i;
      ix.set([a, a + SQUARE + 1, a + 1, a + SQUARE + 1, a + SQUARE + 2, a + 1], o);
    }
    this.index = new T.BufferAttribute(ix, 1);

    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target, this.sky);

    const wood = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade }));
    const leaf = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade }), leaves(nz));
    this.woods = [0, 1, 2, 3].map((k) => this.many(treeShape(k), leaf, MAX_TREES / 4));
    this.thin = [0, 1, 2, 3].map((k) => this.many(treeShape(k, false), leaf, MAX_TREES / 4));
    this.props = { canoe: this.many(boatShape(), wood, 400), raft: this.many(raftShape(), wood, 200), ship: this.many(shipShape(), wood, 100), tusk: this.many(tuskShape(), wood, 400) };
    const plain = two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade, side: T.DoubleSide }));
    const part = (k: Part["shape"]) => this.many(partShape(k), plain, k === "box" ? MAX_BOXES : MAX_PARTS);
    this.parts = { stake: part("stake"), pole: part("pole"), tent: part("tent"), box: part("box"), wheel: part("wheel"), hood: part("hood") };
    for (const q of Object.values(this.parts)) q.setColorAt(0, new T.Color());
    this.smoke = this.puffs(SMOKE_FS, "5.6", false, nz);
    this.flames = this.puffs(FLAME_FS, "4.6", true, nz);

    if (map) {
      this.realms(null);
      this.candidates();
      const depth = (this.groundDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));
      depth.onBeforeCompile = (q) => {
        Object.assign(q.uniforms, this.U);
        q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;");
        q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 wp;${holes}`).replace("#include <map_fragment>", "hole(wp.xz);");
      };
      // three.js tells programs apart by the text of the change alone, which is the same for every material of `two`.
      const keyed = <M extends T.Material>(m: M, key: string): M => ((m.customProgramCacheKey = () => key), m);
      this.cities = new CityModels({
        scene: this.scene, on: this.on, U: this.U, noise: NOISE,
        sheet: keyed(ground(true), "a city's land"),
        toon: (more) => keyed(two(new T.MeshToonMaterial({ gradientMap: shade, color: new T.Color(1.12, 1.12, 1.12), side: T.DoubleSide }), more, false), "a city's pieces"),
      });
    }

    // One cube for every block; its top shows its part of the mark sheet, its sides the side's dark colour.
    const cube = new T.BoxGeometry(1, 1, 1);
    const uv = cube.attributes.uv;
    for (let i = 0; i < 24; i++) i >= 8 && i < 12 ? uv.setXY(i, uv.getX(i), 1 - uv.getY(i)) : uv.setXY(i, -1, -1);
    this.marks = new T.InstancedBufferAttribute(new Float32Array(MAX_BLOCKS * 4), 4);
    cube.setAttribute("rect", this.marks);
    this.fallen = new T.InstancedBufferAttribute(new Float32Array(MAX_BLOCKS), 1);
    cube.setAttribute("low", this.fallen);
    this.own = new T.InstancedBufferAttribute(new Float32Array(MAX_BLOCKS * 2), 2);
    cube.setAttribute("carries", this.own);
    const mat = two(new T.MeshToonMaterial({ gradientMap: shade, color: 0xffffff }), (q) => {
      Object.assign(q.uniforms, { at: { value: sheet }, ew: this.edge, rim: { value: new T.Color(style.pieces["block.commander"].guard_rim) } });
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 rect;attribute float low;attribute vec2 carries;varying vec2 tuv,cell,own;varying float top;varying float lit;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntop=step(0.,uv.x);tuv=rect.xy+uv*rect.zw;lit=1.-.68*low;cell=uv;own=carries;");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D at;uniform float ew;uniform vec3 rim;varying vec2 tuv,cell,own;varying float top;varying float lit;")
        .replace("#include <map_fragment>", TOP_FS)
        .replace("#include <color_fragment>", "if(top<.5){\n#include <color_fragment>\n}")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=mk*.16;");
    }, !!map);
    const sheet = markSheet(!!map);
    this.blocks = this.many(cube, mat, MAX_BLOCKS);
    this.blocks.setColorAt(0, new T.Color());

    this.post = new T.ShaderMaterial({
      uniforms: { nz: { value: nz }, C: { value: null }, N: { value: null }, A: { value: null }, D: { value: null }, size: { value: new T.Vector2() }, near: { value: 1 }, far: { value: 2 }, lw: { value: 1 }, mpp: { value: 1 }, lift: { value: 1 }, ss: { value: new T.Vector2() }, sub: { value: 1 }, tint: { value: new T.Vector3(1, 1, 1) } },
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

  /** The figures of each look, made when a picture first asks for them. */
  private readonly figures = new Map<Troops, TroopFigures>();
  /** Draws the troops in the plan's look and gives back what stays a block. */
  private troops(p: Plan): Block[] {
    if (p.troops !== "blocks" && !this.figures.has(p.troops)) {
      this.figures.set(p.troops, new TroopFigures(p.troops, (g, n) => this.many(g, two(new T.MeshToonMaterial({ vertexColors: true, gradientMap: shade, side: T.DoubleSide }), undefined, false), n)));
    }
    let rest = p.blocks;
    for (const [look, f] of this.figures) {
      if (look === p.troops) rest = f.draw(p.blocks, p.raised ? raisedOn(this.on, p.raised.list, p.raised.u) : this.on, p.t);
      else f.clear();
    }
    return rest;
  }
  private dusty: T.InstancedMesh | null = null;
  private trod: T.DataTexture | null = null;
  /** Dust over the fight, and the ground that a fight or a march has trodden bare. */
  private dust(p: Plan): void {
    if (p.dust.length > MAX_DUST) throw new Error(`too much dust: ${p.dust.length} puffs, at most ${MAX_DUST}`);
    if (p.dust.length && !this.dusty) {
      this.dusty = this.puffs(DUST_FS, "2.4", false, this.U.nz!.value, MAX_DUST, DUST_VS);
      (this.dusty.material as T.Material).side = T.DoubleSide;
    }
    if (this.dusty) {
      const [o, M] = [this.dusty, new T.Matrix4()];
      const own = o.geometry.attributes.own!;
      p.dust.forEach((q, i) => {
        o.setMatrixAt(i, M.makeScale(q.r, q.r, q.r).setPosition(q.x, this.on.height(q.x, q.y) + 13, -q.y));
        own.setXY(i, q.id, q.alpha);
      });
      o.count = p.dust.length;
      o.instanceMatrix.needsUpdate = own.needsUpdate = true;
    }
    this.trod?.dispose();
    this.trod = null;
    this.U.tro!.value = p.trodden ? 1 : 0;
    if (!p.trodden) return void (this.U.tr!.value = null);
    const { n, wide } = p.trodden;
    this.trod = new T.DataTexture(Uint8Array.from(p.trodden.worn, (v) => Math.round(255 * v)), n, n, T.RedFormat);
    this.trod.minFilter = this.trod.magFilter = T.LinearFilter;
    this.trod.unpackAlignment = 1;
    this.trod.needsUpdate = true;
    this.U.tr!.value = this.trod;
    this.U.trb!.value.set(p.trodden.at[0] - wide / 2, -p.trodden.at[1] - wide / 2, wide, wide);
  }
  private many(geo: T.BufferGeometry, mat: T.Material, n: number): T.InstancedMesh {
    const o = new T.InstancedMesh(geo, mat, n);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.count = 0;
    // three.js sorts what it draws by this sphere and reckons it once, from the things in the first picture. A fixed one
    // keeps the order, and with it the pixels where two trees meet, the same whatever was drawn before.
    o.boundingSphere = new T.Sphere();
    this.scene.add(o);
    return o;
  }

  private puffs(fragmentShader: string, size: string, glows: boolean, nz: T.Texture, n = MAX_PUFFS, vertexShader = PUFF_VS): T.InstancedMesh {
    const g = new T.PlaneGeometry(1, 1);
    g.setAttribute("own", new T.InstancedBufferAttribute(new Float32Array(n * 2), 2));
    const m = new T.ShaderMaterial({
      glslVersion: T.GLSL3, transparent: true, depthWrite: false, defines: { SIZE: size },
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: glows ? T.OneFactor : T.OneMinusSrcAlphaFactor,
      uniforms: { nz: { value: nz }, pale: { value: 1 } }, vertexShader, fragmentShader,
    });
    const o = this.many(g, m, n);
    o.castShadow = o.receiveShadow = false;
    // Smoke first, flames shine over it.
    o.renderOrder = glows ? 2 : 1;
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
    const l = this.levels.find((q) => q.cell >= (this.g.map ? 16000 : 600)) ?? this.levels.at(-1)!;
    const at = (a: Float32Array) => between(a, l.w, l.h, this.g.west, this.g.north, l.cell, x, y);
    return raised(at(l.z), this.g.map ? Math.max(1, at(l.shore)) : at(l.shore), !!this.g.map, this.g.raise, this.g.drawn);
  }
  /** How far the land in and round a box stands over a height. */
  private above(box: number[], y0: number): number {
    const l = this.levels.find((q) => q.cell >= 160) ?? this.levels.at(-1)!;
    const [i0, i1] = [box[0]! - 3000, box[2]!].map((x) => Math.max(0, Math.min(l.w - 1, Math.floor((x - this.g.west) / l.cell)))) as [number, number];
    const [j0, j1] = [box[3]!, box[1]! - 3000].map((y) => Math.max(0, Math.min(l.h - 1, Math.floor((this.g.north - y) / l.cell)))) as [number, number];
    let top = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) top = Math.max(top, l.z[j * l.w + i]!);
    return Math.max(0, top * this.g.raise - y0);
  }
  /** Points the camera at a view for a picture of w × h; `px` and `ground` answer for the last one. */
  aim(view: View, w: number, h: number): void {
    const v = held(this.g, view, w, h);
    const wide = v.mpu * 720 * Math.max(1, w / h);
    const tall = (wide * h) / w;
    const back = (this.g.map ? 60000 : 12000) + tall;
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
      return raised(l.z[o]!, l.shore[o]!, !!this.g.map, this.g.raise, this.g.drawn);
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
    if (this.groundDepth) mesh.customDepthMaterial = this.groundDepth;
    mesh.receiveShadow = mesh.castShadow = true;
    mesh.frustumCulled = false;
    // Drawn in the order of their places. Without it they go in the order they were made, and a pixel on the seam of
    // two squares depends on where the camera was before.
    mesh.renderOrder = 1 + j * 4096 + i;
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
        if (this.cleared(x, y) || isOpen(g, x, y)) continue;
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

  // ---------- the campaign map: realms, cities, its own woods
  /** The realms the ground is coloured by, and how strongly. */
  realms(r: Realms | null, alpha = 1): void {
    this.U.ra!.value = r ? alpha : 0;
    const key = r?.key ?? null;
    if (key === this.shownRealms) return;
    this.shownRealms = key;
    // On the way from one moment to the next every picture has its own sheet: it is not kept.
    const passing = key?.includes(" > ") ?? false;
    this.passing?.dispose();
    this.passing = null;
    let t = this.sheets.get(key ?? "");
    if (!t) {
      const n = r ? r.w * r.h * 4 : 4;
      const a = new Uint16Array(n);
      for (let i = 0; i < n; i++) a[i] = T.DataUtils.toHalfFloat(r ? r.field[i]! : -1000);
      t = new T.DataTexture(a, r?.w ?? 1, r?.h ?? 1, T.RGBAFormat, T.HalfFloatType);
      t.magFilter = t.minFilter = T.LinearFilter;
      t.needsUpdate = true;
      if (passing) this.passing = t;
      else this.sheets.set(key ?? "", t);
    }
    this.U.rt!.value = t;
  }
  /** Loads the portraits a scene shows, both cuts; `draw` refuses a person it has no picture of. */
  async load(people: readonly string[]): Promise<void> {
    const p = style.portraits.plate;
    await Promise.all(people.flatMap((who) => ["near", "far"].map((cut) => [who, cut] as const)).map(async ([who, cut]) => {
      const key = `${who} ${cut}`;
      let face = this.faces.get(key);
      if (!face) {
        this.faces.set(key, (face = new T.TextureLoader().loadAsync(`/portraits/${who}-${cut}.jpg`).catch(() => {
          this.faces.delete(key);
          throw new Error(`the portrait data/portraits/${who}-${cut}.jpg does not load`);
        })));
      }
      const map = await face;
      if (this.plates.has(key)) return;
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      const toon = (color: string) => two(new T.MeshToonMaterial({ color, gradientMap: shade }));
      const gold = toon(p.gold);
      // One unit wide. The plate leans back round its lower edge, so that the slanted camera looks at it nearly straight.
      const plate = new T.Mesh(new T.BoxGeometry(1, 1, p.thick).translate(0, 0.5, 0), [gold, gold, gold, gold, two(new T.MeshBasicMaterial({ map })), gold]);
      plate.position.set(0, p.lift, p.forward);
      plate.rotation.x = (-p.tilt_degrees * Math.PI) / 180;
      const [w, h, d] = p.foot as [number, number, number];
      const foot = new T.Mesh(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), toon(p.foot_colour));
      const g = new T.Group();
      for (const o of [plate, foot]) o.castShadow = true, (o.frustumCulled = false), g.add(o);
      g.visible = false;
      this.scene.add(g);
      this.plates.set(key, g);
    }));
  }
  private showPortraits(list: Portrait[]): void {
    for (const o of this.plates.values()) o.visible = false;
    for (const q of list) {
      const o = this.plates.get(`${q.person} ${q.cut}`);
      if (!o) throw new Error(`the portrait of ${q.person} is not loaded`);
      o.visible = true;
      o.position.set(q.x, q.z, -q.y);
      o.scale.setScalar(q.side);
    }
  }
  /** The land the small towns stand on: place, reach, how far it shows, its colour. */
  townGround(list: readonly { x: number; y: number; r: number; shown: number; colour: T.ColorRepresentation }[]): void {
    if (list.length > SMALL_TOWNS) throw new Error(`more than ${SMALL_TOWNS} small towns on the map`);
    const [at, colour] = [this.U.tn!.value as T.Vector4[], this.U.tk!.value as T.Color[]];
    at.forEach((v, i) => {
      const t = list[i];
      if (t) colour[i]!.set(t.colour);
      t ? v.set(t.x, -t.y, t.r, t.shown) : v.set(0, 0, 1, 0);
    });
  }
  private candidates(): void {
    const g = this.g;
    const [ww, wh] = [Math.ceil(g.w / WOOD_STEP), Math.ceil(g.h / WOOD_STEP)];
    const L: number[] = [];
    for (let i = 0; i < 260000; i++) {
      const [x, y] = [g.west + hash(i, 1, 91) * g.w * g.cell, g.north - hash(i, 2, 91) * g.h * g.cell];
      if (between(g.wood, ww, wh, g.west, g.north, WOOD_STEP * g.cell, x, y) < 0.5 || this.on.shore(x, y) < 4000) continue;
      L.push(x, y, this.on.height(x, y) - 150, hash(i, 3, 91) * 6.28, 0.75 + 0.5 * hash(i, 4, 91), 1 + 0.7 * hash(i, 5, 91), i / 260000, i & 3);
    }
    this.map = new Float32Array(L);
  }
  /** Trees keep their size on the picture: as the camera comes nearer more of them grow between the others. */
  private showMapWoods(p: Plan, cities: CityStand[], towns: [number, number, number][], box: number[], wide: number): void {
    const clear = [...cities.map((c) => [c.x, c.y, c.reach * 1.9 * c.shown]), ...towns, ...p.units.map((q) => [q[0], q[1], 0.016 * wide])] as [number, number, number][];
    // The exact view: kept trees of a view that is only nearly the same would make a picture depend on the one before.
    const key = [box, wide, clear].join();
    if (key === this.shown) return;
    this.shown = key;
    const dense = Math.min(1, 0.19 * (820000 / wide) ** 1.15);
    const size = MAP.tree * wide;
    const n = [0, 0, 0, 0];
    const A = this.map;
    for (const o of this.thin) if (!o.instanceColor) o.setColorAt(0, new T.Color());
    for (let i = 0; i < A.length; i += 8) {
      const r = A[i + 6]!;
      if (r > dense) break;
      const [x, y] = [A[i]!, A[i + 1]!];
      if (x < box[0]! || x > box[2]! || y < box[1]! || y > box[3]!) continue;
      let s = size * A[i + 4]! * clamp((dense - r) / (0.15 * dense));
      for (const [cx, cy, cr] of clear) if (Math.abs(x - cx) < 1.4 * cr && Math.abs(y - cy) < 1.4 * cr) s *= clamp((Math.hypot(x - cx, y - cy) / cr - 1) / 0.3);
      if (s < 0.05 * size) continue;
      const k = A[i + 7]!;
      if (n[k]! >= MAX_TREES / 4) continue;
      const o = this.thin[k]!;
      const m = o.instanceMatrix.array;
      const at = n[k]!++ * 16;
      const [c, d] = [Math.cos(A[i + 3]!) * s, Math.sin(A[i + 3]!) * s];
      m[at] = c; m[at + 1] = 0; m[at + 2] = -d; m[at + 3] = 0;
      m[at + 4] = 0; m[at + 5] = s; m[at + 6] = 0; m[at + 7] = 0;
      m[at + 8] = d; m[at + 9] = 0; m[at + 10] = c; m[at + 11] = 0;
      m[at + 12] = x; m[at + 13] = A[i + 2]!; m[at + 14] = -y; m[at + 15] = 1;
      o.instanceColor!.array.fill(A[i + 5]!, (at / 16) * 3, (at / 16) * 3 + 3);
    }
    this.thin.forEach((o, k) => {
      o.count = n[k]!;
      for (const a of [o.instanceMatrix, o.instanceColor!]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n[k]! * a.itemSize);
        a.needsUpdate = true;
      }
    });
  }

  // ---------- a picture
  /** Gives the graphics memory back; nothing can be drawn afterwards. */
  close(): void {
    this.rt?.dispose();
    this.half?.dispose();
    this.R.dispose();
    this.R.forceContextLoss();
  }
  /** Draws the plan into this.canvas, w × h pixels. `ss`: how many times finer it is drawn before it is made smaller. */
  draw(p: Plan, w: number, h: number, o: { ss?: number; shadow?: number; cities?: CityStand[]; clear?: [number, number, number][] } = {}): void {
    this.frame++;
    const [ss, sub] = fineness(p.troops, o.ss ?? 1.5, h);
    const [W, Hh] = [Math.round(w * ss), Math.round(h * ss)];
    if (!this.rt || this.rt.width !== W || this.rt.height !== Hh) {
      this.rt?.dispose();
      this.rt = new T.WebGLRenderTarget(W, Hh, { count: 2, type: T.HalfFloatType, depthTexture: new T.DepthTexture(W, Hh, T.FloatType), minFilter: T.LinearFilter });
      this.rt.textures[1]!.type = T.UnsignedByteType;
      this.half?.dispose();
      this.half = new T.WebGLRenderTarget(W >> 1, Hh >> 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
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
    sky.intensity = this.fill;
    post.uniforms.tint!.value.set(...m3("tint"));
    post.uniforms.lift!.value = mix(mix(a.lift, b.lift, p.light.mix), n.lift, p.light.night);
    this.U.tm!.value = p.t;
    // Rivers keep a readable width on wide pictures; the land's grain grows with the picture, two sizes mixed.
    this.U.wide!.value = Math.max(0, 2.2 * mpu - 14);
    const g = Math.max(0, Math.log2(mpu / 7));
    this.U.grain!.value.set(2 ** Math.floor(g), 2 ** (Math.floor(g) + 1), g % 1);
    if (this.g.map) {
      const f = Math.max(0, Math.log2(mpu / 485));
      this.U.grain!.value.set(0.55 * 2 ** Math.floor(f), 0.55 * 2 ** (Math.floor(f) + 1), f % 1);
      this.U.px!.value = mpu / 1000;
    }

    // Raised land leans in from below the picture, and shadows fall in from outside it.
    const reach = tall / 2 / Math.sin(TILT);
    const box = [x - wide / 2 - 300, y - reach - 500 - 0.1 * tall, x + wide / 2 + 300, y + reach + 300];
    if (!this.g.map) {
      const up = this.above(box, y0);
      const d = up / Math.max(0.2, dir.y);
      box[0] = Math.min(box[0]!, x - wide / 2 + Math.min(0, d * dir.x));
      box[1] = Math.min(box[1]!, y - reach - Math.max(up / Math.tan(TILT), d * dir.z));
    }
    this.showGround(box, mpu);
    if (this.g.map) this.showMapWoods(p, o.cities ?? [], o.clear ?? [], box, wide);
    else this.showWoods(box, mpu);
    this.cities?.draw(o.cities ?? [], dir, p.light.night, box);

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
    // The mountains of the campaign map are drawn up to 45 km high.
    const off = (this.g.map ? 60000 : 6000) + r;
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(dir, off);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 100, far: 2 * off });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -6 / (2 * off);
    sun.shadow.normalBias = st * 1.5;
    this.R.shadowMap.needsUpdate = true;

    this.edge.value = this.g.map ? 0 : (style.blocks.edge.width * Hh) / 1080;
    this.place(this.troops(p), p.props);
    this.dust(p);
    this.camps(p.camps);
    // Smoke has no light of its own: it is as bright as the hour, but stays readable at night.
    const [q, e] = [[...m3("sun"), ...m3("sky")], [...LIGHTS.evening!.sun, ...LIGHTS.evening!.sky]].map((l) => l.reduce((s, v) => s + v, 0)) as [number, number];
    (this.smoke.material as T.ShaderMaterial).uniforms.pale!.value = style.fire.smoke * Math.max(0.8, q / e);
    this.showPortraits(p.portraits);
    this.banners.draw(p.leaders, p.t);
    this.R.setSize(w, h, false);
    this.R.setRenderTarget(this.rt);
    this.R.render(this.scene, cam);
    const u = post.uniforms;
    u.C!.value = this.rt.textures[0];
    u.N!.value = this.rt.textures[1];
    u.D!.value = this.rt.depthTexture;
    u.size!.value.set(W, Hh);
    u.near!.value = cam.near;
    u.far!.value = cam.far;
    u.ss!.value.set(W / w, Hh / h);
    u.sub!.value = sub;
    u.lw!.value = (1.15 * Hh) / 1080;
    u.mpp!.value = wide / W;
    u.A!.value = null;
    this.sheet.material = this.hollow;
    this.R.setRenderTarget(this.half);
    this.R.render(this.flat, this.flatCam);
    this.sheet.material = post;
    u.A!.value = this.half!.texture;
    this.R.setRenderTarget(null);
    this.R.render(this.flat, this.flatCam);
  }

  private camps(c: Camps): void {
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
    if (c.soil.length > CAMPS) throw new Error(`more than ${CAMPS} camps in one picture`);
    (this.U.cp!.value as T.Vector4[]).forEach((v, i) => {
      const q: Soil | undefined = c.soil[i];
      q ? v.set(q.x, -q.y, q.k, q.square ? 2 : 1) : v.set(0, 0, 1, 0);
    });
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
    const n: Record<string, number> = { canoe: 0, raft: 0, ship: 0, tusk: 0 };
    for (const q of props) this.props[q.kind].setMatrixAt(n[q.kind]!++, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.setScalar(q.s)));
    for (const [k, o] of Object.entries(this.props)) {
      o.count = n[k]!;
      o.instanceMatrix.needsUpdate = true;
    }
    const many = Math.min(list.length, MAX_BLOCKS);
    for (let i = 0; i < many; i++) {
      const q = list[i]!;
      this.blocks.setMatrixAt(i, M.compose(P.set(q.x, q.z, -q.y), turn(q), S.set(q.L, q.H, q.W)));
      this.blocks.setColorAt(i, q.guard ? col.set(style.pieces["block.commander"].guard_rim) : col.set(sideColour(q.side)).multiplyScalar(1.5 * (1 - 0.45 * (q.fallen ?? 0))));
      this.marks.array.set(markAt(q.side, q.mark, q.part), i * 4);
      this.fallen.array[i] = q.fallen ?? 0;
      this.own.array.set([q.front ?? 1, q.guard ? 1 : 0], i * 2);
    }
    this.blocks.count = many;
    this.blocks.instanceMatrix.needsUpdate = true;
    this.blocks.instanceColor!.needsUpdate = true;
    this.marks.needsUpdate = this.fallen.needsUpdate = this.own.needsUpdate = true;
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

