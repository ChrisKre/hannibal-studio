/**
 * Throw-away: looks for glitches in every scene in motion, block by block, from the drawing plan alone (no browser).
 *   node --max-old-space-size=8000 scratch/glitch/find.ts SCENE [fps]
 * Lengths are layout units (1280 across the picture), so a number is what the eye sees.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { blockGround, footing, held } from "../../src/scene/block-ground.ts";
import { type Block, planAt } from "../../src/scene/blocks.ts";
import { loadScene } from "../../src/scene/command.ts";
import { shownSpans } from "../../src/scene/ground-check.ts";
import { momentOf } from "../../src/scene/model.ts";

const root = join(import.meta.dirname, "..", "..");
const [name, f = "30"] = process.argv.slice(2);
const fps = Number(f);
const s = loadScene(root, name!);
const dir = join(root, "data", "cache", "map", s.file.stage);
const stage = JSON.parse(readFileSync(join(dir, "stage.json"), "utf8"));
const g = blockGround(stage, new Uint8Array(readFileSync(join(dir, "relief.bin"))), JSON.parse(readFileSync(join(dir, "rivers.json"), "utf8")));
const on = footing(g);
const beat = (t: number) => { const b = s.beats.find((q) => t >= q.start && t < q.end) ?? s.beats.at(-1)!; return `${b.id} +${(t - b.start).toFixed(1)}`; };
const corners = (b: Block) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([p, q]) => [b.x + (p! * b.L * Math.cos(b.h) + q! * b.W * Math.sin(b.h)) / 2, b.y + (-p! * b.L * Math.sin(b.h) + q! * b.W * Math.cos(b.h)) / 2] as const);
/** How deep two blocks' outlines lie in each other, metres; 0 apart. */
function depth(a: Block, b: Block): number {
  if (Math.hypot(a.x - b.x, a.y - b.y) > (Math.hypot(a.L, a.W) + Math.hypot(b.L, b.W)) / 2) return 0;
  let least = Infinity;
  const [A, B] = [corners(a), corners(b)];
  for (const h of [a.h, a.h + Math.PI / 2, b.h, b.h + Math.PI / 2]) {
    const n = [Math.cos(h), -Math.sin(h)] as const;
    const pr = (c: readonly (readonly [number, number])[]) => c.map((p) => p[0] * n[0] + p[1] * n[1]);
    const [p, q] = [pr(A), pr(B)];
    const o = Math.min(Math.max(...p), Math.max(...q)) - Math.max(Math.min(...p), Math.min(...q));
    if (o <= 0) return 0;
    least = Math.min(least, o);
  }
  return least;
}
type Hit = { from: number; to: number; top: number; at: number };
const hits = new Map<string, Hit[]>();
const note = (k: string, t: number, v: number) => {
  const L = hits.get(k) ?? hits.set(k, []).get(k)!;
  const l = L.at(-1);
  if (l && t - l.to < 0.25) { l.to = t; if (v > l.top) (l.top = v), (l.at = t); }
  else L.push({ from: t, to: t, top: v, at: t });
};
for (const [a, b] of shownSpans(s)) {
  let prev = new Map<string, { b: Block[]; x: number; y: number }>();
  for (let i = 0; a + i / fps < b; i++) {
    const t = a + i / fps;
    const m = momentOf(s, t);
    const v = held(g, m.view, 1920, 1080);
    const now: typeof prev = new Map();
    const whole = new Map<string, Block[]>();
    for (const b of planAt(s, on, t, v, m).blocks) (whole.get(b.of) ?? whole.set(b.of, []).get(b.of)!).push(b);
    for (const k of m.marks) {
      if (k.alpha <= 0.02 || k.element === "raft") continue;
      if (Math.abs(k.x - v.x) / v.mpu > 660 || Math.abs(k.y - v.y) / v.mpu > 400) continue;
      const key = `${k.group}/${k.index}`;
      const p = { blocks: whole.get(key) ?? [] };
      now.set(key, { b: p.blocks, x: k.x, y: k.y });
      const was = prev.get(key);
      if (was && was.b.length === p.blocks.length && k.alpha > 0.3)
        p.blocks.forEach((q, j) => {
          const o = was.b[j]!;
          const own = [k.x - was.x, k.y - was.y];
          const d = Math.hypot(q.x - o.x - own[0]!, q.y - o.y - own[1]!) / v.mpu;
          if (d * fps > 60) note(`jump ${key}`, t, d);
          const turn = Math.abs(Math.atan2(Math.sin(q.h - o.h), Math.cos(q.h - o.h))) * 57.3;
          if (turn * fps > 180) note(`spin ${key} (degrees a frame)`, t, turn);
          if (Math.abs(q.L / o.L - 1) > 0.03 && k.alpha > 0.98) note(`size ${key}`, t, Math.abs(q.L / o.L - 1));
        });
      if (/^counter/.test(k.element) && !on.map) for (const q of p.blocks) {
        // The slab: its underside against the ground at its middle and corners, along its own tilt.
        const bottom = q.z - q.H / 2;
        const up = q.up ?? [0, 1, 0];
        for (const [x, y] of corners(q)) {
          const under = bottom - ((x - q.x) * up[0]! - (y - q.y) * up[2]!) / up[1]!;
          const gap = (under - on.height(x, y)) / v.mpu;
          if (gap > 7) note(`floats ${key}`, t, gap);
          if (gap < -4) note(`sinks ${key}`, t, -gap);
        }
      }
    }
    const L = [...now];
    if (i % 3 === 0) for (let p = 0; p < L.length; p++) for (let q = p; q < L.length; q++) {
      const [ka, A] = L[p]!, [kb, B] = L[q]!;
      let top = 0, n = 0;
      A.b.forEach((x, xi) => B.b.forEach((y, yi) => {
        if (p === q && yi <= xi) return;
        const o = depth(x, y) / v.mpu;
        if (o > 1.2) n++;
        top = Math.max(top, o);
      }));
      if (top > (p === q ? 2.5 : 1.2)) note(`inside ${ka} ${p === q ? "itself" : kb}`, t, top + n / 1000);
    }
    prev = now;
  }
}
for (const [k, L] of [...hits].sort()) for (const h of L) console.log(`${k.padEnd(44)} ${h.from.toFixed(2)}–${h.to.toFixed(2)}  top ${h.top.toFixed(3)} at ${h.at.toFixed(2)} (${beat(h.at)})`);
