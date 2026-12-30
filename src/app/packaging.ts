/**
 * Packaging (#335): what a viewer sees before and beside the film. Three title options and three thumbnails per episode
 * for the owner to pick from, and a public sources page that traces every sentence of the script to its passages.
 *
 *   content/episodes/ID.json   "packaging": { titles, thumbnails, picked?, sources_url? }
 *
 * A title and a thumbnail's words are claims like a script's sentences: each names the facts it rests on, or says that it
 * is a question or a label. The sources page quotes the free texts (the supporting words of each fact) and cites the
 * owner's books by page only, with the fact's claim as the channel's own paraphrase, never the book's words.
 * Formats are described in docs/features/film-and-packaging/formats.md.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CHROME_FLAGS, chromePath } from "../map/stills.ts";
import { sceneStills } from "../scene/command.ts";
import { copiedRun, type Fact, openRivals, Project, type Review, reviewState, type Script, scriptHash, sentences, type Source } from "../check/content.ts";
import type { Episode } from "../check/episodes.ts";

export interface TitleOption {
  id: string;
  text: string;
  facts?: string[];
  /** A title that claims nothing: a question, or a label such as the series name. */
  without_fact?: "question" | "label";
  why?: string;
}
export interface ThumbnailOption {
  id: string;
  /** The scene and second the picture is drawn from, in the film's look. */
  scene: string;
  at: number;
  light?: "day" | "evening" | "golden";
  /** What part of the still fills the thumbnail: its centre as fractions of the still (0 to 1), and how much closer. */
  focus?: [number, number];
  zoom?: number;
  /** The big words on the picture, and a smaller line under them. */
  words: string;
  line?: string;
  facts?: string[];
  without_fact?: "question" | "label";
  why?: string;
}
export interface Packaging {
  titles: TitleOption[];
  thumbnails: ThumbnailOption[];
  /** The owner's pick, recorded when he says it. */
  picked?: { title?: string; thumbnail?: string };
  /** Where the public sources page lives, once the owner has chosen a host. */
  sources_url?: string;
}

