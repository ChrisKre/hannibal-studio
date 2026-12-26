/**
 * Loads a scene for a page: the scene file, its script, its route and its stage, all from the studio's server. The
 * same files give the same Scene; nothing is fetched by time or chance.
 */
import { place, resolve, type RouteFile, type Scene, type SceneFile, type Script, stageNamed } from "../scene/model.ts";
import { type VoiceFile, voiceSeconds } from "../voice/lengths.ts";
import { type Assets, snowSheet, snowSpot } from "./frame.ts";
import { load, sheet } from "./ground.ts";
import type { PaintStore } from "./paint-store.ts";
import { LAYERS, type Painted, paintShared, paintStage, type RealmsInput } from "./painted.ts";
import { loadFonts } from "./signs.ts";
import { COUNTER_STYLES, type Look, RUNGS, THEMES, themeFor } from "./theme.ts";

/** The look a page asks for in its address: `look=blocks`, or `look=painted`, and `light=day|evening|golden` for a rung other than the theme's
 * own, `layer=woods` for one layer alone. */
export function lookOf(q: URLSearchParams): Look {
  const look = q.get("look") ?? "fresco";
  if (look !== "fresco" && look !== "painted" && look !== "blocks") throw new Error(`no look "${look}": blocks, painted or fresco`);
  const light = q.get("light");
  if (light !== null && !(RUNGS as readonly string[]).includes(light)) throw new Error(`no light "${light}": ${RUNGS.join(", ")}`);
  if (look === "blocks") {
    const other = ["layer", "counters", "signs"].find((k) => q.has(k));
    if (other) throw new Error(`--${other} goes with --look painted`);
    return { look, light: (light as Look["light"]) ?? undefined };
  }
  if (light !== null && look === "fresco") throw new Error("fresco has one light; --light goes with --look blocks or --look painted");
  const layer = q.get("layer");
  if (layer !== null && !LAYERS.some((l) => l.id === layer)) throw new Error(`no layer "${layer}": ${LAYERS.map((l) => l.id).join(", ")}`);
  if (layer !== null && look === "fresco") throw new Error("fresco is not drawn in layers; --layer goes with --look painted");
  const counters = q.get("counters");
  if (counters !== null && !(COUNTER_STYLES as readonly string[]).includes(counters)) throw new Error(`no counters "${counters}": ${COUNTER_STYLES.join(", ")}`);
  if ((counters !== null || q.has("signs")) && look === "fresco") throw new Error("wood counters and the sign sheet belong to the painted look; --counters and --signs go with --look painted");
  return { look, light: (light as Look["light"]) ?? undefined, layer: layer ?? undefined, counters: (counters as Look["counters"]) ?? undefined, signs: q.has("signs") || undefined };
}

const json = async <T>(url: string): Promise<T> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
};

export async function loadScene(name: string, look: Look = { look: "fresco" }, store?: PaintStore): Promise<{ scene: Scene; assets: Assets; script: Script }> {
  const file = await json<SceneFile>(`/content/scenes/${name}.json`);
  const [script, route] = await Promise.all([
    json<Script>(`/content/scripts/${file.script}.json`),
    file.route ? json<RouteFile>(`/data/${file.stage}.route.${file.route.id}.json`) : Promise.resolve(null),
  ]);
  // Beat lengths from the narration where it exists and still matches the script (#116); none yet is no error.
  const voice = !file.timing.voice ? null : await fetch(`/content/voice/${file.script}.json`).then((r) => (r.ok ? (r.json() as Promise<VoiceFile>) : null), () => null);
  return loadSceneFile(file, script, route, look, voiceSeconds(script, voice, file.timing.pause), store);
}

/**
 * A scene given as its file and script (a card, src/scene/cards.ts), with known beat lengths: its stage, painted.
 * With a `store` (the editor) the stage and its paintings are kept from load to load and painted in the background.
 */
