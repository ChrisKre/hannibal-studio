/**
 * The `land` layer: the ground brought to life in every picture up to about 100 km (owner's pick, variant C, #236).
 *
 * Irregular patches of differing tint, each hatched in its own direction; meadow mottle and grass tufts; winding dirt
 * tracks; a dark floor under the woods; and finer, denser woods. All of it is **invented** decoration: no fact says
 * how the land was farmed in 218 BC (docs/map.md, What no fact backs).
 *
 * It is painted in square tiles near the view, at a resolution that follows the picture's scale, and kept: a tile is a
 * function of the stage, the theme and its place alone, so the same scene second gives the same frame. Each pixel is
 * worked out by `landPixel` from the stage's heights and flags only (no light), so the same tiles serve every rung.
 * Three tiles per place: the land (patches, mottle, tufts, tracks, wood floor) and the hatching, both laid over the
 * ground; and the fine woods, which replace the wide woods while the land is in.
 *
 * It looks the same kind of land at every width a film uses (#270): patches, tint, tracks and hatching stay. The
 * hatching keeps its spacing on screen: each tile level hatches at its own period (18 m, then 36, 72… as the pixels
 * grow), and the patches keep their size (900 m, then 1.8 km… once a patch would be under 48 pixels); two levels are
 * crossfaded as the camera zooms, so nothing flickers, pops or vanishes. Only the fine
 * woods give way to the wide ones (`woods.full` to `woods.gone` km), and the whole layer to the plain ground beyond
 * `gone` km (the campaign map).
 */
import type { Stage } from "./ground.ts";
import type { LandStyle, Rgb, Theme } from "./theme.ts";

// The same hash and noise as painted.ts, so that both are pure functions of the ground's coordinates.
const hash = (x: number, y: number, k: number) => {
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
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const v = clamp(t);
  return v * v * (3 - 2 * v);
};

/** Layout units across a 16:9 picture (720 on the short side). */
const ACROSS = (720 * 16) / 9;
/** Metres per unit of a picture `km` wide. */
export const mpuOf = (km: number) => (km * 1000) / ACROSS;

/** How far the land and its fine woods are in at a scale: the land up to `gone` km, the fine woods up to `woods.gone`. */
export function landIn(style: LandStyle, mpu: number): { land: number; woods: number } {
  const lane = (full: number, gone: number) => smooth((mpuOf(gone) - mpu) / (mpuOf(gone) - mpuOf(full)));
  return { land: lane(style.full, style.gone), woods: lane(style.woods.full, style.woods.gone) };
}

/** The hatching's spacing on a tile of `mpp` metres a pixel: the style's, doubled until a stripe is some 2.4 pixels. */
export const hatchPeriod = (st: LandStyle, mpp: number) => st.period * 2 ** Math.max(0, Math.ceil(Math.log2((mpp * 2.4) / st.period)));

/** What a pixel needs of the stage: heights, flags, and the stage's own light (for the fine woods). */
export interface LandSource {
  stage: Stage;
  relief: Uint8Array;
}

const cellOf = (s: LandSource, x: number, y: number) => {
  const b = s.stage.box;
  const ix = Math.round((x - b.west) / b.cell);
  const iy = Math.round((b.north - y) / b.cell);
  if (ix < 1 || iy < 1 || ix >= s.stage.width - 1 || iy >= s.stage.height - 1) return -1;
  return iy * s.stage.width + ix;
};
const zOf = (s: LandSource, i: number) => (s.relief[4 * i + 1]! / 255) ** 2 * s.stage.relief.top;
const slopeOf = (s: LandSource, i: number) => {
  const w = s.stage.width;
  return Math.hypot(zOf(s, i + 1) - zOf(s, i - 1), zOf(s, i - w) - zOf(s, i + w)) / (2 * s.stage.box.cell);
};

