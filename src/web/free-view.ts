/**
 * The free view of the editor (#384, #385): what a turn of the wheel does to it. Pure, for the page and the tests.
 * A view is the picture's centre in stage metres and its metres per layout unit; the picture is 1280 × 720 units.
 */
import type { View } from "../scene/model.ts";
import { UNITS } from "./ground.ts";

interface Box {
  west: number;
  east: number;
  south: number;
  north: number;
  cell: number;
}

const WIDE = (UNITS * 16) / 9;
/** Closer than this many units a cell, the ground shows only its own blur. */
const UNITS_PER_CELL = 20;
/** One notch of a mouse wheel (100 pixels) changes the width by about 8 %. */
const PER_PIXEL = 0.0008;

/** From the closest picture the stage's cells keep readable, out to the whole stage, in metres a unit. */
export const zoomLimits = (box: Box): [number, number] => [box.cell / UNITS_PER_CELL, Math.max((box.east - box.west) / WIDE, (box.north - box.south) / UNITS)];

/**
 * The view after a turn of the wheel, the point under the pointer (ux, uy units right of and below the centre) kept in
 * place. A view outside the limits, as a scene camera may be, never jumps to them: it can only come nearer to them.
 */
export function zoomed(v: View, box: Box, deltaY: number, deltaMode: number, ux: number, uy: number): View {
  const pixels = deltaY * (deltaMode === 1 ? 33 : deltaMode === 2 ? 400 : 1);
  const [near, far] = zoomLimits(box);
  const mpu = Math.min(Math.max(far, v.mpu), Math.max(Math.min(near, v.mpu), v.mpu * Math.exp(pixels * PER_PIXEL)));
  return { ...v, x: v.x + ux * (v.mpu - mpu), y: v.y - uy * (v.mpu - mpu), mpu };
}
