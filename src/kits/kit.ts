/**
 * What one effect of the shared collection gives the studio (docs/features/shared-studio/README.md): a `Kit`, or a `GroupKit` for
 * what a scene places as a group. An effect is a folder,
 * `src/kits/NAME/`: `index.ts` holds its part of this contract, `draw.ts` its picture over
 * the map or `ground.ts` what it puts on the ground. The engine knows no effect by
 * name: the scene format, the checks, the moment, the canvases, the evidence lens and the editor's list all walk src/kits/index.ts.
 *
 * `index.ts` runs in Node and in the browser and draws nothing; it takes only types from the engine, so nothing goes round in circles.
 */
import type { Element } from "../scene/elements.ts";
import type { Lockable, Mark, Pair, Pos } from "../scene/model.ts";

/** What a scene tells an effect: `at` reads a time of the script ("beat +1.5") as a second, `place` a place as stage metres. */
export interface Told {
  at(when: string): number;
  place(p: Pos): Pair;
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
  /** It lies over the whole picture and has no picture in draw.ts or ground.ts: weather, which the renderer draws with the light, the pages of the book, and the land cut open. */
  whole?: boolean;
  /** Part of a fight: the timeline lists it with the fights, not with the signs. */
  of_a_fight?: boolean;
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
  /** How much it is night, 0 to 1. */
  night?: number;
}
/** An effect's picture at one second, over the map. The engine puts the canvas back as it was afterwards. */
export type Draw<Now> = (ctx: CanvasRenderingContext2D, now: Now, pen: Pen) => void;

/** A plain shape standing on the ground: length, height and width in metres, colour and how light it is. */
export interface Part {
  shape: "stake" | "pole" | "tent" | "box" | "wheel" | "hood";
  x: number;
  y: number;
  z: number;
  /** Heading clockwise from east in radians. */
  h: number;
  /** What leans stands along this: east, up, south. */
  up?: [number, number, number];
  L: number;
  H: number;
  W: number;
  colour: string;
  shade: number;
}
/** The trodden ground of a camp, coloured on the land itself. */
export interface Soil {
  x: number;
  y: number;
  /** Metres of one of the camp's own units. */
  k: number;
  square: boolean;
  /** How bare it is trodden, 0 to 1; all of it unless said. */
  worn?: number;
}
/** One soft puff that faces the camera. `id` alone gives it its shape. */
export interface Puff {
  x: number;
  y: number;
  z: number;
  s: number;
  id: number;
  alpha: number;
  /** Pale smoke, as from damp wood and leaves: a sign meant to be seen. */
  pale?: true;
}
export interface Glow {
  x: number;
  y: number;
  z: number;
  /** How far it shines, in metres. */
  r: number;
  id: number;
  alpha: number;
}
/** One of the people an effect puts on the ground; the renderer draws him in the scene's look of its troops. */
export interface Folk {
  /** `armed`: a man of his side as its soldiers look. */
  kind: "man" | "woman" | "child" | "armed";
  x: number;
  y: number;
  /** Heading clockwise from east in radians. */
  h: number;
  /** Metres he stands above the ground: on a wagon. */
  up: number;
  id: number;
  shown: number;
  /** How much he walks and how much he fights, 0 to 1. */
  go: number;
  war: number;
  /** Metres he has gone for himself, by which he steps; without it he steps with his group. */
  walked?: number;
}
/** A shield that is on nobody's arm: carried off its place, falling, or on the ground. The renderer draws it as those of its side look, in every look of the troops. */
export interface Shield {
  side: string;
  x: number;
  y: number;
  z: number;
  /** Which way its outside looks, and its long side: east, north, up. */
  out: [number, number, number];
  long: [number, number, number];
  /** How tall the man is whose shield it is, in metres. */
  tall: number;
}
/** What a man does with his hands while he is not in his ranks. */
export type Work = "stand" | "dig" | "hammer" | "pull" | "bend" | "carry" | "sit";
/** A soldier who has left his ranks: where he is instead and what he does there. The renderer draws the same man. */
export interface Busy {
  x: number;
  y: number;
  /** Heading clockwise from east in radians. */
  h: number;
  /** Metres he has gone, and how much he walks, 0 to 1. */
  walked: number;
  go: number;
  work: Work;
  /** How much he is at it, 0 to 1. */
  busy: number;
  /** He carries shield and weapon. */
  armed: boolean;
  there: number;
  /** He stands in his ranks again; only his feet go on counting from the way he has gone. */
  back?: true;
  /** How far beside his place in the ranks he stands, in metres, and how tall he is there, 1 as in the ranks: a camp on the map is drawn smaller than the armies. */
  shift?: Pair;
  tall?: number;
}
/** What effects, camps and cities put on the ground: pieces, trodden soil, flames, smoke and the glow of fires. */
export interface Camps {
  parts: Part[];
  soil: Soil[];
  flames: Puff[];
  smoke: Puff[];
  glows: Glow[];
  folk?: Folk[];
  shields?: Shield[];
  /** The men (`Soldier.id`) who carry no shield of their own now: it hangs on another, or he has thrown it away. */
  bare?: Set<string>;
  /** The men (`Soldier.id`) who are at work outside their ranks. */
  busy?: Map<string, Busy>;
}

