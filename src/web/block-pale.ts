/**
 * What is not really there: planned, feared, remembered, or only told. It is drawn alone into a picture of its own, and the
 * last pass lays it over the land (block-finish.ts). So it has no shadow, treads down nothing and never covers what is real
 * in front of it.
 */
import * as T from "three";
import { AIR, PALE } from "./block-material.ts";

/** Where something pale stands on the picture, in pixels, and how much it is there: a page opens round it. */
export interface PaleSpot {
  at: [number, number];
  r: number;
  k: number;
}
const SPOTS = 24;

export const paleUniforms = () => ({
  paleLook: { value: 0 }, paleC: { value: null }, paleN: { value: null }, paleD: { value: null }, paleNight: { value: 0 }, paleT: { value: 0 },
  paleAt: { value: Array.from({ length: SPOTS }, () => new T.Vector4()) }, paleMany: { value: 0 },
});

export const PALE_GLSL = `uniform int paleLook,paleMany;uniform sampler2D paleC,paleN;uniform highp sampler2D paleD;uniform float paleNight,paleT;uniform vec4 paleAt[${SPOTS}];
float pz(vec2 q){return near+texelFetch(paleD,at(q),0).r*(far-near);}
float pm(vec2 q){return texelFetch(paleN,at(q),0).a*step(pz(q),z(q)+3.*mpp);}
vec3 pnn(vec2 q){return texelFetch(paleN,at(q),0).xyz*2.-1.;}
float pl(vec2 q){return dot(pow(clamp(soft(C,clamp(q,vec2(1.),size-2.))*lift*1.5,0.,1.),vec3(1./2.2)),vec3(.3,.59,.11));}
/** Lines of a pen, closer in the dark, crossed where it is darkest. */
float hatch(float L,vec2 p){float k=1.-smoothstep(.06,.72,L),a=0.;vec2 w=p+1.6*vec2(n1(p/19.),n1(p/19.+9.));
float l=abs(fract((w.x+w.y*.55)/5.2)-.5)*2.;a=smoothstep(1.-k*1.05,1.-k*1.05+.32,l)*step(.08,k);
l=abs(fract((w.x-w.y*.7)/5.6)-.5)*2.;return max(a,smoothstep(1.-(k-.48)*1.5,1.-(k-.48)*1.5+.3,l)*step(.5,k));}
vec3 paleOver(vec3 o,vec2 q,float d){
vec3 lum=vec3(.3,.59,.11),sheet=vec3(.93,.85,.68),inkc=vec3(.20,.125,.07);float dim=1.-.30*paleNight;
if(paleLook==3){inkc=vec3(.10,.05,.022);float s=1e3,un=size.y/720.;vec2 p=q/un;
for(int i=0;i<paleMany;i++){vec4 a=paleAt[i];if(a.w<.01||a.z<1.)continue;s=min(s,length((q-a.xy)*vec2(1.,1.18))/(a.z*(.35+.65*a.w))+(1.-a.w)*.9);}
float e=s+(fb(p/46.)-.5)*.62+(fb(p/9.)-.5)*.12;
if(e<1.12){float g=smoothstep(.14,.38,length(vec2(pl(q+vec2(2.*un,0.))-pl(q-vec2(2.*un,0.)),pl(q+vec2(0.,2.*un))-pl(q-vec2(0.,2.*un))))*1.7);
float a0=pl(q),a1=.25*(pl(q+vec2(11.,5.)*un)+pl(q+vec2(-11.,-5.)*un)+pl(q+vec2(5.,-11.)*un)+pl(q+vec2(-5.,11.)*un));
float k=max(hatch(clamp(a0*.62+.32+(a0-a1)*1.5,0.,1.),p)*.62,g*.85);
vec3 pg=mix(vec3(.55,.41,.24),vec3(.91,.80,.58),smoothstep(.22,.70,fb(p/95.+3.)))*(.90+.18*fb(p/2.6));
pg=mix(pg,inkc,k*.80*(1.-smoothstep(.72,.95,e)));pg*=mix(vec3(1.),vec3(.16,.09,.05),smoothstep(.74,.985,e));
float P=(1.-smoothstep(.975,1.0,e))*smoothstep(.93,.97,ink(q));o*=1.-.45*(1.-smoothstep(1.,1.10,e))*smoothstep(.93,.97,ink(q));o=mix(o,pg*dim,P);}}
float m=pm(q);vec2 w=vec2(max(1.,floor(lw*(paleLook==2?1.5:1.05)+.5)));
float a=pm(q+vec2(w.x,0.)),b=pm(q-vec2(w.x,0.)),c=pm(q+vec2(0.,w.y)),f=pm(q-vec2(0.,w.y)),M=max(m,max(max(a,b),max(c,f)));
float halo=0.;if(paleLook==1){for(int i=0;i<12;i++){float an=float(i)*.5236;vec2 g=vec2(cos(an),sin(an))*lw;halo+=pm(q+g*5.)+.6*pm(q+g*10.);}halo/=19.2;}
vec3 fl=texelFetch(paleC,at(q),0).rgb*(1.-step(.01,m));float fire=1.-exp(-7.*dot(fl,lum));
if(M+halo+fire<.004)return o;
float out_=M-min(m,min(min(a,b),min(c,f)));
float pd=pz(q),dd=(abs(pz(q+vec2(w.x,0.))+pz(q-vec2(w.x,0.))-2.*pd)+abs(pz(q+vec2(0.,w.y))+pz(q-vec2(0.,w.y))-2.*pd))/mpp;
float dn=max(length(pnn(q+vec2(w.x,0.))-pnn(q-vec2(w.x,0.))),length(pnn(q+vec2(0.,w.y))-pnn(q-vec2(0.,w.y))));
float in_=m*max(smoothstep(3.,8.,dd/w.x),.55*smoothstep(.8,1.3,dn)),E=max(out_,in_*(1.-out_));
vec3 col=pow(clamp(texelFetch(paleC,at(q),0).rgb*2.2,0.,1.),vec3(1./2.2));float L=dot(col,lum);
vec3 own=mix(vec3(L),col,1.9);
if(paleLook==1){o=mix(o,sheet*dim,halo*.26*(1.-m));vec3 body=mix(sheet,clamp(own*1.6,0.,1.),.42)*(.30+1.15*L)*dim;o=mix(o,body,m*.66);o=mix(o,sheet*dim,out_*.50);}
else if(paleLook==2){o=mix(o,o*.55+sheet*dim*.10,m*.6);o=mix(o,mix(sheet,clamp(own*2.,0.,1.),.25)*dim*1.05,min(1.,out_*.95+in_*(1.-out_)*.28));}
else{vec3 body=mix(mix(inkc,sheet,smoothstep(.0,.75,L)),clamp(own*1.5,0.,1.),.72)*dim;o=mix(o,body,m*.92);o=mix(o,inkc*dim,E*.8);}
return mix(o,(paleLook==3?vec3(.70,.27,.07):sheet)*dim,fire*.85);}`;

