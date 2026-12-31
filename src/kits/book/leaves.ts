/** The layouts of the pages inside a scene (index.ts says what each is for): what lies on each, and its windows at a second. Units of the 1280 × 720 layout. */
import { CARDS, lookOfSide, type Side } from "../../scene/settings.ts";
import { COMMANDERS } from "../banner/index.ts";
import { ease } from "../kit.ts";
import type { PageLook, Window } from "./draw.ts";
import { type Leaf, type LeafKind, type LeafNow, type LeafLine, PASS } from "./index.ts";
import type { Relief } from "./relief.ts";

type At = [number, number];
type Box = readonly [number, number, number, number];
/** Where a page's own clock stands when it begins to come: what lies on it is written while it can be seen. */
const LEAD = 0.55 * PASS;
export const clockOf = (n: Pick<LeafNow, "age">): number => Math.max(0, n.age - LEAD);
const share = (t: number, from: number, long: number) => ease(Math.min(1, Math.max(0, (t - from) / long)));

/** The windows on the running picture: the box, and where the picture lies behind it (middle and width). */
const LAND: Partial<Record<LeafKind, { box: Box; map: readonly [number, number, number] }>> = {
  question: { box: [640, 380, 620, 330], map: [640, 360, 1280] },
  year: { box: [640, 360, 640, 360], map: [640, 360, 1280] },
  scene: { box: [640, 308, 548, 246], map: [640, 308, 1160] },
  plan: { box: [640, 312, 560, 262], map: [640, 312, 1180] },
  thing: { box: [640, 396, 556, 258], map: [640, 396, 1180] },
  outcome: { box: [390, 350, 330, 278], map: [390, 350, 1120] },
};
const FACE = { person: [[330, 350, 232, 262]], opponents: [[300, 280, 236, 226], [980, 280, 236, 226]] } as const;
/** Side by side, about a middle: how far left and right of it each of n stands. */
const spread = (n: number, i: number, wide: number) => 640 + (i - (n - 1) / 2) * (wide / n);
const german = (n: number) => n.toLocaleString("de-DE");

/** How many one spear stands for, so that no number needs more than 22: 1, 2 or 5 with noughts. */
export function each(lines: readonly LeafLine[]): number {
  const most = Math.max(...lines.map((l) => l.number!)) / 22;
  for (let k = 1; ; k *= 10) for (const v of [1, 2, 5]) if (v * k >= most) return v * k;
}

