/**
 * The owner's feedback on a storyboard (#158, decided 8 Dec 2026): boxes per beat card that name the kind of change,
 * must change or suggestion, an optional element of the card and time range, and free text. One list here, read by the
 * episode page (through data/pages.json) and by the commands that turn a round into issues and tell the owner when a new
 * version is up.
 *
 *   npm run storyboard -- round FILE   the issues one feedback round becomes (FILE: the episode's store documents)
 *   npm run storyboard -- ideas EPISODE   the open ideas its storyboard has to answer (#844)
 *   npm run storyboard -- note BRIEF   the message for the owner when version N of a brief is published
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Brief, openIdeas, type PlanIdea } from "./brief.ts";

export type Lane = "scene" | "map" | "script" | "research" | "export";
export interface Box {
  id: string;
  group: string;
  label: string;
  /** Shown on the page under the box: what the designer does with it. */
  does: string;
  /** The lane whose issue carries it; `keep` boxes open nothing. */
  lane: Lane | null;
  /** Filed as a bug rather than a story. */
  bug?: boolean;
  /** A choice the owner makes with the box (pace: too fast or too slow). */
  choice?: string[];
  /** Only once a card has moving pictures. */
  moving?: boolean;
}

export const BOXES: readonly Box[] = [
  { id: "keep", group: "Keep", label: "Good, keep it", does: "The next version leaves this card alone unless its beat changes", lane: null },
  { id: "more", group: "Keep", label: "Good idea, do more of this", does: "Goes into the scene designer's lessons", lane: null },
  { id: "beyond-facts", group: "True to the sources", label: "Shows more than the facts say", does: "Removed or marked guess or TEST; a Research story if the picture is wanted", lane: "scene" },
  { id: "wrong-ground", group: "True to the sources", label: "Wrong on the map: place, route, river, coast", does: "Map designer fixes the ground; the scene designer what stands on it", lane: "map" },
  { id: "unclear", group: "Story and clarity", label: "Can't tell what happens", does: "Hold the camera, label it, fewer things at once", lane: "scene" },
  { id: "logic", group: "Story and clarity", label: "Logical issue: order, direction, who is where", does: "Picture fixed; a Script issue if the script's order causes it", lane: "scene" },
  { id: "mismatch", group: "Story and clarity", label: "Picture and narration don't match", does: "Redrawn or re-timed; a Script issue if the words must change", lane: "scene" },
  { id: "off-style", group: "Look", label: "Not our look: colours, counters, lettering, light", does: "Back to the style guide; a new look goes on the style sheet for you", lane: "scene" },
  { id: "pace", group: "Motion and timing", label: "Pace", does: "The beat's timing changes", lane: "scene", choice: ["too fast", "too slow"] },
  { id: "camera", group: "Motion and timing", label: "Camera feels wrong", does: "A different move, with why it moves", lane: "scene" },
  { id: "read-time", group: "Motion and timing", label: "Words on screen too short to read", does: "Held longer", lane: "scene" },
  { id: "render-bug", group: "Technical", label: "Render error: glitch, flicker, missing or wrong element", does: "Filed as a bug", lane: "scene", bug: true, moving: true },
  { id: "sound", group: "Technical", label: "Voice or sound problem", does: "To Export", lane: "export", moving: true },
];
const BOX = new Map(BOXES.map((b) => [b.id, b]));

/** A comment as the page saves it in `episodes/ID` (docs/features/episode-pages/formats.md#episode-pages). Older comments have only id, on, text, at. */
export interface Comment {
  id: string;
  on: string;
  text: string;
  at: string;
  boxes?: string[];
  /** The choice made with a box, e.g. `{ pace: "too slow" }`. */
  choice?: Record<string, string>;
  must?: boolean;
  /** One element of the card (as its "Rests on" names it), or the whole card when missing. */
  element?: string;
  /** Seconds in that version's scene. */
  t?: [number, number];
  version?: number;
  brief?: string;
  /** A spot the owner tapped in the card's picture (#301). */
  pin?: Pin;
  /** Heard in the sound review (#328): the scene and the music take that played; `t` holds the second. */
  heard?: { scene: string; take: string };
}
/** The owner picked a music take for a scene in the sound review (#328); it goes to Export with the next round. */
export interface MusicPick {
  to: "music-pick";
  brief: string;
  version: number;
  scene: string;
  take: string;
  at: string;
}
const isPick = (r: { to: string }): r is MusicPick => r.to === "music-pick";
/**
 * A pin (#301): the spot in a frame the owner tapped, as the scene, the second of that frame, the stage point under it
 * in metres (east, north, as the scene's camera saw it) and where it sits in the picture (0,0 top left, 1,1 bottom
 * right). The picture is the card's still, or its second picture (`also`).
 */
