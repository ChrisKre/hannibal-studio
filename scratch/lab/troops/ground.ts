/** node ground.ts TER OUT: the heights round the Col Clapier (Terrain Tiles, terrarium, zoom 12, saved as X-Y.png in TER) on the stage's metres, every 20 m, as OUT/ground.f32 with OUT/ground.json. */
import { spawnSync } from "node:child_process"; import { readFileSync, writeFileSync } from "node:fs";
import { inverse } from "../../../src/map/projection.ts";
const [ter, out] = process.argv.slice(2) as [string, string], root = new URL("../../..", import.meta.url).pathname;
const g = { west: -36000, north: 17000, cell: 20, w: 1300, h: 850 }, p = JSON.parse(readFileSync(`${root}/data/map/alps.json`, "utf8")).projection;
const tile = (lon: number, lat: number) => [((lon + 180) / 360) * 4096, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 4096];
const xy: number[][] = []; for (let j = 0; j <= 17; j++) for (let i = 0; i <= 26; i++) xy.push(tile(...inverse(p, g.west + i * 50 * g.cell, g.north - j * 50 * g.cell)));
writeFileSync(`${out}/ground.json`, JSON.stringify(g));
const py = `
import sys, json, glob, os, numpy as np
from PIL import Image
q = np.array(json.load(sys.stdin)).reshape(18, 27, 2)
j, i = np.mgrid[0:${g.h}, 0:${g.w}] / 50.0
def lerp(a, y, x):
    y0 = np.minimum(y.astype(int), a.shape[0] - 2); x0 = np.minimum(x.astype(int), a.shape[1] - 2); u = y - y0; v = x - x0
    return (a[y0, x0] * (1 - v) + a[y0, x0 + 1] * v) * (1 - u) + (a[y0 + 1, x0] * (1 - v) + a[y0 + 1, x0 + 1] * v) * u
tx, ty = lerp(q[..., 0], j, i), lerp(q[..., 1], j, i)
X0, Y0 = 2123, 1468; big = np.zeros((5 * 256, 6 * 256))
for f in glob.glob(sys.argv[1] + "/*.png"):
    x, y = map(int, os.path.basename(f)[:-4].split("-")); a = np.asarray(Image.open(f).convert("RGB")).astype(float)
    big[(y - Y0) * 256:(y - Y0 + 1) * 256, (x - X0) * 256:(x - X0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
z = lerp(big, (ty - Y0) * 256 - 0.5, (tx - X0) * 256 - 0.5).astype("<f4")
print(z.min(), z.max()); z.tofile(sys.argv[2])`;
console.log(spawnSync("python3", ["-I", "-c", py, ter, `${out}/ground.f32`], { input: JSON.stringify(xy) }).output.join("\n"));
