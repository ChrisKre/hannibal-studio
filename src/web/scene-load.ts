/**
 * Loads a scene for a page: the scene file, its script, its route and its stage, all from the studio's server. The
 * same files give the same Scene; nothing is fetched by time or chance.
 */
import { place, resolve, type RouteFile, type Scene, type SceneFile, type Script, stageNamed } from "../scene/model.ts";
import { type VoiceFile, voiceSeconds } from "../voice/lengths.ts";
import { type Assets, snowSheet, snowSpot } from "./frame.ts";
import { load, sheet } from "./ground.ts";
import { LAYERS, paintStage, type RealmsInput } from "./painted.ts";
import { loadFonts } from "./signs.ts";
import { COUNTER_STYLES, type Look, RUNGS, THEMES, themeFor } from "./theme.ts";

/** The look a page asks for in its address: `look=painted`, and `light=day|evening|golden` for a rung other than the theme's
 * own, `layer=woods` for one layer alone. */
export function lookOf(q: URLSearchParams): Look {
  const look = q.get("look") ?? "fresco";
  if (look !== "fresco" && look !== "painted") throw new Error(`no look "${look}": fresco or painted`);
  const light = q.get("light");
  if (light !== null && !(RUNGS as readonly string[]).includes(light)) throw new Error(`no light "${light}": ${RUNGS.join(", ")}`);
  if (light !== null && look === "fresco") throw new Error("fresco has one light; --light goes with --look painted");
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

export async function loadScene(name: string, look: Look = { look: "fresco" }): Promise<{ scene: Scene; assets: Assets; script: Script }> {
  const file = await json<SceneFile>(`/content/scenes/${name}.json`);
  const [script, route] = await Promise.all([
    json<Script>(`/content/scripts/${file.script}.json`),
    file.route ? json<RouteFile>(`/data/${file.stage}.route.${file.route.id}.json`) : Promise.resolve(null),
  ]);
  // Beat lengths from the narration where it exists and still matches the script (#116); none yet is no error.
  const voice = !file.timing.voice ? null : await fetch(`/content/voice/${file.script}.json`).then((r) => (r.ok ? (r.json() as Promise<VoiceFile>) : null), () => null);
  return loadSceneFile(file, script, route, look, voiceSeconds(script, voice, file.timing.pause));
}

/** A scene given as its file and script (a card, src/scene/cards.ts), with known beat lengths: its stage, painted. */
export async function loadSceneFile(file: SceneFile, script: Script, route: RouteFile | null, look: Look = { look: "fresco" }, seconds: Record<string, number> = {}): Promise<{ scene: Scene; assets: Assets; script: Script }> {
  const map = await load(`/stages/${file.stage}`);
  const scene = resolve(file, script, route, seconds, stageNamed(map.stage));
  const stage = map.stage as Assets["stage"];
  const assets: Assets = { ...map, stage, ground: sheet(map.stage, map.relief), snow: snowSheet(stage, map.relief, snowSpot(scene), file.snow ?? { above_m: 1e9, soft_m: 1, radius_km: 1 }) };
  if (look.look === "painted") {
    const theme = themeFor(THEMES.hannibal!, file.stage);
    await loadFonts(theme);
    // The finer sheets go round the route, or round the scene's `near` places when it has none.
    const near = route ? route.points.map((p) => [p[0], p[1]] as [number, number]) : scene.file.near.map((p) => place(null, p, scene.named));
    // One painting per rung the time track uses; a rung asked for on the command line replaces them all.
    const rungs = look.light ? [look.light] : [...new Set(scene.file.time.map((k) => (k.light === "night" ? "evening" : k.light)))];
    if (!rungs.length) rungs.push(theme.light);
    assets.paintings = {};
    for (const r of rungs) assets.paintings[r] = paintStage(map.stage, map.relief, near, theme, r, look.counters, map.rivers);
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
