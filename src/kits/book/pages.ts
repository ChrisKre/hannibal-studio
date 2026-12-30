/** The pages of an episode's cards: what lies on each, and where its windows are at a second. Units of the 1280 × 720 layout. */
import { type Card, TITLE_CLOCK } from "../../scene/cards.ts";
import { lookOfSide } from "../../scene/settings.ts";
import { ease } from "../kit.ts";
import type { PageLook, Passage, Window } from "./draw.ts";
import { LEAD } from "./relief.ts";

/** The title's window (middle and half its size), and how wide the whole map lies behind it once the page has closed in. */
const WINDOW = [856, 360, 356, 286] as const;
const [BEHIND, FULL] = [1040, 1280];
/** The chapter's drawing. */
const DRAWING = [900, 356, 318, 300] as const;
const share = (t: number, from: number, long: number) => ease(Math.min(1, Math.max(0, (t - from) / long)));

/** The skin, the candle and everything that lies on the page. */
export function pageLook(c: Card): PageLook {
  const javelin = lookOfSide(c.side).men === "legionary", black = c.page === "black";
  if (c.kind === "title") return {
    black, lamp: [250, -10], seed: 0,
    lay(r) {
      const [x, y, w, h] = WINDOW;
      r.frame([x - w - 26, y - h - 32, x + w + 34, y + h + 30], javelin, 0.95);
      const R = 74, title = r.fit(c.main, 150, 390, 330), line = title.size * LEAD, top = y - 4 - (2 * R + 24 + title.lines.length * line) / 2;
      r.shield(c.side, 54 + R, top + R, R, 1.72);
      r.say(c.series.toUpperCase(), 74 + 2 * R, top + R + 4, "name", 35, 1.95, 2.3);
      r.say(c.over ?? "", 75 + 2 * R, top + R + 44, "small", 34, 2.2, 2.45);
      r.lines(title, 52, top + 2 * R + 24 + line * 0.76, 2.5, 3.5);
    },
  };
  if (c.kind === "chapter") return {
    black, lamp: [320, 20], seed: 1 + c.number,
    lay(r) {
      const title = r.fit(c.main, 118, 470, 340), line = title.size * LEAD, first = 372 - ((title.lines.length - 1) * line) / 2, foot = first + (title.lines.length - 1) * line;
      r.say(c.over ?? "", 84, first - title.size * 0.78 - 26, "small", 50, 0.2, 0.5);
      r.lines(title, 80, first, 0.4, 1.1);
      r.thorn([70, foot + 58], [560, foot + 58], 0.6, 4);
      r.spear([580, foot + 52], [60, foot + 62], 0.5, javelin, 2);
    },
  };
  return {
    black, lamp: [260, -20], seed: 0.5,
    lay(r) {
      const title = r.fit(c.main, 118, 620, 228), [first, second, button] = c.free!;
      const [x0, x1, y0, y1] = [first![0], first![0] + first![2], first![1], second![1] + second![3]];
      r.frame([x0 - 30, y0 - 26, x1 + 28, y1 + 28], javelin, 0.2);
      r.say(c.over ?? "", 82, 160, "small", 52, 0.4, 0.8);
      r.lines(title, 80, 186 + title.size * 0.8, 0.7, 1.7);
      r.line(first!, false, 0.6);
      r.line(second!, false, 0.8);
      r.line(button!, true, 1);
      r.say("Abonnieren", button![0] + button![2] + 30, button![1] + button![3] / 2 + 18, "title", 52, 1.1, 1.5);
    },
  };
}

/** The windows at second t; `story` is where in the picture of the map the story begins (0 to 1 from the upper left). */
export function pageAt(c: Card, t: number, story: readonly [number, number]): { windows: Window[]; burn?: Passage } {
  if (c.kind === "chapter") return { windows: [{ box: DRAWING, map: [DRAWING[0], DRAWING[1], 1130], ink: 1, open: share(t, 0.1, 1.3), colour: Math.min(1, Math.max(0, (t - 1.7) / 1.5)) ** 1.3 }] };
  if (c.kind === "end") return { windows: c.free!.slice(0, 2).map(([x, y, w, h], i) => ({ box: [x + w / 2, y + h / 2, w / 2, h / 2], map: [x + w / 2, y + h / 2, w * 1.1], ink: 0.35, open: share(t, 0.6 + 0.3 * i, 1.3) })) };
  // The whole map shrinks into the window and comes forward again as the page burns.
  const { closed, fire } = TITLE_CLOCK, back = share(t, fire - 0.3, 1.05), k = share(t, closed - 1.25, 1.25) * (1 - back);
  const [x, y, w] = [FULL / 2 + (WINDOW[0] + 34 - FULL / 2) * k, WINDOW[1], FULL + (BEHIND - FULL) * k], h = (w * 720) / FULL;
  return {
    windows: [{ box: WINDOW, map: [x, y, w], wider: 900 * (1 - share(t, 0.25, 1.35)) }],
    burn: { way: "fire", k: Math.min(1, Math.max(0, (t - fire + 0.1) / 1.75)) ** 1.35, at: [x + (story[0] - 0.5) * w, y + (story[1] - 0.5) * h] },
  };
}
