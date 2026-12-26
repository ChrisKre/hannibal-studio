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
/** `wood-face` (element v2, #220, a proposal): no rim, the side's colour over the whole block with the grain showing through. */
export type CounterStyle = "wood-worn" | "wood-clean" | "wood-face";
export const COUNTER_STYLES: readonly CounterStyle[] = ["wood-worn", "wood-clean", "wood-face"];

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
  /**
   * One empire, one colour across every element (the owner's rule, 8 December 2026): each empire's colour, the scene
   * sides that are it and the realm file's colour key on the map. `empireProblems` holds sides and realm plates to it.
   */
  empires?: Record<string, Empire>;
  /** The counter style a scene gets unless it is told another. Both are kept (docs/style.md). */
  counters: CounterStyle;
  /** The one sheet material: `blend` of the way from `from` to `to`. */
  sheet: { from: string; to: string; blend: number; ink: string };
  fonts: { names: string; captions: string; cream: string; files: { family: string; file: string; weight: string }[] };
  /** The rung a scene gets when it names none. */
  light: Rung;
  /** A grade of the theme's own in place of the warm one: a soft warm light from the sun's corner, darker edges. */
  grade?: { warm: string; vignette: string };
  /** The paper's darker corners and how strong its grain is. */
  paper?: { edge: string; grain: number };
  /** Strength of the relief laid over the ground once more, for crisper mountains (0 or absent: none). */
  crisp?: number;
  /** A dark line on the sea side of the coast: width in layout units, colour, strength. */
  coast?: { width: number; colour: string; alpha: number };
  /** A drier tint towards the south: below `north` stage metres it grows over `span` metres to `strength`. Decoration. */
  dry?: { colour: Rgb; north: number; span: number; strength: number };
  /** How realms are drawn on a map that shows them (docs/painted-look.md, Realms on the campaign map). */
  realms?: RealmStyle;
  /** The `land` layer of pictures up to about 100 km (docs/painted-look.md, Hatched land); none draws no land. */
  land?: LandStyle;
  /** A stage's own look over the theme, by stage name: the campaign map is Gilded. */
  stages?: Record<string, Partial<Omit<Theme, "stages">>>;
}

export interface Empire {
  fill: string;
  light: string;
  /** The scene sides (keys of `sides`) that are this empire. */
  sides: string[];
  /** The realm file's colour key (theme.realms.colours). */
  realm?: string;
}

/** Where a side or a realm plate is not its empire's colour: map and scene must agree (docs/style.md). */
export function empireProblems(t: Theme): string[] {
  const out: string[] = [];
  for (const [id, e] of Object.entries(t.empires ?? {})) {
    for (const s of e.sides) {
      const x = t.sides[s];
      if (!x) out.push(`empire ${id}: no side ${s} in the theme`);
      else if (x.fill !== e.fill || x.light !== e.light) out.push(`empire ${id}: side ${s} is ${x.fill}/${x.light}, the empire is ${e.fill}/${e.light}`);
    }
    for (const st of [t, ...Object.values(t.stages ?? {})]) {
      const c = e.realm ? st.realms?.colours[e.realm] : undefined;
      if (e.realm && st.realms && !c) out.push(`empire ${id}: no realm colour ${e.realm}`);
      if (c && (c.plate !== e.fill || c.ally !== e.light)) out.push(`empire ${id}: realm plate ${e.realm} is ${c.plate}/${c.ally}, the empire is ${e.fill}/${e.light}`);
    }
  }
  return out;
}

/** Realms as raised plates with a metal edge (the Gilded look, decided 8 December 2026). Lengths in layout units unless named. */
/** The land brought to life in pictures up to about 100 km (src/web/land.ts). All of it is invented decoration. */
export interface LandStyle {
  /** Picture widths in km (16:9): the land full up to `full`, gone at `gone` (the campaign map shows none). */
  full: number;
  gone: number;
  /** Size of a patch, and the spacing of its hatching, in metres. */
  patch: number;
  period: number;
  /** Tints of the patches (ripe, green, fallow, olive…), laid at `patchAlpha`; their edges darker. */
  kinds: Rgb[];
  patchAlpha: number;
  edge: Rgb;
  edgeAlpha: number;
  /** The hatching: dark stripe, light stripe, and how strong. */
  hatch: [Rgb, Rgb];
  hatchAlpha: number;
  /** Meadow mottle, lighter and darker. */
  mottle: [Rgb, Rgb];
  mottleAlpha: number;
  tuft: Rgb;
  tufts: number;
  /** Dirt tracks: the track, its darker rim, how many. */
  track: Rgb;
  rut: Rgb;
  tracks: number;
  /** The dark floor under the woods. */
  floor: Rgb;
  floorAlpha: number;
  /** The fine woods: spacing and radius of a crown in metres; full up to `full` km pictures, the wide woods from `gone`. */
  woods: { spacing: number; radius: number; full: number; gone: number };
}

export interface RealmStyle {
  /** By the realm file's colour key: the plate's colour and an ally's hatch. */
  colours: Record<string, { plate: string; ally: string }>;
  /** How opaque a plate is, and how much of the ground's light and shade shows in it. */
  plate: number;
  relief: number;
  /** The darker band inside a plate's edge: width in km, strength. */
  band: { km: number; alpha: number };
  /** The metal: the border's colour, the rim along the coast, the glow. */
  edge: string;
  rim: string;
  glow: string;
  /** The plate's drop shadow, in layout units; `km` its softness on the ground. */
  shadow: { x: number; y: number; km: number; alpha: number };
  /** An ally's hatch: gap and stroke in layout units, strength. */
  hatch: { gap: number; width: number; alpha: number };
  /** The realm names: the metal from light to dark. */
  names: [string, string, string];
}

