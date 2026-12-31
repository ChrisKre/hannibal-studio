/**
 * node film.ts plates DIR far|near|bare|wide|spot [FROM TO] [--at 1,2]: the pictures of one map, one PNG per frame; bare is far without armies, for the page. LINES=1 only reckons anew where the river lies on them.
 * node film.ts mix DIR OUT.mp4 cloud|cover|page|grow|back | node film.ts mix DIR OUT_DIR cloud|cover|page|grow|back --at 1,2.5: both maps joined by mix.ts.
 */
import { spawn } from "node:child_process"; import { mkdirSync, writeFileSync } from "node:fs"; import { createServer } from "node:http"; import { createRequire } from "node:module"; import { join, resolve } from "node:path";
import { chromePath, CHROME_FLAGS, serveSite } from "../../../src/map/stills.ts"; import { FPS, H, SECONDS, W } from "./path.ts";
const { chromium } = createRequire(import.meta.url)("/opt/node22/lib/node_modules/playwright"), ROOT = new URL("../../../", import.meta.url).pathname;
const args = process.argv.slice(2), i = args.indexOf("--at"), at = i < 0 ? null : args.splice(i, 2)[1]!.split(",").map(Number), [what, dir, a, b, c] = args as string[], N = FPS * SECONDS;
const dirs = { web: "src/web", scene: "src/scene", kits: "src/kits", voice: "src/voice", geo: "src/map", stages: "data/cache/map", data: "data", content: "content", three: "node_modules/three", portraits: "data/portraits", lab: "scratch/lab/dive", land: "docs/features/map-and-terrain/evidence" };
const { sceneSite } = await import("../../../src/scene/command.ts"), own = sceneSite(ROOT, "/lab/x.ts");
const site: any = { ...own, dirs: { ...Object.fromEntries(Object.entries(dirs).map(([k, v]) => [k, join(ROOT, v)])), ...own.dirs, plates: resolve(dir!) }, entry: what === "plates" ? "/lab/plates.ts" : /grow|back/.test(b!) ? "/lab/grow.ts" : "/lab/mix.ts" };
const srv = createServer((q, r) => { if (q.method === "POST") { q.on("data", (d) => console.error(String(d))); r.end(); } else serveSite(site, q, r); }).listen(0, "127.0.0.1"); await new Promise((r) => srv.once("listening", r));
const browsers: any[] = [];
const open = async (query: string) => { const x = await chromium.launch({ executablePath: chromePath(), args: CHROME_FLAGS.filter((f) => !f.startsWith("--headless")) }); browsers.push(x); const p = await x.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(600000); p.on("pageerror", (e: Error) => console.error(String(e.stack))); p.on("response", (r: any) => r.status() >= 400 && console.error(r.status(), r.url())); p.on("console", (m: any) => m.type() === "error" && console.error(m.text())); await p.goto(`http://127.0.0.1:${(srv.address() as any).port}/?${query}`); await p.waitForFunction(() => (window as any).draw); return p; };
const shot = async (p: any, t: number): Promise<Buffer> => Buffer.from(await p.evaluate((x: number) => (window as any).draw(x), t), "base64");
const began = Date.now(), pad = (n: number) => String(n).padStart(3, "0");
if (what === "plates") {
  mkdirSync(dir!, { recursive: true }); const list = at ? at.map((t) => Math.round(t * FPS)) : Array.from({ length: N }, (_, n) => n).filter((n) => n >= +(b ?? 0) * FPS && n < +(c ?? SECONDS) * FPS); let next = 0;
  await Promise.all(Array.from({ length: Math.min(+(process.env.WORKERS ?? 2), list.length) }, async () => { const p = await open(`map=${a}`); while (next < list.length) { const n = list[next++]!; const o = await p.evaluate((x: any) => (window as any).draw(...x), [n / FPS, !!process.env.LINES]); if (!process.env.LINES) writeFileSync(join(dir!, `${a}-${pad(n)}.png`), Buffer.from(o.png, "base64")); writeFileSync(join(dir!, `${a}-${pad(n)}.json`), JSON.stringify({ river: o.river, box: o.box })); } }));
  console.log(a, list.length, "pictures", (Date.now() - began) / 1000, "s");
} else {
  const p = await open(`how=${b}`);
  if (at) { mkdirSync(a!, { recursive: true }); for (const t of at) writeFileSync(join(a!, `${b}-${t}.png`), await shot(p, t)); }
  else { const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "png", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-crf", "16", "-threads", "2", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a!], { stdio: ["pipe", "inherit", "inherit"] }); for (let n = 0; n < N; n++) if (!ff.stdin.write(await shot(p, n / FPS))) await new Promise((r) => ff.stdin.once("drain", r)); ff.stdin.end(); await new Promise((r) => ff.once("close", r)); }
  console.log(b, (Date.now() - began) / 1000, "s");
}
await Promise.all(browsers.map((x) => x.close())); srv.close();
