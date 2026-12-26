/**
 * Loads a scene for a page: the scene file, its script, its route and its stage, all from the studio's server. The
 * same files give the same Scene; nothing is fetched by time or chance.
 */
import type { RealmsInput } from "../scene/block-map.ts";
import { notInBlocks } from "../scene/blocks.ts";
import { type Moment, resolve, type RouteFile, type Scene, type SceneFile, type Script, stageNamed } from "../scene/model.ts";
import { type VoiceFile, voiceSeconds } from "../voice/lengths.ts";
import { blockView } from "./block-view.ts";
import type { Assets } from "./frame.ts";
import type { Stage } from "./ground.ts";

/** What a page asks for in its address besides the scene: `light=day|evening|golden` draws that rung all through. */
export interface Look {
  light?: Moment["light"]["rung"];
}
const RUNGS = ["day", "evening", "golden"];
export function lookOf(q: URLSearchParams): Look {
  const light = q.get("light");
  if (light !== null && !RUNGS.includes(light)) throw new Error(`no light "${light}": ${RUNGS.join(", ")}`);
  return light === null ? {} : { light: light as Look["light"] };
}

const json = async <T>(url: string): Promise<T> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
};

export async function loadScene(name: string, look: Look = {}): Promise<{ scene: Scene; assets: Assets; script: Script }> {
  const file = await json<SceneFile>(`/content/scenes/${name}.json`);
  const [script, route] = await Promise.all([
    json<Script>(`/content/scripts/${file.script}.json`),
    file.route ? json<RouteFile>(`/data/${file.stage}.route.${file.route.id}.json`) : Promise.resolve(null),
  ]);
  // Beat lengths from the narration where it exists and still matches the script (#116); none yet is no error.
  const voice = !file.timing.voice ? null : await fetch(`/content/voice/${file.script}.json`).then((r) => (r.ok ? (r.json() as Promise<VoiceFile>) : null), () => null);
  return loadSceneFile(file, script, route, look, voiceSeconds(script, voice, file.timing.pause));
}

/**
 * A scene given as its file and script (a card, src/scene/cards.ts; a map still), with known beat lengths. The stage is
 * kept from load to load (block-view.ts). What blocks cannot draw is refused, and the message says what it is.
 */
export async function loadSceneFile(file: SceneFile, script: Script, route: RouteFile | null, look: Look = {}, seconds: Record<string, number> = {}): Promise<{ scene: Scene; assets: Assets; script: Script }> {
  const stage = await json<Stage>(`/stages/${file.stage}/stage.json`);
  const why = notInBlocks(file, stage.box.cell);
  if (why) throw new Error(why);
  const blocks = await blockView(`/stages/${file.stage}`);
  await blocks.load([...new Set(file.groups.filter((g) => g.element === "counter.hero" && g.for).map((g) => g.for!))]);
  const campaigns = [...new Set((file.realms ?? []).filter((k) => k.year !== null).map((k) => k.campaign ?? "hannibal"))];
  if (campaigns.length) {
    const [borders, rivers] = await Promise.all([json<RealmsInput["borders"]>("/data/borders.json"), json<RealmsInput["rivers"]>(`/stages/${file.stage}/rivers.json`)]);
    blocks.campaign(stage, Object.fromEntries(await Promise.all(campaigns.map(async (c) => [c, { file: await json<RealmsInput["file"]>(`/data/realms/${c}.json`), borders, rivers }] as const))));
  } else blocks.campaign(stage, {});
  return { scene: resolve(file, script, route, seconds, stageNamed(stage)), assets: { stage, blocks, light: look.light }, script };
}
