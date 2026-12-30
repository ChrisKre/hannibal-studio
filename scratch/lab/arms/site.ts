/** node site.ts DIR FILM [forms]: puts the page, three.js and the code beside each other in DIR; ../film.mjs films it. */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { stripTypeScriptTypes } from "node:module";
const [dir, film, kit] = process.argv.slice(2) as [string, string, string?], here = (p: string) => new URL(p, import.meta.url).pathname, three = here("../../../node_modules/three/"); mkdirSync(dir, { recursive: true });
cpSync(`${three}build/three.module.js`, `${dir}/three/three.module.js`); cpSync(`${three}examples/jsm/utils`, `${dir}/three/jsm/utils`, { recursive: true }); cpSync(here("page.html"), `${dir}/page.html`);
for (const f of ["../troops/view", "../troops/sim", "world", "draw", ...(kit ? [`../${kit}/sheet`, `../${kit}/scenes`, `../${kit}/films`] : ["scenes", "films"])]) writeFileSync(`${dir}/${f.split("/").at(-1)}.js`, stripTypeScriptTypes(readFileSync(here(`${f}.ts`), "utf8")).replaceAll('.ts"', '.js"').replaceAll(/"\.\.\/(troops|arms)\//g, '"./'));
writeFileSync(`${dir}/cfg.json`, JSON.stringify({ film }));
