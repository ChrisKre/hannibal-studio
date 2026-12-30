/**
 * Several commanders at one place (#773). Those of one side share one pole: whose group the scene names first has his flag on
 * top, the others hang below as pennants with their names, and the pole grows by them. Banners of different sides step apart to
 * the left and right, and their poles lean apart like a fan. All of it follows from where they stand now, bit by bit with the distance, so armies that meet or part
 * carry their flags to the pole or away from it and nothing jumps.
 */
import type { Pair } from "../../scene/model.ts";
import { REALMS, type Side } from "../../scene/settings.ts";
import { BANNER, COMMANDERS, type LeaderStand } from "./index.ts";

/** A pennant's strip: how large it is for its cloth, and its middle's height in widths of the cloth. */
export const PENNANT = { side: 0.028, strip: 1.7, y: 1.08 };
/** In shares of the picture's width: nearer than the first they share a pole, farther than the second each has his own. */
const SHARE = [0.05, 0.095] as const;
/** From the top of a pennant's cloth to that of the next, and where its cloth's top is, in its widths. */
const [PITCH, HEAD] = [1.74, 2.3];
/** Where the strip under a commander's own flag ends, small and large, and the pole left free above the ground, in his widths. */
const [UNDER, FREE] = [[0.42, 0.52], 0.14] as const;

/** How far the poles of enemies lean apart, and by how much of a width less they then have to step apart. */
const APART = { tilt: (8 * Math.PI) / 180, saves: 0.22 };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const soft = (v: number) => ((v = clamp(v)), v * v * (3 - 2 * v));
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const sideOf = (l: LeaderStand): Side => COMMANDERS[l.person]!.side;

/** `wide`: the picture's width in metres; `lean`: how much shorter a way to the north looks than one to the east; `foot`: how high a banner stands at a place. */
export function gather(list: readonly LeaderStand[], wide: number, lean: number, foot: (x: number, y: number, side: number) => number): LeaderStand[] {
  if (list.length < 2) return [...list];
  // Who hangs on whose pole, and how far he is there.
  const on: { chief: number; share: number }[] = [];
  for (const [i, l] of list.entries()) {
    let best = { chief: i, share: 0 };
    for (const [k, c] of list.slice(0, i).entries()) {
      if (sideOf(c) !== sideOf(l) || on[k]!.share > 0.5) continue;
      const far = Math.hypot(l.x - c.x, (l.y - c.y) * lean) / wide;
      // Whom the story is about keeps his own pole beside one it is not about.
      const share = soft((SHARE[1] - far) / (SHARE[1] - SHARE[0])) * (1 - clamp(l.large - c.large)) * c.alpha;
      if (share > best.share) best = { chief: k, share };
    }
    on.push(best);
  }
  // The poles that stay step apart where their flags would cover each other.
  const x = list.map((l) => l.x);
  const tilt = list.map(() => 0);
  const pairs = list.flatMap((a, i) => list.slice(i + 1).map((b, k) => ({ a, b, i, j: i + 1 + k }))).flatMap(({ a, b, i, j }) => {
    const own = (1 - on[i]!.share) * (1 - on[j]!.share) * Math.min(a.alpha, b.alpha);
    const tall = Math.max(a.side, b.side) * BANNER.tall;
    const by = own * soft((1 - (Math.abs(a.y - b.y) * lean) / tall) / 0.35);
    if (by <= 0) return [];
    const foes = sideOf(a) !== sideOf(b);
    // Rome stands to the left where two share a place; two that pass through one another change sides within a short way.
    const need = (p: LeaderStand, q: LeaderStand) => p.side * BANNER.right + q.side * BANNER.left - (foes ? APART.saves * (p.side + q.side) : 0);
    const lean0 = sideOf(a) === REALMS[1] || sideOf(b) !== REALMS[1] ? 1 : -1;
    const way = clamp(((b.x - a.x) / need(a, b) + 0.15 * lean0) / 0.15 / 2 + 0.5) * 2 - 1;
    const gap = way >= 0 ? way * need(a, b) : way * need(b, a);
    if (foes) {
      const push = by * way * soft((1.25 - Math.abs(b.x - a.x) / need(a, b)) / 0.5) * APART.tilt;
      for (const [k, v] of [[i, push], [j, -push]] as const) tilt[k] = Math.min(APART.tilt, Math.max(-APART.tilt, tilt[k]! + v));
    }
    // Of one side only the second steps aside: whoever stood there first stays.
    return [{ i, j, by, gap, way, first: foes ? 0.5 : 0 }];
  });
  for (let n = 0; n < 12; n++) for (const { i, j, by, gap, way, first } of pairs) {
    const lack = way >= 0 ? Math.max(0, gap - (x[j]! - x[i]!)) : Math.min(0, gap - (x[j]! - x[i]!));
    x[i]! -= lack * by * first;
    x[j]! += lack * by * (1 - first);
  }
  // The pennants under each other, and how far the pole grows.
  const hung = list.map(() => 0);
  const slot = list.map((_, i) => {
    const { chief, share } = on[i]!;
    const at = hung[chief]!;
    hung[chief]! += share * list[i]!.alpha;
    return at;
  });
  const size = PENNANT.side * wide;
  const under = (l: LeaderStand) => mix(UNDER[0], UNDER[1], l.large) * l.side;
  const lift = list.map((l, i) => Math.max(0, hung[i]! * PITCH * size + Math.min(1, hung[i]!) * FREE * l.side - under(l)));
  const feet = list.map((l, i) => (x[i] === l.x ? l.z : foot(x[i]!, l.y, l.side)));
  return list.map((l, i) => {
    const { chief, share } = on[i]!;
    const leans = tilt[i] ? { tilt: tilt[i]! } : {};
    if (!share) return { ...l, x: x[i]!, z: feet[i]!, ...leans, ...(lift[i] ? { lift: lift[i]! } : {}) };
    const c = list[chief]!;
    const up = lift[chief]! + under(c) - slot[i]! * PITCH * size - HEAD * size;
    return { ...l, x: mix(x[i]!, x[chief]!, share), y: mix(l.y, c.y, share), z: mix(feet[i]!, feet[chief]!, share), side: mix(l.side, size, share), go: mix(l.go, c.go, share), swing: [0, 1].map((k) => mix(l.swing?.[k] ?? 0, c.swing?.[k] ?? 0, share)) as Pair, shared: share, lift: mix(lift[i]!, up, share), tilt: mix(tilt[i]!, tilt[chief]!, share) };
  });
}
