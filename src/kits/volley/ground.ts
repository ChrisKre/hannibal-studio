/** A volley over the ground: each javelin at its man's shoulder, on its arc, and where it sticks. */
import { ease, type Part, type Soldier, type Stand } from "../kit.ts";
import { VOLLEY, type VolleyNow, type Weapon } from "./index.ts";

/** East, north, up. */
type V3 = [number, number, number];
/** In heights of the man who throws: how long shaft and iron are, how thick. Longer and much stouter than in life, or nobody would see them. */
const MADE: Record<Weapon, { shaft: number; iron: number; thick: number; wood: string }> = {
  javelin: { shaft: 1.35, iron: 0.32, thick: 0.095, wood: "#f0d6a2" },
  pilum: { shaft: 1.1, iron: 0.75, thick: 0.1, wood: "#f0d6a2" },
  arrow: { shaft: 0.85, iron: 0.16, thick: 0.07, wood: "#dcb987" },
};
/** Beside small men they are drawn as for a man so many layout units tall. */
const LEAST = 11;
const [IRON, FEATHER] = ["#5b6167", "#fbf3dc"];
/** How high an arc goes for its distance, and at most, in heights of a man. */
const ARC: Record<Weapon, [number, number]> = { javelin: [0.2, 9], pilum: [0.2, 9], arrow: [0.34, 14] };
/** The shares of a body, nearest to the foe first, that throw and that are struck; and among how many of these, nearest to him, a man picks his foe. */
const [THROW, STRUCK, BEFORE] = [0.4, 0.45, 0.22];

