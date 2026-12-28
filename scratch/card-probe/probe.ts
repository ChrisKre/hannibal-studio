/**
 * Does the graphics card draw the same second the same way every time, and if not, what differs?
 *   node scratch/card-probe/probe.ts [--from 300] [--frames 20] [--runs 3] [--passes 2] [--size 3840x2160] [--off LIST[;LIST…]] [--angle NAME] [--cpu]
 * Every run is a new Chrome that draws the frames `passes` times. The first pass of the first run is the measure; every
 * other picture is compared with it pixel by pixel. `--off` leaves things out: smoke, flames, parts (tents and stakes),
 * soil, blocks, props, shadow, woods; nudge moves what the last passes read by a ten-millionth and compares with the picture without it; several lists apart by ";" are tried one after the other ("" is the whole picture).
 * It writes into the system's temp folder only and says where the pictures of the first difference lie.
 */
import { spawn, spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { body, CARD_FLAGS, CHROME_FLAGS, chromePath, serveSite } from "../../src/map/stills.ts";
import { sceneSite } from "../../src/scene/command.ts";

const root = join(import.meta.dirname, "..", "..");
const args = process.argv.slice(2);
const opt = (name: string, other: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : other);
const [from, frames, runs, passes] = [Number(opt("from", "300")), Number(opt("frames", "20")), Number(opt("runs", "3")), Number(opt("passes", "2"))];
const [w, h] = opt("size", "3840x2160").split("x").map(Number) as [number, number];
const angle = opt("angle", "");
const flags = [...(args.includes("--cpu") ? CHROME_FLAGS : CARD_FLAGS), ...(angle ? [`--use-angle=${angle}`] : [])];
const site = sceneSite(root, "/probe/page.ts");
site.dirs.probe = import.meta.dirname;
site.dirs.src = join(root, "src");
site.dirs.scratch = join(root, "scratch");
site.entry = "/scratch/card-probe/page.ts";
const size = w * h * 4;

async function variant(off: string): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "card-probe-"));
  const raw = openSync(join(dir, "first.raw"), "w+");
  const plans: string[] = [];
  let shown = false;
  console.log(`\nleft out: ${off || "nothing"}${angle ? `, drawn through ${angle}` : ""}`);
  for (let run = 0; run < runs; run++) {
    const found: { pass: number; k: number; pixels: number; most: number; box: number[] }[] = [];
    let plansDiffer = 0;
    let drawer = "";
    let finish!: () => void;
    let fail!: (e: Error) => void;
    const over = new Promise<void>((ok, no) => ([finish, fail] = [ok, no]));
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method !== "POST") return serveSite(site, req, res);
      const data = await body(req);
      if (url.pathname === "/drawer") drawer = String(data);
      if (url.pathname === "/over") finish();
      if (url.pathname === "/fail") fail(new Error(String(data)));
      if (url.pathname === "/pixels") {
        const [pass, k, plan] = [Number(url.searchParams.get("pass")), Number(url.searchParams.get("k")), url.searchParams.get("plan")!];
        if (run === 0 && pass === 0) {
          writeSync(raw, data, 0, size, k * size);
          plans[k] = plan;
        } else {
          if (plans[k] !== plan) plansDiffer++;
          const first = Buffer.allocUnsafe(size);
          readSync(raw, first, 0, size, k * size);
          if (!first.equals(data)) {
            let [pixels, most] = [0, 0];
            const box = [w, h, 0, 0];
            for (let i = 0; i < size; i += 4) {
              const d = Math.max(Math.abs(first[i]! - data[i]!), Math.abs(first[i + 1]! - data[i + 1]!), Math.abs(first[i + 2]! - data[i + 2]!));
              if (!d) continue;
              pixels++;
              most = Math.max(most, d);
              const [x, y] = [(i / 4) % w, Math.floor(i / 4 / w)];
              [box[0], box[1], box[2], box[3]] = [Math.min(box[0]!, x), Math.min(box[1]!, y), Math.max(box[2]!, x), Math.max(box[3]!, y)];
            }
            found.push({ pass, k, pixels, most, box });
            if (!shown) {
              shown = true;
              // Both pictures, and white wherever they differ.
              const spots = Buffer.alloc(size, 255);
              for (let i = 0; i < size; i += 4) if (first.readUInt32LE(i) === data.readUInt32LE(i)) spots.writeUInt32LE(0xff000000, i);
              for (const [name, b] of [["a", first], ["b", data], ["where", spots]] as const) {
                writeFileSync(join(dir, `${name}.raw`), b);
                spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-i", join(dir, `${name}.raw`), join(dir, `${name}.png`)]);
                rmSync(join(dir, `${name}.raw`));
              }
              console.log(`  pictures: ${dir}`);
            }
          }
        }
      }
      res.end();
    });
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    const profile = mkdtempSync(join(tmpdir(), "card-probe-chrome-"));
    const query = new URLSearchParams({ scene: opt("scene", "rhone-uebergang"), first: String(from * 30), count: String(frames), passes: String(passes), w: String(w), h: String(h), off: off === "nudge" && run === 0 ? "" : off });
    const chrome = spawn(chromePath(), [...flags, `--user-data-dir=${profile}`, "--window-size=800,600", `http://127.0.0.1:${(server.address() as AddressInfo).port}/?${query}`], { stdio: "ignore" });
    const timer = setTimeout(() => fail(new Error("no end within 15 minutes")), 900000);
    try {
      await over;
    } finally {
      clearTimeout(timer);
      chrome.kill();
      await new Promise((ok) => (chrome.exitCode !== null || chrome.signalCode !== null ? ok(0) : chrome.once("exit", ok)));
      server.close();
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
    if (run === 0) console.log(`  drawn by ${drawer}`);
    for (let pass = run ? 0 : 1; pass < passes; pass++) {
      const f = found.filter((x) => x.pass === pass);
      console.log(`  run ${run + 1}, pass ${pass + 1}: ${f.length} of ${frames} pictures differ${plansDiffer ? `, ${plansDiffer} PLANS DIFFER` : ""}`);
      for (const x of f.slice(0, 6)) console.log(`    picture ${x.k}: ${x.pixels} pixels, at most ${x.most} of 255 steps, within ${x.box.join(",")}`);
    }
  }
  closeSync(raw);
  rmSync(join(dir, "first.raw"));
  if (!shown) rmSync(dir, { recursive: true });
}
for (const off of opt("off", "").split(";")) await variant(off);
