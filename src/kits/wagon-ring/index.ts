/**
 * Wagons drawn up in a ring as a rampart, with armed men on them and women and children behind (an element a scene places as a
 * group). The wagons can drive together (`gathers` of the group), hold against attackers and be stormed (`walls` of a battle).
 * Its shape, its size, the number of its wagons and what they look like are invented (docs/features/renderer/README.md, "What no fact backs").
 */
import type { Pair } from "../../scene/model.ts";
import { mayOwn } from "../../scene/settings.ts";
import { type Camps, ease, type GroupKit, seedOf, type Site } from "../kit.ts";
import { wagon } from "../trek/index.ts";

/** The ring: from wagon to wagon, how many there are, and how much of the circle they close; it opens to the rear. Heights of a man. */
export const RING = { every: 2.75, wagons: 24, open: (150 * Math.PI) / 180 };
/** How far the middle of a ring's wagons stands from its own, in heights of a man; `size` makes it larger, with more wagons. */
export const ringReach = (size = 1): number => (Math.round(RING.wagons * size) * RING.every) / (2 * Math.PI - RING.open);

function ring(out: Camps, x0: number, y0: number, facing: number, size: number, alpha: number, on: Site, id: number): void {
  const { H, man, t } = on;
  const n = Math.round(RING.wagons * size);
  const R = ringReach(size) * man;
  const front = ((facing - 90) * Math.PI) / 180;
  const siege = on.siege;
  const came = on.gathered ?? 1;
  const fell = siege?.fell ?? -1;
  /** A place on the ring, `a` from its front clockwise, `r` from its middle. */
  const spot = (a: number, r: number): Pair => [x0 + r * Math.cos(front + a), y0 - r * Math.sin(front + a)];
  const half = Math.PI - RING.open / 2;
  /** A place `s` metres before the ring's end on one side, along it; before that end straight on, as the wagons come. */
  const lane = (s: number, side: number): { x: number; y: number; h: number } => {
    const a = side * Math.min(half, s / R);
    const [x, y] = spot(a, R);
    const h = front + a - (side * Math.PI) / 2;
    const rest = s - half * R;
    return rest > 0 ? { x: x - rest * Math.cos(h), y: y + rest * Math.sin(h), h } : { x, y, h };
  };
  for (let i = 0; i < n; i++) {
    const q = i - (n - 1) / 2;
    const side = q < 0 ? -1 : 1;
    const own = Math.abs(q) * RING.every * man;
    // The first ones drive to the front, the last ones stay at the ends.
    const late = Math.abs(q) / (n / 2);
    const u = Math.min(1, Math.max(0, (came - 0.45 * late) / 0.55));
    const drive = (1 - u) ** 2;
    const far = drive * (half * R + 10 * man);
    const p = lane(own + far, side);
    const rolling = u > 0 && u < 1 ? Math.min(1, 6 * (1 - u)) : 0;
    if (u <= 0 && came < 1) continue;
    const a = (side * own) / R;
    // Once the attackers are in, the wagons before them tip over one after another; the others stay as they are.
    const near = fell >= 0 && Math.abs(a) < 1.15;
    const hit = near && H(i, id + 50) < 0.93 ? Math.min(1, Math.max(0, (fell - 3.5 * H(i, id + 51) - 1.5 * Math.abs(a)) / 0.9)) : 0;
    // People and oxen there draw back to the open side.
    const flee = near ? ease((fell - 1.5 * Math.abs(a)) / 10) : 0;
    const [ox, away] = [spot(a, R - (on.siege ? 9.5 : 4) * man - 3 * H(i, id + 53) * man), spot(Math.PI + 0.7 * a, (0.45 + 0.4 * H(i, id + 57)) * R)];
    // Wheels shake under blows.
    const shake = siege && !hit ? 0.03 * siege.war * Math.sin(9 * t + 5 * i) * Math.max(0, 1 - 1.2 * Math.abs(a)) : 0;
    const enter = came < 1 ? Math.min(1, u * 12) : 1;
    wagon(out, { x: p.x, y: p.y, h: p.h + shake + (u >= 1 ? 0.1 * (H(i, id + 52) - 0.5) : 0), id: i + 31 * id, shown: alpha * enter, go: rolling, team: ease(rolling), aside: [ox[0] + (away[0] - ox[0]) * flee, ox[1] + (away[1] - ox[1]) * flee], broken: hit }, on);
    if (u < 0.98 && came < 1) continue;
    const up = came < 1 ? ease((u - 0.98) / 0.02) : 1;
    // On the wagon and in the gap beside it men with spears, behind them women and children.
    for (let k = 0; k < 5; k++) {
      const m = 10 * i + k;
      const [kind, r, da, high] = ([["armed", 0, -0.28, 0.62], ["armed", -0.95, 0.5, 0], ["woman", -1.6, -0.35, 0], ["child", -2.1, 0.1, 0], ["woman", -1.9, 0.42, 0]] as const)[k]!;
      if (H(m, id + 54) < 0.18) continue;
      const jitter = (H(m, id + 55) - 0.5) * 0.5;
      const b = a + ((da + 0.3 * jitter) * RING.every * man) / R;
      const [x1, y1] = spot(b, R + (r - (siege && k > 1 ? 2.4 : 0) + (k ? jitter : 0)) * man);
      // They stop well inside, near the open side.
      const [x2, y2] = spot(Math.PI + 0.5 * a, (0.25 + 0.5 * H(m, id + 56)) * R);
      const [x, y] = [x1 + (x2 - x1) * flee, y1 + (y2 - y1) * flee];
      const runs = flee > 0 && flee < 1;
      // He turns to his way as he sets off and back once he is there, over the first and the last part of it.
      const goes = ease(Math.min(1, 8 * flee, 8 * (1 - flee)));
      const [rest, way] = [front + b, Math.atan2(-(y2 - y1), x2 - x1)];
      (out.folk ??= []).push({
        x, y, h: rest + goes * Math.atan2(Math.sin(way - rest), Math.cos(way - rest)), up: high * man * (1 - Math.min(1, 6 * flee)), kind, id: m,
        shown: alpha * up, go: goes, walked: flee * Math.hypot(x2 - x1, y2 - y1), war: kind === "armed" && !runs ? siege?.war ?? 0 : 0,
      });
    }
  }
}

export const wagonRing: GroupKit = {
  elements: [
    { id: "wagon-ring", family: "prop", what: "Wagons end to end in a ring that is open to the rear (`facing` is its front), armed men on them and between them, women and children behind. `gathers` lets the wagons drive together; a battle's `walls` lets it hold and be stormed", stands_for: "Wagons drawn up as a rampart, where the sources name one. Its shape, its size and the number of wagons are invented", count_means: "exact", sides: mayOwn("wagon-ring"), params: [{ name: "size", range: [0.5, 1.5], what: "How large the ring is, 1 as usual" }, { name: "facing", range: [0, 360], what: "Where its closed front looks, degrees from north towards east" }], verbs: ["appear", "gather", "hold", "break", "fade"], layer: "troops", scale: "in a battle that names it in `walls` it keeps the battle's metres; else it keeps its size on the picture. Never true to scale", status: "draft", version: 1, look: "docs/style.md, the block style" },
  ],
  german: { "wagon-ring": ["Wagenburg", "Wagenburgen"] },
  open: 1150,
  stand: (out, n, on) => ring(out, n.x, n.y, n.facing ?? 0, n.size ?? 1, n.alpha, on, seedOf(n)),
};
