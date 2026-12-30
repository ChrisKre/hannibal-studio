/**
 * The single men of a scene (the look `men`), measured as they are drawn: figures.ts gives the film and this check the same
 * men. Refused is what the eye takes for a fault of the film: a man who is suddenly somewhere else, who runs on the water,
 * men who stand in one another, a unit that whirls about, and feet that slide or step on the spot. The numbers are shares of
 * a man's height, so they hold for a map of Gaul and for a river bank alike.
 */
import { beganAnew, mayStand, planAt } from "./blocks.ts";
import type { Footing } from "./block-ground.ts";
import { type Figure, figures, STRIDE } from "./figures.ts";
import { momentOf, type Scene } from "./model.ts";
import { shownSpans } from "./shown.ts";

export const MEN_FAULTS = ["jump", "water", "heap", "spin", "feet"] as const;
export type MenFault = (typeof MEN_FAULTS)[number];
export const MEN = {
  /** Seconds between two looks. */
  look: 0.25,
  /** The fastest a man may go, in heights a second, and what he may be moved at once besides, in heights. */
  run: 5,
  at_once: 0.8,
  /** Men nearer than this share of their height stand in one another; a man that far out from the bank stands in the water. */
  into: 0.1,
  wet: 0.3,
  /** Degrees a second at which a man whirls. */
  whirl: 360,
  /** What the feet may do against the ground, for a whole unit; and how fast a man goes, and slides, in heights a second, before it counts. */
  feet: [0.5, 2],
  goes: 0.25,
  slides: 0.3,
} as const;
/** The share of a unit (and how many at least) from which it is a fault, and how many seconds it must last. */
const COUNTS: Record<MenFault, { share: number; least: number; seconds: number }> = {
  jump: { share: 0, least: 1, seconds: 0 },
  water: { share: 0.04, least: 2, seconds: 1 },
  heap: { share: 0.2, least: 6, seconds: 1 },
  spin: { share: 0.3, least: 4, seconds: 0 },
  feet: { share: 1, least: 1, seconds: 1 },
};

export interface MenSpan {
  what: MenFault;
  group: string;
  /** The worst: how many men of how many, and what was measured (heights, degrees a second, feet against ground). */
  most: number;
  of: number;
  value: number;
  from: number;
  to: number;
  at: [number, number];
}
type Found = Omit<MenSpan, "from" | "to">;

const nameOf = (f: Figure) => `${f.q.of} ${f.act.kind} ${f.k}`;
const turned = (a: number, b: number) => (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) * 180) / Math.PI;

/** What is wrong between two pictures `dt` seconds apart; `excused`: whose men may be on the water; `fresh`: for whom the picture has just begun anew. */
export function menFaults(before: readonly Figure[], now: readonly Figure[], dt: number, on: Pick<Footing, "shore">, excused: (of: string) => boolean = () => false, fresh: (of: string) => boolean = () => false): Found[] {
  const out: Found[] = [];
  const was = new Map(before.map((f) => [nameOf(f), f]));
  const seen = now.filter((f) => f.q.of && f.there > 0.5);
  for (const [of, men] of Map.groupBy(seen, (f) => f.q.of!)) {
    const group = of.split("/")[0]!;
    const up = men.filter((f) => f.low < 0.05);
    const add = (what: MenFault, bad: readonly Figure[], all: number, value: number) => {
      const { share, least } = COUNTS[what];
      if (bad.length >= Math.max(least, share * all)) out.push({ what, group, most: bad.length, of: all, value, at: [Math.round(bad[0]!.x), Math.round(bad[0]!.y)] });
    };
    if (!excused(of)) {
      const wet = up.filter((f) => (f.act.kind === "man" || f.act.kind === "rider") && on.shore(f.x, f.y) < -MEN.wet * f.tall);
      add("water", wet, up.length, Math.max(0, ...wet.map((f) => -on.shore(f.x, f.y) / f.tall)));
    }
    const heap = heaped(up);
    add("heap", heap, up.length, heap.length);
    if (fresh(of)) continue;
    const pairs = up.flatMap((f): { f: Figure; p: Figure; d: number }[] => {
      const p = was.get(nameOf(f));
      return p && p.there > 0.5 && p.low < 0.05 ? [{ f, p, d: Math.hypot(f.x - p.x, f.y - p.y) / f.tall }] : [];
    });
    const far = pairs.filter((q) => q.d > MEN.at_once + MEN.run * dt).sort((a, b) => b.d - a.d);
    add("jump", far.map((q) => q.f), up.length, far[0]?.d ?? 0);
    const spun = pairs.filter((q) => turned(q.p.h, q.f.h) > MEN.whirl * dt);
    add("spin", spun.map((q) => q.f), up.length, Math.max(0, ...spun.map((q) => turned(q.p.h, q.f.h) / dt)));
    // Men in a boat sit, and whoever swims has no ground under him.
    const go = pairs.filter((q) => q.d <= MEN.at_once + MEN.run * dt && q.f.act.kind !== "crew" && on.shore(q.f.x, q.f.y) > 0);
    const feet = (q: (typeof go)[number]) => Math.abs(q.f.step - q.p.step) * STRIDE[q.f.act.kind === "man" ? "man" : q.f.act.kind === "elephant" ? "elephant" : "rider"];
    const walk = go.filter((q) => q.d > MEN.goes * dt);
    const [ground, steps] = [walk.reduce((n, q) => n + q.d, 0), walk.reduce((n, q) => n + feet(q), 0)];
    if (walk.length && walk.length >= 0.3 * up.length && Math.abs(steps - ground) > MEN.slides * dt * walk.length && (steps < MEN.feet[0] * ground || steps > MEN.feet[1] * ground)) add("feet", walk.map((q) => q.f), walk.length, steps / ground);
  }
  return out;
}
/** Everyone who stands in another man. */
function heaped(men: readonly Figure[]): Figure[] {
  const foot = men.filter((f) => f.act.kind === "man" || f.act.kind === "rider");
  if (!foot.length) return [];
  const cell = MEN.into * Math.max(...foot.map((f) => f.tall));
  const at = Map.groupBy(foot, (f) => `${Math.floor(f.x / cell)} ${Math.floor(f.y / cell)}`);
  return foot.filter((f) => {
    const [i, j] = [Math.floor(f.x / cell), Math.floor(f.y / cell)];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++)
      for (const q of at.get(`${i + a} ${j + b}`) ?? []) if (q !== f && Math.hypot(q.x - f.x, q.y - f.y) < MEN.into * Math.min(f.tall, q.tall)) return true;
    return false;
  });
}