/** One man where he stands at a second, for an effect that leaves troops or meets them. */
export interface Soldier {
  /** The same man at every second. */
  id: string;
  x: number;
  y: number;
  /** The ground or the deck under his feet, and how tall he is, in metres. */
  z: number;
  tall: number;
  /** How far he has fallen, 0 to 1. */
  low: number;
  /** He runs from the fight. */
  flees: boolean;
  /** Where he looks, clockwise from east in radians, and whose he is. */
  h: number;
  side: string;
  /** He sits on a horse. */
  rides?: true;
  /** How high he carries his shield above his feet, in his own heights; none for who has no shield. */
  arm?: number;
}

/** Where an effect stands: `H` gives the same number for the same block, `mpu` metres per layout unit, `i` its place in the list. */
export interface Ground {
  H: (i: number, j?: number) => number;
  t: number;
  mpu: number;
  height(x: number, y: number): number;
  i: number;
  /** How much smaller things are on wide pictures, and how many layout units one of the troops' own units is. */
  size?: number;
  unit?: number;
  /** A campaign map, not a picture close up, and how tall a man of its armies is there, in metres, where the scene's own camera stands at a second. */
  map?: boolean;
  man?(t: number): number;
  /** Metres to the water's edge, less than 0 on the water. */
  shore?(x: number, y: number): number;
  /** On a campaign map: metres to the bed of the nearest river as it is drawn at a second, 0 or less in it. */
  river?(x: number, y: number, t: number): number;
  /** The land lies in the high mountains. */
  high?(x: number, y: number): boolean;
  /** The men of a group at any second, in the size of this picture; those of a people on the move and its wagons without women and children. */
  soldiers?(group: string, t: number): Soldier[];
  /** Where a group's pack animals and elephants stand at a second. */
  beasts?(group: string, t: number): { id: string; x: number; y: number }[];
  /** The same men where the scene's own camera sees them at that second: who is chosen among them stays chosen, however the picture zooms. */
  chosen?(group: string, t: number): Soldier[];
  /** All entries of this effect that show now, this one among them. */
  all?: readonly unknown[];
}
/** What an effect puts on the ground at one second: pieces, soil, flames, smoke and glow, which the renderer lights and hides behind hills. */
export type Stand<Now> = (out: Camps, now: Now, ground: Ground) => void;

/** Where a group's mark stands: `size` is how much smaller things are on wide pictures, `id` the mark's own number, `side` whose colours it has, `marks` all that stands in the picture. */
export interface Site extends Omit<Ground, "i"> {
  size: number;
  /** A campaign map, not a picture close up. */
  map: boolean;
  id: number;
  side: string;
  marks: readonly Mark[];
  /** How tall a man stands in this picture, in metres of the ground. */
  man: number;
  /** For what `moves`: the place and heading so many metres back along the way it came, and how much it goes, 0 to 1. */
  way?: { back(s: number): { x: number; y: number; h: number }; go: number };
  /** How far it has come together, 0 to 1 (the group's `gathers`). */
  gathered?: number;
  /** In a battle that names it in `walls`: how hard it is fought for, 0 to 1, and seconds since it was stormed, below 0 before. */
  siege?: { war: number; fell: number };
}
/** Elements a scene places as a group (scene list `groups`), but that are no troops: a camp, a fire. The scene gives their place, side and time. */
export interface GroupKit {
  elements: readonly Element[];
  /** In German, by element: one of it, and several. */
  german: Record<string, [string, string]>;
  /** How far round its place no tree stands, in metres, where it is wider than a unit. */
  clear?: number;
  /** How far round its place the land is open, in metres: no tree in the whole circle. */
  open?: number;
  /** It is drawn along the way it came (`Site.way`). */
  moves?: boolean;
  /** It can burn: how far it reaches, in metres. A fire within sets it alight and is not drawn by itself. */
  burns?(site: Pick<Site, "mpu" | "size">): number;
  stand(out: Camps, mark: Mark, site: Site): void;
}

/** What the catalogue says of the size of troops and camps, and of props and fires. */
export const COUNTER_SIZE = "keeps its size on the picture, smaller on wide pictures (data/block-style.json, `close` and `campaign`); never true to scale";
export const PROP_SIZE = "larger than life; keeps its size on the picture, smaller on wide pictures; never a size or a count";

/** A number that stands for one mark of a group: two groups never look alike. */
export const seedOf = (n: Pick<Mark, "group" | "index">): number => [...n.group].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) + 13 * n.index;

/** Starts and stops gently: 0 to 1. */
export const ease = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};
