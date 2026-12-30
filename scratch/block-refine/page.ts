/**
 * Trial pictures of refined blocks (workshop 1 of the block style), drawn by the studio's own renderer (src/web/). Only the
 * order of battle is laid out here, from the pieces of data/block-style.json; every army, place and fight on it is invented.
 */
import style from "../../data/block-style.json" with { type: "json" };
import { loadSceneFile } from "/web/scene-load.ts";
import { drawFrame } from "/web/frame.ts";
import { momentOf } from "/scene/model.ts";
import { scenes, type Ctx } from "/lab/layouts.ts";
const q = new URLSearchParams(location.search);
const [W, Hh] = [+(q.get("w") ?? 1920), +(q.get("h") ?? 1080)];
const stage = q.get("stage") ?? "trebia";
const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = [W, Hh]; document.body.append(canvas);
const ctx = canvas.getContext("2d")!;
type Shot = { layout: string; make?: any; front?: string; km?: number; look?: [number, number]; at?: [number, number]; light?: string; seat?: boolean; t?: number; size?: string; weather?: string };
let now: { s: Shot; list: any } | null = null, hooked = false;
(window as any).draw = async (s: Shot) => {
  const at = s.at ?? [0, 0], km = s.km ?? 4, look = [at[0] + (s.look?.[0] ?? 0), at[1] + (s.look?.[1] ?? 0)];
  const file: any = { format: 1, title: "t", script: "still", stage, timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a trial" }, time: [{ at: "still", light: s.light ?? "day", hour: "none", assume: "a trial" }], camera: [{ at: "still", look, width_km: km }], groups: [], texts: [], realms: [], troops: [{ at: "still", look: "blocks" }] };
  const { scene, assets } = await loadSceneFile(file, { title: "t", beats: [{ id: "still", text: "x", see: "y" }] } as any, null, {}, { still: 1 });
  const view: any = assets.blocks, r = view.r;
  if (!hooked) { hooked = true; const draw = r.draw.bind(r); r.draw = (p: any, ...rest: any[]) => { const l = now!.list; p.blocks.push(...l.blocks); p.props.push(...l.props); p.portraits.push(...l.portraits); p.dust.push(...l.dust); if (l.trodden) p.trodden = l.trodden; draw(p, ...rest); }; }
  r.make = ({
 1: { shapes: false, metal: 0.35, tone: 1.05, gloss: 0.3, relief: 0.9, edge: 0.08, fill: 1.03 },
    2: { shapes: true, metal: 0.2, tone: 1.05, gloss: 0.2, relief: 0.9, edge: 0.075, fill: 1.03 },
    3: { shapes: true, metal: 0.3, tone: 1.05, gloss: 0.3, relief: 0.9, edge: 0.05, fill: 1.12, one: true },
  } as any)[s.make!] ?? null;
  await view.load(["hannibal", "publius-scipio"]);
  const c: Ctx = { at, height: (x, y) => r.on.height(x, y), shore: (x, y) => r.on.shore(x, y), seat: !!s.seat, make: s.make ?? "today", t: s.t ?? 0, size: s.size ?? "today", sign: (s as any).sign };
  const list = scenes[s.layout]!(c);
  now = { s, list };
  if (list.clear) r.plant(list.clear);
  view.ss = +(q.get("ss") ?? 1.5);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawFrame(ctx, assets, scene, momentOf(scene, 0), Hh / 720);
  return canvas.toDataURL("image/jpeg", 0.94).split(",")[1];
};
void style;
