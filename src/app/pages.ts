/**
 * The episode pages (#114): one private page per episode and a series overview, rebuilt from the files.
 *
 *   npm run pages -- OUT     writes OUT/index.html and OUT/data/pages.json, ready to publish as the Artifact page
 *
 * The files stay the truth (decided 7 December 2026 on #110). The page shows them and saves the owner's comments and
 * ticks in its own store; they come back into git only through issues and pull requests (#115). No passage text and no
 * quoted words go into the data: claims, ids and statuses only, so a private book's words never leave the library.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { checkProject, type Fact, type Issue, Project, type Review, type Script, scriptHash, sentences, type Source, toldAsPlain } from "../check/content.ts";
import { type Entity, type Event } from "../check/context.ts";
import { type Episode, episodeFacts, episodeNeeds, questionable } from "../check/episodes.ts";
import { episodeEventFacts, staleness, staleText } from "../check/outline.ts";
import { type Brief, type BriefBeat, beatHash, type CastEntry, castHash } from "../scene/brief.ts";
import { BOXES, type Box } from "../scene/feedback.ts";
import { NO_CANVAS, ZOOMS } from "../scene/canvas.ts";
import { placeBrief, stillView } from "../scene/placement.ts";
import { stillName } from "../scene/still-name.ts";
import { loadScene } from "../scene/command.ts";
import { readTakes, takeClip, takeResult, takeStill } from "../studio/takes.ts";
import { musicTakes, planOf, type SoundPlan, type Track } from "../sound/plan.ts";
import { canEncode, encodeAac, mixdown, renderStems } from "../sound/render.ts";
import { describe, diff } from "../studio/ops.ts";
import { readCanvases, readReleases, releaseState, type ReleaseState } from "../scene/release.ts";
import { type BlockElement, PLANNED } from "../scene/block-elements.ts";
import { ELEMENTS, type Element } from "../scene/elements.ts";
import { LICENCES, readSoundReleases, readSounds, type Sound, soundPath as catalogueFile, soundReleaseState, type SoundReleaseState } from "../sound/catalogue.ts";
import { beatTimes, type Group, momentOf, type SceneFile, type Script as SceneScript, type View } from "../scene/model.ts";

export const REPO_URL = "https://github.com/ChrisKre/hannibal-studio";
/** The published "Episode pages" artifact; `#ID/storyboard` opens an episode's Storyboard tab. */
export const PAGE_URL = "https://claude.ai/artifact/RQdXkEVQsXTDVJ5QL6VMpu";
/** The repository, where the look every series shares lives. */
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
/** What the pages need to know of the series they are built for: a series in `series/NAME/` has a page of its own. */
export interface PagesSeries {
  /** The folder of its files in the repository, "" for the series at home there. */
  folder: string;
  title?: string;
  /** Its published page (`pages` in its data/series.json). */
  page?: string;
  /** Whether a routine picks the comments up every night (`nightly` in its data/series.json); else they wait for a word in the project. */
  nightly: boolean;
}
export function pagesSeries(root: string): PagesSeries {
  const folder = relative(REPO, resolve(root)).split(sep).join("/");
  const file = join(root, "data", "series.json");
  if (!/^series\/[^/]+$/.test(folder) || !existsSync(file)) return { folder: "", page: PAGE_URL, nightly: true };
  const s = JSON.parse(readFileSync(file, "utf8")) as { title?: string; pages?: string; nightly?: boolean };
  return { folder: `${folder}/`, title: s.title, page: s.pages, nightly: s.nightly === true };
}
/** Words per minute for a script's length, as the scenes count them until real speech exists. */
const WPM = 130;

export interface FactView {
  id: string;
  claim: string;
  kind: string;
  /** checked, verified, verifier says partly/unsupported, compared, or the fact's own status. */
  status: string;
  /** Why it is questionable; the owner approves these before release. */
  questionable: string[];
  rivals: string[];
  sources: string[];
}
export interface EventView {
  id: string;
  title: string;
  where?: string;
  when?: string;
}
export interface SentenceView {
  text: string;
  verdict?: string;
  reason?: string;
}
export interface BeatView {
  id: string;
  sentences: SentenceView[];
  see?: string;
  facts: string[];
  without_fact?: string;
  warnings: string[];
}
export interface PartView {
  id: string;
  title: string;
  half?: string;
  minutes: number;
  tells?: string;
  events: string[];
  questions: { ask: string; facts: string[]; missing?: string }[];
}
export interface ScriptView {
  id: string;
  reviewed: "current" | "lapsed" | "none";
  beats: BeatView[];
}
export interface EpisodeView {
  id: string;
  number: number;
  title: string;
  status: string;
  span: string;
  question: string;
  note?: string;
  next?: string;
  needs: string[];
  stale: string[];
  warnings: string[];
  minutes: number;
  /** How the length was found: the outline's parts, or the script's words. */
  lengthFrom: "parts" | "script" | "none";
  counts: { beats: number; facts: number; unverified: number; questionable: number; open: number };
  parts: PartView[];
  script?: ScriptView;
  /** The other scripts its listening page reads: episode 4 is told in two. */
  more: ScriptView[];
  /** The page where the owner hears the episode read aloud; `old` when it reads another script than the episode uses now. */
  listen?: { url: string; old: boolean };
  open: { ask: string; where?: string }[];
  gaps: string[];
  threads: string[];
  setsUp: { thread: string; events: string[]; paidBy: string[] }[];
  paysOff: { thread: string; events: string[]; recalls: string[] }[];
  links: { label: string; url: string }[];
  /** Facts still to approve: questionable and not yet signed. */
  toApprove: string[];
  facts: string[];
  events: string[];
  /** The storyboards (visual briefs) of the episode's scripts, with their stills (#159). */
  boards: BoardView[];
}
/** A set of takes the agent made to answer the owner's pins (#302): the scene now and each take, at the same seconds. */
export interface TakeSetView {
  set: string;
  scene: string;
  /** The owner's comments (pins) the set answers. */
  answers: string[];
  seconds: number[];
  /** The scene as it is, a picture per second (null where none is drawn). */
  now: (string | null)[];
  /** A short clip of the scene as it is round the seconds, when drawn. */
  now_clip: string | null;
  takes: {
    id: string;
    label: string;
    note: string;
    errors: string[];
    warnings: string[];
    /** What the take changes, object by object (`SCENE:OBJECT`), with a few lines of what changed in it. */
    objects: { key: string; how: string; locked: boolean; what: string[] }[];
    stills: (string | null)[];
    clip: string | null;
  }[];
}
/**
 * The sound review of a storyboard's scene (#328): its mix per music take, published beside the page, the beats'
 * seconds to follow along, and what is still a placeholder.
 */