const unit = ([x, y, z]: V3): V3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
/** Part of the way from one direction to another. */
const toward = (a: V3, b: V3, u: number): V3 => unit([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
/** The share of a body that stands nearest to any of these places, at least one man. */
function nearest(l: readonly Soldier[], to: readonly { x: number; y: number }[], share: number): Soldier[] {
  const far = l.map((q) => {
    let least = Infinity;
    for (const p of to) least = Math.min(least, (q.x - p.x) ** 2 + (q.y - p.y) ** 2);
    return { q, least };
  });
  return far.sort((a, b) => a.least - b.least || (a.q.id < b.q.id ? -1 : 1)).slice(0, Math.max(1, Math.ceil(share * l.length))).map((a) => a.q);
}
const fit = (l: readonly Soldier[]) => l.filter((q) => q.low < 0.2 && !q.flees);
/** The front of a body towards another one, kept for as long as the same two lists of men are asked for. */
const fronts = new WeakMap<readonly Soldier[], WeakMap<readonly object[], Soldier[]>>();
function front(body: readonly Soldier[], to: readonly { x: number; y: number }[], share: number): Soldier[] {
  let of = fronts.get(body);
  if (!of) fronts.set(body, (of = new WeakMap()));
  let l = of.get(to);
  // Every third man tells where the other body stands.
  if (!l) of.set(to, (l = to.length ? nearest(fit(body), to.length > 9 ? to.filter((_, i) => i % 3 === 0) : to, share) : []));
  return l;
}

export const standVolley: Stand<VolleyNow> = (out, v, { H, t, mpu, height, shore = () => Infinity, soldiers = () => [], i }) => {
  const made = MADE[v.weapon];
  const chance = (k: number, j: number) => H(k + 151 * i, 300 + j);
  const place = v.on ? [{ x: v.on[0], y: v.on[1] }] : [];
  /** Draws it with its point at `tip`, `d` the way it looks; `bend`: which way the shaft looks once the iron is bent. */
  const put = (tip: V3, d: V3, tall: number, shown = 1, bend: V3 = d) => {
    const [iron, shaft, thick] = [made.iron * tall * shown, made.shaft * tall * shown, made.thick * tall];
    const part = (shape: Part["shape"], c: V3, way: V3, long: number, wide: number, colour: string, shade: number) =>
      out.parts.push({ shape, x: c[0], y: c[1], z: c[2], h: 0, up: [way[0], way[2], -way[1]], L: wide, H: long, W: wide, colour, shade });
    const back = (p: V3, way: V3, s: number): V3 => [p[0] - way[0] * s, p[1] - way[1] * s, p[2] - way[2] * s];
    const joint = back(tip, d, iron);
    part("stake", back(tip, d, iron / 2), d, iron, 0.8 * thick, IRON, 1);
    part("pole", back(joint, bend, shaft / 2), bend, shaft, thick, made.wood, 1.35);
    if (v.weapon === "arrow") part("pole", back(joint, bend, 0.88 * shaft), bend, 0.2 * shaft, 2.4 * thick, FEATHER, 1.3);
  };

  for (const { k, leaves, strikes } of v.shots) {
    const throwers = front(soldiers(v.shooters, leaves), v.target ? soldiers(v.target, leaves) : place, THROW);
    if (!throwers.length) continue;
    // One after another through the body, so that two never throw from one place while others stand idle.
    const order = Math.floor((k * 0.618034 + chance(1, 0)) * throwers.length) % throwers.length;
    const man = throwers[order]!;
    const tall = man.tall;
    /** What its own length is counted in. */
    const big = Math.max(tall, LEAST * mpu);
    // Over his shoulder.
    const from: V3 = [man.x, man.y, man.z + 1.05 * tall];

    // Whom or what it strikes, once and for all: the men as they stand when it comes down.
    const foes = v.target ? front(soldiers(v.target, strikes), soldiers(v.shooters, strikes), STRUCK) : [];
    const before = foes.length ? nearest(foes, [man], BEFORE) : [];
    if (v.target && !foes.length) continue;
    const foe = before[Math.floor(chance(k, 1) * before.length)];
    const base: [number, number] = foe ? [foe.x, foe.y] : v.on!;
    const far = Math.hypot(base[0] - from[0], base[1] - from[1]) || 1;
    const [ax, ay] = [(base[0] - from[0]) / far, (base[1] - from[1]) / far];
    // A few men in a boat do not catch them all.
    const hits = !!foe && chance(k, 2) < Math.min(0.6, (3 * foes.length) / v.count);
    let to: V3;
    if (hits) to = [base[0] - 0.24 * tall * ax, base[1] - 0.24 * tall * ay, foe.z + 0.62 * foe.tall];
    else {
      // Short of him or between two; round a place it scatters more.
      const wide = foe ? 1.3 * tall : 0.08 * far + 2.5 * tall;
      const [short, aside] = foe ? [(0.5 + 2.6 * chance(k, 3)) * tall, (chance(k, 4) - 0.5) * 2 * wide] : [(chance(k, 3) - 0.5) * 2 * wide, (chance(k, 4) - 0.5) * 2 * wide];
      const [x, y] = [base[0] - ax * short - ay * aside, base[1] - ay * short + ax * aside];
      to = [x, y, height(x, y)];
    }

    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const arc = Math.min(ARC[v.weapon][0] * long, ARC[v.weapon][1] * tall);
    const on = (u: number): V3 => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u + 4 * arc * u * (1 - u)];
    /** Where it looks: along its way, a real javelin flies like that; on a slope too. */
    const looks = (u: number): V3 => unit([to[0] - from[0], to[1] - from[1], to[2] - from[2] + 4 * arc * (1 - 2 * u)]);
    // Its middle, not its point, leaves the hand.
    const ahead = 0.5 * (made.shaft + made.iron) * big;
    const tipAt = (p: V3, d: V3, s = ahead): V3 => [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s];

    if (t < leaves) {
      // Lifted: it comes up, he draws back his arm and throws.
      const now = soldiers(v.shooters, Math.min(leaves, t)).find((q) => q.id === man.id);
      if (!now || now.low > 0.2) continue;
      const u = 1 - (leaves - t) / VOLLEY.lift[v.weapon];
      const d = looks(0);
      const pull = u < 0.7 ? -0.42 * ease(u / 0.7) : -0.42 + 0.42 * ease((u - 0.7) / 0.3);
      put(tipAt([now.x, now.y, now.z + (0.75 + 0.3 * ease(u / 0.4)) * tall], d, ahead + pull * tall), d, big, ease(u / 0.25));
      continue;
    }
    if (t < strikes) {
      const u = (t - leaves) / (strikes - leaves);
      // In the end its point is where it strikes.
      put(tipAt(on(u), looks(u), ahead * (1 - u)), looks(u), big);
      continue;
    }
    const since = t - strikes;
    const shown = 1 - ease((since - v.stuck) / VOLLEY.goes);
    if (shown <= 0.02) continue;
    const d = looks(1);
    // It quivers, then it is still.
    const shake = 0.16 * Math.exp(-5 * since) * Math.sin(38 * since);
    if (hits) {
      // It stays in his shield, wherever he goes, and falls with him.
      const him = soldiers(v.target!, t).find((q) => q.id === foe.id);
      if (!him) continue;
      const tip: V3 = [him.x + to[0] - foe.x, him.y + to[1] - foe.y, him.z + (0.62 * (1 - him.low) + 0.12 * him.low) * him.tall];
      const hangs = unit([ax, ay, v.weapon === "pilum" ? 0.75 : 0.12]);
      const sinks = v.weapon === "arrow" ? 0 : ease(since / 0.7);
      const flat = unit([ax, ay, -0.1]);
      const now = toward(d, flat, him.low);
      put(tip, now, big, shown, him.low > 0.5 ? now : toward([now[0], now[1], now[2] + shake], hangs, sinks));
    } else if (shore(to[0], to[1]) <= 0) {
      // The water swallows it.
      const gone = ease(since / 0.5);
      if (gone < 1) put(tipAt(to, d, 0), d, big, 1 - gone);
    } else {
      const s = unit([d[0], d[1], Math.min(d[2], -0.55)]);
      put(tipAt(to, s, 0.12 * big), toward(s, [s[0], s[1], s[2] + shake], 1), big, shown);
    }
  }
};