/** The theme as a stage draws it: the theme with the stage's own look over it. */
export function themeFor(t: Theme, stage: string | null | undefined): Theme {
  const own = stage ? t.stages?.[stage] : undefined;
  if (!own) return t;
  return { ...t, ...own, lights: { ...t.lights, ...(own.lights ?? {}) }, id: `${t.id}-${stage}` };
}

/** The Hannibal theme: palette A in evening light (decided 7 December 2026). */
const CARTHAGE = { fill: "#1f4a2c", light: "#4e7d58" };
const ROME = { fill: "#8f2a22", light: "#c66a5c" };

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
  // One empire, one colour (8 December 2026): Carthage's dark green and Rome's red on counters, columns and plates alike.
  empires: {
    carthage: { ...CARTHAGE, sides: ["carthaginians", "column"], realm: "carthage" },
    rome: { ...ROME, sides: ["romans"], realm: "rome" },
  },
  sides: {
    carthaginians: { ...CARTHAGE },
    column: { ...CARTHAGE },
    allobroges: { fill: "#2c5a7c", light: "#5c8db0" },
    // docs/style.md: "Allobroges and other Gauls" share one colour; the Romans' is a proposal there.
    gauls: { fill: "#2c5a7c", light: "#5c8db0" },
    romans: { ...ROME },
    // Nobody's (the river people's boats before they are bought): plain wood. A proposal of the element canvases (#183).
    neutral: { fill: "#6b5a3e", light: "#9c8763" },
  },
  counters: "wood-face",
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
  // Hatched land (owner's pick, variant C, 8 December 2026; #236).
  land: {
    full: 100,
    gone: 150,
    patch: 900,
    period: 18,
    kinds: [hex("#cdb75c"), hex("#93a03e"), hex("#b89c62"), hex("#71803a"), hex("#d7c46e")],
    patchAlpha: 0.5,
    edge: hex("#3c3a19"),
    edgeAlpha: 0.25,
    hatch: [hex("#2d280c"), hex("#fff5c8")],
    hatchAlpha: 1.1,
    mottle: [hex("#dece68"), hex("#46521f")],
    mottleAlpha: 0.6,
    tuft: hex("#3e481c"),
    tufts: 1.2,
    track: hex("#baa06c"),
    rut: hex("#5a4a2a"),
    tracks: 1,
    floor: hex("#343c1a"),
    floorAlpha: 0.7,
    woods: { spacing: 24, radius: 12, full: 25, gone: 40 },
  },
  realms: {
    colours: { rome: { plate: ROME.fill, ally: ROME.light }, carthage: { plate: CARTHAGE.fill, ally: CARTHAGE.light } },
    plate: 0.72,
    relief: 1.2,
    band: { km: 12, alpha: 0.5 },
    edge: "#f0c95e",
    rim: "#e0b956",
    glow: "rgba(255, 210, 120, 0.65)",
    shadow: { x: 3, y: 6, km: 8, alpha: 0.55 },
    hatch: { gap: 7, width: 2, alpha: 0.85 },
    names: ["#fbe7a6", "#d6a740", "#8f6418"],
  },
  stages: {
    // The campaign map in the Gilded look (decided 8 December 2026, docs/painted-look.md): antique
    // evening light over a teal sea, relief about twice the film's, grey rock and pale peaks, drier land in the south.
    campaign: {
      heights: [
        [0, hex("#b3a565")], [400, hex("#b5a46a")], [900, hex("#b39f74")], [1500, hex("#a99580")],
        [2100, hex("#b3aa9c")], [2800, hex("#d8d0c0")], [3300, hex("#efe8da")],
      ],
      rock: hex("#958b80"),
      shade: hex("#2a1d14"),
      lit: hex("#fff4d6"),
      hollow: hex("#3a4030"),
      mottle: [hex("#b2b060"), hex("#bfae88"), hex("#7f8f40")],
      sea: [hex("#183f4a"), hex("#3f7a7c")],
      shadeMax: 0.88,
      litMax: 0.75,
      lights: {
        day: { sun: [-0.6, 0.5, 0.75], relief: 3.2, cast: 0, grade: 0.15 },
        evening: { sun: [-0.8, 0.4, 0.55], relief: 2.6, cast: 0.35, grade: 0.35 },
        golden: { sun: [-0.9, 0.3, 0.27], relief: 2.0, cast: 0.58, grade: 0.85 },
      },
      grade: { warm: "rgba(255, 200, 120, 0.5)", vignette: "rgba(120, 95, 70, 1)" },
      paper: { edge: "rgba(150, 125, 90, 1)", grain: 0.08 },
      crisp: 0.3,
      coast: { width: 1.4, colour: "#0b2026", alpha: 0.7 },
      dry: { colour: hex("#cfb47c"), north: -400000, span: 200000, strength: 0.55 },
    },
  },
};

export const THEMES: Record<string, Theme> = { hannibal: HANNIBAL };

/** What a page or a command picks: the look, and a rung of the light ladder other than the scene's own. */
export interface Look {
  /** `blocks` is the block style (docs/style.md); it replaces the other two once it draws every scene and the film (#458). */
  look: "fresco" | "painted" | "blocks";
  /** With `blocks`: a scene that cannot be drawn in blocks yet is painted instead of refused (the editor). */
  orPainted?: boolean;
  light?: Rung;
  /** One painted layer alone (painted.ts LAYERS), without the signs: for looking at what a layer holds. */
  layer?: string;
  /** The counter style, where the theme's own is not wanted. */
  counters?: CounterStyle;
  /** A sheet of every sign over the frame. */
  signs?: boolean;
}
