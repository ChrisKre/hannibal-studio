/**
 * Loads a scene for a page: the scene file, its script, its route and its stage, all from the studio's server. The
 * same files give the same Scene; nothing is fetched by time or chance.
 */
import { resolve, type RouteFile, type Scene, type SceneFile, type Script } from "../scene/model.ts";
import { type Assets, snowSheet, snowSpot } from "./frame.ts";
import { load, sheet } from "./ground.ts";

const json = async <T>(url: string): Promise<T> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
};

export async function loadScene(name: string): Promise<{ scene: Scene; assets: Assets; script: Script }> {
  const file = await json<SceneFile>(`/content/scenes/${name}.json`);
  const [script, route, map] = await Promise.all([
    json<Script>(`/content/scripts/${file.script}.json`),
    json<RouteFile>(`/data/${file.stage}.route.${file.route.id}.json`),
    load(),
  ]);
  const scene = resolve(file, script, route);
  const stage = map.stage as Assets["stage"];
  const assets: Assets = { ...map, stage, ground: sheet(map.stage, map.relief), snow: snowSheet(stage, map.relief, snowSpot(scene), file.snow) };
  return { scene, assets, script };
}
