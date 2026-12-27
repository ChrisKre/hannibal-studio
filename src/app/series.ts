/**
 * The owner's comments on the series plan (#233): what he writes on the Series tab and on each episode's part of the
 * plan becomes one issue a night for the showrunner (lane:script), and the plan's `replies` answer each comment.
 *
 *   npm run storyboard -- series STORE.json   the issue the night's open series comments become
 *
 * Comments and ticks are saved like storyboard ones (`notes/series~KEY`, page `series`), on `series:ARC`,
 * `series:EPISODE:BLOCK` or `series:idea:ID`. A comment on the whole overview (`series`) is not the showrunner's: it
 * renames, merges or reorders episodes and follows the general rule.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Comment, type NoteItem, type PageNotes, pageNotes } from "../scene/feedback.ts";
import { type SeriesPlan } from "./pages.ts";

/** What the page's store gives for the series page: the old whole document, what the runs wrote back, the notes items. */
export interface SeriesStore {
  notes?: PageNotes;
  issues?: { comments?: Record<string, { issue: number }>; ticks?: Record<string, { issue: number; at: string }> };
  items?: NoteItem[];
}
export interface SeriesIssue {
  title: string;
  labels: string[];
  body: string;
  /** The comments it carries, to write back as `issues/series.comments.ID`. */
  comments: string[];
  /** The ticks it lists, to write back as `issues/series.ticks.ON` with the tick's `at`. */
  ticks: { on: string; at: string }[];
}
/** Names for what a comment is on, from the plan, so the issue reads without the page open. */
export interface SeriesNames {
  arcs?: Record<string, string>;
  ideas?: Record<string, string>;
  /** `EPISODE:BLOCK` → "Episode 4, recap". */
  blocks?: Record<string, string>;
}

export const isSeriesTarget = (on: string) => on.startsWith("series:");

/** What a comment's `on` points at: an arc, an idea or an episode's block. */
export function target(on: string): { kind: "arc" | "idea" | "block" | "episode"; id: string; episode?: string } {
  const rest = on.slice("series:".length);
  if (rest.startsWith("idea:")) return { kind: "idea", id: rest.slice(5) };
  const i = rest.indexOf(":");
  if (i >= 0) return { kind: "block", id: rest.slice(i + 1), episode: rest.slice(0, i) };
  return { kind: "arc", id: rest };
}

/** Where on the page the comment sits, for the link in the issue. */
export function anchor(on: string, pageUrl: string): string {
  const t = target(on);
  return t.kind === "block" ? `${pageUrl}#${t.episode}/series` : `${pageUrl}#series`;
}

function label(on: string, names: SeriesNames): string {
  const t = target(on);
  if (t.kind === "arc") return `Arc \`${t.id}\`${names.arcs?.[t.id] ? ` (${names.arcs[t.id]})` : ""}`;
  if (t.kind === "idea") return `Idea \`${t.id}\`${names.ideas?.[t.id] ? ` (${names.ideas[t.id]})` : ""}`;
  const k = `${t.episode}:${t.id}`;
  return `Block \`${k}\`${names.blocks?.[k] ? ` (${names.blocks[k]})` : ""}`;
}

/**
 * The one issue for the showrunner from the series comments not yet filed and the ticks not yet listed, or null when
 * there is nothing new. `night` is the run's date, for the title.
 */
export function seriesIssue(store: SeriesStore, pageUrl: string, night: string, names: SeriesNames = {}): SeriesIssue | null {
  const notes = pageNotes("series", store.notes, store.items);
  const filed = store.issues?.comments ?? {};
  const listed = store.issues?.ticks ?? {};
  const open = (notes.comments ?? []).filter((c) => isSeriesTarget(c.on) && !filed[c.id]);
  const ticks = Object.entries(notes.ticks ?? {}).filter(([on, t]) => isSeriesTarget(on) && (!listed[on] || listed[on]!.at < t.at)).map(([on, t]) => ({ on, ...t }));
  if (!open.length && !ticks.length) return null;
  const order = ["arc", "block", "idea"] as const;
  const head = { arc: "Arcs", block: "Episode blocks", idea: "Ideas" };
  const byKind = order.map((k) => {
    const xs = open.filter((c) => target(c.on).kind === k).sort((a, b) => a.on.localeCompare(b.on) || a.at.localeCompare(b.at));
    if (!xs.length) return "";
    const line = (c: Comment) => `- [ ] ${label(c.on, names)}, [on the page](${anchor(c.on, pageUrl)}) (comment \`${c.id}\`, ${c.at.slice(0, 16).replace("T", " ")} UTC)\n  > ${c.text.replace(/\n+/g, "\n  > ")}`;
    return `### ${head[k]}\n\n${xs.map(line).join("\n")}`;
  }).filter(Boolean);
  const agree = ticks.filter((t) => t.ok).map((t) => `- ${label(t.on, names)}`);
  const unticked = ticks.filter((t) => !t.ok).map((t) => `- ${label(t.on, names)}`);
  if (agree.length) byKind.push(`### Ticked "Agree" (no work: keep these as they are)\n\n${agree.join("\n")}`);
  if (unticked.length) byKind.push(`### Tick taken back (look again)\n\n${unticked.join("\n")}`);
  const body = [
    `The owner's comments on the series plan, from the [Episode pages](${pageUrl}#series) (#233). For the showrunner's next run: answer every comment in \`content/series/plan.json\` \`replies\` by its comment id, \`answered\` (with \`changed_in\`) or \`declined\` with why (docs/features/series-story/formats.md#series-plan-contentseriesplanjson). The page shows each answer under the comment.`,
    ...byKind,
  ].join("\n\n");
  return {
    title: `Showrunner: the owner's series plan comments of ${night}`,
    labels: ["story", "lane:script"],
    body: body + "\n",
    comments: open.map((c) => c.id),
    ticks: ticks.map((t) => ({ on: t.on, at: t.at })),
  };
}

/** The names an issue uses for arcs, ideas and blocks, from `content/series/plan.json` when it exists. */
export function namesOf(root: string): SeriesNames {
  const f = join(root, "content", "series", "plan.json");
  if (!existsSync(f)) return {};
  const plan = JSON.parse(readFileSync(f, "utf8")) as SeriesPlan;
  const blocks: Record<string, string> = {};
  for (const [id, e] of Object.entries(plan.episodes ?? {})) for (const b of e.blocks ?? []) blocks[`${id}:${b.id}`] = `${id}, ${b.kind}${b.minutes !== undefined ? `, ${b.minutes} min` : ""}`;
  return {
    arcs: Object.fromEntries((plan.arcs ?? []).map((a) => [a.id, a.title])),
    ideas: Object.fromEntries((plan.ideas ?? []).map((x) => [x.id, x.what.length > 80 ? x.what.slice(0, 77) + "…" : x.what])),
    blocks,
  };
}

/** `storyboard series STORE.json [NIGHT]`: the issue the night's open series comments become, as JSON (null: nothing new). */
export function seriesCommand(root: string, args: string[], pageUrl: string): number {
  const [file, night = new Date().toISOString().slice(0, 10)] = args;
  if (!file) {
    console.error("Usage: npm run storyboard -- series STORE.json [YYYY-MM-DD]");
    return 1;
  }
  console.log(JSON.stringify(seriesIssue(JSON.parse(readFileSync(file, "utf8")) as SeriesStore, pageUrl, night, namesOf(root)), null, 2));
  return 0;
}
