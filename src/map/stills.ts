/**
 * Stills for the owner, drawn by the same browser code the film will use: a tiny server on a free port, headless Chrome
 * with the GPU off, and each picture sent back from the page as a Blob. Pictures go to renders/map/STAGE (outside git).
 * The preview page (src/scene/preview.ts) serves its pages the same way.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join, normalize, sep } from "node:path";

/** The rendering rules (AGENTS.md): no GPU, no hinting, no subpixel text. */
export const CHROME_FLAGS = [
  "--headless=new",
  "--disable-gpu",
  "--disable-gpu-compositing",
  // WebGL (the block style) is drawn by the processor too, so that every machine gives the same picture.
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--disable-accelerated-2d-canvas",
  "--font-render-hinting=none",
  "--disable-lcd-text",
  "--force-device-scale-factor=1",
  "--force-color-profile=srgb",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--disable-background-networking",
  "--mute-audio",
];

/** The same browser with the machine's graphics card. Films stay off it until the owner decides (docs/decisions.md). */
export const CARD_FLAGS = CHROME_FLAGS.filter((f) => !["--disable-gpu", "--disable-gpu-compositing", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"].includes(f));

export function chromePath(): string {
  const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  const found = candidates.find((c) => c && existsSync(c));
  if (!found) throw new Error("Chrome not found. Set CHROME to its path.");
  return found;
}

export const body = (req: IncomingMessage) =>
  new Promise<Buffer>((ok, fail) => {
    const parts: Buffer[] = [];
    req.on("data", (d: Buffer) => parts.push(d));
    req.on("end", () => ok(Buffer.concat(parts)));
    req.on("error", fail);
  });

/** What a studio page is served from: folders by URL prefix ("web" → src/web …) and the module the page starts. */
export interface Site {
  dirs: Record<string, string>;
  /** Single files by address, outside those folders. */
  files?: Record<string, string>;
  entry: string;
}

/** The stage pages: the browser code, and one stage's built files. */
export const stageSite = (root: string, mapDir: string, entry = "/web/still.ts"): Site => ({ dirs: { web: join(root, "src", "web"), scene: join(root, "src", "scene"), voice: join(root, "src", "voice"), geo: join(root, "src", "map"), map: mapDir, data: join(root, "data", "map") }, entry });

/** Where a page finds three.js, by the name its modules use. */
const IMPORTS = `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>`;

/** Serves a GET for a site: .ts with its types stripped, other files as they are, nothing outside the folders. */
export function serveSite(site: Site, req: IncomingMessage, res: ServerResponse): void {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
  if (path === "/") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(`<!doctype html><meta charset="utf-8"><title>Hannibal studio</title><style>html,body{margin:0;background:#000}</style><script>addEventListener("error",(e)=>fetch("/fail",{method:"POST",body:e.message+" at "+e.filename+":"+e.lineno}))</script>${site.dirs.three ? IMPORTS : ""}<script type="module" src="${site.entry}"></script>`);
    return;
  }
  const m = /^\/([\w-]+)\/(.+)$/.exec(path);
  const dir = m ? site.dirs[m[1]!] : undefined;
  const single = site.files?.[path];
  const file = single ?? (dir && normalize(join(dir, m![2]!)));
  if (!file || (!single && !file.startsWith(normalize(dir!) + sep)) || !existsSync(file) || !statSync(file).isFile()) {
    res.statusCode = 404;
    res.end();
    return;
  }
  if (file.endsWith(".ts")) {
    res.setHeader("Content-Type", "text/javascript; charset=utf-8");
    res.end(stripTypeScriptTypes(readFileSync(file, "utf8")));
  } else {
    res.setHeader("Content-Type", file.endsWith(".json") ? "application/json" : file.endsWith(".js") ? "text/javascript; charset=utf-8" : "application/octet-stream");
    res.end(readFileSync(file));
  }
}

/** Serves a site to headless Chrome (GPU off) and receives the pictures it sends back as Blobs. */
export async function drawInChrome(root: string, mapDir: string, outDir: string, query: string, timeoutMs = 180000, site: Site = stageSite(root, mapDir)): Promise<string[]> {
  const written: string[] = [];
  let finish!: () => void;
  let fail!: (e: Error) => void;
  const finished = new Promise<void>((ok, no) => {
    finish = ok;
    fail = no;
  });
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
      if (req.method === "POST") {
        const data = await body(req);
        const name = path.slice(5);
        if (path.startsWith("/out/") && /^[\w-]+(\.\d+)?\.png$/.test(name)) {
          mkdirSync(outDir, { recursive: true });
          writeFileSync(join(outDir, name), data);
          written.push(`${name} ${createHash("sha256").update(data).digest("hex").slice(0, 16)}`);
        } else if (path === "/done") finish();
        else if (path === "/fail") fail(new Error(`the page failed: ${data.toString("utf8")}`));
        res.end();
        return;
      }
      serveSite(site, req, res);
    } catch (e) {
      res.statusCode = 500;
      res.end(String(e));
    }
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const port = (server.address() as AddressInfo).port;
  const profile = mkdtempSync(join(tmpdir(), "studio-chrome-"));
  const chrome = spawn(chromePath(), [...CHROME_FLAGS, `--user-data-dir=${profile}`, "--window-size=800,600", `http://127.0.0.1:${port}/?${query}`], { stdio: "ignore" });
  const timer = setTimeout(() => fail(new Error(`no pictures within ${timeoutMs / 1000} s`)), timeoutMs);
  try {
    await finished;
  } finally {
    clearTimeout(timer);
    chrome.kill();
    await new Promise((ok) => chrome.once("exit", ok).once("error", ok));
    server.close();
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Chrome may still hold a file for a moment; the folder is in the system's temp.
    }
  }
  return written;
}

export async function stills(root: string, stage: string, opts: { only?: string[]; look?: string; light?: string; realms?: string } = {}): Promise<string[]> {
  const mapDir = join(root, "data", "cache", "map", stage);
  if (!existsSync(join(mapDir, "stage.json"))) throw new Error(`stage ${stage} is not built. Run: npm run map -- build ${stage}`);
  const out = join(root, "renders", "map", stage);
  const query = [`stage=${stage}`, opts.only?.length ? `shots=${opts.only.join(",")}` : "", opts.look ? `look=${opts.look}` : "", opts.light ? `light=${opts.light}` : "", opts.realms ? `realms=${opts.realms}` : ""].filter(Boolean).join("&");
  const written = await drawInChrome(root, mapDir, out, query);
  return [...written.map((w) => `renders/map/${stage}/${w}`)];
}
