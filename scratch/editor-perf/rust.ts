/** Throw-away: the land tile in TypeScript, WebAssembly and native Rust; and the build's slowest step, reading height files, on one and on many threads. */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { landPixel } from "../../src/web/land.ts";
import { THEMES } from "../../src/web/theme.ts";
import { readTiff } from "../../src/map/tiff.ts";

const root = resolve(import.meta.dirname, "../..");
if (!isMainThread) {
  for (const f of workerData as string[]) readTiff(readFileSync(f));
  parentPort!.postMessage("done");
} else {
  const at = (process.argv[2] ?? join(root, "data/cache/map")) + "/rhone-crossing";
  const stage = JSON.parse(readFileSync(join(at, "stage.json"), "utf8"));
  const relief = new Uint8Array(readFileSync(join(at, "relief.bin")));
  const st = THEMES.hannibal!.land!;
  const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!;
  const js = (tx: number, ty: number, mpp: number) => {
    const out = new Uint8Array(512 * 512 * 8);
    const side = 512 * mpp;
    for (let py = 0; py < 512; py++) for (let px = 0; px < 512; px++) {
      const q = landPixel({ stage, relief }, st, tx * side + (px + 0.5) * mpp, (ty + 1) * side - (py + 0.5) * mpp, mpp);
      [q.land, q.hatch].forEach((o, n) => { const k = 4 * (n * 512 * 512 + py * 512 + px); if (o[3]! > 0) { for (let c = 0; c < 3; c++) out[k + c] = o[c]! / o[3]! + 0.5; out[k + 3] = o[3]! * 255 + 0.5; } });
    }
    return out;
  };
  const wasm = async (file: string) => {
    const { instance } = await WebAssembly.instantiate(readFileSync(file));
    const e = instance.exports as any;
    const b = stage.box;
    const p = e.stage(stage.width, stage.height, b.west, b.north, b.cell, stage.relief.top);
    new Uint8Array(e.memory.buffer, p, relief.length).set(relief);
    return (tx: number, ty: number, mpp: number) => { const o = e.paint(tx, ty, mpp); return new Uint8Array(e.memory.buffer, o, 512 * 512 * 8).slice(); };
  };
  const T = join(import.meta.dirname, "rust/target");
  const ways: Record<string, (tx: number, ty: number, mpp: number) => Uint8Array> = { typescript: js };
  if (existsSync(join(import.meta.dirname, "land.wasm"))) ways.wasm = await wasm(join(import.meta.dirname, "land.wasm"));
  for (const [n, f] of [["wasm_simd", "simd/wasm32-unknown-unknown/release/land.wasm"]] as const) if (existsSync(join(T, f))) ways[n] = await wasm(join(T, f));
  for (const mpp of [4, 16]) {
    const row: Record<string, unknown> = { mpp };
    const ref = js(-1, 0, mpp);
    for (const [n, f] of Object.entries(ways)) {
      f(0, 0, mpp);
      const ms: number[] = [];
      for (let i = 0; i < 8; i++) { const a = performance.now(); f(i - 4, 0, mpp); ms.push(performance.now() - a); }
      const o = f(-1, 0, mpp);
      let d = 0;
      for (let i = 0; i < o.length; i++) if (o[i] !== ref[i]) d++;
      row[n] = { ms: Math.round(med(ms)), bytes_that_differ: d };
    }
    console.log(JSON.stringify(row));
  }
  const bin = join(T, "release/bench" + (process.platform === "win32" ? ".exe" : ""));
  const b = stage.box;
  if (existsSync(bin)) console.log(execFileSync(bin, [join(at, "relief.bin"), stage.width, stage.height, b.west, b.north, b.cell, stage.relief.top].map(String), { encoding: "utf8" }).trim());
  const dem = process.argv[3] ?? join(root, "data/cache/dem");
  const files = existsSync(dem) ? readdirSync(dem).filter((f) => /DEM\.tif$/.test(f)).slice(0, 48).map((f) => join(dem, f)) : [];
  if (files.length) {
    let a = performance.now();
    for (const f of files.slice(0, 12)) readTiff(readFileSync(f));
    console.log(JSON.stringify({ height_files: 12, one_thread_ms_each: Math.round((performance.now() - a) / 12) }));
    const n = Math.min(12, cpus().length);
    a = performance.now();
    await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => new Worker(import.meta.filename, { workerData: files.filter((_, i) => i % n === k) }).once("message", ok).once("error", no))));
    console.log(JSON.stringify({ height_files: files.length, threads: n, ms_each: Math.round((performance.now() - a) / files.length) }));
  }
}
