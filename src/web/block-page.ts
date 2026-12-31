/**
 * A page of the scorched chronicle on the running map (src/kits/pages/): the land under it turns into parchment and its shapes
 * into ink. Whoever is on it is drawn alone into a picture of its own, and the last pass (block-finish.ts) lays both over the
 * land. So he has no shadow, treads down nothing and is seen nowhere but on the page, and what is real stays itself on it.
 *
 * The page lies on the ground: its edge, its stains and its strokes are drawn for the picture in which it is open, and move
 * and grow with the land when the camera does.
 */
import * as T from "three";
import { SKIN } from "../kits/book/shader.ts";
import { POINTS } from "../kits/pages/index.ts";
import { AIR, ALONE } from "./block-material.ts";

/** An open page on the picture, in its pixels: its middle, its line from there, and how large a layout unit of the picture it was drawn for is now. */
export interface PageShown {
  at: [number, number];
  line: [number, number][];
  r: number;
  unit: number;
  open: number;
  /** Where on the noise it lies, so that no two pages are torn alike. */
  seed: [number, number];
}

export const pageUniforms = () => ({
  pageMany: { value: 0 }, pageC: { value: null }, pageN: { value: null }, pageD: { value: null }, pageDark: { value: 0 }, pageScale: { value: 1 },
  pageOn: { value: new T.Vector4() }, pageAt: { value: Array.from({ length: POINTS }, () => new T.Vector2()) }, pageSeed: { value: new T.Vector2() },
});

/** Skin, stains, scorched edge and ink are those of the cards. */
export const PAGE_GLSL = `uniform int pageMany;uniform sampler2D pageC,pageN;uniform highp sampler2D pageD;uniform float pageDark,pageScale;uniform vec4 pageOn;uniform vec2 pageAt[${POINTS}],pageSeed;
float gz(vec2 q){return near+texelFetch(pageD,at(q),0).r*(far-near);}
/** How much of somebody on the page is here: in front of drawn trees and hills, behind what is real. */
float gm(vec2 q){return texelFetch(pageN,at(q),0).a*max(step(gz(q),z(q)+3.*mpp),step(.95,ink(q)));}
vec3 gn(vec2 q){return texelFetch(pageN,at(q),0).xyz*2.-1.;}
float tone(vec2 q){return dot(pow(clamp(soft(C,clamp(q,vec2(1.),size-2.))*lift*1.5,0.,1.),vec3(1./2.2)),vec3(.3,.59,.11));}
/** Lines of a pen, closer in the dark, crossed where it is darkest; a plain tone where they would be finer than the picture. */
float strokes(float L,vec2 p,float px){float k=1.-smoothstep(.06,.72,L);vec2 w=p+1.6*vec2(n1(p/19.),n1(p/19.+9.));
float l=abs(fract((w.x+w.y*.55)/5.2)-.5)*2.,a=smoothstep(1.-k*1.05,1.-k*1.05+.32,l)*step(.08,k);
l=abs(fract((w.x-w.y*.7)/5.6)-.5)*2.;a=max(a,smoothstep(1.-(k-.48)*1.5,1.-(k-.48)*1.5+.3,l)*step(.5,k));
return mix(k*.55,a,smoothstep(1.6,3.2,5.*px));}
/** How far a point lies from the page's line, measured in what the page reaches: 1 is its edge. */
float reach(vec2 p){float s=1e6;for(int i=0;i<pageMany;i++){vec2 a=pageAt[i],b=pageAt[min(i+1,pageMany-1)]-a,c=p-a;s=min(s,length((c-b*clamp(dot(c,b)/max(dot(b,b),1e-4),0.,1.))*vec2(1.,1.18)));}
float k=pageOn.w;return s/(pageOn.z*(.35+.65*k))+(1.-k)*.9;}
vec3 pageOver(vec3 o,vec2 q){
float u=size.y/720.;vec2 p=(q-pageOn.xy)*pageScale;float s=reach(p);if(s>1.5)return o;
vec3 lum=vec3(.3,.59,.11),inkc=${SKIN.ink};float dim=1.-.30*pageDark;vec2 n=p+pageSeed;
float e=s+(fb(n/46.)-.5)*.62+(fb(n/9.)-.5)*.12,land=smoothstep(.93,.97,ink(q));if(e>1.12)return o;
float g=smoothstep(.14,.38,length(vec2(tone(q+vec2(2.*u,0.))-tone(q-vec2(2.*u,0.)),tone(q+vec2(0.,2.*u))-tone(q-vec2(0.,2.*u))))*1.7);
float a0=tone(q),a1=.25*(tone(q+vec2(11.,5.)*u)+tone(q+vec2(-11.,-5.)*u)+tone(q+vec2(5.,-11.)*u)+tone(q+vec2(-5.,11.)*u));
float k=max(strokes(clamp(a0*.62+.32+(a0-a1)*1.5,0.,1.),n,1./pageScale)*.62,g*.85);
vec3 skin=mix(${SKIN.dark},${SKIN.light},smoothstep(.22,.70,fb(n/95.+3.)))*(.90+.18*fb(n/2.6));
skin=mix(skin,inkc,k*.80*(1.-smoothstep(.72,.95,e)));skin*=mix(vec3(1.),${SKIN.burnt},smoothstep(.74,.985,e));
o*=1.-.45*(1.-smoothstep(1.,1.10,e))*land;o=mix(o,skin*dim,(1.-smoothstep(.975,1.,e))*land);
float on=1.-smoothstep(.80,.97,e);if(on<=0.)return o;
float m=gm(q);vec2 w=vec2(max(1.,floor(lw*1.05+.5)));
float a=gm(q+vec2(w.x,0.)),b=gm(q-vec2(w.x,0.)),c=gm(q+vec2(0.,w.y)),f=gm(q-vec2(0.,w.y));
vec3 raw=texelFetch(pageC,at(q),0).rgb;float fire=1.-exp(-7.*dot(raw*(1.-step(.01,m)),lum));
float rim=max(m,max(max(a,b),max(c,f)))-min(m,min(min(a,b),min(c,f)));if(m+rim+fire<.004)return o;
float d=gz(q),dd=(abs(gz(q+vec2(w.x,0.))+gz(q-vec2(w.x,0.))-2.*d)+abs(gz(q+vec2(0.,w.y))+gz(q-vec2(0.,w.y))-2.*d))/mpp;
float dn=max(length(gn(q+vec2(w.x,0.))-gn(q-vec2(w.x,0.))),length(gn(q+vec2(0.,w.y))-gn(q-vec2(0.,w.y))));
float edge=max(rim,m*max(smoothstep(3.,8.,dd/w.x),.55*smoothstep(.8,1.3,dn))*(1.-rim));
vec3 col=pow(clamp(raw*2.2,0.,1.),vec3(1./2.2));float L=dot(col,lum);
vec3 own=max(mix(vec3(L),col,1.9),0.);own*=min(1.5,1./max(.01,max(own.r,max(own.g,own.b))));
vec3 body=mix(mix(inkc,vec3(.93,.85,.68),smoothstep(.0,.75,L)),own,.72);
o=mix(o,body*dim,m*.92*on);o=mix(o,inkc*dim,edge*.8*on);return mix(o,vec3(.70,.27,.07)*dim,fire*.85*on);}`;

