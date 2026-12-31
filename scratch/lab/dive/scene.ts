/** The standoff on the close map, for the end of the dive. All places are invented; that both sides stood on their banks is the sources' (`volcae-hold-the-far-bank`). */
type P = [number, number];
const group = (id: string, element: string, side: string, at: P, facing: number) => ({ id, element, side, count: 1, basis: "invented", keys: [{ at: "a", line: [at, at], alpha: 1, facing }] });
const south = ([x, y]: P): P => [x - 1800, y - 6500];
export const NEAR = {
  format: 1, title: "Dive", script: "still", stage: "rhone-crossing", timing: { words_per_minute: 130, pause: 0, tail: 0, how: "a trial" },
  time: [{ at: "a", light: "evening", hour: "unknown", assume: "trial" }], camera: [{ at: "a", look: [-4800, -12000], width_km: 24 }], troops: [{ at: "a", look: "blocks" }], texts: [], realms: [],
  groups: [
    ...([[-7730, -4170], [-8710, -5970], [-7010, -7910], [-6000, -6525], [-5280, -5057]] as P[]).map(south).map((p, i) => group(`heer${i}`, "counter.foot", "carthage", p, 100)),
    ...([[-2520, -6940], [-3310, -8350], [0, -7990]] as P[]).map(south).map((p, i) => group(`volcae${i}`, "counter.foot", "gauls", p, 280)),
    group("lager-h", "camp", "carthage", south([-10870, -4225]), 0), group("lager-v", "camp", "gauls", south([670, -6030]), 0),
  ],
};
