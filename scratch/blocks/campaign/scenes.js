const M=window.W.march,W=window.W,V0={x:90,y:0,width:2000},VR={x:190,y:-10,width:1760},VM={x:-40,y:200,width:1080};
const LIFE={towns:1,villages:1,ports:1,ships:1,roads:1,fields:1,mines:1,geo:1,clouds:.6};const Rec={rs:6,border:.0052};
const cityP=k=>CITY[k].at;const at=(x,y)=>M.near(x,y);const sNC=0,sSag=at(...cityP('saguntum')),sEb=at(...g('dertosa')),sPy=at(...g('pertus')),sRh=at(...g('arausio')),sIs=at(...g('gren')),sTa=M.l;
window.sizes=(c,un,x={})=>map(V0,9,{city:c,...Rec,border:un*.28,geo:1,units:[{x:-255,y:95,w:un,h:.5}],hero:{x:-205,y:135,w:un*1.15},...x});
const still={
 s0:()=>map(V0,9,{city:.083,full:1,units:[{x:-255,y:95,w:.045,h:.5}],hero:{x:-190,y:150,w:.05},tree:.0062,nk:1.25,rs:0}),
 s1:()=>sizes(.052,.03),s2:()=>sizes(.034,.02),s3:()=>sizes(.02,.013,{nk:.85}),
 s4:()=>map({x:-330,y:-110,width:640},9,{city:.05,...Rec,...LIFE,units:[{x:M.at(sEb-55).x,y:M.at(sEb-55).y,w:.024,h:.95}],hero:{x:M.at(sEb-25).x,y:M.at(sEb-25).y,w:.028}}),
 r1:()=>map(VR,9,{city:.034,rs:1,geo:1}),r2:()=>map(VR,9,{city:.034,rs:2,geo:1}),r3:()=>map(VR,9,{city:.034,rs:3,geo:1}),r4:()=>map(VR,9,{city:.034,rs:4,border:.0085,bh:.6,geo:1}),r5:()=>map(VR,9,{city:.034,rs:5,l:'night',lights:.8,geo:1}),r6:()=>map(VR,9,{city:.034,rs:6,border:.0055,geo:1}),
 r7:()=>map({x:-160,y:90,width:620},9,{city:.05,...Rec,border:.0075,...LIFE}),
 m1:()=>map(VM,9,{city:.036,...Rec,towns:1,geo:1,roads:1,paint:[arrow(M,at(-200,60),sTa,{dash:1,a:.55,w:10}),arrow(M,20,at(-215,55),{w:13}),arrow(W.fleet,0,W.fleet.l,{sd:'R',w:11})]}),
 m2:()=>map(VM,9,{city:.036,...Rec,towns:1,geo:1,roads:1,paint:[dash(M,sRh,sTa,{c:'#cfe3c4'}),road(M,0,sRh,{w:4.6}),stones(M,sSag,sRh,9)],columns:[{way:M,s:sRh,p:.0062,n:42}],hero:{x:M.at(sRh+34).x,y:M.at(sRh+34).y,w:.027}}),
 m3:()=>map(VM,9,{city:.036,...Rec,towns:1,geo:1,roads:1,paint:[chev(M,30,sTa-10),chev(W.fleet,10,W.fleet.l-12,{c:'#e07a68'})]}),
 m4:()=>map(VM,9,{city:.036,...Rec,towns:1,geo:1,roads:1,paint:[dash(M,0,sTa,{c:'#cfe3c4',w:2.2})],units:[[sEb,.036,.9],[sPy-22,.0275,.9],[sRh,.024,.9],[sTa,.0175,.3]].map(([s,w,h])=>({x:M.at(s).x,y:M.at(s).y,w,h})),over:[({x,P,un,TX})=>[[sEb,'90.000',.036],[sPy-22,'50.000',.0275],[sRh,'38.000',.024],[sTa,'20.000',.0175]].forEach(([s,n,w])=>{const q=P(M.at(s).x,M.at(s).y);TX(x,n,q[0]-un*(18+w*640),q[1]-un*8,19*un,'#f1d79a',{al:'right'})})]}),
 l1:()=>map({x:-60,y:180,width:900},9,{city:.042,...Rec,...LIFE,columns:[{way:M,s:at(...g('nemausus')),p:.0058,n:36}],hero:{x:M.at(at(...g('nemausus'))+30).x,y:M.at(at(...g('nemausus'))+30).y,w:.026}}),
 l2:()=>map({x:800,y:140,width:760},9,{city:.05,...Rec,...LIFE}),
 l3:()=>map({x:-425,y:-330,width:330},9,{city:.075,...Rec,border:.008,...LIFE,ships:.7,villages:.6,towns:.7}),
 l4:()=>map({x:740,y:120,width:900},9,{city:.044,rs:5,...LIFE,villages:.6,clouds:0,l:'night',lights:1}),
 t1:()=>map(VR,9,{city:.034,...Rec,geo:0,spot:{rings:G.years['218'].filter(a=>a.side==='carthage').map(a=>a.ring),blur:9}}),
 t2:()=>map({x:120,y:260,width:1000},9,{city:.04,...Rec,towns:1,roads:1,geo:0,fog:[[60,470,250,150,1],[-90,360,190,110,1],[160,390,160,90,1]],fleet:[0,1,2,3].map(i=>({x:158+i*22,y:222+(i&1)*14,s:.02,h:Math.PI*.93})),over:[({x,P,un,TX})=>{const q=P(40,430);TX(x,'WO IST HANNIBAL?',q[0],q[1],24*un,'#ece0c4',{sp:.16})}]}),
 t3:()=>map({x:640,y:210,width:900},9,{city:.045,...Rec,towns:1,roads:1,geo:0,...scars(1)}),
 t5:()=>map({x:560,y:330,width:820},9,{city:.045,...Rec,...LIFE,ships:0,snow:15,clouds:.8}),
 t4:()=>map({x:-20,y:210,width:1000},9,{city:.04,...Rec,towns:1,roads:1,geo:0,hero:{x:M.at(sRh).x-20,y:M.at(sRh).y,w:.03},pieces:[{x:150,y:425,w:.024,letter:1}],paint:[dash(way([[g('mediolanum')[0],g('mediolanum')[1]],[310,470],[200,455],[110,400],[62,345]]),0,420,{c:'#f1d79a',w:2.6})]}),
 // Saguntum on its own, under siege, burning (docs/design/sieges-and-cities.md): c1, c2, c3
 c1:()=>sagunt(),c2:()=>sagunt({units:1}),c3:()=>sagunt({units:1,burn:{saguntum:1}}),
};
// where battles were, 218 to 216: broken blocks stay on the map
const BT=[['Ticinus',9.0,45.2,346,520-49,-1],['Trebia',0,0,404,447,-1],['Trasimenischer See',0,0,640,275,1],['Cannae',0,0,1000,86,1]];
function scars(a){const B=[];BT.forEach(([n,,,x,y],j)=>{for(let i=0;i<15;i++){const an=H(i,j)*6.28,r=9*Math.sqrt(H(i,j+4));B.push({sd:i%5<1?'C':'R',x:x+Math.cos(an)*r*1.25,y:y+Math.sin(an)*r,h:an*3,s:4.2,z:-1,o:{dead:1,roll:(H(i,j+7)-.5)*1.4,pitch:(H(i,j+8)-.5)*1.4}})}});return{blocks:B,swords:BT.map(b=>[b[3],b[4]+13,.026,a]),over:[({x,P,un,TX})=>BT.forEach(([n,,,X,Y])=>{const q=P(X,Y-13);TX(x,n,q[0],q[1]+10*un,14*un,'#ece0c4')})]}}
const sagunt=(o={})=>{const C=CITY.saguntum.at,w=190,r=.84*w;return map({x:C[0]+8,y:C[1]+2,width:w},9,{w:1280,city:.05,focus:{saguntum:4.2},nk:.75,towns:1,roads:1,villages:1,...Rec,year:'219',year0:'219',sides:{saguntum:'S'},...o,
 units:o.units?[[2.75,.85],[3.7,.9],[1.85,.9],[4.55,.85]].map(([a,k])=>({x:C[0]+Math.cos(a)*.2*r*k,y:C[1]+Math.sin(a)*.2*r*k,w:.06,h:Math.PI-a})):[]})};
