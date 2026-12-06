/**
 * Draws one shot of a stage and sends it out of the browser as a Blob. Used by `npm run map -- stills`; the film will
 * draw its ground with the same functions.
 *
 * Layout is 720 units on the short side. A view is a centre in stage metres and metres per unit.
 */
import { FRESCO, paint, plaster } from "./fresco.ts";

interface Stage {
  box: { west: number; east: number; south: number; north: number; cell: number };
  width: number;
  height: number;
  relief: { flat: number; top: number };
  saddle: { x: number; y: number; height: number } | null;
}
interface Rivers {
  km2Min: number;
  lines: { points: [number, number][]; km2: number[] }[];
}
export interface View {
  x: number;
  y: number;
  /** Metres per layout unit. */
  mpu: number;
}
interface Shot {
  view: (s: Stage) => View;
  /** Owner's notes on top: the derived saddle, the frames of the close shots, lakes, scale. */
  notes?: "full" | "saddle";
}

const UNITS = 720;

/** The shots the owner sees. Close views are framed on the derived saddle, not on any remembered position. */
export const SHOTS: Record<string, Shot> = {
  overview: { view: (s) => whole(s), notes: "full" },
  stage: { view: (s) => whole(s) },
  ascent: { view: (s) => ({ x: s.saddle!.x - 4500, y: s.saddle!.y + 3500, mpu: 26000 / 1280 }) },
  pass: { view: (s) => ({ x: s.saddle!.x, y: s.saddle!.y, mpu: 12000 / 1280 }), notes: "saddle" },
};
const whole = (s: Stage): View => ({ x: (s.box.west + s.box.east) / 2, y: (s.box.south + s.box.north) / 2, mpu: (s.box.north - s.box.south) / UNITS });

async function load(): Promise<{ stage: Stage; relief: Uint8Array; rivers: Rivers }> {
  const [stage, relief, rivers] = await Promise.all([
    fetch("/map/stage.json").then((r) => r.json() as Promise<Stage>),
    fetch("/map/relief.bin").then((r) => r.arrayBuffer()),
    fetch("/map/rivers.json").then((r) => r.json() as Promise<Rivers>),
  ]);
  return { stage, relief: new Uint8Array(relief), rivers };
}

/** The painted stage at its own resolution, one pixel per cell. */
function sheet(stage: Stage, relief: Uint8Array): HTMLCanvasElement {
  const c = document.createElement("canvas");
  [c.width, c.height] = [stage.width, stage.height];
  c.getContext("2d")!.putImageData(paint(relief, stage.width, stage.height, stage.relief.flat, stage.relief.top), 0, 0);
  return c;
}

/** Lakes of the water body mask, as a tint for the owner's overview only. */
function lakes(stage: Stage, relief: Uint8Array): HTMLCanvasElement {
  const c = document.createElement("canvas");
  [c.width, c.height] = [stage.width, stage.height];
  const image = new ImageData(stage.width, stage.height);
  for (let i = 0; i < stage.width * stage.height; i++) if (relief[4 * i + 2]! & 1) image.data.set([170, 40, 140, 255], 4 * i);
  c.getContext("2d")!.putImageData(image, 0, 0);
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

function texture(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = ctx.createPattern(plaster(), "repeat")!;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

/** What the owner needs beside the picture: the derived saddle, the close views, lakes, scale. Never in the film. */
function notes(ctx: CanvasRenderingContext2D, data: { stage: Stage; relief: Uint8Array }, view: View, scale: number, frames: boolean): void {
  const { stage } = data;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const toX = (x: number) => ((x - view.x) / view.mpu + W / scale / 2) * scale;
  const toY = (y: number) => ((view.y - y) / view.mpu + H / scale / 2) * scale;
  ctx.save();
  ctx.globalAlpha = 0.85;
  const cell = stage.box.cell;
  const sx = (view.x - (W / scale / 2) * view.mpu - stage.box.west) / cell;
  const sy = (stage.box.north - (view.y + (H / scale / 2) * view.mpu)) / cell;
  ctx.drawImage(lakes(stage, data.relief), sx, sy, (W / scale) * view.mpu / cell, (H / scale) * view.mpu / cell, 0, 0, W, H);
  ctx.restore();
  ctx.font = `${12 * scale}px sans-serif`;
  ctx.lineWidth = 1.5 * scale;
  const label = (text: string, x: number, y: number) => {
    ctx.strokeStyle = "rgba(255,250,235,0.9)";
    ctx.lineWidth = 3 * scale;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#1a1a1a";
    ctx.fillText(text, x, y);
  };
  for (const [name, shot] of Object.entries(SHOTS)) {
    if (!frames || name === "overview" || name === "stage") continue;
    const v = shot.view(stage);
    const [hw, hh] = [(1280 / 2) * v.mpu, (720 / 2) * v.mpu];
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 1.2 * scale;
    ctx.setLineDash([5 * scale, 4 * scale]);
    ctx.strokeRect(toX(v.x - hw), toY(v.y + hh), (2 * hw * scale) / view.mpu, (2 * hh * scale) / view.mpu);
    ctx.setLineDash([]);
    label(`shot "${name}"`, toX(v.x - hw) + 4 * scale, toY(v.y + hh) - 5 * scale);
  }
  if (stage.saddle) {
    const [x, y] = [toX(stage.saddle.x), toY(stage.saddle.y)];
    ctx.strokeStyle = "#b00000";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(x, y, 5 * scale, 0, 2 * Math.PI);
    ctx.stroke();
    label(`saddle ${Math.round(stage.saddle.height)} m, derived from the heights (search start: Col Clapier in OSM)`, x + 9 * scale, y + 16 * scale);
  }
  const km = view.mpu > 30 ? 10 : 1;
  const bar = ((km * 1000) / view.mpu) * scale;
  const [bx, by] = [24 * scale, H - 40 * scale];
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(bx, by, bar, 4 * scale);
  label(`${km} km`, bx, by - 6 * scale);
  label("magenta: lakes in the water body mask, painted as level ground (the floor beneath is unknown) · grid north is up", bx + bar + 16 * scale, by + 4 * scale);
}

/** Footer the licence asks for wherever the picture is shown. */
function credit(ctx: CanvasRenderingContext2D, scale: number): void {
  const text = "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved";
  ctx.font = `${8.5 * scale}px sans-serif`;
  ctx.fillStyle = "rgba(50,25,17,0.75)";
  ctx.textAlign = "right";
  ctx.fillText(text, ctx.canvas.width - 8 * scale, ctx.canvas.height - 6 * scale);
  ctx.textAlign = "left";
}

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const names = (params.get("shots") ?? Object.keys(SHOTS).join(",")).split(",");
  const [W, H] = [Number(params.get("w") ?? 1920), Number(params.get("h") ?? 1080)];
  const scale = Math.min(W, H) / UNITS;
  const data = await load();
  const ground = sheet(data.stage, data.relief);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [W, H];
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  for (const name of names) {
    const shot = SHOTS[name];
    if (!shot) throw new Error(`no shot "${name}"`);
    const view = shot.view(data.stage);
    draw(ctx, data, ground, view, scale);
    texture(ctx);
    if (shot.notes) notes(ctx, data, view, scale, shot.notes === "full");
    credit(ctx, scale);
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
    await fetch(`/out/${name}.png`, { method: "POST", body: blob });
  }
  await fetch("/done", { method: "POST" });
}

main().catch((e: Error) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