export interface SoundView {
  scene: string;
  seconds: number;
  /** The take the scene plays now, and why (picked here, picked most often on other scenes, or the first). */
  take: string;
  take_from: SoundPlan["take_from"];
  placeholders: Track[];
  /** Each music take as a whole mix (voice, sound and that music); `file` is null where it was not built. */
  takes: { id: string; label: string; what: string; file: string | null }[];
  beats: { id: string; start: number; end: number }[];
}
export interface BoardView extends Omit<Brief, "beats"> {
  id: string;
  /** The one file that holds all its pictures (`packBoards`); the page unpacks it when the episode is opened. */
  pack?: string;
  /** The sound of the storyboard's scene (#328); null when the scene cannot be loaded here. */
  sound: SoundView | null;
  /** The takes on this storyboard's scenes (#302). */
  takes: TakeSetView[];
  /** Each card with its script text, whether the script moved on, its still, the earlier version's still when the card
   *  changed in this version (#158; published there by the earlier build, so the page hides it when missing), and the
   *  beat's seconds in the scene, for comments on a time range. */
  beats: (BriefBeat & { also_file?: string | null; overlay?: { id: string; element: string; frac: [number, number][]; words: string; problems: string[]; sure: "fact" | "reckoned" | "assumed" | "invented"; facts: string[]; why?: string }[]; text: string; out_of_date: boolean; cast_state: "approved" | "changed" | "none"; still_file: string | null; prev_still_file: string | null; span: [number, number] | null;
    /** The camera of the still and of the second picture, so a pin's spot becomes a stage point (#301); null when the
     *  scene cannot be loaded here (stage or route not built), and then the picture takes no pins. */
    view: View | null; also_view: View | null })[];
}
export interface PagesData {
  built: string;
  repo: string;
  episodes: EpisodeView[];
  facts: Record<string, FactView>;
  events: Record<string, EventView>;
  /** The element catalogue with where each is used and its canvas pictures (#183). Null where a series has a folder of its own: all series share the look, so it is shown once, at `shared_elements`. */
  elements: ElementView[] | null;
  shared_elements?: string;
  /** False where no routine picks up the comments at night. */
  nightly: boolean;
  /** The block style's planned pieces (docs/style.md). */
  blocks: BlockElementView[];
  /** The sound catalogue (#323) with each sound's licence, release and the player's file beside the page. */
  sounds: CatalogueSoundView[];
  /** The storyboard feedback boxes (#158), so the page and the commands share one list. */
  feedback: readonly Box[];
  /** The showrunner's series plan (#232), as the Series tab and each episode's part of it show it (#233); null without one. */
  series: SeriesView | null;
}

/** `content/series/plan.json` (docs/features/series-story/formats.md#series-plan-contentseriesplanjson), as far as the page reads it. */
export interface PlanBlock { id: string; kind: string; minutes?: number; what: string; facts?: string[]; recalls?: string[]; part?: string; new_part?: boolean; entity?: string; arc?: string; gap?: string }
export interface SeriesPlan {
  run?: string;
  date?: string;
  note?: string;
  arcs?: { id: string; title: string; thread?: string; tells?: string; steps: { episode: string; what: string; facts?: string[]; gap?: string }[] }[];
  introductions?: { id: string; entity?: string; name?: string; episode: string; keep: boolean; facts?: string[]; gap?: string }[];
  episodes?: Record<string, { blocks: PlanBlock[] }>;
  ideas?: { id: string; what: string; episodes?: string[]; facts?: string[]; state?: string; issue?: number }[];
  research?: { id: string; ask: string; for?: string[]; passage?: string }[];
  replies?: { comment: string; state: "answered" | "declined" | "open"; why?: string; changed_in?: string }[];
}
export interface SeriesView extends Required<Omit<SeriesPlan, "run" | "date" | "note">> {
  run?: string;
  date?: string;
  note?: string;
  /** The episodes the plan names, in series order. */
  order: string[];
  /** Setups nothing later pays off: an episode's `sets_up` threads, and the plan's setup blocks whose arc has no later step. */
  openSetups: { episode: string; what: string; from: "outline" | "plan" }[];
  /** Plan entries that name an episode with no file: a typo or an episode renamed. */
  unknown: string[];
}