/** Every fault of the men a scene shows, or of these seconds of it. */
export function menSpans(s: Scene, on: Footing, spans: readonly (readonly [number, number])[] = shownSpans(s), look: number = MEN.look): MenSpan[] {
  const out: MenSpan[] = [];
  const groups = new Map(s.file.groups.map((g) => [g.id, g]));
  for (const [a, b] of spans) {
    const open = new Map<string, MenSpan>();
    let [prev, last, far]: [Figure[], number, number] = [[], a, 0];
    for (let i = 0; a + i * look < b - 1e-9; i++) {
      const t = Math.round((a + i * look) * 1000) / 1000;
      const m = momentOf(s, t);
      const { x, y, mpu } = m.view;
      // Drawn as blocks or as a mass there are no single men.
      const plan = m.troops !== "men" ? null : planAt(s, on, t, m.view, m, "troops");
      const now = plan ? figures(plan.blocks.filter((q) => q.side !== "trodden"), t, plan.camps.busy) : [];
      const near = now.filter((f) => Math.abs(f.x - x) < 660 * mpu && Math.abs(f.y - y) < 500 * mpu);
      const excused = (of: string) => {
        const g = groups.get(of.split("/")[0]!);
        return !!g && mayStand(s, g, "water", t);
      };
      const found = menFaults(i ? prev : [], near, t - last || look, on, excused, (of) => !i || beganAnew(s, of, last, t));
      // While the camera comes nearer the men grow and need more ground: their feet say nothing then.
      const zooms = Math.abs(mpu / far - 1) > 0.02 * (look / 0.25);
      const keys = new Set<string>();
      for (const f of found) {
        if (f.what === "feet" && zooms) continue;
        const key = `${f.what} ${f.group}`;
        keys.add(key);
        const q = open.get(key);
        if (!q) open.set(key, { ...f, from: last, to: t });
        else {
          q.to = t;
          if (f.what === "jump" || f.what === "spin" ? f.value > q.value : f.most > q.most) Object.assign(q, { most: f.most, of: f.of, value: f.value, at: f.at });
        }
      }
      for (const [key, q] of open) if (!keys.has(key)) out.push(q), open.delete(key);
      [prev, last, far] = [now, t, mpu];
    }
    out.push(...open.values());
  }
  return out.filter((q) => q.to - q.from >= COUNTS[q.what].seconds - 1e-6).sort((p, q) => p.from - q.from || p.group.localeCompare(q.group));
}

/** The faults as sentences, one for each group and kind. Their wording is fixed: src/studio/german.ts says them in German. */
export function menProblems(s: Scene, faults: readonly MenSpan[]): string[] {
  const beatAt = (t: number) => s.beats.find((b) => t >= b.start && t < b.end)?.id ?? s.beats.at(-1)?.id;
  return [...Map.groupBy(faults, (f) => `${f.what} ${f.group}`).values()].map((list) => {
    const f = list.reduce((a, b) => (b.value > a.value ? b : a));
    const when = `${list.slice(0, 6).map((x) => `${x.from.toFixed(1)}–${x.to.toFixed(1)} s (${beatAt(x.from)})`).join(", ")}${list.length > 6 ? `, and ${list.length - 6} more` : ""}`;
    const many = `${f.most} of ${f.of} men`;
    if (f.what === "jump") return `group ${f.group}: ${many} are suddenly somewhere else at ${when}, up to ${f.value.toFixed(1)} times their height`;
    if (f.what === "water") return `group ${f.group}: ${many} go on the water at ${when}; first at ${f.at.join(", ")}`;
    if (f.what === "heap") return `group ${f.group}: ${many} stand in one another at ${when}; first at ${f.at.join(", ")}`;
    if (f.what === "spin") return `group ${f.group}: ${many} whirl about at ${when}, up to ${Math.round(f.value)} degrees a second`;
    return `group ${f.group}: the feet do not fit the ground at ${when}: they step ${f.value.toFixed(1)} times the way the men go`;
  });
}
