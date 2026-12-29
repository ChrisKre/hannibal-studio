/** node scratch/city-pictures/zoom.ts : how far walls and middle of each city move while the camera comes nearer. */
import { cityLand, cityPieces } from "../../src/kits/cities/index.ts";
import { CITIES } from "../../src/scene/settings.ts";
import { citiesOf } from "../../src/scene/block-map.ts";
import { checkGround } from "../../src/scene/stand-check.ts";
const root = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
const { on } = checkGround(root, "campaign") as any;
const places = JSON.parse((await import("node:fs")).readFileSync(root + "/data/cache/map/campaign/stage.json", "utf8")).places;
let ms = 0, n = 0;
for (const c of CITIES) {
  let was: any = null, worst = 0, at = 0, sum = 0, pops = 0, max = 0;
  for (let km = 2400; km > 350; km *= 0.985) {
    const t0 = performance.now();
    const s = citiesOf(places, on, { x: 0, y: 0, mpu: km * 1000 / 1280 }, {}).find((q) => q.id === c.id)!;
    const b = cityLand(s, on), P = cityPieces(b);
    ms += performance.now() - t0; n++;
    const px = km * 1000 / 1920;
    // middle and reach on the picture, relative to the spot
    const v = [(b.x - s.spot[0]) / px, (b.y - s.spot[1]) / px, ...Array.from({ length: 24 }, (_, i) => b.radius(i / 24 * 6.283) * b.k / px)];
    if (was) { const d = Math.max(...v.map((q, i) => Math.abs(q - was.v[i]))); sum += d; if (d > worst) [worst, at] = [d, km]; pops = Math.max(pops, Math.abs(P.length - was.n)); }
    was = { v, n: P.length }; max = Math.max(max, P.length);
  }
  console.log(c.id.padEnd(13), "worst px/step", worst.toFixed(1), "at km", at.toFixed(0), "pieces", max, "change", pops);
}
console.log("ms a city and size", (ms / n).toFixed(1));
