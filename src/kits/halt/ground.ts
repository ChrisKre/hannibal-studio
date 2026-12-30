/** The camp and its men at a second (plan.ts), in the ground's metres: ditch, bank, stakes, tents, fires, wood, laid-down arms, and what every man does. */
import { COLOURS } from "../../scene/settings.ts";
import { column, flames } from "../fire/index.ts";
import { ease, type Ground, type Part, type Soldier, type Stand } from "../kit.ts";
import type { HaltNow } from "./index.ts";
import { onRing, type Plan, planOf, seenAt } from "./plan.ts";

const CLOTH = ["#a8987a", "#9a8b6e", "#b3a384", "#8c7d62"];
const [WOOD, POLE, EARTH, DITCH, LOG, ASH] = ["#6b4a2e", "#4a3524", "#6d5c40", "#1d1812", "#8a6238", "#17130f"];
/** The soil's line lies so many of its own units from the middle (src/web/block-land.ts). */
const SOIL = 53;

/** The plans, kept with the lists of men they were made from. */
const plans = new WeakMap<readonly Soldier[], Map<string, Plan>>();
function planFor(now: HaltNow, { H, soldiers }: Ground, man: number): Plan {
  const horse = now.patrol.map((g) => soldiers!(g, now.from));
  const lists = [...now.groups.map((g) => soldiers!(g, now.from)), ...horse];
  let by = plans.get(lists[0]!);
  if (!by) plans.set(lists[0]!, (by = new Map()));
  const key = `${man} ${JSON.stringify(now)}`;
  let p = by.get(key);
  if (!p) {
    const own = (q: { x: number; y: number }): [number, number] => [(q.x - now.on[0]) / man, (q.y - now.on[1]) / man];
    const before = lists.flat().map((q) => ((at) => ({ ...q, x: at[0], y: at[1] }))(own(q)));
    const after = new Map([...now.groups, ...now.patrol].flatMap((g) => soldiers!(g, now.to)).map((q) => [q.id, own(q)]));
    by.set(key, (p = planOf(now, before, after, now.wood.map(([x, y]) => own({ x, y })), new Set(horse.flat().map((q) => q.id)), H)));
  }
  return p;
}

