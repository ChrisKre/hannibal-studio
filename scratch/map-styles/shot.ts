/**
 * Stills and clips of the map styles.
 * node shot.ts GRID_DIR OUT_DIR STYLE [STYLE…]            a still of each, 3840 x 2160 (SCALE=1 for 1920 x 1080)
 *   The looks of the first episode (ep1-…) have a second view at town scale: STYLE@ort.
 * node shot.ts GRID_DIR OUT_DIR --clip STYLE              a clip of clips.js, 1920 x 1080, 30 pictures a second (FROM, TO: seconds; EVERY: only each nth picture, as JPG)
 */
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join, normalize } from "node:path";

const here = import.meta.dirname, [grid, out, ...args] = process.argv.slice(2) as [string, string, ...string[]];
const { chromium } = createRequire(import.meta.url)("playwright");
const FONTS: [string, string, number[]][] = [["Archivo Black", "archivo-black", [400]], ["Space Grotesk", "space-grotesk", [300, 400, 500, 700]], ["Fraunces", "fraunces", [400, 600, 900]], ["Inter Tight", "inter-tight", [400, 500, 700, 900]], ["Bricolage Grotesque", "bricolage-grotesque", [400, 600, 700, 800]], ["Barlow Semi Condensed", "barlow-semi-condensed", [500, 600, 700]]];
const css = FONTS.flatMap(([n, f, ws]) => ws.map((w) => `@font-face{font-family:"${n}";font-weight:${w};src:url(/node_modules/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2)}`)).join("");
const loads = JSON.stringify(FONTS.flatMap(([n, , ws]) => ws.map((w) => `${w} 20px "${n}"`)));
const page = `<!doctype html><meta charset="utf-8"><style>${css}</style><script type="module">
import { load } from "/common.js"; await Promise.all(${loads}.map((f) => document.fonts.load(f)));
const d = await load(), C = {};
const blob = async (c, type, q) => new Uint8Array(await (await c.convertToBlob({ type, quality: q })).arrayBuffer());
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
window.still = async (style, S) => { const [f, view] = style.split("@"), m = await import("/styles/" + f + ".js"), c = new OffscreenCanvas(1920 * S, 1080 * S), x = c.getContext("2d"); x.scale(S, S); m.draw(x, d, S, view); return b64(await blob(c, "image/png")); };
window.frame = async (style, t, type) => { const m = (await import("/clips.js")).CLIPS[style], c = (C.c ??= new OffscreenCanvas(1920, 1080)), x = (C.x ??= c.getContext("2d")); x.reset(); m.frame(x, d, t); return b64(await blob(c, type, 0.93)); };
window.seconds = async (style) => (await import("/clips.js")).CLIPS[style].seconds;
window.ok = 1;</script>`;
const TYPES: Record<string, string> = { js: "text/javascript", json: "application/json", woff2: "font/woff2" };
const server = createServer((q, r) => {
  const p = normalize(decodeURIComponent(q.url!.split("?")[0]!));
  if (p === "/") return void r.setHeader("content-type", "text/html").end(page);
  const file = p.startsWith("/grid/") ? join(grid, p.slice(6)) : join(here, p);
  if (!existsSync(file)) return void r.writeHead(404).end();
  r.setHeader("content-type", TYPES[p.split(".").pop()!] ?? "application/octet-stream");
  createReadStream(file).pipe(r);
});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ args: ["--disable-gpu", "--font-render-hinting=none", "--disable-lcd-text", "--force-color-profile=srgb"] });
const tab = await browser.newPage();
tab.on("console", (m: { text(): string }) => console.log(m.text()));
tab.on("pageerror", (e: Error) => console.log("ERROR", e.message));
await tab.goto(`http://127.0.0.1:${(server.address() as { port: number }).port}/`);
await tab.waitForFunction("window.ok", null, { timeout: 60000 });
mkdirSync(out, { recursive: true });
if (args[0] === "--clip") {
  const style = args[1]!, all: number = await tab.evaluate((s: string) => (window as any).seconds(s), style);
  const every = Number(process.env.EVERY ?? 1), from = Math.round(Number(process.env.FROM ?? 0) * 30), to = Math.round(Number(process.env.TO ?? all) * 30);
  const film = every > 1 ? null : spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-threads", "2", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(out, `${style}${process.env.FROM ? "-" + from : ""}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
  for (let f = from; f < to; f += every) {
    const b = Buffer.from(await tab.evaluate(([s, t, y]: [string, number, string]) => (window as any).frame(s, t, y), [style, f / 30, film ? "image/png" : "image/jpeg"]), "base64");
    if (!film) writeFileSync(join(out, `${style}-${String(f).padStart(4, "0")}.jpg`), b);
    else if (!film.stdin!.write(b)) await new Promise((ok) => film.stdin!.once("drain", ok));
  }
  if (film) { film.stdin!.end(); await new Promise((ok) => film.on("close", ok)); }
} else for (const style of args) {
  const t = Date.now();
  writeFileSync(join(out, `${style}.png`), Buffer.from(await tab.evaluate(([s, S]: [string, number]) => (window as any).still(s, S), [style, Number(process.env.SCALE ?? 2)]), "base64"));
  console.log(style, Date.now() - t, "ms");
}
await browser.close();
server.close();
