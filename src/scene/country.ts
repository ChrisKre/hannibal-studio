/**
 * The land of a closer campaign view (#976), a trial: woods that stay from 4 to 60 km, tracks, larger camps with gates, a village,
 * and colours nearer to the campaign map's. It is drawn only for a scene file with a `land`; without one nothing here is asked.
 * Pure, as the drawing plan is: what stands where follows from the scene file, the ground and the width of the picture.
 *
 * All of it is invented unless an entry names facts: the woods, the tracks' course, the camps' plan, the village's houses.
 */
import style from "../../data/block-style.json" with { type: "json" };
import { burnAt, column, flames } from "../kits/fire/index.ts";
import type { Camps, Part } from "../kits/kit.ts";
import { courseOf } from "../kits/rampart/index.ts";
import { fbm } from "../web/ground-shapes.ts";
import { between, type BlockGround, type Footing, WOOD_STEP } from "./block-ground.ts";
import type { Mark, Pair, Pos, Scene } from "./model.ts";
import { COLOURS, lookOfSide } from "./settings.ts";

export const LAND = style.land;

/** What a scene file says of its land (`land`). Each track and village names its facts, or says in `assume` that it is a guess. */
export interface LandFile {
  /** Why the woods and the camps' plans look as they do: no source says. */
  assume: string;
  tracks?: { points: Pos[]; facts?: string[]; assume?: string }[];
  villages?: { at: Pos; facts?: string[]; assume?: string }[];
  /** Woods along a line, `wide` metres to each side of it, such as the wood a camp leans on. They grow inside `open` too. */
  woods?: { points: Pos[]; wide: number; facts?: string[]; assume?: string }[];
  /** Where a view close up shows the land already: within so many metres no wood is added to today's. */
  open?: { at: Pos; r: number }[];
}
/** The same in stage metres. */
export interface Country {
  key: string;
  tracks: Pair[][];
  villages: Pair[];
  woods: { line: Pair[]; wide: number }[];
  open: { at: Pair; r: number }[];
}
/** What of it a picture shows. */
export interface CountryNow {
  camps: { x: number; y: number; r: number; gates: number[]; seed: number; square: boolean }[];
  villages: { x: number; y: number; r: number; seed: number }[];
}

export function checkLand(land: LandFile): void {
  if (!land.assume?.trim()) throw new Error('land: say in "assume" what of it is a guess');
  for (const [what, list] of [["track", land.tracks], ["village", land.villages], ["wood", land.woods]] as const)
    for (const x of list ?? []) if (!x.facts?.length && !x.assume?.trim()) throw new Error(`land: a ${what} names its facts, or says in "assume" that it is a guess`);
  if (land.tracks?.some((x) => !(x.points?.length > 1))) throw new Error("land: a track goes through at least two places");
  if (land.woods?.some((x) => !(x.points?.length > 1) || !(x.wide > 0))) throw new Error("land: a wood goes through at least two places and says how `wide` it is, in metres");
}

const known = new WeakMap<object, Country>();
export function countryOf(scene: Scene, place: (p: Pos) => Pair): Country | null {
  const land = scene.file.land;
  if (!land) return null;
  let c = known.get(land);
  if (!c) {
    const tracks = (land.tracks ?? []).map((x) => wander(courseOf(x.points.map(place)).at));
    const villages = (land.villages ?? []).map((x) => place(x.at));
    const open = (land.open ?? []).map((x) => ({ at: place(x.at), r: x.r }));
    const woods = (land.woods ?? []).map((x) => ({ line: courseOf(x.points.map(place)).at as Pair[], wide: x.wide }));
    known.set(land, (c = { tracks, villages, woods, open, key: JSON.stringify([tracks.map((t) => t.map((p) => p.map(Math.round))), villages, woods, open]) }));
  }
  return c;
}
/** Nobody walks as straight as a ruler: the line sways, not at its ends. */
const wander = (p: readonly Pair[]): Pair[] => p.map((q, i) => {
  const [a, b] = [p[Math.max(0, i - 1)]!, p[Math.min(p.length - 1, i + 1)]!];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const s = 2 * LAND.track.sway * (fbm(q[0], q[1], 900, 301) - 0.5) * Math.min(1, i / 8, (p.length - 1 - i) / 8);
  return [q[0] - ((b[1] - a[1]) / l) * s, q[1] + ((b[0] - a[0]) / l) * s];
});

