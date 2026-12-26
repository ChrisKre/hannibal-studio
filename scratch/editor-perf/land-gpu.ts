/** The land's tiles worked out by the graphics card: src/web/land.ts `landPixel`, line for line, as a shader. Throw-away. */
import { hatchPeriod, type LandSource, patchSize, TILE_PX } from "../web/land.ts";
import type { Theme } from "../web/theme.ts";
import { program, texture, type GL } from "./gl-kit.ts";

const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D relief; uniform vec4 box; /* west north cell top */ uniform ivec2 dim;
uniform vec3 tile; /* west north mpp */ uniform float S, base;
uniform vec3 mott0, mott1, kinds[5], edgeC, hatch0, hatch1, tuftC, trackC, rutC, floorC;
uniform float mottleA, patchA, edgeA, hatchA, tufts, tracks, floorA, patch0;
layout(location=0) out vec4 oLand; layout(location=1) out vec4 oHatch;
float hash(int x,int y,int k){ uint h=(uint(x)*0x9e3779b1u)^(uint(y)*0x85ebca77u)^(uint(k)*0xc2b2ae3du);
 h=(h^(h>>15))*0x2c1b3c6du; h=(h^(h>>12))*0x297a2d39u; return float(h^(h>>15))/4294967296.0; }
float noise(vec2 p,float cell,int k){ vec2 u=p/cell; vec2 f=floor(u); vec2 t=u-f; t=t*t*(3.0-2.0*t); ivec2 c=ivec2(f);
 return mix(mix(hash(c.x,c.y,k),hash(c.x+1,c.y,k),t.x),mix(hash(c.x,c.y+1,k),hash(c.x+1,c.y+1,k),t.x),t.y); }
float fbm(vec2 p,float cell,int k){ return .55*noise(p,cell,k)+.3*noise(p,cell/2.7,k+1)+.15*noise(p,cell/7.0,k+2); }
float sm(float t){ t=clamp(t,0.,1.); return t*t*(3.-2.*t); }
vec4 cellv(ivec2 c){ return texelFetch(relief,c,0); }
float zc(ivec2 c){ float g=cellv(c).g; return g*g*box.w; }
float slope(ivec2 c){ return length(vec2(zc(c+ivec2(1,0))-zc(c-ivec2(1,0)), zc(c-ivec2(0,1))-zc(c+ivec2(0,1))))/(2.*box.z); }
ivec2 cellOf(vec2 p){ ivec2 c=ivec2(floor(vec2(p.x-box.x,box.y-p.y)/box.z+.5)); return (c.x<1||c.y<1||c.x>=dim.x-1||c.y>=dim.y-1)?ivec2(-1):c; }
int flags(ivec2 c){ return int(cellv(c).b*255.+.5); }
float forest(vec2 p){ ivec2 c=cellOf(p); if(c.x<0||(flags(c)&5)!=0) return 0.; float z=zc(c);
 float band=sm((1950.-z)/250.)*sm((1.-slope(c))/.35)*(z<450.?.5:1.); vec2 q=p/20.;
 float n=fbm(q,90.,71)-.22*noise(q,22.,75)+(fbm(q,6.,77)-.5)*.25; return clamp((n*band-.33)/.06,0.,1.); }
