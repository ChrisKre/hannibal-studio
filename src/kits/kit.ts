/**
 * What one effect of the shared collection gives the studio (docs/features/shared-studio/README.md). An effect is a folder,
 * `src/kits/NAME/`: `index.ts` holds its part of this contract, `draw.ts` its picture over
 * the map or `ground.ts` what it puts on the ground. The engine knows no effect by
 * name: the scene format, the checks, the moment, the canvases, the evidence lens and the editor's list all walk src/kits/index.ts.
 *
 * `index.ts` runs in Node and in the browser and draws nothing; it takes only types from the engine, so nothing goes round in circles.
 */
import type { Camps } from "../scene/block-camps.ts";
import type { Element } from "../scene/elements.ts";
import type { Lockable, Pair, Pos } from "../scene/model.ts";

/** What a scene tells an effect: `at` reads a time of the script ("beat +1.5") as a second, `place` a place as stage metres. */
export interface Told {
  at(when: string): number;
  place(p: Pos): Pair;
  /** Where the marks of a group stand at a second. */
  marks(group: string, t: number): Pair[];
}

/** One effect. `Entry` is what stands in the scene file, `Now` what there is to draw at one second. */
export interface Kit<Entry extends Lockable = any, Now = any> {
  /** The scene file's list of its entries; `Moment.effects` holds what shows under the same name. */
  list: string;
  /** In German, what one entry is called in the editor and the evidence lens. */
  name: string;
  /** And what several are called. */
  names: string;
  /** What one entry is called where its groups tell it from the next; `who` gives a group's name. */
  title?(x: Entry, who: (group: string) => string): string;
  /** Its entry in the catalogue (`npm run elements`); none for a gesture that shows no thing. */
  element?: Element;
  /** The fields of an entry that are times of the script: when it starts and, with a second one, when it ends. */
  times: [string] | [string, string];
  /** Every place an entry names; each must be known. When `held`, the editor shows a handle in their middle that can be dragged. */
  places(x: Entry): Pos[];
  held: boolean;
  /** Part of a fight: the timeline lists it with the fights, not with the signs. */
  of_a_fight?: boolean;
  /** The renderer cannot draw it yet: the issue that says so. A scene with an entry is refused until then. */
  undrawn?: string;
  /** Every group an entry names; each must be known. */
  groups?(x: Entry): string[];
  /** Refuses an entry with an error that says what to change. Its times and places are read by the engine already. */
  check?(x: Entry, told: Told): void;
  /** What shows at second `t`, from the entry, its place `i` in the list and the second alone; null when nothing does. */
  now(x: Entry, t: number, told: Told, i: number): Now | null;
  /** What an entry without facts is: a guess (`assumed`), worked out (`reckoned`), or for the picture only (`invented`). */
  without_facts: "assumed" | "reckoned" | "invented";
  /** Whether its places are a line, for the lens. */
  line?: boolean;
  /** Its canvas for the owner: `cuts` hold still, each for a picture `km` wide taken `held` seconds in; `on` is a point in shares of a width. */
  canvas?(cuts: { id: string; km: number; held: number }[], on: (dx: number, dy: number, km: number) => Pair): Entry[];
}

/** What an effect draws with: the ground's metres to picture pixels, pixels per layout unit, the second. */
export interface Pen {
  px(p: readonly [number, number]): [number, number];
  u: number;
  t: number;
  /** The look's own ink over the map: light, and the dark edge that lets it read on light ground. */
  ink: string;
  halo: string;
}
/** An effect's picture at one second, over the map. The engine puts the canvas back as it was afterwards. */
export type Draw<Now> = (ctx: CanvasRenderingContext2D, now: Now, pen: Pen) => void;

/** Where an effect stands: `H` gives the same number for the same block, `mpu` metres per layout unit, `i` its place in the list. */
export interface Ground {
  H: (i: number, j: number) => number;
  t: number;
  mpu: number;
  height(x: number, y: number): number;
  i: number;
}
/** What an effect puts on the ground at one second: pieces, soil, flames, smoke and glow, which the renderer lights and hides behind hills. */
export type Stand<Now> = (out: Camps, now: Now, ground: Ground) => void;

/** Starts and stops gently: 0 to 1. */
export const ease = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};
