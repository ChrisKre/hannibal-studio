/**
 * The inspector (#249): every object of a scene file as the editor lists and shows it (what it is, whose, when, what
 * backs it, whether it is locked), and which object is under a point of the picture at a second.
 *
 * Pure TypeScript, no Node and no DOM: the editor page and the tests use the same code. Targets are the operation
 * layer's paths (src/studio/ops.ts): "groups/hanno", "texts/2", "places/crossing", so a selection can be changed by an
 * operation as it is.
 */
import { waysOf } from "../scene/army-hand.ts";
import { pieceOf } from "../scene/blocks.ts";
import { fighters } from "../scene/battle.ts";
import { battleDeeds, type Deed } from "../scene/deeds.ts";
import { elementOf } from "../scene/elements.ts";
import { type Group, type Moment, type Pair, place, type Pos, type Scene, timeOf, whoAndWhat } from "../scene/model.ts";
import { cityName, groupName, km, LIGHT, MOODS, placeName, SIDES, SIGN, TROOP_LOOKS } from "./names.ts";

export type Layer = "places" | "groups" | "texts" | "signs" | "arrows" | "flashes" | "smoke" | "fights" | "volleys" | "battles" | "units" | "highlights" | "camera" | "moods" | "time" | "realms" | "cities" | "troops" | "grows" | "spotlights" | "sounds";

/** One field of time as written in the file, and the second it resolves to. */
export interface When {
  field: string;
  written: string;
  second: number | null;
}

export interface Obj {
  /** The operation layer's path to it. */
  target: string;
  layer: Layer;
  /** What the owner reads: what it is and whose. */
  label: string;
  /** Its id in the file, or its number in its list, as the agent calls it. */
  id: string;
  /** The group a unit of a battle belongs to, as a target. */
  of?: string;
  /** What a unit of a battle does, from when to when; the marches of an army. */
  deeds?: Deed[];
  /** The catalogue element, where it has one. */
  element: { id: string; family: string; what: string; stands_for: string; status: string } | null;
  side: string | null;
  times: When[];
  facts: string[];
  /** What is assumed instead of a fact, a why, a note, or why it has no fact; as written. */
  assume: string | null;
  why: string | null;
  note: string | null;
  without_fact: string | null;
  /** Locked by itself, or (`file`) because the whole scene is. */
  locked: boolean | "file";
  /** Each extra field as written, for what the inspector does not name. */
  fields: Record<string, unknown>;
}

