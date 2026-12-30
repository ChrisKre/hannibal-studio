// Films a lab page that has window.draw(second).  node film.mjs PAGE_DIR OUT.mp4 SECONDS [WORKERS]  |  node film.mjs PAGE_DIR OUT_DIR --at 1,2.5
import { createServer } from "node:http"; import { readFileSync, existsSync, writeFileSync, rmSync } from "node:fs"; import { spawn, spawnSync } from "node:child_process"; import { join } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const [dir, out, secs, workers = "4"] = process.argv.slice(2), at = secs === "--at" ? process.argv[5].split(",").map(Number) : null;
const fonts = new URL("../../src/web/fonts/", import.meta.url).pathname;
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split("?")[0]).replace(/\.\./g, ""), f = p.startsWith("/fonts/") ? join(fonts, p.slice(7)) : join(dir, p); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": f.endsWith("html") ? "text/html" : f.endsWith(".js") ? "text/javascript" : "application/octet-stream" }).end(readFileSync(f)); }).listen(0);
await new Promise((r) => srv.once("listening", r)); const url = `http://127.0.0.1:${srv.address().port}/page.html`;
const browser = await chromium.launch({ args: ["--font-render-hinting=none", "--disable-lcd-text", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const open = async () => { const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); p.on("pageerror", (e) => console.error(String(e))); p.on("console", (m) => m.type() === "error" && console.error(m.text())); await p.goto(url); await p.waitForFunction(() => window.draw); return p; };
const shot = async (p, t) => { await p.evaluate((x) => window.draw(x), t); return p.screenshot({ type: "jpeg", quality: 95 }); };
if (at) { const p = await open(); for (const t of at) writeFileSync(join(out, `at-${t}.jpg`), await shot(p, t)); }
else {
  const N = Math.round(secs * 30), k = +workers, parts = [];
  await Promise.all(Array.from({ length: k }, async (_, i) => { const p = await open(), f = `${out}.${i}.mp4`; parts[i] = f;
    const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "19", "-threads", "1", "-pix_fmt", "yuv420p", f], { stdio: ["pipe", "inherit", "inherit"] });
    for (let n = Math.floor(N * i / k); n < Math.floor(N * (i + 1) / k); n++) if (!ff.stdin.write(await shot(p, n / 30))) await new Promise((r) => ff.stdin.once("drain", r));
    ff.stdin.end(); await new Promise((r) => ff.once("close", r)); }));
  writeFileSync(`${out}.txt`, parts.map((f) => `file '${f}'`).join("\n")); spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", `${out}.txt`, "-c", "copy", "-movflags", "+faststart", out], { stdio: "inherit" }); [...parts, `${out}.txt`].forEach((f) => rmSync(f));
}
await browser.close(); srv.close();