const clamp = (u: number) => Math.max(0, Math.min(1, u));
const smooth = (u: number) => u * u * (3 - 2 * u);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** Metres from the middle of a track that are kept, one a step of a byte. */
export const TRACK_FAR = 255;
/**
 * Whether today's woods and groves stand here too: in some stretches of some kilometres, and wherever a view close up shows the
 * land already. Between them lies open country, so that a wide picture is no even speckle and the wood along the river leads the eye.
 */
export const wooded = (c: Country, x: number, y: number): boolean => {
  if (c.open.some((q) => Math.hypot(x - q.at[0], y - q.at[1]) < q.r)) return true;
  const [X, Y] = bent(c, x, y);
  return fbm(X, Y, LAND.woods.stretch, 351) + 0.1 * (fbm(x, y, 700, 357) - 0.5) > LAND.woods.from;
};
/** The noise that places the woods has straight edges along its grid; asked at places that sway, it has none. Today's woods stay in `open`. */
function bent(c: Country, x: number, y: number): Pair {
  const [far, near] = LAND.woods.bend as [number, number];
  let k = 2;
  for (const q of c.open) k *= smooth(clamp((Math.hypot(x - q.at[0], y - q.at[1]) / q.r - 1) / 0.3));
  if (k === 0) return [x, y];
  return [x + k * (far * (fbm(x, y, 2300, 361) - 0.5) + near * (fbm(x, y, 420, 363) - 0.5)), y + k * (far * (fbm(x, y, 2300, 362) - 0.5) + near * (fbm(x, y, 420, 364) - 0.5))];
}

/**
 * The land's own woods, cell by cell as `BlockGround.wood`, how dark the ground is under them, and metres to the nearest track, by the
 * ground's cells. `passed`: metres to where troops stand or pass. No tree stands there, so the ground is not dark there either.
 */
