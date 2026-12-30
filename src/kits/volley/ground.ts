/** A volley over the ground: each javelin at its man's shoulder, on its arc, and where it sticks; and the shields it nails together. */
import { ease, type Ground, type Part, type Shield, type Soldier, type Stand } from "../kit.ts";
import { beat, type Shot, VOLLEY, type VolleyNow, type Weapon } from "./index.ts";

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

/** Two shields a javelin has nailed together, or one it has gone through where nobody stands near: whose they are, and when they are thrown away. */
interface Pin {
  men: string[];
  drops: number;
}
/** What one javelin does, once and for all: who throws it, at whom, and what becomes of the shield it strikes. */
interface Aim {
  shot: Shot;
  man: Soldier;
  foe?: Soldier;
  hits: boolean;
  pin?: Pin;
}
type Field = Pick<Ground, "H"> & Required<Pick<Ground, "soldiers" | "chosen">>;
const chanceOf = (H: Ground["H"], v: VolleyNow) => (k: number, j: number) => H(k + 151 * v.i, 300 + j);

/** How far from him the next man may stand for one javelin to go through both shields, in heights of a man. */
const BESIDE = 1.1;
/** What every javelin of these volleys does, and by whose shield it hangs. All of them together, in the order they strike: nobody loses his shield twice. */
function aimsOf(all: readonly VolleyNow[], { H, soldiers, chosen }: Field): { of: Map<VolleyNow, Aim[]>; pins: Map<string, Pin> } {
  const of = new Map<VolleyNow, Aim[]>();
  const struck: { v: VolleyNow; a: Aim }[] = [];
  for (const v of all) {
    const chance = chanceOf(H, v);
    const place = v.on ? [{ x: v.on[0], y: v.on[1] }] : [];
    const list: Aim[] = [];
    of.set(v, list);
    for (const shot of v.shots) {
      const { k, leaves, strikes } = shot;
      const throwers = front(chosen(v.shooters, leaves), v.target ? chosen(v.target, leaves) : place, THROW);
      if (!throwers.length) continue;
      // One after another through the body, so that two never throw from one place while others stand idle.
      const man = throwers[Math.floor((k * 0.618034 + chance(1, 0)) * throwers.length) % throwers.length]!;
      const foes = v.target ? front(chosen(v.target, strikes), chosen(v.shooters, strikes), STRUCK) : [];
      if (v.target && !foes.length) continue;
      const before = foes.length ? nearest(foes, [man], BEFORE) : [];
      const foe = before[Math.floor(chance(k, 1) * before.length)];
      // Whom it means, where this picture has them.
      const [him, his] = [named(soldiers(v.shooters, leaves), man), foe && named(soldiers(v.target!, strikes), foe)];
      if (!him || (foe && !his)) continue;
      // A few men in a boat do not catch them all.
      const a: Aim = { shot, man: him, ...(his ? { foe: his } : {}), hits: !!foe && chance(k, 2) < Math.min(0.6, (3 * foes.length) / v.count) };
      list.push(a);
      if (a.hits) struck.push({ v, a });
    }
  }
  const pins = new Map<string, Pin>();
  if (!all.some((v) => v.pins > 0)) return { of, pins };
  struck.sort((p, q) => p.a.shot.strikes - q.a.shot.strikes || p.v.i - q.v.i || p.a.shot.k - q.a.shot.k);
  for (const { v, a } of struck) {
    const [{ k, strikes }, chance] = [a.shot, chanceOf(H, v)];
    let foe = a.foe!;
    const there = chosen(v.target!, strikes);
    // His shield is gone or hangs on another: a javelin that pins comes down on the man nearest to him who still has his; any other goes past him into the ground.
    if (pins.has(foe.id)) {
      const was = named(there, foe)!;
      const next = v.pins > 0 ? nearest(fit(there).filter((q) => q.arm !== undefined && !pins.has(q.id) && Math.hypot(q.x - was.x, q.y - was.y) < 4 * q.tall), [was], 0)[0] : undefined;
      const here = next && named(soldiers(v.target!, strikes), next);
      if (here) a.foe = foe = here;
      else a.hits = false;
    }
    if (!a.hits || foe.arm === undefined || chance(k, 5) >= v.pins) continue;
    const him = named(there, foe)!;
    const [c, s] = [Math.cos(him.h), Math.sin(him.h)];
    let mate: { id: string; far: number } | null = null;
    for (const q of there) {
      if (q.id === him.id || q.arm === undefined || q.low >= 0.2 || q.flees || pins.has(q.id)) continue;
      const [dx, dy] = [q.x - him.x, q.y - him.y];
      const far = Math.hypot(dx, dy);
      // Beside him, not behind.
      if (far < BESIDE * him.tall && Math.abs(dx * c - dy * s) < 0.75 * far && (!mate || far < mate.far)) mate = { id: q.id, far };
    }
    a.pin = { men: mate ? [foe.id, mate.id] : [foe.id], drops: Math.max(beat(strikes + v.holds * (0.7 + 0.6 * chance(k, 6))), strikes + 0.2) };
    for (const id of a.pin.men) pins.set(id, a.pin);
  }
  return { of, pins };
}
/** The volleys of one picture are worked out together, once. */
const aimed = new WeakMap<object, ReturnType<typeof aimsOf>>();
const byId = new WeakMap<readonly Soldier[], Map<string, Soldier>>();
/** The same man in another list. */
function named(l: readonly Soldier[], { id }: { id: string }): Soldier | undefined {
  let m = byId.get(l);
  if (!m) byId.set(l, (m = new Map(l.map((q) => [q.id, q]))));
  return m.get(id);
}

