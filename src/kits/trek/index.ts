/**
 * A people on the move with its wagons, and the same people on foot (elements a scene places as groups). Everything is counted in heights of a man as the picture shows him, so people, wagons and troops fit each other.
 * How many wagons and people there are counts nobody; what they look like is invented (docs/features/renderer/README.md,
 * "What no fact backs").
 */
import type { Pair } from "../../scene/model.ts";
import { mayOwn } from "../../scene/settings.ts";
import { type Camps, COUNTER_SIZE, ease, type Folk, type GroupKit, seedOf, type Site } from "../kit.ts";

const [WOOD, DARK, CLOTH, HORN] = ["#7a5836", "#54402b", "#c9b68c", "#d8cba8"];
const HIDES = ["#6b4a30", "#8a6a48", "#4f3a2a", "#a08562"];
const LOADS = ["#8f7440", "#6d5a3c", "#a48b5a", "#5e4a38"];
/** A wagon's body, long and wide, and how far its oxen reach before its middle; heights of a man. */
const [LONG, WIDE, TEAM] = [2.1, 1.05, 2.9];

/** What a wagon needs to be drawn: where its middle stands, which way it goes, and whether its oxen are before it (1), led aside (0). */
export interface Wagon {
  x: number;
  y: number;
  h: number;
  id: number;
  shown: number;
  go: number;
  team: number;
  /** Where the oxen stand once they are led aside. */
  aside?: Pair;
  /** 0 whole, 1 tipped over and broken. */
  broken?: number;
}

/** One ox wagon, whole or broken; the ring of wagons (../wagon-ring/) is made of the same. */
export function wagon(out: Camps, w: Wagon, { H, t, height, man }: Site): void {
  const k = man * w.shown;
  if (k <= 0) return;
  const [c, s] = [Math.cos(w.h), -Math.sin(w.h)];
  const z = height(w.x, w.y);
  const down = ease(w.broken ?? 0);
  // Broken it leans over on two wheels and sinks; which way is its own chance.
  const lean = down * (0.75 + 0.35 * H(w.id, 3)) * (H(w.id, 4) < 0.5 ? -1 : 1);
  const up: [number, number, number] | undefined = down ? [-Math.sin(lean) * s, Math.cos(lean), Math.sin(lean) * c] : undefined;
  const at = (f: number, side: number): Pair => [w.x + (f * c - side * s) * k, w.y + (f * s + side * c) * k];
  const put = (shape: "box" | "wheel" | "hood", f: number, side: number, high: number, L: number, tall: number, W: number, colour: string, shade = 1) => {
    // On a leaning wagon what lies higher also lies farther over.
    const [x, y] = at(f, side * Math.cos(lean) + high * Math.sin(lean));
    out.parts.push({ shape, x, y, z: z + (high * Math.cos(lean) - side * Math.sin(lean) + 0.25 * down) * k, h: w.h, ...(up ? { up } : {}), L: L * k, H: tall * k, W: W * k, colour, shade: shade * (1 - 0.35 * down) });
  };
  put("box", 0, 0, 0.55, LONG, 0.14, WIDE, WOOD, 1.1);
  for (const side of [-0.5, 0.5]) put("box", 0, side * WIDE, 0.78, LONG, 0.36, 0.09, WOOD, 0.95);
  for (const f of [-0.5, 0.5]) put("box", f * LONG, 0, 0.74, 0.09, 0.3, WIDE, WOOD, 0.85);
  // Every third wagon has a cloth over it, the others show what they carry.
  if (H(w.id, 5) < 0.36) put("hood", 0, 0, 0.72, 0.94 * LONG, 0.85, 1.02 * WIDE, CLOTH, 0.95 + 0.15 * H(w.id, 6));
  else
    for (let i = 0; i < 4; i++)
      put("box", -0.72 + 0.48 * i, (H(w.id, 7 + i) - 0.5) * 0.3, 0.85 + 0.1 * H(w.id, 11 + i), 0.44, 0.45 + 0.3 * H(w.id, 11 + i), 0.55 + 0.25 * H(w.id, 15 + i), LOADS[Math.floor(4 * H(w.id, 19 + i))]!, 1.1);
  for (const [f, side] of [[0.62, 1], [0.62, -1], [-0.62, 1], [-0.62, -1]] as const) {
    // One wheel of a broken wagon has come off and lies beside it.
    const off = down > 0 && f > 0 && side > 0;
    if (off) {
      const [x, y] = at(f + 0.9 * down, side * (0.62 + 0.8 * down));
      out.parts.push({ shape: "wheel", x, y, z: height(x, y) + (0.36 - 0.28 * down) * k, h: w.h, up: [0, Math.cos(1.45 * down), Math.sin(1.45 * down)], L: 0.72 * k, H: 0.72 * k, W: 0.12 * k, colour: DARK, shade: 0.9 });
    } else put("wheel", f, side * 0.62, 0.36, 0.72, 0.72, 0.12, DARK, 1.15);
  }
  put("box", LONG / 2 + 0.75, 0, 0.55, 1.6, 0.08, 0.08, WOOD, 0.9);
  if (w.broken && !w.aside) return;
  for (const side of [-1, 1]) {
    const [fx, fy] = at(TEAM - 0.55, side * 0.42);
    const [ax, ay] = w.aside ? [w.aside[0] + side * 0.6 * k * c, w.aside[1] + side * 0.6 * k * s] : [fx, fy];
    ox(out, ax + (fx - ax) * w.team, ay + (fy - ay) * w.team, w.aside ? w.h + (1 - w.team) * (1.2 + side) : w.h, k, w, side, t, height);
  }
}