export function growCountry(g: BlockGround, c: Country, passed: (x: number, y: number) => number = () => Infinity): { wood: Float32Array; shade: Float32Array; track: Uint8Array } {
  const [ww, wh] = [Math.ceil(g.w / WOOD_STEP), Math.ceil(g.h / WOOD_STEP)];
  const [wood, shade] = [Float32Array.from(g.wood), new Float32Array(g.wood.length)];
  const { near, far } = LAND.woods.bank;
  for (let j = 0; j < wh; j++) for (let i = 0; i < ww; i++) {
    const [x, y] = [g.west + (i + 0.5) * WOOD_STEP * g.cell, g.north - (j + 0.5) * WOOD_STEP * g.cell];
    const o = j * ww + i;
    const d = between(g.shore, g.w, g.h, g.west, g.north, g.cell, x, y);
    if (d < 0) continue;
    // Along the water a belt whose depth changes, with openings; away from it the woods there are, a little fuller.
    // Short and long stretches differ, or the belt reads as a hedge: here a deep wood, there a thin row, there open bank.
    const ragged = 380 * (fbm(x, y, 260, 313) - 0.5);
    const deep = clamp((0.62 * fbm(x, y, 1500, 311) + 0.38 * fbm(x, y, 5200, 312) - 0.36) / 0.3);
    const belt = d < 2 * far ? clamp((mix(near, far, deep * deep) + ragged - d) / 90) * clamp((fbm(x, y, 1100, 317) + 0.5 * (fbm(x, y, 6100, 318) - 0.5) - LAND.woods.gaps) / 0.05) : 0;
    let v = belt;
    for (const q of c.open) v *= smooth(clamp((Math.hypot(x - q.at[0], y - q.at[1]) / q.r - 0.8 - 0.3 * (fbm(x, y, 500, 91) - 0.5)) / 0.25));
    const [X, Y] = bent(c, x, y);
    const own = X === x && Y === y ? wood[o]! : between(g.wood, ww, wh, g.west, g.north, WOOD_STEP * g.cell, X, Y);
    for (const q of c.woods) v = Math.max(v, clamp((q.wide * mix(0.75, 1.25, fbm(x, y, 800, 371)) + ragged - away(q.line, x, y)) / 90));
    wood[o] = Math.max(wooded(c, x, y) ? own : 0, v);
  }
  for (let j = 0; j < wh; j++) for (let i = 0; i < ww; i++) {
    const d = passed(g.west + (i + 0.5) * WOOD_STEP * g.cell, g.north - (j + 0.5) * WOOD_STEP * g.cell);
    shade[j * ww + i] = wood[j * ww + i]! * smooth(clamp((d - LAND.woods.troops) / 80));
  }
  const track = new Uint8Array(g.w * g.h).fill(TRACK_FAR);
  const reach = Math.ceil(TRACK_FAR / g.cell);
  for (const p of c.tracks) for (let q = 0; q + 1 < p.length; q++) {
    const [[ax, ay], [bx, by]] = [p[q]!, p[q + 1]!];
    const [dx, dy] = [bx - ax, by - ay];
    const len = dx * dx + dy * dy || 1;
    const [i0, i1] = [Math.min(ax, bx), Math.max(ax, bx)].map((x) => Math.floor((x - g.west) / g.cell)) as [number, number];
    const [j0, j1] = [Math.max(ay, by), Math.min(ay, by)].map((y) => Math.floor((g.north - y) / g.cell)) as [number, number];
    for (let j = Math.max(0, j0 - reach); j <= Math.min(g.h - 1, j1 + reach); j++) for (let i = Math.max(0, i0 - reach); i <= Math.min(g.w - 1, i1 + reach); i++) {
      const [x, y] = [g.west + (i + 0.5) * g.cell, g.north - (j + 0.5) * g.cell];
      const u = clamp(((x - ax) * dx + (y - ay) * dy) / len);
      const d = Math.hypot(x - ax - u * dx, y - ay - u * dy);
      const o = j * g.w + i;
      if (d < track[o]!) track[o] = Math.round(d);
    }
  }
  // Where a track ends at the water, feet, hooves and boats have worn a landing place.
  for (const p of c.tracks) for (const [x, y] of [p[0]!, p.at(-1)!]) {
    const wide = LAND.track.landing;
    if (between(g.shore, g.w, g.h, g.west, g.north, g.cell, x, y) > 2 * wide) continue;
    const [ci, cj, n] = [Math.floor((x - g.west) / g.cell), Math.floor((g.north - y) / g.cell), Math.ceil((1.4 * wide) / g.cell)];
    for (let j = Math.max(0, cj - n); j <= Math.min(g.h - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(g.w - 1, ci + n); i++) {
      const u = Math.hypot(i - ci, j - cj) / (n / 1.4) + 0.7 * (fbm(i * g.cell, j * g.cell, 160, 341) - 0.5);
      track[j * g.w + i] = Math.min(track[j * g.w + i]!, Math.round(TRACK_FAR * clamp((u - 0.35) / 0.65)));
    }
  }
  return { wood, shade, track };
}

function away(line: readonly Pair[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i]!, line[i + 1]!];
    const [dx, dy] = [bx - ax, by - ay];
    const u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    best = Math.min(best, Math.hypot(x - ax - u * dx, y - ay - u * dy));
  }
  return best;
}

/** How far a picture this wide is on the way from close ground to the campaign map's colours, 0 to 1. */
export const towardsMap = (mpu: number): number => smooth(clamp(Math.log(mpu / LAND.tone.from_mpu) / Math.log(LAND.tone.to_mpu / LAND.tone.from_mpu)));
/** Half the width a track is drawn with, in metres. */
export const trackHalf = (mpu: number): number => Math.max(LAND.track.least, LAND.track.half * mpu);
/** A value between two widths of the picture: `[at close, at wide]`, evenly by the zoom. */
const between2 = ([a, b]: readonly number[], mpu: number): number => mix(a!, b!, clamp(Math.log(mpu / LAND.near_mpu) / Math.log(LAND.wide_mpu / LAND.near_mpu)));
/**
 * The light of the campaign views: how much brighter the finished picture is, how much of the clouds' shade is gone, and how much of
 * the dark edge is left. From `wide_mpu` on all of it, so that every campaign view is as bright; from there down to the battle evenly less.
 * The battle by day has part of both too, or its corners sink (`battle`). `night`: the same for a night, which is blue there and not dark: how much brighter, and its tint.
 */
