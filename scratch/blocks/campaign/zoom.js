// The map-to-siege zoom with the decided sizes: Saguntum keeps its size on the ground, the camera moves in, the others keep their share.
await import('./map.js');await import('./scenes.js');
const C=CITY.saguntum.at,D=7;
window.zoom=(t,w=1920)=>{const u=ez((t-1.6)/4.7),W=2000*Math.pow(112/2000,u),K=(2000-W)/1888;
 const share=mix(.034,.05,cl((1-W/2000)*1.6)),own=.034*.8*2000*1.15; // on the ground: constant, once it has grown
 const f=mix(1,own/(share*.8*W),ez((t-1.2)/1.6)),x=mix(90,C[0]+2,K),y=mix(0,C[1]+8,K),s=share*.8*W*f; // s: width of the city on the ground
 const U=[[2.75,.78],[3.7,.8],[1.85,.8],[4.55,.72]].map(([a,r],i)=>({x:C[0]+Math.cos(a)*s*r,y:C[1]+Math.sin(a)*s*r*.95,w:Math.min((.02+.03*K**4)*W,s*.25)*ez((t-1.9-i*.25)/.6)/W,h:Math.PI-a})).filter(q=>q.w>.0005);
 const far=cl((W-260)/500);
 return map({x,y,width:W},t,{w,ss:1.1,shadow:2048,city:share,rs:W>500?6:6,border:.0052*mix(.6,1,far),year:'219',year0:'219',sides:{saguntum:'S'},focus:{saguntum:f},towns:1,ports:1,villages:1,ships:1,roads:1,geo:far>.02?far:0,nk:Math.min(1,1.9/mix(1,f,.45)),units:U,hide:W<300?['carthago_nova']:[],fire:t>4.2?[[C[0]-s*.1,C[1],.004*ez((t-4.2)/1)*s/W*8]]:[]})};
window.dur=()=>7;window.frame=(n,t)=>zoom(t);
