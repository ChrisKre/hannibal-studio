/** The camp and its men at a second (plan.ts), in the ground's metres: ditch, bank, stakes, tents, fires, wood, laid-down arms, and what every man does. */
import { COLOURS } from "../../scene/settings.ts";
import { column, flames } from "../fire/index.ts";
import { ease, type Ground, type Part, type Soldier, type Stand } from "../kit.ts";
import type { Pair } from "../../scene/model.ts";
import { type HaltNow, SMALL } from "./index.ts";
import { onRing, type Plan, planOf, seenAt } from "./plan.ts";

const CLOTH = ["#a8987a", "#9a8b6e", "#b3a384", "#8c7d62"];
const [WOOD, POLE, EARTH, DITCH, LOG, ASH] = ["#6b4a2e", "#4a3524", "#6d5c40", "#1d1812", "#8a6238", "#17130f"];
/** The soil's line lies so many of its own units from the middle (src/web/block-land.ts). */
const SOIL = 53;

/** A camp as it lies on the ground: its plan, its middle in metres, its reach in heights. */
interface Laid {
  plan: Plan;
  on: Pair;
  reach: number;
  done: number;
  /** On the map: men and animals, their places in heights from the middle, and from when until when they stand there. */
  beside?: { id: string; p: Pair; span: Pair }[];
}
/** The plans, kept with the lists of men they were made from. */
const plans = new WeakMap<readonly Soldier[], Map<string, Laid>>();
const mean = (l: readonly { x: number; y: number }[]): Pair => [l.reduce((n, q) => n + q.x, 0) / l.length, l.reduce((n, q) => n + q.y, 0) / l.length];
/** Seconds between two looks at men who come and go, and how far beyond the halt the last of a long column is looked for. */
const [LOOK, LATE] = [0.5, 30];
/** On the map: farther from the middle of the army, in heights of a man, nobody belongs to its camp. */
const BAND = 20;
/** On the map: seconds a man takes to grow as small as the camp when he has come, and as large as the army when he marches off. */
const [SHRINK, GROW] = [1.8, 4];

/** Close ground: the bodies stand still from `from` to `to`, around the middle the scene names. */
function closeBy(now: HaltNow, on: Pair, { H, soldiers, shore }: Ground, man: number): Laid {
  const horse = now.patrol.map((g) => soldiers!(g, now.from));
  const lists = [...now.groups.map((g) => soldiers!(g, now.from)), ...horse];
  const own = (q: { x: number; y: number }): Pair => [(q.x - on[0]) / man, (q.y - on[1]) / man];
  const before = lists.flat().map((q) => ((at) => ({ ...q, x: at[0], y: at[1] }))(own(q)));
  const after = new Map([...now.groups, ...now.patrol].flatMap((g) => soldiers!(g, now.to)).map((q) => [q.id, own(q)]));
  const dry = (p: Pair) => !shore || shore(on[0] + p[0] * man, on[1] + p[1] * man) > 0.4 * man;
  return { plan: planOf(now, before, after, now.wood.map(([x, y]) => own({ x, y })), new Set(horse.flat().map((q) => q.id)), H, { dry }), on, reach: now.reach, done: now.done };
}

/** The best ground for a camp close to where the army stands: dry, not across a river, not in the high mountains. Without the heights, which the checks do not know: they see the camp the film draws. */
function goodBy(at: Pair, r: number, wide: number, wet: (p: Pair) => boolean, high: Ground["high"], herd: readonly Pair[], men: readonly Pair[]): Pair {
  const ring = Array.from({ length: 12 }, (_, i): Pair => [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)]);
  // Pack animals stay where they stand: the camp must hold them, and as many of the men as it can.
  const worth = (x: number, y: number) => {
    const spots: Pair[] = [[x, y], ...ring.flatMap(([a, b]): Pair[] => [[x + 1.15 * a * r, y + 1.15 * b * r], [x + 0.55 * a * r, y + 0.55 * b * r]])];
    const share = (l: readonly Pair[], bad: (p: Pair) => boolean) => (l.length ? l.filter(bad).length / l.length : 0);
    const out = (k: number) => (p: Pair) => Math.hypot(p[0] - x, 1.12 * (p[1] - y)) > k * wide;
    return 1.5 * share(spots, wet) + share(spots, (p) => !!high?.(...p)) + share(herd, out(0.72)) + 0.4 * share(men, out(0.85)) + 0.12 * (Math.hypot(x - at[0], y - at[1]) / r);
  };
  const near = [at, ...[0.2, 0.35, 0.5].flatMap((k) => ring.map(([a, b]): Pair => [at[0] + a * k * r, at[1] + b * k * r]))];
  return near.map((p) => ({ p, w: worth(...p) })).reduce((a, b) => (b.w < a.w ? b : a)).p;
}

