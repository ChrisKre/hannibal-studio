/** The studio's own fight (src/scene/battle.ts, men.ts, and the arithmetic of `men` in src/web/troops.ts) with the same order, as poses in metres of a man of 1.75 m. */
import { type Battle, battleBlocks, battleProblems, LENGTH } from "../../../src/scene/battle.ts";
import { H, MEN_TALL } from "../../../src/scene/blocks.ts";
import { manAt, noise } from "../../../src/scene/men.ts";
import { resolve, type SceneFile, type Script } from "../../../src/scene/model.ts";
import { POSE } from "./sim.ts"; import { FIGHT, SECONDS } from "./scene.ts";
const S = 1.75 / (((LENGTH * 1.17) / 2) * MEN_TALL), TAU = 2 * Math.PI;
const m = (v: number) => v / S;
const script = { title: "t", beats: [{ id: "k", text: "Sie kämpfen.", see: "They fight", pace: { seconds: SECONDS + 4, sentences: [0] } }] } as unknown as Script;
const losses = (id: string) => FIGHT.find((o) => o.id === id)!.lose!;
const battle = { id: "b", from: "k", at: [0, 0], ahead: 90, version: 3, assume: "invented",
  units: FIGHT.map((o) => ({ id: o.id, group: o.side ? "blue" : "red", blocks: 24, files: 6, at: [-m(o.at[1]), m(o.at[0])], facing: o.side ? 180 : 0 })),
  steps: [
    ...["1", "2", "3"].map((k) => ({ at: "k +0.5", units: ["r" + k], do: "attack", on: ["b" + k] })),
    ...["1", "2", "3"].map((k) => ({ at: "k +7", units: ["b" + k], do: "attack", on: ["r" + k] })),
    // Four men to a block.
    ...["b1", "b2", "b3"].map((u) => ({ at: "k +15", units: [u], do: "lose", blocks: Math.round(losses(u).men / 4), until: "k +34" })),
    ...["r1", "r2", "r3"].map((u) => ({ at: "k +15", units: [u], do: "lose", blocks: Math.round(losses(u).men / 4), until: "k +34" })),
    ...["b1", "b2", "b3"].map((u) => ({ at: "k +18", units: [u], do: "give", lengths: 1.2, until: "k +33" })),
    ...[["b3", 34], ["b2", 36], ["b1", 37.5]].map(([u, t]) => ({ at: `k +${t}`, units: [u], do: "flee", ways: [[[0, m(60)], [0, m(400)]]] })),
  ] } as unknown as Battle;
const file = { format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" }, camera: [{ at: "k", look: [0, 0], width_km: 4 }], texts: [],
  groups: ["red", "blue"].map((id) => ({ id, element: "counter.foot", side: id === "red" ? "rome" : "gauls", count: 1, basis: "invented", keys: [{ at: "k", points: [[0, 0]], alpha: 1 }] })), battles: [battle] } as unknown as SceneFile;
const s = resolve(file, script, null), plain = { height: () => 0, shore: () => 5000 };
export const problems = () => battleProblems(s);
export function today(t: number, out: Float32Array): void {
  const blocks = battleBlocks(s, plain, t, "men");
  blocks.forEach((q, n) => {
    const act = q.act!, front = q.front ?? 1, step = (q.L * 1.17) / 2, tall = step * MEN_TALL, id = n, { go, war, walked, lunge, flee } = act;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const k = act.id * 4 + a * 2 + b;
      const u = (a - 0.5 + (H(k, 5) - 0.5) * 0.36) * step, v = (b - 0.5 + (H(k, 6) - 0.5) * 0.36) * step, first = a === 1 ? 1 : 0.35;
      const own = manAt(act.then!, { dead: act.dead ?? -1, fled: act.fled ?? -1, war, front, L: q.L, step }, k, u, v, a === 1, t), low = own.low;
      const beat = t * (0.85 + 0.4 * H(k, 11)) + 9 * H(k, 12);
      const cut = war * (1 - low) * Math.max(lunge * first, front * first * Math.max(0, Math.sin(beat * TAU * 0.55)) ** 6);
      const h = own.h + (H(k, 7) - 0.5) * (0.22 + 0.5 * war * (1 - go)) + 0.12 * noise(t * 0.5, k);
      const [x, y] = [own.x + cut * 0.22 * step * Math.cos(q.h), own.y - cut * 0.22 * step * Math.sin(q.h)];
      const phase = (walked / (tall * 0.42) + H(k, 8) * 2) * Math.PI, sw = Math.sin(phase * own.gait) * 0.62 * go * (own.gait === -1 ? 0.6 : 1);
      const [X, Y, hh] = [x * S, y * S, -h], [c, r] = [Math.cos(hh), Math.sin(hh)], T = 1.75;
      const foot = (z: number, ang: number): number[] => { const f = Math.sin(ang) * 0.45 * T, side = -z * 0.085 * T; return [X + c * f - r * side, Y + r * f + c * side, (1 - Math.cos(ang)) * 0.45 * T]; };
      const bob = Math.abs(Math.cos(phase)) * 0.035 * go * T;
      const pitch = 1.35 - 1.2 * war * (a === 0 && !front ? 0.35 : 1);
      out.set([X, Y, hh, 0.1 * go + 0.2 * flee + 0.22 * cut, 0, low, hh + Math.PI / 2 * (H(k, 9) < 0.5 ? -1 : 1), ...foot(-1, sw), ...foot(1, -sw), war * 0.75, 0, cut, clampPitch(pitch), go, flee, H(k, 13), 0, 0], (id * 4 + a * 2 + b) * POSE);
      void bob;
    }
  });
}
const clampPitch = (p: number) => Math.max(0, Math.min(1, (1.35 - p) / 1.2));