export interface Pin {
  scene: string;
  t: number;
  at: [number, number];
  frac: [number, number];
  picture?: "still" | "also";
}
/** The camera of a picture: its centre in stage metres and metres per layout unit (1280 × 720 units, as `View`). */
export interface PinView {
  x: number;
  y: number;
  mpu: number;
  /** Metres north a layout unit up the picture is, in units of `mpu`: over 1 where the camera looks down slanted (blocks). */
  lean?: number;
}
/** The stage point under a spot of the picture: the inverse of placement's `frac` (src/scene/placement.ts). The page
 *  runs the same sum (`pinAt` in episode-page.html); a test holds the two together.
 *  Level ground at the height of the picture's middle: on a hill a pin is off by about 0.6 times the difference in drawn height. */
export function pinPoint(v: PinView, [fx, fy]: [number, number]): [number, number] {
  return [Math.round(v.x + (fx - 0.5) * 1280 * v.mpu), Math.round(v.y - (fy - 0.5) * 720 * v.mpu * (v.lean ?? 1))];
}
/** What is wrong with a saved pin; a bad one is a page bug, not something to file. */
export function badPin(c: Comment): string[] {
  const p = c.pin;
  if (!p) return [];
  const out: string[] = [];
  if (!p.scene) out.push("no scene");
  if (!Number.isFinite(p.t) || p.t < 0) out.push("no second");
  if (!Array.isArray(p.at) || p.at.length !== 2 || !p.at.every(Number.isFinite)) out.push("no stage point");
  if (!Array.isArray(p.frac) || p.frac.length !== 2 || !p.frac.every((x) => Number.isFinite(x) && x >= 0 && x <= 1)) out.push("not inside the picture");
  return out;
}
const pinWords = (p: Pin) => `pin at ${p.at[0]}, ${p.at[1]} m (east, north) in scene \`${p.scene}\` at ${p.t} s, ${Math.round(p.frac[0] * 100)}% across and ${Math.round(p.frac[1] * 100)}% down the ${p.picture === "also" ? "second picture" : "still"}`;
export interface RoundRequest {
  to: "storyboard-round";
  brief: string;
  version: number;
  at: string;
}
export interface PageNotes {
  comments?: Comment[];
  requests?: ({ to: string; at: string } | RoundRequest)[];
  ticks?: Record<string, { ok: boolean; at: string }>;
}
/**
 * One thing the owner did on a page, saved as its own document `notes/PAGE~KEY` since 8 Dec 2026: a comment, a tick
 * or a request. The page never rewrites a whole page document any more, so nothing it saves can overwrite another.
 */
export interface NoteItem {
  page: string;
  kind: "comment" | "tick" | "request";
  /** The tick's `on`; missing for comments and requests. */
  on?: string;
  item: Record<string, unknown>;
}
/** What `db_list` gives for one episode: the owner's document, what the Read run wrote back, and the `notes/` items. */
export interface StoreDocs {
  episode: string;
  notes: PageNotes;
  issues?: { comments?: Record<string, { issue: number }>; requests?: Record<string, { issue: number }> };
  /** Every document of the `notes` collection; those of other pages are left out. */
  items?: NoteItem[];
}

/** A page's notes: its old whole document (`episodes/ID`) with its `notes/` items added; a later tick wins. */
export function pageNotes(page: string, doc: PageNotes | undefined, items: NoteItem[] = []): PageNotes {
  const comments = [...(doc?.comments ?? [])], requests = [...(doc?.requests ?? [])], ticks = { ...(doc?.ticks ?? {}) };
  const ids = new Set(comments.map((c) => c.id));
  for (const x of items.filter((i) => i.page === page)) {
    if (x.kind === "comment") { const c = x.item as unknown as Comment; if (!ids.has(c.id)) { ids.add(c.id); comments.push(c); } }
    else if (x.kind === "request") { const q = x.item as unknown as { to: string; at: string }; if (!requests.some((r) => r.at === q.at && r.to === q.to)) requests.push(q); }
    else if (x.kind === "tick" && x.on) { const t = x.item as { ok: boolean; at: string }; if (!ticks[x.on] || ticks[x.on]!.at < t.at) ticks[x.on] = t; }
  }
  comments.sort((a, b) => a.at.localeCompare(b.at));
  return { comments, requests, ticks };
}
export interface IssueDraft {
  title: string;
  labels: string[];
  body: string;
  /** The comments this issue carries, so the run can write back which issue each became. */
  comments: string[];
}
export interface Round {
  request: RoundRequest;
  issues: IssueDraft[];
  /** Comments that only say keep or more: no issue, listed in the scene issue for the record. */
  kept: string[];
}