export async function loadSceneFile(file: SceneFile, script: Script, route: RouteFile | null, look: Look = { look: "fresco" }, seconds: Record<string, number> = {}, store?: PaintStore): Promise<{ scene: Scene; assets: Assets; script: Script }> {
  let why: string | null = null;
  if (look.look === "blocks") {
    const stage = await json<Assets["stage"]>(`/stages/${file.stage}/stage.json`);
    // Loaded only for blocks, so that the older looks need neither three.js nor the block style's numbers.
    const { notInBlocks } = await import("../scene/blocks.ts");
    why = notInBlocks(file, stage.box.cell);
    if (!why) {
      const { blockView } = await import("./block-view.ts");
      const blocks = await blockView(`/stages/${file.stage}`);
      const campaigns = [...new Set((file.realms ?? []).filter((k) => k.year !== null).map((k) => k.campaign ?? "hannibal"))];
      if (campaigns.length) {
        const [borders, rivers] = await Promise.all([json<RealmsInput["borders"]>("/data/borders.json"), json<RealmsInput["rivers"]>(`/stages/${file.stage}/rivers.json`)]);
        blocks.campaign(stage, Object.fromEntries(await Promise.all(campaigns.map(async (c) => [c, { file: await json<RealmsInput["file"]>(`/data/realms/${c}.json`), borders, rivers }] as const))));
      } else blocks.campaign(stage, {});
      return { scene: resolve(file, script, route, seconds, stageNamed(stage)), assets: { stage, blocks, light: look.light } as Assets, script };
    }
    if (!look.orPainted) throw new Error(why);
    look = { look: "painted", light: look.light };
  }
  const map = store ? await store.stage(file.stage) : await load(`/stages/${file.stage}`);
  const scene = resolve(file, script, route, seconds, stageNamed(map.stage));
  const stage = map.stage as Assets["stage"];
  const [spot, lying] = [snowSpot(scene), file.snow ?? { above_m: 1e9, soft_m: 1, radius_km: 1 }];
  const snow = () => snowSheet(stage, map.relief, spot, lying);
  let ground: HTMLCanvasElement | undefined;
  const assets: Assets = {
    ...(why ? { notInBlocks: why } : {}),
    ...map,
    stage,
    // Only fresco draws this sheet, so it is painted when it is first asked for.
    get ground() {
      return (ground ??= store ? store.once("ground", file.stage, () => sheet(map.stage, map.relief)) : sheet(map.stage, map.relief));
    },
    snow: store ? store.once("snow", JSON.stringify([file.stage, spot, lying]), snow) : snow(),
  };
  if (look.look === "painted") {
    const theme = themeFor(THEMES.hannibal!, file.stage);
    await loadFonts(theme);
    // The finer sheets go round the route, or round the scene's `near` places when it has none.
    const near = route ? route.points.map((p) => [p[0], p[1]] as [number, number]) : scene.file.near.map((p) => place(null, p, scene.named));
    // One painting per rung the time track uses; a rung asked for on the command line replaces them all.
    const rungs = look.light ? [look.light] : [...new Set(scene.file.time.map((k) => (k.light === "night" ? "evening" : k.light)))];
    if (!rungs.length) rungs.push(theme.light);
    let painted: Painted[];
    if (store) painted = await store.paintings(file.stage, map, near, theme, rungs, look.counters);
    else {
      const shared = paintShared(map.stage, map.relief, theme, map.rivers);
      painted = rungs.map((r) => paintStage(map.stage, map.relief, near, theme, r, look.counters, map.rivers, shared));
      // The land knows no light: every rung uses the same tiles.
      for (const p of painted) p.landTiles = painted[0]!.landTiles;
    }
    assets.paintings = Object.fromEntries(rungs.map((r, i) => [r, painted[i]!]));
    assets.painted = assets.paintings[rungs[0]!];
    if (look.light) assets.fixedLight = true;
    // The realms a scene shows (#213): each campaign's realm file and the shared border lines, once.
    const campaigns = [...new Set((file.realms ?? []).filter((k) => k.year !== null).map((k) => k.campaign ?? "hannibal"))];
    if (campaigns.length) {
      const borders = await json<RealmsInput["borders"]>("/data/borders.json");
      assets.realms = {};
      for (const c of campaigns) assets.realms[c] = { file: await json<RealmsInput["file"]>(`/data/realms/${c}.json`), borders, rivers: map.rivers };
    }
  }
  return { scene, assets, script };
}
