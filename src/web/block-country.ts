/**
 * What a closer campaign view colours on close ground (#976, a trial, src/scene/country.ts): the shade of its woods, tracks with worn
 * ground, the soil and paths of its camps, the fields of its villages, and the land's colours on the way to the campaign map's.
 * Without a scene that asks for it `ctry.x` is 0 and every pixel is worked out as ever.
 */
import * as T from "three";
import type { CountryNow } from "../scene/country.ts";

const CAMPS = 6;
const VILLAGES = 4;
/** ct: metres to the nearest track (R) and wood (G). ctry: asked for, half a track in metres, how far towards the other drawing's colours. */
export const countryUniforms = (): Record<string, { value: any }> => ({
  ct: { value: null as T.Texture | null }, ctry: { value: new T.Vector3() },
  lc: { value: Array.from({ length: CAMPS }, () => new T.Vector4()) }, lg: { value: Array.from({ length: CAMPS }, () => new T.Vector4()) },
  lv: { value: Array.from({ length: VILLAGES }, () => new T.Vector4()) },
});
export function setCountry(U: Record<string, { value: any }>, asked: boolean, now: CountryNow | undefined, half: number, towards: number): number {
  const u = asked ? towards : 0;
  U.ctry!.value.set(asked ? 1 : 0, half, u);
  if ((now?.camps.length ?? 0) > CAMPS || (now?.villages.length ?? 0) > VILLAGES) throw new Error(`land: at most ${CAMPS} camps and ${VILLAGES} villages in one scene`);
  (U.lc!.value as T.Vector4[]).forEach((v, i) => {
    const c = now?.camps[i];
    c ? v.set(c.x, -c.y, Math.max(c.r, 1), c.seed) : v.set(0, 0, 0, 0);
    const g = c?.gates ?? [];
    // A square camp has a gate on each side; the fourth number tells it.
    (U.lg!.value as T.Vector4[])[i]!.set(g[0] ?? 0, g[1] ?? g[0] ?? 0, g[2] ?? g[0] ?? 0, c?.square ? 1 : 0);
  });
  (U.lv!.value as T.Vector4[]).forEach((v, i) => {
    const c = now?.villages[i];
    c ? v.set(c.x, -c.y, c.r, c.seed) : v.set(0, 0, 0, 0);
  });
  return u;
}

/** Where the ground's own colour is worked out: this land's woods in place of the others. */
export const COUNTRY_CALL = `if(ctry.x>.5)g.g=texture2D(ct,(wp.xz-gb.xy)/gb.zw).g;`;
/** On dry land only: the colours of a wide picture, then the tracks. */
export const COUNTRY_LAND = `if(ctry.x>.5){float n=fb(w/grain.x/5.),L=fb(w/grain.x/50.+9.);
c=mix(c,c*mix(vec3(1.24,1.22,1.22),vec3(1.02,1.28,1.04),max(smoothstep(.36,.62,L),g.g)),ctry.z);
c*=1.-.25*g.g;
float q=texture2D(ct,(wp.xz-gb.xy)/gb.zw).r*255.+ctry.y*1.1*(n-.5),h=ctry.y;
c=mix(c,vec3(.172,.140,.086)*(.62+.7*n),.34*(1.-smoothstep(h,3.6*h,q)));
c=mix(c,vec3(.262,.205,.128)*(.7+.55*n),.9*(1.-smoothstep(.62*h,1.15*h,q)));
c=mix(c,vec3(.120,.112,.056)*(.7+.6*n),.4*(1.-smoothstep(.08*h,.3*h,q))*step(6.*h,250.)*smoothstep(12.,7.,h));}`;
/** The ground of camps and villages, over everything else of the land. */
export const COUNTRY_FS = `uniform sampler2D ct;uniform vec3 ctry;uniform vec4 lc[${CAMPS}],lg[${CAMPS}],lv[${VILLAGES}];
float cHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 campLand(vec3 c,vec2 w){for(int i=0;i<${CAMPS};i++){vec4 o=lc[i];if(o.z<.5)break;vec2 q=(w-o.xy)/o.z*vec2(1.,-1.);float R=length(q);if(R>2.2)continue;
float a=atan(q.y,q.x),s=o.w,n=fb(q*9.+s),e=lg[i].w>.5?.86/pow(max(abs(q.x),abs(q.y))/max(R,1e-4),.86):1.+.05*sin(2.*a+s)+.035*sin(3.*a+2.3*s)+.02*sin(5.*a+s),d=R/e;
vec3 bare=vec3(.196,.150,.092)*(.66+.62*n);
c=mix(c,bare,(1.-smoothstep(.98,1.42,d+.5*(n-.5)))*.62);c=mix(c,bare,(1.-smoothstep(.9,1.,d))*.5);
c=mix(c,vec3(.112,.112,.052)*(.7+.6*n),smoothstep(.46,.62,fb(q*5.+s+20.))*(1.-smoothstep(.8,.92,d))*.5);
float path=0.,gate=0.;for(int j=0;j<4;j++){float g=lg[i].w>.5?float(j)*1.5708:j<3?lg[i][j]:lg[i].x;vec2 u=vec2(cos(g),sin(g));float l=dot(q,u),v=abs(dot(q,vec2(-u.y,u.x))+.03*sin(l*7.+s));
if(l>0.){path=max(path,(1.-smoothstep(.04,.075,v+.03*(n-.5)))*(1.-smoothstep(1.25,1.7,l)));gate=max(gate,1.-smoothstep(.09,.13,v));}}
path=max(path,1.-smoothstep(.17,.24,R+.06*(n-.5)));
c=mix(c,vec3(.060,.048,.034),smoothstep(1.035,1.06,d)*(1.-smoothstep(1.09,1.125,d))*(1.-gate)*.8);
c=mix(c,vec3(.285,.225,.142)*(.72+.5*n),path*.85);}
for(int i=0;i<${VILLAGES};i++){vec4 o=lv[i];if(o.z<.5)break;vec2 q=(w-o.xy)/o.z*vec2(1.,-1.);float R=length(q*vec2(1.,1.15));if(R>2.6)continue;float s=o.w,n=fb(q*8.+s);
float t=.5+.35*sin(s);vec2 f=mat2(cos(t),sin(t),-sin(t),cos(t))*(q+.10*vec2(fb(q*2.+s),fb(q*2.+s+5.)))*vec2(2.6,4.2),sh=vec2(.37*floor(f.y),0.),id=floor(f+sh),e=fract(f+sh);
float k=cHash(id+s),in_=step(cHash(id*1.7+s+2.),.74*(1.-smoothstep(1.1,2.2,length((id+.5-sh)/vec2(2.6,4.2)))))*smoothstep(.72,.86,R)*smoothstep(0.,.05,min(min(e.x,1.-e.x),min(e.y,1.-e.y)));
vec3 F=k<.34?vec3(.180,.156,.080):k<.62?vec3(.098,.116,.050):k<.8?vec3(.132,.106,.068):vec3(.146,.140,.076);F*=(.75+.5*n)*(.88+.24*step(.5,fract(e.y*5.)));
c=mix(c,F,in_*.74);c=mix(c,vec3(.196,.152,.094)*(.66+.66*n),(1.-smoothstep(.55,.9,R+.35*(n-.5)))*.8);}return c;}`;
export const CAMP_LANDS = `\nif(ctry.x>.5&&(texture2D(gt,(wp.xz-gb.xy)/gb.zw).r-128./255.)*1020.-wide>0.)diffuseColor.rgb=campLand(diffuseColor.rgb/1.55,wp.xz)*1.55;`;