/** The second at which most of the army stands in its camp. */
const middleOf = (now: HaltNow) => now.to - 0.35 * (now.to - now.from);

/** The campaign map: the army comes in unit by unit and goes so again, and its camp lies where it stands. */
function onTheMap(now: HaltNow, { H, chosen, beasts, shore, river, high }: Ground, man: number): Laid {
  const groups = [...now.groups, ...now.patrol];
  const at = (t: number) => new Map(groups.flatMap((g) => chosen!(g, t)).map((q) => [q.id, q]));
  // Where everybody stands while the army rests: the second at which most of them do.
  const middle = middleOf(now);
  // Bands of the army that stay behind somewhere else are its men too, but not of this camp.
  const all = [...at(middle).values()];
  const half = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1]!;
  const core: Pair = now.on ?? [half(all.map((q) => q.x)), half(all.map((q) => q.y))];
  const small = man * now.scale;
  const rest = new Map(all.filter((q) => Math.hypot(q.x - core[0], q.y - core[1]) < BAND * man).map((q) => [q.id, q]));
  const reach = now.reach || Math.min(SMALL, Math.max(6, 0.8 * Math.sqrt(rest.size)));
  const wetAt = (x: number, y: number, by: number) => (!!shore && shore(x, y) < by) || (!!river && river(x, y, middle) < by);
  const herd = groups.flatMap((g) => beasts?.(g, middle) ?? []).filter((q) => Math.hypot(q.x - core[0], q.y - core[1]) < BAND * man);
  const on = now.on ?? goodBy(mean([...rest.values()]), reach * small, reach * man, ([x, y]) => wetAt(x, y, 0.5 * small), high, herd.map((q): Pair => [q.x, q.y]), [...rest.values()].map((q): Pair => [q.x, q.y]));
  const own = (q: { x: number; y: number }): Pair => [(q.x - on[0]) / man, (q.y - on[1]) / man];
  const looks = (from: number, to: number) => Array.from({ length: Math.max(1, Math.ceil((to - from) / LOOK)) + 1 }, (_, i) => from + i * LOOK).map((t) => ({ t, men: at(t) }));
  const [coming, going] = [looks(now.from, Math.min(middle, now.from + LATE)), looks(middle, now.to)];
  const still = (id: string, men: Map<string, { x: number; y: number }>) => ((q) => !!q && Math.hypot(q.x - rest.get(id)!.x, q.y - rest.get(id)!.y) < 0.12 * man)(men.get(id));
  const span = new Map([...rest.keys()].map((id): [string, Pair] => {
    const came = coming.findLastIndex((q) => !still(id, q.men));
    const goes = going.findIndex((q) => !still(id, q.men));
    return [id, [came < 0 ? now.from : coming[came]!.t + LOOK, goes < 0 ? now.to : going[goes]!.t - LOOK]];
  }));
  // Who is ready before his unit goes stays as small as the camp until it does; who does not go at all stays so.
  const later = looks(now.to, now.to + LATE);
  const off = new Map([...rest.keys()].map((id): [string, number] => [id, span.get(id)![1] < now.to ? span.get(id)![1] : (later.find((q) => q.men.has(id) && !still(id, q.men))?.t ?? Infinity) - LOOK]));
  // Pack animals leave with their unit: like the men nearest to them.
  const beside = [...rest].map(([id, q]) => ({ id, p: own(q), span: [span.get(id)![0], off.get(id)!] as Pair }));
  beside.push(...herd.map((q) => ({ id: q.id, p: own(q), span: beside.map((m) => ({ m, d: Math.hypot(m.p[0] - own(q)[0], m.p[1] - own(q)[1]) })).sort((a, b) => a.d - b.d)[0]!.m.span })));
  /** Where most of the army is seen from the camp when it is on its way: there a gate is. */
  const way = (t: number): number[] => {
    const far = [...at(t).values()].filter((q) => rest.has(q.id)).map(own).filter((p) => Math.hypot(...p) > 1.2 * reach && Math.hypot(...p) < 3 * BAND);
    if (far.length < 0.2 * rest.size) return [];
    // Those next to the camp: the way may bend farther on.
    const [x, y] = mean(far.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).slice(0, Math.ceil(0.3 * far.length)).map(([x, y]) => ({ x, y })));
    return [(Math.atan2(x, y) * 180) / Math.PI];
  };
  const first = (l: number[][]) => l.find((q) => q.length) ?? [];
  const steps = [2, 4, 6, 8, 11, 14];
  const [comes, goes] = [first(steps.map((s) => way(now.from - s))), first(steps.map((s) => way(now.to + s)))];
  const gates = now.gates.length ? now.gates : comes.length + goes.length ? [...goes, ...comes] : [180];
  const dry = (p: Pair) => !wetAt(on[0] + p[0] * small, on[1] + p[1] * small, 0.5 * small);
  // Wood lies on both sides of the way, not on it.
  const wood = now.wood.length ? now.wood.map(([x, y]) => own({ x, y })).map((p): Pair => [p[0] / now.scale, p[1] / now.scale]) : [100, 170, 250].map((a) => ((gates[0]! + a) * Math.PI) / 180).map((a): Pair => [Math.sin(a) * (reach + 4.5), Math.cos(a) * (reach + 4)]).filter(dry);
  const before = [...rest.values()].map((q) => ((p) => ({ ...q, x: p[0], y: p[1] }))(own(q)));
  const after = new Map(before.map((q): [string, Pair] => [q.id, [q.x, q.y]]));
  // The camp stands some ten seconds after half of the men have come.
  const come = [...span.values()].map((q) => q[0]).sort((a, b) => a - b)[span.size >> 1]!;
  const done = now.done || Math.min(now.sleep - 2, come + 11);
  const laid = { ...now, gates, reach, done };
  const works = wood.length ? wood : [[0, 0] as Pair];
  return { plan: planOf(laid, before.filter((q) => q.arm !== undefined), after, works, new Set(before.filter((q) => q.rides).map((q) => q.id)), H, { span, dry, beasts: herd.map(own) }), on, reach, done, beside };
}
function laidOf(now: HaltNow, ground: Ground, first: readonly Soldier[], man: number): Laid {
  let by = plans.get(first);
  if (!by) plans.set(first, (by = new Map()));
  const key = `${man} ${JSON.stringify(now)}`;
  let p = by.get(key);
  if (!p) by.set(key, (p = ground.map ? onTheMap(now, ground, man) : closeBy(now, now.on ?? mean(first), ground, man)));
  return p;
}