type Name = (x: Record<string, unknown>, i: number, groups: readonly Group[]) => string;
const who = (groups: readonly Group[], id: unknown) => {
  const g = groups.find((q) => q.id === id);
  return g ? groupName(g) : String(id);
};
const LAYERS: { layer: Layer; label: Name; times: string[] }[] = [
  { layer: "groups", label: (g) => groupName(g as unknown as Group), times: [] },
  { layer: "texts", label: (x) => `„${x.text}“`, times: ["from", "to"] },
  { layer: "signs", label: (x) => `${SIGN[String(x.sign)] ?? x.sign}: „${x.number !== undefined ? `${Number(x.number).toLocaleString("de-DE")} ` : ""}${x.words}“`, times: ["from", "to"] },
  { layer: "arrows", label: (_, i) => `Pfeil ${i + 1}`, times: ["at"] },
  { layer: "flashes", label: (_, i) => `Blitz ${i + 1}`, times: ["at"] },
  { layer: "smoke", label: (_, i) => `Rauch ${i + 1}`, times: ["at"] },
  { layer: "fights", label: (x, _, g) => `Kampf: ${who(g, x.a)} gegen ${who(g, x.b)}`, times: ["from", "to"] },
  { layer: "volleys", label: (x, _, g) => `Salve: ${who(g, x.shooters)}`, times: ["at"] },
  { layer: "battles", label: (x, _, g) => battleName(x as { units: { group: string }[] }, g), times: ["from", "until"] },
  { layer: "highlights", label: (_, i) => `Hervorhebung ${i + 1}`, times: ["from", "to"] },
  { layer: "camera", label: (x, i) => `Kamera ${i + 1}: ${km(x.width_km)} breit`, times: ["at"] },
  { layer: "moods", label: (x) => `Stimmung: ${MOODS[String(x.mood)] ?? x.mood}`, times: ["at"] },
  { layer: "time", label: (x) => `Licht: ${LIGHT[String(x.light)] ?? x.light}`, times: ["at"] },
  { layer: "realms", label: (x) => (x.after ? `Reiche nach ${x.after}` : x.year === null ? "Reiche aus" : `Reiche ${x.year} v. Chr.`), times: ["at"] },
  { layer: "cities", label: (x) => `Städte: ${Object.entries((x.show ?? {}) as Record<string, string>).map(([id, how]) => cityName(id, how)).join(", ")}`, times: ["at"] },
  { layer: "troops", label: (x) => `Truppen als ${TROOP_LOOKS[String(x.look)] ?? x.look}`, times: ["at"] },
  { layer: "grows", label: (x) => `Wachsendes Gebiet ${x.area}`, times: ["at"] },
  { layer: "spotlights", label: (x) => `Scheinwerfer: ${(x.on as string[]).map((q) => SIDES[q] ?? q).join(", ")}`, times: ["from", "to"] },
  { layer: "sounds", label: (x) => (x.off ? `Ton aus: ${x.id}` : `Ton: ${x.sound}`), times: ["at", "until"] },
];
function battleName(b: { units: { group: string }[] }, groups: readonly Group[]): string {
  const sides = [...new Set(b.units.map((u) => groups.find((g) => g.id === u.group)?.side ?? "neutral"))];
  return `Gefecht: ${sides.map((q) => SIDES[q] ?? q).join(" gegen ")}`;
}
const NAMED = new Set(["at", "from", "to", "text", "id", "facts", "assume", "why", "note", "without_fact", "locked", "element", "side", "keys"]);

const str = (v: unknown) => (typeof v === "string" && v ? v : null);

function when(scene: Scene, field: string, written: unknown): When | null {
  if (typeof written !== "string") return null;
  let second: number | null = null;
  try {
    second = timeOf(written, scene.beats);
  } catch {
    second = null;
  }
  return { field, written, second };
}

function element(id: string | undefined): Obj["element"] {
  if (!id) return null;
  try {
    const e = elementOf(id);
    return { id: e.id, family: e.family, what: e.what, stands_for: e.stands_for, status: e.status };
  } catch {
    return null;
  }
}

function obj(scene: Scene, target: string, layer: Layer, label: string, x: Record<string, unknown>, times: When[], extra: Partial<Obj> = {}): Obj {
  return {
    target,
    layer,
    label,
    id: typeof x.id === "string" ? x.id : target.slice(target.indexOf("/") + 1),
    element: null,
    side: null,
    times,
    facts: Array.isArray(x.facts) ? (x.facts as string[]) : [],
    assume: str(x.assume),
    why: str(x.why),
    note: str(x.note),
    without_fact: str(x.without_fact),
    locked: x.locked === true ? true : scene.file.locked === true ? "file" : false,
    fields: Object.fromEntries(Object.entries(x).filter(([k]) => !NAMED.has(k))),
    ...extra,
  };
}

/** The units of a battle, each a thing of its own to look at; what backs them is written on the battle. */
function units(scene: Scene, battle: number, of: string): Obj[] {
  const b = scene.file.battles[battle]!;
  const deeds = battleDeeds(scene, battle);
  const written = new Map(b.units.map((u) => [u.id, u]));
  const group = new Map(b.units.map((u) => [u.id, u.group]));
  // Units that split off belong to the group they came from.
  for (const q of b.steps) if (q.do === "split") q.as.forEach((id, i) => group.set(id, group.get(q.units[i]!)!));
  const ids = [...new Set([...group.keys(), ...deeds.keys()])];
  return ids.map((id) => {
    const g = scene.file.groups.find((q) => q.id === group.get(id))!;
    const mine = ids.filter((q) => group.get(q) === g.id);
    const u = written.get(id);
    const { facts, assume, why, note, without_fact } = b as unknown as Record<string, unknown>;
    const locked = b.locked || u?.locked;
    const name = `${groupName({ ...g, count: 1 })}${mine.length > 1 ? `, ${mine.indexOf(id) + 1}. von ${mine.length}` : ""}`;
    return obj(scene, `${of}/units/${id}`, "units", name, { id, facts, assume, why, note, without_fact, locked, battle: b.id, ...(u ? { blocks: u.blocks, files: u.files, piece: u.piece ?? pieceOf(g.element!, g.side!) } : {}) }, [], { element: element(g.element), side: g.side ?? null, of: `groups/${g.id}`, deeds: deeds.get(id) ?? [] });
  });
}