/** `px`: where a place of the stage is in the picture, in units; `seed` which piece of skin; `faces`: who of `who` has a portrait. */
export function leafLook(x: Leaf, n: LeafNow, px: (p: readonly [number, number]) => At, faces: readonly boolean[], seed: number): PageLook {
  const side: Side = x.of ?? COMMANDERS[x.who?.[0] ?? ""]?.side ?? CARDS!.side;
  const javelin = lookOfSide(side).men === "legionary";
  const land = LAND[x.page];
  const on = (p: readonly [number, number]): At => { const [a, b] = px(p), [mx, my, mw] = land!.map; return [mx + ((a - 640) * mw) / 1280, my + ((b - 360) * mw) / 1280]; };
  const lines = x.lines ?? [];
  const lay: Record<Exclude<LeafKind, "turn">, (r: Relief) => void> = {
    question(r) {
      r.shield(side, 640, 118, 62, 0.2);
      r.thorn([560, 118], [150, 118], 0.2, 3);
      r.thorn([720, 118], [1130, 118], 0.2, 5);
      const f = r.fit(x.words!, 78, 980, 370);
      r.lines(f, 640, 428 - ((f.lines.length - 1) * f.lead) / 2 + 0.3 * f.size, 0.5, 1.8, true);
    },
    year(r) {
      if (x.words) r.say(x.words, 640, 176, "small", 58, 0.3, 0.8, true);
      const f = r.fit(`${x.number} v. Chr.`, 250, 960, 240);
      r.lines(f, 640, 420, 0.5, 1.3, true);
      r.spear([1240, 540], [40, 540], 0.3, javelin, 5);
      r.thorn([60, 540], [1220, 540], 0.5, 4);
      for (const d of [-1, 0, 1]) if (x.number! - d > 0) {
        r.knob(640 + 310 * d, 540, d ? 11 : 19, 0.7, !d);
        r.say(String(x.number! - d), 640 + 310 * d, 614, d ? "small" : "name", d ? 34 : 44, 0.8, 1.2, true);
      }
    },
    person(r) {
      if (faces[0]) r.frame([62, 54, 598, 652], javelin, 0, "lb");
      r.shield(side, faces[0] ? 738 : 330, faces[0] ? 200 : 350, faces[0] ? 58 : 190, 0.4);
      const f = r.fit(x.words!, 118, 520, 240);
      r.lines(f, 676, 384, 0.7, 1.3);
      if (x.note) { const g = r.fit(x.note, 46, 500, 170, "small"); r.lines(g, 682, 384 + (f.lines.length - 1) * f.lead + 76, 1.3, 2.1); }
    },
    opponents(r) {
      const of = x.who!.map((w) => COMMANDERS[w]!);
      r.thorn([500, 560], [780, 40], 0.4, 3);
      r.thorn([780, 560], [500, 40], 0.4, 5);
      r.spear([470, 620], [806, 20], 0.4, lookOfSide(of[0]!.side).men === "legionary", 3, 1.5);
      r.spear([810, 620], [474, 20], 0.55, lookOfSide(of[1]!.side).men === "legionary", 7, 1.5);
      of.forEach((p, i) => {
        r.shield(p.side, i ? 980 : 300, faces[i] ? 540 : 300, faces[i] ? 46 : 170, 0.7 + 0.1 * i);
        r.lines(r.fit(p.name, 82, 470, 90), i ? 980 : 300, 668, 0.9 + 0.2 * i, 1.4 + 0.2 * i, true);
      });
    },
    scene(r) {
      r.frame([60, 40, 1220, 576], javelin, 0);
      r.lines(r.fit(x.words!, 58, 1100, 66), 640, 658, 0.7, 1.4, true);
    },
    source(r) {
      const f = r.fit(x.words!, 66, 830, 360), top = 330 - ((f.lines.length - 1) * f.lead) / 2, foot = top + (f.lines.length - 1) * f.lead;
      r.lines(f, 100, top, 0.5, 0.9 + x.words!.length / 45, false);
      r.spear([940, foot + 70], [90, foot + 74], 0.3, javelin, 6, 1);
      r.thorn([110, foot + 74], [920, foot + 74], 0.5, 4);
      r.lines(r.fit(x.source!, 46, 830, 60, "small"), 100, foot + 148, 1.4, 1.9);
      r.shield(side, 1110, 330, 96, 0.3);
    },
    tellings(r) {
      r.lines(r.fit(x.words!, 50, 1100, 62, "small"), 640, 98, 0.1, 0.5, true);
      lines.forEach((l, i) => {
        const [mx, t] = [i ? 958 : 322, 0.4 + 0.8 * i];
        r.lines(r.fit(l.source!, 88, 480, 100), mx, 200, t, t + 0.4, true);
        r.thorn([mx - 220, 236], [mx + 220, 236], t + 0.1, 4);
        r.lines(r.fit(l.words, 46, 470, 280, "small"), mx, 318, t + 0.3, t + 1.2, true);
        if (l.note) r.say(l.note.toUpperCase(), mx, 640, "name", 30, t + 1, t + 1.3, true);
      });
      r.spear([640, 700], [640, 140], 0.2, javelin, 2, 1.3);
    },
    plan(r) {
      const way = n.way.map(on);
      r.strokes(way, 1.0, 2.2);
      const [ex, ey] = way.at(-1)!, f = r.fit(x.words!, 56, 420, 60), wide = 0.24 * f.size * x.words!.length;
      const [lx, ly] = [Math.min(1160 - wide, Math.max(120 + wide, ex)), ey > 170 ? ey - 34 : ey + 66];
      r.halo(f.lines.join(" "), lx, ly, "title", f.size, 2.1);
      r.say(f.lines.join(" "), lx, ly, "title", f.size, 2.1, 2.5, true);
      if (x.note) r.lines(r.fit(x.note, 42, 1100, 54, "small"), 640, 656, 0.6, 1.5, true);
    },
    numbers(r) {
      r.lines(r.fit(x.words!, 74, 1100, 84), 640, 100, 0.1, 0.5, true);
      const one = each(lines), wide = 1160 / lines.length;
      const step = Math.min(19.5, (wide - 50) / Math.max(...lines.map((l) => l.number! / one)));
      lines.forEach((l, j) => {
        const [mx, count, t] = [spread(lines.length, j, 1160), Math.max(1, Math.round(l.number! / one)), 0.4 + 0.75 * j];
        for (let i = 0; i < count; i++) { const at = mx + (i - (count - 1) / 2) * step, h = Math.sin(i * 12.9 + j * 78.2) * 11; r.spear([at + 2 * Math.sin(i + j), 478], [at + 6 * Math.sin(3 * i + j), 190 - h], t + i * 0.02, javelin, i + 20 * j, 0.62); }
        r.lines(r.fit(german(l.number!), 84, wide - 20, 90), mx, 556, t + 0.4, t + 0.8, true);
        r.lines(r.fit(l.words, 42, wide - 20, 52, "small"), mx, 606, t + 0.6, t + 0.9, true);
      });
      r.lines(r.fit(`Ein Speer steht für etwa ${german(one)} ${x.note}.${x.source ? ` Zahlen nach ${x.source}.` : ""}`, 32, 1140, 42, "small"), 640, 668, 1 + 0.75 * lines.length, 1.6 + 0.75 * lines.length, true);
    },
    thing(r) {
      r.lines(r.fit(x.words!, 76, x.note ? 540 : 1100, 80), 92, 106, 0.2, 0.7);
      if (x.note) r.lines(r.fit(x.note, 36, 500, 46, "small"), 680, 102, 0.6, 1.2);
      // The labels stand below their places, each in its own third, from left to right.
      const order = lines.map((_, i) => i).sort((a, b) => on(n.spots[a]!)[0] - on(n.spots[b]!)[0]);
      order.forEach((i, k) => {
        const [mx, t, l] = [spread(lines.length, k, 1080), 0.9 + 0.5 * k, lines[i]!];
        r.pointer([mx, 548], on(n.spots[i]!), t);
        for (const [s, hand, size, y] of [[l.words, "title", 44, 588], [l.note, "small", 32, 624]] as const) if (s) { const f = r.fit(s, size, 1080 / lines.length - 16, size + 6, hand); r.halo(f.lines.join(" "), mx, y, hand, f.size, t + 0.1); r.say(f.lines.join(" "), mx, y, hand, f.size, t + 0.1, t + 0.5, true); }
      });
    },
    outcome(r) {
      r.frame([36, 48, 756, 654], javelin, 0, "br");
      r.broken(side, 1010, 170, 88, 0.6);
      r.spear([1190, 20], [960, 300], 0.8, javelin, 3, 1.1);
      const f = r.fit(x.words!, 96, 440, 200);
      r.lines(f, 800, 400, 1.0, 1.7);
      if (x.note) r.lines(r.fit(x.note, 42, 420, 150, "small"), 804, 400 + (f.lines.length - 1) * f.lead + 72, 1.6, 2.3);
    },
  };
  const lamp: Partial<Record<LeafKind, At>> = { person: [900, -30], source: [260, -20], thing: [900, -20], plan: [240, -20], outcome: [1000, -20] };
  return { black: x.skin === "black", lamp: lamp[x.page] ?? [640, -30], seed, lay: lay[x.page as Exclude<LeafKind, "turn">] };
}

/** The windows of a page at its second t. */
export function leafAt(x: Leaf, t: number, faces: readonly boolean[]): Window[] {
  if (x.page === "person" || x.page === "opponents") return FACE[x.page].flatMap((box, i) => (faces[i] ? [{ box, map: [box[0], box[1], 2 * box[2] + 60, 2 * box[2] + 60] as const, shows: faces.slice(0, i).filter(Boolean).length, ...(x.page === "person" ? { ink: 0.85, open: share(t, 0, 0.8), colour: Math.min(1, Math.max(0, t - 0.9)) ** 1.3 } : { open: share(t, 0.2 * i, 0.9) }) }] : []));
  const land = LAND[x.page];
  if (!land) return [];
  if (x.page === "question" || x.page === "year") return [{ ...land, ink: x.page === "year" ? 0.16 : 0.26, open: share(t, 0, 1.2) }];
  // What somebody means to do is only drawn; what happens has colour.
  if (x.page === "plan") return [{ ...land, ink: 0.8, open: share(t, 0, 1.2) }];
  return [land];
}
