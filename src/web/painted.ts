/**
 * The painted campaign-map look (docs/style.md), beside the fresco one. This file is the house style: the layers and
 * how each is drawn. Colours and light come from a theme (theme.ts).
 *
 * Layers, bottom to top, each drawn on its own so that a scene can fade, move or time it:
 *   ground · realms · rivers · path · woods · snow · light · paper
 * Troops, standards and words follow in signs.ts, placed by frame.ts.
 *
 * Everything follows from the stage, the route and the theme: no clock, no chance. The noise is a hash of ground
 * coordinates, so nothing swims when the camera moves.
 *
 * **Woods are invented.** No data says where forest stood in 218 BC: they grow by noise below a tree line, on ground
 * that is not too steep (docs/design/painted-look-and-effects.md, #145).
 */
import { type Moment, routeUpTo, type Scene, type View } from "../scene/model.ts";
import type { Rivers, Stage } from "./ground.ts";
import { riverWidth } from "./ground.ts";
import { forward, type Projection } from "../geo/projection.ts";
import { type Borders, FADE_KM, holds, type PlacedArea, placeRealms, type RealmFile, type RiverLines, type Xy } from "../geo/realms.ts";
import { drawMoods, type MoodNow } from "./moods.ts";
import { landIn, type LandSource, type LandTile, levelsFor, type TilePainter, tilesFor } from "./land.ts";
import type { CounterStyle, Light, Rgb, Rung, Theme } from "./theme.ts";

type Ctx = CanvasRenderingContext2D;

/** The layers this file draws, in order. `invented` marks what no data gives. */
export const LAYERS = [
  { id: "ground", invented: false },
  { id: "land", invented: true },
  { id: "rivers", invented: false },
  { id: "path", invented: false },
  { id: "woods", invented: true },
  { id: "realms", invented: false },
  { id: "snow", invented: false },
  { id: "light", invented: false },
  { id: "paper", invented: false },
] as const;
export type LayerId = (typeof LAYERS)[number]["id"];

export const hash = (x: number, y: number, k: number) => {
  let h = Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca77) ^ Math.imul(k, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};
function noise(x: number, y: number, cell: number, k: number): number {
  const [u, v] = [x / cell, y / cell];
  const [c, r] = [Math.floor(u), Math.floor(v)];
  const e = (t: number) => t * t * (3 - 2 * t);
  const [a, b] = [e(u - c), e(v - r)];
  return (hash(c, r, k) * (1 - a) + hash(c + 1, r, k) * a) * (1 - b) + (hash(c, r + 1, k) * (1 - a) + hash(c + 1, r + 1, k) * a) * b;
}
const fbm = (x: number, y: number, cell: number, k: number) => 0.55 * noise(x, y, cell, k) + 0.3 * noise(x, y, cell / 2.7, k + 1) + 0.15 * noise(x, y, cell / 7, k + 2);
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const v = clamp(t);
  return v * v * (3 - 2 * v);
};

// ---------- the ground under a light ----------

/** What the look needs to know of the stage, per cell, under one rung of the light ladder. */
export interface Terrain {
  w: number;
  h: number;
  cell: number;
  west: number;
  north: number;
  /** Metres. */
  z: Float32Array;
  /** Broad light from heights smoothed over about 250 m; 1 is level ground. */
  form: Float32Array;
  /** Fine light from the heights themselves; 1 is level ground. */
  fine: Float32Array;
  /** 0 to 1: how far the cell lies below its surroundings. */
  hollow: Float32Array;
  /** Rise over run. */
  slope: Float32Array;
  /** 0 to 1: in the shadow another height throws. */
  cast: Float32Array;
  lake: Uint8Array;
  /** The sea, as the water body mask has it today. */
  sea: Uint8Array;
  /** 0 to 1 on sea cells: 1 at the shore, falling to 0 about 4 km out. */
  shore: Float32Array;
}

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))]!;
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / (2 * r + 1);
      acc += src[row + Math.min(w - 1, x + r + 1)]! - src[row + Math.max(0, x - r)]!;
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]!;
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / (2 * r + 1);
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x]! - tmp[Math.max(0, y - r) * w + x]!;
    }
  }
  return out;
}

/**
 * The stage's heights lit by a sun. The light is computed here from the heights, not taken from the stage's light
 * byte, because that byte is one fixed sun. Shadows are swept away from the sun: a running shadow height falls with
 * the sun's angle, and ground below it lies in shadow. The sweep runs along rows, so the sun must stand in the west;
 * a morning sun is #146.
 */
export function terrain(stage: Stage, relief: Uint8Array, light: Light): Terrain {
  const [w, h, cell, top] = [stage.width, stage.height, stage.box.cell, stage.relief.top];
  const z = new Float32Array(w * h);
  const lake = new Uint8Array(w * h);
  const sea = new Uint8Array(w * h);
  const land = new Float32Array(w * h);
  let anySea = false;
  for (let i = 0; i < w * h; i++) {
    z[i] = (relief[4 * i + 1]! / 255) ** 2 * top;
    lake[i] = relief[4 * i + 2]! & 1;
    sea[i] = relief[4 * i + 2]! & 4 ? 1 : 0;
    land[i] = sea[i] ? 0 : 1;
    if (sea[i]) anySea = true;
  }
  // How much land lies within about 4 km: the paler water along a shore.
  const rsh = Math.max(1, Math.round(2000 / cell));
  const shore = anySea ? boxBlur(boxBlur(land, w, h, rsh), w, h, rsh) : land.fill(0);
  // Radii in cells for about 250 m and 1.6 km.
  const rs = Math.max(1, Math.round(120 / cell));
  const rl = Math.max(2, Math.round(800 / cell));
  const zs = boxBlur(boxBlur(z, w, h, rs), w, h, rs);
  const zl = boxBlur(boxBlur(z, w, h, rl), w, h, rl);
  const zf = boxBlur(z, w, h, 1);
  const n0 = Math.hypot(...light.sun);
  const [lx, ly, lz] = [light.sun[0] / n0, light.sun[1] / n0, light.sun[2] / n0];
  if (lx >= 0) throw new Error("the painted look's shadows need a sun in the west (#146 adds the morning)");
  const form = new Float32Array(w * h).fill(1);
  const fine = new Float32Array(w * h).fill(1);
  const hollow = new Float32Array(w * h);
  const slope = new Float32Array(w * h);
  const lit = (src: Float32Array, i: number) => {
    const dx = ((src[i + 1]! - src[i - 1]!) / (2 * cell)) * light.relief;
    const dy = ((src[i - w]! - src[i + w]!) / (2 * cell)) * light.relief;
    return Math.max(0, (-dx * lx - dy * ly + lz) / Math.hypot(dx, dy, 1)) / lz;
  };
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      form[i] = lit(zs, i);
      fine[i] = lake[i] ? 1 : lit(zf, i);
      hollow[i] = clamp((zl[i]! - z[i]!) / 350);
      slope[i] = Math.hypot(z[i + 1]! - z[i - 1]!, z[i - w]! - z[i + w]!) / (2 * cell);
    }
  }
  let cast = new Float32Array(w * h);
  if (light.cast > 0) {
    const hor = Math.hypot(lx, ly);
    const perRow = ly / hor / (-lx / hor); // rows south per cell east
    const drop = cell * Math.hypot(1, perRow) * (lz / hor);
    const raw = new Float32Array(w * h);
    const span = Math.ceil(Math.abs(perRow) * w) + 1;
    for (let y0 = -span; y0 < h + span; y0 += 0.5) {
      let hs = -1e9;
      for (let x = 0; x < w; x++) {
        const y = Math.round(y0 + x * perRow);
        if (y < 0 || y >= h) continue;
        const i = y * w + x;
        hs = Math.max(hs - drop, z[i]!);
        raw[i] = Math.max(raw[i]!, clamp((hs - z[i]!) / 30));
      }
    }
    cast = boxBlur(raw, w, h, 2);
  }
  return { w, h, cell, west: stage.box.west, north: stage.box.north, z, form, fine, hollow, slope, cast, lake, sea, shore };
}

// ---------- layer 1: ground ----------

