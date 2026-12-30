/**
 * Cloth and parchment that move in the wind (#773): a flat sheet with its words, laid over a wave column by column, with
 * the light on its folds. Wind blows from west to east. All of it follows from the seconds and a seed alone.
 * Lengths are layout units unless a name says pixels.
 */
import { type Ctx } from "./look.ts";

const TURN = 2 * Math.PI;
export const ease = (v: number) => ((v = Math.min(1, Math.max(0, v))), v * v * (3 - 2 * v));
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** The slow swell of the wind, 0 to 1. */
const gust = (t: number, seed: number) => 0.5 + 0.3 * Math.sin((TURN * t) / 4.1 + seed) + 0.2 * Math.sin((TURN * t) / 2.7 + 2.1 * seed);

/** How a sheet hangs in the wind: how far it lies above or below its middle at `x`, and how steep it is there. */
export interface Wave {
  /** Height of the wave at the held end and at the free one, and its length. */
  held: number;
  free: number;
  long: number;
  /** Seconds a wave needs to pass. */
  pass: number;
  /** A still bend of the whole sheet: height, over its width. */
  bend: number;
}
export type Hang = (x: number) => number;
/** `from` and `to`: where the sheet is held and where it is free. */
export function hang(w: Wave, from: number, to: number, t: number, seed: number, more = 0): Hang {
  const s0 = seed % 7;
  const blow = 0.55 + 0.75 * gust(t, s0);
  return (x) => {
    const s = clamp((x - from) / (to - from || 1), -0.2, 1.3);
    const a = (w.held + (w.free - w.held) * Math.abs(s) ** 1.3) * blow + more * (0.25 + 0.75 * s);
    // It runs with the wind, from west to east, whichever end is held.
    const p = TURN * (x / w.long - t / w.pass) + s0;
    return a * (0.72 * Math.sin(p) + 0.28 * Math.sin(2.3 * p + 1.3)) + w.bend * Math.sin(Math.PI * (1.7 * s - 0.35));
  };
}

const canvases = new Map<string, HTMLCanvasElement>();
/** A canvas painted once for a key. */
export function once(key: string, w: number, h: number, paint: (x: Ctx) => void): HTMLCanvasElement {
  let c = canvases.get(key);
  if (c) return c;
  c = blank(w, h);
  paint(c.getContext("2d")!);
  if (canvases.size > 120) canvases.clear();
  canvases.set(key, c);
  return c;
}
export function blank(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  [c.width, c.height] = [Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))];
  return c;
}

/** Lays a flat sheet (its picture in pixels, `u` to a unit) over the wave, its left edge at `x`, its top at `y`; only what lies between `a` and `b`. */
export function drape(to: Ctx, sheet: HTMLCanvasElement, x: number, y: number, on: Hang, u: number, a = -1e9, b = 1e9): void {
  const step = 2;
  const x0 = Math.round(x * u);
  for (let i = 0; i < sheet.width; i += step) {
    const at = (x0 + i) / u;
    if (at < a || at > b) continue;
    const w = Math.min(step, sheet.width - i);
    to.drawImage(sheet, i, 0, w, sheet.height, x0 + i, (y + on(at)) * u, w, sheet.height);
  }
}
/** Light and shade of the folds on everything `to` holds between `a` and `b`: bright where it turns to the sun in the west. */
export function light(to: Ctx, on: Hang, a: number, b: number, u: number, depth: number): void {
  if (b - a < 1) return;
  const g = to.createLinearGradient(a * u, 0, b * u, 0);
  const n = Math.min(90, Math.ceil((b - a) / 7));
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const v = clamp(-(on(x + 2) - on(x - 2)) * depth, -1, 1);
    g.addColorStop(i / n, v > 0 ? `rgba(255, 238, 196, ${0.42 * v})` : `rgba(38, 18, 6, ${-0.62 * v})`);
  }
  to.save();
  to.globalCompositeOperation = "source-atop";
  to.fillStyle = g;
  to.fillRect(a * u, 0, (b - a) * u, to.canvas.height);
  to.restore();
}
/** Takes away what the wind has already carried off, from the west; `k` from 0 to 1. */
export function blown(to: Ctx, a: number, b: number, u: number, k: number): void {
  if (k <= 0) return;
  const soft = 0.45 * (b - a) + 40;
  const x = a - soft + (b - a + soft) * k;
  const g = to.createLinearGradient(x * u, 0, (x + soft) * u, 0);
  g.addColorStop(0, "rgba(0, 0, 0, 1)");
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  to.save();
  to.globalCompositeOperation = "destination-out";
  to.fillStyle = g;
  to.fillRect(0, 0, to.canvas.width, to.canvas.height);
  to.restore();
}