/** YouTube cuts titles at 100 characters, and search shows about 60 of them. */
export const TITLE_MAX = 100;
export const TITLE_SHOWN = 60;
/** Words on a thumbnail are read in a glance: about four at most. */
export const THUMB_WORDS = 4;
/** YouTube's recommended thumbnail size. */
export const THUMB_SIZE = { w: 1280, h: 720 };
/** A paraphrase of the owner's book that copies this many words in a row is a quotation, and refused. */
const COPY_RUN = 10;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** What is wrong with an episode's packaging, as texts for the check; [] when it has none. */
export function packagingProblems(p: Project, e: Episode): { level: "error" | "warning"; text: string }[] {
  const out: { level: "error" | "warning"; text: string }[] = [];
  const err = (text: string) => out.push({ level: "error", text });
  const warn = (text: string) => out.push({ level: "warning", text });
  const pk = e.packaging;
  if (pk === undefined) return out;
  if (!isObj(pk)) return [{ level: "error", text: '"packaging" must be an object: { titles, thumbnails }' }];
  const claims = (at: string, o: Record<string, unknown>) => {
    if (o.facts !== undefined && !strings(o.facts)) err(`${at}: "facts" must be a list of ids`);
    const facts = strings(o.facts) ? o.facts : [];
    if (!facts.length && o.without_fact !== "question" && o.without_fact !== "label") err(`${at} rests on nothing: name its "facts", or set "without_fact" to question or label`);
    for (const f of facts) {
      const fact = p.read<Fact>("facts", f);
      if (!fact) err(`${at} names "${f}", which is not a fact`);
      else if (openRivals(fact).length) warn(`${at} rests on the disputed fact "${f}": a title or a thumbnail cannot say that the sources disagree, so pick another`);
    }
  };
  const list = (key: "titles" | "thumbnails"): Record<string, unknown>[] => {
    const v = pk[key];
    if (!Array.isArray(v)) {
      err(`packaging needs "${key}": a list of three options`);
      return [];
    }
    if (v.length !== 3) warn(`packaging has ${v.length} ${key}; the owner picks from three`);
    const ids = new Set<string>();
    return v.filter((o, i) => {
      if (!isObj(o) || typeof o.id !== "string" || !o.id) {
        err(`packaging ${key}[${i}] needs an "id"`);
        return false;
      }
      if (ids.has(o.id)) err(`packaging ${key} "${o.id}" appears twice`);
      ids.add(o.id);
      return true;
    });
  };
  const titles = list("titles");
  for (const t of titles) {
    const at = `title "${t.id}"`;
    if (typeof t.text !== "string" || !t.text.trim()) err(`${at} needs "text"`);
    else if (t.text.length > TITLE_MAX) err(`${at} has ${t.text.length} characters; YouTube allows ${TITLE_MAX}`);
    else if (t.text.length > TITLE_SHOWN) warn(`${at} has ${t.text.length} characters; search shows about ${TITLE_SHOWN}`);
    claims(at, t);
  }
  const thumbs = list("thumbnails");
  for (const t of thumbs) {
    const at = `thumbnail "${t.id}"`;
    if (typeof t.scene !== "string" || !p.read("scenes", t.scene)) err(`${at} names the scene "${String(t.scene)}", which is not in content/scenes/`);
    if (typeof t.at !== "number" || !(t.at >= 0)) err(`${at} needs "at": the second of the scene it is drawn from`);
    if (t.light !== undefined && !["day", "evening", "golden"].includes(t.light as string)) err(`${at}: "light" is day, evening or golden`);
    if (t.focus !== undefined && !(Array.isArray(t.focus) && t.focus.length === 2 && t.focus.every((x) => typeof x === "number" && x >= 0 && x <= 1))) err(`${at}: "focus" is [x, y], each from 0 to 1`);
    if (t.zoom !== undefined && !(typeof t.zoom === "number" && t.zoom >= 1 && t.zoom <= 4)) err(`${at}: "zoom" is from 1 to 4`);
    if (typeof t.words !== "string" || !t.words.trim()) err(`${at} needs "words": what the picture says in big letters`);
    else if (t.words.trim().split(/\s+/).length > THUMB_WORDS) warn(`${at} has more than ${THUMB_WORDS} words; a thumbnail is read in a glance`);
    claims(at, t);
  }
  if (pk.picked !== undefined) {
    if (!isObj(pk.picked)) err('"picked" must be { "title": ID, "thumbnail": ID }');
    else {
      if (pk.picked.title !== undefined && !titles.some((t) => t.id === pk.picked!.title)) err(`picked names the title "${String(pk.picked.title)}", which is not an option`);
      if (pk.picked.thumbnail !== undefined && !thumbs.some((t) => t.id === pk.picked!.thumbnail)) err(`picked names the thumbnail "${String(pk.picked.thumbnail)}", which is not an option`);
    }
  }
  if (pk.sources_url !== undefined && !(typeof pk.sources_url === "string" && /^https:\/\/\S+$/.test(pk.sources_url))) err('"sources_url" must be an https address');
  return out;
}

// ── The public sources page ──────────────────────────────────────────────────────────────────────────────────────

export interface Citation {
  /** "Polybios 3.43, übersetzt von Evelyn S. Shuckburgh" or "Adrian Goldsworthy, The Punic Wars (2000), S. 162". */
  cite: string;
  free: boolean;
  url?: string;
  /** Free texts: the supporting words, as quoted. Never set for the owner's books. */
  quote?: string[];
}
export interface SourcedFact {
  id: string;
  /** The channel's own summary of the fact (English, as the facts are kept). */
  claim: string;
  citations: Citation[];
  disputed: boolean;
}
export interface SourcedBeat {
  id: string;
  sentences: { text: string; verdict?: string }[];
  /** guess, question, transition or label: a beat that claims nothing a source says. */
  without_fact?: string;
  says_disputed: boolean;
  facts: SourcedFact[];
}
export interface SourcesData {
  episode: string;
  number: number;
  title: string;
  script: string;
  beats: SourcedBeat[];
  /** Why the page is still a draft; [] when every fact is verified and the fact-checker found every sentence supported. */
  draft: string[];
  /** Paraphrases of the owner's books left out because they copy the book's words. */
  withheld: string[];
}

