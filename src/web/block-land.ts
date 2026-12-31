/**
 * The land and the water of a block picture: the raised ground of a stage, its colours per pixel, and what is coloured on it
 * (realms, towns, trails, trodden ground, the soil of camps).
 *
 * The ground lies in squares of 100 cells, made when they are first in view, in one of a few finenesses by how close the
 * camera is; the colour is worked out per pixel from the stage's own cells, so a coarser square shows the same land.
 */
import * as T from "three";
import { CityModels, HOLES, holeUniforms } from "../kits/cities/draw.ts";
import type { Soil } from "../kits/kit.ts";
import { TRAIL_GLSL } from "../kits/trail/ground.ts";
import { between, type BlockGround, CLOSE, type Footing, raised, RIVER, WOOD_STEP } from "../scene/block-ground.ts";
import type { Realms } from "../scene/block-map.ts";
import type { Plan } from "../scene/blocks.ts";
import { type Country, growCountry, towardsMap, trackHalf } from "../scene/country.ts";
import { CITY_IDS, COLOURS, REALMS } from "../scene/settings.ts";
import { CAMP_LANDS, COUNTRY_CALL, COUNTRY_FS, COUNTRY_LAND, countryUniforms, setCountry } from "./block-country.ts";
import { F, FINISH, NOISE, shade, two } from "./block-material.ts";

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

/** The land and the water, per pixel. gt: metres to the water (R, 4 m a step, 128 is the edge) and wood (G). */
const GROUND_FS = `uniform vec2 rocky;uniform float alp;vec3 land(vec2 w,float wood,float steep,float y){float n=fb(w/7.),b=fb(vec2(w.x/3.,w.y/9.)+4.),l=fb(w/42.+9.);
vec3 c=mix(vec3(.088,.090,.046),vec3(.052,.062,.034),smoothstep(.35,.65,fb(w/90.+2.)));c=mix(c,vec3(.034,.05,.026),wood*.8);
c*=.42+.55*n+.42*b+.5*(l-.4);c=mix(c,vec3(.12,.10,.065),smoothstep(.52,.72,fb(w/31.+20.))*.6);
c*=.86+.28*n1(w*1.3);
return mix(c,mix(vec3(.075,.072,.082),mix(vec3(.20,.185,.17),vec3(.150,.152,.160),alp),n1(vec2(w.x/5.+w.y/9.,y/30.))),smoothstep(rocky.x,rocky.y,steep+(fb(w/23.)-.5)*.1));}`;
/** River water of close ground on a wide picture: half of the way to the campaign map's, which gives the other half. */
const WATER_NEAR = "vec3(.85,1.12,1.22)";
const GROUND_MAIN = `{vec2 g=texture2D(gt,(wp.xz-gb.xy)/gb.zw).rg;float d=(g.r-128./255.)*1020.-wide;vec2 w=wp.xz/5.;${COUNTRY_CALL}
vec3 c=vec3(0.);if(d>-9.){float sl=1.-normalize(wn).y;c=land(w/grain.x,g.g,sl,wp.y);if(grain.z>0.)c=mix(c,land(w/grain.y,g.g,sl,wp.y),grain.z);
c=mix(c,vec3(.17,.145,.10)*(.7+.6*fb(w/7.)),1.-smoothstep(8.,42.,d+30.*(fb(w/7.)-.5)));${COUNTRY_LAND}}if(d<9.){
vec2 F=vec2(dot(wp.xz,flow),dot(wp.xz,vec2(-flow.y,flow.x)))/(5.*grain.x);
float open=smoothstep(-250.,-480.,d);vec3 A=mix(vec3(.030,.058,.088),vec3(.062,.118,.158),mix(fb(vec2(F.x/26.-tm*.35,F.y/6.)),.15+.6*fb(vec2(F.x/50.-tm*.1,F.y/34.)),open));A=mix(A,vec3(.075,.12,.13),smoothstep(-70.,0.,d)*.5);
A+=vec3(.26,.31,.35)*step(.86,n1(vec2(F.x/16.-tm*.55,F.y/1.5)))*step(.45,n1(F/40.))*(1.-smoothstep(1.,3.,grain.x));
A+=vec3(.24,.27,.28)*step(.5,n1(vec2(F.x/6.-tm*.8,F.y/3.)))*smoothstep(-11.,-3.,d)*.7;if(ctry.x>.5)A=mix(A,A*${WATER_NEAR},ctry.z);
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
float rs=G.a,lim=mix(${F(RIVER.least[0])},${F(RIVER.least[1])},smoothstep(${F(RIVER.wide[0])},${F(RIVER.wide[1])},px)),half_=(${F(RIVER.half[0])}+${F(RIVER.half[1])}*rs)*px*(1.+${F(RIVER.wider)}*(1.-smoothstep(${F(RIVER.near[0])},${F(RIVER.near[1])},px)))*smoothstep(lim-.03,lim,rs),e=G.b*25.5;
if(half_>0.&&inCity<.5){c=mix(c,vec3(.004,.005,.007),(1.-smoothstep(half_+.3*px,half_+1.1*px,e))*.75);c=mix(c,mix(vec3(.050,.135,.235),vec3(.052,.112,.165),ctry.z),1.-smoothstep(half_-.3*px,half_+.3*px,e));}
vec2 wa=w/.55;vec3 A=mix(vec3(.022,.044,.070),vec3(.046,.088,.120),fb(vec2(wa.x/40.-tm*.03,wa.y/14.)));A+=vec3(.05,.08,.09)*.55*step(.76,n1(vec2(wa.x/7.-tm*.2,wa.y/1.2)))*step(.55,n1(wa/21.));
A+=vec3(.07,.10,.11)*smoothstep(-min(9.*gk,12.),-1.,d)*(.6+.4*step(.5,fract(d/(2.4*gk)+n*.9)));c=mix(A,c,smoothstep(-.35,.35,d+(n-.5)*gk));diffuseColor.rgb=c*1.6;}`;
/** Snow begins at a height as it is drawn: a map that raises its heights less has it on the same mountains. */
const mapMain = (heights = 1) => (heights === 1 ? MAP_MAIN : MAP_MAIN.replace("smoothstep(19.,24.,wp.y/1000.", `smoothstep(19.,24.,wp.y/${F(1000 * heights)}`));

