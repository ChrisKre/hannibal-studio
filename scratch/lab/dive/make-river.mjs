/** node make-river.mjs: writes river.ts from both built stages. The line numbers of the two rivers (162 and 930 points) belong to today's builds. */
import {forward,inverse} from "../../../src/map/projection.ts";import {readFileSync as r,writeFileSync as w} from "node:fs";
const ROOT = new URL("../../../", import.meta.url).pathname;
const g=(s)=>JSON.parse(r(`${ROOT}data/cache/map/${s}/rivers.json`)), st=(s)=>JSON.parse(r(`${ROOT}data/cache/map/${s}/stage.json`)).projection;
const A=st("campaign"),B=st("rhone-crossing");
const F=g("campaign").lines.filter(l=>l.points.length==162).map(l=>l.points.map(p=>forward(B,...inverse(A,...p))))[0];
const N=g("rhone-crossing").lines.filter(l=>l.points.length==930)[0].points;
// places on both lines that mean the same: [far km], [near km]
const pairs=[[[3,21],[3,21]],[[9,12],[8,14]],[[10,10],[8,8]],[[-1,1],[1,3]],[[-3,-2],[-4,-1.5]],[[-4,-8],[-8,-4]],[[-2,-11],[-6,-11]],[[-3,-16],[-8,-16]],[[-8,-20],[-8,-21]],[[-15,-16],[-10,-26]],[[-19,-19],[-7.4,-28.9]]];
const near=(L,[x,y],from)=>{let b=from,d=1e18;for(let i=from;i<L.length;i++){const e=Math.hypot(L[i][0]-x*1e3,L[i][1]-y*1e3);if(e<d)d=e,b=i}return b};
const cut=(L,a,b,n)=>{const s=[0];for(let i=a+1;i<=b;i++)s.push(s.at(-1)+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return Array.from({length:n},(_,k)=>{const t=s.at(-1)*k/n;let j=s.findIndex(v=>v>t);if(j<1)j=1;const u=(t-s[j-1])/((s[j]-s[j-1])||1),p=L[a+j-1],q=L[a+j]??p;return[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u].map(Math.round)})};
let i=0,j=0;const far=[],nr=[],idx=pairs.map(([f,n])=>{i=near(F,f,i);j=near(N,n,j);return[i,j]});console.log(JSON.stringify(idx));
for(let k=1;k<idx.length;k++){far.push(...cut(F,idx[k-1][0],idx[k][0],10));nr.push(...cut(N,idx[k-1][1],idx[k][1],10))}
const L=g("campaign").lines.map(l=>({k:Math.max(...l.km2),p:l.points.map(p=>forward(B,...inverse(A,...p)))}));
let up=[];let head=[far[0][0],far[0][1]];for(let k=0;k<6;k++){const l=L.filter(l=>l.k>25000&&l.p[0][1]>head[1]+500&&Math.hypot(l.p.at(-1)[0]-head[0],l.p.at(-1)[1]-head[1])<4500).sort((a,b)=>b.k-a.k)[0];if(!l)break;up.unshift(...l.p.filter((_,i)=>i%6==0));head=l.p[0];if(head[1]>90000)break}
const thin=up.map(p=>p.map(Math.round));console.log("up",thin.length,thin[0]);
const o0=[nr[0][0]-far[0][0],nr[0][1]-far[0][1]],down=F.slice(idx.at(-1)[0]).filter((_,i)=>i%3==0).concat([[-17318,-33326],[-23419,-39322],[-25452,-41321],[-25470,-43337],[-24488,-46369],[-25513,-48377]]).map(p=>p.map(Math.round)),e=[N.at(-1)[0]-down[0][0],N.at(-1)[1]-down[0][1]].map(Math.round);
const HEAD=thin.length;nr.unshift(...thin.map(p=>[p[0]+o0[0],p[1]+o0[1]]));far.unshift(...thin);far.push(...down);nr.push(...down.map(p=>[p[0]+e[0],p[1]+e[1]]));console.log("cross",HEAD+62);
w(ROOT + "scratch/lab/dive/river.ts",`/**\n * The Rhône as each of the two maps draws it, in metres of rhone-crossing, point by point the same places. Read from both\n * stages' rivers.json; which bend answers to which was chosen by hand at ${pairs.length} places, and between them the length along the river decides.\n */\n/** The point nearest to the crossing. Above and below the close map's land the far line is only shifted. */\nexport const CROSSING = ${HEAD+62};\nexport const RIVER = {\n  far: ${JSON.stringify(far)},\n  near: ${JSON.stringify(nr)},\n};\n`);
