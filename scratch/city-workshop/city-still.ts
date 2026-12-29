/** TRIAL (city workshop): draws the pictures of a job list and sends them back as Blobs. */
import { momentOf } from "../scene/model.ts";
import { drawFrame } from "./frame.ts";
import { UNITS } from "./ground.ts";
import { loadSceneFile, quiet } from "./scene-load.ts";
import { TRIAL } from "./city-trial.ts";
const jobs = (await (await fetch("/jobs.json")).json()) as any[];
const part = new URLSearchParams(location.search);
const [me, of] = [Number(part.get("me") ?? 0), Number(part.get("of") ?? 1)];
try {
  for (const [i, j] of jobs.entries()) {
    if (i % of !== me) continue;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [j.w ?? 1920, j.h ?? 1080];
    const ctx = canvas.getContext("2d")!;
    const { file, script } = quiet("campaign", "x", { x: j.x, y: j.y, width: j.width }, j.year ?? 218);
    const { scene, assets } = await loadSceneFile(file, script, null, { light: j.light ?? "evening" }, { still: 1 });
    Object.assign(TRIAL, { way: "today", states: {}, ink: false }, j.trial);
    const m = momentOf(scene, 0) as any;
    m.t = j.t ?? 0;
    if (j.cities) m.cities = j.cities;
    if (j.night !== undefined) m.moods = [{ mood: "night", strength: j.night }];
    if (j.turn && m.realms) m.realms = { ...m.realms, then: { year: j.turn.year }, from: { then: { year: j.year }, u: j.turn.u } };
    assets.blocks.named = j.named ?? true;
    if (j.ss) assets.blocks.ss = j.ss;
    const t0 = performance.now();
    drawFrame(ctx, assets, scene, m, Math.min(canvas.width, canvas.height) / UNITS);
    const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
    await fetch(`/out/${j.name}.png`, { method: "POST", body: blob });
    const at = Object.fromEntries((assets.stage.places ?? []).map((q: any) => [q.id, assets.blocks.px([q.x, q.y])]));
    await fetch(`/out/${j.name}.json`, { method: "POST", body: JSON.stringify(at) });
    console.log(j.name, performance.now() - t0);
  }
  await fetch("/done", { method: "POST" });
} catch (e: any) { await fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }); }
