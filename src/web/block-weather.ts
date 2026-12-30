/**
 * Rain, snow and mist in the air of a finished block picture (src/kits/weather/). Everything follows from the pixel, its place on
 * the land and the second. Drops and flakes keep their size on the picture and move with the land when the camera pans.
 */
import type { Air } from "../kits/weather/index.ts";
import * as T from "three";

export const weatherUniforms = () => ({
  inv: { value: new T.Matrix4() }, tm: { value: 0 }, wx: { value: new T.Vector4() }, haze: { value: new T.Vector3() },
  /** Where the camera looks, in layout pixels of the land; the lowest land in the picture; how fast mist thins with height. */
  pan: { value: new T.Vector4() }, bank: { value: 1 },
});

export const WEATHER_GLSL = `uniform mat4 inv;uniform float tm,bank;uniform vec4 wx,pan;uniform vec3 haze;
vec3 place(vec2 q){vec4 p=inv*vec4(q/size*2.-1.,(z(q)-near)/(far-near)*2.-1.,1.);return p.xyz/p.w;}
float grain2(vec2 c,float s){uvec2 p=uvec2(ivec2(c)+ivec2(40000))+uvec2(uint(s)*977u,uint(s)*131u);uint h=p.x*1597334677u^p.y*3812015801u;h=(h^(h>>15u))*2246822519u;h^=h>>13u;return float(h&65535u)/65535.;}
/** One layer of rain: cells w wide and l long that fall v pixels a second. */
float drops(vec2 p,float w,float l,float v,float s,float many){p.x-=p.y*.16;float c=floor(p.x/w);float y=p.y+tm*v*(.9+.2*grain2(vec2(c,3.),s))+l*9.*grain2(vec2(c,1.),s),r=floor(y/l);
float k=grain2(vec2(c,mod(r,4096.)),s+1.),x=(fract(p.x/w)-.5-(grain2(vec2(c,mod(r,4096.)),s+2.)-.5)*.7)*w,f=fract(y/l);
return step(1.-many,k)*(1.-smoothstep(.35,1.15,abs(x)))*smoothstep(0.,.12,f)*(1.-smoothstep(.12,.62,f));}
/** Rings where drops strike. */
float rings(vec2 p,float w,float s,float many){vec2 c=floor(p/w);float a=tm*1.9+grain2(c,s),n=floor(a),f=a-n;vec2 e=vec2(grain2(c+vec2(mod(n,97.)*7.,0.),s+1.),grain2(c+vec2(0.,mod(n,89.)*5.),s+2.));
float d=length((p-(c+.25+.5*e)*w)*vec2(1.,1.25));return step(1.-many,grain2(c+mod(n,61.),s+3.))*(1.-smoothstep(.5,1.3,abs(d-1.-5.*f)))*(1.-f);}
float flakes(vec2 p,float w,float v,float big,float s,float many){p+=vec2(-tm*v*.42+w*.35*sin(tm*.6+s),tm*v);vec2 c=floor(p/w);vec2 e=vec2(grain2(c,s),grain2(c,s+1.));e+=.18*vec2(sin(tm*(.8+e.y)+6.3*e.x),0.);
float d=length(p-(c+.2+.6*e)*w),g=big*(.6+.7*grain2(c,s+2.));return step(1.-many,grain2(c,s+3.))*(1.-smoothstep(g*.35,g,d));}
/** wx: rain, snow, mist, and 1 on the campaign map. */
vec3 weather(vec3 o,vec2 q){vec3 W=place(q);vec2 p=q/lw+pan.xy,g=W.xz/bank;
if(wx.z>.001){float n=.62*fb(g*3.1+vec2(tm*.018,.7))+.38*fb(g*11.+vec2(tm*.045,tm*.012)),low=exp(-max(0.,W.y-pan.z)/pan.w);
float m=smoothstep(.62-.42*wx.z,.88-.36*wx.z,n+.26*(low-.6))*mix(.25,1.,low);float l=.62+.9*(fb(g*11.+vec2(tm*.045+.35,tm*.012-.3))*-1.+n+.25);o=mix(o,haze*1.5*clamp(l,.35,1.25),clamp(m*(.55+.45*wx.z),0.,.93));}
if(wx.x>.001){float v=smoothstep(.36,.66,fb(vec2(p.x+p.y*.16,p.y*.35)/170.+vec2(-tm*.35,tm*.9)));o=mix(o,haze*1.05,wx.x*(.06+.24*v));
float s=drops(p,8.,84.,1500.,1.,.6*wx.x)*.42+drops(p*1.5+31.,8.,96.,1750.,5.,.6*wx.x)*.34+drops(p*.7+77.,11.,100.,1080.,9.,.26*wx.x)*.8;
o+=haze*s*(.75+.9*v);if(wx.w<.5)o+=haze*.42*(rings(p,23.,20.,.34*wx.x)+rings(p+13.,17.,30.,.3*wx.x));}
if(wx.y>.001){float v=smoothstep(.34,.66,fb(p/210.+vec2(-tm*.12,tm*.22)));o=mix(o,haze*1.7,wx.y*(.08+.20*v));
float s=flakes(p,34.,95.,3.6,40.,.75*wx.y)+.75*flakes(p*1.7+19.,31.,120.,3.4,45.,.75*wx.y)+.6*flakes(p*2.7+57.,29.,150.,3.3,50.,.8*wx.y);
o=mix(o,haze*4.2,clamp(s,0.,1.)*.86);}return o;}`;

/** Sets the weather for a picture `wide` metres across. `low`: the lowest land in it. */
export function setWeather(u: Record<string, { value: any }>, air: Air, haze: readonly number[], cam: T.OrthographicCamera, at: { x: number; y: number; mpu: number; low: number; deep: number }, t: number, map: boolean): void {
  u.inv!.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();
  u.tm!.value = t;
  u.wx!.value.set(air.rain, air.snow, air.mist, map ? 1 : 0);
  u.haze!.value.set(...haze);
  // 1.5 pixels at 1080 are a layout unit, a pixel of the drops is 1.15 of them; north is up and looks shorter than it is.
  const k = 1.5 / 1.15 / at.mpu;
  u.pan!.value.set((at.x * k) % 131072, (at.y * k * 0.87) % 131072, at.low, at.deep);
  u.bank!.value = map ? 300000 : 4200;
}