/** Height and slope between cells (bilinear), so that on coarse stages the land's edges do not show the cells. */
function relAt(s: LandSource, x: number, y: number): { z: number; sl: number } {
  const b = s.stage.box;
  const fx = (x - b.west) / b.cell;
  const fy = (b.north - y) / b.cell;
  const ix = Math.min(s.stage.width - 3, Math.max(1, Math.floor(fx)));
  const iy = Math.min(s.stage.height - 3, Math.max(1, Math.floor(fy)));
  const [a, c] = [clamp(fx - ix), clamp(fy - iy)];
  const i = iy * s.stage.width + ix;
  const w = s.stage.width;
  const lerp = (f: (j: number) => number) => (f(i) * (1 - a) + f(i + 1) * a) * (1 - c) + (f(i + w) * (1 - a) + f(i + w + 1) * a) * c;
  return { z: lerp((j) => zOf(s, j)), sl: lerp((j) => slopeOf(s, j)) };
}

/** The patches' size on a tile of `mpp` metres a pixel: the style's, doubled until a patch is some 48 pixels across. */
export const patchSize = (st: LandStyle, mpp: number) => st.patch * 2 ** Math.max(0, Math.ceil(Math.log2((mpp * 48) / st.patch)));

/** 0 to 1: whether the invented woods stand here; the same rule as painted.ts forestAt. */
export function forestOf(s: LandSource, x: number, y: number): number {
  const i = cellOf(s, x, y);
  if (i < 0 || s.relief[4 * i + 2]! & 5) return 0;
  const z = zOf(s, i);
  const band = smooth((1950 - z) / 250) * smooth((1.0 - slopeOf(s, i)) / 0.35) * (z < 450 ? 0.5 : 1);
  const n = fbm(x / 20, y / 20, 90, 71) - 0.22 * noise(x / 20, y / 20, 22, 75) + (fbm(x / 20, y / 20, 6, 77) - 0.5) * 0.25;
  return clamp((n * band - 0.33) / 0.06);
}

/** Lays colour `c` at opacity `a` over the premultiplied pixel `o` (r, g, b, a). */
function over(o: number[], c: Rgb, a: number): void {
  if (a <= 0) return;
  const k = 1 - a;
  o[0] = c[0] * a + o[0]! * k;
  o[1] = c[1] * a + o[1]! * k;
  o[2] = c[2] * a + o[2]! * k;
  o[3] = a + o[3]! * k;
}

/** Signed distance in metres to a noise's half line: a winding track. */
function trackDistance(x: number, y: number, cell: number, seed: number): number {
  const n = fbm(x, y, cell, seed);
  const gx = (fbm(x + 8, y, cell, seed) - n) / 8;
  const gy = (fbm(x, y + 8, cell, seed) - n) / 8;
  return Math.abs(n - 0.5) / Math.max(1e-6, Math.hypot(gx, gy));
}

/**
 * One pixel of the land at stage metres (x, y), painted at `mpp` metres a pixel: the land and the hatching, each as a
 * premultiplied colour with its opacity, to lay over the ground. Nothing on water, little on steep or high ground.
 */