/** The trodden ground of up to eight camps: a place in the camp's own units (xy), metres of one of them, 1 a palisade, 2 a square, and up to 0.49 more the less it is trodden. */
const CAMPS = 8;
const SOIL_FS = `uniform vec4 cp[${CAMPS}];
vec3 soil(vec3 c,vec2 w){for(int i=0;i<${CAMPS};i++){vec4 o=cp[i];if(o.w<.5)break;vec2 q=(w-o.xy)/o.z*vec2(1.,-1.);if(max(abs(q.x),abs(q.y))>66.)continue;float d;
if(o.w>1.5)d=59.-max(abs(q.x),abs(q.y));else{q.y*=1.12;float a=atan(q.y,q.x);d=53.*(1.+.045*sin(a*2.+1.2)+.03*sin(a*5.+1.))-length(q);}
float n=fb(q/5.+7.);c=mix(c,vec3(.150,.099,.051)*(.62+.7*n),smoothstep(-1.5,1.5,d+4.*(n-.5))*(1.-fract(o.w)/.49));}return c;}`;

/** Ground that fights have trodden bare. */
const TRODDEN_MAIN = "\nif(tro>.5){vec2 k=(wp.xz-trb.xy)/trb.zw;if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){float q=texture2D(tr,k).r;q=smoothstep(.06,.95,q*(.55+.9*fb(wp.xz/26.))+.12*(q>0.?n1(wp.xz/7.)-.5:0.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.105,.062)*(.6+.8*fb(wp.xz/14.+3.)),.78*q);}}";

