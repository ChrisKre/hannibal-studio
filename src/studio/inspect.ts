/**
 * The inspector (#249): every object of a scene file as the editor lists and shows it (what it is, whose, when, what
 * backs it, whether it is locked), and which object is under a point of the picture at a second.
 *
 * Pure TypeScript, no Node and no DOM: the editor page and the tests use the same code. Targets are the operation
 * layer's paths (src/studio/ops.ts): "groups/hanno", "texts/2", "places/crossing", so a selection can be changed by an
 * operation as it is.
 */
import { elementOf } from "../scene/elements.ts";
import { type Group, type Moment, type Pair, place, type Pos, type Scene, timeOf, type View, whoAndWhat } from "../scene/model.ts";

export type Layer = "places" | "groups" | "texts" | "arrows" | "flashes" | "smoke" | "fights" | "volleys" | "highlights" | "camera" | "moods" | "time" | "realms" | "grows" | "spotlights";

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
  /** What the owner reads in the layer list. */
  label: string;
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

const LAYERS: { layer: Layer; label: (x: Record<string, unknown>, i: number) => string; times: string[] }[] = [
  { layer: "groups", label: (g) => `${g.id}`, times: [] },
  { layer: "texts", label: (x) => `„${x.text}“`, times: ["from", "to"] },
  { layer: "arrows", label: (_, i) => `Pfeil ${i + 1}`, times: ["at"] },
  { layer: "flashes", label: (_, i) => `Blitz ${i + 1}`, times: ["at"] },
  { layer: "smoke", label: (_, i) => `Rauch ${i + 1}`, times: ["at"] },
  { layer: "fights", label: (x) => `Kampf ${x.a} gegen ${x.b}`, times: ["from", "to"] },
  { layer: "volleys", label: (x) => `Salve von ${x.shooters}`, times: ["at"] },
  { layer: "highlights", label: (_, i) => `Hervorhebung ${i + 1}`, times: ["from", "to"] },
  { layer: "camera", label: (x, i) => `Kamera ${i + 1}: ${x.width_km} km`, times: ["at"] },
  { layer: "moods", label: (x) => `Stimmung ${x.mood}`, times: ["at"] },
  { layer: "time", label: (x) => `Licht ${x.light}, ${x.hour}`, times: ["at"] },
  { layer: "realms", label: (x) => `Reiche ${x.year ?? "aus"}`, times: ["at"] },
  { layer: "grows", label: (x) => `Wachsen ${x.area}`, times: ["at"] },
  { layer: "spotlights", label: (x) => `Scheinwerfer ${(x.on as string[]).join(", ")}`, times: ["from", "to"] },
];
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

/** Every object of the scene, in the order of the layer list: places, groups, then the timed things. */
export function objects(scene: Scene): Obj[] {
  const f = scene.file;
  const out: Obj[] = [];
  for (const [id, p] of Object.entries(f.places ?? {})) out.push(obj(scene, `places/${id}`, "places", id, p as unknown as Record<string, unknown>, [], { fields: { "Ort (m)": p.at } }));
  for (const L of LAYERS) {
    const list = (f as unknown as Record<string, unknown>)[L.layer];
    if (!Array.isArray(list)) continue;
    list.forEach((x: Record<string, unknown>, i: number) => {
      const target = `${L.layer}/${L.layer === "groups" ? (x.id as string) : i}`;
      const times = L.times.map((k) => when(scene, k, x[k])).filter((w): w is When => w !== null);
      if (L.layer === "groups") {
        const g = x as unknown as Group;
        let full: Group = g;
        try {
          full = whoAndWhat(g);
        } catch {
          // Shown as written; the check names what is wrong with it.
        }
        const keyTimes = g.keys.map((k, n) => when(scene, `keys/${n}`, k.at)).filter((w): w is When => w !== null);
        const afloat = (g.afloat ?? []).flatMap((s, n) => [when(scene, `afloat/${n}/from`, s.from), when(scene, `afloat/${n}/to`, s.to)]).filter((w): w is When => w !== null);
        out.push(obj(scene, target, "groups", `${g.id} · ${g.count} ${full.element ?? g.kind}`, x, [...keyTimes, ...afloat], { element: element(full.element), side: full.side ?? null }));
      } else out.push(obj(scene, target, L.layer, L.label(x, i), x, times));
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
}

/** What the picture shows at this moment, with a point each, in pixels of a W × H picture at `scale` pixels a unit. */
export function spots(scene: Scene, m: Moment, view: View, W: number, H: number, scale: number): Spot[] {
  const [uw, uh] = [W / scale, H / scale];
  const px = (p: Pair): [number, number] => [((p[0] - view.x) / view.mpu + uw / 2) * scale, ((view.y - p[1]) / view.mpu + uh / 2) * scale];
  const out: Spot[] = [];
  const live = (from: string | undefined, to: string | undefined) => {
    try {
      return (from === undefined || timeOf(from, scene.beats) <= m.t) && (to === undefined || m.t <= timeOf(to, scene.beats));
    } catch {
      return false;
    }
  };
  for (const k of m.marks) if (k.alpha > 0.05) out.push({ target: `groups/${k.group}`, ...xy(px([k.x, k.y])) });
  scene.file.texts.forEach((t, i) => {
    if (!live(t.from, t.to)) return;
    if (t.screen) out.push({ target: `texts/${i}`, x: t.screen[0] * W, y: t.screen[1] * H });
    else {
      const p = at(scene, t.on);
      if (p) out.push({ target: `texts/${i}`, ...xy(px(p)) });
    }
  });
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

/** A second written as the scene writes times: its beat and the offset into it, to a tenth (`"zwei +1.5"`), never bare seconds. */
export function beatTime(beats: { id: string; start: number; end: number }[], t: number): string {
  const b = beats.findLast((x) => x.start <= t + 1e-9) ?? beats[0]!;
  const off = Math.round((Math.max(t, b.start) - b.start) * 10) / 10;
  return off ? `${b.id} +${off}` : b.id;
}

/** The retime operation that sets one time of an object (a field as `objects` names it: at, from, to, keys/N, afloat/N/from). */
export function retimeOp(scene: string, target: string, field: string, written: string): { op: "retime"; scene: string; target: string } & Record<string, string> {
  const key = /^keys\/(\d+)$/.exec(field);
  if (key) return { op: "retime", scene, target: `${target}/keys/${key[1]}`, at: written };
  const span = /^afloat\/(\d+)\/(from|to)$/.exec(field);
  if (span) return { op: "retime", scene, target: `${target}/afloat/${span[1]}`, [span[2]!]: written };
  if (field !== "at" && field !== "from" && field !== "to") throw new Error(`no time "${field}" to set`);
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