/** Every object of the scene, in the order of the layer list: places, groups, then the timed things. */
export function objects(scene: Scene): Obj[] {
  const f = scene.file;
  const out: Obj[] = [];
  for (const [id, p] of Object.entries(f.places ?? {})) out.push(obj(scene, `places/${id}`, "places", placeName(id), p as unknown as Record<string, unknown>, [], { fields: { "Ort (m)": p.at } }));
  for (const L of LAYERS) {
    const list = (f as unknown as Record<string, unknown>)[L.layer];
    if (!Array.isArray(list)) continue;
    list.forEach((x: Record<string, unknown>, i: number) => {
      const target = `${L.layer}/${L.layer === "groups" || L.layer === "signs" ? (x.id as string) : i}`;
      const times = L.times.map((k) => when(scene, k, x[k])).filter((w): w is When => w !== null);
      if (L.layer === "groups") {
        const g = x as unknown as Group;
        let full: Group = g;
        try {
          full = whoAndWhat(g);
        } catch {
          // Shown as written; the check names what is wrong with it.
        }
        // Only the keys written by hand have a line in the file; the ones an intention makes are its own.
        const keyTimes = g.keys.filter((k) => !k.intent).map((k, n) => when(scene, `keys/${n}`, k.at)).filter((w): w is When => w !== null);
        const afloat = (g.afloat ?? []).flatMap((s, n) => [when(scene, `afloat/${n}/from`, s.from), when(scene, `afloat/${n}/to`, s.to)]).filter((w): w is When => w !== null);
        out.push(obj(scene, target, "groups", groupName(full), x, [...keyTimes, ...afloat], { element: element(full.element), side: full.side ?? null, ...(g.men ? { deeds: waysOf(scene, g.id).map((w) => ({ do: "march" as const, from: w.from, to: w.to })) } : {}) }));
      } else out.push(obj(scene, target, L.layer, L.label(x, i, f.groups), x, times));
      if (L.layer === "battles") out.push(...units(scene, i, target));
    });
  }
  return out;
}

/** Where a place is in stage metres, or null when it cannot be said (a missing route, an unknown name). */
function at(scene: Scene, p: Pos | undefined): Pair | null {
  if (p === undefined) return null;
  try {
    return place(scene.route, p, scene.named);
  } catch {
    return null;
  }
}

/** One thing in the picture at a moment: its target and its point in pixels. */
export interface Spot {
  target: string;
  x: number;
  y: number;
  /** One of many points of an army: of its commander and his men, or of men who stand elsewhere. */
  part?: "body" | "apart";
}