void over(inout vec4 o,vec3 c,float a){ if(a<=0.) return; o=vec4(c*a,a)+o*(1.-a); }
float trackD(vec2 p,float cell,int s){ float n=fbm(p,cell,s); vec2 g=vec2(fbm(p+vec2(8,0),cell,s)-n,fbm(p+vec2(0,8),cell,s)-n)/8.; return abs(n-.5)/max(1e-6,length(g)); }
void main(){
 float mpp=tile.z; vec2 p=vec2(tile.x+gl_FragCoord.x*mpp, tile.y-gl_FragCoord.y*mpp);
 vec4 land=vec4(0),hat=vec4(0); oLand=land; oHatch=hat; ivec2 c=cellOf(p); if(c.x<0||(flags(c)&7)!=0) return;
 vec2 fx=vec2(p.x-box.x,box.y-p.y)/box.z; ivec2 i=clamp(ivec2(floor(fx)),ivec2(1),dim-3); vec2 w=clamp(fx-vec2(i),0.,1.); ivec2 X=ivec2(1,0),Y=ivec2(0,1);
 float z=mix(mix(zc(i),zc(i+X),w.x),mix(zc(i+Y),zc(i+X+Y),w.x),w.y), sl=mix(mix(slope(i),slope(i+X),w.x),mix(slope(i+Y),slope(i+X+Y),w.x),w.y);
 float f=forest(p), gentle=sm((.16-sl)/.1)*sm((700.-z)/250.), g=S/patch0, m=fbm(p,650.*g,311);
 over(land,mott0,clamp((m-.55)*4.,0.,1.)*mottleA*gentle); over(land,mott1,clamp((.45-m)*4.,0.,1.)*mottleA*gentle);
 vec2 q=p+(vec2(noise(p,320.*g,201),noise(p,320.*g,202))-.5)*.45*S; ivec2 gc=ivec2(floor(q/S)); float d1=1e12,d2=1e12; int id=0;
 for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){ ivec2 k=gc+ivec2(dx,dy); float d=length(q-(vec2(k)+.15+.7*vec2(hash(k.x,k.y,291),hash(k.x,k.y,292)))*S);
  if(d<d1){d2=d1;d1=d;id=k.x*7919+k.y;} else if(d<d2) d2=d; }
 float F=gentle*(1.-f)*sm((fbm(p,2600.*g,305)-.3)/.18);
 if(F>.01){ over(land,kinds[int(floor(hash(id,1,302)*5.))],patchA*F); over(land,edgeC,clamp(1.-(d2-d1)/10.,0.,1.)*edgeA*F);
  float th=hash(id,2,303)*3.14159265, per=base*(.8+.5*hash(id,3,304)), ph=(p.x*cos(th)+p.y*sin(th)+(noise(p,900.,306)-.5)*2.*base)/per;
  float h=sm((.5+.5*sin(6.28318531*fract(ph))-.45)/.35), k=hatchA*F*sm((per/mpp-1.6)/2.); over(hat,hatch0,.2*h*k); over(hat,hatch1,.05*(1.-h)*k); }
 if(hash(int(floor(p.x/7.)),int(floor(p.y/7.)),321)<(.04+.1*fbm(p,400.,322))*tufts*gentle) over(land,tuftC,.55);
 float d=min(trackD(p,5200.,331),trackD(p,3800.,341)*1.2), off=tracks*(1.-f)*sm((.22-sl)/.1), core=sm((5.+mpp*.6-d)/(2.+mpp*.4));
 over(land,rutC,.35*sm((10.+mpp-d)/4.)*(1.-sm((5.+mpp*.6-d)/2.))*off); over(land,trackC,.6*core*off);
 over(land,floorC,clamp(f+.3*(forest(p+vec2(60,-40))+forest(p+vec2(-50,50))),0.,1.)*floorA);
 oLand=land; oHatch=hat; }`;

export function landPainter(gl: GL, s: LandSource, theme: Theme) {
  const st = theme.land!;
  const p = program(gl, `#version 300 es\nvoid main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(q*2.-1.,0,1); }`, FS);
  const relief = texture(gl);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, s.stage.width, s.stage.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, s.relief);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const fb = gl.createFramebuffer();
  const c3 = (n: string, q: readonly number[]) => gl.uniform3f(p.u(n), q[0]! / 255, q[1]! / 255, q[2]! / 255);
  const b = s.stage.box;
  /** Land and hatching of a tile as two textures with mips; the time is the caller's to take. */
  return (tx: number, ty: number, mpp: number, px = TILE_PX) => {
    const out = [texture(gl), texture(gl)] as const;
    for (const t of out) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(px)) + 1, gl.RGBA8, px, px);
    }
    gl.useProgram(p.id);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out[0], 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, out[1], 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, px, px);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, relief);
    gl.uniform1i(p.u("relief"), 0);
    gl.uniform4f(p.u("box"), b.west, b.north, b.cell, s.stage.relief.top);
    gl.uniform2i(p.u("dim"), s.stage.width, s.stage.height);
    const side = TILE_PX * mpp;
    gl.uniform3f(p.u("tile"), tx * side, (ty + 1) * side, mpp);
    gl.uniform1f(p.u("S"), patchSize(st, mpp));
    gl.uniform1f(p.u("base"), hatchPeriod(st, mpp));
    c3("mott0", st.mottle[0]); c3("mott1", st.mottle[1]); c3("edgeC", st.edge); c3("hatch0", st.hatch[0]); c3("hatch1", st.hatch[1]);
    c3("tuftC", st.tuft); c3("trackC", st.track); c3("rutC", st.rut); c3("floorC", st.floor);
    st.kinds.forEach((k, i) => c3(`kinds[${i}]`, k));
    for (const [n, v] of [["mottleA", st.mottleAlpha], ["patchA", st.patchAlpha], ["edgeA", st.edgeAlpha], ["hatchA", st.hatchAlpha], ["tufts", st.tufts], ["tracks", st.tracks], ["floorA", st.floorAlpha], ["patch0", st.patch]] as const) gl.uniform1f(p.u(n), v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return { land: out[0], hatch: out[1], fb };
  };
}
