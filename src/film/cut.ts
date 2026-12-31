/**
 * The cut of a film and its chunks, from the scene files alone (#15, #332). Pure TypeScript, no browser and no Node.
 *
 * A script told on several stages has a scene per stage (docs/features/scenes/formats.md, `on_screen`): a scene with spans is on screen
 * in them, a scene without spans fills the rest. Frame `i` shows second `i / fps` of the script's clock, in the scene on
 * screen then.
 *
 * The film is rendered in **chunks**: runs of frames of one scene, cut at every change of scene and at every multiple of
 * `chunk` frames on the film's own frame grid. The chunks follow from the scenes and the frame rate, never from the
 * number of workers, so one worker and eight give the same chunks, the same encoded bytes for each, and the same file.
 */

import type { Spot } from "../scene/model.ts";

/** One scene of a script, as the cut needs it: its id, the spans it is on screen (seconds; null: whenever no other is), its length. */
export interface CutScene {
  id: string;
  spans: [number, number][] | null;
  seconds: number;
}
/** A run of the film shown in one scene: seconds `from` to `to`. */
export interface Shot {
  scene: string;
  from: number;
  to: number;
  /** It opens on its spot over the shot before (`opens` of its `on_screen` span). */
  opens?: Opening;
}
/** Two scenes in one picture: `over` goes on below for `seconds` from second `at`, while the next one grows out of its spot. */
export interface Opening {
  under: string;
  at: number;
  seconds: number;
  on: [number, number];
  over?: [number, number];
}
/** A run of frames rendered and encoded on its own: frames `first` to `first + count - 1` of the film. */
export interface Chunk {
  index: number;
  scene: string;
  first: number;
  count: number;
  opens?: Opening;
}

const EPS = 1e-6;
/** Spans are rounded to thousandths of a second and a scene's length is not: a gap this small is none, the shot before it goes on. */
const ROUNDED = 1.5e-3;

/** The shots of a script in film order. Refuses overlapping spans, two scenes that would both fill, and a gap no scene fills. */
export function cutOf(scenes: CutScene[]): { shots: Shot[]; seconds: number } {
  if (!scenes.length) throw new Error("no scene to cut");
  const seconds = Math.max(...scenes.map((s) => s.seconds));
  const fillers = scenes.filter((s) => !s.spans);
  if (fillers.length > 1) throw new Error(`${fillers.map((s) => s.id).join(" and ")} have no on_screen spans: only one scene of a script may fill the rest`);
  const spans = scenes
    .flatMap((s) => (s.spans ?? []).map(([a, b]) => ({ scene: s.id, from: Math.max(0, a), to: Math.min(seconds, b) })))
    .filter((x) => x.to > x.from + EPS)
    .sort((x, y) => x.from - y.from);
  const shots: Shot[] = [];
  let at = 0;
  const fill = (to: number) => {
    if (to <= at + EPS) return;
    const last = shots[shots.length - 1];
    if (last && to <= at + ROUNDED) return void (at = last.to = to);
    if (!fillers[0]) throw new Error(`no scene is on screen from ${at.toFixed(2)} s to ${to.toFixed(2)} s: give one scene no on_screen, or close the gap`);
    shots.push({ scene: fillers[0].id, from: at, to });
  };
  for (const x of spans) {
    if (x.from < at - EPS) throw new Error(`${x.scene} at ${x.from.toFixed(2)} s overlaps ${shots[shots.length - 1]!.scene} (until ${at.toFixed(2)} s)`);
    fill(x.from);
    shots.push(x);
    at = x.to;
  }
  fill(seconds);
  // Neighbours in the same scene are one shot.
  const merged: Shot[] = [];
  for (const s of shots) {
    const last = merged[merged.length - 1];
    if (last && last.scene === s.scene && Math.abs(last.to - s.from) < EPS) last.to = s.to;
    else merged.push({ ...s });
  }
  return { shots: merged, seconds };
}

/** Marks the shots that open on their spot. `spots`: scene, second its span begins, and what its file says. Refuses a spot over nothing. */
export function withSpots(shots: Shot[], spots: readonly { scene: string; at: number; spot: Spot }[]): Shot[] {
  for (const { scene, at, spot } of spots) {
    const i = shots.findIndex((s) => s.scene === scene && Math.abs(s.from - at) < ROUNDED);
    if (i < 1) throw new Error(`${scene} opens on its spot at ${at.toFixed(2)} s, but no other scene is on screen just before it`);
    if (shots[i]!.to - at < spot.seconds) throw new Error(`${scene} is not on screen long enough to open for ${spot.seconds} s`);
    shots[i]!.opens = { under: shots[i - 1]!.scene, at: shots[i]!.from, ...spot };
  }
  return shots;
}

/** The number of frames of a film this long: every frame whose second lies before the end. */
export const frameCount = (seconds: number, fps: number) => Math.ceil(seconds * fps - EPS);

/** The scene frame `i` shows: the shot its second falls in (a shot holds its start, not its end). */
export function sceneAt(shots: Shot[], i: number, fps: number): string {
  const t = i / fps;
  for (const s of shots) if (t < s.to - EPS) return s.scene;
  return shots[shots.length - 1]!.scene;
}

/**
 * The chunks of frames `from` to `to - 1` (the whole film unless said): cut where the scene changes and at every
 * multiple of `chunk` frames counted from the film's first frame, so a part of the film has the same chunk borders as
 * the whole.
 */
export function chunksOf(shots: Shot[], fps: number, chunk: number, from = 0, to = frameCount(shots[shots.length - 1]!.to, fps)): Chunk[] {
  if (!(chunk >= 1) || !Number.isInteger(chunk)) throw new Error("a chunk is a whole number of frames, at least 1");
  if (!(to > from)) throw new Error("no frames to render");
  const out: Chunk[] = [];
  for (let i = from; i < to; i++) {
    const scene = sceneAt(shots, i, fps);
    const opens = shots.find((s) => s.opens && s.scene === scene && i / fps >= s.from - EPS && i / fps < s.from + s.opens.seconds - EPS)?.opens;
    const last = out[out.length - 1];
    if (last && last.scene === scene && last.opens === opens && i % chunk !== 0) last.count++;
    else out.push({ index: out.length, scene, first: i, count: 1, ...(opens ? { opens } : {}) });
  }
  return out;
}
