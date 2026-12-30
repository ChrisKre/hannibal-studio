/** What each clip shows: which trials, how long, from where. A key of the camera: second, x, y, width (m), tilt, turn. */
import { elephants, horse, missiles, spear } from "./scenes.ts";
import { type Order } from "./world.ts";
export interface Shot { worlds: [Order[], number][]; labels: string[]; secs: number; from?: number; cam: number[][]; /** Of the second picture, if it looks elsewhere. */ cam2?: number[][] }
export const FILMS: Record<string, { far?: number; px?: number; shots: Shot[] }> = {
  horse: { far: 42, shots: [{ worlds: [[horse(true), 7], [horse(false), 7]], labels: ["The line holds: the horses will not go in", "The line opens: they ride through"], secs: 27, from: 3, cam: [[3, -42, 0, 56, 46, 0.45], [9, -14, 0, 50, 46, 0.45], [13, -5, 0, 40, 44, 0.45], [19, -15, 0, 60, 48, 0.45], [25, -7, 0, 44, 45, 0.45], [30, -12, 0, 56, 47, 0.45]], cam2: [[3, -42, 0, 56, 46, 0.45], [9, -14, 0, 50, 46, 0.45], [13, 2, 0, 44, 44, 0.45], [20, 34, 0, 62, 48, 0.45], [30, 62, 0, 80, 50, 0.45]] }] },
  close: { far: 20, shots: [{ worlds: [[horse(true), 7]], labels: ["Close: the same charge"], secs: 8, from: 9.5, cam: [[9.5, -14, 7, 20, 28, 0.35], [12, -7, 7, 17, 26, 0.35], [17.5, -10, 7, 24, 28, 0.35]] }] },
  missiles: { far: 45, px: 0.8, shots: [
    { worlds: [[missiles("javelin"), 7]], labels: ["Javelins, thrown from about 17 m"], secs: 12, cam: [[0, -20, 0, 40, 40, 0.35], [4, -10, 0, 30, 36, 0.35], [12, -8, 0, 28, 36, 0.35]] },
    { worlds: [[missiles("bow"), 7]], labels: ["Arrows, from about 60 m"], secs: 11, cam: [[0, -52, 0, 34, 34, 0.35], [3, -46, 0, 40, 34, 0.35], [6.5, -8, 0, 32, 36, 0.35], [11, -3, 0, 24, 36, 0.35]] },
    { worlds: [[missiles("sling"), 7]], labels: ["Sling stones, from about 50 m"], secs: 11, cam: [[0, -46, 0, 34, 34, 0.35], [3, -42, 0, 36, 34, 0.35], [6.5, -8, 0, 32, 36, 0.35], [11, -3, 0, 24, 36, 0.35]] }] },
  spear: { far: 24, shots: [{ worlds: [[spear(false), 7], [spear(true), 7]], labels: ["Sword against sword", "Long spear against sword"], secs: 20, from: 5, cam: [[5, 0, 0, 30, 44, 0.3], [12, 0, 0, 23, 40, 0.3], [25, 0, 0, 23, 40, 0.3]] }] },
  elephants: { far: 46, px: 0.75, shots: [{ worlds: [[elephants(2), 8], [elephants(2), 8]], labels: ["Four run on, down the lanes left open for them", "The same moment: two turn back, into their own horse"], secs: 24, from: 1, cam: [[1, 26, 0, 74, 34, -0.95], [8, 18, 4, 58, 36, -0.95], [14, 5, 7, 44, 38, -0.95], [19, -12, 6, 56, 42, -0.95], [25, -22, 0, 74, 44, -0.95]], cam2: [[1, 40, 0, 74, 36, 0.5], [7, 33, 12, 56, 38, 0.5], [10, 34, 33, 50, 38, 0.5], [14, 46, 40, 48, 40, 0.5], [18, 58, 42, 56, 42, 0.5], [25, 74, 46, 84, 46, 0.5]] }] },
};
