/**
 * What kind of land lies where on a campaign stage, `data/map/STAGE.land.br`: per square kilometre water, plain, hills, valley,
 * steep slopes or high mountains. Worked out once from the built stage (`npm run map -- land STAGE`) and kept in git, so that
 * the check of the armies' stops (src/scene/stops.ts) also runs where no stage is built. An army fills several kilometres, so
 * a square is judged by the land round it, not by the one cell under its middle.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { brotliCompressSync, brotliDecompressSync } from "node:zlib";
import { heights, HIGH } from "../scene/block-ground.ts";
import type { Stage } from "../web/ground.ts";

export const LANDS = ["water", "plain", "hills", "valley", "steep", "high"] as const;
export type Land = (typeof LANDS)[number];
/** The side of a square in metres; how far round it is looked for its slope; how far for the walls of a valley. */
export const SQUARE = 1000;
const ROUND = 1500;
const WALLS = 7000;
/** The middle slope of the land round, in metres per metre: a plain below the first, steep above the second. */
const SLOPES = { plain: 0.025, steep: 0.14 };
/** Gentle ground is a valley where the land within WALLS rises this much above it, in metres, on two sides that face each other. */
const WALL = 450;

export interface LandMap {
  /** The sha256 of the relief.bin it was made from. */
  from: string;
  west: number;
  north: number;
  w: number;
  h: number;
  /** Per square an index into LANDS. */
  kind: Uint8Array;
}
export const landFile = (root: string, stage: string) => join(root, "data", "map", `${stage}.land.br`);

/** The land from heights in metres and water, both per cell of a stage. */
export function landOf(g: { west: number; north: number; w: number; h: number; cell: number }, z: ArrayLike<number>, wet: (i: number) => boolean, from: string): LandMap {
  const k = Math.max(1, Math.round(SQUARE / g.cell));
  const [w, h] = [Math.floor(g.w / k), Math.floor(g.h / k)];
  const kind = new Uint8Array(w * h);
  const r = Math.max(1, Math.round(ROUND / g.cell));
  const at = (c: number, q: number) => z[Math.min(g.h - 1, Math.max(0, q)) * g.w + Math.min(g.w - 1, Math.max(0, c))]!;
  const far = WALLS / g.cell;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [c, q] = [x * k + (k >> 1), y * k + (k >> 1)];
      let water = 0;
      let high = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const n = (y * k + j) * g.w + x * k + i;
        water += wet(n) ? 1 : 0;
        high += z[n]! > HIGH ? 1 : 0;
      }
      const all = k * k;
      let is: Land;
      if (water * 2 > all) is = "water";
      else if (high * 2 > all) is = "high";
      else {
        const slopes: number[] = [];
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) slopes.push(Math.hypot(at(c + i + 1, q + j) - at(c + i - 1, q + j), at(c + i, q + j + 1) - at(c + i, q + j - 1)) / (2 * g.cell));
        const s = slopes.sort((a, b) => a - b)[slopes.length >> 1]!;
        if (s > SLOPES.steep) is = "steep";
        else {
          const wall = Array.from({ length: 16 }, (_, d) => {
            const a = (d / 16) * 2 * Math.PI;
            return [0.35, 0.55, 0.75, 1].some((f) => at(Math.round(c + f * far * Math.cos(a)), Math.round(q + f * far * Math.sin(a))) - at(c, q) > WALL);
          });
          is = wall.some((v, d) => d < 8 && v && wall[d + 8]) ? "valley" : s > SLOPES.plain ? "hills" : "plain";
        }
      }
      kind[y * w + x] = LANDS.indexOf(is);
    }
  return { from, west: g.west, north: g.north, w, h, kind };
}

export function packLand({ kind, ...head }: LandMap): Buffer {
  const text = Buffer.from(JSON.stringify(head));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(text.length);
  return brotliCompressSync(Buffer.concat([size, text, kind]));
}
export function unpackLand(file: Uint8Array): LandMap {
  const b = brotliDecompressSync(file);
  const start = 4 + b.readUInt32LE(0);
  return { ...(JSON.parse(b.subarray(4, start).toString()) as Omit<LandMap, "kind">), kind: new Uint8Array(b.subarray(start)) };
}
export const readLand = (root: string, stage: string): LandMap | null => (existsSync(landFile(root, stage)) ? unpackLand(readFileSync(landFile(root, stage))) : null);

/** The kind of land at a place in stage metres; null off the map. */
export function landAt(l: LandMap, x: number, y: number): Land | null {
  const [c, r] = [Math.floor((x - l.west) / SQUARE), Math.floor((l.north - y) / SQUARE)];
  return c < 0 || r < 0 || c >= l.w || r >= l.h ? null : LANDS[l.kind[r * l.w + c]!]!;
}

/** `map land STAGE`: works the land out from the built stage and writes it down. */
export function buildLand(root: string, name: string): string[] {
  const dir = join(root, "data", "cache", "map", name);
  if (!existsSync(join(dir, "stage.json"))) throw new Error(`stage ${name} is not built. Run: npm run map -- build ${name}`);
  const s = JSON.parse(readFileSync(join(dir, "stage.json"), "utf8")) as Stage;
  if (SQUARE % s.box.cell || !s.relief) throw new Error(`stage ${name}: needs heights, and cells that fill a square of ${SQUARE} m. Take the widest map of the series`);
  const relief = readFileSync(join(dir, "relief.bin"));
  const l = landOf({ west: s.box.west, north: s.box.north, w: s.width, h: s.height, cell: s.box.cell }, heights(relief, s.width, s.height, s.relief.top, s.relief.fine), (i) => (relief[4 * i + 2]! & 5) !== 0, createHash("sha256").update(relief).digest("hex"));
  const file = packLand(l);
  writeFileSync(landFile(root, name), file);
  const n = LANDS.map((_, k) => l.kind.reduce((sum, v) => sum + (v === k ? 1 : 0), 0));
  return [`${name}: ${l.w}×${l.h} squares, ${Math.round(file.length / 1024)} kB in data/map/${name}.land.br`, LANDS.map((k, i) => `${k} ${((100 * n[i]!) / l.kind.length).toFixed(1)} %`).join(", ")];
}
