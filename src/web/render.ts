/**
 * Draws seconds of a scene in headless Chrome and sends each picture out as a Blob: `npm run scene -- stills`, and the
 * determinism test. Query: scene=NAME&t=1.5,7,12&w=1920&h=1080, and look=blocks or look=painted, both with
 * light=day|evening|golden (fresco without a look); layer=woods draws one painted layer alone.
 */
import { momentOf } from "../scene/model.ts";
import { drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";
import { drawPainted, type LayerId } from "./painted.ts";
import { loadScene, lookOf } from "./scene-load.ts";
import { signSheet } from "./signs.ts";
import type { Look } from "./theme.ts";

/** The file name of a second: three decimals, so that 7 and 7.0 are the same picture. */
export const stillName = (scene: string, t: number, look: Look = { look: "fresco" }) =>
  `${scene}-${look.look === "blocks" ? `blocks-${look.light ? `${look.light}-` : ""}` : ""}${look.look === "painted" ? `painted-${look.light ? `${look.light}-` : ""}${look.layer ? `${look.layer}-` : ""}${look.counters ? `${look.counters}-` : ""}${look.signs ? "signs-" : ""}` : ""}${t.toFixed(3).replace(".", "s")}.png`;

async function main(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const name = q.get("scene")!;
  const [W, H] = [Number(q.get("w") ?? 1920), Number(q.get("h") ?? 1080)];
  const look = lookOf(q);
  const { scene, assets } = await loadScene(name, look);
  const times = (q.get("t") ?? "").split(",").filter(Boolean).map(Number);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [W, H];
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  for (const t of times) {
    const m = momentOf(scene, t);
    if (look.layer && assets.painted) drawPainted(ctx, assets.painted, assets, scene, m, Math.min(W, H) / UNITS, m.view, new Set([look.layer as LayerId]));
    else drawFrame(ctx, assets, scene, m, Math.min(W, H) / UNITS);
    if (look.signs && assets.painted) signSheet(ctx, assets.painted.theme, Math.min(W, H) / UNITS);
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
    await fetch(`/out/${stillName(name, t, look)}`, { method: "POST", body: blob });
  }
  await fetch("/done", { method: "POST" });
}

main().catch((e: Error) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
