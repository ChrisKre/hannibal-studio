/**
 * The ground the block style stands on (#435), worked out from a stage's built files: heights in metres without the
 * steps of their one byte, metres to the nearest water, and where invented woods stand. Pure, for the page's worker,
 * the stills and the tests. The same files give the same ground.
 *
 * The heights in relief.bin are one byte each, so level land comes in steps of 1 to 3 m. A smoothed height that stays
 * within the step its byte stands for is as true to the file as the byte and shows no terraces. Real 16-bit heights: #408.
 */
import type { View } from "./model.ts";
import type { Rivers, Stage } from "../web/ground.ts";
import { boxBlur, forestAt, riverCells, smoothLines, type Woodland } from "../web/ground-shapes.ts";
import style from "../../data/block-style.json" with { type: "json" };

export const CLOSE = style.close;
/** The fixed high camera, in radians. */
export const TILT = (style.camera_degrees * Math.PI) / 180;

/** The cells of a stage, row by row from the north-west. */
export interface BlockGround {
  west: number;
  north: number;
  w: number;
  h: number;
  cell: number;
  /** Metres above the sea. */
  z: Float32Array;
  /** Metres to the water's edge, less than 0 on the water; right to about 6 %, and cut off at FAR. */
  shore: Float32Array;
  /** 0 to 1, how much invented wood; one value for WOOD_STEP cells each way. */
  wood: Float32Array;
}
/** Beyond this many metres from the water the distance is not kept. */
export const FAR = 3000;
export const WOOD_STEP = 4;

const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** Cells to the nearest cell where on(i): two passes with steps of 1 and √2, within 6 % of the true distance. */
export function distance(w: number, h: number, on: (i: number) => boolean): Float32Array {
  const d = new Float32Array(w * h).fill(1e6);
  for (let i = 0; i < w * h; i++) if (on(i)) d[i] = 0;
  const s = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    let v = d[i]!;
    if (v === 0) continue;
    if (x) v = Math.min(v, d[i - 1]! + 1);
    if (y) {
      v = Math.min(v, d[i - w]! + 1);
      if (x) v = Math.min(v, d[i - w - 1]! + s);
      if (x < w - 1) v = Math.min(v, d[i - w + 1]! + s);
    }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    let v = d[i]!;
    if (v === 0) continue;
    if (x < w - 1) v = Math.min(v, d[i + 1]! + 1);
    if (y < h - 1) {
      v = Math.min(v, d[i + w]! + 1);
      if (x < w - 1) v = Math.min(v, d[i + w + 1]! + s);
      if (x) v = Math.min(v, d[i + w - 1]! + s);
    }
    d[i] = v;
  }
  return d;
}

/** Heights smoothed as far as the byte they come from allows. */
export function heights(relief: Uint8Array, w: number, h: number, top: number): Float32Array {
  const lo = Float32Array.from({ length: 256 }, (_, v) => (Math.max(0, v - 0.5) / 255) ** 2 * top);
  const hi = Float32Array.from({ length: 256 }, (_, v) => ((v + 0.5) / 255) ** 2 * top);
  let z = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) z[i] = (relief[4 * i + 1]! / 255) ** 2 * top;
  for (const r of [8, 4, 2, 1]) {
    z = boxBlur(z, w, h, r);
    for (let i = 0; i < w * h; i++) {
      const v = relief[4 * i + 1]!;
      z[i] = Math.min(hi[v]!, Math.max(lo[v]!, z[i]!));
    }
  }
  return boxBlur(z, w, h, 1);
}

/** Half the width a stream is drawn with, in metres, by the land above it in km². Invented: the lines have no width. */
export const streamHalf = (km2: number, min: number) => 7 + 3.5 * Math.log2(Math.max(1, km2 / min));

