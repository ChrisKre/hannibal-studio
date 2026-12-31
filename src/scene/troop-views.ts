/**
 * A trial (#977, round 1 of the reference piece), off unless a scene file says `"views": "trial"`: troops as blocks on both
 * campaign views and as men in the battle, the change between them, the commander's banner in every view with troops, and a
 * quieter ground under the armies of the campaign map. Nothing of it is decided. Without the word every scene is drawn as before.
 * Numbers: `views` in data/block-style.json.
 */
import tempo from "../../data/battle-tempo.json" with { type: "json" };
import style from "../../data/block-style.json" with { type: "json" };
import { bannerFoot, COMMANDERS, type LeaderStand } from "../kits/banner/index.ts";
import { CLOSE, type Footing } from "./block-ground.ts";
import { shownAt } from "./host.ts";
import { type BeatTime, type Group, type Mark, momentOf, place, type Scene, type SceneFile, timeOf } from "./model.ts";
import { type Piece, PIECES } from "./pieces.ts";

export const VIEWS = style.views;
export const onTrial = (file: Pick<SceneFile, "views">): boolean => file.views === "trial";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/**
 * The size of units on close ground, in place of `sizeAt`: the same on the screen out to `hold_km`. Wider than that they keep their
 * metres, or neighbours would grow into one another. Near the ground they are never smaller than a fight draws them, which keeps
 * its metres too: so nobody swells or shrinks when a fight takes them over.
 */
export function unitSize(mpu: number): number {
  const hold = (VIEWS.hold_km * 1000) / 1280;
  return Math.max(VIEWS.size * Math.min(1, hold / mpu), mpu < hold ? tempo.unit_m / (CLOSE.unit * mpu) : 0);
}

/** How far the change from blocks to men is at a second: 0 blocks, 1 men; null while nothing changes. On the way back the blocks rise again round their men. */
export function changing(s: Scene, t: number): number | null {
  if (!onTrial(s.file)) return null;
  const k = s.file.troops.findLast((q) => timeOf(q.at, s.beats) <= t);
  if (!k?.seconds) return null;
  const u = (t - timeOf(k.at, s.beats)) / k.seconds;
  return u >= 1 ? null : k.look === "men" ? u : 1 - u;
}

/** How many blocks a unit has: one for 1,000 men where it says its number, else the unit of its kind. */
function gridOf(p: Piece, thousands: number | null, deep?: number): { files: number; ranks: number; count: number } {
  if (deep) return { files: Math.ceil((thousands ?? p.files * p.ranks) / deep), ranks: deep, count: thousands ?? p.files * p.ranks };
  if (!thousands) return { files: p.files, ranks: p.ranks, count: p.files * p.ranks };
  const files = Math.min(thousands, Math.max(p.files, Math.ceil(thousands / p.ranks)));
  return { files, ranks: Math.ceil(thousands / files), count: thousands };
}
const kept = new Map<string, Piece & { count: number }>();
/**
 * The make of a unit on trial: its large blocks, or its men on the very same ground, a man's block being smaller. So each man
 * stands inside the block he comes from. `kind`: the kind of piece (pieces.ts).
 */
export function unitOnTrial(kind: string, look: "blocks" | "men", g: Pick<Group, "men" | "blocks" | "ranks">): Piece & { count: number } {
  const men = g.men;
  const n = g.blocks ?? (men?.length ? Math.max(1, Math.round(((men[0]!.foot ?? 0) + (men[0]!.horse ?? 0)) / 1000)) : null);
  const key = `${kind} ${look} ${n} ${g.ranks}`;
  let out = kept.get(key);
  if (out) return out;
  const [small, large] = [PIECES[kind]!, PIECES[`${kind}.large`]!];
  const grid = gridOf(large, n, g.ranks);
  if (look === "blocks") out = { ...large, ...grid };
  else {
    const files = Math.max(1, Math.round((grid.files * small.files) / large.files));
    const ranks = Math.max(1, Math.round((grid.ranks * small.ranks) / large.ranks));
    // As long and as wide as the blocks together.
    const [deep, wide] = [(grid.ranks - 1) * large.gap[0]! + large.block[0]!, (grid.files - 1) * large.gap[1]! + large.block[1]!];
    out = { ...small, files, ranks, count: files * ranks, gap: [deep / ranks, wide / files] };
  }
  kept.set(key, out);
  return out;
}

