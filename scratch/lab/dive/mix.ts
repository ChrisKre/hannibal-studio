/**
 * Joins the two maps of the dive (issue 978). ?how=cloud: down along the river through low cloud. ?how=cover: the same, but the cloud closes for a moment and the maps change with a cut at 56 km, unbent: what two scene files
 * could do with fewer new parts. ?how=page: the land burns to
 * a page, the camera sinks over it, the page burns off. The plates come from plates.ts; window.draw(second) gives a PNG.
 *
 * What both share: while the maps change, the river of each is bent onto one line between the two, so that it never jumps,
 * and the colours of one map go over into those of the other.
 */
import { SKIN } from "/kits/book/shader.ts";
import { CROSSING } from "/lab/river.ts";
import { camera, cl, FPS, H, sm, W } from "/lab/path.ts";
const how = new URLSearchParams(location.search).get("how") ?? "cloud", page = how === "page", cover = how === "cover";
/** The maps change between these widths of the picture, in metres. */
const [FROM, TO] = page ? [150000, 62000] : [112000, 55000];
const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = [W, H]; document.body.append(canvas);
const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false })!; gl.getExtension("OES_texture_float_linear");
const FS = `#version 300 es
precision highp float;out vec4 O;uniform sampler2D far,near,bend,river,bare;uniform vec2 size,cam;uniform vec4 box;uniform vec3 fm,fs,nm,ns;uniform float w,wide,t,page,cover,burnIn,burnOut;uniform vec2 heart,heart2;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n1(p);p=mat2(.8,.6,-.6,.8)*p*2.03+17.3;a*=.5;}return s;}
float fb3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n1(p);p=mat2(.8,.6,-.6,.8)*p*2.03+17.3;a*=.5;}return s;}
vec3 tx(sampler2D m,vec2 p){return texture(m,clamp(p/size,.001,.999)).rgb;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 fire(float k){return vec3(1.7*smoothstep(0.,.35,k),1.15*smoothstep(.2,.8,k),.75*smoothstep(.6,1.,k));}
/** Height of a cloud over the place q (km), 0 where the sky is open. */
float cloud(vec2 q){float a=fb3(q/30.+3.),b=fb(q/13.+9.+a);return a*.55+b*.62;}
/** A layer of cloud at the height at which the picture is 'high' km wide: it grows past the camera as the camera falls through it. */
vec4 layer(vec2 p,float high,float seed,float open,float much){
 float left=wide-high;if(left<=high*.03||much<=0.)return vec4(0.);
 float k=smoothstep(3.6,2.2,wide/high)*smoothstep(1.05,1.40,wide/high)*much;if(k<=0.)return vec4(0.);
 vec2 q=cam+seed+(p-size*.5)*vec2(1.,-1.1547)*left/size.x+vec2(t*.9,0.);float s=max(left,14.)/size.x;
 float r=cloud(q),d=smoothstep(.45+open,.72+open,r);if(d<=0.)return vec4(0.);
 float st=clamp(left/50.,.25,1.),lit=clamp(.50+3.4*(r-cloud(q+vec2(-2.6,1.3)*st))/st*.8+1.2*(r-.62),0.,1.);
 vec3 c=mix(vec3(.37,.38,.43),vec3(.93,.86,.74),lit);return vec4(c,k*d*.93);}
/** The land of both maps at this point, the river of each bent onto one line. */
vec3 toned(vec3 c,vec3 m,vec3 s,vec3 m2,vec3 s2,float k){return mix(c,(c-m)*(s2/s)+m2,k);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);vec4 b=texture(bend,p/size);vec4 rv=texture(river,p/size);
 vec2 pf=p+b.xy,pn=p+b.zw;vec3 F=toned(tx(far,pf),fm,fs,nm,ns,w),N=toned(tx(near,pn),nm,ns,fm,fs,1.-w);
 vec2 e=min(pn-box.xy,box.zw-pn);float inside=smoothstep(4.,size.x*.10,min(e.x,e.y)+(fb3(p/60.)-.5)*50.);
 float along=rv.g,o_=.26*along-.10*w*(1.-w)*4.*(1.-along)-.16*(1.-inside)*w*(1.-along);if(cover>.5)o_=.26*along*(1.-smoothstep(125.,75.,wide))-.62*smoothstep(118.,68.,wide)*smoothstep(30.,50.,wide);vec3 o;
 if(page<.5){
  float a=0.,sh=0.;vec4 L0=layer(p,38.,0.,o_,1.),L1=layer(p,50.,71.,o_,1.),L2=layer(p,64.,139.,o_+.02,.9);
  sh=layer(p+vec2(-34.,-20.),50.,71.,o_,1.).a*.5+layer(p+vec2(-40.,-24.),38.,0.,o_,1.).a*.5;
  float hid=1.-(1.-L0.a)*(1.-L1.a)*(1.-L2.a);
  // The close land comes first where cloud lies over it, last where the sky is open.
  a=smoothstep(0.,1.,w*1.9-.45*(1.-hid)-.25*(fb3(p/110.+cam/9.)));a*=mix(inside,1.,smoothstep(.93,1.,w));
  o=mix(F,N,a);o*=1.-.42*sh;
  // Thin haze where the close map has no land yet.
  float bare=smoothstep(.02,.4,w)*(1.-smoothstep(.75,1.,w));o=mix(o,vec3(.62,.60,.56),.16*bare);
  o=mix(o,L0.rgb,L0.a);o=mix(o,L1.rgb,L1.a);o=mix(o,L2.rgb,L2.a);
  if(cover>.5){float r=cloud(cam+200.+(p-size*.5)*vec2(1.,-1.1547)*(wide-22.)/size.x*1.7),k=smoothstep(78.,62.,wide)*smoothstep(31.,51.,wide);vec3 c=mix(vec3(.42,.42,.47),vec3(.86,.80,.70),smoothstep(.36,.66,r));o=mix(o,c,max(smoothstep(1.02-.9*k,1.40-.9*k,r)*step(.001,k),smoothstep(.55,1.,k)));}
 }else{
  // The skin grows with the land under it; every doubling a finer grain takes over, so it never turns coarse.
  float z=log2(300./wide),z0=floor(z),zf=smoothstep(0.,1.,fract(z));vec2 g=cam+(p-size*.5)*vec2(1.,-1.1547)*wide/size.x;float unit=300./size.x;
  vec2 q0=g/unit*exp2(z0),q1=q0*2.;
  float s0=fb(q0/95.+3.),s1=fb(q1/95.+3.),big=mix(s0,s1,zf),fine=fb3(p/2.3+floor(cam*0.)),grain=mix(fb(q0/9.),fb(q1/9.),zf);
  vec3 skin=mix(${SKIN.dark},${SKIN.light},smoothstep(.08,.62,big))*(.84+.16*fine+.16*grain);
  vec3 ink=${SKIN.ink};float a=smoothstep(.0,1.,w);float px=1.6;
  #define ED(m,c) length(vec2(lum(tx(m,c+vec2(px,0.)))-lum(tx(m,c-vec2(px,0.))),lum(tx(m,c+vec2(0.,px)))-lum(tx(m,c-vec2(0.,px)))))
  #define SOFTL(m,c) .25*(lum(tx(m,c+vec2(9.,4.)))+lum(tx(m,c+vec2(-9.,-4.)))+lum(tx(m,c+vec2(4.,-9.)))+lum(tx(m,c+vec2(-4.,9.))))
  float lf=lum(tx(bare,pf)),ln=lum(tx(near,pn)),sf=SOFTL(bare,pf),sn=SOFTL(near,pn);
  float tf=clamp(.5+(lf-sf)*1.6+(sf-fm.g)*.55,0.,1.),tn=clamp(.5+(ln-sn)*2.2+(sn-nm.g)*.45,0.,1.);
  float tone=mix(tf,tn,a*inside),edge=mix(smoothstep(.10,.32,ED(bare,pf)),smoothstep(.10,.26,ED(near,pn))*.8,a*inside);
  float dk=1.-smoothstep(.10,.62,tone);vec2 wv=1.6*vec2(n1(p/19.),n1(p/19.+9.));vec2 u0=q0+wv,u1=q1+wv;
  #define ST(u) smoothstep(1.-dk*1.05,1.32-dk*1.05,abs(fract((u.x+u.y*.55)/5.2)-.5)*2.)*step(.08,dk)
  float st=mix(ST(u0),ST(u1),zf);float inked=max(st*.72,edge*.9);
  // The river is drawn in its own ink, blue and darker at the banks.
  float rin=smoothstep(.42,.62,rv.r),rim=smoothstep(.10,.34,rv.r)*(1.-smoothstep(.55,.85,rv.r));
  vec3 pg=mix(skin,ink,inked*.80*(1.-.75*smoothstep(.05,.4,rv.r)));pg=mix(pg,vec3(.20,.34,.37)*(.8+.4*grain),rin*.86);pg=mix(pg,ink,rim*.72);
  vec2 v=p/size-.5;pg*=1.-.42*smoothstep(.25,.85,length(v*vec2(1.,.85))*1.25);
  // Fire runs from the crossing outwards: first it leaves page behind, then land.
  float tear=(fb(q0/60.)-.5)*170.+(fb3(p/13.)-.5)*34.;
  float d1=length((p-heart)*vec2(1.,1.15))+tear-burnIn,d2=length((p-heart2)*vec2(1.,1.15))+tear-burnOut;
  o=mix(pg,F,smoothstep(-1.5,1.5,d1));
  #define RIM(d,c) c*=1.-.90*smoothstep(80.,0.,d)*step(0.,d);{float fl=exp(-abs(d-3.)/6.)*(.7+.6*fb3(p/12.+vec2(0.,t*3.)));float em=smoothstep(38.,0.,d)*step(0.,d)*smoothstep(.48,.72,fb3(p/11.+vec2(0.,t*2.)));c+=fire(clamp(fl,0.,1.))*fl*1.5+fire(.5)*em*.6;}
  if(burnIn>1.&&d1>-60.){RIM(d1,o) o*=mix(vec3(1.),${SKIN.burnt}*3.4+.3,smoothstep(-55.,0.,d1)*step(d1,0.)*.8);}
  if(burnOut>1.){if(d2<=0.)o=N*(1.-.4*exp(d2/45.));RIM(d2,o)}
 }
 O=vec4(o,1.);}`;
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const pr = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)!); gl.attachShader(pr, x); }
gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)!); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const al = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
const U = (n: string) => gl.getUniformLocation(pr, n), tex = ["far", "near", "bend", "river", "bare"].map((n, i) => { const x = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(U(n), i); return x; }); void tex;
type Pt = [number, number]; interface Plate { im: ImageBitmap; river: Pt[]; box: number[] | null }
const plate = async (map: string, n: number): Promise<Plate | null> => { const f = `/plates/${map}-${String(n).padStart(3, "0")}`, r = await fetch(`${f}.json`); if (!r.ok) return null; const j = await r.json(); return { ...j, im: await createImageBitmap(await (await fetch(`${f}.png`)).blob()) }; };
const small = document.createElement("canvas"); [small.width, small.height] = [96, 54]; const sx = small.getContext("2d", { willReadFrequently: true })!;
/** Mean and spread of the colours in the middle of a picture, where both maps have land. */
function stats(im: ImageBitmap): [number[], number[]] { sx.drawImage(im, 0, 0, 96, 54); const d = sx.getImageData(14, 8, 68, 38).data, m = [0, 0, 0], s = [0, 0, 0], n = d.length / 4; for (let i = 0; i < d.length; i++) if (i % 4 < 3) m[i % 4]! += d[i]! / 255 / n; for (let i = 0; i < d.length; i++) if (i % 4 < 3) s[i % 4]! += (d[i]! / 255 - m[i % 4]!) ** 2 / n; return [m, s.map(Math.sqrt)]; }
// One pair of measures for the whole dive, from the middle of the change: measured anew each picture, the colours would flicker.
const mid = Array.from({ length: 150 }, (_, n) => n).find((n) => camera(n / FPS).wide < Math.sqrt(FROM * TO))!, [mf, mn] = [await plate("far", mid), await plate("near", mid)], [ff, nn] = [stats(mf!.im), stats(mn!.im)];
for (const [n, v] of [["fm", ff[0]], ["fs", ff[1]], ["nm", nn[0]], ["ns", nn[1]]] as const) gl.uniform3fv(U(n), v);
const rc = document.createElement("canvas"); [rc.width, rc.height] = [W, H]; const rx = rc.getContext("2d")!, GW = 96, GH = 54, grid = new Float32Array(GW * GH * 4);
const out = document.createElement("canvas"); [out.width, out.height] = [W, H]; const ox = out.getContext("2d")!;
(window as any).draw = async (t: number) => {
  const n = Math.round(t * FPS), c = camera(t), k = cover ? +(c.wide < 56000) : cl(Math.log(FROM / c.wide) / Math.log(FROM / TO)), w = k * k * (3 - 2 * k), [F, N] = [await plate("far", n), await plate("near", n)];
  const pf = (F ?? N)!.river, pn = (N ?? F)!.river, f = F ? pf : pn, r = N ? pn : pf, at = f.map((p, i) => [p[0] + (r[i]![0] - p[0]) * w, p[1] + (r[i]![1] - p[1]) * w] as Pt);
  // How far each picture has to be bent here: the river's own points decide near the river, and it dies away from there.
  // Added up from soft bumps on those points, whose heights are corrected until the bent line meets the other within a pixel.
  const s2 = 2 * (6000 / (c.wide / W)) ** 2, d = r.map((p, i) => [p[0] - f[i]![0], p[1] - f[i]![1]] as Pt), co = d.map(() => [0, 0] as Pt);
  const field = (x: number, y: number): Pt => { let g = 0.05, a = 0, b = 0; for (let m = 0; m < at.length; m++) { const e = ((x - at[m]![0]) ** 2 + (y - at[m]![1]) ** 2) / s2; if (e > 14) continue; const v = Math.exp(-e); g += v; a += v * co[m]![0]; b += v * co[m]![1]; } return [a / g, b / g]; };
  if (w > 0 && w < 1) for (let turn = 0; turn < 10; turn++) { const now = at.map((p) => field(...p)); co.forEach((q, i) => { q[0] += d[i]![0] - now[i]![0]; q[1] += d[i]![1] - now[i]![1]; }); }
  for (let j = 0, q = 0; j < GH; j++) for (let i = 0; i < GW; i++, q += 4) { const [a, b] = field(((i + 0.5) / GW) * W, ((j + 0.5) / GH) * H); grid[q] = -a * w; grid[q + 1] = -b * w; grid[q + 2] = a * (1 - w); grid[q + 3] = b * (1 - w); }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); const land = page ? await plate("bare", n) : null; for (const [i, p] of [[0, F ?? N], [1, N ?? F], [4, land ?? F ?? N]] as const) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p!.im); }
  gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GW, GH, 0, gl.RGBA, gl.FLOAT, grid);
  // Red: the river itself for the page. Green: a wide soft lane along it, in which the clouds stay open.
  rx.globalCompositeOperation = "source-over"; rx.filter = "none"; rx.fillStyle = "#000"; rx.fillRect(0, 0, W, H); rx.globalCompositeOperation = "lighter"; rx.lineJoin = rx.lineCap = "round"; const line = new Path2D(); at.forEach((p, i) => (i ? line.lineTo(...p) : line.moveTo(...p)));
  rx.filter = "blur(1.6px)"; rx.strokeStyle = "#f00"; rx.lineWidth = 5 + 11 * sm(-c.wide, -120000, -30000); rx.stroke(line); rx.filter = "blur(34px)"; rx.strokeStyle = "#0f0"; rx.lineWidth = 105; rx.stroke(line);
  gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, rc);
  const cx = at[CROSSING]!, box = N?.box ?? [-9e4, -9e4, 9e4, 9e4];
  gl.uniform2f(U("size"), W, H); gl.uniform2f(U("cam"), c.x / 1000, c.y / 1000); gl.uniform4fv(U("box"), box); gl.uniform1f(U("w"), w); gl.uniform1f(U("wide"), c.wide / 1000); gl.uniform1f(U("t"), t); gl.uniform1f(U("page"), +page); gl.uniform1f(U("cover"), +cover); gl.uniform2f(U("heart"), ...cx); gl.uniform2f(U("heart2"), ...cx);
  gl.uniform1f(U("burnIn"), 1150 * sm(t, 0.35, 1.9) ** 1.25); gl.uniform1f(U("burnOut"), 1250 * sm(t, 3.75, 5.3) ** 1.35);
  gl.drawArrays(gl.TRIANGLES, 0, 3); ox.drawImage(canvas, 0, 0);
  ox.font = "7px sans-serif"; ox.textAlign = "right"; ox.fillStyle = "rgba(230,214,172,.55)"; ox.fillText("produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved", W - 6, H - 5);
  const url = out.toDataURL("image/png"); return url.slice(url.indexOf(",") + 1);
};
