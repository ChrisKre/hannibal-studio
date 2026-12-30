/**
 * Weather over the whole picture (#773; scene list `weather`): a closed grey sky, rain, a storm with lightning, snow and mist. It changes the light, the
 * ground and the air, so the renderer draws it (src/web/block-light.ts, block-weather.ts) and not the collection.
 * That it rained or that mist lay there is a claim, so an entry names its facts or says that it is assumed.
 */
import type { Lockable } from "../../scene/model.ts";
import { ease, type Kit } from "../kit.ts";

export type WeatherKind = "clouds" | "rain" | "storm" | "snow" | "mist";
export const WEATHER: readonly WeatherKind[] = ["clouds", "rain", "storm", "snow", "mist"];

export interface Weather extends Lockable {
  kind: WeatherKind;
  /** When it begins to come, and when it is gone. */
  from: string;
  to: string;
  /** 0 to 1; 0.7 unless said. Snow of 0 falls no more, but lies. */
  strength?: number;
  /** Seconds it takes to come and to go; 4 unless said, 0 is there from the first picture on. */
  comes?: number;
  goes?: number;
  /** Snow only: how much of the ground it covers, 0 to 1; none unless said. */
  lies?: number;
  facts?: string[];
  assume?: string;
}
/** What of one entry there is at a second. */
export interface WeatherNow {
  kind: WeatherKind;
  strength: number;
  lies: number;
}
/** All the weather of a second, each 0 to 1. `cloud`: how much of the sky is closed; `flash`: lightning. */
export interface Air {
  rain: number;
  snow: number;
  mist: number;
  lies: number;
  cloud: number;
  flash: number;
  /** How hard it blows: 0.5 on a calm day, 1 in a storm; mist needs still air. */
  wind: number;
}

const COMES = 4;

export const weather: Kit<Weather, WeatherNow> = {
  list: "weather",
  name: "Wetter",
  names: "Wetter",
  element: { id: "weather", family: "effect", what: "A closed sky, rain, a storm with lightning, snow or mist over the whole picture; the light and the ground change with it", stands_for: "Weather the sources name", count_means: "none", sides: "any", params: [{ name: "strength", range: [0, 1], what: "How strong it is" }, { name: "lies", range: [0, 1], what: "How much of the ground snow covers" }], verbs: ["come", "go"], layer: "effects", scale: "the whole picture", status: "draft", version: 1, look: "docs/style.md, Light" },
  times: ["from", "to"],
  places: () => [],
  held: false,
  whole: true,
  check(x, told) {
    if (!WEATHER.includes(x.kind)) throw new Error(`weather "${x.from}": no kind "${x.kind}" (${WEATHER.join(", ")})`);
    for (const k of ["strength", "lies"] as const) if (x[k] !== undefined && !(x[k]! >= 0 && x[k]! <= 1)) throw new Error(`weather "${x.from}": "${k}" goes from 0 to 1`);
    if (x.lies !== undefined && x.kind !== "snow") throw new Error(`weather "${x.from}": only snow "lies"`);
    for (const k of ["comes", "goes"] as const) if (x[k] !== undefined && !(x[k]! >= 0)) throw new Error(`weather "${x.from}": "${k}" is a number of seconds`);
    if (!x.facts?.length && !x.assume?.trim()) throw new Error(`weather "${x.from}": name the facts that give this weather, or say in "assume" why it is shown`);
    if ((x.comes ?? COMES) + (x.goes ?? COMES) > told.at(x.to) - told.at(x.from)) throw new Error(`weather "${x.from}": it needs longer to come and go than it lasts`);
  },
  now(x, t, told) {
    const [t0, t1, comes, goes] = [told.at(x.from), told.at(x.to), x.comes ?? COMES, x.goes ?? COMES];
    if (t < t0 || t >= t1) return null;
    const u = Math.min(comes > 0 ? ease((t - t0) / comes) : 1, goes > 0 ? ease((t1 - t) / goes) : 1);
    return { kind: x.kind, strength: u * (x.strength ?? 0.7), lies: u * (x.lies ?? 0) };
  },
  without_facts: "assumed",
  canvas: (cuts) => cuts.map((z, i) => ({ kind: WEATHER[i % WEATHER.length]!, from: z.id, to: `${z.id}.end`, comes: 0, goes: 0, assume: "canvas" })),
};

const frac = (v: number) => v - Math.floor(v);
const R = (i: number, j: number) => frac(Math.sin(i * 127.1 + j * 311.7 + 3.3) * 43758.5453);
/** Lightning: at most one stroke in five seconds, with one weaker echo, so that the picture never flickers. */
export function lightning(t: number): number {
  const n = Math.floor(t / 5);
  if (R(n, 1) > 0.75) return 0;
  const age = t - 5 * n - 0.4 - 3.4 * R(n, 2);
  const stroke = (a: number) => (a < 0 ? 0 : Math.min(1, a / 0.05) * Math.exp(-Math.max(0, a - 0.05) / 0.16));
  return stroke(age) + 0.45 * stroke(age - 0.55);
}

/** What the entries of a second come to. */
export function airOf(list: readonly WeatherNow[], t: number): Air {
  const most = (f: (w: WeatherNow) => number) => list.reduce((k, w) => Math.max(k, f(w)), 0);
  const of = (...kinds: WeatherKind[]) => most((w) => (kinds.includes(w.kind) ? w.strength : 0));
  const storm = of("storm");
  return { rain: of("rain", "storm"), snow: of("snow"), mist: of("mist"), lies: most((w) => w.lies), cloud: Math.max(Math.min(1, 1.35 * of("clouds")), Math.min(1, 1.35 * of("rain")), Math.min(1, 1.6 * storm), Math.min(1, 0.85 * of("snow")), 0.22 * of("mist")), flash: storm * lightning(t), wind: Math.max(0.25, 0.5 + 0.2 * of("rain") + 0.12 * of("snow") + 0.5 * storm - 0.25 * of("mist")) };
}