export class Pages {
  private rt: T.WebGLRenderTarget | null = null;

  /** Draws only `keep` of the scene into its own picture of w × h points. */
  draw(R: T.WebGLRenderer, scene: T.Scene, cam: T.Camera, keep: ReadonlySet<T.Object3D>, w: number, h: number): void {
    if (this.rt?.width !== w || this.rt.height !== h) {
      this.close();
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
    ALONE.alone.value = 1;
    R.setRenderTarget(this.rt);
    R.clear();
    // three.js sends what an instance is once a frame: without a new one the men of the picture before would stand here.
    R.info.render.frame++;
    R.render(scene, cam);
    ALONE.alone.value = 0;
    AIR.airS.value.copy(shade);
    R.setClearColor(colour, alpha);
    scene.background = back;
    for (const o of hidden) o.visible = true;
  }

  /** `page`: none for a picture in which everything is real. `h`: the picture's height, `ss` how many times finer it is drawn. */
  set(u: Record<string, { value: unknown }>, page: PageShown | null, night: number, h: number, ss: number): void {
    u.pageMany!.value = page?.line.length ?? 0;
    if (!page) return;
    u.pageC!.value = this.rt!.textures[0];
    u.pageN!.value = this.rt!.textures[1];
    u.pageD!.value = this.rt!.depthTexture;
    u.pageDark!.value = night;
    // In layout units of the picture the page was drawn for, from its middle, y up.
    const own = ([x, y]: [number, number]): [number, number] => [(x - page.at[0]) / page.unit, (page.at[1] - y) / page.unit];
    (u.pageOn!.value as T.Vector4).set(page.at[0] * ss, (h - page.at[1]) * ss, page.r / page.unit, page.open);
    u.pageScale!.value = 1 / (page.unit * ss);
    (u.pageSeed!.value as T.Vector2).set(...page.seed);
    page.line.forEach((p, i) => (u.pageAt!.value as T.Vector2[])[i]!.set(...own(p)));
  }

  close(): void {
    this.rt?.dispose();
  }
}
