/** node scratch/city-pictures/draw.ts JOBS.json OUT [WORKERS] : draws the workshop's pictures with the studio's renderer. */
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { body, CHROME_FLAGS, serveSite } from "../../src/map/stills.ts";
import { sceneSite } from "../../src/scene/command.ts";
const { chromium } = createRequire("/")("playwright");
const root = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
const [jobs, out, n = "1"] = process.argv.slice(2);
mkdirSync(out!, { recursive: true });
const site = sceneSite(root, "/web/zz-still.ts");
site.files = { ...site.files, "/jobs.json": jobs! };
const t = Date.now();
await Promise.all(Array.from({ length: Number(n) }, (_, i) => new Promise<void>((ok) => {
  let b: any;
  const s = createServer(async (q, r) => {
    if (q.method !== "POST") return serveSite(site, q, r);
    const d = await body(q);
    r.end();
    if (q.url!.startsWith("/out/")) writeFileSync(join(out!, q.url!.slice(5)), d);
    else {
      if (q.url === "/fail") console.log("FAIL", d.toString());
      if (q.url === "/fail" && d.toString().startsWith("Script error")) return;
      await b.close(); s.close(); ok();
    }
  }).listen(0, "127.0.0.1", async () => {
    b = await chromium.launch({ args: CHROME_FLAGS.slice(1) });
    const p = await b.newPage();
    p.on("console", (m: any) => console.log(m.text().slice(0, 1500))); p.on("pageerror", (e: Error) => console.log("ERR", e.stack));
    await p.goto(`http://localhost:${(s.address() as AddressInfo).port}/?me=${i}&of=${n}`);
  });
})));
console.log("seconds", (Date.now() - t) / 1000);
process.exit(0);