export class Pale {
  private rt: T.WebGLRenderTarget | null = null;

  /** Draws only `keep` of the scene into its own picture of w × h points. */
  draw(R: T.WebGLRenderer, scene: T.Scene, cam: T.Camera, keep: ReadonlySet<T.Object3D>, w: number, h: number): void {
    if (this.rt?.width !== w || this.rt.height !== h) {
      this.rt?.dispose();
      this.rt = new T.WebGLRenderTarget(w, h, { count: 2, type: T.HalfFloatType, depthTexture: new T.DepthTexture(w, h, T.FloatType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      this.rt.textures[1]!.type = T.UnsignedByteType;
    }
    const hidden = scene.children.filter((o) => o.visible && !keep.has(o) && !(o as T.Light).isLight);
    for (const o of hidden) o.visible = false;
    const back = scene.background;
    scene.background = null;
    const [colour, alpha] = [R.getClearColor(new T.Color()), R.getClearAlpha()];
    R.setClearColor(0x000000, 0);
    // No shade of clouds lies on it, and what is half there is written down as half.
    const shade = AIR.airS.value.clone();
    AIR.airS.value.set(1, 1, 1, 1);
    PALE.paleOn.value = 1;
    R.setRenderTarget(this.rt);
    R.clear();
    // three.js sends what an instance is once a frame, and counts the shadows of the picture before as this one.
    R.info.render.frame++;
    R.render(scene, cam);
    PALE.paleOn.value = 0;
    AIR.airS.value.copy(shade);
    R.setClearColor(colour, alpha);
    scene.background = back;
    for (const o of hidden) o.visible = true;
  }

  /** `look`: 0 for a picture in which everything is real. */
  set(u: Record<string, { value: unknown }>, look: number, spots: PaleSpot[], t: number, night: number, w: number, h: number, ss: number): void {
    u.paleLook!.value = look;
    if (!look) return;
    if (spots.length > SPOTS) throw new Error(`too many pale marks: ${spots.length}, at most ${SPOTS}`);
    u.paleC!.value = this.rt!.textures[0];
    u.paleN!.value = this.rt!.textures[1];
    u.paleD!.value = this.rt!.depthTexture;
    u.paleNight!.value = night;
    u.paleT!.value = t;
    u.paleMany!.value = spots.length;
    spots.forEach((s, i) => (u.paleAt!.value as T.Vector4[])[i]!.set(s.at[0] * ss, (h - s.at[1]) * ss, (s.r) * ss, s.k));
  }
}
