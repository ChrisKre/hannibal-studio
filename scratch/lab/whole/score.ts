/**
 * The score of an episode: every beat with what stands behind it, on the film's own clock, from the files alone.
 * node scratch/lab/whole/score.ts ROOT EPISODE > score.json      (needs no map and no browser)
 */
import { join, resolve } from "node:path";
const root = resolve(process.argv[2] ?? "."), id = process.argv[3]!;
const from = <T>(p: string) => import(join(root, p)) as Promise<T>;
const { Project } = await from<typeof import("../../../src/check/content.ts")>("src/check/content.ts");
const { loadScene } = await from<typeof import("../../../src/scene/command.ts")>("src/scene/command.ts");
const { scriptCut } = await from<typeof import("../../../src/film/film.ts")>("src/film/film.ts");
const { partStarts } = await from<typeof import("../../../src/film/master.ts")>("src/film/master.ts");
const { cardsOf, nextEpisode } = await from<typeof import("../../../src/scene/cards.ts")>("src/scene/cards.ts");
const { placeCards, later } = await from<typeof import("../../../src/film/timeline.ts")>("src/film/timeline.ts");
const { timeOf } = await from<typeof import("../../../src/scene/model.ts")>("src/scene/model.ts");
const { readMusic } = await from<typeof import("../../../src/sound/music.ts")>("src/sound/music.ts");

const p = new Project(root), e = p.read<any>("episodes", id)!, cut = scriptCut(root, e.script);
const all = p.ids("episodes").map((x) => p.read<any>("episodes", x)!);
const scenes = new Map(cut.ids.map((s) => [s, loadScene(root, s)]));
const placed = placeCards(cardsOf(e, nextEpisode(e, all)), partStarts(root, id, e, e.script, cut.ids[0]!), cut.seconds);
const film = (t: number) => Math.round((t + later(placed, t, true)) * 10) / 10;
const beats = [...scenes.values()][0]!.beats;
const music = readMusic(root, e.script)?.sections.map((s) => ({ at: film(beats.find((b) => b.id === s.from)!.start), mood: s.mood })) ?? [];
console.log(JSON.stringify({
  episode: id, seconds: film(cut.seconds), music,
  beats: beats.map((b) => ({ id: b.id, from: film(b.start), to: Math.round((film(b.start) + b.end - b.start) * 10) / 10 })),
  shots: cut.shots.map((s: any) => ({ scene: s.scene, stage: scenes.get(s.scene)!.file.stage, from: film(s.from), to: Math.round((s.to + later(placed, s.to)) * 10) / 10 })),
  cards: placed.map((x) => ({ id: x.card.id, kind: x.card.kind, from: Math.round((x.at + later(placed, x.at)) * 10) / 10, seconds: x.seconds })),
  leaves: [...scenes].flatMap(([id, s]) => ((s.file as any).leaves ?? []).map((l: any) => ({ scene: id, page: l.page, words: l.words, from: film(timeOf(l.from, s.beats)), to: film(timeOf(l.to, s.beats)) }))),
}));