export const standHalt: Stand<HaltNow> = (out, now, ground) => {
  const { H, t, height, soldiers } = ground;
  // On the map the army is asked for while it stands there: before it comes it may not be in the picture yet.
  const all = (ground.map ? ground.chosen?.(now.groups[0]!, middleOf(now)) : soldiers?.(now.groups[0]!, now.from));
  const first = all?.find((q) => !q.rides) ?? all?.[0];
  // In a look without single men nobody can leave the ranks.
  if (!all || !first) return;
  // On the map a camp keeps its ground, as large as the men were who made it: a wider picture later shows it smaller.
  const man = ground.map ? ground.man!(middleOf(now)) : first.tall;
  const { plan: p, on, reach: R, done, beside } = laidOf(now, ground, all, man);
  const scale = beside ? now.scale : 1;
  const k = man * scale;
  const little = R <= SMALL;
  const at = (x: number, y: number): [number, number] => [on[0] + x * k, on[1] + y * k];
  const put = (shape: Part["shape"], x: number, y: number, up: number, size: [number, number, number], colour: string, shade = 1, h = 0, lean?: Part["up"]) => {
    const [X, Y] = at(x, y);
    out.parts.push({ shape, x: X, y: Y, z: height(X, Y) + up * k, h, ...(lean ? { up: lean } : {}), L: size[0] * k, H: size[1] * k, W: size[2] * k, colour, shade });
  };
  /** What lies on the ground lies along its slope. */
  const slope = (x: number, y: number): Part["up"] => {
    const [X, Y] = at(x, y);
    const e = 0.6 * k;
    const [a, b] = [(height(X - e, Y) - height(X + e, Y)) / (2 * e), (height(X, Y + e) - height(X, Y - e)) / (2 * e)];
    const n = Math.hypot(a, b, 1);
    return [a / n, 1 / n, b / n];
  };
  out.soil.push({ x: on[0], y: on[1], k: ((now.palisade ? R : R - 1) * k) / SOIL, square: false, worn: now.built ? 0.55 : 0.55 * ease((t - now.from - 3) / (done - now.from)) });

  // Ditch and bank, where they have dug; the stakes on it.
  if (now.palisade)
    for (const [i, q] of p.dug.entries()) {
      const u = ease((t - q.from) / (q.to - q.from));
      if (u <= 0) continue;
      const [a, b] = [onRing(q.a - 0.01, 0, R), onRing(q.a + 0.01, 0, R)];
      const h = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      put("box", ...onRing(q.a, 1.25, R), 0.03, [0.78, 0.1, 1.1 * (0.35 + 0.65 * u) * (0.85 + 0.3 * H(i, 6))], DITCH, 1, h, slope(...onRing(q.a, 1.25, R)));
      put("box", ...onRing(q.a, 0.1, R), 0.16 * u, [0.8, (0.3 + 0.14 * H(i, 8)) * u, 0.75 + 0.35 * H(i, 9)], EARTH, 0.5 + 0.28 * H(i, 5), h + 0.3 * (H(i, 4) - 0.5), slope(...onRing(q.a, 0.1, R)));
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
    if (wide > 0.02) put("tent", q.x, q.y, 0.02, [2.5 * q.s * (0.5 + 0.5 * wide), 0.12 + 1.45 * q.s * high, 2.1 * q.s * wide], CLOTH[i % 4]!, 1, q.h, slope(q.x, q.y));
  }
  const { high, wide } = cloth(p.chief.up, p.chief.down);
  const colours = COLOURS[first.side]!;
  if (wide > 0.02) {
    const s = little ? 0.6 : 1;
    put("box", p.chief.x, p.chief.y, 0.5 * s * high, [3.1 * s, (0.05 + high) * s, 3.4 * s * wide], CLOTH[2]!, 1, p.chief.h);
    put("tent", p.chief.x, p.chief.y, s * high, [3.7 * s, (0.12 + 1.5 * high) * s, 4 * s * wide], colours.top, 0.85, p.chief.h);
  }
  // On the map the commander's banner stands over the camp.
  const flag = (ground.map ? 0 : 1) * ease((t - now.from - 4) / 1.2) * (1 - ease((t - now.to + 1) / 1));
  if (flag > 0) {
    const [x, y] = [p.chief.x * 1.62, p.chief.y * 1.62];
    put("pole", x, y, 2.6 * flag, [0.2, 5.2 * flag, 0.2], POLE);
    if (flag > 0.6) {
      const wind = 0.12 * Math.sin(2.3 * t);
      put("box", x + 1.25, y, 4.4 * flag, [2.5, 1.35, 0.1], colours.top, 1.5, wind);
      put("box", x + 1.25, y, 4.4 * flag, [2.5, 0.32, 0.14], colours.mark, 1, wind);
    }
  }

  /** 1 in a close picture, 0 on the campaign map; between them on a wide battlefield. */
  const near = ground.map ? 0 : Math.max(0, Math.min(1, ((ground.size ?? 1) - 0.5) / 0.4));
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
      // From far away a fire stands for many and is drawn big: it must not light the whole camp.
      else for (const g of out.glows.slice(lamps)) Object.assign(g, { alpha: (0.3 + 0.7 * near) * g.alpha, r: (0.8 + 0.2 * near) * g.r });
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
  /** How large a man is who came and goes at these seconds: he and his camp shrink towards its middle, and he grows again on the march. */
  const sizeOf = ([since, until]: Pair) => 1 - (1 - scale) * ease((t - since) / SHRINK) * (1 - ease((t - until) / GROW));
  const spans = new Map(beside?.map((q) => [q.id, q]));
  for (const { id, p: [x, y], span } of beside ?? []) {
    if (t < span[0]) continue;
    const f = sizeOf(span);
    const gone = (1 - scale) * ease((t - span[0]) / SHRINK) * Math.hypot(x, y) * man;
    men.set(id, { x: 0, y: 0, h: 0, walked: gone + (men.get(id)?.walked ?? 0), go: 0, work: "stand", busy: 0, armed: true, there: 1, back: true, shift: [(f - 1) * x * man, (f - 1) * y * man], tall: f });
  }
  for (const w of p.ways) {
    // He has not come yet: he marches with his unit.
    if (t < w.parts[0]!.t0) continue;
    const q = seenAt(w, t);
    const was = men.get(w.id);
    // What he walked in an earlier camp counts on.
    const walked = q.walked * man + (was?.walked ?? 0);
    const f = spans.has(w.id) ? sizeOf(spans.get(w.id)!.span) : 1;
    if (q.back) {
      men.set(w.id, { x: 0, y: 0, h: q.h, walked, go: 0, work: "stand", busy: 0, armed: true, there: 1, back: true, ...(was?.shift ? { shift: was.shift, tall: f } : {}) });
      continue;
    }
    const [x, y] = [on[0] + q.x * man * f, on[1] + q.y * man * f];
    men.set(w.id, { x, y, h: q.h, walked, go: Math.min(1, q.pace / 0.8), work: q.work, busy: q.busy, armed: q.armed, there: q.there, tall: f });
    // A trunk on his shoulder, along his way.
    if (q.carries) out.parts.push({ shape: "pole", x: x + 0.16 * k * Math.sin(q.h), y: y + 0.16 * k * Math.cos(q.h), z: height(x, y) + 0.88 * k, h: 0, up: [Math.cos(q.h), 0.1, Math.sin(q.h)], L: 0.2 * k, H: 2.1 * k, W: 0.2 * k, colour: LOG, shade: 1.15 });
  }
};
