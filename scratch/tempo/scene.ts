import { writeFileSync, readFileSync } from "node:fs";
import { BOATS, world, END } from "/home/user/clip/src/scene/tempo-fight.ts";
import { blockGround, footing } from "/home/user/clip/src/scene/block-ground.ts";
const dir="/home/user/clip/data/cache/map/rhone-crossing/";
const g=blockGround(JSON.parse(readFileSync(dir+"stage.json","utf8")),new Uint8Array(readFileSync(dir+"relief.bin")),JSON.parse(readFileSync(dir+"rivers.json","utf8")));
const on=footing(g);
const r=(p:number[])=>p.map(v=>Math.round(v));
const bank=(a:number)=>{for(let d=200;d>-600;d-=5){const [x,y]=world(a,d); if(on.shore(x,y)<0)return d;} return NaN;};
const west=(a:number)=>{let d=bank(a)-20; for(;d>-3000;d-=5){const [x,y]=world(a,d); if(on.shore(x,y)>0)return d;} return NaN;};
for(const a of [-900,-600,-300,0,300,600,900]) console.log(a,bank(a),west(a));
const facing=(Math.atan2(0.778,-0.628)*180/Math.PI+360)%360;
const groups=BOATS.map(b=>{const e=bank(b.a)-55, w=Math.max(west(b.a)+60,e-900); return {id:`boot-${b.i}`,kind:"boats",element:"boat",side:"carthage",count:1,basis:"invented",keys:[{at:"clip",points:[r(world(b.a-140,w))],alpha:1,facing},{at:`clip`,seconds:b.lands,points:[r(world(b.a,e))],ease:"out"}]};});
const c=r(world(0,420));
writeFileSync("/home/user/clip/content/scenes/tempo-test.json",JSON.stringify({format:1,title:"TEST tempo",script:"tempo-test",stage:"rhone-crossing",timing:{words_per_minute:130,pause:0,tail:END-0.5,how:"test"},
camera:[{at:"clip",look:r(world(0,620)),width_km:7},{at:"clip +4",seconds:18,look:r(world(0,560)),width_km:4.4},{at:"clip +30",seconds:16,look:r(world(0,560)),width_km:3.1},{at:"clip +66",seconds:9,look:r(world(0,640)),width_km:4.6}],
groups,texts:[],places:{},time:[{at:"clip",light:"day",hour:"early morning",assume:"test"}]},null,1));
