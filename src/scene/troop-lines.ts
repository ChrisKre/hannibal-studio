/**
 * Second pass of the trial (#977), off unless a scene file says `"views": "trial"`: units that stand as one closed line, troops
 * inside a camp, and a march as a chain of small blocks with wagons between them. Nothing of it is decided.
 *
 * On trial a unit keeps its size in the picture, so on the way down it covers less and less land. A line therefore belongs to its
 * middle: its units stand side by side along a course, and as the picture closes in they step together, sideways, looking ahead.
 */
import { courseOf } from "../kits/rampart/index.ts";
import { type Site, type Camps, ease } from "../kits/kit.ts";
import { wagon } from "../kits/trek/index.ts";
import { CLOSE } from "./block-ground.ts";
import { type BeatTime, type Group, groupAt, type Mark, type Pair, place, type Pos, type Scene, type SceneFile, timeOf } from "./model.ts";
import { pieceOf } from "./pieces.ts";
import { onTrial, unitOnTrial, unitSize, VIEWS } from "./troop-views.ts";

/**
 * One closed front: its units from left to right as they look towards `faces`, their front ranks along `front`. Several groups in
 * a list of their own stand behind each other, the first one in front, as rows of one unit.
 */
export interface TroopLine {
  groups: (string | string[])[];
  front: Pos[];
  middle: Pos;
  faces: Pos;
  /** From then on they stand in it; until then they go by their own keys, and the first seconds bring them in. Always, unless said. */
  from?: string;
  /** From then on its units leave it and go where their own keys lead; the first seconds take them over to these. By group where they leave one by one. */
  until?: string | Record<string, string>;
  facts?: string[];
  assume?: string;
}
/** On trial, on a group: how many blocks stand for it (where no source gives a number), and where in a camp it stands, in shares of the camp's half width east and north. */
export interface InCamp {
  camp: string;
  at: Pair;
}
/** On trial, on a `counter.column`: it goes along this track of the scene's `land`, a wagon after every so many blocks. */
export interface Chain {
  track: number;
  wagon_after: number;
}

const rows = (l: string | string[]) => (typeof l === "string" ? [l] : l);
/** When a group leaves its line. */
const leaves = (l: TroopLine, id: string) => (typeof l.until === "object" ? l.until[id] : l.until);
const dot = (a: Pair, b: Pair) => a[0] * b[0] + a[1] * b[1];
/** How large a layout unit of the troops' own pieces is, in metres. */
const own = (mpu: number) => CLOSE.unit * mpu * unitSize(mpu);
/** How deep and how wide a unit stands, in units of its pieces. */
function sizeOfUnit(g: Group): { deep: number; wide: number } {
  const p = unitOnTrial(pieceOf(g.element!, g.side!), "blocks", g);
  return { deep: (p.ranks - 1) * p.gap[0]! + p.block[0]!, // A horse is longer than wide and needs room to turn.
    wide: (p.files - 1) * p.gap[1]! + Math.max(p.block[1]!, 0.8 * p.block[0]!) };
}

/** The free ground between two ranks of blocks. */
function rankGap(g: Group): number {
  const p = unitOnTrial(pieceOf(g.element!, g.side!), "blocks", g);
  return p.gap[0]! - p.block[0]!;
}

