/**
 * What the owner does to a whole thing of a scene (#392): change its words, delete it with what cannot be without it,
 * lock it and give it back. Pure: it reads the scene file and makes operations (ops.ts); the page asks the questions.
 */
import type { Lockable, SceneFile } from "../scene/model.ts";
import { groupsOf, type Sign } from "../kits/signs/index.ts";
import { backing, STATING } from "./evidence.ts";
import { getThing } from "./inspect.ts";
import type { Op } from "./ops.ts";
import { type KitLists, KITS } from "../kits/index.ts";

// ---- Words ---------------------------------------------------------------------------------------------------------

/** One piece of writing the viewer reads, and the facts it rests on where it names its own. */
export interface Wording {
  target: string;
  field: string;
  /** What it is, for the owner. */
  name: string;
  text: string;
  facts?: string[];
  /** It may be left empty: the thing does without it. */
  free?: true;
}
/** The words of a text or a sign that can be changed by hand. Its number and its source are its facts', so they are not among them. */
export function wordings(f: SceneFile, target: string): Wording[] {
  const x = getThing(f, target);
  if (!x) return [];
  if (/^texts\/\d+$/.test(target)) return [{ target, field: "text", name: "Wortlaut", text: x.text as string }];
  if (!/^signs\/[\w-]+$/.test(target)) return [];
  const s = x as unknown as Sign;
  return [
    { target, field: "words", name: s.sign === "number" ? "Was gezählt wird" : s.sign === "intro" ? "Name" : "Wortlaut", text: s.words },
    ...(s.sign === "word" ? [{ target, field: "note", name: "Erklärung", text: s.note ?? "", free: true as const }] : []),
    ...(s.lines ?? []).map((l, i) => ({ target: `${target}/lines/${i}`, field: "words", name: `Zeile ${i + 1}`, text: l.words, facts: l.facts })),
  ];
}
/** Only commas, full stops or capitals were put right, so nothing new is said. A question mark or a sign at a number says something. */
export const saysTheSame = (a: string, b: string) => {
  const plain = (s: string) => s.toLowerCase().replace(/[,;:·!….](?!\d)/g, " ").replace(/\s+/g, " ").trim();
  return plain(a) === plain(b);
};
export const wordOps = (scene: string, changed: readonly (Pick<Wording, "target" | "field"> & { text: string })[]): Op[] => changed.map(({ target, field, text }) => ({ op: "set", scene, target, field, value: text.trim() || null }));

// ---- Deleting ------------------------------------------------------------------------------------------------------

/** What hangs on a thing: what goes with it, and what has to be dealt with first. */
export interface Hangs {
  goes: string[];
  holds: string[];
}
const NOTHING: Hangs = { goes: [], holds: [] };
/** Where a file writes a place as a bare name; in a battle's step and in a spotlight "on" is something else. */
const PLACES = new Set(["look", "on", "start", "via", "line", "points", "around"]);

/** Does something in `x` name this place of the scene? `slot`: a bare name here is a place. */
function names(x: unknown, place: string, slot = false): boolean {
  if (typeof x === "string") return slot && x === place;
  if (Array.isArray(x)) return x.some((v) => names(v, place, slot));
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  const step = "units" in o && !("ahead" in o);
  // "at" is a time, but the place of an intention and of a battle; "from" and "to" are times, but the ends of an arrow.
  return o.place === place || Object.entries(o).some(([k, v]) => names(v, place, !step && (PLACES.has(k) || (k === "at" && ("do" in o || "ahead" in o)) || ("grow" in o && (k === "from" || k === "to")))));
}

