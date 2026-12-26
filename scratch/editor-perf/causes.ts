/**
 * Small tests of what makes the editor's picture freeze or jump (docs/design/editor-performance.md, "Why it freezes").
 *   node scratch/editor-perf/causes.ts [SCENE]
 * Throw-away code: runs the real editor on this checkout, with its own journal folder.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromePath } from "../../src/map/stills.ts";
import { startStudio } from "../../src/studio/serve.ts";
import { openChrome } from "./cdp.ts";

const root = resolve(import.meta.dirname, "../..");
const scene = process.argv[2] ?? "rhone-uebergang-karte";
const out = join(root, "renders", "editor-perf");
mkdirSync(out, { recursive: true });
const { server, url } = await startStudio(root, { journal: join(out, "journal") });
const { page: p } = await openChrome(chromePath(), "about:blank", ["--headless=new", ...(process.platform === "linux" ? ["--no-sandbox"] : []), "--window-size=1100,900"]);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const said: Record<string, unknown> = { scene };
try {
  await p.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `
    window.__log=[];window.__ticks=new Map();window.__long=[];
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=(f)=>raf((n)=>{if(f.name==='tick')__ticks.set(n,(__ticks.get(n)??0)+1);f(n);if(f.name==='tick')__log.push(+studio.time().toFixed(2))});
    const get=window.fetch.bind(window);
    window.fetch=async(u,o)=>{if(String(u).includes('/sound/stem'))await new Promise((r)=>{if(window.__let)r();else(window.__holds??=[]).push(r)});if(String(u).startsWith('/painted?')){const j=await(await get(u,o)).json();j.files=j.files.filter((x)=>!x.startsWith('tile_'));return new Response(JSON.stringify(j))}return get(u,o)};
    const W=window.Worker;window.__fail=false;window.__failed=0;
    window.Worker=class extends W{postMessage(m,...a){if(window.__fail&&m?.what==='tile'){window.__fail=false;__failed++;this.dispatchEvent(new ErrorEvent('error',{message:'one failure, made by the test'}));return}super.postMessage(m,...a)}};
    new PerformanceObserver((q)=>{for(const e of q.getEntries())__long.push(Math.round(e.duration))}).observe({entryTypes:['longtask']});`,
  });
  await p.send("Page.navigate", { url: `${url}?look=painted&scene=${scene}` });
  for (let i = 0; i < 1200 && !(await p.eval("document.body?.dataset.ready==='1'").catch(() => false)); i++) await wait(100);
  const button = "[...document.querySelectorAll('button')].find((b)=>/Abspielen|Pause/.test(b.textContent))";
  // 1. Play before the sound is there: the picture runs ahead and jumps back when the sound arrives.
  await p.eval(`__log.length=0;${button}.click()`);
  await wait(4000);
  const reached = await p.eval("studio.time()");
  await p.eval("window.__let=true;(window.__holds??[]).forEach((r)=>r());0");
  const let_go = Date.now();
  for (let i = 0; i < 80 && !(await p.eval("__log.some((t,i)=>i&&t<__log[i-1]-0.5)")); i++) await wait(500);
  const heard = Date.now() - let_go;
  said.play_before_sound = { picture_after_4s: reached, sound_after_s: Math.round(heard / 100) / 10, largest_step_back_s: await p.eval("Math.min(0,...__log.map((t,i)=>i?t-__log[i-1]:0))") };
  await p.eval(`${button}.click()`);
  // 2. Play, pause, play in one frame: two loops.
  await p.eval(`__ticks.clear();${button}.click();${button}.click();${button}.click();0`);
  await wait(3000);
  said.loops_after_play_pause_play = await p.eval("Math.max(...__ticks.values())");
  await p.eval(`${button}.click()`);
  // 3. The checks hold the server: how long a small file takes while they run.
  said.server = await p.eval(`(async()=>{const t=async(f)=>{const s=performance.now();await f();return Math.round(performance.now()-s)};
    const small=()=>fetch('/session').then((r)=>r.text());const alone=await t(small);
    const c=t(()=>fetch('/checks?scene=${scene}').then((r)=>r.text()));await new Promise((r)=>setTimeout(r,60));const during=await t(small);return {small_file_alone_ms:alone,during_the_checks_ms:during,checks_ms:await c}})()`);
  // 4. One tile fails: from then on the page paints its tiles itself.
  const shake = async () => {
    await p.eval("__long.length=0;0");
    for (let i = 0; i < 20; i++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 300, y: 250, deltaX: 0, deltaY: i % 10 < 5 ? -400 : 400 }); await wait(100); }
    await wait(3000);
    return p.eval("({long_tasks:__long.length,blocked_ms:__long.reduce((a,b)=>a+b,0),longest_ms:Math.max(0,...__long),failed:__failed})");
  };
  said.zoom_with_workers = await shake();
  await p.eval("window.__fail=true;0");
  said.zoom_after_one_failed_tile = await shake();
} finally {
  console.log(JSON.stringify(said, null, 1));
  writeFileSync(join(out, `causes-${scene}.json`), JSON.stringify(said, null, 1));
  await p.close();
  server.close();
}
process.exit(0);
