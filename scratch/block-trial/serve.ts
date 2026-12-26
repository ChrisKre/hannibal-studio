/** Throw-away (block trial): a tiny server (TypeScript served as JavaScript) and a headless Chrome on it. */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { extname, join, normalize } from "node:path";

const root = join(import.meta.dirname, "..", "..");
export const THREE = "0.170.0";
const three = process.env.THREE_DIR ?? join(import.meta.dirname, "node_modules", "three");
const HTML = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:TrialSans;src:url(/src/web/fonts/AlegreyaSans-Medium.ttf)}body{margin:0;background:#000}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">import{start}from"/scratch/block-trial/page.ts";document.fonts.load("20px TrialSans").catch(()=>0);try{window.trial=await start();window.ok=1}catch(e){console.log("FAIL",e.stack);window.ok=2}</script>`;
const TYPES: Record<string, string> = { ".js": "text/javascript", ".ts": "text/javascript", ".json": "application/json", ".html": "text/html" };

export async function serve(): Promise<{ url: string; close: () => void }> {
  const s = createServer((q, r) => {
    const p = normalize(decodeURIComponent((q.url ?? "/").split("?")[0]!));
    try {
      if (p === "/") return void r.setHeader("content-type", "text/html").end(HTML);
      const f = p.startsWith("/three/") ? join(three, p.slice(7)) : p.startsWith("/bake/") ? join(root, "data/cache/block-trial", p.slice(6)) : join(root, p);
      let b: Buffer | string = readFileSync(f);
      if (f.endsWith(".ts")) b = stripTypeScriptTypes(b.toString());
      r.setHeader("content-type", TYPES[extname(f)] ?? "application/octet-stream").end(b);
    } catch {
      r.writeHead(404).end();
    }
  });
  await new Promise<void>((ok) => s.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${(s.address() as { port: number }).port}/`, close: () => s.close() };
}