function ox(out: Camps, x: number, y: number, h: number, k: number, w: Wagon, side: number, t: number, height: Site["height"]): void {
  const [c, s] = [Math.cos(h), -Math.sin(h)];
  const z = height(x, y);
  const coat = HIDES[(w.id * 2 + (side > 0 ? 1 : 0)) % HIDES.length]!;
  const box = (f: number, q: number, high: number, L: number, tall: number, W: number, colour: string, shade = 1) =>
    out.parts.push({ shape: "box", x: x + (f * c - q * s) * k, y: y + (f * s + q * c) * k, z: z + high * k, h, L: L * k, H: tall * k, W: W * k, colour, shade });
  // At his true pace his steps would be a blur: he goes at a steady beat.
  const step = 5 * t + 2 * w.id + side;
  box(0, 0, 0.62, 1.15, 0.5, 0.46, coat, 1.1);
  box(0.72, 0, 0.72 + 0.03 * Math.sin(2 * step) * w.go, 0.42, 0.34, 0.3, coat, 0.95);
  box(0.74, 0, 0.92, 0.08, 0.08, 0.72, HORN);
  for (const [f, q, ph] of [[0.42, 0.16, 0], [0.42, -0.16, Math.PI], [-0.42, 0.16, Math.PI], [-0.42, -0.16, 0]] as const) box(f + 0.14 * Math.sin(step + ph) * w.go, q, 0.2, 0.15, 0.42, 0.14, coat, 0.75);
}

/** How long a train with wagons is, how far apart its wagons go, how wide the people spread and how many walk; heights of a man. */
const TRAIN = { long: 34, wagon: 7.4, wide: 6.2, people: 105 };
const KINDS: readonly Folk["kind"][] = ["woman", "child", "man", "woman", "man", "child", "woman", "man", "armed", "child"];

