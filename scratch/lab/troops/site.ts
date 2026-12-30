/** node site.ts DIR CFG.json: puts the page, three.js and the drawing code beside the poses in DIR; ../film.mjs films it. */
import { cpSync, readFileSync, writeFileSync } from "node:fs"; import { stripTypeScriptTypes } from "node:module";
const [dir, cfg] = process.argv.slice(2) as [string, string], three = new URL("../../../node_modules/three/", import.meta.url).pathname;
cpSync(`${three}build/three.module.js`, `${dir}/three/three.module.js`); cpSync(`${three}examples/jsm/utils`, `${dir}/three/jsm/utils`, { recursive: true });
cpSync(new URL("page.html", import.meta.url).pathname, `${dir}/page.html`);
for (const f of ["view", "sim", "scene"]) writeFileSync(`${dir}/${f}.js`, stripTypeScriptTypes(readFileSync(new URL(`${f}.ts`, import.meta.url), "utf8")).replaceAll('.ts"', '.js"'));
writeFileSync(`${dir}/cfg.json`, readFileSync(cfg));
