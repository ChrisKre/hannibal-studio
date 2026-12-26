/**
 * Throw-away (block trial): the ground a 3D renderer needs, from the stage's recorded height tiles.
 *   node --max-old-space-size=12000 scratch/block-trial/bake.ts
 * Writes data/cache/block-trial/: near.* (20 km x 14 km round the crossing, 20 m), far.* (whole stage, 100 m), trees.bin.
 * Heights come from the tiles as 16-bit decimetres, not from relief.bin, whose one byte makes steps of 1 to 4 m (#408).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Grid, mosaic, resample, type StageConfig } from "../../src/map/build.ts";
import { findInput, readInput, readProvenance } from "../../src/map/provenance.ts";
import { forestAt, hash, riverCells } from "../../src/web/ground-shapes.ts";
import { terrain } from "../../src/web/painted.ts";
import { THEMES } from "../../src/web/theme.ts";

/** Smooth noise from the film's own hash (painted.ts keeps its copy to itself). */
function noise(x: number, y: number, cell: number, k: number): number {
  const [u, v] = [x / cell, y / cell];
  const [c, r] = [Math.floor(u), Math.floor(v)];
  const e = (t: number) => t * t * (3 - 2 * t);
  const [a, b] = [e(u - c), e(v - r)];
  return (hash(c, r, k) * (1 - a) + hash(c + 1, r, k) * a) * (1 - b) + (hash(c, r + 1, k) * (1 - a) + hash(c + 1, r + 1, k) * a) * b;
}
const fbm = (x: number, y: number, cell: number, k: number) => 0.55 * noise(x, y, cell, k) + 0.3 * noise(x, y, cell / 2.7, k + 1) + 0.15 * noise(x, y, cell / 7, k + 2);

const root = process.cwd();
const cfg = JSON.parse(readFileSync(join(root, "data/map/rhone-crossing.json"), "utf8")) as StageConfig & { stage: { tiles?: string[] } };
const dir = join(root, "data/cache/map/rhone-crossing");
const stage = JSON.parse(readFileSync(join(dir, "stage.json"), "utf8"));
const relief = new Uint8Array(readFileSync(join(dir, "relief.bin")));
const rivers = JSON.parse(readFileSync(join(dir, "rivers.json"), "utf8"));
const out = join(root, "data/cache/block-trial");
mkdirSync(out, { recursive: true });

const p = readProvenance(root);
const tile = (id: string) => readInput(root, findInput(p, id));
const m = mosaic((cfg as unknown as { tiles: string[] }).tiles.map((id) => ({ dem: tile(`dem/${id}`), wbm: tile(`wbm/${id}`) })));
const g = new Grid(cfg.stage);
const { z } = resample(m, g, cfg.projection);
const { mask } = riverCells(stage, relief, rivers);
const [W, H, C] = [g.w, g.h, cfg.stage.cell];

/** Distance in cells to the nearest cell where on(i) (two-pass, 1/sqrt2 weights: within 6 % of the true one). */
function distance(w: number, h: number, on: (i: number) => boolean): Float32Array {
  const d = new Float32Array(w * h).fill(1e6);
  for (let i = 0; i < w * h; i++) if (on(i)) d[i] = 0;
  const s = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    let v = d[i]!;
    if (x) v = Math.min(v, d[i - 1]! + 1);
    if (y) { v = Math.min(v, d[i - w]! + 1); if (x) v = Math.min(v, d[i - w - 1]! + s); if (x < w - 1) v = Math.min(v, d[i - w + 1]! + s); }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    let v = d[i]!;
    if (x < w - 1) v = Math.min(v, d[i + 1]! + 1);
    if (y < h - 1) { v = Math.min(v, d[i + w]! + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1]! + s); if (x) v = Math.min(v, d[i + w - 1]! + s); }
    d[i] = v;
  }
  return d;
}
function blur(a: Float32Array, w: number, h: number, r: number, times: number): Float32Array {
  let q = a;
  for (let t = 0; t < times; t++) for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += q[Math.min(h - 1, Math.max(0, y + k * dy)) * w + Math.min(w - 1, Math.max(0, x + k * dx))]!;
      o[y * w + x] = s / (2 * r + 1);
    }
    q = o;
  }
  return q;
}
const land = distance(W, H, (i) => mask[i] === 1);
const deep = distance(W, H, (i) => mask[i] !== 1);
const signed = blur(Float32Array.from(land, (v, i) => (v > 0 ? v - 0.5 : -(deep[i]! - 0.5)) * C), W, H, 1, 2);
const T = terrain(stage, relief, THEMES.hannibal!.lights.day);

function write(name: string, west: number, north: number, w: number, h: number, step: number): void {
  const [i0, j0] = [Math.round((west - cfg.stage.west) / C), Math.round((cfg.stage.north - north) / C)];
  const zz = new Uint16Array(w * h);
  const px = new Uint8Array(w * h * 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let [a, b, n, f] = [0, 0, 0, 0];
    for (let dy = 0; dy < step; dy++) for (let dx = 0; dx < step; dx++) {
      const i = (j0 + y * step + dy) * W + i0 + x * step + dx;
      a += z[i]!; b += signed[i]!; n++;
    }
    const [X, Y] = [west + (x + 0.5) * C * step, north - (y + 0.5) * C * step];
    f = forestAt(T, X, Y);
    zz[y * w + x] = Math.max(0, Math.round((a / n + 10) * 10));
    px[2 * (y * w + x)] = Math.max(0, Math.min(255, Math.round(128 + b / n / (step === 1 ? 4 : 16))));
    px[2 * (y * w + x) + 1] = Math.round(f * 255);
  }
  writeFileSync(join(out, `${name}.z.bin`), zz);
  writeFileSync(join(out, `${name}.g.bin`), px);
  writeFileSync(join(out, `${name}.json`), JSON.stringify({ west, north, w, h, cell: C * step, dist: step === 1 ? 4 : 16 }));
}
const near = { west: -16000, north: -6000, w: 1000, h: 700 };
write("near", near.west, near.north, near.w, near.h, 1);
write("far", cfg.stage.west, cfg.stage.north, W / 5, H / 5, 5);

const trees: number[] = [];
const spacing = 46;
let row = 0;
for (let y = near.north; y > near.north - near.h * C; y -= spacing * 0.82, row++)
  for (let x = near.west + (row % 2) * spacing * 0.5; x < near.west + near.w * C; x += spacing) {
    const [a, b] = [x + (hash(x, y, 81) - 0.5) * spacing * 0.8, y + (hash(x, y, 82) - 0.5) * spacing * 0.8];
    const i = Math.floor((cfg.stage.north - b) / C) * W + Math.floor((a - cfg.stage.west) / C);
    // The film's own invented woods, and small groves on the plain and along the banks so that the close view is not bare.
    const d = signed[i]!;
    const grove = fbm(a / 20, b / 20, 34, 171) > 0.6 || (d < 170 && fbm(a / 20, b / 20, 12, 172) > 0.54);
    if (d < 45 || (forestAt(T, a, b) < 0.5 && !grove) || hash(x, y, 83) > 0.6) continue;
    trees.push(a, b, 0.7 + 0.7 * hash(x, y, 84));
  }
writeFileSync(join(out, "trees.bin"), new Float32Array(trees));
console.log(trees.length / 3, "trees");
