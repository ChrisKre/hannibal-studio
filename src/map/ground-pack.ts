/**
 * The small map of land and water of a stage (#631), `data/map/STAGE.ground.br`: which cells are sea, lake, river or high
 * mountain, the river lines and the named places, some 50 to 200 kB. It is written with the stage and lies in git, so that
 * the check of who stands where also runs where no stage is built: on GitHub and in a fresh checkout. From these cells the
 * ground's water comes out exactly as the picture has it; heights are not in it.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import { heights, HIGH } from "../scene/block-ground.ts";
import type { Rivers, Stage } from "../web/ground.ts";

/** The flags of a cell in relief.bin that the map keeps: lake, river, sea. */
const FLAGS = [1, 2, 4] as const;
export const packFile = (root: string, stage: string) => join(root, "data", "map", `${stage}.ground.br`);

/** What the check needs of a stage: its flags as relief.bin has them (byte 2 of 4), its river lines, its high cells. */
export interface StageGround {
  stage: Stage;
  relief: Uint8Array;
  rivers: Rivers;
  high: Uint8Array;
  /** The whole relief is there, with heights, not only its flags. */
  built: boolean;
  /** The sha256 of the relief.bin it was made from, where the map says so. */
  from?: string;
}

const highCells = (stage: Stage, relief: Uint8Array): Uint8Array => {
  const high = new Uint8Array(stage.width * stage.height);
  if (!stage.relief) return high;
  const z = heights(relief, stage.width, stage.height, stage.relief.top, stage.relief.fine);
  for (let i = 0; i < high.length; i++) high[i] = z[i]! > HIGH ? 1 : 0;
  return high;
};

export function packGround(stage: Stage, relief: Uint8Array, rivers: Rivers, from: string): Buffer {
  const n = stage.width * stage.height;
  const high = highCells(stage, relief);
  const head = Buffer.from(JSON.stringify({ from, stage, rivers }));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  const planes = [...FLAGS.map((f) => (i: number) => (relief[4 * i + 2]! & f) !== 0), (i: number) => high[i] === 1].map((on) => {
    const bits = Buffer.alloc(Math.ceil(n / 8));
    for (let i = 0; i < n; i++) if (on(i)) bits[i >> 3]! |= 1 << (i & 7);
    return bits;
  });
  return brotliCompressSync(Buffer.concat([size, head, ...planes]), { params: { [constants.BROTLI_PARAM_LGWIN]: 24 } });
}

export function unpackGround(file: Uint8Array): StageGround {
  const b = brotliDecompressSync(file);
  const start = 4 + b.readUInt32LE(0);
  const { from, stage, rivers } = JSON.parse(b.subarray(4, start).toString()) as { from: string; stage: Stage; rivers: Rivers };
  const n = stage.width * stage.height;
  const long = Math.ceil(n / 8);
  const [relief, high] = [new Uint8Array(4 * n), new Uint8Array(n)];
  const bit = (plane: number, i: number) => (b[start + plane * long + (i >> 3)]! >> (i & 7)) & 1;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < FLAGS.length; k++) if (bit(k, i)) relief[4 * i + 2]! |= FLAGS[k]!;
    high[i] = bit(FLAGS.length, i);
  }
  return { stage, relief, rivers, high, built: false, from };
}

/** The ground of a stage as it is built here, or else from its small map; null where there is neither. */
export function readGround(root: string, stage: string): StageGround | null {
  const dir = join(root, "data", "cache", "map", stage);
  if (existsSync(join(dir, "stage.json"))) {
    const s = JSON.parse(readFileSync(join(dir, "stage.json"), "utf8")) as Stage;
    const relief = readFileSync(join(dir, "relief.bin"));
    const rivers = existsSync(join(dir, "rivers.json")) ? (JSON.parse(readFileSync(join(dir, "rivers.json"), "utf8")) as Rivers) : { km2Min: 1, lines: [] };
    return { stage: s, relief, rivers, high: highCells(s, relief), built: true };
  }
  const file = packFile(root, stage);
  return existsSync(file) ? unpackGround(readFileSync(file)) : null;
}
/** Only the stage's names and size, from wherever they are. */
export function readStage(root: string, stage: string): Stage | null {
  const built = join(root, "data", "cache", "map", stage, "stage.json");
  if (existsSync(built)) return JSON.parse(readFileSync(built, "utf8")) as Stage;
  const file = packFile(root, stage);
  if (!existsSync(file)) return null;
  const b = brotliDecompressSync(readFileSync(file));
  return (JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()) as { stage: Stage }).stage;
}
