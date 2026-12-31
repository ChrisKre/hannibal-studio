/**
 * Hand edits keep their evidence (#254). What the owner changed by hand is `"locked": true`; a locked thing that
 * stands somewhere or happens on the map says what backs it: facts, an assumption, or a one-line why. The editor asks
 * for the why; it never writes a citation itself. Pure: the check (src/check/content.ts) and the editor page share it.
 */
import type { SceneFile } from "../scene/model.ts";
import { type LeafKind, STATES_NOTHING as LEAVES_STATE_NOTHING } from "../kits/book/index.ts";
import { KITS } from "../kits/index.ts";
import { STATES_NOTHING, type SignKind } from "../kits/signs/index.ts";

/** The lists whose things state something: where a thing is, what happens. */
export const STATING = ["groups", "texts", "signs", "fights", "battles", "intents", ...KITS.map((k) => k.list)] as const;

type Thing = { locked?: boolean; facts?: string[]; assume?: string; why?: string; without_fact?: string; id?: string; sign?: string; page?: string };

/** What backs a thing, or null when nothing does. */
export function backing(x: Thing): "facts" | "assume" | "why" | "without_fact" | null {
  if (x.facts?.length) return "facts";
  if (x.assume?.trim()) return "assume";
  if (x.why?.trim()) return "why";
  // A question, a small map in the corner or a turn of the picture claims nothing.
  if (x.without_fact?.trim() || STATES_NOTHING.includes(x.sign as SignKind) || LEAVES_STATE_NOTHING.includes(x.page as LeafKind)) return "without_fact";
  return null;
}

/** Each locked thing of a scene that nothing backs, as the check names it. */
export function handEditProblems(f: SceneFile): string[] {
  const out: string[] = [];
  for (const [id, p] of Object.entries(f.places ?? {})) if (p.locked && !backing(p)) out.push(`places/${id}: placed by hand; say why it stands there in one line (why), or name its facts`);
  for (const list of STATING) {
    const xs = (f as unknown as Record<string, Thing[] | undefined>)[list] ?? [];
    xs.forEach((x, i) => {
      if (x.locked && !backing(x)) out.push(`${list}/${["groups", "intents", "signs"].includes(list) ? x.id : i}: changed by hand; name its facts, say what is assumed (assume), or why in one line (why)`);
    });
  }
  // Who gives way and who breaks is an event: set by hand, it says why, or the battle's facts would seem to say it.
  (f.battles ?? []).forEach((b, i) => {
    for (const [list, xs] of [["ends", b.ends ?? []], ["steps", (b.steps ?? []).filter((q) => q.do === "give" || q.do === "flee")]] as const)
      for (const x of xs) if (x.locked && !x.why?.trim()) out.push(`battles/${i}: ${x.units.join(", ")} at "${x.at}" (${list}) set by hand; say in one line why they give way or break (why)`);
  });
  return out;
}
