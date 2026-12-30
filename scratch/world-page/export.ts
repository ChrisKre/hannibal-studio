/**
 * The map over time (src/web/world.ts, #553) as a folder of plain files, so that the owner can open it as a private page
 * without a checkout. The code is the studio's own with its types stripped; the notes go into the page's store.
 *
 *   node scratch/world-page/export.ts DIR [--series NAME]     (needs the series' stage: `npm run map -- build STAGE`)
 *
 * Publish DIR's files as an artifact that may use `db`, readable for viewers and writable for the owner alone.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join, relative } from "node:path";
import { constants, gzipSync } from "node:zlib";
// First, because the settings are read as soon as they are imported.
import { REPO, ROOT as root } from "../../src/cli/series.ts";
import { COMMANDERS } from "../../src/kits/banner/index.ts";
import { SIGN_FONTS } from "../../src/kits/signs/look.ts";
import { sceneSite } from "../../src/scene/command.ts";
import { CAMPAIGN, MAP_OVER_TIME } from "../../src/scene/settings.ts";

if (!MAP_OVER_TIME) throw new Error("data/series.json names no map_over_time");
const { stage, about } = MAP_OVER_TIME;
const out = process.argv[2];
if (!out) throw new Error("export.ts DIR [--series NAME]");
const site = sceneSite(root, "");
site.dirs.studio = join(REPO, "src", "studio");
const DIRS = Object.keys(site.dirs).join("|");
const put = (path: string, data: string | Buffer) => {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), data);
};
const from = (path: string) => site.files?.[`/${path}`] ?? join(site.dirs[path.split("/")[0]!]!, path.split("/").slice(1).join("/"));

/** Every module the page needs, by its address on the studio's server. */
const done = new Set<string>();
function take(path: string): void {
  if (done.has(path)) return;
  done.add(path);
  if (!path.endsWith(".ts")) return put(path, readFileSync(from(path)));
  let code = stripTypeScriptTypes(readFileSync(from(path), "utf8"));
  code = code.replace(/(from |import\()["'](\.[^"']+)["']/g, (_, how: string, to: string) => {
    // As the browser resolves it: ".." at the top stays at the top.
    const at = new URL(to, `http://x/${path}`).pathname.slice(1);
    take(at);
    const rel = relative(dirname(path), at).replace(/\.ts$/, ".js").replaceAll("\\", "/");
    return `${how}"${rel.startsWith(".") ? rel : `./${rel}`}"`;
  });
  for (const m of code.matchAll(/from ["']three\/addons\/([^"']+)["']/g)) take(`three/examples/jsm/${m[1]}`);
  // Addresses from the server's top become addresses from the folder's.
  const plain = code;
  if (path === "web/ground.ts") {
    const asked = "fetch(`${base}/relief.bin`).then((r) => r.arrayBuffer())";
    if (!code.includes(asked)) throw new Error("ground.ts loads the heights in another way now: change this too");
    code = code.replace(asked, () => 'fetch(`${base}/relief.json`).then((r) => r.json()).then(([b]) => new Response(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())');
  }
  code = code.replaceAll("url(/web/", "url(${ROOT}web/").replace(new RegExp(`(["\`])/((?:${DIRS})/|world\\.json|facts\\.json)`, "g"), "ROOT + $1$2").replace(/(ROOT \+ "web\/[\w-]+)\.ts"/g, '$1.js"');
  put(path.replace(/\.ts$/, ".js"), code === plain ? code : `const ROOT = new URL("${"../".repeat(path.split("/").length - 1)}", import.meta.url).href;\n${code}`);
}
take("web/world.ts");
take("web/block-worker.ts");
take("three/build/three.module.js");
// Every font the page loads before it draws, each with its licence.
const fonts = [...new Set(["Cinzel.ttf", "AlegreyaSans-Medium.ttf", "AlegreyaSans-Bold.ttf", "AlegreyaSans-ExtraBold.ttf", ...Object.values(SIGN_FONTS).map((f) => f.file)])];
const licences = readdirSync(site.dirs.web! + "/fonts").filter((f) => f.endsWith("-OFL.txt") && fonts.some((x) => x.startsWith(f.slice(0, -"-OFL.txt".length))));
for (const f of [...fonts, ...licences]) take(`web/fonts/${f}`);
for (const f of [`data/realms/${CAMPAIGN}.json`, "data/borders.json", `stages/${stage}/stage.json`, `stages/${stage}/rivers.json`]) take(f);
for (const f of readdirSync(site.dirs.portraits!).filter((x) => x.endsWith("-banner.webp") && x.slice(0, -"-banner.webp".length) in COMMANDERS)) take(`portraits/${f}`);
for (const [path, make] of Object.entries(site.made!)) put(path.slice(1), JSON.stringify(make()));

// The heights: the first byte of four is the old look's shading, which nothing here reads.
const relief = readFileSync(from(`stages/${stage}/relief.bin`));
for (let i = 0; i < relief.length; i += 4) relief[i] = 0;
// Packed, and as text in a JSON file: the page's host serves no other binary data.
put(`stages/${stage}/relief.json`, JSON.stringify([gzipSync(relief, { level: 9, strategy: constants.Z_FILTERED }).toString("base64")]));

put("index.html", `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>Karte im Lauf des Krieges</title>
<meta name="claude:search" content="${about}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;background:#1c140f;color:#eadcc0;font:16px system-ui,sans-serif}</style>
<script type="importmap">{"imports":{"three":"./three/build/three.module.js","three/addons/":"./three/examples/jsm/"}}</script></head><body>
<script type="module">
const say = (e) => { document.body.textContent = "Die Karte lässt sich hier nicht zeigen: " + (e?.message ?? e); };
try {
  const { main } = await import("./web/world.js");
  const { pageStore } = await import("./web/world-store.js");
  const late = new Promise((ok) => setTimeout(ok, 10000, null));
  const db = Promise.race([window.claude?.use("db") ?? null, late]).then((x) => x && pageStore(x));
  const none = { in: "map/campaign", notes: [] };
  await main({
    read: async () => (await db)?.read() ?? none,
    step: async (s) => { const d = await db; if (!d) throw new Error("diese Ansicht darf nichts speichern"); return d.step(s); },
  });
} catch (e) { say(e); }
</script></body></html>
`);
console.log(`${done.size} files in ${out}`);
