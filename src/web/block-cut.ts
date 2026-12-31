/**
 * The land cut open (src/kits/cuts/): a picture of the map is taken apart along a line from west to east, and in the gap stands the
 * ground from the side. The renderer draws that side view of the same scene with a level camera (`BlockRenderer.side`); here is
 * where it lies, the earth of the cut face, and how the halves are laid round it. Widths and places along the line are those of
 * the map; heights stand as many times too high as the map draws them, and the caption says so.
 */
import type { CutNow } from "../kits/cuts/index.ts";

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
/** Layout units: earth under the lowest ground, room over the highest for men and sky, the least and the widest gap. */
const [EARTH, AIR, LEAST, MOST] = [58, 104, 235, 380];
const ease = (v: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** The gap and the lowest ground along the line, the same for all the pictures in which a cut shows. */
export interface Room {
  /** Pixels. */
  gap: number;
  base: number;
}
/** `views`: what the camera shows along the line while it is open. `height`: the ground as it is drawn. */
export function roomFor(now: CutNow, views: readonly { x: number; mpu: number }[], height: (x: number, y: number) => number, w: number, h: number, u: number): Room {
  let [low, high, need] = [Infinity, -Infinity, 0];
  for (const v of views) {
    const half = ((w / u) * v.mpu) / 2;
    for (let i = 0; i <= 200; i++) {
      const z = height(v.x + half * (i / 100 - 1), now.y);
      [low, high] = [Math.min(low, z), Math.max(high, z)];
    }
  }
  for (const v of views) need = Math.max(need, (high - low) / v.mpu + EARTH + AIR);
  return { gap: now.gap ? now.gap * h : Math.min(MOST, Math.max(LEAST, need)) * u, base: low };
}

/** Where the side view lies on a picture: a strip as wide as the picture, `tall` rows from the row `top` on. */
export interface Side {
  top: number;
  tall: number;
  /** Metres a pixel, and the height of the ground at the strip's lower edge. */
  mpp: number;
  low: number;
  /** The line over the map's own ground, from left to right, and the ground beneath it from the side; picture pixels. */
  edge: Point[];
  profile: Point[];
}
export function sideOf(now: CutNow, room: Room, view: { x: number; mpu: number }, px: (p: Point) => Point, height: (x: number, y: number) => number, w: number, h: number, u: number): Side {
  const mpp = view.mpu / u;
  const n = 240;
  const xs = Array.from({ length: n + 1 }, (_, i) => view.x + (i / n - 0.5) * w * mpp);
  const edge = xs.map((x) => px([x, now.y]));
  const [hi, lo] = [Math.min(...edge.map((p) => p[1])), Math.max(...edge.map((p) => p[1]))];
  // The strip lies on whole pixels; what is left over goes into its camera, so that nothing trembles when the map's own camera moves.
  const foot = (hi + lo) / 2 + room.gap / 2;
  const bottom = Math.ceil(foot);
  const low = room.base - (EARTH * u + bottom - foot) * mpp;
  const top = Math.max(bottom - h, Math.floor(hi - room.gap / 2) - 2);
  return { top, tall: bottom - top, mpp, low, edge, profile: xs.map((x, i) => [(i / n) * w, bottom - (height(x, now.y) - low) / mpp]) };
}

/** How far the halves have slid: what lies at a place of the whole map is this many pixels lower now. */
export const slid = (now: CutNow, room: Room, y: number) => ((y >= now.y ? -1 : 1) * room.gap * now.open) / 2;

const along = (ctx: Ctx, line: readonly Point[]) => line.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));

/** The line as it runs over the whole land, before it opens and after it has closed. */
export function drawLine(ctx: Ctx, now: CutNow, edge: readonly Point[], u: number): void {
  const part = edge.slice(0, 1 + Math.ceil(now.run * (edge.length - 1)));
  if (part.length < 2) return;
  ctx.save();
  ctx.globalAlpha = now.line;
  ctx.lineJoin = "round";
  for (const [wide, colour] of [[5, "rgba(12, 9, 10, 0.5)"], [2, "#f6dfa6"]] as const) {
    ctx.beginPath();
    along(ctx, part);
    [ctx.lineWidth, ctx.strokeStyle] = [wide * u, colour];
    ctx.stroke();
  }
  ctx.restore();
}

