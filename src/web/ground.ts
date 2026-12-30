/**
 * A built stage as the pages read it: its files, the layout's units, and the credit line the height data's licence asks for.
 */
export interface Stage {
  box: { west: number; east: number; south: number; north: number; cell: number };
  width: number;
  height: number;
  relief: { flat: number; top: number; /** Its heights are kept finer than whole bytes (#408). */ fine?: boolean };
  saddle: { x: number; y: number; height: number } | null;
  /** Views for the map's stills: centre in stage metres, the picture's width in metres. */
  shots?: Record<string, { x: number; y: number; width: number }>;
  /** How this stage is drawn otherwise than Hannibal's (data/map/STAGE.json `drawn`); `heights` counts everywhere, `open` on close ground, the rest on a campaign map. */
  drawn?: {
    /** How many times larger than they are its rivers count: from which picture on one shows, and how wide. */
    rivers?: number;
    /** How high its land stands, as a share of what Hannibal's campaign map, or his close ground, raises it. */
    heights?: number;
    /** Its lakes lie at their own height, not at the sea's. */
    lakes?: boolean;
    /** Its invented woods: km from one clump to the next, and how high the noise must stand for one (more is less wood). They keep off the rivers. */
    woods?: { size: number; from: number };
    /** Close ground: open country, without the invented woods, round these places (stage metres; `r` about how far). */
    open?: { x: number; y: number; r: number }[];
    /** Close ground: snow lies above this height in metres, thinner on steep slopes, and no tree grows there. */
    snow?: number;
    /** Close ground: trees and thorns along these lines, also where the country is `open` (stage metres; `width` to each side). */
    thickets?: { points: [number, number][]; width: number }[];
  };
  /** Places marked without a source naming them (data/map/STAGE.json `marks`): reckoned or chosen, never firm. */
  marks?: { id: string; label: string; grade: "reckoned" | "chosen"; x: number; y: number }[];
  /** Names of places (data/map/STAGE.json `places`): `certain` rests on a fact that identifies the place, `gazetteer` on the gazetteer alone. */
  places?: { id: string; label: string; grade: "certain" | "gazetteer"; x: number; y: number }[];
}
export interface Rivers {
  km2Min: number;
  lines: { points: [number, number][]; km2: number[] }[];
}
export const UNITS = 720;

/** A built stage's files. `base` is where the server keeps them: `/stages/ID`. */
export async function load(base: string): Promise<{ stage: Stage; relief: Uint8Array; rivers: Rivers }> {
  const [stage, relief, rivers] = await Promise.all([
    fetch(`${base}/stage.json`).then((r) => r.json() as Promise<Stage>),
    fetch(`${base}/relief.bin`).then((r) => r.arrayBuffer()),
    fetch(`${base}/rivers.json`).then((r) => r.json() as Promise<Rivers>),
  ]);
  return { stage, relief: new Uint8Array(relief), rivers };
}

/** Footer the licence asks for wherever the picture is shown. */
export function credit(ctx: CanvasRenderingContext2D, scale: number, more?: string): void {
  const text = "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved";
  ctx.font = `${8.5 * scale}px sans-serif`;
  ctx.fillStyle = "rgba(230, 214, 172, 0.55)";
  ctx.textAlign = "right";
  ctx.fillText(text, ctx.canvas.width - 8 * scale, ctx.canvas.height - 6 * scale);
  // A second notice, for data only some pictures show (place positions from a gazetteer).
  if (more) ctx.fillText(more, ctx.canvas.width - 8 * scale, ctx.canvas.height - 17 * scale);
  ctx.textAlign = "left";
}

