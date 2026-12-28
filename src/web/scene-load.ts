/**
 * Loads a scene for a page: the scene file, its script, its route and its stage, all from the studio's server. The
 * same files give the same Scene; nothing is fetched by time or chance.
 */
import type { RealmsInput } from "../scene/block-map.ts";
import { notInBlocks } from "../scene/blocks.ts";
import { type Moment, resolve, type RouteFile, type Scene, type SceneFile, type Script, stageNamed } from "../scene/model.ts";
import { type VoiceFile, voiceSeconds } from "../voice/lengths.ts";
import { blockView } from "./block-view.ts";
import type { Signs } from "./blocks.ts";
import type { Assets } from "./frame.ts";
import type { Stage } from "./ground.ts";

/** What a page asks for in its address besides the scene: `light=day|evening|golden` draws that rung all through. */
export interface Look {
  light?: Moment["light"]["rung"];
  /** Which blocks of a unit carry its sign, instead of what data/block-style.json says: `signs=every|front` (#551). */
  signs?: Signs;
}
const RUNGS = ["day", "evening", "golden"];
export function lookOf(q: URLSearchParams): Look {
  const light = q.get("light");
  if (light !== null && !RUNGS.includes(light)) throw new Error(`no light "${light}": ${RUNGS.join(", ")}`);
  const signs = q.get("signs");
  if (signs !== null && signs !== "every" && signs !== "front") throw new Error(`no signs "${signs}": every, front`);
  return { ...(light === null ? {} : { light: light as Look["light"] }), ...(signs === null ? {} : { signs }) };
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
  if (look.signs) blocks.signs = look.signs;
  await blocks.load([...new Set(file.groups.filter((g) => g.element === "counter.hero" && g.for).map((g) => g.for!))]);
  const campaigns = [...new Set((file.realms ?? []).filter((k) => k.year !== null).map((k) => k.campaign ?? "hannibal"))];
  // The cities take their colours from the story too, also where no realms are shown.
  if (blocks.map && !campaigns.length && (await fetch("/data/realms/hannibal.json")).ok) campaigns.push("hannibal");
  if (campaigns.length) {
    const [borders, rivers, world] = await Promise.all([json<RealmsInput["borders"]>("/data/borders.json"), json<RealmsInput["rivers"]>(`/stages/${file.stage}/rivers.json`), json<RealmsInput["world"]>("/world.json")]);
    blocks.campaign(stage, Object.fromEntries(await Promise.all(campaigns.map(async (c) => [c, { file: await json<RealmsInput["file"]>(`/data/realms/${c}.json`), borders, rivers, world }] as const))));
  } else blocks.campaign(stage, {});
  return { scene: resolve(file, script, route, seconds, stageNamed(stage)), assets: { stage, blocks, light: look.light }, script };
}

export type Shot = { x: number; y: number; width: number };
/** A piece of a stage as a scene of one quiet second: a map still, the map over time. */
export function quiet(stage: string, name: string, v: Shot, year: number | null): { file: SceneFile; script: Script } {
  const file: SceneFile = {
    format: 1,
    title: `Map still ${name}`,
    script: "still",
    stage,
    timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a still of the map" },
    time: [{ at: "still", light: "evening", hour: "keine", assume: "A map still shows no hour; evening is the look's own light." }],
    camera: [{ at: "still", look: [v.x, v.y], width_km: v.width / 1000 }],
    groups: [],
    texts: [],
    realms: year === null ? [] : [{ at: "still", seconds: 0, year }],
  };
  return { file, script: { title: file.title, beats: [{ id: "still", text: name, see: "the map" }] } };
}