/** Lays the halves of `map` apart on `ctx` and between them `strip`, the side view, with the earth under it. `night`: how dark it is, 0 to 1. */
export function drawCut(ctx: Ctx, map: HTMLCanvasElement, strip: CanvasImageSource, now: CutNow, room: Room, s: Side, night: number, u: number): void {
  const { width: w, height: h } = ctx.canvas;
  const foot = Math.max(...s.edge.map((p) => p[1])) + room.gap / 2 + 4;
  ctx.save();
  ctx.drawImage(strip, 0, s.top, w, s.tall);
  ctx.save();
  ctx.beginPath();
  along(ctx, s.profile);
  ctx.lineTo(w, foot);
  ctx.lineTo(0, foot);
  ctx.closePath();
  const high = Math.min(...s.profile.map((p) => p[1]));
  const g = ctx.createLinearGradient(0, high, 0, foot);
  g.addColorStop(0, "#5a4128");
  g.addColorStop(1, "#1d130c");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // Layers that follow the ground: a picture of earth, not geology.
  for (let l = 1; l * 11.5 * u < foot - high; l++) {
    ctx.beginPath();
    along(ctx, s.profile.map(([x, y]) => [x, y + l * 11.4 * u * (1 + 0.05 * l) + 4 * u * Math.sin(x / (90 * u) + l * 2.1) * Math.min(1, l / 3)]));
    ctx.strokeStyle = l % 3 ? "rgba(20, 12, 7, 0.34)" : "rgba(196, 150, 92, 0.2)";
    ctx.lineWidth = (l % 3 ? 1.5 : 2.4) * u;
    ctx.stroke();
  }
  ctx.fillStyle = `rgba(6, 7, 14, ${0.62 * night})`;
  ctx.fillRect(0, high, w, foot - high);
  ctx.restore();
  ctx.beginPath();
  along(ctx, s.profile);
  ctx.strokeStyle = "rgba(240, 214, 150, 0.9)";
  ctx.lineWidth = 1.8 * u;
  ctx.stroke();

  const half = (room.gap * now.open) / 2;
  for (const [far, shift] of [[-h, -half], [2 * h, half]] as const) {
    ctx.save();
    ctx.translate(0, shift);
    ctx.beginPath();
    along(ctx, s.edge);
    ctx.lineTo(w + 40 * u, s.edge.at(-1)![1]);
    ctx.lineTo(w + 40 * u, far);
    ctx.lineTo(-40 * u, far);
    ctx.lineTo(-40 * u, s.edge[0]![1]);
    ctx.closePath();
    ctx.shadowColor = `rgba(0, 0, 0, ${0.85 * Math.min(1, 3 * now.open)})`;
    ctx.shadowBlur = 22 * u;
    ctx.fillStyle = "#0a0a0c";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.save();
    ctx.clip();
    ctx.drawImage(map, 0, 0);
    ctx.restore();
    ctx.restore();
  }
  for (const side of [-1, 1]) drawLine(ctx, { ...now, run: 1, line: 0.8 }, s.edge.map(([x, y]) => [x, y + side * half]), 0.8 * u);
  ctx.restore();
}

/** Names over the ground in the gap; they come when it is nearly open. */
export function drawNames(ctx: Ctx, now: CutNow, s: Side, view: { x: number }, height: (x: number, y: number) => number, u: number, ink: string): void {
  const up = ease(now.open, 0.75, 1);
  if (up < 0.01) return;
  ctx.save();
  ctx.font = `700 ${15 * u}px Cinzel`;
  (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${0.9 * u}px`;
  [ctx.textAlign, ctx.textBaseline, ctx.lineJoin, ctx.lineWidth] = ["center", "middle", "round", 3.9 * u];
  for (const { text, at, alpha } of now.names) {
    if (alpha < 0.01) continue;
    ctx.globalAlpha = up * alpha;
    const x = ctx.canvas.width / 2 + (at[0] - view.x) / s.mpp;
    const y = s.top + s.tall - (height(at[0], now.y) - s.low) / s.mpp - 60 * u;
    ctx.strokeStyle = "rgba(10, 8, 10, 0.82)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = ink;
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

/** What the picture says while the land is open: how many times too high it draws the heights. Null where they are true. */
export function heightsSaid(raise: number): string | null {
  const n = Math.round(raise * 10) / 10;
  const word = ({ 2: "doppelt", 3: "dreifach", 4: "vierfach", 5: "fünffach" } as Record<number, string>)[n] ?? `${String(n).replace(".", ",")}-fach`;
  return n === 1 ? null : `Höhe ${word} gezeichnet`;
}