const isRound = (r: { to: string }): r is RoundRequest => r.to === "storyboard-round";
export const isBoardComment = (c: Comment) => c.on.startsWith("board:");

/** Validates boxes against the list; an unknown box is a page bug, not something to file. */
export function badBoxes(c: Comment): string[] {
  return (c.boxes ?? []).filter((b) => !BOX.has(b));
}

function line(c: Comment): string {
  const beat = c.on.slice("board:".length);
  const boxes = (c.boxes ?? []).map((b) => `${BOX.get(b)?.label ?? b}${c.choice?.[b] ? ` (${c.choice[b]})` : ""}`);
  const where = [`beat \`${beat}\``, c.element ? `element "${c.element}"` : "", c.heard ? `heard at ${c.t?.[0] ?? "?"} s in scene \`${c.heard.scene}\` with music take \`${c.heard.take}\`` : c.t ? `${c.t[0]}–${c.t[1]} s` : "", c.pin ? pinWords(c.pin) : "", c.version ? `v${c.version}` : ""].filter(Boolean).join(", ");
  const quote = c.text ? `\n  > ${c.text.replace(/\n+/g, "\n  > ")}` : "";
  return `- [ ] **${c.must ? "Must change" : "Suggestion"}**, ${where}: ${boxes.join("; ") || "no box"} (comment \`${c.id}\`)${quote}`;
}

/** The lanes whose stories carry a comment: each box's lane (bugs apart), and Scene for a comment with text but no box. */
function lanesOf(c: Comment): Lane[] {
  const ls = (c.boxes ?? []).filter((b) => !BOX.get(b)?.bug).map((b) => BOX.get(b)?.lane).filter((l): l is Lane => !!l);
  return ls.length ? [...new Set(ls)] : (c.boxes ?? []).length ? [] : ["scene"];
}

/**
 * The open storyboard rounds of one episode and the issues each becomes: one story per lane that has work (Scene,
 * Map, Export), the Scene one also listing the cards to keep, plus one bug for render errors. A round takes every board
 * comment on its brief saved before the request and not yet carried by an issue.
 */
/** The owner's corrections from the studio not yet answered (src/studio/corrections.ts), by brief, for the rounds. */
export type OpenCorrections = Record<string, { id: string; line: string }[]>;