/** How a document is named on the page, from its meta.json (free) or library/private.json (the owner's books). */
function cite(p: Project, src: Source): Citation {
  const dir = p.documentDir(src.document);
  const place = p.documentPlace(src.document);
  if (place === "free" && dir) {
    const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as { author?: string; translator?: string; language?: string; url?: string };
    const author = GERMAN_NAMES[meta.author ?? ""] ?? meta.author ?? src.document;
    const translated = meta.translator && meta.translator !== "none" && meta.language !== "la" && meta.language !== "grc";
    const how = translated ? `, übersetzt von ${meta.translator}` : meta.language ? ` (${LANGUAGES[meta.language] ?? meta.language})` : "";
    return { cite: `${author} ${src.passage}${how}`, free: true, url: meta.url };
  }
  const book = p.privateDocuments()[src.document];
  const page = /^p(\d+)$/.exec(src.passage);
  const where = page ? `S. ${page[1]}` : src.passage;
  return { cite: book ? `${book.author}, ${book.title}${book.year ? ` (${book.year})` : ""}, ${where}` : `${src.document}, ${where}`, free: false };
}
const GERMAN_NAMES: Record<string, string> = { Polybius: "Polybios", Livy: "Livius", Appian: "Appian", Strabo: "Strabon" };
const LANGUAGES: Record<string, string> = { la: "lateinischer Text", grc: "griechischer Text", en: "englisch", de: "deutsch" };

/**
 * Everything the sources page shows for one episode's script. The owner's books are cited by page; a fact resting on one
 * shows its claim as the paraphrase, unless the claim copies ten or more words of the page where the library is visible.
 */