/** The series plan as the page shows it; every fact it names goes into the page's facts, with its claim and status. */
export function seriesView(p: Project, episodes: EpisodeView[], fact: (id: string) => string): SeriesView | null {
  const plan = p.read<SeriesPlan>("series", "plan");
  if (!plan) return null;
  const num = new Map(episodes.map((e) => [e.id, e.number]));
  const facts = (xs: string[] | undefined) => (strings(xs) ? xs : []).map(fact);
  const arcs = (plan.arcs ?? []).map((a) => ({ ...a, steps: a.steps.map((s) => ({ ...s, facts: facts(s.facts) })) }));
  const introductions = (plan.introductions ?? []).map((x) => ({ ...x, name: x.name ?? (x.entity ? p.read<Entity>("entities", x.entity)?.name ?? x.entity : x.id), facts: facts(x.facts) }));
  const eps: Record<string, { blocks: PlanBlock[] }> = {};
  for (const [id, e] of Object.entries(plan.episodes ?? {})) eps[id] = { blocks: (e.blocks ?? []).map((b) => ({ ...b, facts: facts(b.facts) })) };
  const ideas = (plan.ideas ?? []).map((x) => ({ ...x, facts: facts(x.facts) }));
  const named = new Set([...Object.keys(eps), ...arcs.flatMap((a) => a.steps.map((s) => s.episode)), ...introductions.map((x) => x.episode), ...ideas.flatMap((x) => x.episodes ?? [])]);
  const order = [...named].filter((id) => num.has(id)).sort((a, b) => num.get(a)! - num.get(b)!);
  const openSetups: SeriesView["openSetups"] = episodes.flatMap((e) => e.setsUp.filter((s) => !s.paidBy.length).map((s) => ({ episode: e.id, what: s.thread, from: "outline" as const })));
  for (const [id, e] of Object.entries(eps))
    for (const b of e.blocks.filter((x) => x.kind === "setup")) {
      const arc = arcs.find((a) => a.id === b.arc);
      const later = arc ? arc.steps.some((s) => (num.get(s.episode) ?? 0) > (num.get(id) ?? 0)) : false;
      if (!later) openSetups.push({ episode: id, what: arc ? `${arc.title}: ${b.what}` : b.what, from: "plan" });
    }
  return {
    run: plan.run, date: plan.date, note: plan.note, arcs, introductions, episodes: eps, ideas,
    research: plan.research ?? [], replies: plan.replies ?? [], order, openSetups, unknown: [...named].filter((id) => !num.has(id)).sort(),
  };
}

const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function factView(p: Project, id: string): FactView {
  const f = p.read<Fact>("facts", id);
  if (!f) return { id, claim: "(no such fact)", kind: "?", status: "missing", questionable: [], rivals: [], sources: [] };
  const v = p.verdictOf(id)?.verdict;
  const status = p.isChecked(id) ? "checked" : v === "supported" ? "verified" : v ? `verifier: ${v}` : p.notJudgedHere(id) ? "not judged here" : String(f.status);
  const sources = (f.sources ?? []).map((s) => {
    const src = p.read<Source>("sources", s.source);
    return src ? `${src.document} ${src.passage}` : s.source;
  });
  return { id, claim: f.claim, kind: f.kind, status, questionable: questionable(p, id), rivals: f.disputed_by ?? [], sources };
}

function eventView(p: Project, id: string): EventView {
  const e = p.read<Event>("events", id);
  if (!e) return { id, title: "(no such event)" };
  const place = e.where ? (p.read<Entity>("entities", e.where.place)?.name ?? e.where.place) : undefined;
  const d = e.when?.date;
  const c = e.when?.clock;
  const when = [d ? `${d.from}${d.to ? ` to ${d.to}` : ""} BC (${d.sure})` : "", c ? `${c.campaign} day ${Array.isArray(c.day) ? c.day.join("-") : c.day} (${c.sure})` : "", e.when?.part ?? ""].filter(Boolean).join(", ");
  return { id, title: e.title, where: place ? `${place} (${e.where!.sure})` : undefined, when: when || undefined };
}