export function brightAt(mpu: number, map: boolean): { lift: number; shade: number; edge: number; night: { lift: number; shade: number; edge: number; tint: [number, number, number] } } {
  const B = LAND.bright;
  const lift = map ? B.lift_map : mix(B.lift[0]!, B.lift[1]!, clamp(Math.log(mpu / LAND.wide_mpu) / Math.log(39 / LAND.wide_mpu)));
  const u = map ? 1 : clamp(Math.log(mpu / LAND.near_mpu) / Math.log(LAND.wide_mpu / LAND.near_mpu));
  return { lift: mix(1, lift, u), shade: mix(B.battle.shade, B.shade, u), edge: mix(B.battle.edge, B.edge, u), night: { lift: mix(1, B.night.lift, u), shade: B.shade * u, edge: mix(1, B.edge, u), tint: B.night.tint.map((v) => mix(1, v, u)) as [number, number, number] } };
}

/** Trees: how large one stands on a picture so wide, and which share of them, so that a wood covers the same land at every width. */
export function treesAt(mpu: number): { size: number; dense: number } {
  const size = Math.max(style.close.tree, LAND.woods.tree * mpu);
  return { size, dense: (style.close.tree / size) ** 2 };
}

type H = (i: number, j?: number) => number;
const TAU = 2 * Math.PI;
const off = (a: number, b: number) => Math.abs(((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
/** How far a camp's bank stands from its middle in the direction `a`, 1 on average. src/web/block-land.ts has the same line in GLSL. */
const edge = (a: number, seed: number, square: boolean) => square ? 0.86 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.86 : 1 + 0.05 * Math.sin(2 * a + seed) + 0.035 * Math.sin(3 * a + 2.3 * seed) + 0.02 * Math.sin(5 * a + seed);

/** Where the tracks leave a camp; a camp no track comes to has two gates of its own. */
function gatesOf(c: Country, x: number, y: number, r: number): number[] {
  const out: number[] = [];
  for (const p of c.tracks) for (const way of [p, [...p].reverse()]) {
    if (Math.hypot(way[0]![0] - x, way[0]![1] - y) > 0.8 * r) continue;
    const at = way.find((q) => Math.hypot(q[0] - x, q[1] - y) > r);
    const a = at && Math.atan2(at[1] - y, at[0] - x);
    if (a !== undefined && out.every((b) => off(a, b) > 0.6)) out.push(a);
  }
  if (!out.length) out.push(0.4);
  if (out.length === 1) out.push(out[0]! + 2.7);
  return out.slice(0, 3);
}

/** One camp: a low bank with stakes, a gate where each track comes in, paths, and tents in rings round their fires. Nobody is in it. */
export function standCamp(out: Camps, now: CountryNow, c: Country, n: Mark, on: Footing, H: H, t: number, mpu: number, marks: readonly Mark[], id: number, night: number): void {
  const full = LAND.camp.half;
  const r = full * n.alpha;
  const square = lookOfSide(n.side).camp === "square";
  const seed = 6 * H(Math.round(n.x), 7);
  const gates = square ? [0, 1, 2, 3].map((i) => (i * Math.PI) / 2) : gatesOf(c, n.x, n.y, full);
  now.camps.push({ x: n.x, y: n.y, r, gates, seed, square });
  const C = LAND.camp;
  const burn = burnAt(marks, n.x, n.y, full);
  // Pieces are measured in shares of the camp; what stands on a wide picture is a little larger, or it is lost.
  const k = (r / 100) * between2(C.pieces, mpu);
  const put = (shape: Part["shape"], x: number, y: number, up: number, [L, high, W]: readonly [number, number, number], colour: string, shade = 1, h = 0, lean?: Part["up"]) => {
    const [X, Y] = [n.x + x * r, n.y + y * r];
    out.parts.push({ shape, x: X, y: Y, z: on.height(X, Y) + up * k, h: -h, ...(lean ? { up: lean } : {}), L: L * k, H: high * k, W: W * k, colour, shade });
  };
  const glows = out.glows.length;
  const wide = C.gate / 2;
  for (let i = 0; i < C.stakes; i++) {
    const a = (i / C.stakes) * TAU;
    const e = edge(a, seed, square);
    if (gates.some((g) => off(a, g) < wide)) continue;
    const [x, y] = [Math.cos(a) * e, Math.sin(a) * e];
    const b = a + 0.02;
    const f = edge(b, seed, square);
    const along = Math.atan2(Math.sin(b) * f - y, Math.cos(b) * f - x);
    if (i % 2 === 0) put("box", x, y, 0.8, [(9.2 * r) / (100 * k), 3.4, 4.6], C.earth, 0.85 + 0.3 * H(i, 3), along);
    const tall = 5.4 + 2.2 * H(i, 2);
    put("stake", x * 1.005, y * 1.005, tall / 2 + 1.2, [1.9, tall, 1.9], C.wood, 0.8 + 0.5 * H(i, 4), 0, [0.16 * Math.cos(a), 0.97, -0.16 * Math.sin(a)]);
  }
  for (const g of gates) {
    // Two posts with a beam over them: the way in reads from far off.
    const e = edge(g, seed, square);
    const post = (s: number): [number, number] => [Math.cos(g + s * wide) * e, Math.sin(g + s * wide) * e];
    for (const s of [-1, 1]) put("box", ...post(s), 6, [4.4, 13, 4.4], C.wood, 1.1, g);
    put("box", Math.cos(g) * e, Math.sin(g) * e, 12.6, [2.6, 2.4, (2 * wide * e * r) / k], C.wood, 1.25, g);
  }
  // Tents: small groups of two short rows, a fire between them, each group turned its own way; clear of the paths and of the middle.
  const camps: (readonly [number, number, number])[] = [];
  for (let i = 0; camps.length < C.groups && i < 1500; i++) {
    const [a, q] = [H(i, 41) * TAU, Math.sqrt(mix(0.11, 0.66, H(i, 42)))];
    const [x, y] = [Math.cos(a) * q, Math.sin(a) * q];
    if (gates.some((g) => off(a, g) < Math.PI / 2 && Math.abs(Math.sin(a - g)) * q < 0.2) || camps.some((o) => Math.hypot(o[0] - x, o[1] - y) < C.apart)) continue;
    camps.push([x, y, square ? 0 : a + (H(i, 47) - 0.5) * 1.1]);
  }
  camps.forEach(([x, y, turn], i) => {
    const [cu, su] = [Math.cos(turn), Math.sin(turn)];
    for (let q = 0; q < 8; q++) {
      const no = i * 9 + q;
      if (!square && H(no, 48) < 0.14) continue;
      const [u, v] = [((q >> 1) - 1.5) * 0.082 + (square ? 0 : (H(no, 49) - 0.5) * 0.022), (q & 1 ? 1 : -1) * (0.072 + (square ? 0 : 0.018 * H(no, 50)))];
      const [tx, ty] = [x + u * cu - v * su, y + u * su + v * cu];
      const s = 0.9 + 0.24 * H(no, 44);
      // The tents catch one after another, all of them by the time the whole fire is there.
      const caught = clamp(2.2 * burn - 1.2 * H(no, 32));
      const charred = clamp(1.5 * caught) * (H(no, 31) < 0.6 ? 1 : 0);
      put("tent", tx, ty, 0.1, [8.4 * s, 5.6 * s, 6.4 * s], C.cloth[no % C.cloth.length]!, (0.86 + 0.26 * H(no, 45)) * (1 - 0.8 * charred), turn + Math.PI / 2 + (square ? 0 : (H(no, 46) - 0.5) * 0.4));
      if (caught <= 0.02 || H(no, 31) >= C.fire.share) continue;
      const [X, Y] = [n.x + tx * r, n.y + ty * r];
      const z = on.height(X, Y) + 3 * k;
      const size = C.fire.size * s * k * (0.35 + 0.65 * caught);
      flames(out, H, t, X, Y, z, size, id * 90 + no, caught);
      out.glows.at(-1)!.alpha *= C.fire.glow;
      // Few columns, or the smoke hides the fire and the men who come out of it.
      if (H(no, 33) < C.fire.smokes) column(out.smoke, H, t, X, Y, z + size, 1.7 * size, 170 * k, id * 90 + no, C.fire.thick * caught);
    }
    if (burn > 0.02) return;
    const [X, Y] = [n.x + x * r, n.y + y * r];
    flames(out, H, t, X, Y, on.height(X, Y) + 0.5 * k, 1.5 * k, id * 90 + i, n.alpha);
    if (i % 5 === 1) column(out.smoke, H, t, X, Y, on.height(X, Y) + 3 * k, 2.6 * k, 46 * k, id * 90 + i, 0.4 * n.alpha);
  });
  // Small fires light nothing by day; at night they are what one sees of a camp.
  // All of a camp are one lamp, for a picture has only six.
  if (burn <= 0.02) {
    out.glows.length = glows;
    if (night > 0.02) out.glows.push({ x: n.x, y: n.y, z: on.height(n.x, n.y) + 4 * k, r: 0.7 * r, id: id * 90, alpha: 0.5 * n.alpha * night });
  }
  // The commander's tent and the pennant: the only places with the side's colour.
  const colours = COLOURS[n.side]!;
  put("box", 0, 0.02, 3, [13, 6, 13], C.cloth[2]!);
  put("tent", 0, 0.02, 6, [15, 8, 17], colours.top, 1.15, Math.PI / 2);
  put("pole", 0.14, 0.05, 13, [1.5, 26, 1.5], C.wood);
  put("box", 0.21, 0.05, 21.5, [13, 8.5, 0.9], colours.top, 1.15);
  put("box", 0.21, 0.05, 21.5, [13, 2.2, 1.1], colours.mark);
}

/** A few houses under thatch along the way, with sheds and a fence or two; no wall round them. */
export function standVillages(out: Camps, now: CountryNow, c: Country, on: Footing, H: H, t: number, mpu: number): void {
  const V = LAND.village;
  c.villages.forEach(([x, y], v) => {
    const r = V.half;
    const seed = 6 * H(v, 81);
    now.villages.push({ x, y, r, seed });
    const k = (r / 100) * between2(V.pieces, mpu);
    const put = (shape: Part["shape"], px: number, py: number, up: number, [L, high, W]: readonly [number, number, number], colour: string, shade: number, h: number) =>
      out.parts.push({ shape, x: px, y: py, z: on.height(px, py) + up * k, h: -h, L: L * k, H: high * k, W: W * k, colour, shade });
    const homes: Pair[] = [];
    for (let i = 0; homes.length < V.houses && i < 400; i++) {
      const [a, q] = [H(i, 82 + v) * TAU, 0.74 * Math.sqrt(H(i, 83 + v))];
      const p: Pair = [Math.cos(a) * q, Math.sin(a) * q * 0.8];
      if (homes.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 0.22)) continue;
      homes.push(p);
      const [X, Y] = [x + p[0] * r, y + p[1] * r];
      const big = homes.length === 1 ? 1.35 : 0.85 + 0.35 * H(i, 84);
      const h = 0.5 + (H(i, 85) - 0.5) * 0.9 + (H(i, 86) < 0.3 ? Math.PI / 2 : 0);
      put("box", X, Y, 3 * big, [15 * big, 7 * big, 10 * big], V.wall, 0.95 + 0.25 * H(i, 87), h);
      put("tent", X, Y, 5 * big, [18 * big, 9 * big, 14 * big], V.roofs[i % V.roofs.length]!, 0.95 + 0.3 * H(i, 88), h);
      if (homes.length % 2) {
        const [sx, sy] = [X + 17 * k * Math.cos(h + 1.9), Y + 17 * k * Math.sin(h + 1.9)];
        put("tent", sx, sy, 0, [7.5, 5.5, 6.5], V.roofs[(i + 1) % V.roofs.length]!, 0.85, h + 1.2);
      }
      if (homes.length % 3 === 1) column(out.smoke, H, t, X, Y, on.height(X, Y) + 16 * k, 2.6 * k, 50 * k, 7000 + 20 * v + homes.length, 0.45);
    }
  });
}