/**
 * One block on its way to men: it sinks into the ground, the front rank first, and its men, who stood in it, are left. `down`:
 * how far it has sunk, 0 to 1; `up`: how far a man at that rank has straightened up.
 */
export function sinks(u: number, rank: number, ranks: number): { down: number; up: number } {
  const late = VIEWS.change.stagger * (ranks > 1 ? rank / (ranks - 1) : 0);
  const v = clamp((u - late) / (1 - VIEWS.change.stagger));
  return { down: smooth(v), up: smooth(v / 0.7) };
}

/** Refuses what is not understood. */
export function checkViews(file: SceneFile, beats: BeatTime[]): void {
  if (file.views !== undefined && !onTrial(file)) throw new Error(`views: "${String(file.views)}" is not known (only "trial")`);
  for (const k of file.troops ?? []) {
    if (k.seconds === undefined) continue;
    timeOf(k.at, beats);
    if (!onTrial(file)) throw new Error(`troops "${k.at}": a change over "seconds" is on trial only ("views": "trial")`);
    if (!(k.seconds > 0) || k.look === "mass") throw new Error(`troops "${k.at}": "seconds" is above 0 and leads to men or back to blocks`);
  }
  for (const g of file.groups) {
    if ((g.leader?.place || g.leader?.stays !== undefined) && !onTrial(file)) throw new Error(`group ${g.id}: a leader's "place" and "stays" are on trial only ("views": "trial")`);
    if (g.leader?.stays !== undefined) timeOf(g.leader.stays, beats);
  }
}

/**
 * The commander's banner on close ground (`alone`: his men have gone, `stayed`): planted where the scene says (`place`), as long as his men stand, or behind the unit
 * it leads. He is small until a key says "large": then he grows to the size of `banner_large`. `deep`: how deep that unit is, in metres; `h`: where it looks.
 */
export function bannerClose(s: Scene, g: Group, n: Mark, h: number, deep: number, wide: number, t: number, on: Footing, alone = false): LeaderStand | null {
  if (!g.leader || (!alone && g.leader.stays !== undefined && t > timeOf(g.leader.stays, s.beats) + 1e-6)) return null;
  const { up, large } = shownAt(g.leader, s.beats, t, 0);
  const alpha = up * n.alpha;
  if (alpha < 0.02) return null;
  const [small, big] = [VIEWS.banner * wide, VIEWS.banner_large * wide];
  const side = mix(small, big, large);
  // Who grows is planted from the beginning where his large cloth has room, so his pole does not wander.
  const room = g.leader.keys?.some((k) => k.show === "large") ? big : small;
  // Behind a line it stands clear of the troops beside its unit. The cloth flies to the east: who looks there has it over his own men, and needs more room.
  const clear = s.file.lines?.some((l) => l.groups.includes(g.id)) ? VIEWS.banner_clear[0]! + VIEWS.banner_clear[1]! * Math.max(0, Math.cos(h)) : 0.35;
  const back = 0.5 * deep + clear * room;
  const [x, y] = g.leader.place ? place(s.route, g.leader.place, s.named) : [n.x - Math.cos(h) * back, n.y + Math.sin(h) * back];
  return { of: `${n.group}/${n.index}`, person: g.leader.person, name: COMMANDERS[g.leader.person]!.name, number: "", x, y, z: bannerFoot(on, x, y, side), side, alpha, large, go: 0 };
}

/** The marks of the leaders who stay behind while their men go: as they stood at that second. */
export function stayed(s: Scene, t: number): Mark[] {
  return s.file.groups.flatMap((g) => {
    if (g.leader?.stays === undefined) return [];
    const from = timeOf(g.leader.stays, s.beats);
    if (t <= from + 1e-6) return [];
    return momentOf(s, from).marks.filter((n) => n.group === g.id);
  });
}
