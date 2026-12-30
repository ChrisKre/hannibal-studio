/**
 * Which finished scenes a change touches. A finished scene keeps a record of what it draws, second by second
 * (data/drawn/SCENE.json): the camera, every man, block and animal, every banner. A change to the shared code that moves any
 * of them no longer fits the record, and `npm test` names the scene and the seconds. They are drawn and looked at again
 * (`npm run scene -- seen SCENE`), and the new record goes into the same pull request.
 * Colours, light, the ground and what the page alone draws are not in it: numbers cannot see those.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { planAt } from "./blocks.ts";
import { type BeatTime, type Scene } from "./model.ts";
import { shownSpans } from "./shown.ts";
import { checkGround } from "./stand-check.ts";

/** What is written down: the scene it was made from, and for each beat a mark per second that is on screen. */
export interface Drawn {
  scene: string;
  beats: Record<string, string>;
}
const LENGTH = 6;
const sha = (s: string, n: number) => createHash("sha256").update(s).digest("hex").slice(0, n);
/** Six digits: far finer than a picture shows, coarser than the last bit of a sum. */
const n6 = (v: number | undefined) => (v === undefined ? "" : String(Number(v.toPrecision(6)) || 0));
export const drawnFile = (root: string, name: string) => join(root, "data", "drawn", `${name}.json`);

/** The seconds that are looked at: each whole second the scene is on screen, with its beat. */
export function secondsOf(s: Scene): { t: number; beat: BeatTime }[] {
  return shownSpans(s).flatMap(([a, b]) => {
    const out: { t: number; beat: BeatTime }[] = [];
    for (let t = Math.ceil(a + 0.25); t < b - 0.25; t++) out.push({ t, beat: s.beats.findLast((q) => q.start <= t) ?? s.beats[0]! });
    return out;
  });
}
/** What one second draws, as one short mark. */
export function markOf(s: Scene, on: Parameters<typeof planAt>[1], t: number): string {
  const p = planAt(s, on, t);
  const v = p.view;
  const lines = [[v.x, v.y, v.mpu].map(n6).join()];
  for (const b of p.blocks) lines.push([b.of, b.side, b.mark, ...[b.x, b.y, b.z, b.h, b.L, b.W, b.H, b.pitch, b.roll, b.fallen, b.act?.shown, b.act?.go, b.act?.war, b.act?.walked, b.act?.tall].map(n6), b.act?.kind].join());
  for (const q of p.portraits) lines.push([q.person, ...[q.x, q.y, q.z, q.side].map(n6)].join());
  for (const l of p.leaders) lines.push([l.of, l.person, l.number, ...[l.x, l.y, l.z, l.side, l.alpha].map(n6)].join());
  return sha(lines.join("\n"), LENGTH);
}
/**
 * The scene as it was written: file, beats and their lengths. When these change, its picture is meant to. Empty lists are left
 * out: every scene has one for each effect of the collection, so a new effect would change every record.
 */
const writtenOf = (s: Scene) => sha(JSON.stringify([Object.fromEntries(Object.entries(s.file).filter(([, v]) => !Array.isArray(v) || v.length)), s.beats]), 16);

export function drawnNow(root: string, s: Scene): Drawn {
  const { on } = checkGround(root, s.file.stage);
  const beats: Record<string, string> = {};
  for (const { t, beat } of secondsOf(s)) beats[beat.id] = `${beats[beat.id] ? `${beats[beat.id]} ` : ""}${markOf(s, on, t)}`;
  return { scene: writtenOf(s), beats };
}
export const readDrawn = (root: string, name: string): Drawn | null => (existsSync(drawnFile(root, name)) ? (JSON.parse(readFileSync(drawnFile(root, name), "utf8")) as Drawn) : null);
export function writeDrawn(root: string, name: string, d: Drawn): void {
  mkdirSync(join(root, "data", "drawn"), { recursive: true });
  writeFileSync(drawnFile(root, name), `${JSON.stringify(d, null, 2)}\n`);
}

/** The spans, in whole seconds, in which the scene draws something else than its record says. */
export function changedSpans(s: Scene, was: Drawn, now: Drawn): [number, number][] {
  const nth = new Map<string, number>();
  const out: [number, number][] = [];
  for (const { t, beat } of secondsOf(s)) {
    const i = nth.get(beat.id) ?? 0;
    nth.set(beat.id, i + 1);
    if (was.beats[beat.id]?.split(" ")[i] === now.beats[beat.id]!.split(" ")[i]) continue;
    const last = out.at(-1);
    if (last && t - last[1] <= 1) last[1] = t;
    else out.push([t, t]);
  }
  return out;
}
/** What the record says of a scene: nothing is written, the scene itself was changed since, or the code draws it differently now. */
export function drawnState(root: string, name: string, s: Scene): { state: "none" | "same" | "rewritten" | "changed"; spans: [number, number][]; now: Drawn | null } {
  const was = readDrawn(root, name);
  if (!was) return { state: "none", spans: [], now: null };
  const now = drawnNow(root, s);
  const spans = changedSpans(s, was, now);
  return { state: was.scene !== now.scene ? "rewritten" : spans.length ? "changed" : "same", spans, now };
}
export const spansText = (spans: readonly [number, number][]) => spans.map(([a, b]) => (a === b ? `${a} s` : `${a}–${b} s`)).join(", ");
/** The seconds to look at: the beginning, middle and end of each span, and one more for every ten seconds of a long one. */
export const looksAt = (spans: readonly [number, number][]): number[] => [...new Set(spans.flatMap(([a, b]) => {
  const n = Math.max(2, Math.ceil((b - a) / 10));
  return Array.from({ length: n + 1 }, (_, i) => Math.round(a + ((b - a) * i) / n));
}))];
