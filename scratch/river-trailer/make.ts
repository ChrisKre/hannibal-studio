/**
 * The 40-second trial of the river scene, closer to HistoryMarche (#975): three stops instead of one view, from the boats to the landing.
 * `node scratch/four-views/river.ts && node scratch/river-trailer/make.ts` writes content/sketches/rhone-probestueck-nah.json.
 * A trial beside content/sketches/rhone-probestueck.json: that one stays as it is, and nothing here is a rule.
 */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
type Any = Record<string, any>; // A scene as it stands in its file.
type P = [number, number];
const root = join(import.meta.dirname, "..", "..");
const read = (f: string): Any => JSON.parse(readFileSync(join(root, "content", f), "utf8"));
const armies = read("scenes/trial-river.json"); // The armies of #977 on our scene.
const ours = read("sketches/rhone-probestueck.json");
rmSync(join(root, "content", "scenes", "trial-river.json"));
const why = "The 40-second trial (#975): where it stands and which way it takes is the studio's guess.";

// What only the code of #993 knows and these seconds do not show.
for (const g of armies.groups) if (g.over) delete g.over;
armies.intents = armies.intents.filter((i: Any) => !/^hanno-\d-(hinauf|zur-insel|setzt-ueber)$/.test(i.id));
for (const b of armies.battles) for (const e of b.ends ?? []) delete e.haste;

const group = (id: string) => armies.groups.find((g: Any) => g.id === id)!;
const intent = (id: string) => armies.intents.find((i: Any) => i.id === id)!;

// ---- The camera: boats, camp, landing. Each move starts with what one hears or reads. ------------------------------------
const old = ["uebergang-boote +1", "uebergang-geschrei +2.66", "uebergang-kampf +9.26"];
armies.camera = armies.camera.flatMap((k: Any) => k.at === old[0] ? [
  { at: "uebergang-boote +8", seconds: 5, look: [-6270, -12420], width_km: 2.1 },
  { at: "uebergang-boote +19", seconds: 10, look: [-6190, -12560], width_km: 2.0 }, // Slowly along with the boats.
  { at: SHOUT(), seconds: 2.4, look: [-5000, -12750], width_km: 2.4 },
  { at: "uebergang-kampf +3.4", seconds: 3.4, look: [-5800, -12700], width_km: 2.95 },
  { at: "uebergang-kampf +13", seconds: 13, look: [-5840, -12730], width_km: 2.75 },
] : old.includes(k.at) ? [] : [k]);
function SHOUT(): string { return "uebergang-geschrei +1.4"; }

