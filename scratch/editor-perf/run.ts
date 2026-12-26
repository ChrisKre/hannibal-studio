/**
 * Throw-away measurements for the workshop on the editor's speed (docs/design/editor-performance.md). Not product code.
 *
 *   node scratch/editor-perf/run.ts env                       the graphics card Chrome uses
 *   node scratch/editor-perf/run.ts layers  SCENE [WxH]       ms per layer and per frame of today's Canvas 2D drawing
 *   node scratch/editor-perf/run.ts editor  SCENE [WxH]       the real editor: open, scrub, pan, zoom, play, lights
 *   node scratch/editor-perf/run.ts shots   SCENE [WxH] --software   the film's own pictures of the moments `gl` draws
 *   node scratch/editor-perf/run.ts compare SCENE [WxH]       film against today's editor and against the prototype
 *   node scratch/editor-perf/run.ts gl      SCENE [WxH]       the WebGL2 prototype: speed, and the difference to the film's picture
 *   node scratch/editor-perf/run.ts clip    SCENE [WxH] --software   today's frame against one whose small shadows blur in their own box
 *   options: --software (the film's flags, no graphics card)  --headed (a real window)  --map DIR (built stages elsewhere)
 *            --trace (editor: keep a DevTools trace)  --chrome FILE
 */
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { body, CHROME_FLAGS, chromePath, serveSite } from "../../src/map/stills.ts";
import { sceneSite } from "../../src/scene/command.ts";
import { paintedRoute } from "../../src/studio/painted.ts";
import { startStudio } from "../../src/studio/serve.ts";
import { openChrome } from "./cdp.ts";

const root = resolve(import.meta.dirname, "../..");
const args = process.argv.slice(2);
const flag = (n: string) => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const value = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const [software, headed, trace] = [flag("--software"), flag("--headed"), flag("--trace")];
const [mapDir, chromeAt, tag] = [value("--map"), value("--chrome"), value("--tag") ?? ""];
const [what = "layers", scene = "rhone-uebergang", size = "2560x1440"] = args;
const [w, h] = (size === "window" ? "2560x1440" : size).split("x").map(Number) as [number, number];
const out = join(root, "renders", "editor-perf");
mkdirSync(out, { recursive: true });

const flags = software
  ? [...CHROME_FLAGS, "--no-sandbox"]
  : [...(headed ? [] : ["--headless=new"]), ...(process.platform === "linux" ? ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : []), "--enable-precise-memory-info", `--window-size=${w},${h}`, "--window-position=0,0"];
if (software) flags.push(`--window-size=${w},${h}`);
const chrome = chromeAt ?? chromePath();

/** frame.ts with the painted ground left out: the marks and words alone, on a clear canvas. The prototype's overlay. */
const overlay = (plain: boolean) => {
  const from = "    paintedAt(ctx, a, scene, m, scale, view);";
  const src = readFileSync(join(root, "src/web/frame.ts"), "utf8");
  if (!src.includes(from)) throw new Error("frame.ts changed: the overlay cut does not fit");
  return stripTypeScriptTypes(src.replace(from, "    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);")).replace(/from "\.\/signs\.ts"/, plain ? 'from "/web/signs.ts"' : 'from "/bench/sprites.ts"');
};

async function benchPage(page: string): Promise<unknown> {
  const site = sceneSite(root, "none", "/bench/pages.ts");
  site.dirs.bench = import.meta.dirname;
  if (mapDir) site.dirs.stages = mapDir;
  site.dirs.shots = out;
  let [ok, no]: [(v: unknown) => void, (e: Error) => void] = [() => {}, () => {}];
  const result = new Promise((a, b) => ([ok, no] = [a, b]));
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (await paintedRoute(root, root, url, req, res)) return;
    if (url.pathname === "/web/overlay.ts") {
      res.setHeader("Content-Type", "text/javascript; charset=utf-8");
      return res.end(overlay(url.searchParams.has("plain")));
    }
    if (url.pathname === "/web/clipped.ts") {
      // frame.ts with one line more: a prop's soft shadow is blurred inside its own box, not over the whole picture.
      const from = '    ctx.fillStyle = "rgba(25, 20, 10, 0.35)";\n    ctx.filter =';
      const src = readFileSync(join(root, "src/web/frame.ts"), "utf8");
      if (!src.includes(from)) throw new Error("frame.ts changed: the clip does not fit");
      res.setHeader("Content-Type", "text/javascript; charset=utf-8");
      return res.end(stripTypeScriptTypes(src.replace(from, "    ctx.beginPath(); ctx.rect(-32 * u, -32 * u, 64 * u, 64 * u); ctx.clip();\n" + from)));
    }
    if (req.method === "POST") {
      const b = await body(req);
      if (url.pathname.startsWith("/out/")) writeFileSync(join(out, url.pathname.slice(5).replace(/[^\w.-]/g, "_")), b);
      else if (url.pathname === "/say") console.log(`  ${b}`);
      else if (url.pathname === "/result") ok(JSON.parse(b.toString()));
      else no(new Error(b.toString()));
      return res.end();
    }
    serveSite(site, req, res);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { page: p, proc } = await openChrome(chrome, `http://127.0.0.1:${(server.address() as AddressInfo).port}/?page=${page}&scene=${scene}&w=${w}&h=${h}&look=painted${software ? "&software=1" : ""}`, flags);
  const timer = setTimeout(() => no(new Error("no result in 9 minutes")), 540000);
  try {
    return { ...((await result) as object), memory: memoryOf(proc.pid!) };
  } finally {
    clearTimeout(timer);
    await p.close();
    server.close();
  }
}

