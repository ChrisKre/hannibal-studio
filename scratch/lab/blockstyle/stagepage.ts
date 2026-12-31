/** An empty scene of the studio on one of its stages, with a camera path and a light of our own; each trial fills it. */
import { loadSceneFile } from "/web/scene-load.ts"; import { drawFrame } from "/web/frame.ts"; import { momentOf } from "/scene/model.ts"; import * as T from "three";
import { cl, sm } from "/lab/kit.ts";
export const q0 = new URLSearchParams(location.search), H = +(q0.get("h") ?? 1080), W = (H * 16) / 9, u = H / 720;
export interface Key { at: number; look: [number, number]; km: number; hold?: number }
export async function open(o: { stage: string; end: number; light: { at: number; light: string }[]; width: number; middle?: [number, number]; troops?: string; realms?: any[] }) {
  const script: any = { title: "Block", beats: [{ id: "a", text: "x", see: "the block" }] };
  const file: any = { format: 1, title: "Block", script: "still", stage: o.stage, timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a trial" }, time: o.light.map((k) => ({ at: `${k.at}`, light: k.light, hour: "unknown", assume: "a trial" })), camera: [{ at: "0", look: o.middle ?? [0, 0], width_km: o.width }], groups: [], texts: [], realms: o.realms ?? [], signs: [] };
  const { scene, assets } = await loadSceneFile(file, script, null, {}, { a: o.end }); const view: any = assets.blocks, r: any = view.r; view.ss = +(q0.get("ss") ?? 1.5); view.named = false; const inner = r.draw.bind(r), sh = +(q0.get("sh") ?? 4096); r.draw = (p: any, w: number, h: number, o: any = {}) => inner(p, w, h, { ...o, shadow: sh });
  const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = [W, H]; document.body.append(canvas); const ctx = canvas.getContext("2d")!;
  return { scene, assets, view, r, canvas, ctx };
}
/** Between keys the camera moves softly, in one breath for each pair. */
export function camera(keys: Key[], t: number): { x: number; y: number; mpu: number } {
  let i = 0; while (i + 1 < keys.length && keys[i + 1]!.at <= t) i++; const a = keys[i]!, b = keys[Math.min(keys.length - 1, i + 1)]!, k = b === a ? 0 : sm(t, a.at, b.at), km = a.km * (b.km / a.km) ** k;
  return { x: a.look[0] + (b.look[0] - a.look[0]) * k, y: a.look[1] + (b.look[1] - a.look[1]) * k, mpu: (km * 1000) / 1280 };
}
export function frame(s: any, t: number, v: { x: number; y: number; mpu: number }): void { s.ctx.setTransform(1, 0, 0, 1, 0, 0); const m = momentOf(s.scene, t); drawFrame(s.ctx, s.assets, s.scene, { ...m, view: v } as any, u, v as any); }
/** Words on the picture: large, few, in the letters of the studio. */
export function words(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, alpha = 1, o: { font?: string; align?: CanvasTextAlign; colour?: string; space?: number } = {}): void {
  if (alpha < 0.01) return; ctx.save(); ctx.globalAlpha = alpha; ctx.font = `${o.font ?? "700"} ${size * u}px ${o.font ? "'Alegreya Sans'" : "Cinzel"}`; ctx.textAlign = o.align ?? "center"; (ctx as any).letterSpacing = `${(o.space ?? 0.02) * size * u}px`; ctx.shadowColor = "rgba(5,5,10,.95)"; ctx.shadowBlur = 9 * u; ctx.shadowOffsetY = 1.5 * u; ctx.fillStyle = o.colour ?? "#fbf0d2"; ctx.fillText(text, x * u, y * u); ctx.shadowBlur = 3 * u; ctx.fillText(text, x * u, y * u); ctx.restore();
}
export const fadeEnds = (ctx: CanvasRenderingContext2D, dark: number) => { if (dark > 0.002) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(4,4,8,${cl(dark)})`; ctx.fillRect(0, 0, W, H); } };
export const jpg = (c: HTMLCanvasElement) => c.toDataURL("image/jpeg", 0.95).split(",")[1];