export function rounds(docs: StoreDocs, pageUrl: string, corrections: OpenCorrections = {}): Round[] {
  docs = { ...docs, notes: pageNotes(docs.episode, docs.notes, docs.items) };
  const done = docs.issues ?? {};
  const all = (docs.notes.comments ?? []).filter(isBoardComment);
  const out: Round[] = [];
  const taken = new Set<string>(Object.keys(done.comments ?? {}));
  const lastRound: Record<string, string> = {};
  for (const r of (docs.notes.requests ?? []).filter(isRound).sort((a, b) => a.at.localeCompare(b.at))) {
    // The music picks since the brief's last round ride with this one (#328): each pick once, in the round after it.
    const picks = (docs.notes.requests ?? []).filter(isPick).filter((q) => q.brief === r.brief && q.at <= r.at && q.at > (lastRound[r.brief] ?? "")).sort((a, b) => a.at.localeCompare(b.at));
    lastRound[r.brief] = r.at;
    if (done.requests?.[r.at]) continue;
    const mine = all.filter((c) => !taken.has(c.id) && c.at <= r.at && (c.brief ?? r.brief) === r.brief);
    mine.forEach((c) => taken.add(c.id));
    const link = `${pageUrl}#${docs.episode}/storyboard`;
    const head = (what: string) =>
      `From the owner's feedback round on storyboard \`${r.brief}\` version ${r.version}, sent ${r.at} on the [Episode pages](${link}). Answer each in the next version's \`changes\` (\`answered\`, or \`declined\` with why; docs/features/storyboard-and-elements/formats.md#briefs-contentbriefsidjson).\n\n${what}\n`;
    const order = (xs: Comment[]) => [...xs].sort((a, b) => Number(!!b.must) - Number(!!a.must) || a.at.localeCompare(b.at));
    const bug = mine.filter((c) => (c.boxes ?? []).some((b) => BOX.get(b)?.bug));
    const work = mine.filter((c) => lanesOf(c).length);
    const keep = mine.filter((c) => !lanesOf(c).length && !bug.includes(c));
    const issues: IssueDraft[] = [];
    // The owner's studio corrections ride with the first open round of their brief (#260).
    const fixes = (corrections[r.brief] ?? []).filter((k) => !taken.has(k.id));
    fixes.forEach((k) => taken.add(k.id));
    for (const lane of ["scene", "map", "export"] as const) {
      const xs = order(work.filter((c) => lanesOf(c).includes(lane)));
      if (!xs.length && !(lane === "scene" && (keep.length || fixes.length)) && !(lane === "export" && picks.length)) continue;
      // Each comment once, under the group of its first box that belongs to this lane.
      const groupOf = (c: Comment) => BOX.get((c.boxes ?? []).find((b) => BOX.get(b)?.lane === lane && !BOX.get(b)?.bug) ?? "")?.group;
      const groups = [...new Set(xs.map(groupOf).filter((g): g is string => !!g))];
      const byGroup = groups.map((g) => `### ${g}\n\n${xs.filter((c) => groupOf(c) === g).map(line).join("\n")}`);
      const free = xs.filter((c) => !(c.boxes ?? []).length);
      if (free.length) byGroup.push(`### Free text\n\n${free.map(line).join("\n")}`);
      if (lane === "scene" && fixes.length) byGroup.push(`### What the owner corrected in the studio\n\nDo not undo these; do the same where the same thing comes up again (\`npm run storyboard -- lessons ${r.brief}\`).\n\n${fixes.map((k) => k.line).join("\n")}`);
      if (lane === "export" && picks.length) {
        // The last pick per scene is the owner's choice; record it so later scenes and episodes start from it (#260).
        const last = [...new Map(picks.map((q) => [q.scene, q])).values()];
        byGroup.push(`### Music picked\n\nRecord each pick with \`npm run sound -- pick ${r.brief} SCENE TAKE\`: the scene then plays that take, and the take picked most often becomes the default for scenes without a pick.\n\n${last.map((q) => `- [ ] Scene \`${q.scene}\`: music take \`${q.take}\` (picked ${q.at} on v${q.version})`).join("\n")}`);
      }
      if (lane === "scene" && keep.length) byGroup.push(`### Keep (no work: mark these cards \`kept\`, put "do more" into the role's lessons)\n\n${keep.map((c) => line(c).replace("- [ ] ", "- ")).join("\n")}`);
      issues.push({
        title: `Storyboard ${r.brief} v${r.version}: ${lane === "scene" ? "the owner's feedback" : lane === "map" ? "the ground the owner asks for" : "voice and sound"}`,
        labels: ["story", `lane:${lane}`],
        body: head(byGroup.join("\n\n")),
        comments: [...[...xs, ...(lane === "scene" ? keep : [])].map((c) => c.id), ...(lane === "scene" ? fixes.map((k) => k.id) : [])],
      });
    }
    if (bug.length)
      issues.push({ title: `Storyboard ${r.brief} v${r.version}: render errors`, labels: ["bug", "lane:scene"], body: head(order(bug).map(line).join("\n")), comments: bug.map((c) => c.id) });
    out.push({ request: r, issues, kept: keep.map((c) => c.id) });
  }
  return out;
}

/** How the latest version answers the comments it names. */
export function tally(b: Brief): { answered: number; declined: number; open: number; changed: string[]; kept: string[] } {
  const last = b.changes.find((c) => c.version === b.version);
  const rs = last?.replies ?? [];
  return {
    answered: rs.filter((r) => r.state === "answered").length,
    declined: rs.filter((r) => r.state === "declined").length,
    open: rs.filter((r) => r.state === "open").length,
    changed: b.beats.filter((x) => x.changed_in === b.version).map((x) => x.id),
    kept: b.beats.filter((x) => x.kept).map((x) => x.id),
  };
}