/** Memory of the browser this bench started, all its processes, and what the graphics card holds in all (NVIDIA only). */
function memoryOf(pid: number): { chrome_mb: number; card_mb: number | null } {
  const run = (c: string, a: string[]) => execFileSync(c, a, { encoding: "utf8" });
  const rows = process.platform === "win32"
    ? run("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | ForEach-Object { \"$($_.ProcessId) $($_.ParentProcessId) $([math]::Round($_.WorkingSetSize/1024))\" }"])
    : run("ps", ["-eo", "pid=,ppid=,rss="]);
  const all = rows.trim().split(/\r?\n/).map((l) => l.trim().split(/\s+/).map(Number));
  const mine = new Set([pid]);
  for (let i = 0; i < 6; i++) for (const [p, q] of all) if (mine.has(q!)) mine.add(p!);
  let card: number | null = null;
  try { card = Number(run("nvidia-smi", ["--query-gpu=memory.used", "--format=csv,noheader,nounits"]).trim()); } catch { /* no such card */ }
  return { chrome_mb: Math.round(all.filter((r) => mine.has(r[0]!)).reduce((n, r) => n + r[2]!, 0) / 1000), card_mb: card };
}

const stats = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  const q = (f: number) => Math.round((s[Math.min(s.length - 1, Math.floor(f * s.length))] ?? 0) * 10) / 10;
  return { n: s.length, median: q(0.5), p95: q(0.95), max: q(1) };
};

