/**
 * The approved fresco look (docs/history/code/style.ts.txt), for the browser: tints by height, shadow 0.78, light 0.62,
 * plaster, no contours. The palette and the plaster are the old code's, unchanged apart from taking plain arrays.
 */
type Rgb = [number, number, number];

export const FRESCO = {
  land: "#dcc08a",
  outside: "#4a2a1d",
  river: "#42706f",
  /** The sea as the water body mask has it today: the river's colour, paler. Not part of the approved look; coasts came with the Rhône stage. */
  sea: "#8fa9a2",
  ink: "#321911",
  halo: "rgba(240, 222, 178, 0.85)",
  tints: [[0, "#d8c291"], [250, "#dcbc82"], [700, "#d2a86c"], [1300, "#bf8c58"], [2000, "#a57049"], [2700, "#c0a07a"], [3500, "#f1e5c8"]] as [number, string][],
  shadow: 0.78,
  light: 0.62,
  shade: [52, 22, 14] as Rgb,
};

export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** Colours for every pair of height byte and light byte, as packed RGBA (style.ts `palette`, unchanged). */
export function palette(flat: number, top: number): Uint32Array {
  const s = FRESCO;
  const out = new Uint32Array(65536);
  const stops = s.tints.map(([h, c]) => [h, rgb(c)] as const);
  for (let g = 0; g < 256; g++) {
    const h = (g / 255) ** 2 * top;
    let k = stops.findIndex((t) => t[0] > h);
    if (k < 0) k = stops.length - 1;
    const [h0, c0] = stops[Math.max(0, k - 1)]!;
    const [h1, c1] = stops[k]!;
    const f = h1 > h0 ? Math.min(1, Math.max(0, (h - h0) / (h1 - h0))) : 0;
    const base = c0.map((v, i) => v + f * (c1[i]! - v));
    for (let r = 0; r < 256; r++) {
      const lit = r / flat;
      const dark = lit < 1 ? Math.min(1, (1 - lit) * s.shadow) : 0;
      const bright = lit > 1 ? Math.min(0.75, (lit - 1) * 1.6 * s.light) : 0;
      const [a, b, c] = base.map((v, i) => Math.round(dark ? v + (s.shade[i]! - v) * dark : v + (255 - v) * bright));
      out[(g << 8) | r] = (255 << 24) | (c! << 16) | (b! << 8) | a!;
    }
  }
  return out;
}

/**
 * Paints relief bytes (R light, G height, B flags) into colours. A lake is painted as level ground at its surface:
 * the mask says water lies there today, and the ground beneath is unknown, so neither water nor relief is claimed.
 */
export function paint(relief: Uint8Array, w: number, h: number, flat: number, top: number): ImageData {
  const colours = palette(flat, top);
  const image = new ImageData(w, h);
  const px = new Uint32Array(image.data.buffer);
  const [r, g, b] = rgb(FRESCO.sea);
  const sea = (255 << 24) | (b << 16) | (g << 8) | r;
  for (let i = 0; i < w * h; i++) {
    if (relief[4 * i + 2]! & 4) {
      px[i] = sea;
      continue;
    }
    const lake = relief[4 * i + 2]! & 1;
    px[i] = colours[(relief[4 * i + 1]! << 8) | (lake ? flat : relief[4 * i]!)]!;
  }
  return image;
}

/** A repeating square of blotchy, slightly speckled plaster, drawn over the map by multiplication (style.ts, unchanged). */
export function plaster(): HTMLCanvasElement {
  const n = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(n, n);
  const hash = (x: number, y: number, k: number) => {
    let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ Math.imul(k, 0xc2b2ae3d);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
  };
  const blur = (x: number, y: number, cells: number, k: number) => {
    const [u, v] = [(x / n) * cells, (y / n) * cells];
    const [c, r] = [Math.floor(u), Math.floor(v)];
    const ease = (t: number) => t * t * (3 - 2 * t);
    const [a, b] = [ease(u - c), ease(v - r)];
    const at = (i: number, j: number) => hash((c + i) % cells, (r + j) % cells, k);
    return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
  };
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const v = 0.5 * blur(x, y, 5, 1) + 0.3 * blur(x, y, 14, 2) + 0.2 * blur(x, y, 48, 3);
      const speck = hash(x, y, 4) > 0.992 ? 0.06 : 0;
      const lightness = 1 - 0.2 * Math.max(0, 0.62 - v) - speck - 0.025 * hash(x, y, 5);
      image.data.set([255 * lightness, 253 * lightness, 248 * lightness, 255], (y * n + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