/** The message for the owner when a version is published (#162): short, with the link straight to the tab. */
export function note(b: Brief, title: string, pageUrl: string): string {
  const t = tally(b);
  const said = t.answered + t.declined + t.open;
  const last = b.changes.find((c) => c.version === b.version);
  const declined = (last?.replies ?? []).filter((r) => r.state === "declined").map((r) => `declined ${r.comment}: ${r.why ?? "no reason given"}`);
  return [
    `${title}: storyboard ${b.script} version ${b.version} (${b.fidelity}) is up.`,
    said ? `It answers ${t.answered} of ${said} comments${t.declined ? `, declines ${t.declined}` : ""}${t.open ? `, leaves ${t.open} open` : ""}.` : "No comments to answer in this version.",
    ...declined,
    t.changed.length ? `Changed cards: ${t.changed.join(", ")}.` : "No card changed.",
    last ? `What changed: ${last.what}` : "",
    ...(b.ideas ?? []).map((x) => x.state === "used" ? `Idea used: ${x.id} (${(x.beats ?? []).join(", ")})${x.why ? `, ${x.why}` : ""}` : `Idea not used: ${x.id}. ${x.why ?? "No reason given."}`),
    `Open it: ${pageUrl}#${b.episode}/storyboard`,
  ].filter(Boolean).join("\n");
}

/** `storyboard round FILE` and `storyboard note BRIEF`. */
export async function storyboardCommand(root: string, args: string[], pageUrl: string): Promise<number> {
  const [what, arg] = args;
  if (what === "round" && arg) {
    const read = JSON.parse(readFileSync(arg, "utf8")) as StoreDocs;
    const docs = { ...read, notes: pageNotes(read.episode, read.notes ?? {}, read.items) };
    const bad = (docs.notes.comments ?? []).filter((c) => badBoxes(c).length || badPin(c).length);
    for (const c of bad) {
      if (badBoxes(c).length) console.error(`comment ${c.id} names boxes that do not exist: ${badBoxes(c).join(", ")}`);
      if (badPin(c).length) console.error(`comment ${c.id} has a broken pin: ${badPin(c).join(", ")}`);
    }
    const { openCorrections, correctionLine } = await import("../studio/corrections.ts");
    const briefs = existsSync(join(root, "content", "briefs")) ? readdirSync(join(root, "content", "briefs")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)) : [];
    const fixes: OpenCorrections = Object.fromEntries(briefs.map((id) => [id, openCorrections(root, id).map((c) => ({ id: c.id, line: correctionLine(c) }))]));
    console.log(JSON.stringify(rounds(docs, pageUrl, fixes), null, 2));
    return bad.length ? 1 : 0;
  }
  if (what === "note" && arg) {
    const p = existsSync(arg) ? arg : join(root, "content", "briefs", `${arg}.json`);
    const b = JSON.parse(readFileSync(p, "utf8")) as Brief;
    const ep = join(root, "content", "episodes", `${b.episode}.json`);
    const e = existsSync(ep) ? (JSON.parse(readFileSync(ep, "utf8")) as { number?: number; title?: string }) : {};
    console.log(note(b, e.number ? `Episode ${e.number}, ${e.title}` : b.episode, pageUrl));
    return 0;
  }
  if (what === "ideas" && arg) {
    const file = (...at: string[]) => join(root, "content", ...at);
    if (!existsSync(file("episodes", `${arg}.json`))) { console.error(`no episode "${arg}" in content/episodes/`); return 1; }
    const plan = existsSync(file("series", "plan.json")) ? (JSON.parse(readFileSync(file("series", "plan.json"), "utf8")) as { ideas?: PlanIdea[] }) : {};
    const open = openIdeas(plan.ideas, arg);
    console.log(open.length ? `${open.length} open idea${open.length === 1 ? "" : "s"} for ${arg}. The storyboard answers each in "ideas": used (with its cards) or declined (with why).` : `No open idea for ${arg} in the series plan.`);
    for (const x of open) console.log(`\n${x.id}${x.issue ? ` (#${x.issue})` : ""}\n  ${x.what ?? ""}`);
    console.log("\nLook at the open lane:scene issues for this episode too; an idea that is missing here goes into the plan first.");
    return 0;
  }
  if (what === "lessons" && arg) {
    const { lessons } = await import("../studio/corrections.ts");
    console.log(lessons(root, arg));
    return 0;
  }
  if (what === "draw") {
    const { drawStoryboard } = await import("./sketches.ts");
    return drawStoryboard(root, args.slice(1));
  }
  console.error("Usage: npm run storyboard -- draw SCRIPT [BEAT…] [--version N] [--troops blocks|men] | round STORE.json | note BRIEF | ideas EPISODE | lessons BRIEF | series STORE.json");
  return 1;
}
