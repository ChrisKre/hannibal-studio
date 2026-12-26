/**
 * Draws the shots of a stage and sends them out of the browser as Blobs: `npm run map -- stills`. A shot is the stage as
 * a scene would show it, without troops, and over it what the owner checks: the stage's marks and names with how sure
 * they are, and the derived saddle. Query: stage=ID, shots=a,b, light=day|evening|golden, realms=YEAR.
 */
import { momentOf, type SceneFile, type Script } from "../scene/model.ts";
import type { BlockView } from "./block-view.ts";
import { drawFrame } from "./frame.ts";
import { credit, type Stage, UNITS } from "./ground.ts";
import { loadSceneFile, lookOf } from "./scene-load.ts";

type Ctx = CanvasRenderingContext2D;
type Shot = { x: number; y: number; width: number };

/** A stage names its own shots (data/map/STAGE.json); the Alps stage's are framed on the saddle derived from the heights. */
function shotsOf(s: Stage): Record<string, Shot> {
  if (s.shots) return s.shots;
  const whole = { x: (s.box.west + s.box.east) / 2, y: (s.box.south + s.box.north) / 2, width: ((s.box.north - s.box.south) * 16) / 9 };
  return { stage: whole, ...(s.saddle ? { ascent: { x: s.saddle.x - 4500, y: s.saddle.y + 3500, width: 26000 }, pass: { x: s.saddle.x, y: s.saddle.y, width: 12000 } } : {}) };
}

/** The shot as a scene of one quiet second. */
function sceneOf(stage: string, name: string, v: Shot, year: number | null): { file: SceneFile; script: Script } {
  const file: SceneFile = {
    format: 1,
    title: `Map still ${name}`,
    script: "still",
    stage,
    timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a still of the map" },
    time: [{ at: "still", light: "evening", hour: "keine", assume: "A map still shows no hour; evening is the look's own light." }],
    camera: [{ at: "still", look: [v.x, v.y], width_km: v.width / 1000 }],
    groups: [],
    texts: [],
    realms: year === null ? [] : [{ at: "still", seconds: 0, year }],
  };
  return { file, script: { title: file.title, beats: [{ id: "still", text: name, see: "the map" }] } };
}

const halo = "rgba(8, 8, 13, 0.75)";
function words(ctx: Ctx, text: string, x: number, y: number, size: number, u: number, colour = "#fbf6e8"): void {
  ctx.font = `500 ${size * u}px "Alegreya Sans"`;
  ctx.lineJoin = "round";
  ctx.lineWidth = 4 * u;
  ctx.strokeStyle = halo;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

/** A ring on the ground: dashed where the place is reckoned or chosen, filled where a fact identifies it. */
function ring(ctx: Ctx, x: number, y: number, r: number, u: number, how: "dashed" | "open" | "filled", colour = "#fbf6e8"): void {
  ctx.save();
  if (how === "dashed") ctx.setLineDash([5 * u, 4 * u]);
  for (const [w, c] of [[4, halo], [1.8, colour]] as const) {
    ctx.lineWidth = w * u;
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r * u, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = colour;
  if (how === "filled") ctx.fill();
  ctx.restore();
}

/** What the owner checks beside the picture; never in the film. True where a name rests on the gazetteer. */
function notes(ctx: Ctx, stage: Stage, blocks: BlockView, u: number): boolean {
  const { width: w, height: h } = ctx.canvas;
  const at = (p: { x: number; y: number }): [number, number] | null => {
    const [x, y] = blocks.px([p.x, p.y]);
    return x >= 0 && y >= 0 && x <= w && y <= h ? [x, y] : null;
  };
  // The names: filled where a fact identifies the place, open where only the gazetteer does. The campaign map's cities carry theirs.
  const places = (stage.places ?? []).flatMap((k) => (at(k) ? [{ ...k, at: at(k)! }] : []));
  for (const k of places) {
    ring(ctx, ...k.at, 4, u, k.grade === "certain" ? "filled" : "open");
    if (!blocks.map) words(ctx, k.label, k.at[0] + 9 * u, k.at[1] + 5 * u, 15, u);
  }
  for (const k of stage.marks ?? []) {
    const p = at(k);
    if (!p) continue;
    ring(ctx, ...p, 11, u, "dashed");
    words(ctx, k.label, p[0] + 16 * u, p[1] + 4 * u, 14, u);
  }
  const saddle = stage.saddle && at(stage.saddle);
  if (saddle) {
    ring(ctx, ...saddle, 6, u, "open", "#ff9d7a");
    words(ctx, `Sattel ${Math.round(stage.saddle!.height)} m, aus den Höhen abgeleitet`, saddle[0] + 11 * u, saddle[1] + 5 * u, 14, u, "#ff9d7a");
  }
  const gazetteer = places.some((k) => k.grade === "gazetteer");
  if (gazetteer) words(ctx, "○ Lage nach dem Ortsverzeichnis Pleiades, noch kein Faktum der Werkstatt · ● durch ein Faktum belegt", 24 * u, 28 * u, 14, u);
  return places.length > 0;
}

async function main(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const id = q.get("stage")!;
  const look = lookOf(q);
  const year = q.get("realms");
  if (year !== null && !/^\d+$/.test(year)) throw new Error("--realms takes a year BC");
  const [W, H] = [Number(q.get("w") ?? 1920), Number(q.get("h") ?? 1080)];
  const u = Math.min(W, H) / UNITS;
  const r = await fetch(`/stages/${id}/stage.json`);
  if (!r.ok) throw new Error(`stage ${id}: ${r.status}`);
  const shots = shotsOf((await r.json()) as Stage);
  const names = q.get("shots")?.split(",") ?? Object.keys(shots);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [W, H];
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  for (const name of names) {
    const shot = shots[name];
    if (!shot) throw new Error(`no shot "${name}": ${Object.keys(shots).join(", ")}`);
    const { file, script } = sceneOf(id, name, shot, year === null ? null : Number(year));
    const { scene, assets } = await loadSceneFile(file, script, null, look, { still: 1 });
    drawFrame(ctx, assets, scene, momentOf(scene, 0), u);
    if (notes(ctx, assets.stage, assets.blocks, u)) credit(ctx, u, "Place positions from the Pleiades gazetteer (pleiades.stoa.org), CC BY 3.0, its contributors");
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
    await fetch(`/out/${name}-blocks${look.light ? `-${look.light}` : ""}${year !== null ? `-realms-${year}` : ""}.png`, { method: "POST", body: blob });
  }
  await fetch("/done", { method: "POST" });
}

main().catch((e: Error) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
