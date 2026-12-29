import { momentOf } from "../scene/model.ts";
import { drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";
import { loadSceneFile, quiet, loadScene } from "./scene-load.ts";
const jobs = (await (await fetch("/jobs.json")).json()) as any[];
const part = new URLSearchParams(location.search);
const [me, of] = [Number(part.get("me") ?? 0), Number(part.get("of") ?? 1)];
try {
  for (const [i, j] of jobs.entries()) {
    if (i % of !== me) continue;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [j.w ?? 1920, j.h ?? 1080];
    const ctx = canvas.getContext("2d")!;
    let s: any;
    if (j.scene) s = await loadScene(j.scene);
    else { const { file, script } = quiet("campaign", "x", { x: j.x, y: j.y, width: j.width }, j.year ?? 218); s = await loadSceneFile(file, script, null, { light: j.light ?? "evening" }, { still: 1 }); }
    const { scene, assets } = s;
    const m = momentOf(scene, j.scene ? j.t : 0) as any;
    if (!j.scene) {
      m.t = j.t ?? 0;
      if (j.cities) m.cities = { ...m.cities, ...j.cities };
      if (j.night) m.moods = [{ mood: "night", strength: j.night }];
      if (j.after) m.realms = { ...m.realms, then: { after: j.after } };
      if (j.from) m.realms = { ...m.realms, from: { then: { after: j.from }, u: j.u } };
      if (j.fire) m.marks = [{ group: "f", index: 0, element: "blaze", side: "neutral", facing: 0, alpha: j.fire[2], x: j.fire[0], y: j.fire[1] }];
    }
    if (j.ss) assets.blocks.ss = j.ss;
    const t0 = performance.now();
    drawFrame(ctx, assets, scene, m, Math.min(canvas.width, canvas.height) / UNITS);
    const ms = performance.now() - t0;
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
    await fetch(`/out/${j.name}.png`, { method: "POST", body: blob });
    console.log(j.name, Math.round(ms));
  }
  await fetch("/done", { method: "POST" });
} catch (e: any) { await fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }); }
