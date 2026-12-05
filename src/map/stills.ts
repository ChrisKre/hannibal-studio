/**
 * Stills for the owner, drawn by the same browser code the film will use: a tiny server on a free port, headless Chrome
 * with the GPU off, and each picture sent back from the page as a Blob. Pictures go to renders/map/STAGE (outside git).
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join, normalize, sep } from "node:path";

/** The rendering rules (AGENTS.md): no GPU, no hinting, no subpixel text. */
export const CHROME_FLAGS = [
  "--headless=new",
  "--disable-gpu",
  "--disable-gpu-compositing",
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

export function chromePath(): string {
  const candidates = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  const found = candidates.find((c) => c && existsSync(c));
  if (!found) throw new Error("Chrome not found. Set CHROME to its path.");
  return found;
}

const body = (req: IncomingMessage) =>
  new Promise<Buffer>((ok, fail) => {
    const parts: Buffer[] = [];
    req.on("data", (d: Buffer) => parts.push(d));
    req.on("end", () => ok(Buffer.concat(parts)));
    req.on("error", fail);
  });

/** Serves the page, the browser code and one stage's built files, and receives pictures. */
export async function drawInChrome(root: string, mapDir: string, outDir: string, query: string, timeoutMs = 180000): Promise<string[]> {
  const written: string[] = [];
  let finish!: () => void;
  let fail!: (e: Error) => void;
  const finished = new Promise<void>((ok, no) => {
    finish = ok;
    fail = no;
  });
  const web = join(root, "src", "web");
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const path = decodeURIComponent(url.pathname);
      if (req.method === "POST") {
        const data = await body(req);
        if (path.startsWith("/out/") && /^[\w-]+\.png$/.test(path.slice(5))) {
          mkdirSync(outDir, { recursive: true });
          writeFileSync(join(outDir, path.slice(5)), data);
          written.push(`${path.slice(5)} ${createHash("sha256").update(data).digest("hex").slice(0, 16)}`);
        } else if (path === "/done") finish();
        else if (path === "/fail") fail(new Error(`the page failed: ${data.toString("utf8")}`));
        res.end();
        return;
      }
      if (path === "/") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000}</style><script type="module" src="/web/still.ts"></script>`);
        return;
      }
      const [dir, rel] = path.startsWith("/web/") ? [web, path.slice(5)] : path.startsWith("/map/") ? [mapDir, path.slice(5)] : [undefined, ""];
      const file = dir && normalize(join(dir, rel));
      if (!file || !file.startsWith(dir + sep) || !existsSync(file)) {
        res.statusCode = 404;
        res.end();
        return;
      }
      if (file.endsWith(".ts")) {
        res.setHeader("Content-Type", "text/javascript; charset=utf-8");
        res.end(stripTypeScriptTypes(readFileSync(file, "utf8")));
      } else {
        res.setHeader("Content-Type", file.endsWith(".json") ? "application/json" : "application/octet-stream");
        res.end(readFileSync(file));
      }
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

export async function stills(root: string, stage: string, opts: { only?: string[] } = {}): Promise<string[]> {
  const mapDir = join(root, "data", "cache", "map", stage);
  if (!existsSync(join(mapDir, "stage.json"))) throw new Error(`stage ${stage} is not built. Run: npm run map -- build ${stage}`);
  const out = join(root, "renders", "map", stage);
  const query = opts.only?.length ? `shots=${opts.only.join(",")}` : "";
  const written = await drawInChrome(root, mapDir, out, query);
  return [...written.map((w) => `renders/map/${stage}/${w}`)];
}
