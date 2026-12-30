/**
 * Films the baked trials: BLOCKS_DIR=BAKED node scratch/blocks/moves/film.mjs FILM OUT.mp4 [WORKERS]   or, for single pictures, FILM OUT_DIR --at 3,9.5
 * Each worker has a browser of its own.
 */
import { readFileSync, writeFileSync, rmSync } from "node:fs"; import { createServer } from "node:http"; import { createRequire } from "node:module"; import { join, normalize } from "node:path"; import { spawn, spawnSync } from "node:child_process";
const root = join(import.meta.dirname, "../../.."), bin = process.env.BLOCKS_DIR, three = join(root, "scratch/block-trial/node_modules/three"), { chromium } = createRequire(import.meta.url)("playwright");
const half = (y, w) => ({ w: 958, h: 1080, view: { x: 20, y, width: w } }), cell = (name, label, i, x = 30) => ({ name, label, x: (i % 3) * 641, y: Math.floor(i / 3) * 541, w: 638, h: 539, view: { x, y: 0, width: 403 } }); // 403 of 638 pixels: the scale of a film 4 km wide
const FILMS = {
  march: { from: 0, to: 12, panels: [["march-today", "Today"], ["march", "New, 25 blocks"], ["march-large", "New, 9 large blocks"]].map(([name, label], i) => ({ name, label, x: 0, y: i * 361, w: 1920, h: 358, view: { x: -45, y: 4, width: 620 } })) },
  fight: { from: 1, to: 42, panels: [{ ...half(-45, 520), name: "today", label: "Today", x: 0, y: 0 }, { ...half(-45, 520), name: "fight", label: "New", x: 962, y: 0 }] },
  right: { from: 1, to: 42, panels: [{ ...half(-45, 520), name: "fight-large", label: "New", x: 962, y: 0 }] },
  size: { from: 9, to: 33, panels: [{ ...half(-45, 605), name: "fight", label: "25 blocks a unit", x: 0, y: 0 }, { ...half(-45, 605), name: "fight-large", label: "9 blocks a unit", x: 962, y: 0 }] },
  kinds: { from: 0, to: 14, panels: [cell("foot", "Foot", 0), cell("gauls", "Gauls", 1), cell("legion", "Legion", 2), cell("horse", "Heavy horse", 3), cell("numidians", "Numidian horse", 4), cell("elephants", "Elephants", 5)] },
  ring: { from: 0, to: 22, panels: [{ name: "ring", label: "", x: 0, y: 0, w: 1920, h: 1080, view: { x: 10, y: 0, width: 640 } }] },
};
const [film, out, a3, a4] = process.argv.slice(2), F = FILMS[film];
const HTML = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Cinzel;src:url(/src/web/fonts/Cinzel.ttf)}</style><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">await document.fonts.load("700 30px Cinzel");const {frame}=await import("/scratch/blocks/moves/page.js");const F=${JSON.stringify(F)};const c=document.createElement("canvas");c.width=1920;c.height=1080;const x=c.getContext("2d");
window.shot=async t=>{x.fillStyle="#0b0b10";x.fillRect(0,0,1920,1080);for(const p of F.panels){x.drawImage(await frame(p.name,t,p.view,{w:p.w,tall:p.h,ss:1.2,shadow:2048}),p.x,p.y);if(p.label){x.font="700 30px Cinzel";const w=x.measureText(p.label).width;x.fillStyle="#e6d6ac";x.fillRect(p.x+22,p.y+20,w+36,50);x.fillStyle="#2a1a0c";x.fillText(p.label,p.x+40,p.y+56)}}return c.toDataURL("image/jpeg",.95)};window.ok=1</script>`;
const srv = createServer((q, r) => { const p = normalize(decodeURIComponent(q.url.split("?")[0])); try { if (p === "/") return void r.setHeader("content-type", "text/html").end(HTML); const f = p.startsWith("/three/") ? join(three, p.slice(7)) : p.startsWith("/bin/") ? join(bin, p.slice(5)) : join(root, p); r.setHeader("content-type", { js: "text/javascript", json: "application/json", jpg: "image/jpeg" }[p.split(".").pop()] ?? "application/octet-stream").end(readFileSync(f)); } catch { r.writeHead(404).end(); } }).listen(0, "127.0.0.1");
await new Promise((r) => srv.once("listening", r));
const open = async () => { const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--force-color-profile=srgb", "--font-render-hinting=none"] }), p = await b.newPage(); p.on("pageerror", (e) => console.log("ERROR", e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction("window.ok", null, { timeout: 120000 }); return [b, async (t) => Buffer.from((await p.evaluate((s) => window.shot(s), t)).split(",")[1], "base64")]; };
if (a3 === "--at") { const [b, shot] = await open(); for (const t of a4.split(",")) { const s = Date.now(); writeFileSync(join(out, `${film}-${t}.jpg`), await shot(+t)); console.log(film, t, Date.now() - s, "ms"); } await b.close(); }
else {
  const N = Math.round((F.to - F.from) * 30), k = +(a3 ?? 4), parts = [];
  await Promise.all(Array.from({ length: k }, async (_, i) => { const [b, shot] = await open(), f = (parts[i] = `${out}.${i}.mp4`), ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "20", "-threads", "1", "-pix_fmt", "yuv420p", f], { stdio: ["pipe", "inherit", "inherit"] });
    for (let n = Math.floor((N * i) / k); n < Math.floor((N * (i + 1)) / k); n++) if (!ff.stdin.write(await shot(F.from + n / 30))) await new Promise((r) => ff.stdin.once("drain", r));
    ff.stdin.end(); await new Promise((r) => ff.once("close", r)); await b.close(); }));
  writeFileSync(`${out}.txt`, parts.map((f) => `file '${f}'`).join("\n")); spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", `${out}.txt`, "-c", "copy", "-movflags", "+faststart", out], { stdio: "inherit" }); [...parts, `${out}.txt`].forEach((f) => rmSync(f)); console.log("done", out);
}
srv.close(); process.exit(0);
