import{style,T,H,cl,mix,e,engine,grid,groundMesh,tex,two,U,NOISE,grain,leaves,stones,toon,blockMesh,inst,merge,treeGeo,rect,box}from'../engine.js';import*as K from'./kit.js';
const f32=async n=>new Float32Array(await(await fetch(n)).arrayBuffer()),m=await(await fetch('/bin/saguntum/sag.json')).json(),Z=await f32('/bin/saguntum/sag.z.f32'),D=await f32('/bin/saguntum/sag.d.f32');
const EX=1.8,hz=grid(m,Z),riv=grid(m,D);export const ht=(x,y)=>(hz(x,y)-45)*EX;
export const WALL=[[-690,-72],[-700,150],[-560,240],[-380,222],[-160,232],[80,222],[250,205],[392,172],[424,60],[380,-62],[250,-128],[0,-158],[-200,-124],[-400,-92]];
// walking this list the outside is on the left
export const W=K.line(WALL,true);const CIT=[[-440,40],[-330,78],[-190,62],[-150,-20],[-210,-82],[-390,-66]];export const C=K.line(CIT,true);
const inP=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
const near=(ln,x,y)=>{let b=1e9;for(let s=0;s<ln.L;s+=12){const p=ln.at(s);b=Math.min(b,Math.hypot(p.x-x,p.y-y))}return b};
export const E=engine();const S=E.scene;const mat=toon(),wallMat=stones(toon()),leafMat=leaves(toon());
// the trodden ground: town floor, streets, camps, ways; painted once
const fc=document.createElement('canvas');fc.width=1600;fc.height=1200;const fx=fc.getContext('2d');fx.fillStyle='#000';fx.fillRect(0,0,1600,1200);fx.setTransform(.5,0,0,-.5,800,600);fx.filter='blur(5px)';fx.fillStyle='rgba(255,255,255,.62)';fx.beginPath();WALL.forEach((p,i)=>i?fx.lineTo(...p):fx.moveTo(...p));fx.fill();export const dirt=(x,y,r,a=.7,ry=r)=>{fx.fillStyle=`rgba(255,255,255,${a})`;fx.beginPath();fx.ellipse(x,y,r,ry,0,0,7);fx.fill()};const way=(P,w,a=.8)=>{fx.strokeStyle=`rgba(255,255,255,${a})`;fx.lineWidth=w;fx.lineJoin=fx.lineCap='round';fx.beginPath();P.forEach((p,i)=>i?fx.lineTo(...p):fx.moveTo(...p));fx.stroke()};
const CAMPS=[[-640,-520,170,95],[60,-560,170,100],[-420,1010,170,90],[700,-120,130,150]];
CAMPS.forEach(c=>dirt(c[0],c[1],c[2]*1.05,.75,c[3]*1.05));way([[-630,-430],[-600,-270],[-560,-130]],120,.55);way([[60,-460],[20,-300],[0,-180]],40,.5);way([[-1300,150],[-1000,40],[-730,40]],40,.5);way([[620,-60],[440,30]],50,.5);way([[-1600,-420],[-1130,-330],[-600,-420],[0,-480],[600,-420],[1600,-600]],14,.6);way([[-420,900],[-300,560],[-200,300]],22,.5);
const ftx=new T.CanvasTexture(fc);ftx.flipY=false;
const N=m.w*m.h,dt=new Uint8Array(N);for(let i=0;i<N;i++)dt[i]=Math.max(0,Math.min(255,128+D[i]));const dtx=new T.DataTexture(dt,m.w,m.h,T.RedFormat);dtx.magFilter=dtx.minFilter=T.LinearFilter;dtx.needsUpdate=true;
const gm=two(new T.MeshLambertMaterial({color:0xffffff}),q=>{Object.assign(q.uniforms,U,{dt:{value:dtx},ft:{value:ftx}});q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;varying vec3 wn;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;wn=normal;');q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 wp;varying vec3 wn;uniform float tm;uniform sampler2D dt,ft;${NOISE}`).replace('#include <map_fragment>',`{vec2 uv=vec2((wp.x+1600.)/3200.,(wp.z+1200.)/2400.);float d=(texture2D(dt,uv).r*255.-128.);float ft1=texture2D(ft,uv).r;vec2 w=wp.xz/1.5;
float n=fb(w/7.),b=fb(vec2(w.x/3.,w.y/9.)+4.),l=fb(w/42.+9.);vec3 c=mix(vec3(.100,.098,.052),vec3(.058,.066,.036),smoothstep(.35,.65,fb(w/90.+2.)));c*=.42+.55*n+.42*b+.5*(l-.4);c=mix(c,vec3(.135,.11,.072),smoothstep(.50,.70,fb(w/31.+20.))*.6);
c*=.82+.36*n1(vec2(w.x*1.6,w.y*.9));
float sl=1.-normalize(wn).y;float rk=smoothstep(.13,.20,sl+(fb(w/23.)-.5)*.12);vec3 K=mix(vec3(.085,.080,.086),vec3(.225,.205,.175),fb(vec2(w.x/8.+w.y/14.,wp.y/3.4)));K*=.72+.5*smoothstep(.3,.7,fb(w/9.+7.));K=mix(K,K*vec3(.80,.92,.68),smoothstep(.55,.75,fb(w/48.+31.))*.7);K*=.8+.4*n1(w/1.7);c=mix(c,K,rk);
c=mix(c,vec3(.115,.098,.072)*(.6+.75*n)*(.8+.3*b),smoothstep(.12,.55,ft1+.25*(n-.5))*(1.-rk*.6));
c=mix(c,vec3(.17,.145,.10)*(.7+.6*n),1.-smoothstep(2.,12.,d+10.*(n-.5)));vec2 F=vec2(w.x*.9+w.y*.2,w.y*.9-w.x*.2);vec3 A=mix(vec3(.030,.058,.088),vec3(.062,.118,.158),fb(vec2(F.x/26.-tm*.35,F.y/6.)));A+=vec3(.26,.31,.35)*step(.84,n1(vec2(F.x/16.-tm*.55,F.y/1.5)))*step(.45,n1(F/40.));c=mix(A,c,smoothstep(-1.,1.5,d+2.*(n1(w/2.)-.5)));diffuseColor.rgb=c*1.6;}`);grain(q,{unit:'1.15',slope:[.10,.22],amount:style.finish.grain.close,mask:'smoothstep(-1.,2.,texture2D(dt,vec2((wp.x+1600.)/3200.,(wp.z+1200.)/2400.)).r*255.-128.)'})});
S.add(groundMesh(m,ht,gm));
// ---- walls. The breach stands on the west side: three towers and the wall between them
const LW=W.L,sB0=LW-297,sB1=LW-22;// west wall runs from (-690,-72) up to (-700,150)
export const BW=K.line([[-690,-72],[-545,-108],[-400,-92]],false);
const body=K.wall(W,ht,{s0:0,s1:sB0});export const top=body.top;const stat=[body.g];
const TW=[];const nT=[90,185,300,405,520,640,745,860,975,1090,1200,1330,1450,1560,1690,1800,1920,2030,2140];
nT.filter(s=>s<sB0-30).forEach((s,i)=>{const p=W.at(s);TW.push(s);stat.push(K.tower(p.x,p.y,ht(p.x,p.y),{ry:-p.h,h:30+4*H(i,3),w:17}))});
const cw=K.wall(C,ht,{H:17,W:8,seed:5});export const ctop=cw.top;stat.push(cw.g);for(let s=0;s<C.L;s+=C.L/7){const p=C.at(s);stat.push(K.tower(p.x,p.y,ht(p.x,p.y),{ry:-p.h,h:33,w:16}))}
export const HUGE=[-690,-72];stat.push(K.tower(HUGE[0]-6,HUGE[1]-4,ht(...HUGE),{w:32,h:56,ry:.12}));
{const g=K.temple();const q=[-290,2];g.rotateY(.2);g.translate(q[0],ht(...q)+4,-q[1]);stat.push(g)}
for(const[x,y,k]of[[-370,10,3],[-235,-35,8],[-360,-32,12],[-225,30,17],[-405,10,21]]){const g=K.house(26,15,11,k*7+3,1);g.rotateY(H(k)*.6);g.translate(x,ht(x,y),-y);stat.push(g)}
// houses along the slope, on terraces, none on the ways, in the citadel or by the walls
const slope=(x,y)=>[ht(x+8,y)-ht(x-8,y),ht(x,y+8)-ht(x,y-8)];let nh=0;export const HS=[];const taken=[];
for(let y=230;y>-160;y-=19)for(let x=-690;x<420;x+=17){const k=x*3+y*7,X=x+(H(k)-.5)*7+((y/19|0)%2)*8,Y=y+(H(k,1)-.5)*5;if(!inP(WALL,X,Y)||near(W,X,Y)<19||inP(CIT,X,Y)||near(C,X,Y)<17)continue;const st=Math.abs((X+40*Math.sin(Y/60))%92);if(st<9||Math.hypot(X+90,Y-90)<38||Math.hypot(X+585,Y-40)<44)continue;if(X<-425&&Y<48)continue;const[a,b]=slope(X,Y);if(Math.hypot(a,b)>16)continue;if(H(k,4)<.1)continue;const l=11+5*H(k,5),w=8.5+3*H(k,6),h=6+3.5*H(k,7);const an=Math.hypot(a,b)>2.5?Math.atan2(b,a)+Math.PI/2:H(k,8)*.3;HS.push({x:X,y:Y,k,l,w,h,an})}
HS.forEach(q=>{const g=K.house(q.l,q.w,q.h,q.k);g.rotateY(q.an);g.translate(q.x,ht(q.x,q.y),-q.y);stat.push(g)});
const add=g=>{const o=new T.Mesh(g,wallMat);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;S.add(o);return o};
add(merge(stat));
// the part that falls
export const FALL=[];const pw=K.wall(BW,ht,{H:20,W:10,out:-1});export const btop=pw.top;const bl=BW.L;
const part=(a,b)=>{const g=K.wall(BW,ht,{H:20,W:10,out:-1,s0:a,s1:b,seed:a}).g;const p=BW.at((a+b)/2);g.translate(-p.x,-ht(p.x,p.y),p.y);const o=add(g);o.position.set(p.x,ht(p.x,p.y),-p.y);FALL.push({o,p,kind:0});return o};
const TS=[78,146,214];part(52,69);part(87,137);part(155,205);TS.forEach((s,i)=>{const p=BW.at(s),g=K.tower(0,0,0,{ry:-p.h,w:18,h:36});const o=add(g);o.position.set(p.x,ht(p.x,p.y),-p.y);FALL.push({o,p,kind:1})});add(K.wall(BW,ht,{H:20,W:10,out:-1,s0:223,s1:bl}).g);add(K.wall(BW,ht,{H:20,W:10,out:-1,s0:0,s1:52}).g);
{const p=BW.at(bl);add(K.tower(p.x,p.y,ht(p.x,p.y),{w:19,h:36,ry:.3}))}
const RB=[];for(let i=0;i<420;i++){const s=48+H(i,1)*176,q=(H(i,2)+H(i,3)-1)*30,p=BW.at(s),x=p.x,y=p.y+q-6;RB.push({x,y,z:ht(x,y)+1+Math.max(0,6-Math.abs(q)*.3)*H(i,4),s:1.3+4.6*H(i,5)**2,h:i,a:i,k:.75+.5*H(i,6),d:H(i,7)})}
const rub=inst(S,K.rock(1),RB,mat);
/** u 0 standing, 1 down */
export const breach=(t)=>{FALL.forEach((f,i)=>{const d=[.35,.9,1.5,.1,.7,1.3][i],u=cl((t-d)/1.1),q=u*u;f.o.rotation.set((f.kind?.9:.6)*q,0,(i%2?1:-1)*.12*q);f.o.position.y=ht(f.p.x,f.p.y)-(f.kind?34:22)*q;f.o.position.z=-f.p.y+(f.kind?16:8)*q;f.o.visible=u<1});rub.set(t<=0?[]:RB.filter(r=>t>r.d*1.4+.5).map(r=>({...r,z:r.z+Math.max(0,8*(1-(t-r.d*1.4-.5)*3))})))};breach(-1);
// ---- outside: trees, camps, works
const TR=[[],[],[],[]];for(let i=0;i<2600;i++){const x=-1580+H(i,1)*3160,y=-1180+H(i,2)*2360;const cl2=Math.sin(x/140+3)*Math.sin(y/110)+Math.sin(x/61)*Math.sin(y/73+1)*.6;if(cl2<.25||riv(x,y)<14||near(W,x,y)<95||inP(WALL,x,y)||CAMPS.some(c=>Math.hypot((x-c[0])/c[2],(y-c[1])/c[3])<1.35)||(x>-860&&x<-330&&y>-420&&y<-60)||(x>420&&x<720&&Math.abs(y)<170)||(x>600&&x<1200&&y>-800&&y<-480))continue;TR[i&3].push({x,y,z:ht(x,y)-1,s:11+9*H(i,3),h:i,k:.6+.6*H(i,4)})}TR.forEach((l,k)=>inst(S,treeGeo(k),l,leafMat));
const tn=[],st=[];CAMPS.forEach((c,n)=>{for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){const x=c[0]+i*c[2]/5.2,y=c[1]+j*c[3]/4.2;if(i===0||j===0||Math.hypot(i/4.4,j/3.4)>1.05)continue;tn.push({x,y,z:ht(x,y),s:1.15,h:n+(H(i,j+n)-.5)*.25,k:.85+.3*H(i*7+j,n)})}for(let a=0;a<6.28;a+=9/(c[2]*1.1)){if(Math.abs(Math.sin(a*1+n))<.07)continue;const x=c[0]+Math.cos(a)*c[2]*1.12,y=c[1]+Math.sin(a)*c[3]*1.12;st.push({x,y,z:ht(x,y)-.5,s:1.5,h:a,k:.8+.4*H(a*99|0)})}});inst(S,K.tent(),tn,mat);inst(S,K.stake(),st,mat);
export const M={vin:inst(S,K.vinea(),Array(40).fill({x:0,y:0,z:-99,s:1}),mat),ram:inst(S,K.ram(),Array(6).fill({x:0,y:0,z:-99,s:1}),mat),tow:inst(S,K.siegeTower(),Array(3).fill({x:0,y:0,z:-99,s:1}),mat),st:inst(S,K.engine2(0),Array(12).fill({x:0,y:0,z:-99,s:1}),mat),bo:inst(S,K.engine2(1),Array(12).fill({x:0,y:0,z:-99,s:1}),mat),man:inst(S,K.mantlet(),Array(40).fill({x:0,y:0,z:-99,s:1}),mat)};
export const put=blockMesh(S,5000);export{K,inP,near,dirt as soil,ftx,S,mat,riv};
