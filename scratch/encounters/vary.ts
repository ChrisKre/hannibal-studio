// How far apart are two versions? Mean over blocks of the distance to the same block, in block lengths, and how differently the front runs.
import { execFileSync } from "node:child_process";
import { loadScene } from "../src/scene/command.ts";
import { fighters, LENGTH as L } from "../src/scene/battle.ts";
import { writeFileSync, readFileSync } from "node:fs";
const front = (n: number, vs: string) => {
  execFileSync("node", ["lab/make.ts"], { env: { ...process.env, VS: vs } });
  const s = loadScene(".", "proto");
  const cols = (t: number) => [2, 3, 4].map((b) => { const f = fighters(s, t).filter((q) => q.battle === b && q.fallen < 0.5); const x0 = -800 + (b - 3) * 27 * L; const out: number[] = [];
    for (let c = -7; c <= 7; c++) { const g = f.filter((q) => q.unit.side === "carthage" && Math.abs((q.x - x0) / L - c) < 0.6), h = f.filter((q) => q.unit.side === "gauls" && Math.abs((q.x - x0) / L - c) < 0.6); out.push(g.length && h.length ? (Math.max(...g.map((q) => q.y)) + Math.min(...h.map((q) => q.y))) / 2 / L : NaN); } return out; });
  return { s, cols };
};
const rows: number[] = [];
for (const vs of ["1,2,3", "4,5,6", "7,8,9", "10,11,12", "7,7,7"]) {
  const { cols } = front(0, vs);
  const d: number[] = [];
  for (let t = 45; t <= 60; t += 3) { const c = cols(t); for (const [a, b] of [[0, 1], [0, 2], [1, 2]] as const) { const e = c[a]!.map((v, i) => v - c[b]![i]!).filter((v) => !Number.isNaN(v)); d.push(Math.sqrt(e.reduce((q, v) => q + v * v, 0) / e.length)); } }
  console.log(vs, "front lines apart, block lengths: mean", (d.reduce((a, b) => a + b, 0) / d.length).toFixed(2), "least", Math.min(...d).toFixed(2)); rows.push(...d);
}
execFileSync("node", ["lab/make.ts"]);