/** One colour per stage cell: tint by height, mottling, rock on steep ground, light, thrown shadow, valley shadow. */
function cellColours(T: Terrain, th: Theme, light: Light, fw: number): Float32Array {
  const out = new Float32Array(T.w * T.h * 3);
  const stops = th.heights;
  for (let y = 0; y < T.h; y++) {
    for (let x = 0; x < T.w; x++) {
      const i = y * T.w + x;
      if (T.sea[i]) {
        // The sea: one colour, paler towards the shore, with a faint swell. No light from heights, no shadow.
        const s = mix(th.sea[0], th.sea[1], smooth(T.shore[i]! * 1.6));
        const g = 1 + (fbm(x, y, 180, 64) - 0.5) * 0.08;
        out.set([s[0] * g, s[1] * g, s[2] * g], 3 * i);
        continue;
      }
      const z = T.z[i]!;
      let k = stops.findIndex((t) => t[0] > z);
      let c: Rgb;
      if (k < 0) c = stops[stops.length - 1]![1];
      else if (k === 0) c = stops[0]![1];
      else c = mix(stops[k - 1]![1], stops[k]![1], (z - stops[k - 1]![0]) / (stops[k]![0] - stops[k - 1]![0]));
      const m = fbm(x, y, 240, 61);
      c = mix(c, z < 1700 ? th.mottle[0] : th.mottle[1], clamp((m - 0.45) * 2.2) * 0.5);
      c = mix(c, th.mottle[2], clamp((0.45 - m) * 2.2) * (z < 1700 ? 0.45 : 0.12));
      c = mix(c, th.rock, clamp((T.slope[i]! - 0.5) / 0.45) * (z > 900 ? 1 : 0.4));
      if (th.dry) {
        // A drier tint towards the south, off the mountains (decoration, docs/map.md).
        const wy = T.north - y * T.cell;
        c = mix(c, th.dry.colour, smooth((th.dry.north - wy) / th.dry.span) * th.dry.strength * (1 - clamp((z - 1200) / 800)));
      }
      // The broad form carries the depth, the fine relief the detail.
      const lit = fw * T.form[i]! + (1 - fw) * T.fine[i]!;
      c = lit < 1 ? mix(c, th.shade, Math.min(th.shadeMax, (1 - lit) * 1.1)) : mix(c, th.lit, Math.min(th.litMax, (lit - 1) * 1.25));
      c = mix(c, th.castShadow, T.cast[i]! * light.cast);
      c = mix(c, th.hollow, T.hollow[i]! * 0.42);
      const g = 1 + (hash(x, y, 62) - 0.5) * 0.05;
      out.set([c[0] * g, c[1] * g, c[2] * g], 3 * i);
    }
  }
  return out;
}

export interface Box {
  west: number;
  north: number;
  width: number;
  height: number;
}
/** A painted sheet: a canvas, where its top left corner lies on the stage, and its metres per pixel. */
export interface Sheet {
  /** A bitmap where a worker painted the sheet or it was loaded from disk (paint-store.ts). */
  canvas: HTMLCanvasElement | ImageBitmap;
  west: number;
  north: number;
  mpp: number;
}

