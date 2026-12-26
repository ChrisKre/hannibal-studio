/**
 * Throw-away (block trial): film pictures of the crossing in headless Chrome, timed, and drawn a second time in a new browser.
 *   node scratch/block-trial/film.ts [--card] [--size 1920x1080] [--ss 1.5] [--at 252,258,266] [--clip OUT.mp4 --from 250 --to 260 --fps 25 --workers 3]
 * Without --card the processor draws (SwiftShader), as the film does today; with it the graphics card.
 * Needs: npm install in this folder, CHROME set to a Chrome when Playwright's own is not there.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createRequire } from "node:module";
import { cpus, totalmem } from "node:os";
import { serve } from "./serve.ts";

const a = process.argv.slice(2);
const opt = (k: string, d: string) => (a.includes(`--${k}`) ? a[a.indexOf(`--${k}`) + 1]! : d);
const [w, h] = opt("size", "1920x1080").split("x").map(Number) as [number, number];
const ss = Number(opt("ss", "1.5"));
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)(process.env.PLAYWRIGHT_FROM ? "playwright" : "playwright-core");
const args = ["--force-color-profile=srgb", "--font-render-hinting=none", "--disable-lcd-text", ...(a.includes("--card") ? ["--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])];
const s = await serve();
const open = async () => {
  const b = await chromium.launch({ args, executablePath: process.env.CHROME });
  const p = await b.newPage();
  p.on("console", (m: { text(): string }) => m.text().startsWith("FAIL") && console.log(m.text()));
  await p.goto(s.url);
  await p.waitForFunction("window.ok", null, { timeout: 60000 });
  return { b, p };
};
/** One picture's raw pixels, as src/film/film.ts takes them. */
const shoot = async (p: { evaluate: (f: unknown, x: unknown) => Promise<{ ms: number; read: number; px: string }> }, t: number) => {
  const r = await p.evaluate(async ({ t, w, h, ss }: Record<string, number>) => {
    const a = performance.now();
    // @ts-expect-error: the page's own
    const c = window.trial.film(t, w, h, { ss }) as HTMLCanvasElement;
    const x = c.getContext("2d")!;
    x.getImageData(0, 0, 1, 1);
    const b = performance.now();
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const e = performance.now();
    const blob = new Blob([d]);
    const px = await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok((f.result as string).split(",")[1]!); f.readAsDataURL(blob); });
    return { ms: b - a, read: e - b, px };
  }, { t, w, h, ss });
  return { ...r, px: Buffer.from(r.px, "base64") };
};
const med = (l: number[]) => [...l].sort((x, y) => x - y)[l.length >> 1]!;

if (a.includes("--clip")) {
  const [from, to, fps, n] = [Number(opt("from", "250")), Number(opt("to", "260")), Number(opt("fps", "25")), Number(opt("workers", "3"))];
  const enc = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-framerate", String(fps), "-i", "pipe:0", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-threads", "2", opt("clip", "clip.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
  const pages = await Promise.all(Array.from({ length: n }, open));
  const total = Math.round((to - from) * fps);
  const done = new Map<number, Buffer>();
  let [next, out] = [0, 0];
  const t0 = performance.now();
  await Promise.all(pages.map(async ({ p }) => {
    for (;;) {
      const i = next++;
      if (i >= total) return;
      done.set(i, (await shoot(p, from + i / fps)).px);
      while (done.has(out)) { const f = done.get(out)!; done.delete(out++); if (!enc.stdin.write(f)) await once(enc.stdin, "drain"); }
    }
  }));
  enc.stdin.end();
  await once(enc, "close");
  console.log(JSON.stringify({ clip: opt("clip", "clip.mp4"), pictures: total, workers: n, seconds: Math.round((performance.now() - t0) / 1000), each_ms: Math.round((performance.now() - t0) / total) }));
  for (const q of pages) await q.b.close();
} else {
  const at = opt("at", "6,252,266,450").split(",").map(Number);
  const runs: { ms: number[]; read: number[]; hash: string[] }[] = [];
  let card = "";
  for (let k = 0; k < 2; k++) {
    const { b, p } = await open();
    card = await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2")!; return g.getParameter(g.getExtension("WEBGL_debug_renderer_info")!.UNMASKED_RENDERER_WEBGL); });
    await shoot(p, 200); // shaders and textures, not counted
    const r = { ms: [] as number[], read: [] as number[], hash: [] as string[] };
    for (const t of at) { const q = await shoot(p, t); r.ms.push(q.ms); r.read.push(q.read); r.hash.push(createHash("sha256").update(q.px).digest("hex").slice(0, 16)); }
    runs.push(r);
    await b.close();
  }
  console.log(JSON.stringify({ card, cpu: cpus()[0]!.model, cores: cpus().length, ram_gb: Math.round(totalmem() / 1e9), size: `${w}x${h}`, ss, draw_ms: Math.round(med(runs.flatMap((r) => r.ms))), read_ms: Math.round(med(runs.flatMap((r) => r.read))), same: runs[0]!.hash.filter((q, i) => q === runs[1]!.hash[i]).length + " of " + at.length, hashes: runs[0]!.hash }));
}
s.close();
