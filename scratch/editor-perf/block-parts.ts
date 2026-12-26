/**
 * Where a picture of the block trial spends its time without a graphics card, and what a kept ground could save.
 *   (npm install in scratch/block-trial, bake.ts first)   node scratch/editor-perf/block-parts.ts [WxH]
 * Parts are switched off one at a time in scratch/block-trial's own drawing. Throw-away code.
 */
import { createRequire } from "node:module";
import { join } from "node:path";
import { serve } from "../block-trial/serve.ts";
const [w, h] = (process.argv[2] ?? "1920x1080").split("x").map(Number);
const { chromium } = createRequire(join(import.meta.dirname, "../block-trial/package.json"))("playwright-core");
const s = await serve();
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--force-color-profile=srgb", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"] });
const p = await b.newPage();
await p.goto(s.url);
await p.waitForFunction("window.ok", null, { timeout: 60000 });
const out = await p.evaluate(async ([w, h]: number[]) => {
  const { look, film } = (window as any).trial;
  const [scene, R] = [look.scene, look.R];
  // The ground's pieces, the trees and the rest, told apart by how the trial makes them.
  const all: any[] = [];
  scene.traverse((o: any) => o.isMesh && all.push(o));
  const ground = all.filter((o) => !o.isInstancedMesh);
  const many = all.filter((o) => o.isInstancedMesh);
  const trees = many.filter((o) => o.count > 200 || o.instanceMatrix.count > 3000);
  const shot = (t: number) => { const ms = []; for (let i = 0; i < 3; i++) { const a = performance.now(); const c = film(t, w, h, { ss: 1.25 }); c.getContext("2d").getImageData(0, 0, 1, 1); ms.push(performance.now() - a); } return Math.round(ms.sort((x, y) => x - y)[1]!); };
  const off = (list: any[], f: () => number) => { const l = list.map((o) => o.layers.mask); list.forEach((o) => (o.layers.mask = 0)); const r = f(); list.forEach((o, i) => (o.layers.mask = l[i])); return r; };
  shot(200);
  const rows = [];
  for (const t of [6, 252, 266, 450]) {
    const row: any = { t, whole: shot(t) };
    row.without_trees = off(trees, () => shot(t));
    row.without_ground = off(ground, () => shot(t));
    row.units_only = off([...trees, ...ground], () => shot(t));
    R.shadowMap.enabled = false;
    scene.traverse((o: any) => o.material && (o.material.needsUpdate = true));
    shot(t);
    row.without_shadows = shot(t);
    R.shadowMap.enabled = true;
    scene.traverse((o: any) => o.material && (o.material.needsUpdate = true));
    shot(t);
    rows.push(row);
  }
  return { pieces: { ground: ground.length, trees: trees.length, other: many.length - trees.length }, rows };
}, [w, h]);
console.log(JSON.stringify(out, null, 1));
await b.close();
s.close();
