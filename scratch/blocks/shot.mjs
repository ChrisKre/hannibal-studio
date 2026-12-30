/**
 * Stills and clips of the block style's prototypes: node scratch/blocks/shot.mjs PAGE OUT.jpg "EXPRESSION" [OUT.jpg "EXPRESSION"…]
 * PAGE: troops, campaign/map, campaign/zoom, saguntum/siege. EXPRESSION gives a canvas, e.g. "still('s2')" or "frame('march', 3.5)".
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join, normalize } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const three = process.env.THREE_DIR ?? join(root, "scratch/block-trial/node_modules/three");
const bin = process.env.BLOCKS_DIR ?? "/mnt/project-files/blocks"; // heights and realms: too large for git
const { chromium } = createRequire(import.meta.url)("playwright");
const [page, ...jobs] = process.argv.slice(2);
const HTML = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Cinzel;src:url(/src/web/fonts/Cinzel.ttf)}@font-face{font-family:Aleg;src:url(/src/web/fonts/AlegreyaSans-Medium.ttf)}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">await document.fonts.load("20px Cinzel");await document.fonts.load("20px Aleg");try{await import("/scratch/blocks/${page}.js");window.ok=1}catch(e){console.log("FAIL "+e.stack);window.ok=2}</script>`;
const TYPES = { js: "text/javascript", json: "application/json", png: "image/png", jpg: "image/jpeg" };
const server = createServer((q, r) => {
  const p = normalize(decodeURIComponent(q.url.split("?")[0]));
  try {
    if (p === "/") return void r.setHeader("content-type", "text/html").end(HTML);
    const file = p.startsWith("/three/") ? join(three, p.slice(7)) : p.startsWith("/bin/") ? join(bin, p.slice(5)) : join(root, p);
    const b = readFileSync(file);
    r.setHeader("content-type", TYPES[p.split(".").pop()] ?? "application/octet-stream").end(b);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--force-color-profile=srgb", "--font-render-hinting=none"] });
const tab = await browser.newPage();
tab.on("console", (m) => /GL_CLOSE|GPU stall/.test(m.text()) || console.log(m.text().slice(0, 1500)));
tab.on("pageerror", (e) => console.log("ERROR", e.message));
await tab.goto(`http://127.0.0.1:${server.address().port}/`);
await tab.waitForFunction("window.ok", null, { timeout: 120000 });
for (let i = 0; i < jobs.length; i += 2) {
  const url = await tab.evaluate(async (js) => (await (0, eval)(js)).toDataURL("image/jpeg", 0.92), jobs[i + 1]);
  writeFileSync(jobs[i], Buffer.from(url.split(",")[1], "base64"));
  console.log(jobs[i]);
}
await browser.close();
server.close();
