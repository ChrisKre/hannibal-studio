/**
 * A campaign theme: the values the painted look takes on top of the house style (docs/style.md). The house style is
 * the code in painted.ts (layer order, how ground, rivers, path and woods are drawn); a new campaign is a new object
 * of this shape. The numbers are those of docs/style.md: change them there and here together.
 */
export type Rgb = [number, number, number];
export const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;

/** One rung of a theme's light ladder. The sun points east, north, up; `grade` is the strength of the warm grade. */
export interface Light {
  sun: [number, number, number];
  /** How much the heights are exaggerated for the light. */
  relief: number;
  /** Strength of the shadows heights throw, 0 for none. */
  cast: number;
  grade: number;
}
export type Rung = "day" | "evening" | "golden";
export const RUNGS: Rung[] = ["day", "evening", "golden"];

export interface Side {
  fill: string;
  light: string;
}
export type CounterStyle = "wood-worn" | "wood-clean";
export const COUNTER_STYLES: readonly CounterStyle[] = ["wood-worn", "wood-clean"];

export interface Theme {
  id: string;
  /** Ground colour by height in metres. */
  heights: [number, Rgb][];
  rock: Rgb;
  shade: Rgb;
  lit: Rgb;
  hollow: Rgb;
  castShadow: Rgb;
  /** Mottling: light on low ground, light on high ground, dark. */
  mottle: [Rgb, Rgb, Rgb];
  /** Crowns from dark to lit, the highlight under strong light, the darkest shade. */
  woods: [Rgb, Rgb, Rgb, Rgb, Rgb];
  /** Rivers, as #rrggbb: damp bank (multiplied into the ground), shallow edge, deep middle, sheen. */
  river: [string, string, string, string];
  /** The sea, and the paler water along the shore. */
  sea: [Rgb, Rgb];
  shadeMax: number;
  litMax: number;
  outside: string;
  /** The warm grade's own light, and what night multiplies the picture with. */
  night: string;
  lights: Record<Rung, Light>;
  /** The sides' colours on counters and cloth, by the scene's mark kinds. */
  sides: Record<string, Side>;
  /** The counter style a scene gets unless it is told another. Both are kept (docs/style.md). */
  counters: CounterStyle;
  /** The one sheet material: `blend` of the way from `from` to `to`. */
  sheet: { from: string; to: string; blend: number; ink: string };
  fonts: { names: string; captions: string; cream: string; files: { family: string; file: string; weight: string }[] };
  /** The rung a scene gets when it names none. */
  light: Rung;
}

/** The Hannibal theme: palette A in evening light (decided 7 December 2026). */
export const HANNIBAL: Theme = {
  id: "hannibal",
  heights: [
    [0, hex("#a2a348")], [450, hex("#9fa046")], [900, hex("#9c9a48")], [1400, hex("#a39458")],
    [1900, hex("#b0996c")], [2400, hex("#b89c7c")], [2900, hex("#cdb89a")], [3500, hex("#eadcc6")],
  ],
  rock: hex("#b09672"),
  shade: hex("#2b1a10"),
  lit: hex("#ffe9b8"),
  hollow: hex("#4a3d1e"),
  castShadow: hex("#3b2a3f"),
  mottle: [hex("#c2ad4e"), hex("#c0a884"), hex("#8b8838")],
  woods: [hex("#263014"), hex("#40501f"), hex("#6b7a30"), hex("#e0cc80"), hex("#141006")],
  river: ["#5c682e", "#5f8aa3", "#2f5a78", "#9fb9c6"],
  sea: [hex("#3f6a8c"), hex("#6d98b0")],
  shadeMax: 0.82,
  litMax: 0.7,
  outside: "#3a3220",
  night: "#6d67c2",
  lights: {
    day: { sun: [-0.6, 0.5, 0.8], relief: 1.5, cast: 0, grade: 0.15 },
    evening: { sun: [-0.8, 0.35, 0.5], relief: 1.25, cast: 0.4, grade: 0.5 },
    golden: { sun: [-0.9, 0.3, 0.27], relief: 0.95, cast: 0.58, grade: 0.85 },
  },
  light: "evening",
  sides: {
    carthaginians: { fill: "#5e2a63", light: "#93609a" },
    column: { fill: "#6d3a68", light: "#9a6d96" },
    allobroges: { fill: "#2c5a7c", light: "#5c8db0" },
    // docs/style.md: "Allobroges and other Gauls" share one colour; the Romans' is a proposal there.
    gauls: { fill: "#2c5a7c", light: "#5c8db0" },
    romans: { fill: "#8f2a22", light: "#c66a5c" },
    // Nobody's (the river people's boats before they are bought): plain wood. A proposal of the element canvases (#183).
    neutral: { fill: "#6b5a3e", light: "#9c8763" },
  },
  counters: "wood-clean",
  sheet: { from: "#eee3c6", to: "#d8be86", blend: 0.62, ink: "#2b1a0c" },
  fonts: {
    names: "Cinzel",
    captions: "'Alegreya Sans'",
    cream: "#fbf6e8",
    files: [
      { family: "Cinzel", file: "Cinzel.ttf", weight: "400 900" },
      { family: "Alegreya Sans", file: "AlegreyaSans-Medium.ttf", weight: "500" },
    ],
  },
};

export const THEMES: Record<string, Theme> = { hannibal: HANNIBAL };

/** What a page or a command picks: the look, and for the painted one a rung other than the theme's own. */
export interface Look {
  look: "fresco" | "painted";
  light?: Rung;
  /** One painted layer alone (painted.ts LAYERS), without the signs: for looking at what a layer holds. */
  layer?: string;
  /** The counter style, where the theme's own is not wanted. */
  counters?: CounterStyle;
  /** A sheet of every sign over the frame. */
  signs?: boolean;
}
