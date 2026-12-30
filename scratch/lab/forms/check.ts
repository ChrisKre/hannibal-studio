/** node check.ts 7,8,99: every trial, measured like the ones in ../arms. */
import { run } from "../arms/check.ts"; import { SECONDS, phalanx, ring, tortoise } from "./scenes.ts"; import { formation } from "./sheet.ts"; import { spawn } from "node:child_process";
const all = [["phalanx, javelins", phalanx(true), SECONDS.phalanx], ["phalanx, no time", phalanx(false), SECONDS.phalanx], ["wall, tortoise", tortoise(true), SECONDS.tortoise], ["wall, open", tortoise(false), SECONDS.tortoise], ["ring, closed", ring(false), SECONDS.ring], ["ring, sally", ring(true), SECONDS.ring]] as const;
if (process.argv[3]) { const [n, k] = process.argv[3].split("/").map(Number) as [number, number]; console.log(JSON.stringify(run([...all[n]![1]], all[n]![2], k))); }
else {
  // A formation nobody attests is refused.
  let refused = ""; try { formation("hannibal", "gauls", "phalanx", -216); } catch (e) { refused = String((e as Error).message); } console.log("refused:", refused);
  const q = all.flatMap((a, i) => (process.argv[2] ?? "7").split(",").map((k) => [`${a[0]} #${k}`, `${i}/${k}`] as const)), out: Record<string, Record<string, unknown>> = {}, names = q.map((a) => a[0]);
  const go = async () => { for (let n; (n = q.shift()); ) { const c = spawn(process.execPath, ["--no-warnings", import.meta.filename, "0", n[1]]); let s = ""; c.stdout.on("data", (b) => (s += b)); c.stderr.on("data", (b) => process.stderr.write(b)); await new Promise((r) => c.on("close", r)); out[n[0]] = JSON.parse(s); } }; await Promise.all([go(), go(), go(), go()]);
  for (const n of names) console.log(n, JSON.stringify(out[n]));
}