/** Puts the marks of lines and camps where they stand in a picture so wide. */
export function arrange(s: Scene, marks: Mark[], mpu: number, t: number): void {
  if (!onTrial(s.file)) return;
  const at = (p: Pos) => place(s.route, p, s.named);
  const u = own(mpu);
  for (const line of s.file.lines ?? []) {
    const come = line.from === undefined ? 1 : ease((t - timeOf(line.from, s.beats)) / VIEWS.line.leaves);
    if (!come) continue;
    const course = courseOf(line.front.map(at));
    const point = (m: number): Pair => {
      const i = Math.max(0, Math.min(course.at.length - 1.001, m / course.step));
      const [a, b] = [course.at[Math.floor(i)]!, course.at[Math.floor(i) + 1]!];
      const f = m / course.step - Math.floor(i);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    const middle = at(line.middle);
    const near = course.at.reduce((k, p, i) => (Math.hypot(p[0] - middle[0], p[1] - middle[1]) < Math.hypot(course.at[k]![0] - middle[0], course.at[k]![1] - middle[1]) ? i : k), 0) * course.step;
    const units = line.groups.map((l) => {
      const all = rows(l).map((id) => s.file.groups.find((g) => g.id === id)!).map((g) => ({ g, ...sizeOfUnit(g), from: 0 }));
      let deep = 0;
      for (const q of all) (q.from = deep), (deep += q.deep + rankGap(q.g));
      return { rows: all, deep: deep - rankGap(all.at(-1)!.g), wide: Math.max(...all.map((q) => q.wide)) };
    });
    const total = units.reduce((a, q) => a + q.wide, 0) + VIEWS.line.gap * (units.length - 1);
    const to = at(line.faces);
    const [first, last] = [course.at[0]!, course.at.at(-1)!];
    const ahead: Pair = [to[0] - middle[0], to[1] - middle[1]];
    // From left to right: which way along the course that is follows from where they look.
    const along = Math.sign(dot([last[0] - first[0], last[1] - first[1]], [ahead[1], -ahead[0]])) || 1;
    /** A unit's front edge with its middle at `c` along the course: the middle of its chord, and where it looks. */
    const edge = (c: number, wide: number): { mid: Pair; n: Pair } => {
      const [a, b] = [point(c - (wide / 2) * u), point(c + (wide / 2) * u)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let n: Pair = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      if (dot(n, ahead) < 0) n = [-n[0], -n[1]];
      return { mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n };
    };
    let from = -total / 2;
    const stand = units.map((q) => {
      const c = near + along * (from + q.wide / 2) * u;
      from += q.wide + VIEWS.line.gap;
      return { q, c, ...edge(c, q.wide) };
    });
    // Where the front bends outwards the rear ranks close in on each other: from the middle outwards each unit makes room.
    const mid = Math.floor((stand.length - 1) / 2);
    for (const way of [-1, 1]) for (let i = mid + way, out = 0; stand[i]; i += way) {
      const [p, k] = [stand[i - way]!, stand[i]!];
      const c0 = k.c + out;
      for (let round = 0; round < 3; round++) {
// The unit on the right looks farther to the right, the one on the left farther to the left.
        const bent = Math.max(0, -way * (p.n[0] * k.n[1] - p.n[1] * k.n[0]));
        k.c = c0 + way * along * bent * (Math.max(p.q.deep, k.q.deep) + VIEWS.line.back) * u;
        Object.assign(k, edge(k.c, k.q.wide));
      }
      out += k.c - c0;
    }
    for (const { q: { rows: all }, mid, n } of stand) for (const q of all) {
      // Its front rank a little back from the course, which may be the water's edge.
      const back = (q.from + q.deep / 2 + VIEWS.line.back) * u;
      const stood: Pair = [mid[0] - n[0] * back, mid[1] - n[1] * back];
      const until = leaves(line, q.g.id);
      const left = until === undefined ? 1 : 1 - ease((t - timeOf(until, s.beats)) / VIEWS.line.leaves);
      if (!left) continue;
      for (const m of marks) if (m.group === q.g.id) {
        // Who has left goes by his keys, and brings what he still stood beside them.
        const key = left < 1 ? groupAt(s, q.g, timeOf(until!, s.beats))[0]! : m;
        const share = left * come;
        [m.x, m.y] = [m.x + (stood[0] - key.x) * share, m.y + (stood[1] - key.y) * share];
        const looks = (Math.atan2(n[0], n[1]) * 180) / Math.PI;
        // Who comes in turns the short way round.
        if (left === 1) m.facing = come === 1 ? looks : m.facing + ((((looks - m.facing) % 360) + 540) % 360 - 180) * come;
      }
    }
  }
  for (const m of marks) {
    const g = s.file.groups.find((q) => q.id === m.group)!;
    const c = g.inside && marks.find((q) => q.group === g.inside!.camp);
    if (!c) continue;
    const r = VIEWS.camp.half_m;
    [m.x, m.y] = [c.x + g.inside!.at[0] * r, c.y + g.inside!.at[1] * r];
    // As large as its fellows, and never half as wide as the camp reaches: there are tents beside it.
    const { deep, wide } = sizeOfUnit(g);
    m.size = Math.min(1, (0.48 * r) / (Math.max(deep, wide) * u));
  }
}
/** Whether a group stands where its line or its camp puts it: then it looks where the scene says, however it steps. */
export const arranged = (s: Scene, id: string, t: number): boolean => onTrial(s.file) && (!!s.file.groups.find((g) => g.id === id)?.inside || !!s.file.lines?.some((l) => l.groups.flat().includes(id) && (l.from === undefined || t >= timeOf(l.from, s.beats)) && (leaves(l, id) === undefined || t <= timeOf(leaves(l, id)!, s.beats))));

/** One link of the chain: a block of a thousand men or a wagon. */
export interface Link {
  x: number;
  y: number;
  h: number;
  wagon: boolean;
  /** Its place among its kind. */
  i: number;
  shown: number;
}
/**
 * The links of a chain whose head has come to `n`, on a track from its first place to its last. `camp`: where it goes in, and how
 * far that reaches; a link that has passed the gate is gone from the road.
 */
export function chainAt(track: readonly Pair[], n: Pair, thousands: number, every: number, mpu: number, camp: { x: number; y: number; r: number } | null): Link[] {
  const V = VIEWS.chain;
  const u = own(mpu);
  const far = [0];
  for (let i = 1; i < track.length; i++) far.push(far[i - 1]! + Math.hypot(track[i]![0] - track[i - 1]![0], track[i]![1] - track[i - 1]![1]));
  // Where the head is on the track: the nearest spot of it.
  let [head, best] = [0, Infinity];
  for (let i = 0; i + 1 < track.length; i++) {
    const [a, b] = [track[i]!, track[i + 1]!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const f = Math.max(0, Math.min(1, ((n[0] - a[0]) * dx + (n[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(n[0] - a[0] - f * dx, n[1] - a[1] - f * dy);
    if (d < best) [head, best] = [far[i]! + f * (far[i + 1]! - far[i]!), d];
  }
  const spot = (s: number): Pair => {
    let i = 0;
    while (i < far.length - 2 && far[i + 1]! < s) i++;
    const f = (s - far[i]!) / (far[i + 1]! - far[i]! || 1);
    return [track[i]![0] + (track[i + 1]![0] - track[i]![0]) * f, track[i]![1] + (track[i + 1]![1] - track[i]![1]) * f];
  };
  const out: Link[] = [];
  let back = 0;
  let [blocks, wagons] = [0, 0];
  while (blocks < thousands) {
    const cart = blocks > 0 && blocks % every === 0 && wagons < blocks / every;
    const long = (cart ? V.wagon : V.block[0]!) * u;
    const s = head - back - long / 2;
    const [x, y] = spot(s);
    // It turns over its own length, not at a corner.
    const [a, b] = [spot(s + long / 2), spot(s - long / 2)];
    const shown = camp ? ease((Math.hypot(x - camp.x, y - camp.y) / camp.r - 0.95) / 0.15) : 1;
    out.push({ x, y, h: Math.atan2(-(a[1] - b[1]), a[0] - b[0]), wagon: cart, i: cart ? wagons++ : blocks++, shown });
    back += long + V.gap * u;
  }
  return out;
}
/** A wagon of the chain, as long as its place in it. */
export const cart = (out: Camps, w: Link, id: number, go: number, mpu: number, site: Omit<Site, "man">): void =>
  // Oxen and wagon together are five men long.
  wagon(out, { x: w.x - 0.18 * VIEWS.chain.wagon * own(mpu) * Math.cos(w.h), y: w.y + 0.18 * VIEWS.chain.wagon * own(mpu) * Math.sin(w.h), h: w.h, id: id + w.i, shown: w.shown, go, team: 1 }, { ...site, man: (VIEWS.chain.wagon * own(mpu)) / 5.2 });

/** Refuses what is not understood. */
export function checkLines(file: SceneFile, beats: BeatTime[]): void {
  const trial = onTrial(file);
  const group = (id: string) => file.groups.find((g) => g.id === id);
  if (file.lines && !trial) throw new Error('lines: on trial only ("views": "trial")');
  const seen = new Map<string, number>();
  for (const l of file.lines ?? []) {
    if (!l.facts?.length && !l.assume?.trim()) throw new Error("lines: a line names its facts, or says in \"assume\" that it is a guess");
    if (!(l.front?.length > 1)) throw new Error("lines: a front goes through at least two places");
    for (const id of l.groups.flat()) {
      const [from, until] = [l.from === undefined ? 0 : timeOf(l.from, beats), leaves(l, id) === undefined ? Infinity : timeOf(leaves(l, id)!, beats)];
      if (until <= from) throw new Error(`lines: "${id}" leaves its line before it stands in it`);
      if (!/^counter\.(foot|horse)$/.test(group(id)?.element ?? "") || group(id)!.count !== 1) throw new Error(`lines: "${id}" is no group of one unit of foot or horse`);
      if (from < (seen.get(id) ?? -1)) throw new Error(`lines: "${id}" stands in two lines at once`);
      seen.set(id, until);
    }
  }
  for (const g of file.groups) {
    if (!trial && (g.inside || g.chain || g.blocks !== undefined || g.ranks !== undefined || g.over)) throw new Error(`group ${g.id}: "inside", "chain", "blocks", "ranks" and "over" are on trial only ("views": "trial")`);
    if (g.over && !["swims", "rafts"].includes(g.over)) throw new Error(`group ${g.id}: it goes over water by "swims" or "rafts"`);
    if (g.inside && group(g.inside.camp)?.element !== "camp") throw new Error(`group ${g.id}: "${g.inside.camp}" is no camp`);
    if (g.blocks !== undefined && (g.men || !(Number.isInteger(g.blocks) && g.blocks > 0))) throw new Error(`group ${g.id}: "blocks" is a whole number, for a unit without "men"`);
    if (g.chain && (g.element !== "counter.column" || !file.land?.tracks?.[g.chain.track] || !(g.chain.wagon_after > 0) || !g.men?.length)) throw new Error(`group ${g.id}: a chain is a counter.column with "men", on a track of the scene's "land"`);
  }
}
