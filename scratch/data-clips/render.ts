/**
 * Draws the clips in headless Chrome and encodes them.
 *   node render.ts                       every clip, 1920x1080, 30 frames a second, into out/
 *   node render.ts 2 5                   only these
 *   SET=names node render.ts             the clips of names.ts, for the place names episode
 *   SET=night node render.ts             the same movements as road signs at night
 *   SET=board node render.ts --at 0      the stills of the storyboard
 *   SET=scene2 node render.ts            scene 2 of the place names film, up to scene12; SOUND=FILE.wav lays its voice under it
 *   node render.ts 2 --at 0,4.5,7        single frames as jpg, to look at (OUT=FOLDER/ puts either elsewhere)
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { chromium } from "playwright-core";

const HERE = new URL(".", import.meta.url).pathname, OUT = process.env.OUT ?? `${HERE}out/`, FPS = 30;
const SETS: Record<string, { code: string[]; data: string; list: string }> = {
  clips: { code: ["clips.ts"], data: "data.json", list: "CLIPS" },
  names: { code: ["names.ts"], data: "names.json", list: "CLIPS" },
  night: { code: ["names.ts", "names-night.ts"], data: "names.json", list: "NIGHT" },
  board: { code: ["names.ts", "names-night.ts", "board.ts"], data: "board.json", list: "BOARD" },
};
SETS.opening = { code: ["names.ts", "names-night.ts", "spoken.ts", "parts.ts", "opening.ts"], data: "opening-data.json", list: "OPENING" };
SETS.returns = { ...SETS.opening, code: [...SETS.opening.code, "returns.ts"], list: "RETURNS" };
SETS.film = { code: [...SETS.returns.code, "film-kit.ts", "film-letter.ts", "film-names.ts", "film-council.ts", "film-maps.ts", "film-after.ts", "film-end.ts", "film.ts"], data: "film-data.json", list: "FILM" };
for (let n = 1; n <= 12; n++) SETS[`scene${n}`] = { code: ["names.ts", "names-night.ts", "spoken.ts", ...(n === 2 ? [] : ["parts.ts"]), `scene${n}.ts`], data: `scene${n}-data.json`, list: `SCENE${n}` };
const SET = SETS[process.env.SET ?? "clips"];
const args = process.argv.slice(2), at = args.indexOf("--at");
const stills = at < 0 ? null : args[at + 1].split(",").map(Number);
const only = (at < 0 ? args : args.slice(0, at)).map(Number);
mkdirSync(OUT, { recursive: true });

const js = (f: string) => stripTypeScriptTypes(readFileSync(HERE + f, "utf8")).replace(/^import .*$/gm, "").replace(/^export /gm, "").replace(/^declare .*$/gm, "");
const face = (w: number) => `@font-face{font-family:"Barlow Semi Condensed";font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(`${HERE}node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-${w}-normal.woff2`, "base64")})}`;
const page = `<!doctype html><meta charset="utf-8"><style>${face(500)}${face(600)}</style><canvas id="c" width="1920" height="1080"></canvas>
<script>${readFileSync(`${HERE}node_modules/d3/dist/d3.min.js`, "utf8")}</script>
<script>const DATA = ${readFileSync(`${HERE}.cache/${SET.data}`, "utf8").replaceAll("<", "\\u003c")};</script>
<script>${js("kit.ts")}\n${SET.code.map(js).join("\n")}
const pen = document.getElementById("c").getContext("2d", { willReadFrequently: true }); const made = {};
window.list = ${SET.list}.map((c) => ({ id: c.id, seconds: c.seconds }));
window.frame = async (i, t, type) => {
  made[i] ??= ${SET.list}[i].make(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; made[i](pen, t);
  const b = await new Promise((ok) => pen.canvas.toBlob(ok, type, 0.95));
  return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.readAsDataURL(b); });
};</script>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--font-render-hinting=none", "--disable-lcd-text", "--disable-gpu", "--no-sandbox"] });
const open = async () => { const p = await browser.newPage(); p.on("pageerror", (e) => { console.error(e); process.exitCode = 1; }); await p.setContent(page); await p.evaluate("Promise.all(['700 50px Inter', '500 50px Barlow Semi Condensed', '600 50px Barlow Semi Condensed'].map((f) => document.fonts.load(f)))"); return p; };
const first = await open();
const list = (await first.evaluate("window.list")) as { id: string; seconds: number }[];
const wanted = list.map((c, i) => ({ ...c, i })).filter((c) => !only.length || only.includes(c.i + 1));
const shot = (p: typeof first, i: number, t: number, type: string) => p.evaluate(([a, b, c]) => (window as any).frame(a, b, c), [i, t, type] as const).then((s) => Buffer.from(s as string, "base64"));

if (stills) {
  for (const c of wanted) for (const t of stills) writeFileSync(`${OUT}${c.id}-${t}s.jpg`, await shot(first, c.i, t, "image/jpeg"));
} else {
  await Promise.all(wanted.map(async (c) => {
    // One clip alone is drawn on several pages at once, its frames handed on in order.
    const pages = await Promise.all(Array.from({ length: wanted.length > 1 ? 1 : 4 }, open)), frames = Math.floor(c.seconds * FPS), sound = process.env.SOUND;
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", ...(sound ? ["-i", sound, "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "48000", "-c:a", "aac", "-b:a", "160k"] : []), "-c:v", "libx264", "-threads", wanted.length > 1 ? "2" : "4", "-preset", wanted.length > 1 ? "slow" : "medium", "-crf", wanted.length > 1 ? "18" : "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${OUT}${c.id}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise<void>((ok, no) => ff.on("close", (code) => (code ? no(new Error(`ffmpeg ${code}`)) : ok())));
    const drawn: Promise<Buffer>[] = [];
    const draw = (f: number) => { if (f < frames) (drawn[f] = (drawn[f - pages.length] ?? Promise.resolve()).then(() => shot(pages[f % pages.length], c.i, f / FPS, "image/jpeg"))).catch(() => {}); };
    for (let f = 0; f < pages.length * 2; f++) draw(f);
    for (let f = 0; f < frames; f++) { const b = await drawn[f]; draw(f + pages.length * 2); delete drawn[f - pages.length]; if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once("drain", r)); }
    ff.stdin.end(); await done; for (const p of pages) await p.close();
    console.log(c.id);
  }));
}
await browser.close();