/** What the hour and the weather do to the ground: water is dark at night, wet land is darker and stands in puddles, snow lies. wet: rain, night. */
const WEATHERED = (shore: string, unit: string) => `{float dry=smoothstep(-2.,3.,${shore});vec3 c=diffuseColor.rgb;vec2 k=wp.xz/(${unit}*grain.x);
float gl=smoothstep(.16,.42,dot(c,vec3(.3,.59,.11)));c=mix(mix(c,mix(vec3(dot(c,vec3(.3,.59,.11))),c,.62)*mix(.42,1.2,gl),wet.y),c,dry);c*=mix(1.,.62,wet.x*dry);
float up=normalize(wn).y,pud=smoothstep(.60,.74,fb(k/7.+61.)+.16*(fb(k/2.)-.5))*smoothstep(.93,.985,up)*dry*wet.x;c=mix(c,vec3(.11,.13,.155),pud*.5);
float sn=airSnow(wp.xz,up,${unit}*grain.x*1.6)*dry;c=mix(c,vec3(.41,.46,.55)*(.82+.36*fb(k/4.+9.)),sn*.94);diffuseColor.rgb=c;}`;

/** Cells along one side of a square of ground. */
const SQUARE = 100;
/** Squares kept at most; those longest out of view go first. */
const KEEP = 500;
/** A closer campaign view keeps the finest land up to 57 km of width: one step coarser, and the hills jump in the middle of a zoom. */
const FINER = 45;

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

export class Land {
  private readonly scene: T.Scene;
  private readonly on: Footing;
  private readonly g: BlockGround;
  private readonly levels: Level[] = [];
  private readonly squares = new Map<string, Square>();
  private readonly index: T.BufferAttribute;
  private readonly groundMat: T.Material;
  /** The ground's material; `whole`: without the holes in which cities stand. */
  private readonly material: (whole: boolean) => T.Material;
  private readonly U: Record<string, { value: any }>;
  /** How strongly the sky lights this land: more among mountains, where the sun does not reach. */
  readonly fill: number;
  /** The campaign map's ground throws no shadow where a city's own land lies in its place. */
  private groundDepth: T.Material | null = null;
  private shownRealms: string | null = "";
  private sheets = new Map<string, T.DataTexture>();
  private passing: T.DataTexture | null = null;
  private trod: T.DataTexture | null = null;
  private frame = 0;