/** `content/listening.json`: per episode, the page where its scripts are read aloud, and the scripts that page reads. */
function readListening(root: string): Record<string, { url: string; scripts: string[] }> {
  const file = join(root, "content", "listening.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, { url: string; scripts: string[] }>) : {};
}

/** A script sentence by sentence, with the fact-checker's verdicts while his review is current. */
function scriptView(p: Project, id: string, fact: (id: string) => string): ScriptView | undefined {
  const s = p.read<Script>("scripts", id);
  if (!s) return undefined;
  const r = p.read<Review>("reviews", id);
  const current = !!r && scriptHash(p, s) === r.hash;
  return {
    id,
    reviewed: !r ? "none" : current ? "current" : "lapsed",
    beats: s.beats.map((b) => {
      const warnings: string[] = [];
      const named = b.facts ?? [];
      if (toldAsPlain(p, b).length) warnings.push("uses a disputed fact without saying so");
      if (b.without_fact === "guess") warnings.push("a guess: the video must say so");
      return {
        id: b.id,
        sentences: sentences(b.text).map((text, i) => {
          const j = current ? r!.sentences.find((x) => x.beat === b.id && x.n === i + 1) : undefined;
          return { text, verdict: j?.verdict, reason: j && j.verdict !== "supported" ? j.reason : undefined };
        }),
        see: b.see, facts: named.map(fact), without_fact: b.without_fact, warnings,
      };
    }),
  };
}

/** Issue numbers named in a text, as `#131`. */
const issuesIn = (s: string | undefined): number[] => [...(s ?? "").matchAll(/#(\d+)/g)].map((m) => Number(m[1]));

/** Everything the pages show, from the files alone. `built` is passed in so the same files give the same data. */
export function pagesData(p: Project, built: string, issues: Issue[] = checkProject(p.root)): PagesData {
  const ids = p.ids("episodes").sort((a, b) => (p.read<Episode>("episodes", a)!.number ?? 0) - (p.read<Episode>("episodes", b)!.number ?? 0));
  const eps = ids.map((id) => [id, p.read<Episode>("episodes", id)!] as const);
  const listening = readListening(p.root);
  const series = pagesSeries(p.root);
  const facts: Record<string, FactView> = {};
  const events: Record<string, EventView> = {};
  const fact = (id: string) => (facts[id] ??= factView(p, id)).id;
  const event = (id: string) => (events[id] ??= eventView(p, id)).id;
  // The evidence lens shows the facts of cast entries too, so the page needs their claims.
  const boardsWithFacts = (bs: BoardView[]) => {
    for (const b of bs) for (const x of b.beats) for (const o of x.overlay ?? []) o.facts.forEach(fact);
    return bs;
  };
  const episodes = eps.map(([id, e]): EpisodeView => {
    const parts: PartView[] = (Array.isArray(e.parts) ? e.parts : []).map((x) => ({
      id: x.id, title: x.title, half: typeof (x as { half?: unknown }).half === "string" ? String((x as { half?: unknown }).half) : undefined, minutes: x.minutes, tells: x.tells,
      events: (x.events ?? []).map(event),
      questions: (x.questions ?? []).map((q) => ({ ask: q.ask, facts: (q.facts ?? []).map(fact), missing: q.missing })),
    }));
    // The episode's script, and the other half its listening page reads with it. A page that reads another script is old.
    const heard = listening[id];
    const old = !!heard && !heard.scripts.includes(String(e.script));
    const views = typeof e.script !== "string" ? [] : [...new Set([e.script, ...(heard && !old ? heard.scripts : [])])].flatMap((x) => scriptView(p, x, fact) ?? []);
    const [script, ...more] = views as [ScriptView | undefined, ...ScriptView[]];
    const used = new Set([...episodeFacts(p, e), ...more.flatMap((x) => x.beats.flatMap((b) => b.facts)), ...parts.flatMap((x) => x.questions.flatMap((q) => q.facts)), ...episodeEventFacts(p, strings(e.events) ? e.events : [])]);
    for (const f of used) fact(f);
    for (const ev of strings(e.events) ? e.events : []) event(ev);
    const usedList = [...used].sort();
    const toApprove = usedList.filter((f) => facts[f].questionable.length && facts[f].status !== "checked");
    const open = parts.flatMap((x) => x.questions.filter((q) => q.missing).map((q) => ({ ask: `${q.ask} Missing: ${q.missing}`, where: x.id })));
    const gaps = strings(e.gaps) ? e.gaps : [];
    const words = views.flatMap((x) => x.beats).flatMap((b) => b.sentences).reduce((n, x) => n + x.text.split(/\s+/).filter(Boolean).length, 0);
    const minutes = script ? Math.round((words / WPM) * 10) / 10 : parts.reduce((n, x) => n + (x.minutes || 0), 0);
    const later = eps.filter(([, o]) => o.number > e.number);
    const setsUp = (Array.isArray(e.sets_up) ? e.sets_up : []).filter(isObj).map((x) => ({
      thread: String(x.thread), events: strings(x.events) ? x.events : [],
      paidBy: later.filter(([, o]) => (Array.isArray(o.pays_off) ? o.pays_off : []).some((y) => isObj(y) && y.thread === x.thread && strings(y.recalls) && y.recalls.includes(id))).map(([oid]) => oid),
    }));
    const paysOff = (Array.isArray(e.pays_off) ? e.pays_off : []).filter(isObj).map((x) => ({ thread: String(x.thread), events: strings(x.events) ? x.events : [], recalls: strings(x.recalls) ? x.recalls : [] }));
    const { next, needs } = episodeNeeds(p, e);
    const mine = (i: Issue) => i.where === `episodes/${id}` || views.some((x) => i.where.startsWith(`scripts/${x.id}`) || i.where.startsWith(`reviews/${x.id}`));
    const nums = new Set([...issuesIn(typeof e.note === "string" ? e.note : ""), ...gaps.flatMap(issuesIn), ...parts.flatMap((x) => x.questions.flatMap((q) => issuesIn(q.missing)))]);
    const links = [
      { label: "Episode file", url: `${REPO_URL}/blob/main/${series.folder}content/episodes/${id}.json` },
      ...(heard ? [{ label: "Listen to the episode", url: heard.url }] : []),
      ...views.map((x) => ({ label: `Script ${x.id}`, url: `${REPO_URL}/blob/main/${series.folder}content/scripts/${x.id}.json` })),
      ...(typeof e.brief === "string" ? [{ label: `Brief ${e.brief}`, url: `${REPO_URL}/blob/main/${series.folder}content/briefs/${e.brief}.json` }] : []),
      ...(typeof e.scene === "string" ? [{ label: `Scene ${e.scene}`, url: `${REPO_URL}/blob/main/${series.folder}content/scenes/${e.scene}.json` }] : []),
      ...[...nums].sort((a, b) => a - b).map((n) => ({ label: `#${n}`, url: `${REPO_URL}/issues/${n}` })),
      { label: "Pull requests", url: `${REPO_URL}/pulls?q=${encodeURIComponent(`is:pr ${id}`)}` },
    ];
    return {
      id, number: e.number, title: e.title, status: e.status, question: e.question,
      span: e.span ? `${e.span.from}${e.span.to && e.span.to !== e.span.from ? ` to ${e.span.to}` : ""} BC` : "",
      note: typeof e.note === "string" ? e.note : undefined,
      next, needs, stale: staleness(p, e).map(staleText),
      warnings: issues.filter(mine).map((i) => `${i.level}: ${i.where.split("/").slice(1).join("/")}: ${i.text}`),
      minutes, lengthFrom: script ? "script" : parts.length ? "parts" : "none",
      counts: {
        beats: script ? views.flatMap((x) => x.beats).length : parts.length,
        facts: usedList.length,
        unverified: usedList.filter((f) => !["verified", "checked"].includes(facts[f].status)).length,
        questionable: usedList.filter((f) => facts[f].questionable.length).length,
        open: open.length || gaps.length,
      },
      parts, script, more, listen: heard ? { url: heard.url, old } : undefined, open, gaps, threads: strings(e.threads) ? e.threads : [], setsUp, paysOff, links, toApprove,
      facts: usedList, events: strings(e.events) ? e.events : [], boards: boardsWithFacts(boardsOf(p.root, id)),
    };
  });
  return { built, repo: REPO_URL, episodes, facts, events, nightly: series.nightly, ...(series.folder ? { elements: null, shared_elements: `${PAGE_URL}#elements`, blocks: [] } : { elements: elementsOf(p.root), blocks: blockElementsOf(p.root) }), sounds: soundsOf(p.root), feedback: BOXES, series: seriesView(p, episodes, fact) };
}

export interface PackedPicture {
  file: string;
  type: string;
  base64: string;
}
/** Puts the pictures of each storyboard into one file, `stills/EPISODE/BRIEF-vN.json`: an artifact holds 512 files at most,
 *  and a storyboard has about 40 pictures. As WebP where ffmpeg is there, a third smaller; as they are where it is not. */
export function packBoards(dir: string, data: Pick<PagesData, "episodes">): number {
  let packs = 0;
  const packed = new Set<string>();
  for (const e of data.episodes) for (const b of e.boards) {
    const files = [...new Set(b.beats.flatMap((x) => [x.still_file, x.also_file, x.prev_still_file]))].filter((f): f is string => !!f && existsSync(join(dir, f)));
    if (!files.length) continue;
    const pictures = files.map((file): PackedPicture => {
      const webp = spawnSync("ffmpeg", ["-loglevel", "error", "-i", join(dir, file), "-c:v", "libwebp", "-quality", "82", "-f", "image2pipe", "pipe:1"], { maxBuffer: 1 << 26 });
      const small = webp.status === 0 && webp.stdout.length > 0;
      return { file, type: small ? "image/webp" : file.endsWith(".jpg") ? "image/jpeg" : "image/png", base64: (small ? webp.stdout : readFileSync(join(dir, file))).toString("base64") };
    });
    b.pack = `stills/${e.id}/${b.id}-v${b.version}.json`;
    writeFileSync(join(dir, b.pack), `[\n${pictures.map((x) => JSON.stringify(x)).join(",\n")}\n]\n`);
    for (const f of files) packed.add(f);
    packs++;
  }
  for (const f of packed) rmSync(join(dir, f));
  return packs;
}

/** Takes over the pictures of storyboards that this build has none of (renders are not in git) from the page as it is live. */
export function keepPictures(data: Pick<PagesData, "episodes">, live: Pick<PagesData, "episodes">): number {
  let kept = 0;
  for (const e of data.episodes) for (const b of e.boards) {
    const was = live.episodes.find((x) => x.id === e.id)?.boards.find((x) => x.id === b.id && x.version === b.version);
    if (!was?.pack || b.beats.some((x) => x.still_file)) continue;
    b.pack = was.pack;
    for (const x of b.beats) {
      const y = was.beats.find((q) => q.id === x.id);
      if (y) Object.assign(x, { still_file: y.still_file, also_file: y.also_file, prev_still_file: y.prev_still_file });
    }
    kept++;
  }
  return kept;
}

/** Where a board's still is published beside the page, and the render it is copied from (`npm run scene -- stills`). */
export const stillPath = (episode: string, version: number, beat: string) => `stills/${episode}/v${version}/${beat}.png`;
const renderOf = (root: string, scene: string, t: number) => join(root, "renders", "scenes", scene, stillName(scene, t));

/** A card's picture for a storyboard without a scene yet, drawn by hand or by the kit: `renders/boards/BRIEF/vN/BEAT.jpg` or `.png`; a second picture is `BEAT-2`. */
export function drawnOf(root: string, brief: string, version: number, beat: string): string | null {
  for (const ext of ["jpg", "png"]) {
    const f = join(root, "renders", "boards", brief, `v${version}`, `${beat}.${ext}`);
    if (existsSync(f)) return f;
  }
  return null;
}
const drawnPath = (episode: string, version: number, beat: string, file: string) => stillPath(episode, version, beat).replace(/png$/, file.endsWith(".jpg") ? "jpg" : "png");

/** What a cast entry rests on, for the evidence lens (#307): its facts, or its tag and why; untagged is invented. */
function lensOfCast(c: CastEntry | undefined): { sure: "fact" | "reckoned" | "assumed" | "invented"; facts: string[]; why?: string } {
  if (c?.facts?.length) return { sure: "fact", facts: c.facts };
  return { sure: c?.tag ?? "invented", facts: [], ...(c?.why ? { why: c.why } : {}) };
}

/** The briefs in content/briefs/ that name this episode, each beat with its script text and whether the script moved on. */
export function boardsOf(root: string, episode: string): BoardView[] {
  const dir = join(root, "content", "briefs");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".json")).sort().flatMap((f) => {
    const b = JSON.parse(readFileSync(join(dir, f), "utf8")) as Brief;
    if (b.episode !== episode) return [];
    const script = JSON.parse(readFileSync(join(root, "content", "scripts", `${b.script}.json`), "utf8")) as Script;
    const sceneFile = b.scene ? join(root, "content", "scenes", `${b.scene}.json`) : "";
    const times = sceneFile && existsSync(sceneFile) ? beatTimes(script as SceneScript, (JSON.parse(readFileSync(sceneFile, "utf8")) as SceneFile).timing) : [];
    // Where each placed cast entry falls in the card's still (#187), when the stage is built here; the page draws it
    // over the still on request.
    let placed: ReturnType<typeof placeBrief> = [];
    try {
      placed = placeBrief(root, b as Parameters<typeof placeBrief>[1]);
    } catch {
      placed = [];
    }
    // The camera at each picture's second, for pins (#301).
    const scenes: Record<string, ReturnType<typeof loadScene> | null> = {};
    const viewAt = (id: string | undefined, t: number | undefined): View | null => {
      if (!id || t === undefined) return null;
      if (!(id in scenes)) {
        try { scenes[id] = loadScene(root, id); } catch { scenes[id] = null; }
      }
      const sc = scenes[id];
      if (!sc) return null;
      return stillView(root, sc.file.stage, momentOf(sc, t).view);
    };
    const beats = b.beats.map((x) => {
      const pb = placed.find((y) => y.beat === x.id);
      const sb = script.beats.find((y) => y.id === x.id);
      const has = (x.scene ?? b.scene) && x.still !== undefined && existsSync(renderOf(root, (x.scene ?? b.scene)!, x.still));
      const drawn = has ? null : drawnOf(root, f.replace(/\.json$/, ""), b.version, x.id);
      const drawn2 = drawn ? drawnOf(root, f.replace(/\.json$/, ""), b.version, `${x.id}-2`) : null;
      const before = drawn ? drawnOf(root, f.replace(/\.json$/, ""), b.version - 1, x.id) : null;
      const t = times.find((y) => y.id === x.id);
      return {
        ...x, text: sb?.text ?? "", cast_state: !x.cast_approved || !x.cast ? "none" : castHash(x.cast) === x.cast_approved.hash ? "approved" : "changed", out_of_date: !sb || beatHash(sb) !== x.made_from, still_file: has ? stillPath(episode, b.version, x.id) : drawn ? drawnPath(episode, b.version, x.id, drawn) : null,
        prev_still_file: x.changed_in !== b.version || b.version < 2 ? null : !drawn ? stillPath(episode, b.version - 1, x.id) : before ? drawnPath(episode, b.version - 1, x.id, before) : null,
        also_file: x.also && existsSync(renderOf(root, x.also.scene, x.also.still)) ? stillPath(episode, b.version, `${x.id}-also`) : drawn2 ? drawnPath(episode, b.version, `${x.id}-2`, drawn2) : null,
        span: t ? [t.start, t.end] as [number, number] : null,
        view: viewAt(x.scene ?? b.scene, x.still),
        also_view: x.also ? viewAt(x.also.scene, x.also.still) : null,
        ...(pb?.view ? { overlay: pb.entries.map((e) => ({ id: e.id, element: e.element, frac: e.frac, words: e.steps.join("; "), problems: e.problems, ...lensOfCast(x.cast?.find((c) => c.id === e.id)) })) } : {}),
      };
    });
    const scenesOf = new Set([b.scene, ...b.beats.map((x) => x.scene)].filter(Boolean) as string[]);
    viewAt(b.scene, 0);
    const main = b.scene ? scenes[b.scene] : null;
    return [{ ...b, id: f.replace(/\.json$/, ""), beats, takes: takeSetsOf(root, scenesOf), sound: main && b.scene ? soundView(root, b.scene, main) : null }];
  });
}

/** Where a take's mix is published beside the page: named by its plan, so a changed sound is a new file. */
export const soundPath = (plan: SoundPlan) => `sound/${plan.scene}/${plan.take}-${createHash("sha256").update(JSON.stringify(plan)).digest("hex").slice(0, 10)}.mp4`;

/** The sound review of a scene: its plan now, and a file per music take. */
export function soundView(root: string, scene: string, s: ReturnType<typeof loadScene>): SoundView | null {
  try {
    const now = planOf(root, scene, s);
    return {
      scene, seconds: now.seconds, take: now.take, take_from: now.take_from, placeholders: now.placeholders,
      takes: musicTakes(root, s.file.script).map((t) => ({ id: t.id, label: t.label, what: t.what, file: soundPath(planOf(root, scene, s, t.id)) })),
      beats: s.beats.map((b) => ({ id: b.id, start: b.start, end: b.end })),
    };
  } catch {
    return null;
  }
}

/** Where a take's picture is published beside the page. */
export const takeStillPath = (set: string, label: string, t: number) => `stills/takes/${set}/${label}-${t}.png`;
export const takeClipPath = (set: string, label: string) => `stills/takes/${set}/${label}.mp4`;

/** The sets of takes on these scenes, each with its pictures where they are drawn (renders/takes/). */
export function takeSetsOf(root: string, scenes: Set<string>): TakeSetView[] {
  const takes = readTakes(root).filter((t) => scenes.has(t.scene));
  const sets = [...new Set(takes.map((t) => t.set))].sort();
  return sets.map((set) => {
    const mine = takes.filter((t) => t.set === set).sort((a, b) => a.label.localeCompare(b.label));
    const seconds = [...new Set(mine.flatMap((t) => (Array.isArray(t.seconds) ? t.seconds : [])))].sort((a, b) => a - b);
    const pic = (label: string, t: number) => (existsSync(join(root, takeStill(set, label, t))) ? takeStillPath(set, label, t) : null);
    return {
      set, scene: mine[0]!.scene, answers: [...new Set(mine.flatMap((t) => t.answers ?? []))], seconds,
      now: seconds.map((t) => pic("now", t)),
      now_clip: existsSync(join(root, takeClip(set, "now"))) ? takeClipPath(set, "now") : null,
      takes: mine.map((t) => {
        const r = takeResult(root, t);
        return {
          id: t.id, label: t.label, note: t.note, errors: r.errors, warnings: r.warnings,
          objects: r.objects.map((o) => ({ key: `${o.scene}:${o.object}`, how: o.how, locked: o.locked, what: diff(o.scene, o.before, o.after).slice(0, 4).map((c) => describe({ ...c, path: c.path }).replace(`${o.scene}/`, "")) })),
          stills: seconds.map((s) => pic(t.label, s)),
          clip: existsSync(join(root, takeClip(set, t.label))) ? takeClipPath(set, t.label) : null,
        };
      }),
    };
  });
}

/** An element of the catalogue as the Elements page shows it: where it is used, its canvas, why it has none. */
export interface ElementView extends Element {
  used: { scenes: string[]; briefs: string[] };
  canvas: { zoom: string; file: string }[];
  no_canvas?: string;
  /** The studio draws it today and a scene may name it: what the Visual elements page shows. */
  in_use: boolean;
  /** The owner's release of its look (#184): released, lapsed (the canvas or version changed) or not released. */
  release: { state: ReleaseState; why: string };
}
/** Where a canvas picture is published beside the page, by the element's version, as WebP (the pages together may hold 256 MiB),
 * and the render it is made from. */
export const canvasPath = (id: string, version: number, zoom: string) => `stills/canvas/${id}/v${version}/${zoom}.webp`;
const canvasRender = (root: string, id: string, zoom: string) => join(root, "renders", "elements", id, `${zoom}.png`);

/** A planned piece of the block style (docs/style.md) with its closest test picture beside the page. */
export interface BlockElementView extends BlockElement {
  pictures: { view: string; file: string }[];
}
export const blockPicture = (id: string, view: string) => `stills/blocks/${id.replace("block.", "")}-${view}.jpg`;
const blockSource = (root: string, id: string, view: string) => join(root, "docs", "style", "blocks", `${id.replace("block.", "")}-${view}.jpg`);
export const blockElementsOf = (root: string): BlockElementView[] =>
  PLANNED.map((e) => ({ ...e, pictures: e.views.slice(-1).filter((v) => existsSync(blockSource(root, e.id, v))).map((view) => ({ view, file: blockPicture(e.id, view) })) }));

/** The catalogue with the scenes and storyboards that name each element, and the canvas pictures drawn so far. */
export function elementsOf(root: string): ElementView[] {
  const canvases = readCanvases(root);
  const releases = readReleases(root);
  const read = (kind: string) => {
    const dir = join(root, "content", kind);
    return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => ({ id: f.replace(/\.json$/, ""), v: JSON.parse(readFileSync(join(dir, f), "utf8")) })) : [];
  };
  const scenes = read("scenes").map(({ id, v }) => ({ id, els: new Set((v.groups ?? []).map((g: Group) => g.element)) }));
  const briefs = read("briefs").map(({ id, v }) => ({ id, els: new Set((v.beats ?? []).flatMap((b: BriefBeat) => (b.cast ?? []).map((c) => c.element))) }));
  return ELEMENTS.map((e) => ({
    ...e,
    in_use: !NO_CANVAS[e.id],
    used: { scenes: scenes.filter((x) => x.els.has(e.id)).map((x) => x.id), briefs: briefs.filter((x) => x.els.has(e.id)).map((x) => x.id) },
    canvas: ZOOMS.filter((z) => existsSync(canvasRender(root, e.id, z.id))).map((z) => ({ zoom: z.id, file: canvasPath(e.id, e.version, z.id) })),
    ...(NO_CANVAS[e.id] ? { no_canvas: NO_CANVAS[e.id] } : {}),
    release: (({ state, why }) => ({ state, why }))(releaseState(e.id, canvases, releases)),
  }));
}

