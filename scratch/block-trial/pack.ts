/** Throw-away (block trial): copies the page and everything it needs into one folder. node scratch/block-trial/pack.ts OUT */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join, relative, resolve } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const out = resolve(process.argv[2]!);
rmSync(out, { recursive: true, force: true });
const seen = new Set<string>();
const add = (f: string) => {
  if (seen.has(f)) return;
  seen.add(f);
  const js = stripTypeScriptTypes(readFileSync(f, "utf8")).replace(/((?:from|import)\s*\(?\s*")(\.[^"]+)\.ts"/g, (_m, a: string, b: string) => {
    add(join(dirname(f), `${b}.ts`));
    return `${a}${b}.js"`;
  });
  const to = join(out, "js", relative(root, f)).replace(/\.ts$/, ".js");
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, js);
};
add(join(import.meta.dirname, "app.ts"));
cpSync(join(root, "data/block-style.json"), join(out, "js/data/block-style.json"));
cpSync(join(import.meta.dirname, "index.html"), join(out, "index.html"));
// The artifact service serves .bin files as downloads only, so the ground travels as text.
mkdirSync(join(out, "bake"), { recursive: true });
for (const f of readdirSync(join(root, "data/cache/block-trial"))) {
  const b = readFileSync(join(root, "data/cache/block-trial", f));
  writeFileSync(join(out, "bake", f.replace(/bin$/, "json")), f.endsWith(".bin") ? JSON.stringify({ base64: b.toString("base64") }) : b);
}
for (const f of ["AlegreyaSans-Medium.ttf", "Cinzel.ttf"]) cpSync(join(root, "src/web/fonts", f), join(out, "fonts", f));
for (const f of ["scenes/rhone-uebergang-nah.json", "scripts/rhone-uebergang-b.json"]) cpSync(join(root, "content", f), join(out, "content", f));
const three = process.env.THREE_DIR ?? join(import.meta.dirname, "node_modules", "three");
for (const f of ["build/three.module.js", "examples/jsm/utils/BufferGeometryUtils.js"]) cpSync(join(three, f), join(out, "three", f.split("/").pop()!));
console.log([...seen].map((f) => relative(root, f)).join("\n"));
