/** Works a trial out and writes one file for the page: node scratch/blocks/moves/bake.ts OUT_DIR [fight march foot …] */
import { mkdirSync, writeFileSync } from "node:fs";
import { Field, DT, type Order } from "./sim.ts";
import { FIGHT, KINDS, MARCH, RING, large } from "./orders.ts";
const [dir, ...names] = process.argv.slice(2), ALL: Record<string, Order> = { fight: FIGHT, march: MARCH, ring: RING, ...KINDS };
for (const k of ["fight", "march"]) ALL[`${k}-large`] = large(ALL[k]!);
mkdirSync(dir!, { recursive: true });
for (const name of names.length ? names : Object.keys(ALL)) {
  const f = new Field(ALL[name]!), frames: number[][] = [], darts: number[][] = [], pressure: number[][] = [], n = Math.round(ALL[name]!.seconds * 30); let worst = 0, pairs = 0, fast = 0;
  for (let i = 0; i < n; i++) {
    pressure.push(f.all.map((b) => Math.round(b.press * 100) / 100)); frames.push(f.picture().map((v) => Math.round(v * 1000) / 1000)); darts.push(f.flying().map((v) => Math.round(v * 100) / 100));
    const a = f.all.filter((b) => b.dead > f.t); let p = 0;
    for (let x = 0; x < a.length; x++) { fast = Math.max(fast, a[x]!.sp / 14.4); for (let y = x + 1; y < a.length; y++) { const o = Math.abs(a[x]!.x - a[y]!.x) < 34 ? f.over(a[x]!, a[y]!) : null; if (o && o[2] - 0.8 > 1) p++, (worst = Math.max(worst, o[2] - 0.8)); } }
    pairs += p; for (let k = 0; k < Math.round(1 / 30 / DT); k++) f.step();
  }
  writeFileSync(`${dir}/${name}.json`, JSON.stringify({ n: f.all.length, frames, darts, dust: f.dust, pressure }));
  console.log(name, f.log.join("; "), `| overlapping pairs ${(pairs / n).toFixed(2)} a picture, deepest ${worst.toFixed(1)} | fastest ${fast.toFixed(1)} lengths/s | fallen`, f.runs.map((u) => `${u.o.id} ${u.all.filter((b) => b.dead <= f.t).length}`).join(" "));
}
