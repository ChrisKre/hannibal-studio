/** The notes' format, for the page and for Node (notes.ts reads and writes the files). */
import type { CityKey } from "../scene/model.ts";

export const NOTE_STATES = ["draft", "sent", "answered", "kept", "refused"] as const;
export interface Note {
  id: string;
  /** What it is about: "groups/hanno" in a scene; "places/capua", "areas/sardinia", "people/hannibal" or "map" on the map. */
  on: string;
  /** The moment: a sentence and an offset in a scene ("von-hinten +24"), an event's id on the map. */
  when: string;
  /** The spot on the ground, in metres of its stage. */
  spot?: { stage: string; at: [number, number] };
  text: string;
  state: (typeof NOTE_STATES)[number];
  /** When it was written or last changed. */
  saved: string;
  /** What the agent did: in words, and the batch, take or pull request that holds it. */
  answer?: { text: string; what?: string; saved: string };
}
/** What the viewer should see of cities from an event on, as the owner chose it. A scene may still say otherwise. */
export interface Shows {
  after: string;
  show: CityKey["show"];
  saved: string;
}
export interface Notebook {
  /** "scenes/ID" or "map/campaign". */
  in: string;
  notes: Note[];
  shows?: Shows[];
}

const LOOKS = ["hidden", "visible", "named", "lit", "large"];
export function noteProblems(b: Notebook): string[] {
  const out: string[] = [];
  if (!/^(scenes|map)\/[\w-]+$/.test(b?.in ?? "")) return [`"in" is scenes/ID or map/STAGE, not "${b?.in}"`];
  if (!Array.isArray(b.notes)) return ['"notes" is a list'];
  const ids = new Set<string>();
  for (const n of b.notes) {
    const at = `note ${n?.id}`;
    if (!/^[\w-]+$/.test(n?.id ?? "")) out.push(`${at}: an id of letters and numbers`);
    if (ids.has(n.id)) out.push(`${at}: twice`);
    ids.add(n.id);
    if (typeof n.on !== "string" || !n.on || typeof n.when !== "string" || !n.when) out.push(`${at}: says what it is about ("on") and the moment ("when")`);
    if (typeof n.text !== "string" || !n.text.trim()) out.push(`${at}: is empty`);
    if (!NOTE_STATES.includes(n.state)) out.push(`${at}: "state" is one of ${NOTE_STATES.join(", ")}`);
    if (n.spot && !(typeof n.spot.stage === "string" && n.spot.at?.length === 2 && n.spot.at.every(Number.isFinite))) out.push(`${at}: "spot" is { stage, at: [east, north] }`);
    if (["answered", "kept", "refused"].includes(n.state) && !n.answer?.text) out.push(`${at}: is ${n.state}, but holds no answer`);
  }
  for (const s of b.shows ?? []) if (!s.after || !Object.keys(s.show ?? {}).length || Object.values(s.show).some((x) => !LOOKS.includes(x))) out.push(`shows after "${s.after}": each city is ${LOOKS.join(", ")}`);
  return out;
}

/** One thing the owner does in the page. */
export type NoteStep = { put: Note } | { drop: string } | { show: Shows } | { unshow: { after: string; city: string } } | { send: true };
/** The notebook after a step. Sending hands over everything still in draft, all together. */
export function noteStep(b: Notebook, s: NoteStep): Notebook {
  if ("put" in s) return { ...b, notes: b.notes.some((n) => n.id === s.put.id) ? b.notes.map((n) => (n.id === s.put.id ? s.put : n)) : [...b.notes, s.put] };
  if ("drop" in s) return { ...b, notes: b.notes.filter((n) => n.id !== s.drop) };
  if ("send" in s) return { ...b, notes: b.notes.map((n) => (n.state === "draft" ? { ...n, state: "sent" } : n)) };
  const shows = b.shows ?? [];
  if ("show" in s) {
    const was = shows.find((x) => x.after === s.show.after);
    return { ...b, shows: [...shows.filter((x) => x !== was), { ...s.show, show: { ...was?.show, ...s.show.show } }] };
  }
  return { ...b, shows: shows.flatMap((x) => {
    if (x.after !== s.unshow.after) return [x];
    const { [s.unshow.city]: _, ...show } = x.show;
    return Object.keys(show).length ? [{ ...x, show }] : [];
  }) };
}
