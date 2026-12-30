/** What every style shares: the data, the frame, the places, the words. All sizes are in units of a 1920 x 1080 frame. */
export const W = 1920, H = 1080;
export const MAP = { x: 1040, y: 38, k: 1.16 };

export async function load() {
  const meta = await (await fetch("/grid/grid.json")).json();
  const buf = await (await fetch("/grid/grid.bin")).arrayBuffer();
  const n = meta.w * meta.h, more = await fetch("/grid/places.json");
  return { ...meta, ...(more.ok ? await more.json() : {}), pop: new Uint16Array(buf, 0, n), age: new Uint16Array(buf, n * 2, n), land: new Uint8Array(buf, n * 4, n) };
}

/** The same random numbers on every run. */
export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
export const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function ramp(stops) {
  const cs = stops.map(hex);
  return (t) => {
    const f = clamp(t) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(f));
    return cs[i].map((v, j) => mix(v, cs[i + 1][j], f - i));
  };
}
export const rgb = (c, a = 1) => `rgba(${c.map(Math.round).join(",")},${a})`;

/** Mean age from 40 (0) to 52 (1): the one scale of all styles. */
export const AGES = [40, 52];
export const ageT = (a) => (a - AGES[0]) / (AGES[1] - AGES[0]);

/** Blur in both directions, sigma in cells. */
export function blur(src, w, h, sigma) {
  const r = Math.ceil(sigma * 3), k = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) { k.push(Math.exp((-i * i) / (2 * sigma * sigma))); sum += k[i + r]; }
  let a = src;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const b = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0;
      for (let i = -r; i <= r; i++) {
        const X = x + dx * i, Y = y + dy * i;
        if (X >= 0 && X < w && Y >= 0 && Y < h) v += a[Y * w + X] * k[i + r];
      }
      b[y * w + x] = v / sum;
    }
    a = b;
  }
  return a;
}

/** Mean age around each cell, weighted by people, and people per km2, both smoothed. `land` is 0 to 1. */
export function fields(d, sigma) {
  const n = d.w * d.h, p = new Float32Array(n), pa = new Float32Array(n), all = new Float32Array(n), on = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    all[i] = d.pop[i];
    on[i] = d.land[i];
    if (d.age[i]) { p[i] = d.pop[i]; pa[i] = (d.pop[i] * d.age[i]) / 100; }
  }
  const P = blur(p, d.w, d.h, sigma), PA = blur(pa, d.w, d.h, sigma);
  const age = P.map((v, i) => (v > 1e-4 ? PA[i] / v : 0));
  return { age, pop: blur(all, d.w, d.h, sigma), land: blur(on, d.w, d.h, 1.2) };
}

/** Value between cells. */
export function at(f, d, x, y) {
  x = clamp(x - 0.5, 0, d.w - 1.001); y = clamp(y - 0.5, 0, d.h - 1.001);
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, o = j * d.w + i;
  return (f[o] * (1 - u) + f[o + 1] * u) * (1 - v) + (f[o + d.w] * (1 - u) + f[o + d.w + 1] * u) * v;
}

/** Squares of `size` km: people and their mean age. */
export function squares(d, size) {
  const out = [];
  for (let y = 0; y < d.h; y += size) for (let x = 0; x < d.w; x += size) {
    let pop = 0, p = 0, pa = 0, cells = 0;
    for (let j = y; j < Math.min(d.h, y + size); j++) for (let i = x; i < Math.min(d.w, x + size); i++) {
      const o = j * d.w + i;
      if (!d.pop[o]) continue;
      cells++; pop += d.pop[o];
      if (d.age[o]) { p += d.pop[o]; pa += (d.pop[o] * d.age[o]) / 100; }
    }
    if (cells && p) out.push({ x: x + size / 2, y: y + size / 2, col: x / size, row: y / size, pop, age: pa / p, share: cells / (size * size) });
  }
  return out;
}

/** Longitude and latitude to grid cells (ETRS89-LAEA; the sphere is good to about a kilometre here, enough for a label). */
export function cell(d, lon, lat) {
  const q = Math.PI / 180, R = 6371.0072, a = (lat) => lat * q, l = (lon - 10) * q;
  const p = a(lat), p0 = a(52), k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  const x = 4321 + R * k * Math.cos(p) * Math.sin(l), y = 3210 + R * k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
  return [x - d.x0, d.y1 + 1 - y];
}
export const CITIES = [["Berlin", 13.405, 52.52], ["Hamburg", 9.993, 53.551], ["München", 11.576, 48.137], ["Köln", 6.96, 50.938], ["Leipzig", 12.374, 51.34], ["Stuttgart", 9.18, 48.776]];

export const flat = (x, y) => [MAP.x + x * MAP.k, MAP.y + y * MAP.k];

export const WORDS = {
  small: "Zensus 2022",
  title: ["Wo Deutschland", "alt ist"],
  sub: ["Durchschnittsalter der Menschen,", "Kilometer für Kilometer"],
  young: "40 Jahre und jünger", old: "52 Jahre und älter",
  source: "Daten: Statistische Ämter des Bundes und der Länder, Zensus 2022, 1-km-Gitter (dl-de/by-2-0), eigene Darstellung. Umriss: Natural Earth.",
  smooth: " Werte geglättet.",
};

/** Paper grain or film noise over what is drawn: `amount` in steps of 0 to 255. */
export function grain(ctx, amount, seed = 1) {
  const { width: w, height: h } = ctx.canvas, img = ctx.getImageData(0, 0, w, h), p = img.data, r = random(seed);
  for (let i = 0; i < p.length; i += 4) { const n = (r() + r() - 1) * amount; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}
export function layer(S) {
  const c = new OffscreenCanvas(W * S, H * S), x = c.getContext("2d", { willReadFrequently: false });
  x.scale(S, S);
  return x;
}
/** Puts a layer on another, whatever the scale. */
export const put = (ctx, l) => ctx.drawImage(l.canvas, 0, 0, W, H);