export function hangsOn(f: SceneFile, target: string): Hangs {
  const [list, id] = target.split("/") as [string, string];
  if (list === "groups") {
    const at = <T>(name: string, xs: readonly T[] | undefined, mine: (x: T) => boolean, of: (x: T, i: number) => string | number = (_, i) => i) => (xs ?? []).flatMap((x, i) => (mine(x) ? [`${name}/${of(x, i)}`] : []));
    return {
      goes: [
        ...at("intents", f.intents, (x) => x.group === id || x.target === id || x.loser === id, (x) => x.id),
        ...at("fights", f.fights, (x) => x.a === id || x.b === id),
        ...KITS.flatMap((k) => at(k.list, f[k.list as keyof KitLists] as Lockable[] | undefined, (x) => !!k.groups?.(x).includes(id))),
        ...at("falls", f.falls, (x) => x.group === id),
        ...at("signs", f.signs, (x) => groupsOf(x).includes(id), (x) => x.id),
        ...at("sounds", f.sounds, (x) => !!x.id?.startsWith("auto:") && x.id.endsWith(`:${id}`)),
      ],
      holds: at("battles", f.battles, (b) => b.units.some((u) => u.group === id) || b.steps.some((q) => q.do === "land" && q.from.includes(id))),
    };
  }
  if (list === "places")
    return {
      goes: [],
      holds: Object.entries(f).flatMap(([key, v]) => {
        if (key === "places" || key === "spotlights" || typeof v !== "object" || v === null) return [];
        if (!Array.isArray(v)) return names(v, id) ? [key] : [];
        return v.flatMap((x, i) => (names(x, id, key === "near") ? [`${key}/${["groups", "intents", "signs"].includes(key) ? x.id : i}`] : []));
      }),
    };
  return NOTHING;
}
/** Can this be deleted at all? A unit of a fight, or a scene's only camera key, cannot. */
export const deletable = (f: SceneFile, target: string) => /^[a-z]+\/[\w-]+$/.test(target) && !(target.startsWith("camera/") && f.camera.length < 2) && !!getThing(f, target);

/** Takes a thing away with what hangs on it: the later of a list first, so that the numbers of the others still hold, and no intention is left that rests on one before it. */
export const deleteOps = (f: SceneFile, scene: string, target: string): Op[] => [...hangsOn(f, target).goes.reverse(), target].map((t) => ({ op: "remove", scene, target: t }));

// ---- Locks ---------------------------------------------------------------------------------------------------------

/** The things that are the owner's or the agent's together: a group and what it is told to do. */
const whole = (f: SceneFile, target: string): string[] => [target, ...(target.startsWith("groups/") ? (f.intents ?? []).filter((x) => `groups/${x.group}` === target).map((x) => `intents/${x.id}`) : [])];

/** Every locked line of a thing: itself, its keys, its intentions; of a unit also the steps and ends it takes part in. */
export function locksOf(f: SceneFile, target: string): string[] {
  const out: string[] = [];
  const walk = (x: unknown, at: string) => {
    if (typeof x !== "object" || x === null) return;
    if (!Array.isArray(x) && (x as { locked?: boolean }).locked === true) out.push(at);
    // In a list a thing is known by its id, as in every target.
    for (const [k, v] of Object.entries(x)) walk(v, `${at}/${Array.isArray(x) && typeof (v as { id?: unknown } | null)?.id === "string" ? (v as { id: string }).id : k}`);
  };
  for (const t of whole(f, target)) walk(getThing(f, t), t);
  const unit = /^(battles\/\d+)\/units\/(.+)$/.exec(target);
  if (unit) for (const list of ["steps", "meet", "ends"] as const) (f.battles?.[Number(unit[1]!.slice(8))]?.[list] ?? []).forEach((q, i) => (q as { locked?: boolean }).locked && q.units.includes(unit[2]!) && out.push(`${unit[1]}/${list}/${i}`));
  return out;
}
export const unlockOps = (f: SceneFile, scene: string, target: string): Op[] => locksOf(f, target).map((t) => ({ op: "unlock", scene, target: t }));

/** What a lock would leave without a reason: such things state something, and a locked one must say what backs it (evidence.ts). */
export const unbacked = (f: SceneFile, target: string): string[] => whole(f, target).filter((t) => (STATING as readonly string[]).includes(t.split("/")[0]!) && t.split("/").length === 2 && !backing(getThing(f, t)!));
export function lockOps(f: SceneFile, scene: string, target: string, why?: string): Op[] {
  const bare = unbacked(f, target);
  return whole(f, target).flatMap((t): Op[] => [...(why && bare.includes(t) ? [{ op: "set", scene, target: t, field: "why", value: why } as Op] : []), ...(getThing(f, t)!.locked === true ? [] : [{ op: "lock", scene, target: t } as Op])]);
}