window.still=n=>still[n]();
// ---- clips, 1280 x 720
const S1={w:1280,ss:1.1,shadow:2048};const lab=(s,px,yy)=>({x,un,w,TX})=>TX(x,s,w/2,yy*un,px*un,'#f1d79a',{sp:.12});
const fade=(t,a,b)=>ez((t-a)/.5)*(1-ez((t-b)/.5));
const cap=(t,L)=>({x,un,w,TX})=>L.forEach(([a,b,s])=>{const k=fade(t,a,b);if(k<=0)return;x.globalAlpha=k;TX(x,s,w/2,54*un,28*un,'#f1d79a',{sp:.08});x.globalAlpha=1});
const clip={
 march:[16,t=>{const X0=cl((t-.2)/14.6),K=.15,u=X0<K?X0*X0/(2*K*(1-K)):X0<1-K?(X0-K/2)/(1-K):1-(1-X0)**2/(2*K*(1-K)),s=mix(sSag-10,sTa,u),p=M.at(s),q=M.at(Math.min(M.l,s+70)),w0=mix(860,700,ez(t/8));const n=Math.round(mix(60,15,cl((s-sEb)/(sTa-sEb))));const ST=[[sEb,'90.000'],[sPy,'50.000'],[sRh,'38.000'],[sTa,'20.000']];
  return map({x:mix(-250,q.x,ez(t/3))+20,y:mix(20,q.y,ez(t/3))-10,width:w0},t,{...S1,city:.046,...Rec,...LIFE,geo:.9,paint:[dash(M,s,sTa,{c:'#cfe3c4',w:2.4}),road(M,0,s,{w:4.4})],columns:[{way:M,s,p:.0074,n}],hero:{x:M.at(s+.035*w0).x,y:M.at(s+.035*w0).y,w:.032},snow:t>9?0:0,over:[({x,P,un,TX})=>ST.forEach(([a,n])=>{const k=ez((s-a+4)/18);if(k<=0)return;const z=M.at(a),b=P(z.x,z.y);x.globalAlpha=k;x.fillStyle='#efe2bf';x.strokeStyle='#0c0a0a';x.lineWidth=2*un;x.beginPath();x.arc(b[0],b[1],4.5*un,0,7);x.fill();x.stroke();TX(x,n,b[0]+un*mix(40,26,k),b[1]+un*30,21*un,'#f1d79a',{al:'left'});x.globalAlpha=1})]})}],
 search:[17,t=>{const c=ez((t-1.5)/3.5),d=ez((t-8.6)/2.6),w=mix(mix(1650,900,c),720,d),x=mix(mix(330,300,c),150,d),y=mix(mix(60,310,c),400,d);const f=cl((t-1.6)/6.6),fl=W.fleet,ga=cl((t-9.3)/3);const lift=1-ga;const s=mix(at(...g('nemausus')),sIs,cl((t-1)/15));
  const camp=[M.at(sRh).x-8,M.at(sRh).y-6];return map({x,y,width:w},t,{...S1,city:mix(.036,.046,c),...Rec,towns:1,roads:1,ports:c>.5?1:0,geo:0,fleet:[0,1,2,3,4,5].map(i=>{const p=fl.at(Math.max(0,f*fl.l-i*15)),n=Math.cos(p.h),k=(i&1?1:-1)*5;return{x:p.x-Math.sin(p.h)*k,y:p.y+n*k,h:p.h,s:.021}}).filter(q=>t>.5),paint:[dash(fl,0,f*fl.l,{c:'#e8b0a4',w:2}),...(ga>.05?[road(M,at(...g('nemausus')),s,{w:4.2})]:[])],camps:ga>.05?[[...camp,.03]]:[],
   columns:ga>.05?[{way:M,s,p:.007,n:33}]:[],hero:ga>.05?{x:M.at(s+26).x,y:M.at(s+26).y,w:.032}:null,fog:lift>.01?[[60,480,300,170,cl((t-1.2)/1.6)*lift],[-110,370,220,130,cl((t-1.4)/1.6)*lift],[170,400,170,100,cl((t-1.6)/1.6)*lift]]:[],
   over:[cap(t,[[.3,3.2,'Rom schickt eine Flotte'],[5,9,'Wo ist Hannibal?'],[12,16.4,'Das Lager ist leer']])]})}],
 realms:[13,t=>{const r1=cl((t-.8)/3.9)*960,r2=cl((t-8.4)/2.4)*420,ph=t<6.2?0:1;const nc=cityP('carthago_nova'),sg=cityP('saguntum');const gad=g('gades');const z=ez((t-5.2)/1.6),z2=ez((t-8)/2);const v={x:mix(mix(-480,-340,z),-250,z2),y:mix(mix(-190,-120,z),20,z2),width:mix(mix(1150,620,z),760,z2)};
  const fire=t>6.2&&t<8.6;return map(v,t,{...S1,city:mix(.04,.055,z),...Rec,border:.007,year:ph?'218':'219',year0:ph?'219':'238',grow:ph?[...sg,r2]:[...gad,r1],borderT:ph?(t>8.4?Math.max(520,300+r2):520):r1,geo:1,towns:1,ships:1,roads:0,sides:{saguntum:t>8.4?'C':'S'},
   units:t>5.9&&t<8.8?[0,1,2,3].map(i=>{const a=[2.6,3.7,1.7,4.6][i],r=34;return{x:sg[0]+Math.cos(a)*r,y:sg[1]+Math.sin(a)*r,w:.02*ez((t-5.9-i*.2)/.5)*(1-ez((t-8.3)/.5)),h:-a}}).filter(q=>q.w>.001):[],fire:fire?[[sg[0]-4,sg[1],.008],[sg[0]+7,sg[1]+2,.007]]:[],over:[cap(t,[[.2,4.8,'237 bis 219 v. Chr.: Spanien'],[5.8,8.2,'219: Sagunt fällt'],[8.8,12.4,'218: über den Ebro']])]})}],
 voices:[13,t=>{const L=[['carthage',.8,3.8],['rome',4.2,7.2],['massalia',7.6,10.2]];const F={},D=[];let a=0;L.forEach(([k,b,c])=>{const q=ez((t-b)/.6)*(1-ez((t-c)/.6));F[k]=1+1.15*q;if(q>.01)D.push([...cityP(k),.10*(.5+.5*q)]);a=Math.max(a,q)});
  return map({x:mix(420,360,t/13),y:mix(-60,-10,t/13),width:1500},t,{...S1,city:.036,...Rec,ships:1,geo:0,focus:F,spot:a>.01?{a:.72*a,discs:D,blur:26}:null,paint:t>7.4?[dash(way([cityP('massalia'),[190,180],[330,72],[421,42],[560,60],cityP('rome')]),0,cl((t-9.6)/2)*640,{c:'#f1d79a',w:2.6})]:[],pieces:t>9.6?[(()=>{const p=way([cityP('massalia'),[190,180],[330,72],[421,42],[560,60],cityP('rome')]);const q=p.at(p.l*cl((t-9.6)/2.6)*.96);return{x:q.x,y:q.y,w:.024,sd:'R',letter:1}})()]:[]})}],
 life:[10,t=>map({x:mix(-330,-40,ez(t/10)),y:mix(-190,190,ez(t/10)),width:mix(520,640,t/10)},t,{...S1,city:.052,...Rec,...LIFE,ships:1.1,geo:1,fire:[[-300,-60,.004],[-150,140,.004],[20,260,.004]]})],
};
window.dur=n=>clip[n][0];window.frame=(n,t)=>clip[n][1](t);
