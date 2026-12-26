/**
 * The ground of a stage as the stills and the scenes draw it: the painted relief sheet, rivers, plaster, the credit line.
 * Moved out of still.ts unchanged, so that the scene page can use it without running the stills.
 */
import { FRESCO, paint, plaster } from "./fresco.ts";

export interface Stage {
  box: { west: number; east: number; south: number; north: number; cell: number };
  width: number;
  height: number;
  relief: { flat: number; top: number };
  saddle: { x: number; y: number; height: number } | null;
  /** Views for the map's stills: centre in stage metres, the picture's width in metres. */
  shots?: Record<string, { x: number; y: number; width: number }>;
  /** Places marked without a source naming them (data/map/STAGE.json `marks`): reckoned or chosen, never firm. */
  marks?: { id: string; label: string; grade: "reckoned" | "chosen"; x: number; y: number }[];
  /** Names of places (data/map/STAGE.json `places`): `certain` rests on a fact that identifies the place, `gazetteer` on the gazetteer alone. */
  places?: { id: string; label: string; grade: "certain" | "gazetteer"; x: number; y: number }[];
}
export interface Rivers {
  km2Min: number;
  lines: { points: [number, number][]; km2: number[] }[];
}
export interface View {
  x: number;
  y: number;
  /** Metres per layout unit. */
  mpu: number;
}
export const UNITS = 720;

/** A built stage's files. `base` is where the server keeps them: `/map` for a page of one stage, `/stages/ID` where one
 * server shows scenes on several stages (the editor). */
export async function load(base = "/map"): Promise<{ stage: Stage; relief: Uint8Array; rivers: Rivers }> {
  const [stage, relief, rivers] = await Promise.all([
    fetch(`${base}/stage.json`).then((r) => r.json() as Promise<Stage>),
    fetch(`${base}/relief.bin`).then((r) => r.arrayBuffer()),
    fetch(`${base}/rivers.json`).then((r) => r.json() as Promise<Rivers>),
  ]);
  return { stage, relief: new Uint8Array(relief), rivers };
}

/** The painted stage at its own resolution, one pixel per cell. */
export function sheet(stage: Stage, relief: Uint8Array): HTMLCanvasElement {
  const c = document.createElement("canvas");
  [c.width, c.height] = [stage.width, stage.height];
  c.getContext("2d")!.putImageData(paint(relief, stage.width, stage.height, stage.relief.flat, stage.relief.top), 0, 0);
  return c;
}

/** River width in layout units: thin at the threshold, growing with the logarithm of the land above. */
export const riverWidth = (km2: number, min: number, mpu: number) => (0.45 + 0.42 * Math.log2(Math.max(1, km2 / min))) * Math.min(2.2, Math.max(1, Math.sqrt(70 / mpu)));

export function draw(ctx: CanvasRenderingContext2D, data: { stage: Stage; rivers: Rivers }, ground: HTMLCanvasElement, view: View, scale: number): void {
  const { stage, rivers } = data;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const unitsW = W / scale;
  const unitsH = H / scale;
  const toX = (x: number) => ((x - view.x) / view.mpu + unitsW / 2) * scale;
  const toY = (y: number) => ((view.y - y) / view.mpu + unitsH / 2) * scale;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = FRESCO.outside;
  ctx.fillRect(0, 0, W, H);
  // The ground: the part of the sheet in view, scaled to the picture.
  const cell = stage.box.cell;
  const sx = (view.x - (unitsW / 2) * view.mpu - stage.box.west) / cell;
  const sy = (stage.box.north - (view.y + (unitsH / 2) * view.mpu)) / cell;
  const sw = (unitsW * view.mpu) / cell;
  const sh = (unitsH * view.mpu) / cell;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(ground, sx, sy, sw, sh, 0, 0, W, H);
  // Rivers.
  ctx.strokeStyle = FRESCO.river;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const l of rivers.lines) {
    for (let i = 0; i + 1 < l.points.length; i++) {
      const [a, b] = [l.points[i]!, l.points[i + 1]!];
      ctx.lineWidth = riverWidth((l.km2[i]! + l.km2[i + 1]!) / 2, rivers.km2Min, view.mpu) * scale;
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]));
      ctx.lineTo(toX(b[0]), toY(b[1]));
      ctx.stroke();
    }
  }
}

export function texture(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = ctx.createPattern(plaster(), "repeat")!;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

/** Footer the licence asks for wherever the picture is shown. */
export function credit(ctx: CanvasRenderingContext2D, scale: number, more?: string, ink = "rgba(50,25,17,0.75)"): void {
  const text = "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved";
  ctx.font = `${8.5 * scale}px sans-serif`;
  ctx.fillStyle = ink;
  ctx.textAlign = "right";
  ctx.fillText(text, ctx.canvas.width - 8 * scale, ctx.canvas.height - 6 * scale);
  // A second notice, for data only some pictures show (place positions from a gazetteer).
  if (more) ctx.fillText(more, ctx.canvas.width - 8 * scale, ctx.canvas.height - 17 * scale);
  ctx.textAlign = "left";
}