export function blockGround(stage: Stage, relief: Uint8Array, rivers: Rivers): BlockGround {
  const [w, h, cell] = [stage.width, stage.height, stage.box.cell];
  const n = w * h;
  const z = heights(relief, w, h, stage.relief.top);
  const { mask, banked } = riverCells(stage, relief, rivers);
  const lake = new Uint8Array(n);
  const sea = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    lake[i] = relief[4 * i + 2]! & 1;
    sea[i] = relief[4 * i + 2]! & 4 ? 1 : 0;
    if (lake[i] || sea[i]) mask[i] = 1;
  }
  const land = distance(w, h, (i) => mask[i] === 1);
  const deep = distance(w, h, (i) => mask[i] !== 1);
  const raw = land;
  for (let i = 0; i < n; i++) raw[i] = Math.max(-FAR, Math.min(FAR, (raw[i]! > 0 ? raw[i]! - 0.5 : 0.5 - deep[i]!) * cell));
  const shore = boxBlur(boxBlur(raw, w, h, 1), w, h, 1);
  // Streams the water cells do not hold: the computed line, with a width of its own.
  const reach = Math.ceil(300 / cell);
  smoothLines(rivers).forEach((pts, k) => {
    if (banked[k]) return;
    for (let q = 0; q + 1 < pts.length; q++) {
      const [[ax, ay, a2], [bx, by]] = [pts[q]!, pts[q + 1]!];
      const half = Math.max(streamHalf(a2, rivers.km2Min), cell * 1.1);
      const [dx, dy] = [bx - ax, by - ay];
      const len = dx * dx + dy * dy || 1;
      const col = (x: number) => Math.floor((x - stage.box.west) / cell);
      const row = (y: number) => Math.floor((stage.box.north - y) / cell);
      for (let j = Math.max(0, row(Math.max(ay, by)) - reach); j <= Math.min(h - 1, row(Math.min(ay, by)) + reach); j++)
        for (let i = Math.max(0, col(Math.min(ax, bx)) - reach); i <= Math.min(w - 1, col(Math.max(ax, bx)) + reach); i++) {
          const [x, y] = [stage.box.west + (i + 0.5) * cell, stage.box.north - (j + 0.5) * cell];
          const u = clamp(((x - ax) * dx + (y - ay) * dy) / len);
          const d = Math.hypot(x - ax - u * dx, y - ay - u * dy) - half;
          const o = j * w + i;
          if (d < shore[o]!) shore[o] = d;
        }
    }
  });
  const g: BlockGround = { west: stage.box.west, north: stage.box.north, w, h, cell, z, shore, wood: new Float32Array(0) };
  const T = woodland(g, lake, sea);
  const [ww, wh] = [Math.ceil(w / WOOD_STEP), Math.ceil(h / WOOD_STEP)];
  g.wood = new Float32Array(ww * wh);
  for (let j = 0; j < wh; j++) for (let i = 0; i < ww; i++) g.wood[j * ww + i] = forestAt(T, g.west + (i + 0.5) * WOOD_STEP * cell, g.north - (j + 0.5) * WOOD_STEP * cell);
  return g;
}

function woodland(g: BlockGround, lake: Uint8Array, sea: Uint8Array): Woodland {
  const { w, h, z, cell } = g;
  const slope = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    slope[i] = Math.hypot(z[i + 1]! - z[i - 1]!, z[i - w]! - z[i + w]!) / (2 * cell);
  }
  return { ...g, slope, lake, sea };
}

/** A value between cells, from an array of a grid whose cells are `cell` metres. */
export function between(a: Float32Array, w: number, h: number, west: number, north: number, cell: number, x: number, y: number): number {
  const u = Math.max(0, Math.min(w - 1, (x - west) / cell - 0.5));
  const v = Math.max(0, Math.min(h - 1, (north - y) / cell - 0.5));
  const i = Math.min(w - 2, Math.floor(u));
  const j = Math.min(h - 2, Math.floor(v));
  const [f, g] = [u - i, v - j];
  const o = j * w + i;
  return (a[o]! * (1 - f) + a[o + 1]! * f) * (1 - g) + (a[o + w]! * (1 - f) + a[o + w + 1]! * f) * g;
}

/** A height as the picture raises it: `heights` times life, and the banks stand over the water. */
export const raised = (z: number, shore: number) => z * CLOSE.heights - 7 * (1 - clamp((shore + 8) / 36));

/** What stands on the ground asks these two, in stage metres. */
export interface Footing {
  height(x: number, y: number): number;
  /** Metres to the water's edge, less than 0 on the water. */
  shore(x: number, y: number): number;
}
export const footing = (g: BlockGround): Footing => {
  const shore = (x: number, y: number) => between(g.shore, g.w, g.h, g.west, g.north, g.cell, x, y);
  return { shore, height: (x, y) => raised(between(g.z, g.w, g.h, g.west, g.north, g.cell, x, y), shore(x, y)) };
};

/** The view moved as far as it takes to keep the stage's edge out of the picture; the slanted camera sees further north and
 * south than one from straight above. A picture larger than the stage shows its middle. */
export function held(g: Pick<BlockGround, "west" | "north" | "w" | "h" | "cell">, v: View, w: number, h: number): View {
  const wide = v.mpu * 720 * Math.max(1, w / h);
  const keep = (at: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, at)));
  const [rx, ry] = [wide / 2 + g.cell, ((wide * h) / w / 2 / Math.sin(TILT)) * 1.02 + 2 * g.cell];
  return { ...v, x: keep(v.x, g.west + rx, g.west + g.w * g.cell - rx), y: keep(v.y, g.north - g.h * g.cell + ry, g.north - ry) };
}
