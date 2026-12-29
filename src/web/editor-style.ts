/** How the editor's scene page looks: tools at the left, the picture, the panel at the right, time below (docs/features/scene-editor/README.md). */
export const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:#17110c;color:#efe3ca;font:14px/1.45 system-ui,sans-serif;height:100vh;overflow:hidden;display:grid;grid-template:46px minmax(0,1fr) auto/66px minmax(0,1fr) 368px}
[hidden]{display:none!important}
button,select,input,textarea{font:inherit;color:inherit}
button{background:#33251a;border:1px solid #4d3a2a;border-radius:6px;padding:5px 11px;cursor:pointer}
button:hover{border-color:#e39b3d}
button:disabled{opacity:.4;cursor:default;border-color:#4d3a2a}
button.go{background:#e39b3d;color:#22160a;border-color:#e39b3d;font-weight:600}
button.warn{background:#6b2f22;border-color:#a0503a}
button.link{background:none;border:0;padding:0;text-align:left;color:#f0c98a;white-space:normal}
button.link:hover{text-decoration:underline}
button.mini{padding:1px 7px;font-size:12px;border-radius:4px}
:focus-visible{outline:2px solid #7db7ff;outline-offset:1px}
select,input:not([type=range]):not([type=checkbox]),textarea{background:#17110c;border:1px solid #4d3a2a;border-radius:5px;padding:4px 7px}
textarea{width:100%;resize:vertical}
a{color:#e0b070}
.dim{color:#b7a486;font-size:13px}
.bad{color:#ffb199}
#head{grid-column:1/-1;display:flex;gap:8px;align-items:center;padding:0 12px 0 104px;background:#241a12;border-bottom:1px solid #4d3a2a}
#head h1{font-size:15px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#head #status{margin-left:auto;font-size:12px;color:#9c8a6e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#rail{background:#241a12;border-right:1px solid #4d3a2a;padding:8px 5px;display:flex;flex-direction:column;gap:7px}
#rail button{padding:7px 0 5px;font-size:11px;line-height:1.3;display:grid;justify-items:center;width:100%}
#rail svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;pointer-events:none}
#rail i{font-style:normal;opacity:.7}
#rail .on{background:#e39b3d;color:#22160a}
#stage{position:relative;display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;overflow:hidden}
#wrap{position:relative;outline:4px solid #3c8a55;outline-offset:-4px}
#wrap::after{content:"";position:absolute;inset:0;border:4px solid #3c8a55;pointer-events:none}
#stage.free #wrap::after{border-color:#e08a2c}
#stage.compare #wrap::after{border-color:#5d8fd0}
#stage canvas{display:block;background:#4a2a1d;cursor:grab}
#stage canvas.thing{cursor:pointer}
#stage canvas.dragging{cursor:grabbing}
#stage.noting canvas{cursor:crosshair}
#view{position:absolute;top:12px;left:12px;right:12px;display:flex;gap:8px;align-items:center;pointer-events:none;z-index:2}
#view .pill{padding:4px 13px;border-radius:16px;background:#24452fee;color:#e4f2dc}
#stage.free #view .pill{background:#e08a2c;color:#24160c;font-weight:600}
#stage.compare #view .pill{background:#2d4c7a;color:#e6f0ff;font-weight:600}
#view button{pointer-events:auto;margin-left:auto}
#stage:not(.free):not(.compare) #view button{display:none}
.badge{position:fixed;z-index:9;pointer-events:none;background:#17110cee;border:1px solid #e39b3d;border-radius:6px;padding:3px 9px;font-size:13px;white-space:nowrap}
#tip{position:absolute;z-index:3;pointer-events:none;background:#17110cee;border:1px solid #e39b3d;border-radius:6px;padding:3px 9px;font-size:13px;white-space:nowrap}
#hint{position:absolute;top:50px;left:12px;z-index:2;max-width:430px;background:#1f1610f2;border:1px solid #e39b3d;border-radius:8px;padding:9px 12px;font-size:13px;pointer-events:none}
#hint button{pointer-events:auto}
#pins{position:absolute;inset:0;pointer-events:none}
.pin{position:absolute;width:24px;height:24px;margin:-24px 0 0 -4px;padding:0;border-radius:12px 12px 12px 2px;background:#e39b3d;border:2px solid #22160a;color:#22160a;font-weight:700;line-height:18px;pointer-events:auto}
.pin.done{background:#7d8a6a}
.pin.on{background:#fff2c0}
#notices{position:absolute;left:10px;right:10px;bottom:12px;z-index:4;display:flex;flex-direction:column;gap:6px;align-items:center;font-size:13px;pointer-events:none}
#notices .notice{pointer-events:auto;max-width:720px;max-height:260px;overflow:auto;display:flex;gap:10px;align-items:flex-start;padding:9px 12px;border-radius:7px;border:1px solid #6b4c38;background:#2a1d15f5;box-shadow:0 2px 10px #000a}
#notices .notice.bad{border-color:#d0603f;background:#4a2015f7;color:#ffe0d0}
#notices .notice.good{border-color:#6f8f4a}
.row{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;align-items:center}
#side{background:#241a12;border-left:1px solid #4d3a2a;display:flex;flex-direction:column;min-height:0}
#tabs{display:flex;border-bottom:1px solid #4d3a2a}
#tabs button{flex:auto;border:0;border-radius:0;background:none;padding:10px 3px;font-size:13px;color:#b7a486}
#tabs button[aria-selected=true]{color:#efe3ca;box-shadow:inset 0 -2px #e39b3d}
.panel{padding:13px;overflow:auto;flex:1;font-size:13px}
.panel h2{font-size:17px;margin:0;line-height:1.3}
.panel h3{font-size:12px;font-weight:500;color:#b7a486;margin:14px 0 4px}
.panel p{margin:6px 0}
.card{border:1px solid #4d3a2a;border-radius:7px;padding:9px;margin:0 0 8px;background:#1c140f}
.card.on{border-color:#e39b3d}
.card .answer{margin-top:6px;padding-top:6px;border-top:1px solid #3b2a1e}
.card .take{margin-top:8px}
.card .f,.next button{margin-top:7px}
.f{display:flex;justify-content:space-between;gap:8px;align-items:center}
.next button{display:block;width:100%;text-align:left;padding:9px 11px}
.next small{display:block;color:#b7a486;font-weight:400}
#inspector dl{display:grid;grid-template-columns:92px minmax(0,1fr);gap:6px 8px;margin:10px 0 0}
#inspector dt{color:#b7a486}
#inspector dd{margin:0;overflow-wrap:anywhere}
#inspector .lock{color:#e0b070}
#inspector>details{margin-top:12px;font-size:12px;color:#b7a486}
#inspector summary{cursor:pointer}
#words textarea{width:100%;box-sizing:border-box;margin:3px 0 8px;font:inherit;resize:vertical}
#words ul{margin:4px 0 8px;padding-left:18px;color:#cdbb9b}
.ask{margin:0 0 10px;padding:9px;border:1px solid #e39b3d;border-radius:7px;background:#3a2417}
.strip{position:relative;height:30px;margin:10px 0 4px;background:#17110c;border:1px solid #4d3a2a;border-radius:4px}
.strip .seg{position:absolute;top:0;bottom:0;border-right:1px solid #4d3a2a}
.strip .now{position:absolute;top:0;bottom:0;width:1px;background:#6fb0ff}
.strip .handle{position:absolute;top:8px;width:10px;height:14px;margin-left:-5px;background:#e0b070;border-radius:2px;cursor:ew-resize;touch-action:none}
#find{display:flex;flex-direction:column;gap:7px;margin-bottom:8px}
#find input[type=search]{width:100%}
#layers summary{cursor:pointer;color:#d8c8a8;padding:3px 0}
#layers .o{padding:4px 8px;border-radius:5px;cursor:pointer;display:flex;justify-content:space-between;gap:8px}
#layers .o:hover{background:#33251a}
#layers .o.sel{background:#5a3a22}
#layers .o .k{color:#9c8a6e;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:110px}
.sentence{padding:8px;margin:0 0 8px;border:1px solid #3b2a1e;border-radius:6px;cursor:pointer}
.sentence.now{border-color:#e39b3d;background:#33241a}
.sentence.off{opacity:.6}
.sentence .h{display:flex;justify-content:space-between;color:#c8a878;font-size:12px}
.sentence .text{margin:4px 0}
.sentence .see,.sentence .facts{font-size:12px;color:#a8977a}
#checks .err{color:#ff9a7a;margin-top:5px}
#checks .warn{color:#d8c48a;margin-top:5px;background:none}
#checks .link{cursor:pointer;text-decoration:underline dotted}
#session ol{margin:4px 0 0 18px;padding:0;color:#b8a789}
#replace .o{padding:4px 6px;border-radius:4px;cursor:pointer;display:flex;justify-content:space-between;gap:8px;font-size:12px}
#replace .o:hover{background:#4a3426}
#replace .o.other{opacity:.7}
#replace .k{white-space:nowrap;color:#a8977a}
#replace .k.released{color:#c8e0a0}
#low{grid-column:1/-1;background:#241a12;border-top:1px solid #4d3a2a;min-width:0}
#bar{display:flex;gap:9px;align-items:center;padding:7px 12px}
#bar #play{min-width:158px}
#spoken{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#time{font-variant-numeric:tabular-nums;white-space:nowrap}
#bar label{display:flex;gap:5px;align-items:center;font-size:12px;color:#b7a486;white-space:nowrap}
#soundbar{display:flex;align-items:center;font-size:12px}
#soundbar button{padding:2px 7px;font-size:12px}
#help{background:#241a12;color:inherit;border:1px solid #e39b3d;border-radius:10px;width:min(760px,92vw);max-height:88vh;padding:18px 22px}
#help::backdrop{background:#000a}
#help form{display:flex;justify-content:space-between;align-items:center;position:sticky;top:-18px;background:#241a12;padding:6px 0}
#help h2{margin:0;font-size:19px}
#help h3{margin:14px 0 4px;font-size:14px;color:#e0b070}
#help table{width:100%;border-collapse:collapse}
#help td{padding:4px 8px 4px 0;border-bottom:1px solid #3b2a1e;vertical-align:top}
#help td:first-child{width:205px;white-space:nowrap}
kbd{background:#33251a;border:1px solid #4d3a2a;border-radius:4px;padding:1px 7px;font:inherit}
@media(max-width:1500px){#soundbar span:last-child{display:none}#head #status{display:none}}
`;