export function sourcesData(p: Project, id: string): SourcesData {
  const e = p.read<Episode>("episodes", id);
  if (!e) throw new Error(`There is no episode called "${id}".`);
  if (!e.script) throw new Error(`Episode "${id}" has no script yet: there are no sentences to trace.`);
  const s = p.read<Script>("scripts", e.script);
  if (!s) throw new Error(`The script "${e.script}" is missing.`);
  const review = p.read<Review>("reviews", e.script);
  const current = review && review.hash === scriptHash(p, s) ? review : undefined;
  const draft: string[] = [];
  const withheld: string[] = [];
  if (!review) draft.push("the fact-checker has not read the script");
  else if (!current && reviewState(p, e.script) === "lapsed") draft.push("the script changed since the fact-checker read it");
  const unverified = new Set<string>();
  const beats = s.beats.map((b): SourcedBeat => {
    const facts = (b.facts ?? []).map((fid): SourcedFact => {
      const f = p.read<Fact>("facts", fid);
      if (!f) throw new Error(`The script names "${fid}", which is not a fact.`);
      if (!p.isVerified(fid) && !p.notJudgedHere(fid)) unverified.add(fid);
      let claim = f.claim;
      const citations = (f.sources ?? []).map((ref) => {
        const src = p.read<Source>("sources", ref.source);
        if (!src) return { cite: ref.source, free: false };
        const c = cite(p, src);
        if (c.free && ref.words) c.quote = [ref.words];
        if (!c.free) {
          const text = p.passageText(ref.source);
          if (text && copiedRun(claim, text, COPY_RUN)) {
            withheld.push(fid);
            claim = "";
          }
        }
        return c;
      });
      // Several words from the same free passage are one citation with several quotes.
      const merged: Citation[] = [];
      for (const c of citations) {
        const same = merged.find((m) => m.cite === c.cite);
        if (same && c.quote) same.quote = [...(same.quote ?? []), ...c.quote];
        else if (!same) merged.push(c);
      }
      return { id: fid, claim, citations: merged, disputed: openRivals(f).length > 0 };
    });
    const verdicts = current?.sentences.filter((x) => x.beat === b.id) ?? [];
    return {
      id: b.id,
      sentences: sentences(b.text).map((text, i) => ({ text, verdict: verdicts.find((v) => v.n === i + 1)?.verdict })),
      without_fact: b.without_fact,
      says_disputed: !!b.says_disputed,
      facts,
    };
  });
  if (unverified.size) draft.push(`${unverified.size} facts are not verified yet`);
  const doubted = beats.flatMap((b) => b.sentences).filter((x) => x.verdict && x.verdict !== "supported").length;
  if (doubted) draft.push(`the fact-checker found ${doubted} sentences not fully supported`);
  if (p.unseen(s.beats.flatMap((b) => (b.facts ?? []).flatMap((f) => (p.read<Fact>("facts", f)?.sources ?? []).map((x) => x.source)))).length)
    draft.push("the owner's books are not visible here, so paraphrases were not compared with their pages (set HANNIBAL_LIBRARY)");
  return { episode: id, number: e.number, title: e.title, script: e.script, beats, draft, withheld: [...new Set(withheld)] };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const WITHOUT: Record<string, [string, string]> = {
  guess: ["Vermutung", "Hier sagt keine Quelle etwas. Das ist unsere Deutung, und so ist es im Video auch gesagt."],
  question: ["Frage", "Eine Frage an die Zuschauer, keine Behauptung."],
  transition: ["Überleitung", "Verbindet zwei Teile, ohne etwas zu behaupten."],
  label: ["Titel", "Ein Titel oder eine Beschriftung, keine Behauptung."],
};

/** The public page, in German: one section per beat, its sentences, then its sources. Self-contained HTML, no scripts. */
export function sourcesPage(d: SourcesData): string {
  const beat = (b: SourcedBeat) => {
    const said = b.sentences.map((x) => `<p class="satz">${esc(x.text)}</p>`).join("");
    let how: string;
    if (b.without_fact) {
      const [label, text] = WITHOUT[b.without_fact] ?? [b.without_fact, ""];
      how = `<div class="mark ${b.without_fact === "guess" ? "vermutung" : "ohne"}"><b>${esc(label)}.</b> ${esc(text)}</div>`;
    } else {
      how = b.facts
        .map((f) => {
          const cites = f.citations
            .map((c) => {
              const name = c.url ? `<a href="${esc(c.url)}">${esc(c.cite)}</a>` : esc(c.cite);
              const quotes = (c.quote ?? []).map((q) => `<blockquote>„${esc(q)}“</blockquote>`).join("");
              return `<li>${name}${c.free ? "" : ' <span class="buch">Buch, sinngemäß</span>'}${quotes}</li>`;
            })
            .join("");
          const claim = f.claim ? `<p class="claim">${esc(f.claim)}</p>` : "";
          return `<div class="fakt${f.disputed ? " strittig" : ""}">${f.disputed ? '<span class="tag">Quellen widersprechen sich</span>' : ""}${claim}<ul>${cites}</ul></div>`;
        })
        .join("");
    }
    return `<section id="${esc(b.id)}">${said}${b.says_disputed ? '<div class="mark strittig">Hier sagen die Quellen Verschiedenes, und das Video sagt es.</div>' : ""}${how}</section>`;
  };
  const draft = d.draft.length ? `<div class="entwurf"><b>ENTWURF, nicht veröffentlichen.</b> ${esc(d.draft.join("; "))}.</div>` : "";
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Quellen: Folge ${d.number}, ${esc(d.title)}</title>
<style>
body{font:17px/1.55 Georgia,serif;margin:0;background:#f4efe3;color:#2b2418}
main{max-width:46rem;margin:0 auto;padding:1.5rem 1rem 4rem}
h1{font-size:1.6rem;margin:.2rem 0 .4rem}
.intro{color:#5a4d36}
section{border-top:1px solid #d8ccb0;padding:1rem 0}
.satz{margin:.2rem 0;font-size:1.05rem}
.fakt{margin:.6rem 0 .2rem 1rem;padding-left:.8rem;border-left:3px solid #b99a52}
.fakt.strittig{border-left-color:#a4552f}
.claim{margin:.2rem 0;color:#5a4d36;font-size:.92rem;font-style:italic}
ul{margin:.2rem 0;padding-left:1.1rem;font-size:.92rem}
blockquote{margin:.2rem 0 .4rem;color:#3c3324;font-size:.9rem}
.buch,.tag{font-size:.75rem;background:#e6dcc4;border-radius:3px;padding:0 .3rem;color:#5a4d36}
.tag{background:#efd2bf;color:#7a3519}
.mark{margin:.6rem 0 .2rem 1rem;font-size:.92rem;padding:.3rem .6rem;border-radius:4px;background:#e9e2d0}
.mark.vermutung{background:#f3dfb0}
.mark.strittig{background:#efd2bf}
.entwurf{background:#7a3519;color:#fff;padding:.6rem .8rem;border-radius:4px;margin:1rem 0}
a{color:#6b4c12}
</style></head><body><main>
${draft}
<h1>Folge ${d.number}: ${esc(d.title)}</h1>
<p class="intro">Jeder Satz dieser Folge, so wie er gesprochen wird, und woher er stammt. Antike Texte, die frei sind, zitieren wir in der Übersetzung, aus der wir gearbeitet haben. Moderne Bücher nennen wir mit Seite und geben ihren Inhalt mit eigenen Worten wieder. Wo keine Quelle etwas sagt, steht es als Vermutung da.</p>
${d.beats.map(beat).join("\n")}
</main></body></html>
`;
}

/** The line the description draft (#327) carries, so every video links its sources page. */
export function sourcesLine(e: Episode): string | undefined {
  const url = (e.packaging as Packaging | undefined)?.sources_url;
  return url ? `Quellen zu jedem Satz dieser Folge: ${url}` : undefined;
}

// ── The options sheet and the thumbnails ─────────────────────────────────────────────────────────────────────────

/** Where in OUT a thumbnail is drawn. */
export const thumbFile = (id: string) => `thumbnails/${id}.png`;

/**
 * The HTML a thumbnail is drawn from in headless Chrome: the scene's still, cropped to its focus and zoom, with the
 * words in Cinzel, gold on a dark edge (the style guide's names). `still` and `font` are file URLs.
 */
export function thumbnailHtml(t: ThumbnailOption, still: string, font: string): string {
  const zoom = t.zoom ?? 1;
  const [fx, fy] = t.focus ?? [0.5, 0.5];
  // Keep the cropped picture inside the frame: the focus moves toward the middle when it would show an edge.
  const half = 0.5 / zoom;
  const cx = Math.min(1 - half, Math.max(half, fx));
  const cy = Math.min(1 - half, Math.max(half, fy));
  const { w, h } = THUMB_SIZE;
  // The big words on one line where they fit: Cinzel's black capitals run about 0.7 of their size wide.
  const size = Math.round(Math.max(72, Math.min(118, (w - 112) / (0.7 * t.words.trim().length))));
  const left = -(cx * w * zoom - w / 2);
  const top = -(cy * h * zoom - h / 2);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Cinzel;src:url("${font}");font-weight:400 900}
html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#000}
img{position:absolute;left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;width:${w * zoom}px;height:${h * zoom}px}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,14,6,0) 40%,rgba(20,14,6,.72) 100%)}
.words{position:absolute;left:56px;right:56px;bottom:${t.line ? 96 : 56}px;font:900 ${size}px/1 Cinzel;color:#f0c95e;letter-spacing:2px;
  -webkit-text-stroke:3px #2a1d08;paint-order:stroke fill;text-shadow:0 6px 18px rgba(0,0,0,.6)}
.line{position:absolute;left:60px;bottom:46px;font:700 40px/1 Cinzel;color:#f6ecd0;letter-spacing:3px;text-shadow:0 3px 10px rgba(0,0,0,.8)}
</style></head><body><img src="${still}"><div class="shade"></div><div class="words">${esc(t.words.toUpperCase())}</div>${t.line ? `<div class="line">${esc(t.line.toUpperCase())}</div>` : ""}</body></html>`;
}

/** The sheet the owner picks from: three titles as YouTube would cut them, three thumbnails big and small, with why and facts. */
export function optionsPage(e: Episode, id: string, claimOf: (fact: string) => string): string {
  const pk = e.packaging as Packaging;
  const facts = (o: { facts?: string[]; without_fact?: string }) =>
    o.facts?.length ? `<ul class="facts">${o.facts.map((f) => `<li><code>${esc(f)}</code> ${esc(claimOf(f))}</li>`).join("")}</ul>` : `<p class="facts">${esc(o.without_fact ?? "")}: claims nothing</p>`;
  const picked = pk.picked ?? {};
  const titles = pk.titles
    .map((t) => {
      const cut = t.text.length > TITLE_SHOWN ? `${esc(t.text.slice(0, TITLE_SHOWN - 1))}…` : esc(t.text);
      return `<div class="opt${picked.title === t.id ? " picked" : ""}"><span class="id">${esc(t.id.toUpperCase())}</span><h3>${esc(t.text)}</h3><p class="cut">In search: ${cut}</p>${t.why ? `<p>${esc(t.why)}</p>` : ""}${facts(t)}</div>`;
    })
    .join("");
  const thumbs = pk.thumbnails
    .map(
      (t) =>
        `<div class="opt${picked.thumbnail === t.id ? " picked" : ""}"><span class="id">${esc(t.id.toUpperCase())}</span><img class="big" src="${thumbFile(t.id)}" alt=""><img class="small" src="${thumbFile(t.id)}" alt=""><p class="from">${esc(t.scene)} at ${t.at} s${t.light ? `, ${t.light} light` : ""}</p>${t.why ? `<p>${esc(t.why)}</p>` : ""}${facts(t)}</div>`,
    )
    .join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Episode ${e.number}: titles and thumbnails</title><style>
body{font:15px/1.45 system-ui,sans-serif;margin:0;background:#1d1a15;color:#eee4cf}
main{max-width:70rem;margin:0 auto;padding:1rem}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(20rem,1fr));gap:1rem}
.opt{background:#2a251d;border-radius:8px;padding:1rem;position:relative}
.opt.picked{outline:3px solid #f0c95e}
.id{position:absolute;top:.6rem;right:.8rem;font-weight:700;color:#f0c95e;font-size:1.3rem}
h3{margin:.2rem 2rem .4rem 0}
.cut{color:#b9ad92;font-size:.85rem}
img.big{width:100%;border-radius:6px;display:block}
img.small{width:168px;border-radius:4px;margin-top:.5rem}
.from,.facts{color:#b9ad92;font-size:.82rem}
code{color:#f0c95e}
</style></head><body><main>
<h1>Episode ${e.number}: ${esc(e.title)}. Titles and thumbnails</h1>
<p>Pick one title and one thumbnail (for example "title B, thumbnail A"). Every claim in them rests on the facts listed, like a sentence of the script. The small picture is about the size YouTube shows on a phone.</p>
<h2>Titles</h2><div class="row">${titles}</div>
<h2>Thumbnails</h2><div class="row">${thumbs}</div>
<h2>Sources page</h2><p><a href="quellen/index.html" style="color:#f0c95e">The public sources page</a> (German): every sentence with its passages. It says ENTWURF while anything behind it is unverified.</p>
<p class="from">Episode file: content/episodes/${esc(id)}.json</p>
</main></body></html>
`;
}

const FONT = join(import.meta.dirname, "..", "web", "fonts", "Cinzel.ttf");

// ── The command ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * `package EPISODE OUT [--no-thumbnails]`: writes into OUT the options sheet (`index.html`), the three thumbnails
 * (`thumbnails/ID.png`, from the scene's still in the film's look), the public sources page (`quellen/index.html`)
 * and the line for the description draft (`beschreibung-quellen.txt`). Refused while the packaging fails the check.
 */
export async function packageCommand(root: string, args: string[]): Promise<number> {
  const noThumbs = args.includes("--no-thumbnails");
  const [id, outArg] = args.filter((a) => !a.startsWith("--"));
  if (!id || !outArg) {
    console.error("Usage: package EPISODE OUT [--no-thumbnails]");
    return 1;
  }
  const p = new Project(root);
  const e = p.read<Episode>("episodes", id);
  if (!e) {
    console.error(`There is no episode called "${id}".`);
    return 1;
  }
  const out = resolve(outArg);
  mkdirSync(out, { recursive: true });
  const problems = packagingProblems(p, e);
  for (const x of problems) console.log(`${x.level}: ${x.text}`);
  if (problems.some((x) => x.level === "error")) return 1;

  // The sources page: written even without packaging, since every episode with a script has one.
  const data = sourcesData(p, id);
  mkdirSync(join(out, "quellen"), { recursive: true });
  writeFileSync(join(out, "quellen", "index.html"), sourcesPage(data));
  console.log(`quellen/index.html: ${data.beats.length} beats${data.draft.length ? `, DRAFT: ${data.draft.join("; ")}` : ", ready to publish"}`);
  if (data.withheld.length) console.log(`  paraphrases left out because they copy the book's words: ${data.withheld.join(", ")}. Rewrite their claims.`);
  const line = sourcesLine(e);
  writeFileSync(join(out, "beschreibung-quellen.txt"), `${line ?? "Quellen zu jedem Satz dieser Folge: (Adresse folgt, sobald der Ort gewählt ist)"}\n`);

  const pk = e.packaging as Packaging | undefined;
  if (!pk) {
    console.log("no packaging in the episode file: no titles or thumbnails to show");
    return 0;
  }
  writeFileSync(join(out, "index.html"), optionsPage(e, id, (f) => p.read<Fact>("facts", f)?.claim ?? "(missing)"));
  console.log(`index.html: ${pk.titles.length} titles, ${pk.thumbnails.length} thumbnails`);
  if (noThumbs) return 0;
  const stills = join(out, "stills");
  mkdirSync(join(out, "thumbnails"), { recursive: true });
  for (const t of pk.thumbnails) {
    // Drawn as large as the zoom needs, so the crop stays sharp; the layout is the same at any size (720 units).
    const k = Math.min(2, Math.ceil(t.zoom ?? 1));
    const [written] = await sceneStills(root, t.scene, [t.at], { w: THUMB_SIZE.w * k, h: THUMB_SIZE.h * k }, join(stills, t.id), t.light);
    if (!written) throw new Error(`no still of ${t.scene} at ${t.at} s`);
    const still = join(stills, t.id, written.split(" ")[0]!);
    const page = join(stills, t.id, "thumbnail.html");
    writeFileSync(page, thumbnailHtml(t, pathToFileURL(still).href, pathToFileURL(FONT).href));
    const profile = mkdtempSync(join(tmpdir(), "studio-thumb-"));
    const file = join(out, thumbFile(t.id));
    const r = spawnSync(chromePath(), [...CHROME_FLAGS, `--user-data-dir=${profile}`, "--allow-file-access-from-files", "--virtual-time-budget=5000", `--window-size=${THUMB_SIZE.w},${THUMB_SIZE.h}`, `--screenshot=${file}`, pathToFileURL(page).href], { stdio: "ignore", timeout: 120000 });
    rmSync(profile, { recursive: true, force: true });
    if (r.status !== 0 || !existsSync(file)) throw new Error(`Chrome did not draw thumbnail ${t.id}`);
    console.log(`${thumbFile(t.id)} from ${t.scene} at ${t.at} s`);
  }
  return 0;
}