export function landPixel(s: LandSource, st: LandStyle, x: number, y: number, mpp: number): { land: number[]; hatch: number[] } {
  const land = [0, 0, 0, 0];
  const hatch = [0, 0, 0, 0];
  const i = cellOf(s, x, y);
  // Lake, river surface, sea: nothing.
  if (i < 0 || s.relief[4 * i + 2]! & 7) return { land, hatch };
  const { z, sl } = relAt(s, x, y);
  const f = forestOf(s, x, y);
  const gentle = smooth((0.16 - sl) / 0.1) * smooth((700 - z) / 250);
  // Mottle of the meadows, lighter and darker.
  // Wider pictures, coarser tiles: patches and mottle grow with the pixels, so they keep their size on screen.
  const S = patchSize(st, mpp);
  const g = S / st.patch;
  const m = fbm(x, y, 650 * g, 311);
  over(land, st.mottle[0], clamp((m - 0.55) * 4) * st.mottleAlpha * gentle);
  over(land, st.mottle[1], clamp((0.45 - m) * 4) * st.mottleAlpha * gentle);
  // Patches: cells of a jittered grid, their edges warped.
  const wx = x + (noise(x, y, 320 * g, 201) - 0.5) * 0.45 * S;
  const wy = y + (noise(x, y, 320 * g, 202) - 0.5) * 0.45 * S;
  const [gx, gy] = [Math.floor(wx / S), Math.floor(wy / S)];
  let [d1, d2, id1] = [1e12, 1e12, 0];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const [cx, cy] = [gx + dx, gy + dy];
      const d = Math.hypot(wx - (cx + 0.15 + 0.7 * hash(cx, cy, 291)) * S, wy - (cy + 0.15 + 0.7 * hash(cx, cy, 292)) * S);
      if (d < d1) [d2, d1, id1] = [d1, d, cx * 7919 + cy];
      else if (d < d2) d2 = d;
    }
  const F = gentle * (1 - f) * smooth((fbm(x, y, 2600 * g, 305) - 0.3) / 0.18);
  if (F > 0.01) {
    over(land, st.kinds[Math.floor(hash(id1, 1, 302) * st.kinds.length)]!, st.patchAlpha * F);
    over(land, st.edge, clamp(1 - (d2 - d1) / 10) * st.edgeAlpha * F);
    // The hatching: stripes in the patch's own direction, gently bent; gone where a stripe is under ~2 pixels.
    const th = hash(id1, 2, 303) * Math.PI;
    const base = hatchPeriod(st, mpp);
    const per = base * (0.8 + 0.5 * hash(id1, 3, 304));
    const ph = (x * Math.cos(th) + y * Math.sin(th) + (noise(x, y, 900, 306) - 0.5) * 2 * base) / per;
    const h = smooth((0.5 + 0.5 * Math.sin(2 * Math.PI * ph) - 0.45) / 0.35);
    const k = st.hatchAlpha * F * smooth((per / mpp - 1.6) / 2);
    over(hatch, st.hatch[0], 0.2 * h * k);
    over(hatch, st.hatch[1], 0.05 * (1 - h) * k);
  }
  // Grass tufts in drifts.
  if (hash(Math.floor(x / 7), Math.floor(y / 7), 321) < (0.04 + 0.1 * fbm(x, y, 400, 322)) * st.tufts * gentle) over(land, st.tuft, 0.55);
  // Dirt tracks: two networks of winding lines, off the woods and steep ground.
  const d = Math.min(trackDistance(x, y, 5200, 331), trackDistance(x, y, 3800, 341) * 1.2);
  const off = st.tracks * (1 - f) * smooth((0.22 - sl) / 0.1);
  const core = smooth((5 + mpp * 0.6 - d) / (2 + mpp * 0.4));
  over(land, st.rut, 0.35 * smooth((10 + mpp - d) / 4) * (1 - smooth((5 + mpp * 0.6 - d) / 2)) * off);
  over(land, st.track, 0.6 * core * off);
  // The floor of the woods, reaching a little beyond the crowns.
  const fl = clamp(f + 0.3 * (forestOf(s, x + 60, y - 40) + forestOf(s, x - 50, y + 50)));
  over(land, st.floor, fl * st.floorAlpha);
  return { land, hatch };
}

/** A tile's side in pixels; the tile levels, in metres a pixel. */
export const TILE_PX = 512;
/** The two tile levels about a scale and how far towards the coarser one (0 to 1): finer as the camera comes closer. */
export function levelsFor(mpu: number, scale: number): { fine: number; coarse: number; f: number } {
  const c = Math.min(Math.log2(64), Math.max(1, Math.log2(mpu / scale)));
  const lo = Math.floor(c);
  return { fine: 2 ** lo, coarse: 2 ** Math.min(6, lo + 1), f: c - lo };
}
export const levelFor = (mpu: number, scale: number) => levelsFor(mpu, scale).fine;

export interface LandTile {
  west: number;
  north: number;
  mpp: number;
  land: HTMLCanvasElement | ImageBitmap;
  hatch: HTMLCanvasElement | ImageBitmap;
  woods: HTMLCanvasElement | ImageBitmap;
}

