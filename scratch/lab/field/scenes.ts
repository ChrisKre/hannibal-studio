/**
 * The invented orders of the battle map workshop, as scene files of the studio. Who meets whom follows the passages named in
 * docs/lab/battle-map.md; how many units, where they stand and who falls is made up, as in every trial of the lab.
 */
type P = [number, number];
const one = (p: P): [P, P] => [p, p], GUESS = "how many units, where they stand and who falls";
const group = (id: string, element: string, side: string, at: P, facing: number, more: object = {}) => ({ id, element, side, count: 1, basis: "invented", keys: [{ at: "a", line: one(at), alpha: 1, facing }], ...more });
const row = (id: string, g: string, xs: number[], y: number, facing: number, more: object = {}) => xs.map((x, i) => ({ id: `${id}${i}`, group: g, blocks: 25, files: 5, at: [x, y], facing, ...more }));
const ids = (id: string, n: number, from = 0) => Array.from({ length: n }, (_, i) => `${id}${i + from}`);
const base = (stage: string, look: P, width_km: number, light: string, groups: object[], more: object) => ({ format: 1, title: "Feld", script: "still", stage, timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a trial" }, time: [{ at: "a", light, hour: "unknown", assume: "trial" }], camera: [{ at: "a", look, width_km }], sign_style: "ribbon", troops: [{ at: "a", look: "men" }], texts: [], realms: [], groups, ...more });
export interface Film { kind: "cut" | "sun" | "horn"; seconds: number; file: any; [k: string]: any }

const wide = [-435, -145, 145, 435];
export const FILMS: Record<string, Film> = {
  // Caesar 1, beats `wende-plan-caesar`, `hang-speere`, `hang-schwerter`: the hill near Bibracte, cut along the line of attack.
  cut: {
    kind: "cut", seconds: 31, at: 50, open: [3.6, 6.6], shut: [26.4, 29], strip: 400,
    names: [["Vier Legionen", -1250, 6.4, 12.6], ["Helvetier", -230, 6.9, 12.6]],
    file: base("battlefield", [-850, 50], 4, "day", [group("rom", "counter.foot", "rome", [-1300, 50], 90), group("neu", "counter.foot", "rome", [-1750, 50], 90), group("helv", "counter.foot", "helvetii", [-650, 50], 270)], {
      battles: [{ id: "hang", from: "a", at: [-1000, 50], ahead: 90, version: 3, assume: GUESS,
        units: [...row("r", "rom", wide, -230, 0), ...row("n", "neu", [-290, 0, 290], -640, 0), ...row("h", "helv", wide, 830, 180)],
        steps: [{ do: "march", at: "a +0.6", units: ids("h", 4), to: [[0, 300]] }],
        meet: [{ units: ids("r", 4), on: ids("h", 4), contact: "a +23" }], ends: [{ units: ["h1", "h2"], at: "a +30", how: "withdraw" }] }],
      volleys: [{ at: "a +12.4", shooters: "rom", target: "helv", weapon: "pilum", count: 130, over: 1.8, stuck: 9, pins: 0.6, holds: 3.5, facts: ["javelins-pin-the-shields"] }],
    }),
  },
  // Hannibal 21, beat `sturm-hang`: the hill of Baecula with its two levels.
  "cut-baecula": {
    kind: "cut", seconds: 20, at: 0, open: [0, 0.1], shut: [98, 99], strip: 660, gap: 480, names: [["Hasdrubal", -1000, 0, 14, 118], ["Scipios Leichtbewaffnete", 250, 0, 14, 76]],
    file: base("baecula", [-600, 0], 4, "day", [group("has", "counter.foot", "carthage", [-1300, 0], 90), group("rom", "counter.foot", "rome", [0, 0], 270)], {
      battles: [{ id: "berg", from: "a", at: [-700, 0], ahead: 90, version: 2, assume: GUESS, units: [...row("c", "has", wide, -520, 0), ...row("r", "rom", wide, 900, 180)],
        steps: [{ do: "march", at: "a +0.4", units: ids("r", 4), to: [[0, 330]] }] }],
      volleys: [{ at: "a +6", shooters: "has", target: "rom", weapon: "javelin", count: 110, over: 3, stuck: 9, assume: "stones and spears" }],
    }),
  },
  // Hannibal 23, beats `morgen-hast` to `kampf-hunger`: Ilipa from sunrise to the seventh hour.
  sun: {
    kind: "sun", seconds: 40, lat: 37.5, sunDec: 15, dial: [2600, -20], r: 1250, hours: [[0, 0.12], [6, 0.7], [21, 5.75], [27, 6.12], [40, 6.7]],
    names: [["Libyer", 2600, 2270, 2.5, 40], ["Spanier", 1550, 2270, 2.5, 40], ["Spanier", 3650, 2270, 2.5, 40], ["Spanier", 2600, -400, 2.5, 21], ["Legionen", 1550, -400, 2.5, 21], ["Legionen", 3650, -400, 2.5, 21]],
    file: base("ilipa", [2600, 800], 5, "day", [
      group("lib", "counter.foot", "carthage", [2600, 1500], 180), group("ibp", "counter.foot", "iberians-carthage", [1500, 1500], 180), group("leg", "counter.foot", "rome", [1500, 200], 0), group("ibr", "counter.foot", "iberians-rome", [2600, 200], 0),
      group("rh", "counter.horse", "rome", [2300, 700], 0), group("ch", "counter.horse", "carthage", [2300, 1100], 180)], {
      battles: [{ id: "ilipa", from: "a", at: [2600, 850], ahead: 0, version: 4, assume: GUESS,
        units: [
          ...row("l", "lib", [-525, -175, 175, 525], 1050, 180), ...row("p", "ibp", [-1225, -875, 875, 1225], 1050, 180),
          ...row("s", "ibr", [-525, -175, 175, 525], -900, 0), ...row("r", "leg", [-1225, -875, 875, 1225], -900, 0),
          ...[-1000, 1000].map((x, i) => ({ id: `x${i}`, group: "rh", blocks: 12, files: 4, at: [x, -240], facing: 0, piece: "block.horse" })), ...[-1000, 1000].map((x, i) => ({ id: `y${i}`, group: "ch", blocks: 12, files: 4, at: [x, 330], facing: 180, piece: "block.horse" }))],
        steps: [
          { do: "march", at: "a +0.2", units: ids("s", 4), to: [[0, -560]] }, { do: "march", at: "a +0.2", units: ids("r", 4), to: [[0, -560]] },
          { do: "march", at: "a +1.6", units: ids("l", 4), to: [[0, 620]] }, { do: "march", at: "a +2.2", units: ids("p", 4), to: [[0, 620]] },
          { do: "march", at: "a +27", units: ids("s", 4), to: [[0, -330]] }],
        meet: [{ units: ids("x", 2), on: ids("y", 2), contact: "a +5.5" }, { units: ids("r", 4), on: ids("p", 4), contact: "a +34", pace: "charge" }],
        // The horse goes back round the wings and out of the picture before the lines meet.
        ends: [["x0", -1, -200, -1700], ["x1", 1, -200, -1700], ["y0", -1, 700, 1900], ["y1", 1, 700, 1900]].map(([id, w, a, b]: any) => ({ units: [id], at: "a +13", how: "flee", ways: [[[w * 1750, a], [w * 2100, b]]] })),
        losses: Object.fromEntries([...ids("x", 2), ...ids("y", 2)].map((k) => [k, 0])) }],
    }),
  },
  // Caesar 1, beat `hang-abend`: from the seventh hour until evening.
  "sun-bibracte": {
    kind: "sun", seconds: 30, lat: 46.7, sunDec: 22, dial: [-900, -760], r: 1450, hours: [[0, 9.2], [30, 9.75]], names: [],
    file: base("battlefield", [-900, 50], 5, "day", [group("rom", "counter.foot", "rome", [-1100, 50], 90), group("helv", "counter.foot", "helvetii", [-650, 50], 270), group("boi", "counter.foot", "helvetii", [-900, 900], 180)], {
      battles: [{ id: "abend", from: "a", at: [-900, 0], ahead: 90, version: 2, assume: GUESS, units: [...row("r", "rom", [-540, -180, 180, 540], -240, 0), ...row("t", "rom", [-900], -120, 270), ...row("h", "helv", [-540, -180, 180, 540], 240, 180), ...row("b", "boi", [-1420], -120, 90)], steps: [],
        meet: [{ units: ids("h", 4), on: ids("r", 4), contact: "a +5" }, { units: ["b0"], on: ["t0"], contact: "a +5" }] }],
    }),
  },
  // Caesar 10, Gallic War 7.47 to 7.51: the call to retreat at Gergovia.
  horn: {
    kind: "horn", seconds: 40, sound: "gergovia", post: [400, 760], calls: [[7, "#ffdf9a"], [16, "#ffdf9a"]], hears: [[5.6, 13, "Du hörst, was Caesar hört"], [14, 25.5, "Du hörst, was die Legionen hören"]], names: [["Gergovia", -900, 2170, 1.5, 22], ["Caesar und die Zehnte", 520, 440, 3, 38], ["Halt!", 330, 1080, 8, 13], ["Kein Laut", -900, 1010, 20.5, 25]],
    file: base("gergovia", [-500, 1330], 5, "day", [group("rom", "counter.foot", "rome", [-900, 1000], 0), group("zehn", "counter.foot", "rome", [400, 760], 320), group("gal", "counter.foot", "gauls", [-1500, 2300], 180)], {
      ramparts: [{ side: "gauls", points: [[-2300, 1700], [-1900, 1840], [-1400, 1900], [-900, 1930], [-420, 1950], [-330, 2150]], from: "a", to: "a.end", facts: [], assume: "where the wall ran" }],
      battles: [{ id: "gerg", from: "a", at: [-900, 1500], ahead: 0, version: 2, assume: GUESS,
        units: [...row("r", "rom", [-560, -190, 190, 560], -640, 0), { id: "z0", group: "zehn", blocks: 25, files: 5, at: [1330, -960], facing: 320 }, ...row("g", "gal", [-560, -190, 190, 560], 900, 180)],
        steps: [{ do: "march", at: "a +0.3", units: ["z0"], to: [[1240, -760]] }, { do: "march", at: "a +2.5", units: ids("r", 4), to: [[0, 250]] }, { do: "march", at: "a +18", units: ids("g", 4), to: [[0, 590]], facing: 180 },
          { do: "lose", at: "a +30", units: ids("r", 4), blocks: 26, until: "a +35.4" }, { do: "flee", at: "a +35.5", units: ids("r", 4), ways: [[[-700, -500], [-600, -1100]], [[100, -500], [200, -1100]], [[700, -500], [800, -1100]]] }] }],
      volleys: ["28", "30.4", "32.8"].map((s) => ({ at: `a +${s}`, shooters: "gal", target: "rom", weapon: "javelin", count: 90, over: 2.2, stuck: 5, assume: "what they threw" })),
    }),
  },
  // Hannibal 22, beat `lager-schilde`: one trumpet in the praetor's camp, two in the consul's.
  "horn-metaurus": {
    kind: "horn", seconds: 14, sound: "metaurus", post: [-250, -100], calls: [[1, "#ffdf9a"], [3.2, "#ffdf9a"]], names: [["Lager des Livius", -250, -480, 0, 14], ["Lager Hasdrubals", 350, 1000, 0, 14]],
    file: base("metaurus", [0, 250], 4, "night", [group("rl", "camp", "rome", [-250, -100], 0), group("kl", "camp", "carthage", [350, 680], 200), group("sp", "counter.horse", "carthage", [120, 330], 200), group("f1", "fire", "neutral", [-250, -100], 0), group("f2", "fire", "neutral", [350, 680], 0)], {}),
  },
};
/** The beat of a film: as many words as it lasts at the scene's pace, so that "a +5" is second 5. */
export const beatOf = (f: Film) => { const n = Math.ceil(((f.seconds + 1) * 130) / 60); return { script: { title: "Feld", beats: [{ id: "a", text: Array(n).fill("x").join(" "), see: "the field" }] }, seconds: { a: (n * 60) / 130 } }; };
