/**
 * The standoff on the close map, for the end of the dive. All places are invented; that both sides stood on their banks is the sources' (`volcae-hold-the-far-bank`).
 * The camps, the tracks and where the units stand are those of the reference piece's own trial scene (#975, rhone-probestueck).
 * The land (`land`, #976) is not copied: plates.ts takes it from docs/features/map-and-terrain/evidence/closer-view-land.json.
 */
type P = [number, number];
const group = (id: string, element: string, side: string, at: P | string, facing: number) => ({ id, element, side, count: 1, basis: "invented", keys: [{ at: "a", line: [at, at], alpha: 1, facing }] });
const place = (at: P) => ({ at, why: "Guess of the studio for the reference piece (#975): no source says where." });
export const NEAR = {
  format: 1, title: "Dive", script: "still", stage: "rhone-crossing", timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a trial" },
  time: [{ at: "a", light: "evening", hour: "unknown", assume: "trial" }], camera: [{ at: "a", look: [-4800, -12000], width_km: 24 }], troops: [{ at: "a", look: "blocks" }], texts: [], realms: [],
  places: { "near-camp": place([-12500, -10900]), "volcae-camp": place([-4700, -12700]), "track-west": place([-16600, -14850]), "track-bend": place([-14350, -13650]), "track-bank": place([-8300, -13500]), "volcae-track": place([-6250, -14850]) },
  groups: [
    ...([[-6950, -12150], [-7900, -13350], [-9000, -12600], [-9900, -13900], [-6450, -10300], [-8750, -14900]] as P[]).map((p, i) => group(`heer${i}`, "counter.foot", "carthage", p, 129)),
    group("h-reiter", "counter.horse", "carthage", [-10000, -15900], 129),
    ...([[-5600, -13350], [-5800, -14750], [-3500, -13300]] as P[]).map((p, i) => group(`volcae${i}`, "counter.foot", "gauls", p, 309)),
    group("v-reiter", "counter.horse", "gauls", [-4700, -11200], 309),
    group("lager-h", "camp", "carthage", "near-camp", 0), group("lager-v", "camp", "gauls", "volcae-camp", 0),
  ],
};
