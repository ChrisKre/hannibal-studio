/**
 * The test pictures of a people on the move, its ring of wagons and the sides of the Caesar series, drawn by the studio itself.
 *
 *   HANNIBAL_ROOT=/tmp/people node scratch/people-and-wagons/stills.ts OUT [SCENE…]
 *
 * No close stage of Gaul is built yet, so the ground comes from the storyboard's (BLOCKS_DIR, the project files). It writes a small
 * project of its own into HANNIBAL_ROOT: example ground, invented scenes, the series' settings. Nothing of it is a scene of an episode.
 * SERIES_FILE and SCENES name another series' settings and other scenes: so Hannibal's pictures were compared before and after.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const REPO = resolve(import.meta.dirname, "..", "..");
const ROOT = process.env.HANNIBAL_ROOT!;
const GROUND = process.env.BLOCKS_DIR ?? "/mnt/project-files/blocks/gaul";
for (const d of ["content/scenes", "content/scripts", "data/map"]) mkdirSync(join(ROOT, d), { recursive: true });
copyFileSync(join(REPO, process.env.SERIES_FILE ?? "series/caesar/data/series.json"), join(ROOT, "data", "series.json"));

/** One of the storyboard's grounds as a built stage. */
function stage(name: string, from: string): void {
  const m = JSON.parse(readFileSync(join(GROUND, `${from}.json`), "utf8")) as { w: number; h: number; cell: number; rivers: { r: number; p: [number, number][] }[] };
  const read = (k: string) => new Float32Array(new Uint8Array(readFileSync(join(GROUND, `${from}.${k}.f32`))).buffer);
  const [z, d, cell] = [read("z"), read("d"), m.cell * 1000];
  const top = Math.max(...Array.from({ length: m.h }, (_, i) => z.subarray(i * m.w, (i + 1) * m.w).reduce((a, b) => Math.max(a, b), 0))) + 1;
  const relief = new Uint8Array(z.length * 4);
  z.forEach((v, i) => {
    const b = Math.sqrt(Math.max(0, v) / top) * 255 + 0.5;
    relief.set([128, Math.floor(b), d[i]! <= 0 ? (cell > 100 ? 0 : 1) : 0, Math.round((b % 1) * 250)], i * 4);
  });
  const [W, N] = [(-m.w * cell) / 2, (m.h * cell) / 2];
  const lines = m.rivers.map((r) => ({ points: r.p.map(([x, y]) => [x * 1000 + W, N - y * 1000]), km2: r.p.map(() => r.r * 6000) }));
  const dir = join(ROOT, "data", "cache", "map", name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "stage.json"), JSON.stringify({ box: { west: W, east: -W, south: -N, north: N, cell }, width: m.w, height: m.h, relief: { flat: 160, top, fine: true }, saddle: null, shots: {}, marks: [], places: [], ...(cell > 100 ? { drawn: { heights: 0.6, lakes: true } } : {}) }));
  writeFileSync(join(dir, "relief.bin"), relief);
  writeFileSync(join(dir, "rivers.json"), JSON.stringify({ km2Min: 100, lines }));
}

/** 40 words a beat at 120 words a minute: 20 seconds. */
const beat = (id: string) => ({ id, text: `${Array(40).fill("wort").join(" ")}.`, see: "…", without_fact: "label" });
writeFileSync(join(ROOT, "content", "scripts", "test.json"), JSON.stringify({ title: "Test", language: "de", beats: ["a", "b", "c"].map(beat) }));
const NAMES: Record<string, { file: object; at: number[] }> = JSON.parse(readFileSync(process.env.SCENES ?? join(import.meta.dirname, "scenes.json"), "utf8"));
const [out, ...only] = process.argv.slice(2);
const wanted = Object.entries(NAMES).filter(([k]) => k !== "about" && (!only.length || only.includes(k)));
for (const s of new Set(wanted.map(([, v]) => (v.file as { stage: string }).stage))) stage(s, s === "map" ? "mid" : s);
const { sceneStills } = await import("../../src/scene/command.ts");
const BASE = { format: 1, script: "test", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" }, moods: [], texts: [], falls: [], flashes: [], arrows: [] };
await Promise.all(wanted.map(async ([name, { file, at }]) => {
  writeFileSync(join(ROOT, "content", "scenes", `${name}.json`), JSON.stringify({ ...BASE, title: name, ...file }));
  const times = process.env.AT ? process.env.AT.split(",").map(Number) : at;
  const dir = join(out!, name);
  mkdirSync(dir, { recursive: true });
  const size = process.env.SMALL ? { w: 1280, h: 720 } : { w: 1920, h: 1080 };
  console.log(name, await sceneStills(ROOT, name, times, size, dir));
}));
