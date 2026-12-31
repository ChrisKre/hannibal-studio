/** node film.ts PAGE OUT.mp4 FROM TO [WORKERS] [QUERY]  |  node film.ts PAGE OUT_DIR --at 1,2.5 [QUERY]: films PAGE.ts with the studio's own drawing code. */
import { spawn, spawnSync } from "node:child_process"; import { mkdirSync, rmSync, writeFileSync } from "node:fs"; import { createServer } from "node:http"; import { createRequire } from "node:module"; import { join } from "node:path";
import { chromePath, CHROME_FLAGS, serveSite } from "../../../src/map/stills.ts";
const { chromium } = createRequire(import.meta.url)("/opt/node22/lib/node_modules/playwright"), ROOT = new URL("../../../", import.meta.url).pathname;
const [page, out, a, b, ...rest] = process.argv.slice(2) as [string, string, string, string, ...string[]], stills = a === "--at", query = (stills ? rest[0] : rest[1]) ?? "", W = 1920, H = 1080, FPS = +(process.env.FPS ?? 25);
const dirs = { web: "src/web", scene: "src/scene", kits: "src/kits", voice: "src/voice", geo: "src/map", stages: "data/cache/map", data: "data", content: "content", three: "node_modules/three", portraits: "data/portraits", lab: "scratch/lab/blockstyle" };
const site = { dirs: Object.fromEntries(Object.entries(dirs).map(([k, v]) => [k, join(ROOT, v)])), files: {}, made: {}, entry: `/lab/${page}.ts` };
const srv = createServer((q, r) => { if (q.method === "POST") { q.on("data", (d) => console.error(String(d))); r.end(); } else serveSite(site, q, r); }).listen(0); await new Promise((r) => srv.once("listening", r));
// a browser of its own for each worker: pages of one browser wait for the same drawing process
const browsers: any[] = [];
const open = async () => { const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_FLAGS.filter((f) => !f.startsWith("--headless")) }); browsers.push(browser); const p = await browser.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(600000); p.on("pageerror", (e: Error) => console.error(String(e.stack))); p.on("console", (m: any) => m.type() === "error" && console.error(m.text())); await p.goto(`http://127.0.0.1:${(srv.address() as any).port}/?${query}`); await p.waitForFunction(() => (window as any).draw); return p; };
const shot = async (p: any, t: number): Promise<Buffer> => Buffer.from(await p.evaluate(async (x: number) => (window as any).draw(x), t), "base64");
if (stills) { mkdirSync(out, { recursive: true }); const p = await open(); for (const t of b.split(",").map(Number)) { const s = Date.now(); writeFileSync(join(out, `at-${t}.jpg`), await shot(p, t)); console.log(t, Date.now() - s, "ms"); } }
else {
  const [f0, f1, k] = [Math.round(+a * FPS), Math.round(+b * FPS), +(rest[0] ?? 4)], N = f1 - f0, parts: string[] = [], began = Date.now(); let done = 0;
  await Promise.all(Array.from({ length: k }, async (_, i) => { const p = await open(), f = `${out}.${i}.mp4`; parts[i] = f;
    const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-crf", "17", "-threads", "1", "-pix_fmt", "yuv420p", f], { stdio: ["pipe", "inherit", "inherit"] });
    for (let n = f0 + Math.floor((N * i) / k); n < f0 + Math.floor((N * (i + 1)) / k); n++) { if (!ff.stdin.write(await shot(p, n / FPS))) await new Promise((r) => ff.stdin.once("drain", r)); if (++done % 30 === 0) console.log(done, "of", N, Math.round((Date.now() - began) / 1000), "s"); }
    ff.stdin.end(); await new Promise((r) => ff.once("close", r)); }));
  writeFileSync(`${out}.txt`, parts.map((f) => `file '${f}'`).join("\n")); spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", `${out}.txt`, "-c", "copy", "-movflags", "+faststart", out], { stdio: "inherit" }); [...parts, `${out}.txt`].forEach((f) => rmSync(f));
}
await Promise.all(browsers.map((b) => b.close())); srv.close();