async function editorPage(): Promise<unknown> {
  // Its own journal folder: a session of the owner's is never touched.
  const { server, url } = await startStudio(root, { journal: join(out, "journal") });
  const t0 = Date.now();
  const { page: p, proc } = await openChrome(chrome, "about:blank", flags);
  try {
    // The page's canvas at the asked size: the window takes the panels on top.
    // "window": the browser window as it is, as the owner works.
    if (size !== "window") await p.send("Emulation.setDeviceMetricsOverride", { width: w + 390, height: h + 330, deviceScaleFactor: 1, mobile: false });
    await p.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `window.__f=[];window.__long=[];(()=>{let l=0;const f=(n)=>{if(l)__f.push([n,n-l]);l=n;requestAnimationFrame(f)};requestAnimationFrame(f);
        new PerformanceObserver((q)=>{for(const e of q.getEntries())__long.push([e.startTime,e.duration])}).observe({entryTypes:["longtask"]});
        const mk=Document.prototype.createElement;window.__canvases=0;Document.prototype.createElement=function(t,...a){if(String(t).toLowerCase()==="canvas")__canvases++;return mk.call(this,t,...a)}})()`,
    });
    const open = Date.now();
    await p.send("Page.navigate", { url: `${url}?look=painted&scene=${scene}` });
    const until = async (expr: string, ms: number) => { const end = Date.now() + ms; while (Date.now() < end) { if (await p.eval(expr).catch(() => false)) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
    if (!(await until("document.body?.dataset.ready==='1'", 400000))) throw new Error(`the editor did not open: ${await p.eval("document.body.innerText.slice(0,500)")}`);
    const opened = Date.now() - open;
    const info = await p.eval(`(()=>{const c=document.querySelector('canvas');const r=c.getBoundingClientRect();return {canvas:[c.width,c.height],mid:[r.x+r.width/2,r.y+r.height/2],dpr:devicePixelRatio,shown:[Math.round(r.width),Math.round(r.height)],seconds:studio.scene().seconds}})()`);
    const mem = () => p.eval("Math.round(performance.memory.usedJSHeapSize/1e6)");
    /** Lets the tiles come in: no frame in which anything changes for a while. */
    const quiet = async (ms = 1500) => { let last = -1; const end = Date.now() + 240000; while (Date.now() < end) { const n = await p.eval("performance.getEntriesByType('resource').length"); if (n === last) return; last = n; await new Promise((r) => setTimeout(r, ms)); } };
    const phase = async (name: string, act: () => Promise<void>) => {
      await p.eval("__f.length=0;__long.length=0;__canvases=0;0");
      const s = Date.now();
      await act();
      const r = await p.eval<{ f: number[]; long: number[]; canvases: number }>("({f:__f.map((x)=>x[1]),long:__long.map((x)=>x[1]),canvases:__canvases})");
      const got = { interval_ms: stats(r.f), fps: Math.round((r.f.length / (Date.now() - s)) * 10000) / 10, long_tasks: r.long.length, longest_ms: Math.round(Math.max(0, ...r.long)), over_50ms: r.f.filter((x) => x > 50).length, canvases_made: r.canvases, heap_mb: await mem(), ...memoryOf(proc.pid!) };
      console.log(name, JSON.stringify(got));
      results[name] = got;
    };
    const results: Record<string, unknown> = { opened_ms: opened, started_ms: open - t0, ...info };
    console.log(JSON.stringify(results));
    const [cx, cy] = info.mid as [number, number];
    const mouse = (type: string, x: number, y: number, extra = {}) => p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseMoved" || type === "mousePressed" ? 1 : 0, ...extra });
    const seek = (t: number) => p.eval(`(()=>{const s=document.querySelector('input[type=range]');s.value=${t};s.dispatchEvent(new Event('input'))})()`);
    if (trace) await p.send("Tracing.start", { transferMode: "ReturnAsStream", categories: "devtools.timeline,disabled-by-default-devtools.timeline,blink,cc,gpu,viz,v8" });
    await phase("idle 2 s", () => new Promise((r) => setTimeout(r, 2000)));
    await phase("pan, first visit", async () => { await mouse("mousePressed", cx, cy); for (let i = 1; i <= 60; i++) await mouse("mouseMoved", cx - i * 8, cy - i * 4); await mouse("mouseReleased", cx - 480, cy - 240); });
    await phase("zoom in and out, first visit", async () => { for (let i = 0; i < 60; i++) await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: cx, y: cy, deltaX: 0, deltaY: i < 30 ? -60 : 60 }); });
    // The scene's own camera, then its tiles.
    const cam = "[...document.querySelectorAll('button')].find((b)=>b.textContent.startsWith('Kamera:'))";
    const free = (on: boolean) => p.eval(`(()=>{const b=${cam};if((b.textContent==='Kamera: frei')!==${on})b.click()})()`);
    await free(false);
    const s0 = info.seconds as number;
    await phase("scrub the whole scene, first visit", async () => { for (let i = 0; i < 80; i++) await seek((i / 80) * s0); });
    await quiet();
    results.tiles_in_ms = Date.now() - open;
    await phase("scrub the whole scene, again", async () => { for (let i = 0; i < 80; i++) await seek((i / 80) * s0); });
    const button = "[...document.querySelectorAll('button')].find((b)=>/Abspielen|Pause/.test(b.textContent))";
    const play = async (from: number, ms: number) => { await seek(from); await p.eval(`${button}.click()`); await new Promise((r) => setTimeout(r, ms)); await p.eval(`/Pause/.test(${button}.textContent)&&${button}.click()`); };
    const times = JSON.parse(await p.eval(`(()=>{const s=studio.scene();return JSON.stringify({light:(s.time??s.file.time).map((k)=>k.start??k.at),beats:s.beats.map((b)=>[b.id,b.start])})})()`)) as { light: (number | string)[]; beats: [string, number][] };
    const second = (x: number | string) => { if (typeof x === "number") return x; const [id, plus] = x.split(" "); return (times.beats.find((b) => b[0] === id)?.[1] ?? 0) + Number(plus ?? 0); };
    await phase("play 5 s, scene camera", () => play(second("rauch") || 1, 5000));
    if (times.light.length > 1) await phase("play over a light change", () => play(Math.max(0, second(times.light[1]!) - 0.2), 2500));
    if (times.light.length > 4) await phase("play over a slow light change", () => play(second(times.light[4]!), 3000));
    if (scene.includes("karte")) await phase("play 5 s over realms growing", () => play(second(value("--realms-at") ?? "die-frage"), 5000));
    await free(true);
    await phase("pan, tiles in", async () => { await mouse("mousePressed", cx, cy); for (let i = 1; i <= 120; i++) await mouse("mouseMoved", cx - 200 * Math.sin(i / 12), cy - 60 * Math.sin(i / 7)); await mouse("mouseReleased", cx, cy); });
    if (trace) {
      const done = new Promise<{ stream: string }>((r) => p.on("Tracing.tracingComplete", r));
      await p.send("Tracing.end");
      const { stream } = await done;
      const parts: string[] = [];
      for (;;) { const c = await p.send("IO.read", { handle: stream }); parts.push(c.base64Encoded ? Buffer.from(c.data, "base64").toString() : c.data); if (c.eof) break; }
      writeFileSync(join(out, `trace-${scene}-${size}${tag}.json`), parts.join(""));
    }
    const shot = await p.send("Page.captureScreenshot", { format: "jpeg", quality: 80 });
    writeFileSync(join(out, `editor-${scene}-${size}${tag}.jpg`), Buffer.from(shot.data, "base64"));
    return results;
  } finally {
    await p.close();
    server.close();
  }
}

const result = what === "editor" ? await editorPage() : await benchPage(what);
const all = { what, scene, size, software, headed, platform: process.platform, cpu: cpus()[0]?.model, cores: cpus().length, node: process.version, result };
const file = join(out, `${what}-${scene}-${size}${software ? "-software" : ""}${tag}.json`);
writeFileSync(file, JSON.stringify(all, null, 1));
console.log(JSON.stringify(result, null, 1));
console.log(file);
process.exit(0);