/** A sound of the catalogue as the Sounds page shows it (#323). */
export interface CatalogueSoundView extends Sound {
  licence_name?: string;
  licence_url?: string;
  /** The file the page's player plays, beside the page: an MP3 every phone plays, made from the catalogued file. */
  audio?: string;
  release: { state: SoundReleaseState; why: string };
}
/** Where a sound is published beside the page, by its version. */
export const soundAudioPath = (id: string, version: number) => `sounds/${id}/v${version}.mp3`;

export function soundsOf(root: string): CatalogueSoundView[] {
  const releases = readSoundReleases(root);
  return readSounds(root).map((s) => {
    const l = s.licence ? LICENCES[s.licence] : undefined;
    const path = catalogueFile(root, s);
    return {
      ...s,
      ...(l ? { licence_name: l.name, ...(l.url ? { licence_url: l.url } : {}) } : s.licence ? { licence_name: s.licence } : {}),
      ...(path && existsSync(path) ? { audio: soundAudioPath(s.id, s.version) } : {}),
      release: (({ state, why }) => ({ state, why }))(soundReleaseState(s, releases)),
    };
  });
}

const PAGE = join(dirname(fileURLToPath(import.meta.url)), "episode-page.html");

/** `pages OUT`: the page and its data, ready to publish with the artifact tools (docs/routines.md). */
export function writePages(root: string, args: string[]): number {
  const out = args.find((a) => !a.startsWith("--"));
  if (!out) {
    console.error("Usage: npm run pages -- OUT [--live=pages.json]   (a folder outside the repository, e.g. /tmp/episode-pages)");
    return 1;
  }
  const dir = resolve(out);
  const data = pagesData(new Project(root), new Date().toISOString());
  mkdirSync(join(dir, "data"), { recursive: true });
  const series = pagesSeries(root);
  const title = series.title ? `${series.title}: Episode pages` : "Episode pages";
  writeFileSync(join(dir, "index.html"), readFileSync(PAGE, "utf8").replace("<title>Episode pages</title>", () => `<title>${title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title>`));
  // The boards' stills: renders are not in git, so they are copied beside the page when they exist.
  let stills = 0;
  for (const e of data.episodes)
    for (const b of e.boards)
      for (const x of b.beats) {
        if (x.also_file && x.also) {
          mkdirSync(dirname(join(dir, x.also_file)), { recursive: true });
          copyFileSync(renderOf(root, x.also.scene, x.also.still), join(dir, x.also_file));
          stills++;
        }
        if (x.still_file && (x.scene ?? b.scene) && x.still !== undefined && existsSync(renderOf(root, (x.scene ?? b.scene)!, x.still))) {
          mkdirSync(dirname(join(dir, x.still_file)), { recursive: true });
          copyFileSync(renderOf(root, (x.scene ?? b.scene)!, x.still), join(dir, x.still_file));
          stills++;
        } else if (x.still_file) {
          mkdirSync(dirname(join(dir, x.still_file)), { recursive: true });
          copyFileSync(drawnOf(root, b.id, b.version, x.id)!, join(dir, x.still_file));
          stills++;
          const before = x.prev_still_file ? drawnOf(root, b.id, b.version - 1, x.id) : null;
          if (before) {
            mkdirSync(dirname(join(dir, x.prev_still_file!)), { recursive: true });
            copyFileSync(before, join(dir, x.prev_still_file!));
          }
          if (x.also_file && !x.also) {
            copyFileSync(drawnOf(root, b.id, b.version, `${x.id}-2`)!, join(dir, x.also_file));
            stills++;
          }
        }
      }
  // The takes' pictures (#302), drawn by `npm run studio -- take-stills SET`.
  for (const e of data.episodes)
    for (const b of e.boards)
      for (const ts of b.takes)
        for (const [label, list] of [["now", ts.now] as const, ...ts.takes.map((t) => [t.label, t.stills] as const)])
          list.forEach((file, i) => {
            if (!file) return;
            mkdirSync(dirname(join(dir, file)), { recursive: true });
            copyFileSync(join(root, takeStill(ts.set, label, ts.seconds[i]!)), join(dir, file));
            stills++;
          });
  for (const e of data.episodes)
    for (const b of e.boards)
      for (const ts of b.takes)
        for (const [label, file] of [["now", ts.now_clip] as const, ...ts.takes.map((t) => [t.label, t.clip] as const)])
          if (file) {
            mkdirSync(dirname(join(dir, file)), { recursive: true });
            copyFileSync(join(root, takeClip(ts.set, label)), join(dir, file));
          }
  const packs = packBoards(dir, data);
  const live = args.find((a) => a.startsWith("--live="))?.slice(7);
  if (live) console.log(`${keepPictures(data, JSON.parse(readFileSync(live, "utf8")) as PagesData)} storyboards keep the pictures of the live page`);
  writeFileSync(join(dir, "data", "pages.json"), JSON.stringify(data));
  if (stills) console.log(`${stills} storyboard stills → ${dir}/stills, those of ${packs} storyboards in one file each`);
  // The boards' sound (#328): the scene's mix per music take, rendered from the files and encoded by ffmpeg.
  const sounds = new Set<string>();
  for (const e of data.episodes)
    for (const b of e.boards) {
      if (!b.sound || args.includes("--no-sound")) continue;
      if (!canEncode()) {
        console.log("No sound on the pages: ffmpeg is not here.");
        b.sound.takes.forEach((t) => (t.file = null));
        continue;
      }
      const scene = loadScene(root, b.sound.scene);
      for (const t of b.sound.takes) {
        if (!t.file || sounds.has(t.file)) continue;
        const plan = planOf(root, b.sound.scene, scene, t.id);
        encodeAac(mixdown(renderStems(root, plan)), plan.rate, join(dir, t.file));
        sounds.add(t.file);
      }
    }
  if (args.includes("--no-sound")) for (const e of data.episodes) for (const b of e.boards) if (b.sound) b.sound.takes.forEach((t) => (t.file = null));
  if (sounds.size) console.log(`${sounds.size} sound mixes → ${dir}/sound`);
  // The element canvases (#183), drawn by `npm run elements -- canvas`.
  let canvases = 0;
  if (data.elements?.some((e) => e.canvas.length) && !canEncode()) {
    console.log("No element pictures on the pages: ffmpeg is not here.");
    for (const e of data.elements ?? []) e.canvas = [];
  }
  for (const e of data.elements ?? [])
    for (const c of e.canvas) {
      mkdirSync(dirname(join(dir, c.file)), { recursive: true });
      const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", canvasRender(root, e.id, c.zoom), "-c:v", "libwebp", "-quality", "70", join(dir, c.file)], { encoding: "utf8" });
      if (r.status !== 0) throw new Error(`${e.id}: ffmpeg could not make the page's picture: ${r.stderr.trim()}`);
      canvases++;
    }
  writeFileSync(join(dir, "data", "pages.json"), JSON.stringify(data));
  for (const e of data.blocks)
    for (const p of e.pictures) {
      mkdirSync(dirname(join(dir, p.file)), { recursive: true });
      copyFileSync(blockSource(root, e.id, p.view), join(dir, p.file));
    }
  if (canvases) console.log(`${canvases} element canvas pictures → ${dir}/stills/elements`);
  // The sounds (#323): each catalogued file as an MP3 beside the page, so the phone can play it.
  let catalogued = 0;
  for (const x of data.sounds) {
    if (!x.audio) continue;
    const src = catalogueFile(root, x)!;
    mkdirSync(dirname(join(dir, x.audio)), { recursive: true });
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-vn", "-c:a", "libmp3lame", "-b:a", "192k", join(dir, x.audio)], { encoding: "utf8" });
    if (r.status !== 0) {
      console.error(`${x.id}: ffmpeg could not make the page's copy: ${r.stderr.trim()}`);
      delete x.audio;
      continue;
    }
    catalogued++;
  }
  if (catalogued) {
    writeFileSync(join(dir, "data", "pages.json"), JSON.stringify(data));
    console.log(`${catalogued} catalogued sounds → ${dir}/sounds`);
  }
  console.log(`${data.episodes.length} episodes, ${Object.keys(data.facts).length} facts, ${Object.keys(data.events).length} events → ${dir}`);
  console.log(`Publish index.html, data/pages.json and the media to the "${title}" artifact${series.page ? `, ${series.page}` : ", a new one: then name it as \"pages\" in the series' data/series.json"} (docs/routines.md).`);
  return 0;
}
