/**
 * node film.ts OUT.mp4 FILM [FROM TO] [WORKERS] | node film.ts OUT_DIR FILM --at 1,2.5 [SMALL]: films page.ts with the studio's own drawing code, on the stages stage.ts built.
 * W=960 draws smaller, FPS=6 fewer pictures, both for looking at the motion first; Q="&ss=1" draws without finer points, twice as fast.
 */
import { spawn, spawnSync } from "node:child_process"; import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { createServer } from "node:http"; import { createRequire } from "node:module"; import { join } from "node:path";
import { chromePath, CHROME_FLAGS, serveSite } from "../../../src/map/stills.ts"; import { FILMS } from "./scenes.ts";
const { chromium } = createRequire(import.meta.url)("/opt/node22/lib/node_modules/playwright"), ROOT = new URL("../../../", import.meta.url).pathname, W = +(process.env.W ?? 1920), H = (W * 9) / 16, FPS = +(process.env.FPS ?? 30);
const [out, film, a, b, k] = process.argv.slice(2) as [string, string, string?, string?, string?], stills = a === "--at", read = (f: string) => JSON.parse(readFileSync(join(ROOT, f), "utf8"));
// One set of sides for both series, and the Spaniards of each army at Ilipa: a colour of their own with their ally's stripe.
const caesar = read("series/caesar/data/series.json"), hannibal = read("data/series.json");
const sides = { ...hannibal, sides: [...hannibal.sides, ...caesar.sides.filter((s: any) => !hannibal.sides.some((h: any) => h.id === s.id)), ...["rome", "carthage"].map((of) => ({ id: `iberians-${of}`, foot: "block.gauls", men: "swordsman", camp: "palisade", sign: "crescent", colours: { of: "rebels", stripe: of } }))] };
const dirs = { web: "src/web", scene: "src/scene", kits: "src/kits", voice: "src/voice", geo: "src/map", stages: "data/cache/map", data: "data", content: "content", three: "node_modules/three", portraits: "data/portraits", lab: "scratch/lab/field" };
const site = { dirs: Object.fromEntries(Object.entries(dirs).map(([n, v]) => [n, join(ROOT, v)])), files: {}, made: { "/data/series.json": () => sides }, entry: "/lab/page.ts" };
const srv = createServer((q, r) => { if (q.method === "POST") { q.on("data", (d) => console.error(String(d))); r.end(); } else serveSite(site, q, r); }).listen(0); await new Promise((r) => srv.once("listening", r));
const browsers: any[] = [];
const open = async () => { const c = await chromium.launch({ executablePath: chromePath(), args: CHROME_FLAGS.filter((f) => !f.startsWith("--headless")) }); browsers.push(c); const p = await c.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(900000); p.on("pageerror", (e: Error) => console.error(String(e.stack))); p.on("console", (m: any) => m.type() === "error" && console.error(m.text())); await p.goto(`http://127.0.0.1:${(srv.address() as any).port}/?film=${film}&w=${W}${process.env.Q ?? ""}`); await p.waitForFunction(() => (window as any).draw); return p; };
const shot = async (p: any, t: number): Promise<Buffer> => Buffer.from(await p.evaluate(async (x: number) => (window as any).draw(x), t), "base64");
if (stills) { mkdirSync(out, { recursive: true }); const p = await open(); for (const t of b!.split(",").map(Number)) { const s = Date.now(); writeFileSync(join(out, `${film}-${t}.jpg`), await shot(p, t)); console.log(film, t, Date.now() - s, "ms"); } }
else {
  const f0 = Math.round(+(a || 0) * FPS), f1 = Math.round(+(b || FILMS[film]!.seconds) * FPS), n = +(k ?? 4), N = f1 - f0, parts: string[] = [], began = Date.now(); let done = 0, next = f0; const CH = 20, got = new Map<number, Buffer>();
  // Workers take the pictures in small heaps, so that none waits for another at the end.
  const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-crf", "17", "-threads", "2", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] }); let written = f0;
  const flush = async () => { while (got.has(written)) { const d = got.get(written)!; got.delete(written++); if (!ff.stdin.write(d)) await new Promise((r) => ff.stdin.once("drain", r)); } };
  let line = Promise.resolve();
  await Promise.all(Array.from({ length: n }, async () => { const p = await open(); while (next < f1) { const s = next; next += CH; for (let i = s; i < Math.min(f1, s + CH); i++) { got.set(i, await shot(p, i / FPS)); if (++done % 60 === 0) console.log(film, done, "of", N, Math.round((Date.now() - began) / 1000), "s"); line = line.then(flush); } } }));
  await line; ff.stdin.end(); await new Promise((r) => ff.once("close", r)); console.log(film, "done", Math.round((Date.now() - began) / 1000), "s");
}
await Promise.all(browsers.map((x) => x.close())); srv.close();
