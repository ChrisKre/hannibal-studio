/** The same test fight through the studio's own code (src/scene/battle.ts), as it moves blocks today, for the same page: node scratch/blocks/moves/today.ts OUT_DIR */
import { writeFileSync } from "node:fs";
import { type Battle, battleBlocks, battleProblems } from "../../../src/scene/battle.ts";
import { resolve, type SceneFile, type Script } from "../../../src/scene/model.ts";
import { FIGHT } from "./orders.ts";
const K = 3.3, S = FIGHT.seconds, kindOf = (k: string) => (k === "horse" ? "block.horse" : "block.foot");
const make = (name: string, seconds: number, battle: Partial<Battle>, units: { id: string; group: string; piece: string; blocks: number; files: number; at: [number, number]; facing: number }[]) => {
  const script = { title: "t", beats: [{ id: "k", text: "Sie kämpfen.", see: "They fight", pace: { seconds: seconds + 4, sentences: [0] } }] } as unknown as Script;
  const b = { id: "b", from: "k", at: [0, 0], ahead: 90, version: 3, assume: "invented", units, steps: [], ...battle } as unknown as Battle;
  const file = { format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" }, camera: [{ at: "k", look: [0, 0], width_km: 4 }], texts: [],
    groups: [["green", "carthage"], ["red", "rome"]].map(([id, side]) => ({ id, element: "counter.foot", side, count: 1, basis: "invented", keys: [{ at: "k", points: [[0, 0]], alpha: 1 }] })), battles: [b] } as unknown as SceneFile;
  const s = resolve(file, script, null), flat = { height: () => 0, shore: () => 5000 }, frames: number[][] = [];
  for (let i = 0; i < seconds * 30; i++) frames.push(battleBlocks(s, flat as never, i / 30).flatMap((q) => [q.x / K, q.y / K, q.z / K, -q.h, q.pitch ?? 0, q.roll ?? 0, q.L / K, q.W / K, q.H / K, (q.front ?? 1) > 0.5 && !(q.fallen! > 0.3) ? 1 : 0, q.fallen ?? 0, q.side === "rome" ? 1 : 0, q.act!.kind === "rider" ? 3 : 0].map((v) => Math.round(v * 1000) / 1000)));
  console.log(name, battleProblems(s), "a block is", frames[0]![6], "wide, fallen", frames.at(-1)!.filter((_, i) => i % 13 === 10).filter((v) => v > 0.5).length);
  writeFileSync(`${process.argv[2]}/${name}.json`, JSON.stringify({ n: frames[0]!.length / 13, frames }));
};
const unit = (id: string, kind: string, x: number, y: number, facing: number) => ({ id, group: id[0] === "r" ? "red" : "green", piece: kindOf(kind), blocks: kind === "horse" ? 12 : 25, files: kind === "horse" ? 4 : 5, at: [-y * K, x * K] as [number, number], facing });
make("today", S, {
  meet: [{ units: ["c0", "c1", "c2"], on: ["r0", "r1", "r2"], contact: "k +10.6" }, { units: ["h"], on: ["r2"], from: "left", contact: "k +21.4" }],
  ends: [{ units: ["r2"], at: "k +25.5", how: "flee" }, { units: ["r1"], at: "k +30", how: "flee" }, { units: ["r0"], at: "k +33.5", how: "flee" }],
  losses: Object.fromEntries(FIGHT.units.map((u) => [u.id, u.lose?.n ?? 0])),
} as unknown as Partial<Battle>, FIGHT.units.map((u) => (u.side === "R" ? unit(u.id, u.kind, 50, u.way[0]![1], 180) : unit(u.id, u.kind, u.way[0]![0], u.way[0]![1], 0))));
make("march-today", 12, { steps: [{ at: "k +0.8", units: ["a"], do: "march", to: [[0, -45 * K]] }] } as unknown as Partial<Battle>, [unit("a", "foot", -150, 0, 0)]);
