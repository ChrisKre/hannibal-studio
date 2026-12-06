/**
 * A small GeoTIFF reader for what the map reads: one band, tiled or in strips, uncompressed or DEFLATE, with no
 * predictor, horizontal differencing (2) or the floating point predictor (3). Classic TIFF, either byte order.
 * Anything else is refused by name rather than read wrongly. Only the first image (full resolution) is read.
 */
import { inflateSync } from "node:zlib";

export interface Geo {
  /** Longitude and latitude (or x, y) of the outer corner of the top-left pixel, and the size of one pixel. */
  west: number;
  north: number;
  dx: number;
  dy: number;
  /** 1: a pixel is an area (the default); 2: a pixel is a point, so the tie point is its centre. */
  rasterType: number;
  epsg?: number;
}
export interface Raster {
  width: number;
  height: number;
  /** Row by row from the top. */
  data: Float32Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array;
  geo?: Geo;
  noData?: number;
}

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8 };

export function readTiff(buf: Uint8Array): Raster {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const order = String.fromCharCode(buf[0]!, buf[1]!);
  if (order !== "II" && order !== "MM") throw new Error("not a TIFF file");
  const le = order === "II";
  const u16 = (o: number) => view.getUint16(o, le);
  const u32 = (o: number) => view.getUint32(o, le);
  const magic = u16(2);
  if (magic === 43) throw new Error("BigTIFF is not supported");
  if (magic !== 42) throw new Error("not a TIFF file");

  const ifd = u32(4);
  const tags = new Map<number, number[] | string>();
  const n = u16(ifd);
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12;
    const tag = u16(e);
    const type = u16(e + 2);
    const count = u32(e + 4);
    const size = TYPE_SIZE[type];
    if (!size) throw new Error(`TIFF tag ${tag} has unknown type ${type}`);
    const at = size * count <= 4 ? e + 8 : u32(e + 8);
    if (type === 2) {
      tags.set(tag, new TextDecoder("latin1").decode(buf.subarray(at, at + count)).replace(/\0+$/, ""));
      continue;
    }
    const values: number[] = [];
    for (let k = 0; k < count; k++) {
      const o = at + k * size;
      values.push(
        type === 1 || type === 7 ? view.getUint8(o)
        : type === 6 ? view.getInt8(o)
        : type === 3 ? u16(o)
        : type === 8 ? view.getInt16(o, le)
        : type === 4 || type === 13 ? u32(o)
        : type === 9 ? view.getInt32(o, le)
        : type === 11 ? view.getFloat32(o, le)
        : type === 12 ? view.getFloat64(o, le)
        : type === 5 ? u32(o) / u32(o + 4)
        : type === 10 ? view.getInt32(o, le) / view.getInt32(o + 4, le)
        : Number(view.getBigUint64(o, le)),
      );
    }
    tags.set(tag, values);
  }
  const num = (tag: number, fallback?: number): number => {
    const v = tags.get(tag);
    if (Array.isArray(v)) return v[0]!;
    if (fallback === undefined) throw new Error(`TIFF lacks tag ${tag}`);
    return fallback;
  };
  const list = (tag: number): number[] | undefined => {
    const v = tags.get(tag);
    return Array.isArray(v) ? v : undefined;
  };

  const width = num(256);
  const height = num(257);
  const bits = num(258, 1);
  const compression = num(259, 1);
  const spp = num(277, 1);
  const predictor = num(317, 1);
  const format = num(339, 1);
  if (spp !== 1) throw new Error(`TIFF has ${spp} samples per pixel; only one band is supported`);
  if (compression !== 1 && compression !== 8 && compression !== 32946) throw new Error(`TIFF compression ${compression} is not supported`);
  if (predictor !== 1 && predictor !== 2 && predictor !== 3) throw new Error(`TIFF predictor ${predictor} is not supported`);
  const bps = bits / 8;
  const make = (len: number) =>
    format === 3 && bits === 32 ? new Float32Array(len)
    : format === 1 && bits === 8 ? new Uint8Array(len)
    : format === 1 && bits === 16 ? new Uint16Array(len)
    : format === 2 && bits === 16 ? new Int16Array(len)
    : format === 1 && bits === 32 ? new Uint32Array(len)
    : format === 2 && bits === 32 ? new Int32Array(len)
    : undefined;
  const data = make(width * height);
  if (!data) throw new Error(`TIFF sample format ${format} with ${bits} bits is not supported`);
  if (predictor === 3 && format !== 3) throw new Error("TIFF predictor 3 on integer samples");

  // Tiles, or strips as tiles the width of the image.
  const tiled = tags.has(322);
  const tw = tiled ? num(322) : width;
  const th = tiled ? num(323) : Math.min(num(278, height), height);
  const offsets = list(tiled ? 324 : 273);
  const counts = list(tiled ? 325 : 279);
  if (!offsets || !counts) throw new Error("TIFF lacks tile or strip offsets");
  const across = Math.ceil(width / tw);
  const rowBytes = tw * bps;
  const tile = new Uint8Array(tw * th * bps);
  const samples = new DataView(tile.buffer);
  for (let t = 0; t < offsets.length; t++) {
    const raw = buf.subarray(offsets[t]!, offsets[t]! + counts[t]!);
    const bytes = compression === 1 ? raw : inflateSync(raw);
    // A last strip may be short; a tile is always whole.
    const rows = Math.min(th, Math.floor(bytes.length / rowBytes));
    tile.set(bytes.subarray(0, rows * rowBytes));
    if (predictor === 3) {
      // Bytes of each row were split into planes (most significant first), then differenced byte by byte.
      const row = new Uint8Array(rowBytes);
      for (let r = 0; r < rows; r++) {
        const o = r * rowBytes;
        for (let i = 1; i < rowBytes; i++) tile[o + i] = (tile[o + i]! + tile[o + i - 1]!) & 255;
        for (let x = 0; x < tw; x++) for (let b = 0; b < bps; b++) row[x * bps + b] = tile[o + b * tw + x]!;
        // Planes are big-endian; put each sample back into the file's byte order so one reader serves both.
        for (let x = 0; x < tw; x++) for (let b = 0; b < bps; b++) tile[o + x * bps + b] = row[x * bps + (le ? bps - 1 - b : b)]!;
      }
    }
    const x0 = (t % across) * tw;
    const y0 = Math.floor(t / across) * th;
    for (let r = 0; r < rows && y0 + r < height; r++) {
      const cols = Math.min(tw, width - x0);
      if (bits === 8 && format === 1) {
        // Bytes need no decoding, which keeps masks quick.
        const o = r * tw;
        if (predictor === 2) for (let c = 1; c < tw; c++) tile[o + c] = (tile[o + c]! + tile[o + c - 1]!) & 255;
        (data as Uint8Array).set(tile.subarray(o, o + cols), (y0 + r) * width + x0);
        continue;
      }
      let prev = 0;
      for (let c = 0; c < tw; c++) {
        const o = (r * tw + c) * bps;
        let v =
          format === 3 ? samples.getFloat32(o, le)
          : bits === 8 ? tile[o]!
          : bits === 16 ? (format === 2 ? samples.getInt16(o, le) : samples.getUint16(o, le))
          : format === 2 ? samples.getInt32(o, le) : samples.getUint32(o, le);
        if (predictor === 2) {
          // Differences wrap within the sample's own width.
          v = c === 0 ? v : wrap(v + prev, bits, format === 2);
          prev = v;
        }
        if (c < cols) data[(y0 + r) * width + x0 + c] = v;
      }
    }
  }

  const raster: Raster = { width, height, data };
  const scale = list(33550);
  const tie = list(33922);
  if (scale && tie) {
    const keys = list(34735) ?? [];
    let rasterType = 1;
    let epsg: number | undefined;
    for (let k = 4; k + 3 < keys.length; k += 4) {
      if (keys[k] === 1025 && keys[k + 1] === 0) rasterType = keys[k + 3]!;
      if ((keys[k] === 2048 || keys[k] === 3072) && keys[k + 1] === 0) epsg = keys[k + 3]!;
    }
    // The tie point names a pixel (i, j) and its place. For a pixel that is a point, the place is the pixel's centre.
    const [i, j, , x, y] = tie;
    const half = rasterType === 2 ? 0.5 : 0;
    raster.geo = { west: x! - (i! + half) * scale[0]!, north: y! + (j! + half) * scale[1]!, dx: scale[0]!, dy: scale[1]!, rasterType, epsg };
  }
  const nd = tags.get(42113);
  if (typeof nd === "string" && nd.trim()) raster.noData = Number(nd);
  return raster;
}

function wrap(v: number, bits: number, signed: boolean): number {
  const m = 2 ** bits;
  let w = ((v % m) + m) % m;
  if (signed && w >= m / 2) w -= m;
  return w;
}
