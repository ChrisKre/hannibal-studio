/** node shots.ts OUT SHOTS.json [ONLY]: the trial pictures through the studio's renderer in headless Chrome. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { createServer } from "node:http"; import { createRequire } from "node:module"; import { join } from "node:path";
import { chromePath, CHROME_FLAGS, serveSite } from "../../src/map/stills.ts";
const { chromium } = createRequire(import.meta.url)("/opt/node22/lib/node_modules/playwright"), ROOT = new URL("../../", import.meta.url).pathname;
const [out, list, only] = process.argv.slice(2) as [string, string, string?];
const dirs = { web: "src/web", scene: "src/scene", kits: "src/kits", voice: "src/voice", geo: "src/map", stages: "data/cache/map", data: "data", content: "content", three: "node_modules/three", portraits: "data/portraits", lab: "scratch/block-refine" };
const site = { dirs: Object.fromEntries(Object.entries(dirs).map(([k, v]) => [k, join(ROOT, v)])), files: {}, made: {}, entry: "/lab/page.ts" };
const srv = createServer((q, r) => { if (q.method === "POST") { q.on("data", (d) => console.error(String(d))); r.end(); } else serveSite(site as any, q, r); }).listen(0); await new Promise((r) => srv.once("listening", r));
const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_FLAGS.filter((f) => !f.startsWith("--headless")) });
mkdirSync(out, { recursive: true });
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); p.setDefaultTimeout(600000); p.on("pageerror", (e: Error) => console.error(String(e.stack))); p.on("console", (m: any) => m.type() === "error" && console.error(m.text().slice(0, 3000)));
await p.goto(`http://127.0.0.1:${(srv.address() as any).port}/?${process.env.Q ?? ""}`); await p.waitForFunction(() => (window as any).draw);
for (const [name, s] of Object.entries(JSON.parse(readFileSync(list, "utf8")))) { if (only && !name.match(only)) continue; const b = Date.now(); writeFileSync(join(out, `${name}.jpg`), Buffer.from(await p.evaluate((x: any) => (window as any).draw(x), s), "base64")); console.log(name, Date.now() - b, "ms"); }
await browser.close(); srv.close();
