/** node bake.ts OUT: writes both fights as poses, 30 pictures a second, and measures them by the same rules. */
import { mkdirSync, writeFileSync } from "node:fs";
import { Fight, POSE } from "./sim.ts"; import { FIGHT, SECONDS } from "./scene.ts"; import { problems, today } from "./today.ts";
const out = process.argv[2]!, N = 576, F = SECONDS * 30; mkdirSync(out, { recursive: true });
const old = new Float32Array(N * POSE * F), neu = new Float32Array(N * POSE * F);
console.log("studio says:", problems());
for (let k = 0; k < F; k++) today(k / 30, old.subarray(k * N * POSE, (k + 1) * N * POSE));
const f = new Fight(FIGHT);
for (let k = 0; k < F; k++) { f.pose(neu, k * N * POSE); f.step(); f.step(); }
writeFileSync(`${out}/today.bin`, old); writeFileSync(`${out}/new.bin`, neu);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** The same rules for both: read from the poses alone. */
function measure(p: Float32Array) {
  const g = (k: number, i: number, c: number) => p[(k * N + i) * POSE + c]!;
  let [inside, most, jerk, spin, alive, slip, way, sync, syncN] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 2; k < F; k++) {
    let now = 0;
    for (let i = 0; i < N; i++) {
      if (g(k, i, 5) > 0) continue;
      alive++;
      const v = [0, 1].map((c) => (g(k, i, c) - g(k - 1, i, c)) * 30), w = [0, 1].map((c) => (g(k - 1, i, c) - g(k - 2, i, c)) * 30);
      if (Math.hypot(v[0]! - w[0]!, v[1]! - w[1]!) * 30 > 8) jerk++;
      if (Math.abs(wrap(g(k, i, 2) - g(k - 1, i, 2))) * 30 > 6.5) spin++;
      const d = Math.hypot(v[0]!, v[1]!) / 30;
      if (d * 30 > 0.4) { way += d; const s = (c: number) => Math.hypot(g(k, i, c) - g(k - 1, i, c), g(k, i, c + 1) - g(k - 1, i, c + 1)); slip += Math.min(s(7), s(10)); }
      if (k % 5 === 0) for (let j = i + 1; j < N; j++) if (g(k, j, 5) === 0 && Math.abs(g(k, i, 0) - g(k, j, 0)) < 0.4 && Math.hypot(g(k, i, 0) - g(k, j, 0), g(k, i, 1) - g(k, j, 1)) < 0.4) now++;
    }
    inside += now; most = Math.max(most, now);
  }
  return { "pairs inside each other, mean": +(inside / (F / 5)).toFixed(1), "at worst": most, "seconds beyond a human's push, per man and minute": +((jerk / alive) * 60).toFixed(2), "seconds of spinning, per man and minute": +((spin / alive) * 60).toFixed(2), "cm the standing foot slides per metre": +((slip / way) * 100).toFixed(1) };
}
const [a, b] = [measure(old), measure(neu)]; console.table({ today: a, new: b });
console.log("blows", f.blows);
writeFileSync(`${out}/measured.json`, JSON.stringify({ today: a, new: b, blows: f.blows }, null, 1));