/** The ground of a box at `mpp` metres a pixel: cell colours, then rock strokes down the fall line. */
function paintGround(T: Terrain, th: Theme, light: Light, box: Box, mpp: number, strokeGap: number, fw: number): Sheet {
  const [W, H] = [Math.round(box.width / mpp), Math.round(box.height / mpp)];
  const c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  const ctx = c.getContext("2d")!;
  const col = cellColours(T, th, light, fw);
  const img = new ImageData(W, H);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const fx = (box.west + (px + 0.5) * mpp - T.west) / T.cell - 0.5;
      const fy = (T.north - box.north + (py + 0.5) * mpp) / T.cell - 0.5;
      const ix = Math.min(T.w - 2, Math.max(0, Math.floor(fx)));
      const iy = Math.min(T.h - 2, Math.max(0, Math.floor(fy)));
      const [a, b] = [clamp(fx - ix), clamp(fy - iy)];
      const [i00, i01] = [3 * (iy * T.w + ix), 3 * ((iy + 1) * T.w + ix)];
      const k = 4 * (py * W + px);
      for (let ch = 0; ch < 3; ch++) img.data[k + ch] = (col[i00 + ch]! * (1 - a) + col[i00 + 3 + ch]! * a) * (1 - b) + (col[i01 + ch]! * (1 - a) + col[i01 + 3 + ch]! * a) * b;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.lineCap = "round";
  for (let wy = Math.ceil((box.north - box.height) / strokeGap) * strokeGap; wy < box.north; wy += strokeGap) {
    for (let wx = Math.ceil(box.west / strokeGap) * strokeGap; wx < box.west + box.width; wx += strokeGap) {
      const jx = wx + (hash(wx, wy, 111) - 0.5) * strokeGap;
      const jy = wy + (hash(wx, wy, 112) - 0.5) * strokeGap;
      const ix = Math.round((jx - T.west) / T.cell);
      const iy = Math.round((T.north - jy) / T.cell);
      if (ix < 1 || iy < 1 || ix >= T.w - 1 || iy >= T.h - 1) continue;
      const i = iy * T.w + ix;
      const sl = T.slope[i]!;
      if (sl < 0.42 || T.lake[i] || T.sea[i]) continue;
      const gx = (T.z[i + 1]! - T.z[i - 1]!) / (2 * T.cell);
      const gy = (T.z[i - T.w]! - T.z[i + T.w]!) / (2 * T.cell);
      const k = clamp((sl - 0.42) / 0.7);
      const shadow = fw * T.form[i]! + (1 - fw) * T.fine[i]! < 1;
      const len = (strokeGap * (0.5 + 0.6 * k)) / mpp;
      const [dx, dy] = [-gx / sl, gy / sl];
      const [px, py] = [(jx - box.west) / mpp, (box.north - jy) / mpp];
      ctx.strokeStyle = shadow ? `rgba(40, 30, 16, ${(0.1 + 0.3 * k).toFixed(3)})` : `rgba(255, 250, 230, ${(0.07 + 0.18 * k).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.6, (((0.3 + 0.5 * k) * strokeGap) / mpp) * 0.22);
      ctx.beginPath();
      ctx.moveTo(px - (dx * len) / 2, py - (dy * len) / 2);
      ctx.lineTo(px + (dx * len) / 2, py + (dy * len) / 2);
      ctx.stroke();
    }
  }
  return { canvas: c, west: box.west, north: box.north, mpp };
}

// ---------- layer 4: woods (invented) ----------

/** 0 to 1: whether invented forest stands at a place. Below about 1,950 m, not on steep ground, in clumps by noise. */
export function forestAt(T: Terrain, x: number, y: number): number {
  const ix = Math.round((x - T.west) / T.cell);
  const iy = Math.round((T.north - y) / T.cell);
  if (ix < 1 || iy < 1 || ix >= T.w - 1 || iy >= T.h - 1) return 0;
  const i = iy * T.w + ix;
  if (T.lake[i] || T.sea[i]) return 0;
  const z = T.z[i]!;
  const band = smooth((1950 - z) / 250) * smooth((1.0 - T.slope[i]!) / 0.35) * (z < 450 ? 0.5 : 1);
  const n = fbm(x / 20, y / 20, 90, 71) - 0.22 * noise(x / 20, y / 20, 22, 75) + (fbm(x / 20, y / 20, 6, 77) - 0.5) * 0.25;
  return clamp((n * band - 0.33) / 0.06);
}

/** Woods as a transparent sheet: crowns lit by the slope they stand on, with a soft shadow to the south-east. */
function paintWoods(T: Terrain, th: Theme, box: Box, mpp: number, spacing: number, radius: number): Sheet {
  const [W, H] = [Math.round(box.width / mpp), Math.round(box.height / mpp)];
  const c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  const ctx = c.getContext("2d")!;
  const crowns: [number, number, number, number][] = [];
  let row = 0;
  for (let wy = box.north; wy > box.north - box.height; wy -= spacing * 0.82, row++) {
    for (let wx = box.west + (row % 2) * spacing * 0.5; wx < box.west + box.width; wx += spacing) {
      const jx = wx + (hash(wx, wy, 81) - 0.5) * spacing * 0.8;
      const jy = wy + (hash(wx, wy, 82) - 0.5) * spacing * 0.8;
      const f = forestAt(T, jx, jy);
      if (f < 0.5 || hash(wx, wy, 83) > 0.45 + f) continue;
      const i = Math.round((T.north - jy) / T.cell) * T.w + Math.round((jx - T.west) / T.cell);
      const lit = (0.55 * T.form[i]! + 0.45 * T.fine[i]!) * (1 - 0.45 * T.cast[i]!);
      crowns.push([(jx - box.west) / mpp, (box.north - jy) / mpp, ((0.75 + 0.6 * hash(wx, wy, 84)) * radius) / mpp, lit]);
    }
  }
  const sh = document.createElement("canvas");
  [sh.width, sh.height] = [W, H];
  const s = sh.getContext("2d")!;
  s.fillStyle = "#000";
  for (const [x, y, r] of crowns) {
    s.beginPath();
    s.arc(x, y, r * 1.1, 0, 2 * Math.PI);
    s.fill();
  }
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.filter = `blur(${Math.max(1, (radius / mpp) * 0.9).toFixed(1)}px)`;
  ctx.drawImage(sh, (radius / mpp) * 1.3, (radius / mpp) * 1.5);
  ctx.restore();
  crowns.sort((a, b) => a[1] - b[1]);
  const css = (q: Rgb) => `rgb(${q[0] | 0},${q[1] | 0},${q[2] | 0})`;
  for (const [x, y, r, l] of crowns) {
    const k = l < 1 ? (1 - l) * 0.9 : 0;
    const b = l > 1 ? Math.min(0.35, (l - 1) * 0.8) : 0;
    const tone = (q: Rgb) => css(b ? mix(q, th.woods[3], b) : mix(q, th.woods[4], k));
    for (const [q, ox, oy, rr] of [[th.woods[0], 0, 0, 1], [th.woods[1], -0.22, -0.25, 0.72], [th.woods[2], -0.4, -0.45, 0.3]] as [Rgb, number, number, number][]) {
      ctx.fillStyle = tone(q);
      ctx.beginPath();
      ctx.arc(x + r * ox, y + r * oy, r * rr, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  return { canvas: c, west: box.west, north: box.north, mpp };
}

// ---------- layer 7: paper ----------

function paper(W: number, H: number, th: Theme): HTMLCanvasElement {
  const grain = th.paper?.grain ?? 0.09;
  const q = 4;
  const [w, h] = [Math.ceil(W / q), Math.ceil(H / q)];
  const c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  const small = document.createElement("canvas");
  [small.width, small.height] = [w, h];
  const img = new ImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = Math.round(255 * (1 - grain + grain * fbm(x, y, 60, 91)));
      img.data.set([v, v, Math.round(v * 0.975), 255], 4 * (y * w + x));
    }
  }
  small.getContext("2d")!.putImageData(img, 0, 0);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, W, H);
  ctx.globalCompositeOperation = "multiply";
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.62);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(1, th.paper?.edge ?? "rgba(110,92,64,1)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return c;
}

function haze(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  [c.width, c.height] = [160, 90];
  const img = new ImageData(160, 90);
  for (let y = 0; y < 90; y++) {
    for (let x = 0; x < 160; x++) img.data.set([255, 214, 150, 255 * clamp((fbm(x * 3, y * 5, 60, 33) - 0.42) * 2.4)], 4 * (y * 160 + x));
  }
  c.getContext("2d")!.putImageData(img, 0, 0);
  return c;
}

// ---------- everything painted once for a stage, a route, a theme and a rung ----------

export interface Painted {
  theme: Theme;
  rung: Rung;
  counters: CounterStyle;
  wideGround: Sheet;
  wideWoods: Sheet;
  /** The finer sheets round a route; none for a stage drawn without one. */
  nearGround: Sheet | null;
  nearWoods: Sheet | null;
  /** Paper and haze are made for a picture size, on first use. */
  paper: Map<string, HTMLCanvasElement>;
  haze: HTMLCanvasElement;
  /** The river's real surface for close views; none without rivers, or where the stage has no river cells. */
  banks: Banks | null;
  /** The relief as grey around 50 %, for the theme's crisper mountains and the realms' plates; land as a mask. */
  shade: Sheet;
  land: Sheet;
  /** The realms of the year the picture shows (setRealms), and those painted so far, by campaign and year. */
  realms?: RealmSheets | null;
  realmSheets?: Map<string, RealmSheets>;
  /** The land of pictures up to about 100 km (land.ts), painted in tiles on first use; none if the theme has no land. */
  landSource: LandSource | null;
  landTiles: Map<string, LandTile>;
  /** The editor's: paints missing land tiles in the background. Without it (stills, films) a frame waits for its tiles. */
  tilePainter?: TilePainter;
}

/** What does not depend on the light, so every rung of a stage uses the same: the river's banks and the land as a mask. */
export type SharedSheets = Pick<Painted, "banks" | "land">;
/** What one rung of light changes. */
export type LitSheets = Pick<Painted, "wideGround" | "wideWoods" | "nearGround" | "nearWoods" | "shade">;

/** Fades a sheet's edges out, so that they never show while it fades in over the wide one. */
function feather(sh: Sheet): void {
  const c = (sh.canvas as HTMLCanvasElement).getContext("2d")!;
  const [cw, ch, f] = [sh.canvas.width, sh.canvas.height, 0.12];
  c.globalCompositeOperation = "destination-in";
  for (const g of [c.createLinearGradient(0, 0, cw, 0), c.createLinearGradient(0, 0, 0, ch)]) {
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(f, "rgba(0,0,0,1)");
    g.addColorStop(1 - f, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
  }
  c.globalCompositeOperation = "source-over";
}

/**
 * Paints the sheets. The wide ones cover the stage at its own cell size. The near ones cover the route with 4 km
 * round it at 6 m a pixel (never finer than a third of a cell), and fade in as the camera comes close.
 */
export function paintStage(stage: Stage, relief: Uint8Array, route: [number, number][], theme: Theme, rung: Rung = theme.light, counters: CounterStyle = theme.counters, rivers?: Rivers, shared: SharedSheets = paintShared(stage, relief, theme, rivers)): Painted {
  return assemble(stage, relief, theme, rung, counters, shared, paintLit(stage, relief, route, theme, rung));
}

/** The sheets of a stage and a light, with what is made for the picture as it is drawn. */
export function assemble(stage: Stage, relief: Uint8Array, theme: Theme, rung: Rung, counters: CounterStyle, shared: SharedSheets, lit: LitSheets): Painted {
  return { theme, rung, counters, ...shared, ...lit, paper: new Map(), haze: haze(), landSource: theme.land ? { stage, relief } : null, landTiles: new Map() };
}

export function paintShared(stage: Stage, relief: Uint8Array, theme: Theme, rivers?: Rivers): SharedSheets {
  return { banks: rivers ? paintBanks(stage, relief, rivers, theme) : null, land: landSheet(stage, relief) };
}

export function paintLit(stage: Stage, relief: Uint8Array, route: [number, number][], theme: Theme, rung: Rung): LitSheets {
  const light = theme.lights[rung];
  const T = terrain(stage, relief, light);
  const b = stage.box;
  const wide: Box = { west: b.west, north: b.north, width: b.east - b.west, height: b.north - b.south };
  const k = b.cell / 20;
  const p: LitSheets = {
    wideGround: paintGround(T, theme, light, wide, b.cell, 260 * k, 0.5),
    wideWoods: paintWoods(T, theme, wide, b.cell, 110 * k, 55 * k),
    nearGround: null,
    nearWoods: null,
    shade: shadeSheet(T, b),
  };
  if (route.length > 1) {
    const margin = 4000;
    const xs = route.map((q) => q[0]);
    const ys = route.map((q) => q[1]);
    const west = Math.max(b.west, Math.min(...xs) - margin);
    const north = Math.min(b.north, Math.max(...ys) + margin);
    const near: Box = { west, north, width: Math.min(b.east, Math.max(...xs) + margin) - west, height: north - Math.max(b.south, Math.min(...ys) - margin) };
    const mppNear = Math.max(6, b.cell / 3.4);
    p.nearGround = paintGround(T, theme, light, near, mppNear, 45 * k, 0.2);
    p.nearWoods = paintWoods(T, theme, near, mppNear, 48 * k, 25 * k);
    feather(p.nearGround);
    feather(p.nearWoods);
  }
  return p;
}

// ---------- per frame ----------

function projector(view: View, W: number, H: number, scale: number) {
  const [uw, uh] = [W / scale, H / scale];
  return { x: (x: number) => ((x - view.x) / view.mpu + uw / 2) * scale, y: (y: number) => ((view.y - y) / view.mpu + uh / 2) * scale };
}
type Proj = ReturnType<typeof projector>;

function drawSheet(ctx: Ctx, sh: Sheet, P: Proj, view: View, scale: number, alpha = 1): void {
  if (alpha <= 0.003) return;
  const k = (sh.mpp / view.mpu) * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sh.canvas, P.x(sh.west), P.y(sh.north), sh.canvas.width * k, sh.canvas.height * k);
  ctx.restore();
}

/**
 * Layer 2, the rivers, in two forms that fade into each other.
 *
 * Close up, the river's real surface: the stage's river cells from the water body mask (today's river), kept only
 * where they join a drawn river line, so that canals and ponds on their own stay out. The mask is blurred a little and
 * sampled finer than the stage, with a soft cut at one half, so the banks are round. Under it a damp, darker bank.
 *
 * From further away, the computed line: simplified to within about half a water cell, so the stairs of the water grid
 * go, rounded, and stroked as one path per river (opaque into a layer of its own, so joins never show), painted as a
 * damp bank, a shallow edge, a deep middle and a faint sheen on the side towards the sun.
 *
 * Lines that the banks cover fade out as the banks fade in, between 70 and 40 m a unit; small streams stay lines.
 * Only stages with cells of 30 m or finer get banks (the close stages); on the others every river is a line.
 */
export interface Banks {
  /** The water, from shallow edge to deep middle. */
  water: Sheet;
  /** The damp bank round it, multiplied into the ground. */
  bank: Sheet;
  /** For each river line: whether the banks cover it. */
  banked: boolean[];
}

/** How far the banks have come in: 0 at 70 m a unit and beyond, 1 at 40 m and closer. */
export const banksIn = (mpu: number) => smooth((70 - mpu) / 30);

/** The stage's river cells joined to a drawn line, as 0 or 1, and for each line whether it runs on them. */
export function riverCells(stage: Stage, relief: Uint8Array, rivers: Rivers): { mask: Uint8Array; banked: boolean[] } {
  const [w, h, cell] = [stage.width, stage.height, stage.box.cell];
  const mask = new Uint8Array(w * h);
  const at = (q: [number, number]) => [Math.round((q[0] - stage.box.west) / cell - 0.5), Math.round((stage.box.north - q[1]) / cell - 0.5)] as const;
  const isRiver = (i: number) => (relief[4 * i + 2]! & 2) !== 0;
  // A line lies within about a water cell of the river; seed within twice that.
  const r = Math.max(1, Math.ceil((2 * waterCell(rivers)) / cell));
  const stack: number[] = [];
  const near = (cx: number, cy: number, f: (i: number) => void) => {
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const [x, y] = [cx + dx, cy + dy];
        if (x >= 0 && x < w && y >= 0 && y < h) f(y * w + x);
      }
  };
  for (const l of rivers.lines)
    for (const q of l.points) {
      const [cx, cy] = at(q);
      near(cx, cy, (i) => {
        if (isRiver(i) && !mask[i]) {
          mask[i] = 1;
          stack.push(i);
        }
      });
    }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
      if (j >= 0 && j < w * h && !mask[j] && isRiver(j)) {
        mask[j] = 1;
        stack.push(j);
      }
  }
  const banked = rivers.lines.map((l) => {
    let on = 0;
    for (const q of l.points) {
      const [cx, cy] = at(q);
      let hit = false;
      near(cx, cy, (i) => (hit ||= mask[i] === 1));
      if (hit) on++;
    }
    return l.points.length > 0 && on / l.points.length >= 0.6;
  });
  return { mask, banked };
}

/** The water grid's cell, from the lines themselves: the median step between their points. */
function waterCell(rivers: Rivers): number {
  const d: number[] = [];
  for (const l of rivers.lines) for (let i = 0; i + 1 < l.points.length; i++) d.push(Math.hypot(l.points[i + 1]![0] - l.points[i]![0], l.points[i + 1]![1] - l.points[i]![1]));
  d.sort((a, b) => a - b);
  return d.length ? d[d.length >> 1]! : 0;
}

/** The coarsest stage cell that gets banks: the mask is 30 m, and on coarser cells a river a few cells wide wobbles. */
export const BANKS_MAX_CELL = 30;

/** Paints the banks: a box round the river cells, sampled at a quarter cell (not finer than 5 m, at most 24 million pixels). */
function paintBanks(stage: Stage, relief: Uint8Array, rivers: Rivers, th: Theme): Banks | null {
  if (stage.box.cell > BANKS_MAX_CELL) return null;
  const { mask, banked } = riverCells(stage, relief, rivers);
  const [w, h, cell] = [stage.width, stage.height, stage.box.cell];
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let i = 0; i < w * h; i++)
    if (mask[i]) {
      const [x, y] = [i % w, (i / w) | 0];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
  if (x1 < 0) return null;
  const pad = 8;
  [x0, y0, x1, y1] = [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(w - 1, x1 + pad), Math.min(h - 1, y1 + pad)];
  const [cw, ch] = [x1 - x0 + 1, y1 - y0 + 1];
  const m = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) m[y * cw + x] = mask[(y0 + y) * w + x0 + x]!;
  const soft = boxBlur(m, cw, ch, 1);
  const rd = Math.max(1, Math.round(60 / cell));
  const deep = boxBlur(boxBlur(m, cw, ch, rd), cw, ch, rd);
  const rb = Math.max(1, Math.round(80 / cell));
  const damp = boxBlur(boxBlur(m, cw, ch, rb), cw, ch, rb);
  let mpp = Math.max(5, cell / 4);
  const area = cw * ch * cell * cell;
  if (area / (mpp * mpp) > 24e6) mpp = Math.sqrt(area / 24e6);
  const [pw, ph] = [Math.ceil((cw * cell) / mpp), Math.ceil((ch * cell) / mpp)];
  const sample = (f: Float32Array, fx: number, fy: number) => {
    const [ix, iy] = [Math.max(0, Math.min(cw - 2, Math.floor(fx))), Math.max(0, Math.min(ch - 2, Math.floor(fy)))];
    const [tx, ty] = [clamp(fx - ix), clamp(fy - iy)];
    const i = iy * cw + ix;
    return (f[i]! * (1 - tx) + f[i + 1]! * tx) * (1 - ty) + (f[i + cw]! * (1 - tx) + f[i + cw + 1]! * tx) * ty;
  };
  const rgb = (s: string): Rgb => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const [bankC, edgeC, deepC] = [rgb(th.river[0]), rgb(th.river[1]), rgb(th.river[2])];
  const make = () => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [pw, ph];
    const x = c.getContext("2d")!;
    return { c, x, im: x.createImageData(pw, ph) };
  };
  const [W, B] = [make(), make()];
  for (let py = 0; py < ph; py++)
    for (let px = 0; px < pw; px++) {
      const [fx, fy] = [((px + 0.5) * mpp) / cell - 0.5, ((py + 0.5) * mpp) / cell - 0.5];
      const water = smooth((sample(soft, fx, fy) - 0.38) / 0.24);
      const k = 4 * (py * pw + px);
      const c = mix(edgeC, deepC, smooth((sample(deep, fx, fy) - 0.55) / 0.4));
      W.im.data[k] = c[0];
      W.im.data[k + 1] = c[1];
      W.im.data[k + 2] = c[2];
      W.im.data[k + 3] = Math.round(255 * water);
      B.im.data[k] = bankC[0];
      B.im.data[k + 1] = bankC[1];
      B.im.data[k + 2] = bankC[2];
      B.im.data[k + 3] = Math.round(255 * 0.5 * Math.min(1, sample(damp, fx, fy) * 2.2) * (1 - water));
    }
  W.x.putImageData(W.im, 0, 0);
  B.x.putImageData(B.im, 0, 0);
  const [west, north] = [stage.box.west + x0 * cell, stage.box.north - y0 * cell];
  return { water: { canvas: W.c, west, north, mpp }, bank: { canvas: B.c, west, north, mpp }, banked };
}

type Pt = [number, number, number];

/** Douglas–Peucker on x and y; the third value (land above) rides along. */
function simplify(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3 || tol <= 0) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const todo: [number, number][] = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    const [[ax, ay], [bx, by]] = [pts[a]!, pts[b]!];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let [far, at] = [-1, -1];
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - pts[i]![1]) - (ax - pts[i]![0]) * (by - ay)) / len;
      if (d > far) [far, at] = [d, i];
    }
    if (far > tol) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Chaikin's corner cutting, n times; the ends stay. */
function chaikin(pts: Pt[], n: number): Pt[] {
  for (let k = 0; k < n && pts.length > 2; k++) {
    const out: Pt[] = [pts[0]!];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i]!, pts[i + 1]!];
      out.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1], 0.75 * p[2] + 0.25 * q[2]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1], 0.25 * p[2] + 0.75 * q[2]]);
    }
    out.push(pts[pts.length - 1]!);
    pts = out;
  }
  return pts;
}

/** The rivers' lines, smoothed once per stage. */
const smoothed = new WeakMap<Rivers, Pt[][]>();
export function smoothLines(rivers: Rivers): Pt[][] {
  let s = smoothed.get(rivers);
  if (!s) {
    const tol = 0.6 * waterCell(rivers);
    s = rivers.lines.map((l) => chaikin(simplify(l.points.map((p, i) => [p[0], p[1], l.km2[i]!] as Pt), tol), 4));
    smoothed.set(rivers, s);
  }
  return s;
}

/** Layers the size of the picture, reused from frame to frame. */
const scratch = new Map<string, HTMLCanvasElement>();
function layer(name: string, W: number, H: number): CanvasRenderingContext2D {
  const key = `${name} ${W}x${H}`;
  let c = scratch.get(key);
  if (!c) {
    c = document.createElement("canvas");
    [c.width, c.height] = [W, H];
    scratch.set(key, c);
  }
  const x = c.getContext("2d")!;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = "source-over";
  x.clearRect(0, 0, W, H);
  return x;
}

/** Strokes lines into a bank layer and a water layer, each opaque, then lays both on the picture at `alpha`. */
function drawLines(ctx: Ctx, th: Theme, rivers: Rivers, lines: Pt[][], P: Proj, view: View, u: number, alpha: number, tag: string): void {
  if (alpha <= 0.003 || !lines.length) return;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const bank = layer(`bank ${tag}`, W, H);
  const water = layer(`water ${tag}`, W, H);
  for (const x of [bank, water]) {
    x.lineCap = "round";
    x.lineJoin = "round";
  }
  // Runs of one width (to half a pixel), each one path.
  const runs = (pts: Pt[], f: (run: Pt[], w: number) => void) => {
    let start = 0;
    const width = (i: number) => Math.max(0.5, Math.round(riverWidth(pts[i]![2], rivers.km2Min, view.mpu) * 1.6 * u * 2) / 2);
    for (let i = 1; i <= pts.length; i++)
      if (i === pts.length || width(i) !== width(start)) {
        f(pts.slice(start, Math.min(pts.length, i + 1)), width(start));
        start = i;
      }
  };
  const path = (x: CanvasRenderingContext2D, run: Pt[], dx = 0, dy = 0) => {
    x.beginPath();
    run.forEach((q, i) => (i ? x.lineTo(P.x(q[0]) + dx, P.y(q[1]) + dy) : x.moveTo(P.x(q[0]) + dx, P.y(q[1]) + dy)));
  };
  const pass = (x: CanvasRenderingContext2D, colour: string, wf: (w: number) => number, shift = 0) => {
    x.strokeStyle = colour;
    for (const pts of lines)
      runs(pts, (run, w) => {
        x.lineWidth = wf(w);
        path(x, run, -shift * w, -shift * 0.5 * w);
        x.stroke();
      });
  };
  pass(bank, th.river[0], (w) => w + 4 * u);
  pass(water, th.river[1], (w) => w);
  pass(water, th.river[2], (w) => w * 0.55);
  water.globalCompositeOperation = "source-atop";
  pass(water, th.river[3], (w) => Math.max(0.6 * u, w * 0.12), 0.2);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.55 * alpha;
  ctx.globalCompositeOperation = "multiply";
  ctx.filter = `blur(${(1.6 * u).toFixed(2)}px)`;
  ctx.drawImage(bank.canvas, 0, 0);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = alpha;
  ctx.drawImage(water.canvas, 0, 0);
  ctx.restore();
}

function drawRivers(ctx: Ctx, p: Painted, rivers: Rivers, P: Proj, view: View, u: number): void {
  const th = p.theme;
  const lines = smoothLines(rivers);
  const k = p.banks ? banksIn(view.mpu) : 0;
  const banked = p.banks?.banked ?? [];
  drawLines(ctx, th, rivers, lines.filter((_, i) => !banked[i]), P, view, u, 1, "free");
  drawLines(ctx, th, rivers, lines.filter((_, i) => banked[i]), P, view, u, 1 - k, "banked");
  if (p.banks && k > 0.003) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.filter = `blur(${(1.2 * u).toFixed(2)}px)`;
    drawSheet(ctx, p.banks.bank, P, view, u, k);
    ctx.restore();
    drawSheet(ctx, p.banks.water, P, view, u, k);
  }
}

/** Layer 3. The path belongs to the ground, under the woods: a brown stain and a light dashed line, as far as the moment says. */
function drawPath(ctx: Ctx, scene: Scene, m: Moment, P: Proj, u: number): void {
  if (!scene.route) return;
  const pts = routeUpTo(scene.route, m.route.to).map((q) => [P.x(q[0]), P.y(q[1])] as [number, number]);
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const line = () => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  ctx.globalCompositeOperation = "multiply";
  ctx.strokeStyle = "rgba(120, 92, 52, 0.55)";
  ctx.lineWidth = 4.2 * u;
  line();
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = "rgba(246, 236, 206, 0.75)";
  ctx.lineWidth = 1.6 * u;
  ctx.setLineDash([3.5 * u, 4 * u]);
  line();
  ctx.stroke();
  ctx.restore();
}

/** Layer 6, the rung's warm grade: a multiply, a slanted soft light, a glow from the sun's side, dust, darker corners. */
function grade(ctx: Ctx, p: Painted, W: number, H: number, night: number): void {
  if (p.theme.grade) return ownGrade(ctx, p.theme.grade, W, H, 1 - 0.8 * night);
  const k = p.theme.lights[p.rung].grade * (1 - 0.8 * night);
  if (k <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = `rgba(255, 222, 176, ${0.55 * k})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "soft-light";
  const g = ctx.createLinearGradient(0, 0, W, H * 0.3);
  g.addColorStop(0, `rgba(255, 176, 64, ${0.6 * k})`);
  g.addColorStop(0.55, `rgba(255, 170, 90, ${0.2 * k})`);
  g.addColorStop(1, `rgba(110, 60, 110, ${0.35 * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "screen";
  const s = ctx.createRadialGradient(-W * 0.08, H * 0.22, 0, -W * 0.08, H * 0.22, W * 0.95);
  s.addColorStop(0, `rgba(255, 214, 140, ${0.42 * k})`);
  s.addColorStop(0.5, `rgba(255, 190, 110, ${0.12 * k})`);
  s.addColorStop(1, "rgba(255, 190, 110, 0)");
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.16 * k;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(p.haze, 0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "multiply";
  const v = ctx.createRadialGradient(W * 0.42, H * 0.48, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.62);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(1, `rgba(${255 - 150 * k}, ${255 - 185 * k}, ${255 - 190 * k}, 1)`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** A theme's own grade in place of the warm one: warm light from the sun's corner (north-west), darker edges. */
function ownGrade(ctx: Ctx, g: NonNullable<Theme["grade"]>, W: number, H: number, k: number): void {
  ctx.save();
  ctx.globalAlpha = k;
  ctx.globalCompositeOperation = "soft-light";
  const s = ctx.createRadialGradient(-W * 0.1, -H * 0.1, 0, -W * 0.1, -H * 0.1, W * 1.1);
  s.addColorStop(0, g.warm);
  s.addColorStop(1, "rgba(128,128,128,0)");
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "multiply";
  const v = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.45, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.6);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(1, g.vignette);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Layer 6, night: the picture multiplied with the theme's night colour. It claims only that it was night. */
function nightGrade(ctx: Ctx, th: Theme, W: number, H: number, k: number): void {
  if (k <= 0.003) return;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = th.night;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = "rgba(150, 150, 230, 0.35)";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * Draws the layers of a moment. `only` draws a subset, for looking at one layer or leaving one out. Returns how
 * much night the moment has, for what is drawn above (embers glow more at night).
 */
export function drawPainted(
  ctx: Ctx,
  p: Painted,
  a: { stage: Stage; rivers: Rivers; snow?: HTMLCanvasElement; realms?: Record<string, RealmsInput> },
  scene: Scene | null,
  m: Moment | null,
  scale: number,
  view: View | undefined = m?.view,
  only?: ReadonlySet<LayerId>,
): number {
  if (!view) throw new Error("a ground without a moment needs a view");
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const P = projector(view, W, H, scale);
  const on = (k: LayerId) => !only || only.has(k);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = p.theme.outside;
  ctx.fillRect(0, 0, W, H);
  // The near sheets fade in between 40 and 25 m a unit, so their finer strokes do not pop.
  const near = p.nearGround ? smooth((40 - view.mpu) / 15) : 0;
  if (on("ground")) {
    drawSheet(ctx, p.wideGround, P, view, scale);
    if (p.nearGround) drawSheet(ctx, p.nearGround, P, view, scale, near);
  }
  if (on("ground")) {
    if (p.theme.crisp) {
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      drawSheet(ctx, p.shade, P, view, scale, p.theme.crisp);
      ctx.restore();
    }
    if (p.theme.coast) drawCoast(ctx, p, p.theme.coast, P, view, scale);
  }
  // The land, over the ground: two tile levels crossfaded as the camera zooms (land.ts).
  const lin = p.theme.land && p.landSource ? landIn(p.theme.land, view.mpu) : { land: 0, woods: 0 };
  const lv = levelsFor(view.mpu, scale);
  const tiles = lin.land > 0.003 ? tilesFor(p.landSource!, p.theme, p.landTiles, view, W, H, scale, lv.fine, p.tilePainter) : [];
  const coarse = lin.land > 0.003 && lv.f > 0.003 ? tilesFor(p.landSource!, p.theme, p.landTiles, view, W, H, scale, lv.coarse, p.tilePainter) : [];
  const tile = (t: LandTile, c: LandTile["land"], alpha: number) => drawSheet(ctx, { canvas: c, west: t.west, north: t.north, mpp: t.mpp }, P, view, scale, alpha);
  if (on("land")) {
    for (const t of tiles) tile(t, t.land, lin.land * (1 - lv.f));
    for (const t of coarse) tile(t, t.land, lin.land * lv.f);
    for (const t of tiles) tile(t, t.hatch, lin.land * (1 - lv.f));
    for (const t of coarse) tile(t, t.hatch, lin.land * lv.f);
  }
  if (on("rivers")) drawRivers(ctx, p, a.rivers, P, view, scale);
  if (on("path") && scene && m) drawPath(ctx, scene, m, P, scale);
  const fineWoods = lin.land * lin.woods;
  if (on("woods") && fineWoods >= 0.997) for (const t of tiles) tile(t, t.woods, 1);
  else if (on("woods")) {
    const keep = 1 - fineWoods;
    drawSheet(ctx, p.wideWoods, P, view, scale, (1 - near) * keep);
    if (near > 0.003 && p.nearWoods) {
      // Close up the near woods replace the wide ones where they reach; beyond them the wide ones stay.
      const n = p.nearWoods;
      const [fw, fh] = [0.06 * n.canvas.width * n.mpp, 0.06 * n.canvas.height * n.mpp];
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.rect(P.x(n.west + fw), P.y(n.north - fh), P.x(n.west + n.canvas.width * n.mpp - fw) - P.x(n.west + fw), P.y(n.north - n.canvas.height * n.mpp + fh) - P.y(n.north - fh));
      ctx.clip("evenodd");
      drawSheet(ctx, p.wideWoods, P, view, scale, near * keep);
      ctx.restore();
    }
    if (p.nearWoods) drawSheet(ctx, p.nearWoods, P, view, scale, near * keep);
    if (fineWoods > 0.003) for (const t of tiles) tile(t, t.woods, fineWoods);
  }
  // A scene with a realms track sets the year of its moment (#213); a still of the map sets it itself (setRealms).
  let show = { alpha: 1, grows: {} as Record<string, number>, spot: null as Moment["spot"] };
  if (scene && m && scene.file.realms.length) {
    const input = m.realms ? a.realms?.[m.realms.campaign] : undefined;
    if (m.realms && !input) throw new Error(`realms of ${m.realms.campaign} are not loaded`);
    setRealms(p, a.stage as Stage & { projection: Projection }, input ?? null, m.realms?.year ?? null);
    show = { alpha: m.realms?.alpha ?? 0, grows: m.grows, spot: m.spot };
  }
  if (on("realms") && p.realms && show.alpha > 0.003) {
    if (show.alpha >= 0.997) drawRealms(ctx, p, p.realms, P, view, scale, show);
    else {
      const off = document.createElement("canvas");
      [off.width, off.height] = [W, H];
      const o = off.getContext("2d")!;
      o.drawImage(ctx.canvas, 0, 0);
      drawRealms(o, p, p.realms, P, view, scale, show);
      ctx.save();
      ctx.globalAlpha = show.alpha;
      ctx.drawImage(off, 0, 0);
      ctx.restore();
    }
  }
  if (on("snow") && m) drawSheet(ctx, { canvas: a.snow!, west: a.stage.box.west, north: a.stage.box.north, mpp: a.stage.box.cell }, P, view, scale, m.snow);
  const night = (m?.moods ?? []).filter((q) => q.mood === "night").reduce((k, q) => Math.max(k, q.strength), 0);
  if (on("light")) {
    grade(ctx, p, W, H, night);
    nightGrade(ctx, p.theme, W, H, night);
    const moods: MoodNow[] = (m?.moods ?? []).filter((q) => q.mood !== "night").map((q) => ({ mood: q.mood, strength: q.strength, spot: [P.x(q.x), P.y(q.y)], radius: (q.radius / view.mpu) * scale }));
    if (m) drawMoods(ctx, moods, m.t);
  }
  if (on("paper")) {
    const key = `${W}x${H}`;
    if (!p.paper.has(key)) p.paper.set(key, paper(W, H, p.theme));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(p.paper.get(key)!, 0, 0);
    ctx.restore();
  }
  return night;
}

// ---------- realms ----------

/** The relief as grey around 50 % (lit lighter, shaded darker), transparent over the sea. */
function shadeSheet(T: Terrain, b: { west: number; north: number; cell: number }): Sheet {
  const c = document.createElement("canvas");
  [c.width, c.height] = [T.w, T.h];
  const im = new ImageData(T.w, T.h);
  for (let i = 0; i < T.w * T.h; i++) {
    const v = Math.max(0, Math.min(255, 128 + (0.5 * T.form[i]! + 0.5 * T.fine[i]! - 1) * 160));
    im.data.set([v, v, v, T.sea[i] ? 0 : 255], 4 * i);
  }
  c.getContext("2d")!.putImageData(im, 0, 0);
  return { canvas: c, west: b.west, north: b.north, mpp: b.cell };
}

/** Land as an opaque mask, the sea transparent. */
function landSheet(stage: Stage, relief: Uint8Array): Sheet {
  const [w, h, b] = [stage.width, stage.height, stage.box];
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h];
  const im = new ImageData(w, h);
  for (let i = 0; i < w * h; i++) im.data[4 * i + 3] = relief[4 * i + 2]! & 4 ? 0 : 255;
  c.getContext("2d")!.putImageData(im, 0, 0);
  return { canvas: c, west: b.west, north: b.north, mpp: b.cell };
}

/** A theme's dark line on the sea side of the coast: the land grown a little, minus the land. */
function drawCoast(ctx: Ctx, p: Painted, c: NonNullable<Theme["coast"]>, P: Proj, view: View, u: number): void {
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const o = document.createElement("canvas");
  [o.width, o.height] = [W, H];
  const x = o.getContext("2d")!;
  x.filter = `blur(${(c.width * u).toFixed(2)}px)`;
  drawSheet(x, p.land, P, view, u);
  x.filter = "none";
  drawSheet(x, p.land, P, view, u);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = c.colour;
  x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = "destination-out";
  drawSheet(x, p.land, P, view, u);
  ctx.save();
  ctx.globalAlpha = c.alpha;
  ctx.drawImage(o, 0, 0);
  ctx.restore();
}

/** One area of a year, painted once at the stage's cell size: its mask, its plate (or none, for an ally) and its shadow. */
export interface AreaSheet {
  placed: PlacedArea;
  mask: Sheet;
  plate: Sheet | null;
  shadow: Sheet | null;
  /** An ally's hatch colour; null for ruled ground. */
  hatch: string | null;
}
/** The realms of a year: the areas, back to front, and the names that hold, in stage metres. */
export interface RealmSheets {
  year: number;
  areas: AreaSheet[];
  names: { text: string; at: Xy; size: number; rotate: number }[];
}
/** What setRealms needs: the campaign's realm file, the shared border lines, and the stage's rivers for snapping. */
export interface RealmsInput {
  file: RealmFile;
  borders: Borders;
  rivers?: RiverLines;
}

/**
 * Paints one area: its ring filled and cut to land; along each stretch that is a reading or disputed, the colour fades
 * out (FADE_KM); a plate in the realm's colour with the ground's relief in it, a darker band inside the edge and a thin
 * metal rim along the coast; the shadow is the mask, blurred. An ally gets no plate: it is hatched as it is drawn.
 */
function paintArea(pa: PlacedArea, colour: { plate: string; ally: string }, p: Painted, stage: Stage): AreaSheet {
  const b = stage.box;
  const st = p.theme.realms!;
  const xs = pa.ring.map((q) => q[0]);
  const ys = pa.ring.map((q) => q[1]);
  const margin = (Math.max(st.shadow.km, FADE_KM.disputed, st.band.km) + 20) * 1000;
  const west = Math.max(b.west, Math.min(...xs) - margin);
  const north = Math.min(b.north, Math.max(...ys) + margin);
  const east = Math.min(b.east, Math.max(...xs) + margin);
  const south = Math.max(b.south, Math.min(...ys) - margin);
  const mpp = b.cell;
  const [w, h] = [Math.max(1, Math.ceil((east - west) / mpp)), Math.max(1, Math.ceil((north - south) / mpp))];
  const make = () => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [w, h];
    return [c, c.getContext("2d")!] as const;
  };
  const px = (q: Xy): Xy => [(q[0] - west) / mpp, (north - q[1]) / mpp];
  const crop = (x: CanvasRenderingContext2D, sh: Sheet) => x.drawImage(sh.canvas, (sh.west - west) / mpp, (north - sh.north) / mpp);
  const [M, m] = make();
  m.fillStyle = "#000";
  m.beginPath();
  pa.ring.forEach((q, i) => (i ? m.lineTo(...px(q)) : m.moveTo(...px(q))));
  m.closePath();
  m.fill();
  // Where the border is a reading the colour fades out towards it.
  for (const s of pa.stretches) {
    const km = FADE_KM[s.edge];
    if (!km) continue;
    const [F, f] = make();
    f.filter = `blur(${((km * 1000) / mpp / 2).toFixed(1)}px)`;
    f.strokeStyle = "#000";
    f.lineWidth = (km * 1000) / mpp;
    f.lineJoin = f.lineCap = "round";
    f.beginPath();
    s.points.forEach((q, i) => (i ? f.lineTo(...px(q)) : f.moveTo(...px(q))));
    f.stroke();
    m.globalCompositeOperation = "destination-out";
    m.globalAlpha = 0.85;
    m.drawImage(F, 0, 0);
    m.globalAlpha = 1;
  }
  m.globalCompositeOperation = "destination-in";
  crop(m, p.land);
  const mask: Sheet = { canvas: M, west, north, mpp };
  if (pa.area.kind === "allied") return { placed: pa, mask, plate: null, shadow: null, hatch: colour.ally };
  // The plate: colour, the ground's light and shade in it, a darker band inside the edge, a metal rim on the coast.
  const [C, c] = make();
  c.drawImage(M, 0, 0);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = colour.plate;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "soft-light";
  c.globalAlpha = Math.min(1, st.relief);
  crop(c, p.shade);
  if (st.relief > 1) {
    c.globalAlpha = st.relief - 1;
    crop(c, p.shade);
  }
  c.globalAlpha = 1;
  {
    const [O, o] = make();
    o.fillRect(0, 0, w, h);
    o.globalCompositeOperation = "destination-out";
    o.drawImage(M, 0, 0);
    const [B, bb] = make();
    bb.filter = `blur(${((st.band.km * 1000) / mpp / 2).toFixed(1)}px)`;
    bb.drawImage(O, 0, 0);
    bb.filter = "none";
    bb.drawImage(B, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = st.band.alpha;
    c.drawImage(B, 0, 0);
    c.globalAlpha = 1;
  }
  c.globalCompositeOperation = "destination-in";
  c.drawImage(M, 0, 0);
  {
    // The rim: the mask grown by about a kilometre, minus the mask, in the metal.
    const [R, r] = make();
    r.filter = `blur(${Math.max(0.6, 1000 / mpp).toFixed(1)}px)`;
    for (let i = 0; i < 3; i++) r.drawImage(M, 0, 0);
    r.filter = "none";
    r.globalCompositeOperation = "destination-out";
    r.drawImage(M, 0, 0);
    r.globalCompositeOperation = "source-in";
    r.fillStyle = st.rim;
    r.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 0.75;
    c.drawImage(R, 0, 0);
    c.globalAlpha = 1;
  }
  const [S, sx] = make();
  sx.filter = `blur(${((st.shadow.km * 1000) / mpp / 2).toFixed(1)}px)`;
  sx.drawImage(M, 0, 0);
  return { placed: pa, mask, plate: { canvas: C, west, north, mpp }, shadow: { canvas: S, west, north, mpp }, hatch: null };
}

/** Sets the year whose realms the picture shows (null: none). Each year is placed and painted once. */
export function setRealms(p: Painted, stage: Stage & { projection: Projection }, input: RealmsInput | null, year: number | null): void {
  if (!input || year === null) {
    p.realms = null;
    return;
  }
  const st = p.theme.realms;
  if (!st) throw new Error(`theme ${p.theme.id} has no realms style`);
  const key = `${input.file.campaign}:${year}`;
  p.realmSheets ??= new Map();
  if (!p.realmSheets.has(key)) {
    const placed = placeRealms(input.file, input.borders, stage.projection, year, input.rivers);
    const areas = placed.map((pa) => {
      const c = st.colours[input.file.sides[pa.area.side] ?? pa.area.side];
      if (!c) throw new Error(`realm ${pa.area.id}: no colour for ${pa.area.side} in the theme`);
      return paintArea(pa, c, p, stage);
    });
    // Allies lie over the ruled ground they sit in.
    areas.sort((a, b) => Number(a.placed.area.kind === "allied") - Number(b.placed.area.kind === "allied"));
    const names = (input.file.names ?? []).filter((n) => holds(n, year)).map((n) => ({ text: n.text, at: forward(stage.projection, n.at[0], n.at[1]), size: n.size, rotate: n.rotate ?? 0 }));
    p.realmSheets.set(key, { year, areas, names });
  }
  p.realms = p.realmSheets.get(key)!;
}

/** What a moment asks of the realms layer (#213): how far each growing area has come, and the spotlight. */
export interface RealmsShow {
  grows?: Record<string, number>;
  spot?: { on: string[]; strength: number } | null;
}

/** How far a lifted plate rises, in layout units up and to the left at full spotlight. */
const LIFT: Xy = [1.2, 1.6];
const ease01 = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** The first `f` of a polyline set's length, each line cut where the length runs out. */
function partOf(lines: Xy[][], f: number): Xy[][] {
  const len = (l: Xy[]) => l.reduce((n, q, i) => (i ? n + Math.hypot(q[0] - l[i - 1]![0], q[1] - l[i - 1]![1]) : 0), 0);
  let left = f * lines.reduce((n, l) => n + len(l), 0);
  const out: Xy[][] = [];
  for (const l of lines) {
    if (left <= 0) break;
    const part: Xy[] = [l[0]!];
    for (let i = 1; i < l.length && left > 0; i++) {
      const [a, b] = [l[i - 1]!, l[i]!];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= left) part.push(b);
      else part.push([a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d]);
      left -= d;
    }
    out.push(part);
  }
  return out;
}

/**
 * Layer `realms` (above the woods): each plate on its shadow; allies hatched in their colour; every stretch of land
 * border in the metal, solid where a fact fixes it, dashed for a reading, dotted where disputed; the names in the
 * metal, set into the plates.
 *
 * A moment may ask for more (#213). A growing area draws its edge along its border in the first half of its time,
 * then its plate fills from the edge inward; before it starts it is not drawn. A spotlight greys and darkens the
 * world under the realms it names (area ids or sides), and lifts their plates, their shadows falling further.
 */
function drawRealms(ctx: Ctx, p: Painted, r: RealmSheets, P: Proj, view: View, u: number, show: RealmsShow = {}): void {
  const st = p.theme.realms!;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const spot = show.spot && show.spot.strength > 0.001 ? show.spot : null;
  const lit = (a: AreaSheet) => !!spot && (spot.on.includes(a.placed.area.id) || spot.on.includes(a.placed.area.side));
  const grown = (a: AreaSheet) => show.grows?.[a.placed.area.id] ?? 1;
  const shown = r.areas.filter((a) => grown(a) > 0);
  // How far the plate has filled inward: the ring stroked ever wider, cut to the area (half the time, after the edge).
  const fillMask = (a: AreaSheet, f: number): HTMLCanvasElement => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [W, H];
    const x = c.getContext("2d")!;
    const xs = a.placed.ring.map((q) => q[0]);
    const ys = a.placed.ring.map((q) => q[1]);
    const across = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / view.mpu * u;
    x.strokeStyle = "#000";
    x.lineJoin = x.lineCap = "round";
    x.lineWidth = Math.max(0.5, f * across);
    x.beginPath();
    a.placed.ring.forEach((q, i) => (i ? x.lineTo(P.x(q[0]), P.y(q[1])) : x.moveTo(P.x(q[0]), P.y(q[1]))));
    x.closePath();
    x.stroke();
    return c;
  };
  const drawArea = (a: AreaSheet) => {
    const g = grown(a);
    const fill = g >= 1 ? 1 : ease01((g - 0.5) / 0.5);
    if (fill <= 0) return;
    // Drawn whole, or onto its own sheet first and cut to the part filled so far.
    const target = fill >= 1 ? ctx : (() => {
      const c = document.createElement("canvas");
      [c.width, c.height] = [W, H];
      return c.getContext("2d")!;
    })();
    if (a.plate) {
      const l = lit(a) ? spot!.strength : 0;
      target.save();
      target.globalCompositeOperation = "multiply";
      target.globalAlpha = Math.min(1, st.shadow.alpha * (1 + 0.5 * l));
      target.translate(st.shadow.x * (1 + 2 * l) * u, st.shadow.y * (1 + 1.6 * l) * u);
      drawSheet(target, a.shadow!, P, view, u);
      target.restore();
      // Lifted: the plate and its edge rise towards the light, up and to the left.
      target.save();
      target.translate(-LIFT[0] * l * u, -LIFT[1] * l * u);
      drawSheet(target, a.plate, P, view, u, st.plate);
      target.restore();
    } else {
      // An ally: its ground hatched in a lighter shade of its patron's colour, on screen so the hatch keeps its size.
      const pc = document.createElement("canvas");
      const n = Math.max(3, Math.round(st.hatch.gap * u));
      [pc.width, pc.height] = [n, n];
      const q = pc.getContext("2d")!;
      q.strokeStyle = a.hatch!;
      q.lineWidth = st.hatch.width * u;
      for (const o of [-n, 0, n]) {
        q.beginPath();
        q.moveTo(o, n);
        q.lineTo(o + n, 0);
        q.stroke();
      }
      const hc = document.createElement("canvas");
      [hc.width, hc.height] = [W, H];
      const h = hc.getContext("2d")!;
      h.fillStyle = h.createPattern(pc, "repeat")!;
      h.fillRect(0, 0, W, H);
      h.globalCompositeOperation = "destination-in";
      drawSheet(h, a.mask, P, view, u);
      target.save();
      target.globalAlpha = st.hatch.alpha;
      target.drawImage(hc, 0, 0);
      target.restore();
    }
    if (target !== ctx) {
      target.globalCompositeOperation = "destination-in";
      target.drawImage(fillMask(a, fill), 0, 0);
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.65 * fill;
      ctx.drawImage(target.canvas, 0, 0);
      ctx.restore();
    }
  };
  // The borders, cut to land (where an outline runs over the sea, the coast is the edge).
  const borders = (list: AreaSheet[], l: number) => {
    const bc = document.createElement("canvas");
    [bc.width, bc.height] = [W, H];
    const bx = bc.getContext("2d")!;
    bx.lineCap = "round";
    bx.lineJoin = "round";
    for (const a of list) {
      const ally = a.placed.area.kind === "allied";
      bx.strokeStyle = ally ? "#d9c08a" : st.edge;
      // A growing area's edge draws itself along its border in the first half of its time.
      const drawn = partOf(a.placed.stretches.map((s) => s.points), Math.min(1, grown(a) / 0.5));
      a.placed.stretches.forEach((s, i) => {
        const pts = drawn[i];
        if (!pts || pts.length < 2) return;
        bx.lineWidth = (s.edge === "firm" ? 2.2 : s.edge === "disputed" ? 2.6 : 1.8) * u * (ally ? 0.7 : 1) * (1 + 0.4 * l);
        bx.setLineDash(s.edge === "approximate" ? [9 * u, 6 * u] : s.edge === "disputed" ? [0.1, 6 * u] : []);
        bx.beginPath();
        pts.forEach((q, j) => (j ? bx.lineTo(P.x(q[0]), P.y(q[1])) : bx.moveTo(P.x(q[0]), P.y(q[1]))));
        bx.stroke();
      });
    }
    bx.globalCompositeOperation = "destination-in";
    drawSheet(bx, p.land, P, view, u);
    ctx.save();
    ctx.translate(-LIFT[0] * l * u, -LIFT[1] * l * u);
    ctx.shadowColor = st.glow;
    ctx.shadowBlur = 5 * u * (1 + l);
    ctx.drawImage(bc, 0, 0);
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 2 * u;
    ctx.shadowOffsetY = 1 * u;
    ctx.drawImage(bc, 0, 0);
    ctx.restore();
  };
  for (const a of shown) if (!lit(a)) drawArea(a);
  borders(shown.filter((a) => !lit(a)), 0);
  if (spot) {
    // The world under the spotlight: grey, then darker; the lifted plates come after, untouched.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "saturation";
    ctx.globalAlpha = 0.85 * spot.strength;
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.55 * spot.strength;
    ctx.fillStyle = "#4a4038";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const up = shown.filter(lit);
    for (const a of up) drawArea(a);
    borders(up, spot.strength);
  }
  // The names, in the metal, set into the plate: a dark edge above left, a light one below right.
  for (const n of r.names) {
    const [x, y] = [P.x(n.at[0]), P.y(n.at[1])];
    if (x < -W || y < -H || x > 2 * W || y > 2 * H) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((n.rotate * Math.PI) / 180);
    ctx.font = `700 ${n.size * u}px ${p.theme.fonts.names}`;
    (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${(0.35 * n.size * u).toFixed(1)}px`;
    ctx.textAlign = "center";
    const g = ctx.createLinearGradient(0, -n.size * u, 0, 0);
    g.addColorStop(0, st.names[0]);
    g.addColorStop(0.55, st.names[1]);
    g.addColorStop(1, st.names[2]);
    ctx.fillStyle = g;
    ctx.shadowColor = "rgba(20,8,0,0.85)";
    ctx.shadowBlur = 2 * u;
    ctx.shadowOffsetX = -1 * u;
    ctx.shadowOffsetY = -1 * u;
    ctx.fillText(n.text, 0, 0);
    ctx.shadowColor = "rgba(255,230,160,0.35)";
    ctx.shadowOffsetX = 1 * u;
    ctx.shadowOffsetY = 1.2 * u;
    ctx.fillText(n.text, 0, 0);
    ctx.shadowColor = "transparent";
    ctx.lineWidth = 0.6 * u;
    ctx.strokeStyle = "rgba(60,30,5,0.6)";
    ctx.strokeText(n.text, 0, 0);
    ctx.restore();
  }
}