  constructor(scene: T.Scene, g: BlockGround, on: Footing, nz: T.Texture) {
    this.scene = scene;
    this.g = g;
    this.on = on;
    // The stage's cells, and the same land in cells twice, four times … as large.
    let l: Level = { w: g.w, h: g.h, cell: g.cell, z: g.z, shore: g.shore };
    this.levels.push(l);
    while (Math.min(l.w, l.h) > 60) this.levels.push((l = halved(l)));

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
      tl: { value: Array(TOWNS).fill(0) }, tn: { value: Array.from({ length: SMALL_TOWNS }, () => new T.Vector4()) }, tk: { value: Array.from({ length: SMALL_TOWNS }, () => new T.Color()) }, ...holeUniforms(TOWNS), ...countryUniforms(),
      tr: { value: null }, trb: { value: new T.Vector4(0, 0, 1, 1) }, tro: { value: 0 }, wet: { value: new T.Vector2() },
      rt: { value: null }, px: { value: 1 }, ra: { value: 0 }, cC: { value: realmColour(0) }, cR: { value: realmColour(1) },
    };
    const holes = HOLES(TOWNS);
    this.material = (whole) => two(new T.MeshLambertMaterial({ color: 0xffffff }), (q) => {
      Object.assign(q.uniforms, this.U);
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;varying vec3 wn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;wn=normal;");
      q.fragmentShader = q.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 wp;varying vec3 wn;uniform float tm,wide;uniform vec2 flow;uniform vec3 grain;uniform sampler2D gt;uniform vec4 gb;uniform sampler2D tr;uniform vec4 trb;uniform float tro;uniform vec2 wet;${NOISE}\n${GRAIN}\n${COUNTRY_FS}\n${map ? MAP_FS : GROUND_FS}\n${SOIL_FS}\n${whole ? "" : holes}`)
        .replace("#include <map_fragment>", `${whole ? "" : "hole(wp.xz);"}${map ? mapMain(g.drawn?.heights) : GROUND_MAIN + TRODDEN_MAIN}\ndiffuseColor.rgb=soil(diffuseColor.rgb,wp.xz);${map ? "" : CAMP_LANDS}${map ? WEATHERED("(texture2D(gt,(wp.xz-gb.xy)/gb.zw).r*255.-128.)*.1", "800.") : WEATHERED("(texture2D(gt,(wp.xz-gb.xy)/gb.zw).r-128./255.)*1020.-wide", "5.")}`)
        // Water has no grain. The land's rock begins where its colour does.
        .replace("#include <normal_fragment_maps>", map
          ? grained(800, [0.03, 0.14], FINISH.grain.campaign, "smoothstep(-.3,.7,(texture2D(gt,(wp.xz-gb.xy)/gb.zw).r*255.-128.)*.1)")
          : grained(2.5, rocky, FINISH.grain.close, "smoothstep(0.,8.,(texture2D(gt,(wp.xz-gb.xy)/gb.zw).r-128./255.)*1020.-wide)"));
    });
    // Only the campaign map has cities, and so holes.
    this.groundMat = this.material(!map);
    const ix = new Uint16Array(SQUARE * SQUARE * 6);
    for (let j = 0, o = 0; j < SQUARE; j++) for (let i = 0; i < SQUARE; i++, o += 6) {
      const a = j * (SQUARE + 1) + i;
      ix.set([a, a + SQUARE + 1, a + 1, a + SQUARE + 1, a + SQUARE + 2, a + 1], o);
    }
    this.index = new T.BufferAttribute(ix, 1);
    if (map) this.realms(null);
  }

  /** The cities of the campaign map, in the ground's own material. */
  cities(): CityModels {
    const holes = HOLES(TOWNS);
    const depth = (this.groundDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));
    depth.onBeforeCompile = (q) => {
      Object.assign(q.uniforms, this.U);
      q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=position;");
      q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 wp;${holes}`).replace("#include <map_fragment>", "hole(wp.xz);");
    };
    // The land with holes and without is changed by the same text, so each needs a key of its own.
    const keyed = <M extends T.Material>(m: M, key: string): M => ((m.customProgramCacheKey = () => key), m);
    return new CityModels({
      scene: this.scene, on: this.on, U: this.U, noise: NOISE,
      sheet: keyed(this.material(true), "a city's land"),
      toon: (more) => keyed(two(new T.MeshToonMaterial({ gradientMap: shade, color: new T.Color(1.12, 1.12, 1.12), side: T.DoubleSide }), more, false), "a city's pieces"),
    });
  }

  /** The land under the middle of the picture, evened out over a kilometre or two, so that the camera glides over hills. */
  floor(x: number, y: number): number {
    const l = this.levels.find((q) => q.cell >= (this.g.map ? 16000 : 600)) ?? this.levels.at(-1)!;
    const at = (a: Float32Array) => between(a, l.w, l.h, this.g.west, this.g.north, l.cell, x, y);
    return raised(at(l.z), this.g.map ? Math.max(1, at(l.shore)) : at(l.shore), !!this.g.map, this.g.raise, this.g.drawn);
  }
  /** How far the land in and round a box stands over a height. */
  above(box: number[], y0: number): number {
    const l = this.levels.find((q) => q.cell >= 160) ?? this.levels.at(-1)!;
    const [i0, i1] = [box[0]! - 3000, box[2]!].map((x) => Math.max(0, Math.min(l.w - 1, Math.floor((x - this.g.west) / l.cell)))) as [number, number];
    const [j0, j1] = [box[3]!, box[1]! - 3000].map((y) => Math.max(0, Math.min(l.h - 1, Math.floor((this.g.north - y) / l.cell)))) as [number, number];
    let top = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) top = Math.max(top, l.z[j * l.w + i]!);
    return Math.max(0, top * this.g.raise - y0);
  }

  /** The lowest land in a box: mist lies there. */
  lowest(box: number[]): number {
    const l = this.levels.find((q) => q.cell >= (this.g.map ? 16000 : 160)) ?? this.levels.at(-1)!;
    const [i0, i1] = [box[0]!, box[2]!].map((x) => Math.max(0, Math.min(l.w - 1, Math.floor((x - this.g.west) / l.cell)))) as [number, number];
    const [j0, j1] = [box[3]!, box[1]!].map((y) => Math.max(0, Math.min(l.h - 1, Math.floor((this.g.north - y) / l.cell)))) as [number, number];
    let low = Infinity;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) low = Math.min(low, raised(l.z[j * l.w + i]!, l.shore[j * l.w + i]!, !!this.g.map, this.g.raise, this.g.drawn));
    return low;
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
  /** Shows the squares in a box: west, south, east, north. */
  show(box: number[], mpu: number): void {
    this.frame++;
    const level = Math.max(0, Math.min(this.levels.length - 1, Math.ceil(Math.log2(mpu / (this.asked && !this.g.map ? FINER : 10) / (this.g.cell / 20)) - 1e-9)));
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

  /** The second and the size of the picture, for the water and the grain; how wet and how dark it is. */
  look(t: number, mpu: number, rain: number, night: number): void {
    this.U.wet!.value.set(rain, night);
    this.U.tm!.value = t;
    // Rivers keep a readable width on wide pictures; the land's grain grows with the picture, two sizes mixed.
    this.U.wide!.value = Math.max(0, 2.2 * mpu - 14);
    const g = Math.max(0, Math.log2(mpu / 7));
    this.U.grain!.value.set(2 ** Math.floor(g), 2 ** (Math.floor(g) + 1), g % 1);
    if (this.g.map) {
      const f = Math.max(0, Math.log2(mpu / 485));
      this.U.grain!.value.set(0.55 * 2 ** Math.floor(f), 0.55 * 2 ** (Math.floor(f) + 1), f % 1);
      this.U.px!.value = mpu / 1000;
    }
  }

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
  /** The land of a closer campaign view as a scene asks for it (src/scene/country.ts), or null: the land as ever. Gives back its woods. */
  country(c: Country | null, passed: (x: number, y: number) => number): { wood: Float32Array; track: Uint8Array } | null {
    const grown = c && !this.g.map ? growCountry(this.g, c, passed) : null;
    this.asked = !!c;
    (this.U.ct!.value as T.Texture | null)?.dispose();
    this.U.ct!.value = null;
    if (!grown) return null;
    const { w, h } = this.g;
    const [ww, wh] = [Math.ceil(w / WOOD_STEP), Math.ceil(h / WOOD_STEP)];
    const px = new Uint8Array(w * h * 2);
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) {
      px[2 * o] = grown.track[o]!;
      px[2 * o + 1] = 255 * between(grown.shade, ww, wh, 0, 0, WOOD_STEP, i + 0.5, -(j + 0.5));
    }
    const t = new T.DataTexture(px, w, h, T.RGFormat);
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    this.U.ct!.value = t;
    return grown;
  }
  /** Its camps and villages, and how far the colours are on their way to the other drawing's. */
  countryNow(now: Plan["country"], mpu: number): number {
    const near = this.g.map ? 1 - Math.max(0, Math.min(1, (mpu - 90) / 230)) : towardsMap(mpu);
    return setCountry(this.U, this.asked, now, trackHalf(mpu), near);
  }
  private asked = false;
  /** The soil of camps. */
  soil(list: readonly Soil[]): void {
    if (list.length > CAMPS) throw new Error(`more than ${CAMPS} camps in one picture`);
    (this.U.cp!.value as T.Vector4[]).forEach((v, i) => {
      const q: Soil | undefined = list[i];
      q ? v.set(q.x, -q.y, q.k, (q.square ? 2 : 1) + 0.49 * (1 - (q.worn ?? 1))) : v.set(0, 0, 1, 0);
    });
  }
  /** The ground that a fight or a march has trodden bare. */
  trodden(p: Plan["trodden"]): void {
    this.trod?.dispose();
    this.trod = null;
    this.U.tro!.value = p ? 1 : 0;
    if (!p) return void (this.U.tr!.value = null);
    const { n, wide } = p;
    this.trod = new T.DataTexture(Uint8Array.from(p.worn, (v) => Math.round(255 * v)), n, n, T.RedFormat);
    this.trod.minFilter = this.trod.magFilter = T.LinearFilter;
    this.trod.unpackAlignment = 1;
    this.trod.needsUpdate = true;
    this.U.tr!.value = this.trod;
    this.U.trb!.value.set(p.at[0] - wide / 2, -p.at[1] - wide / 2, wide, wide);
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