/** How far a shield on an arm leans back (src/web/troops.ts), seconds until two have come together and until one lies, and how much larger than on an arm they are drawn, or nobody would see them. */
const [LEANS, JOINS, FALLS, LARGER] = [0.6, 0.25, 0.55, 1.35];

export const standVolley: Stand<VolleyNow> = (out, v, { H, t, mpu, height, shore = () => Infinity, soldiers = () => [], chosen = soldiers, all = [v] }) => {
  const made = MADE[v.weapon];
  const chance = chanceOf(H, v);
  const field = { H, soldiers, chosen };
  let known = aimed.get(all);
  if (!known) aimed.set(all, (known = aimsOf(all as VolleyNow[], field)));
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

  /** The pinned shields at a second while the men still hold them, and where they hang together; null when no such man is in the picture. */
  const held = (pin: Pin, strikes: number, T: number, k: number): { shields: Shield[]; mid: V3; ahead: V3; tall: number } | null => {
    const men = pin.men.flatMap((id) => named(soldiers(v.target!, T), { id }) ?? []);
    if (!men.length) return null;
    const on = men.map((q) => {
      const ahead: V3 = [Math.cos(q.h), -Math.sin(q.h), 0];
      return { q, ahead, p: [q.x + 0.2 * q.tall * ahead[0], q.y + 0.2 * q.tall * ahead[1], q.z + (q.arm ?? 0.6) * q.tall * (1 - 0.85 * q.low)] as V3 };
    });
    const [tall, n] = [men[0]!.tall, on.length];
    const mid = [0, 1, 2].map((i) => on.reduce((a, o) => a + o.p[i]!, 0) / n) as V3;
    const ahead = unit([0, 1, 2].map((i) => on.reduce((a, o) => a + o.ahead[i]!, 0)) as V3);
    const joined = ease((T - strikes) / JOINS);
    // They tear at it, now more, now less.
    const pull = ease((T - strikes - 0.4) / 0.5) * (0.6 + 0.4 * Math.sin(2.3 * T + k));
    const [up, turn] = [0.09 * tall * pull * Math.sin(11 * T + 2 * k), 0.3 * pull * Math.sin(9 * T + k)];
    const shields = on.map(({ q, ahead: a, p }, i): Shield => {
      const aside: V3 = [-a[1], a[0], 0];
      const s = n > 1 ? (i ? -1 : 1) * Math.sign((on[0]!.p[0] - on[1]!.p[0]) * aside[0] + (on[0]!.p[1] - on[1]!.p[1]) * aside[1] || 1) : 0;
      const to = [0, 1, 2].map((j) => mid[j]! + 0.16 * tall * s * aside[j]! - (i ? 0.06 * tall * ahead[j]! : 0)) as V3;
      const [cos, sin] = [Math.cos(LEANS), Math.sin(LEANS)];
      const long: V3 = [sin * a[0], sin * a[1], -cos];
      return {
        side: q.side, tall: q.tall * (1 + (LARGER - 1) * joined), x: p[0] + (to[0] - p[0]) * joined, y: p[1] + (to[1] - p[1]) * joined, z: p[2] + (to[2] - p[2]) * joined + up,
        out: [cos * a[0], cos * a[1], sin], long: unit([long[0] + turn * aside[0], long[1] + turn * aside[1], long[2]]),
      };
    });
    return { shields, mid: [mid[0], mid[1], mid[2] + up], ahead, tall };
  };
  /** A javelin that has nailed shields together: it hangs in them, falls with them and lies there. */
  const pinned = (pin: Pin, strikes: number, k: number, d: V3, big: number) => {
    out.bare ??= new Set();
    for (const id of pin.men) out.bare.add(id);
    const shields = (out.shields ??= []);
    const u = (t - pin.drops) / FALLS;
    const was = held(pin, strikes, Math.min(t, pin.drops), k);
    if (!was) return;
    const { mid, ahead, tall } = was;
    const hangs = unit([d[0], d[1], v.weapon === "pilum" ? 0.75 : 0.12]);
    const sunk = ease((Math.min(t, pin.drops) - strikes) / 0.7);
    const tip: V3 = [mid[0] + 0.1 * tall * d[0], mid[1] + 0.1 * tall * d[1], mid[2]];
    if (u <= 0) {
      shields.push(...was.shields);
      put(tip, d, big, 1, toward(d, hangs, sunk));
      return;
    }
    // Down before their feet, outside up, as the ground lies.
    const [down, along] = [Math.min(1, u) ** 2, Math.min(1, u)];
    const aside: V3 = [-ahead[1], ahead[0], 0];
    const [far, off, turn] = [(0.8 + 1.1 * chance(k, 7)) * tall, (chance(k, 8) - 0.5) * 0.6 * tall, (chance(k, 9) - 0.5) * 2.4];
    const at: [number, number] = [mid[0] + far * ahead[0] + off * aside[0], mid[1] + far * ahead[1] + off * aside[1]];
    // The water swallows them.
    if (u >= 1 && shore(at[0], at[1]) <= 0) return;
    const e = 0.4 * tall;
    const flat = unit([height(at[0] - e, at[1]) - height(at[0] + e, at[1]), height(at[0], at[1] - e) - height(at[0], at[1] + e), 2 * e]);
    was.shields.forEach((q, i) => {
      const w = turn + (i ? 0.5 : 0);
      const long: V3 = [Math.cos(w) * ahead[0] + Math.sin(w) * aside[0], Math.cos(w) * ahead[1] + Math.sin(w) * aside[1], 0];
      const s = (i ? -0.18 : was.shields.length > 1 ? 0.18 : 0) * tall;
      const [x, y] = [at[0] - s * long[1], at[1] + s * long[0]];
      const z = height(x, y) + (0.05 + 0.05 * i) * tall;
      shields.push({ ...q, x: q.x + (x - q.x) * along, y: q.y + (y - q.y) * along, z: q.z + (z - q.z) * down, out: toward(q.out, unit([flat[0] + 0.12 * i, flat[1], flat[2]]), ease(u)), long: toward(q.long, long, ease(u)) });
    });
    // Its shaft lies on the ground behind it.
    const lies = turn + (chance(k, 10) - 0.5) * 2;
    const way: [number, number] = [Math.cos(lies) * d[0] - Math.sin(lies) * d[1], Math.sin(lies) * d[0] + Math.cos(lies) * d[1]];
    const g = Math.hypot(way[0], way[1]) || 1;
    const long = (made.shaft + made.iron) * big;
    const lay: V3 = [at[0], at[1], height(at[0], at[1]) + 0.06 * tall];
    const rise = (height(at[0] - (way[0] / g) * long, at[1] - (way[1] / g) * long) - lay[2] + 0.12 * tall) / long;
    const flatly = unit([way[0] / g, way[1] / g, -rise]);
    const p = [0, 1].map((j) => tip[j]! + (lay[j]! - tip[j]!) * along);
    put([p[0]!, p[1]!, tip[2] + (lay[2] - tip[2]) * down], toward(d, unit([flatly[0], flatly[1], flatly[2] - 0.35]), ease(u)), big, 1, toward(toward(d, hangs, sunk), flatly, ease(u)));
  };

  for (const { shot: { k, leaves, strikes }, man, foe, hits, pin } of known.of.get(v) ?? []) {
    // Long gone; only what hangs in a shield that was thrown away still lies there.
    if (!pin && t > strikes + v.stuck + VOLLEY.goes) continue;
    const tall = man.tall;
    /** What its own length is counted in. */
    const big = Math.max(tall, LEAST * mpu);
    // Over his shoulder.
    const from: V3 = [man.x, man.y, man.z + 1.05 * tall];
    const base: [number, number] = foe ? [foe.x, foe.y] : v.on!;
    const far = Math.hypot(base[0] - from[0], base[1] - from[1]) || 1;
    const [ax, ay] = [(base[0] - from[0]) / far, (base[1] - from[1]) / far];
    let to: V3;
    if (hits) to = [base[0] - 0.24 * tall * ax, base[1] - 0.24 * tall * ay, foe!.z + 0.62 * foe!.tall];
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
    if (pin) {
      pinned(pin, strikes, k, looks(1), big);
      continue;
    }
    // One that stuck in a shield before that was pinned goes with it.
    const gone = hits ? known.pins.get(foe!.id)?.drops ?? Infinity : Infinity;
    const shown = 1 - ease(Math.max((since - v.stuck) / VOLLEY.goes, (t - gone) / FALLS));
    if (shown <= 0.02) continue;
    const d = looks(1);
    // It quivers, then it is still.
    const shake = 0.16 * Math.exp(-5 * since) * Math.sin(38 * since);
    if (hits) {
      // It stays in his shield, wherever he goes, and falls with him.
      const him = soldiers(v.target!, t).find((q) => q.id === foe!.id);
      if (!him) continue;
      const tip: V3 = [him.x + to[0] - foe!.x, him.y + to[1] - foe!.y, him.z + (0.62 * (1 - him.low) + 0.12 * him.low) * him.tall];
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