/** Paints tiles in the background for a page that must not wait (the editor, paint-store.ts). Never used for a film. */
export interface TilePainter {
  /** Asks for a tile. False when it cannot be painted in the background: then the frame paints it itself. */
  ask(key: string, tx: number, ty: number, mpp: number): boolean;
  /** Stand-ins cut from coarser tiles until the real ones are in, with the level each was cut from. */
  rough: Map<string, { from: number; tile: LandTile }>;
}

const css = (q: Rgb) => `rgb(${q[0] | 0},${q[1] | 0},${q[2] | 0})`;
const mixc = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Paints one tile: the land and its hatching pixel by pixel, the fine woods crown by crown. */
export function paintTile(s: LandSource, theme: Theme, tx: number, ty: number, mpp: number): LandTile {
  const st = theme.land!;
  const side = TILE_PX * mpp;
  const [west, north] = [tx * side, (ty + 1) * side];
  const mk = () => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [TILE_PX, TILE_PX];
    return c;
  };
  const [land, hatch] = [mk(), mk()];
  const a = new ImageData(TILE_PX, TILE_PX);
  const b = new ImageData(TILE_PX, TILE_PX);
  for (let py = 0; py < TILE_PX; py++)
    for (let px = 0; px < TILE_PX; px++) {
      const q = landPixel(s, st, west + (px + 0.5) * mpp, north - (py + 0.5) * mpp, mpp);
      const k = 4 * (py * TILE_PX + px);
      for (const [img, o] of [[a, q.land], [b, q.hatch]] as const) {
        if (o[3]! <= 0) continue;
        img.data[k] = o[0]! / o[3]!;
        img.data[k + 1] = o[1]! / o[3]!;
        img.data[k + 2] = o[2]! / o[3]!;
        img.data[k + 3] = o[3]! * 255;
      }
    }
  land.getContext("2d")!.putImageData(a, 0, 0);
  hatch.getContext("2d")!.putImageData(b, 0, 0);
  // The fine woods, painted with a margin so crowns and shadows run on across tile edges.
  const { spacing, radius } = st.woods;
  const margin = Math.ceil((radius * 4) / mpp);
  const W = TILE_PX + 2 * margin;
  const big = document.createElement("canvas");
  [big.width, big.height] = [W, W];
  const ctx = big.getContext("2d")!;
  const [bw, bn] = [west - margin * mpp, north + margin * mpp];
  const crowns: [number, number, number, number][] = [];
  const flat = s.stage.relief.flat;
  for (let wy = Math.ceil((bn - W * mpp) / (spacing * 0.82)) * spacing * 0.82; wy < bn; wy += spacing * 0.82) {
    const row = Math.round(wy / (spacing * 0.82));
    for (let wx = Math.ceil(bw / spacing) * spacing + (row & 1) * spacing * 0.5; wx < bw + W * mpp; wx += spacing) {
      const jx = wx + (hash(wx, wy, 81) - 0.5) * spacing * 0.8;
      const jy = wy + (hash(wx, wy, 82) - 0.5) * spacing * 0.8;
      const f = forestOf(s, jx, jy);
      if (f < 0.5 || hash(wx, wy, 83) > 0.45 + f) continue;
      const i = cellOf(s, jx, jy);
      crowns.push([(jx - bw) / mpp, (bn - jy) / mpp, ((0.75 + 0.6 * hash(wx, wy, 84)) * radius) / mpp, s.relief[4 * i]! / flat]);
    }
  }
  const r0 = radius / mpp;
  if (crowns.length && r0 >= 0.6) {
    const sh = document.createElement("canvas");
    [sh.width, sh.height] = [W, W];
    const g = sh.getContext("2d")!;
    g.fillStyle = "#000";
    for (const [x, y, r] of crowns) {
      g.beginPath();
      g.arc(x, y, r * 1.1, 0, 2 * Math.PI);
      g.fill();
    }
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.filter = `blur(${Math.max(1, r0 * 0.9).toFixed(1)}px)`;
    ctx.drawImage(sh, r0 * 1.3, r0 * 1.5);
    ctx.restore();
    crowns.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
    const wd = theme.woods;
    for (const [x, y, r, l] of crowns) {
      const k = l < 1 ? (1 - l) * 0.9 : 0;
      const bright = l > 1 ? Math.min(0.35, (l - 1) * 0.8) : 0;
      const tone = (q: Rgb) => css(bright ? mixc(q, wd[3], bright) : mixc(q, wd[4], k));
      for (const [q, ox, oy, rr] of [[wd[0], 0, 0, 1], [wd[1], -0.22, -0.25, 0.72], [wd[2], -0.4, -0.45, 0.3]] as [Rgb, number, number, number][]) {
        ctx.fillStyle = tone(q);
        ctx.beginPath();
        ctx.arc(x + r * ox, y + r * oy, r * rr, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }
  const woods = mk();
  woods.getContext("2d")!.drawImage(big, -margin, -margin);
  return { west, north, mpp, land, hatch, woods };
}

export const tileKey = (tx: number, ty: number, mpp: number) => `${mpp}:${tx}:${ty}`;

/** Which tiles a view needs at a level: column and row. */
export function tilesIn(view: { x: number; y: number; mpu: number }, W: number, H: number, scale: number, mpp: number): [number, number][] {
  const side = TILE_PX * mpp;
  const [hw, hh] = [((W / scale) * view.mpu) / 2, ((H / scale) * view.mpu) / 2];
  const out: [number, number][] = [];
  for (let ty = Math.floor((view.y - hh) / side); ty <= Math.floor((view.y + hh) / side); ty++)
    for (let tx = Math.floor((view.x - hw) / side); tx <= Math.floor((view.x + hw) / side); tx++) out.push([tx, ty]);
  return out;
}

/** A tile cut from the finest coarser tile that is in, blown up; null when none covers it. */
function roughTile(cache: Map<string, LandTile>, rough: TilePainter["rough"], tx: number, ty: number, mpp: number): LandTile | null {
  const key = tileKey(tx, ty, mpp);
  for (let k = 2; mpp * k <= 64; k *= 2) {
    const [px, py] = [Math.floor(tx / k), Math.floor(ty / k)];
    const parent = cache.get(tileKey(px, py, mpp * k));
    if (!parent) continue;
    const old = rough.get(key);
    if (old?.from === mpp * k) return old.tile;
    const n = TILE_PX / k;
    const cut = (from: LandTile["land"]) => {
      const c = document.createElement("canvas");
      [c.width, c.height] = [TILE_PX, TILE_PX];
      c.getContext("2d")!.drawImage(from, (tx - px * k) * n, ((py + 1) * k - ty - 1) * n, n, n, 0, 0, TILE_PX, TILE_PX);
      return c;
    };
    const side = TILE_PX * mpp;
    const tile = { west: tx * side, north: (ty + 1) * side, mpp, land: cut(parent.land), hatch: cut(parent.hatch), woods: cut(parent.woods) };
    rough.set(key, { from: mpp * k, tile });
    return tile;
  }
  return null;
}

/**
 * The tiles a view needs at a level, painted on first use and kept in `cache`. With a `painter` the missing ones are
 * asked for instead, and a rough stand-in (or nothing) takes their place in this frame.
 */
export function tilesFor(s: LandSource, theme: Theme, cache: Map<string, LandTile>, view: { x: number; y: number; mpu: number }, W: number, H: number, scale: number, mpp: number, painter?: TilePainter): LandTile[] {
  const out: LandTile[] = [];
  for (const [tx, ty] of tilesIn(view, W, H, scale, mpp)) {
    const key = tileKey(tx, ty, mpp);
    if (!cache.has(key)) {
      if (painter?.ask(key, tx, ty, mpp)) {
        const stand = roughTile(cache, painter.rough, tx, ty, mpp);
        if (stand) out.push(stand);
        continue;
      }
      cache.set(key, paintTile(s, theme, tx, ty, mpp));
    }
    out.push(cache.get(key)!);
  }
  return out;
}