/** People who walk one behind the other and beside each other, loosely, along the way their group came; with wagons or without. */
function train(out: Camps, on: Site, id: number, alpha: number, long: number, wagons: boolean): void {
  const { H, man } = on;
  const way = on.way!;
  /** The place `s` behind the head and `side` to the right of the way there; beside water it closes up to the middle. */
  const spot = (s: number, side: number, half: number) => {
    const [p, a, b] = [way.back(s), way.back(Math.max(0, s - half)), way.back(s + half)];
    const chord = Math.hypot(a.x - b.x, a.y - b.y);
    const h = chord > 1e-3 * man ? Math.atan2(-(a.y - b.y), a.x - b.x) : p.h;
    // Where the way bends all draw in towards it, the more the sharper: who walks outside would have to run, and where the
    // train turns back he would be on its other side at once.
    const q = side * ease(Math.min(1, chord / (Math.min(s, half) + half)));
    const to = (q: number): Pair => [p.x + q * Math.sin(h), p.y + q * Math.cos(h)];
    // Over a width in which they can still walk: closing up faster than that, a man leaps.
    const free = on.shore ? ease(on.shore(...to(q)) / (3 * man)) : 1;
    const [x, y] = to(q * free);
    return { x, y, h };
  };
  /** The same, and he looks where he himself goes. */
  const at = (s: number, side: number, half: number) => {
    const [p, a, b] = [spot(s, side, half), spot(Math.max(0, s - man), side, half), spot(s + man, side, half)];
    return Math.hypot(a.x - b.x, a.y - b.y) > 0.05 * man ? { ...p, h: Math.atan2(-(a.y - b.y), a.x - b.x) } : p;
  };
  const n = wagons ? Math.floor(long / TRAIN.wagon) : 0;
  const carts = Array.from({ length: n }, (_, i) => ({ s: (i + 0.75 + 0.34 * (H(i, id + 40) - 0.5) * 2 * (i ? 1 : 0.3)) * TRAIN.wagon, side: ((i + id) % 2 ? 1 : -1) * 2.4 * H(i, id + 41) }));
  carts.forEach((q, i) => {
    const p = at(q.s * man, q.side * man, 3.5 * man);
    wagon(out, { ...p, id: i + 17 * id, shown: alpha, go: way.go, team: 1 }, on);
  });
  const many = Math.round((TRAIN.people * long) / TRAIN.long);
  for (let i = 0; i < many; i++) {
    // Uneven: they crowd here and leave a gap there, each family for itself.
    const u = (i + 0.5) / many;
    const s = (u + 0.024 * Math.sin((7 + (id % 5)) * u * Math.PI + id)) * long + (H(i, id + 42) - 0.5) * 0.9;
    let side = (H(i, id + 43) + H(i, id + 44) - 1) * TRAIN.wide * (wagons ? 1 : 0.75);
    // Nobody walks in a wagon or its oxen: beside it he goes.
    for (const c of carts) {
      const [f, off] = [c.s - s, side - c.side];
      if (f > -TEAM - 0.4 && f < 0 + LONG / 2 + 0.7 && Math.abs(off) < 1.15) side = c.side + (off < 0 ? -1 : 1) * (1.15 + 0.5 * H(i, id + 45));
      if (f >= 0 && f < TEAM + 0.4 && Math.abs(off) < 1.15) side = c.side + (off < 0 ? -1 : 1) * (1.15 + 0.5 * H(i, id + 45));
    }
    const sway = 0.12 * Math.sin(0.9 * on.t + 6 * H(i, 46)) * way.go;
    const kind = KINDS[(i + id) % KINDS.length]!;
    const p = at(Math.max(0, s) * man, (side + sway) * man, 5 * man);
    (out.folk ??= []).push({ ...p, up: 0, kind, id: i, shown: alpha, go: way.go, war: 0 });
  }
}

const SAID = "A people on the move the sources name, with women, children and wagons";
export const trek: GroupKit = {
  elements: [
    { id: "trek", family: "prop", what: "Ox wagons, women, children, men and a few armed men, loosely along the way the group came: where it turns, the wagons turn after one another. Several marks are several groups", stands_for: `${SAID}. How many people and wagons, their order and their look are invented`, count_means: "nothing", sides: mayOwn("trek"), params: [{ name: "size", range: [0.4, 2.5], what: "How long the train is, 1 as usual" }], verbs: ["appear", "move", "turn", "fade"], layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 1, look: "docs/style.md, the block style" },
    { id: "people", family: "prop", what: "The same people without wagons", stands_for: "People on foot the sources name: refugees, survivors. How many they are and their look are invented", count_means: "nothing", sides: mayOwn("people"), params: [{ name: "size", range: [0.4, 2.5], what: "How long the train is, 1 as usual" }], verbs: ["appear", "move", "turn", "fade"], layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 1, look: "docs/style.md, the block style" },
  ],
  clear: 130,
  moves: true,
  german: { trek: ["Treck", "Trecks"], people: ["Menschen zu Fuß", "Gruppen zu Fuß"] },
  stand(out, n, on) {
    if (on.way) train(out, on, seedOf(n), n.alpha, (n.element === "trek" ? 1 : 0.75) * TRAIN.long * (n.size ?? 1), n.element === "trek");
  },
};