/** What the picture shows at this moment, with a point each, in pixels of a W × H picture at `scale` pixels a unit. */
export function spots(scene: Scene, m: Moment, W: number, H: number, px: (p: Pair) => [number, number]): Spot[] {
  const out: Spot[] = [];
  const live = (from: string | undefined, to: string | undefined) => {
    try {
      return (from === undefined || timeOf(from, scene.beats) <= m.t) && (to === undefined || m.t <= timeOf(to, scene.beats));
    } catch {
      return false;
    }
  };
  for (const k of m.marks) if (k.alpha > 0.05) out.push({ target: `groups/${k.group}`, ...xy(px([k.x, k.y])) });
  // In a battle a unit's blocks stand in for the marks: each block still up is the unit.
  if (scene.file.battles.length) for (const q of fighters(scene, m.t)) if (q.fallen < 0.5) out.push({ target: `battles/${q.battle}/units/${q.unit.id}`, ...xy(px([q.x, q.y])) });
  scene.file.texts.forEach((t, i) => {
    if (!live(t.from, t.to)) return;
    if (t.screen) out.push({ target: `texts/${i}`, x: t.screen[0] * W, y: t.screen[1] * H });
    else {
      const p = at(scene, t.on);
      if (p) out.push({ target: `texts/${i}`, ...xy(px(p)) });
    }
  });
  // A sign is where its place is; the page knows the box it is drawn in (block-view.ts `signsShown`).
  for (const { sign: x, at: on } of m.signs) out.push({ target: `signs/${x.id}`, ...(on ? xy(px(on)) : { x: (x.screen?.[0] ?? 0.5) * W, y: (x.screen?.[1] ?? 0.47) * H }) });
  for (const [id, p] of Object.entries(scene.file.places)) out.push({ target: `places/${id}`, ...xy(px(p.at)) });
  scene.file.flashes.forEach((f, i) => {
    const p = at(scene, f.on);
    if (p && live(f.at, undefined)) out.push({ target: `flashes/${i}`, ...xy(px(p)) });
  });
  scene.file.arrows.forEach((a, i) => {
    const [p, q] = [at(scene, a.from), at(scene, a.to)];
    if (p && q && live(a.at, undefined)) out.push({ target: `arrows/${i}`, ...xy(px([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) });
  });
  return out;
}
const xy = ([x, y]: [number, number]) => ({ x, y });

/** The object nearest to a point of the picture, within `reach` pixels; a counter wins over a place under it. */
export function hit(all: Spot[], x: number, y: number, reach: number): string | null {
  let best: { target: string; d: number } | null = null;
  for (const s of all) {
    const d = Math.hypot(s.x - x, s.y - y) + (s.target.startsWith("places/") ? reach / 3 : 0);
    if (d <= reach && (!best || d < best.d)) best = { target: s.target, d };
  }
  return best?.target ?? null;
}

/** The seconds from `from` to `to` in steps, each asked whether the thing is there; the first that says yes. */
export function firstSecond(spans: readonly (readonly [number, number])[], there: (t: number) => boolean, step = 0.5): number | null {
  for (const [from, to] of spans) {
    for (let t = from + 0.01; t < to; t += step) if (there(t)) return t;
  }
  return null;
}

/** Times the editor can move; what a unit of a fight does moves by its bars (src/scene/unit-hand.ts). */
export const movable = (field: string) => /^(at|from|to|until|keys\/\d+|afloat\/\d+\/(from|to))$/.test(field);

/** The retime operation that sets one time of an object (a field as `objects` names it: at, from, to, keys/N, afloat/N/from). */
export function retimeOp(scene: string, target: string, field: string, written: string): { op: "retime"; scene: string; target: string } & Record<string, string> {
  const key = /^keys\/(\d+)$/.exec(field);
  if (key) return { op: "retime", scene, target: `${target}/keys/${key[1]}`, at: written };
  const span = /^afloat\/(\d+)\/(from|to)$/.exec(field);
  if (span) return { op: "retime", scene, target: `${target}/afloat/${span[1]}`, [span[2]!]: written };
  if (field !== "at" && field !== "from" && field !== "to" && field !== "until") throw new Error(`no time "${field}" to set`);
  return { op: "retime", scene, target, [field]: written };
}

/** The thing at a target of the file as written ("groups/g", "texts/2", "places/furt"), or null. */
export function getThing(file: unknown, target: string): Record<string, unknown> | null {
  let at: unknown = file;
  for (const seg of target.split("/")) {
    if (Array.isArray(at)) at = at.find((x) => typeof x === "object" && x !== null && (x as { id?: unknown }).id === seg) ?? (/^\d+$/.test(seg) ? at[Number(seg)] : undefined);
    else if (typeof at === "object" && at !== null) at = (at as Record<string, unknown>)[seg];
    else return null;
  }
  return typeof at === "object" && at !== null && !Array.isArray(at) ? (at as Record<string, unknown>) : null;
}
