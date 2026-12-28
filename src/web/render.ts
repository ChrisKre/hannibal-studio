/**
 * Draws seconds of a scene in headless Chrome and sends each picture out as a Blob: `npm run scene -- stills`, and the
 * determinism test. Query: scene=NAME&t=1.5,7,12&w=1920&h=1080, and light=day|evening|golden for one rung all through.
 */
import { momentOf } from "../scene/model.ts";
import { stillName } from "../scene/still-name.ts";
import { drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";
import { UX } from "../scene/ux.ts";
import { loadScene, lookOf } from "./scene-load.ts";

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
    drawFrame(ctx, assets, scene, momentOf(scene, t), (UX.crop ? UX.crop[3] : Math.min(W, H)) / UNITS);
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
    await fetch(`/out/${stillName(name, t, look.light)}`, { method: "POST", body: blob });
  }
  await fetch("/done", { method: "POST" });
}

main().catch((e: Error) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
