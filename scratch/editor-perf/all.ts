/**
 * Every measurement of the workshop, one after the other, on a computer with a graphics card (about 15 minutes; Chrome
 * windows open and close by themselves). Results land in renders/editor-perf/.
 *   node scratch/editor-perf/all.ts [--quick]
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
const quick = process.argv.includes("--quick");
const run = (...a: string[]) => {
  console.log(`\n== ${a.join(" ")}`);
  const r = spawnSync(process.execPath, ["--no-warnings", join(import.meta.dirname, "run.ts"), ...a], { stdio: "inherit", timeout: 600000 });
  if (r.status !== 0) console.log(`FAILED (${r.status ?? r.signal})`);
};
const [R, K] = ["rhone-uebergang", "rhone-uebergang-karte"];
run("env", R, "2560x1440", "--headed");
run("editor", R, "window", "--headed", "--tag", "-first");
run("editor", R, "window", "--headed", "--tag", "-again", "--trace");
if (!quick) for (const s of ["2560x1440", "1920x1080"]) run("editor", R, s, "--headed");
run("editor", K, "2560x1440", "--headed");
for (const s of quick ? ["2560x1440"] : ["2560x1440", "1920x1080"]) {
  run("layers", R, s, "--headed");
  run("gl", R, s, "--headed");
}
run("layers", K, "2560x1440", "--headed");
run("clip", R, "2560x1440", "--headed");
run("clip", R, "2560x1440", "--software");
run("shots", R, "2560x1440", "--software");
run("gl", R, "2560x1440", "--headed", "--tag", "-again");
run("compare", R, "2560x1440", "--headed");
for (const s of [R, K]) spawnSync(process.execPath, ["--no-warnings", join(import.meta.dirname, "causes.ts"), s], { stdio: "inherit", timeout: 200000 });
spawnSync(process.execPath, ["--no-warnings", join(import.meta.dirname, "rust.ts")], { stdio: "inherit" });
