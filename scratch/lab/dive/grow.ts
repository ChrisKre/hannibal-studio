/**
 * D: the close map opens on its own spot at the crossing, with a ragged edge, and grows until it fills the picture, while the far map blurs (issue 978, second pass).
 * ?how=back is the same way backwards. Unlike mix.ts it bends nothing: both maps are plain pictures, moved and scaled. The close map is never needed wider than 44 km.
 */
import { CROSSING } from "/lab/river.ts";
import { type Cam, cameraD, cl, FIRST, FPS, H, LEAN, SECONDS, sm, W } from "/lab/path.ts";
const back = new URLSearchParams(location.search).get("how") === "back";
/** The change, in seconds: the spot opens, the edge has left the picture. */
const OPENS = 1.6, FULL = 3.5;
const canvas = (w = W, h = H) => { const c = document.createElement("canvas"); [c.width, c.height] = [w, h]; return c; };
const out = canvas(), ox = out.getContext("2d")!, spot = canvas(), sx = spot.getContext("2d")!, mask = canvas(), mx = mask.getContext("2d")!; document.body.append(out);
interface Plate { im: ImageBitmap; river: [number, number][] }
const kept = new Map<string, Promise<Plate>>();
const plate = (map: string, n: number): Promise<Plate> => { const k = `/plates/${map}-${String(n).padStart(3, "0")}`; if (kept.size > 8) kept.delete(kept.keys().next().value!); if (!kept.has(k)) kept.set(k, (async () => ({ ...(await (await fetch(`${k}.json`)).json()), im: await createImageBitmap(await (await fetch(`${k}.png`)).blob()) }))()); return kept.get(k)!; };
/** Up to second 1.2 the pictures are those of A; from then on the armies of A fade, those of D stay. */
const far = (n: number) => plate(n < 1.2 * FPS ? "far" : "wide", n);
/** Where a picture taken by camera `a` lies in the picture of camera `b`: scale, left, top. */
const onto = (a: Cam, b: Cam): [number, number, number] => { const s = a.wide / b.wide, m = b.wide / W; return [s, W / 2 + (a.x - b.x) / m - (W / 2) * s, H / 2 - (a.y - b.y) / m / LEAN - (H / 2) * s]; };
const h1 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n1 = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h1(i, j) * (1 - u) + h1(i + 1, j) * u) * (1 - v) + (h1(i, j + 1) * (1 - u) + h1(i + 1, j + 1) * u) * v; };
const fb = (x: number, y: number) => 0.5 * n1(x, y) + 0.27 * n1(x * 2.1, y * 2.1) + 0.15 * n1(x * 4.3, y * 4.3) + 0.08 * n1(x * 9, y * 9);
(window as any).draw = async (now: number) => {
  const t = back ? SECONDS - 1 / FPS - now : now, n = Math.round(t * FPS), c = cameraD(t);
  if (t < FULL) {
    const F = await far(n), soft = 9 * sm(t, OPENS, OPENS + 1);
    ox.filter = soft > 0.05 ? `blur(${soft}px) brightness(${1 - 0.18 * sm(t, OPENS, 2.9)})` : "none"; ox.drawImage(F.im, 0, 0); ox.filter = "none";
  }
  if (t > OPENS) {
    const m = Math.max(n, FIRST), N = await plate("spot", m), at = cameraD(m / FPS); let [s, x, y] = onto(at, c);
    if (t < FULL) {
      // The crossing of the close map starts on the crossing of the far one, some kilometres off, and slides to its true place.
      const F = await far(n), f = F.river[CROSSING]!, r = N.river[CROSSING]!, slide = 1 - sm(t, 1.9, 3.2);
      const cross = [r[0] * s + x, r[1] * s + y], by = [(f[0] - cross[0]!) * slide, (f[1] - cross[1]!) * slide]; x += by[0]!; y += by[1]!; cross[0]! += by[0]!; cross[1]! += by[1]!;
      // How far the spot reaches, as a part of the close picture's half: first over its own land, then over the whole picture.
      const size = 1 * sm(t, OPENS - 0.05, OPENS + 0.7) + 1.5 * sm(t, 2.7, FULL), half = [(W / 2) * s, (H / 2) * s], mid = [x + half[0]!, y + half[1]!];
      const u0 = sm(t, OPENS, OPENS + 0.7), cx = cross[0]! + (mid[0]! - cross[0]!) * u0, cy = cross[1]! + (mid[1]! - cross[1]!) * u0, d = mx.createImageData(W, H), feather = 0.36 * Math.min(1, size), held = c.wide > at.wide;
      for (let j = 0, q = 3; j < H; j++) for (let i = 0; i < W; i++, q += 4) {
        const a = (i - cx) / half[0]!, b = (j - cy) / half[1]!; if (Math.abs(a) > size + 0.3 || Math.abs(b) > size + 0.3) continue;
        // The raggedness belongs to the land and grows with it.
        const px = (i - x) / s, py = (j - y) / s, rag = (fb(px / 74, py / 74) - 0.5) * 0.42 + (fb(px / 15 + 50, py / 15) - 0.5) * 0.2, e = Math.hypot(a, b) + rag * Math.min(1, size * 1.6);
        const k = cl((size - e) / feather), rim = held ? cl((1 - Math.max(Math.abs((i - mid[0]!) / half[0]!), Math.abs((j - mid[1]!) / half[1]!))) / 0.08) : 1; d.data[q] = 255 * k * k * (3 - 2 * k) * rim;
      }
      mx.putImageData(d, 0, 0); sx.globalCompositeOperation = "source-over"; sx.clearRect(0, 0, W, H); sx.drawImage(N.im, x, y, W * s, H * s); sx.globalCompositeOperation = "destination-in"; sx.drawImage(mask, 0, 0);
      // A soft dark seam lifts the spot off the blurred land.
      ox.save(); ox.shadowColor = `rgba(12,14,8,${0.4 * (1 - sm(t, 2.7, FULL))})`; ox.shadowBlur = 5 + 13 * sm(t, OPENS, 2.6); ox.drawImage(spot, 0, 0); ox.restore();
    } else ox.drawImage(N.im, x, y, W * s, H * s);
  }
  ox.font = "7px sans-serif"; ox.textAlign = "right"; ox.fillStyle = "rgba(230,214,172,.55)"; ox.fillText("produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved", W - 6, H - 5);
  const url = out.toDataURL("image/png"); return url.slice(url.indexOf(",") + 1);
};