/** From the middle of the river towards Hannibal's bank. */
const BANK = 52;
const HORSE = -8;
const bank = ([x, y]: P, by = BANK): P => [Math.round(x - 0.8 * by), Math.round(y + 0.6 * by)];
/** Down the river along the bank: from there the way over is short and the boats go where their bows point. */
const DOWN = 260;
const down = ([x, y]: P): P => [Math.round(x - 0.6 * DOWN), Math.round(y - 0.8 * DOWN)];
// ---- The boats: larger, and their whole way over the river lies in these seconds. ----------------------------------------
for (const k of [1, 2, 3]) {
  group(`boote-${k}`).size = 1.8;
  const go = intent(`boote-${k}-ueberfahrt`);
  // From their own bank, a little upstream, straight over: in our scene they wait in the middle of the river and drift down it.
  const start = go.via[0].points.map((p: P) => down(bank(p)));
  const land = go.via.at(-1).points;
  const part = (q: number, sag: number): Any => ({ points: start.map((a: P, i: number) => [0, 1].map((c) => Math.round(a[c]! + q * (land[i][c] - a[c]!) + sag * [-0.6, -0.8][c]!))) });
  Object.assign(go, { from: `uebergang-boote +${(11 + 0.5 * k).toFixed(1)}`, via: [{ points: start }, part(0.35, 0), part(0.7, 25), { points: land }], facing: 165 });
  intent(`boote-${k}-warten`).at = { ...intent(`boote-${k}-warten`).at, points: start };
  intent(`boote-${k}-warten`).facing = 165;
  // As the large boats do: gone while the picture is 50 km wide, where larger boats would lie on each other.
  armies.intents.push({ ...intent("grosse-boote-weit"), id: `boote-${k}-weit`, group: `boote-${k}`, vanish: { at: "umweg-insel", seconds: 1 } }, { ...intent("grosse-boote-wieder"), id: `boote-${k}-wieder`, group: `boote-${k}`, at: { points: start }, facing: 165 });
}
Object.assign(intent("grosse-boote-fahren"), { from: "uebergang-boote +7", to: "uebergang-kampf +4", facing: 160 });
group("grosse-boote").size = 2.4;
group("pferde").size = 2.2;
Object.assign(intent("pferde-im-wasser"), { from: "uebergang-boote +8" });
{ // The horses follow from the same bank, a few seconds behind, and stay in the water as long as one sees them.
  const go = intent("pferde-schwimmen");
  const start = go.via[0].points.map((p: P) => down(bank(p, HORSE)));
  intent("pferde-im-wasser").at.points = start;
  Object.assign(go, { from: "uebergang-boote +12.5", to: "uebergang-kampf +18", via: [{ points: start }, { points: go.via.at(-1).points.map(([x, y]: P) => [x - 45, y + 35]) }], vanish: { at: "uebergang-kampf +26", seconds: 2 }, facing: 165 });
}

// ---- The faces: Hannibal behind his boats, Hanno with the shouting. ------------------------------------------------------
const stab = group("stab");
stab.leader.keys = [...stab.leader.keys.filter((k: Any) => k.at !== "uebergang-rauch +12.5"), { at: "uebergang-lager", seconds: 2, show: "small" }];
Object.assign(intent("stab-mit-hinunter"), { via: [[-6880, -12380]], to: "uebergang-boote +6" });
const over = intent("stab-setzt-ueber");
if (over) { over.start = [-6880, -12380]; over.via = [[-6880, -12380], ...over.via.slice(1)]; }
armies.groups.push({
  id: "hanno-stab", element: "counter.foot", side: "carthage", count: 1, basis: "invented", for: "hanno", facts: ["gauls-caught-from-behind"], note: why, blocks: 1,
  banks: [{ at: "falle-boote", river: "rhone", bank: "left", facts: ["hanno-crosses-at-an-island"] }],
  leader: { person: "hanno", number: false, keys: [{ at: "falle-boote", seconds: 0, show: "hidden" }, { at: SHOUT(), seconds: 1.5, show: "large" }] }, keys: [],
});
const guard: P[] = [[-4250, -12960], [-4560, -13120], [-4900, -13180]];
armies.intents.push({ id: "hanno-stab-kommt", do: "march", group: "hanno-stab", from: "uebergang-geschrei", to: "uebergang-kampf +16", start: guard[0], via: guard.slice(1), facts: ["gauls-caught-from-behind"], assume: why, fade: 0.8, vanish: { at: "uebergang-lager", seconds: 1 } });

// Hannibal's front stays on its bank while one sees it: in our scene it fades when the boats land.
for (const k of ["nord", "mitte", "sued"]) for (const q of group(`h-front-${k}`).keys) if (q.at === "uebergang-kampf +16.3") q.at = "uebergang-kampf +26";

// ---- Light, words, sound: as in our scene, but the shouting begins where the camera turns. -------------------------------
armies.sounds = ours.sounds.map((s: Any) => (s.sound === "crowd-shout" && s.at === "uebergang-geschrei +2.66" ? { ...s, at: SHOUT(), gain: -14 } : s));
armies.title = "Der Fluss, 40 Sekunden näher dran (Versuch, #975)";
delete armies.pages;
writeFileSync(join(root, "content", "sketches", "rhone-probestueck-nah.json"), JSON.stringify(armies, null, 1) + "\n");
