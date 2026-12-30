/** node shadow/site.ts DIR: puts the page, three.js and the men of the troop trial in DIR beside land.bin; film.mjs films it. */
import { cpSync, readFileSync, writeFileSync } from "node:fs"; import { stripTypeScriptTypes } from "node:module";
const dir = process.argv[2]!, three = new URL("../../../node_modules/three/", import.meta.url).pathname, here = (f: string) => new URL(f, import.meta.url).pathname;
cpSync(`${three}build/three.module.js`, `${dir}/three/three.module.js`); cpSync(`${three}examples/jsm/utils`, `${dir}/three/jsm/utils`, { recursive: true }); cpSync(here("page.html"), `${dir}/page.html`);
writeFileSync(`${dir}/view.js`, stripTypeScriptTypes(readFileSync(here("../troops/view.ts"), "utf8")));