export const standHalt: Stand<HaltNow> = (out, now, ground) => {
  const { H, t, height, soldiers } = ground;
  const first = soldiers?.(now.groups[0]!, now.from)[0];
  // In a look without single men nobody can leave the ranks.
  if (!first) return;
  const k = first.tall;
  const p = planFor(now, ground, k);
  const R = now.reach;
  const at = (x: number, y: number): [number, number] => [now.on[0] + x * k, now.on[1] + y * k];
  const put = (shape: Part["shape"], x: number, y: number, up: number, size: [number, number, number], colour: string, shade = 1, h = 0, lean?: Part["up"]) => {
    const [X, Y] = at(x, y);
    out.parts.push({ shape, x: X, y: Y, z: height(X, Y) + up * k, h, ...(lean ? { up: lean } : {}), L: size[0] * k, H: size[1] * k, W: size[2] * k, colour, shade });
  };
  out.soil.push({ x: now.on[0], y: now.on[1], k: ((now.palisade ? R : R - 1) * k) / SOIL, square: false, worn: 0.55 * ease((t - now.from - 3) / (now.done - now.from)) });

  // Ditch and bank, where they have dug; the stakes on it.
  if (now.palisade)
    for (const [i, q] of p.dug.entries()) {
      const u = ease((t - q.from) / (q.to - q.from));
      if (u <= 0) continue;
      const [a, b] = [onRing(q.a - 0.01, 0, R), onRing(q.a + 0.01, 0, R)];
      const h = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      put("box", ...onRing(q.a, 1.25, R), 0.03, [0.78, 0.1, 1.1 * (0.35 + 0.65 * u) * (0.85 + 0.3 * H(i, 6))], DITCH, 1, h);
      put("box", ...onRing(q.a, 0.1, R), 0.16 * u, [0.8, (0.3 + 0.14 * H(i, 8)) * u, 0.75 + 0.35 * H(i, 9)], EARTH, 0.5 + 0.28 * H(i, 5), h + 0.3 * (H(i, 4) - 0.5));
    }
  for (const q of p.stakes) {
    const u = ease((t - q.at) / 0.6);
    if (u <= 0) continue;
    const tall = 1.25 + 0.45 * H(q.j, 2);
    const lean = Math.hypot(1, 0.28);
    put("stake", ...onRing(q.a, 0.1, R), 0.3 + (tall / 2 - 0.2) * u, [0.28, tall * u, 0.28], WOOD, 0.75 + 0.5 * H(q.j, 3), 0, [(0.28 * Math.cos(q.a)) / lean, 1 / lean, (-0.28 * Math.sin(q.a)) / lean]);
  }
  for (const [i, q] of p.logs.entries()) if (t >= q.from && t < q.to) put("pole", q.x, q.y, 0.12, [0.17, 1.9, 0.17], LOG, 0.8 + 0.4 * H(i, 7), 0, [Math.cos(q.h), 0.02, Math.sin(q.h)]);

  // A tent goes up from a cloth on the ground, and comes down to one that is rolled up and taken away.
  const cloth = (up: number, down: number) => ({ high: ease((t - up) / 1.8) * (1 - ease((t - down) / 1.3)), wide: ease((t - up + 1.5) / 1) * (1 - ease((t - down - 1.3) / 0.9)) });
  for (const [i, q] of p.tents.entries()) {
    const { high, wide } = cloth(q.up, q.down);
    if (wide > 0.02) put("tent", q.x, q.y, 0.02, [2.5 * q.s * (0.5 + 0.5 * wide), 0.12 + 1.45 * q.s * high, 2.1 * q.s * wide], CLOTH[i % 4]!, 1, q.h);
  }
  const { high, wide } = cloth(p.chief.up, p.chief.down);
  const colours = COLOURS[first.side]!;
  if (wide > 0.02) {
    put("box", p.chief.x, p.chief.y, 0.5 * high, [3.1, 0.05 + high, 3.4 * wide], CLOTH[2]!, 1, p.chief.h);
    put("tent", p.chief.x, p.chief.y, high, [3.7, 0.12 + 1.5 * high, 4 * wide], colours.top, 0.85, p.chief.h);
  }
  const flag = ease((t - now.from - 4) / 1.2) * (1 - ease((t - now.to + 1) / 1));
  if (flag > 0) {
    const [x, y] = [p.chief.x * 1.62, p.chief.y * 1.62];
    put("pole", x, y, 2.6 * flag, [0.2, 5.2 * flag, 0.2], POLE);
    if (flag > 0.6) {
      const wind = 0.12 * Math.sin(2.3 * t);
      put("box", x + 1.25, y, 4.4 * flag, [2.5, 1.35, 0.1], colours.top, 1.5, wind);
      put("box", x + 1.25, y, 4.4 * flag, [2.5, 0.32, 0.14], colours.mark, 1, wind);
    }
  }

  for (const [i, q] of p.fires.entries()) {
    const burns = ease((t - q.from) / 1.5) * (1 - ease((t - q.to) / 2.5));
    if (t > q.from) for (const turn of [0, 0.52, 1.05]) put("box", q.x, q.y, 0.01, [0.68, 0.05, 0.62], ASH, 2.2, i + turn);
    const [x, y] = at(q.x, q.y);
    const z = height(x, y);
    const id = 700 + 31 * i + 7 * ground.i;
    if (burns > 0.02) {
      const lamps = out.glows.length;
      flames(out, H, t, x, y, z + 0.1 * k, 0.62 * k * burns, id, burns);
      if (!p.lit.includes(i)) out.glows.length = lamps;
    }
    // Thin smoke; it stands a little longer than the fire.
    const smokes = ease((t - q.from - 0.5) / 3) * (1 - ease((t - q.to - 1) / 5));
    if (smokes > 0.02) column(out.smoke, H, t, x, y, z + 0.9 * k, 0.55 * k, 6.5 * k, id, 0.34 * smokes);
  }
  const tilt = 0.35;
  for (const q of p.arms)
    if (t >= q.from && t < q.to) {
      const [X, Y] = at(q.x, q.y);
      const [c, s] = [Math.cos(q.h), Math.sin(q.h)];
      (out.shields ??= []).push({ side: q.side, x: X, y: Y, z: height(X, Y) + 0.13 * k, out: [c * tilt, s * tilt, 1], long: [-s, c, 0], tall: k });
    }

  const men = (out.busy ??= new Map());
  for (const w of p.ways) {
    const q = seenAt(w, t);
    const [x, y] = at(q.x, q.y);
    if (q.back) {
      men.set(w.id, { x, y, h: q.h, walked: q.walked * k, go: 0, work: "stand", busy: 0, armed: true, there: 1, back: true });
      continue;
    }
    men.set(w.id, { x, y, h: q.h, walked: q.walked * k, go: Math.min(1, q.pace / 0.8), work: q.work, busy: q.busy, armed: q.armed, there: q.there });
    // A trunk on his shoulder, along his way.
    if (q.carries) out.parts.push({ shape: "pole", x: x + 0.16 * k * Math.sin(q.h), y: y + 0.16 * k * Math.cos(q.h), z: height(x, y) + 0.88 * k, h: 0, up: [Math.cos(q.h), 0.1, Math.sin(q.h)], L: 0.2 * k, H: 2.1 * k, W: 0.2 * k, colour: LOG, shade: 1.15 });
  }
};
