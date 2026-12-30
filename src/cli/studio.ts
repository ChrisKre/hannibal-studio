/**
 * The studio's command line.
 *
 *   node src/cli/studio.ts check [FILE…]   the evidence rules, for everything or the given files
 *   node src/cli/studio.ts status          current step, open questions, what is not yet checked
 *   node src/cli/studio.ts sign FACT       the owner marks a fact as checked (needs a terminal)
 */
import { REPO, ROOT, seriesIn } from "./series.ts";
import { soundCommand } from "../sound/command.ts";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { beatSources, checkFact, checkProject, copiedFromPrivate, type Fact, type Issue, privateLibrary, Project, type Review, reviewState, type Script, scriptHash, sentences, type Source, VERDICTS } from "../check/content.ts";
import { blueprintsOf } from "../check/docs.ts";
import { missingIssue, type PullRequest } from "../check/names-issue.ts";
import { type ChangedFile, classify, type ReadFile } from "../check/size.ts";
import { rebuild } from "../library/fetch.ts";
import { map } from "../map/command.ts";
import { lightArg, needsThree, scene, sceneSite } from "../scene/command.ts";
import { preview } from "../scene/preview.ts";
import { studioCommand } from "../studio/cli.ts";
import { coverage, nextToRead, readQueue } from "../check/reading.ts";
import { type Entity, type Event, eventCopiedFromPrivate, eventHash, eventNotJudgedHere, eventSources, eventVerdictOf } from "../check/context.ts";
import { find, timeline, uses } from "../check/query.ts";
import { type Episode, episodeNeeds } from "../check/episodes.ts";
import { PAGE_URL, pagesSeries, writePages } from "../app/pages.ts";
import { packageCommand } from "../app/packaging.ts";
import { storyboardCommand } from "../scene/feedback.ts";
import { seriesCommand } from "../app/series.ts";
import { elementsCommand } from "../scene/elements.ts";
import { drawCanvases } from "../scene/canvas.ts";
import { releaseCommand } from "../scene/release.ts";
import { soundsCommand } from "../sound/catalogue.ts";
import { placeCommand } from "../scene/placement.ts";
import { voice } from "../voice/command.ts";
import { planText, proposals } from "../check/proposals.ts";
import { episodeEventFacts, factsWithoutEvent, readUnlinked, staleness, staleText } from "../check/outline.ts";
import { openSeriesComments, readSeriesPlan, SERIES_PLAN, type SeriesPlan } from "../check/series.ts";
import { readBeatSheet, storyState, type BeatSheet } from "../check/beatsheet.ts";


function report(issues: Issue[]): number {
  for (const i of issues) console.log(`${i.level === "error" ? "error  " : "warning"} ${i.where}: ${i.text}`);
  const errors = issues.filter((i) => i.level === "error").length;
  const warnings = issues.length - errors;
  console.log(errors || warnings ? `${errors} errors, ${warnings} warnings` : "All content passes.");
  return errors ? 1 : 0;
}

/** A section of a markdown file, from its heading to the next of the same depth. */
function section(file: string, heading: string): string | undefined {
  if (!existsSync(file)) return undefined;
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) return undefined;
  const depth = heading.match(/^#+/)![0].length;
  const end = lines.findIndex((l, i) => i > start && new RegExp(`^#{1,${depth}} `).test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n").trim();
}

function status(): number {
  const lib = privateLibrary();
  console.log(lib && existsSync(lib) ? `Private library: found, ${lib}` : `Private library: missing${lib ? `, HANNIBAL_LIBRARY names ${lib}` : " (HANNIBAL_LIBRARY is not set)"}. What rests on the owner's books is not judged here`);
  // The way in: what an agent of this series reads first.
  const own = join(ROOT, "data", "series.json");
  const id = existsSync(own) ? (JSON.parse(readFileSync(own, "utf8")) as { id: string }).id : undefined;
  if (id) console.log(`Series: ${id}. Start page: series/${id}/README.md. Told after: ${blueprintsOf(REPO, id).map((b) => b.page).join(", ") || "(its start page names no blueprint)"}`);
  const plan = join(ROOT, "docs", "plan.md");
  const step = existsSync(plan) ? readFileSync(plan, "utf8").match(/^\*\*Current step:\*\*\s*(.+)$/m)?.[1] : undefined;
  console.log(`Current step: ${step ?? "(docs/plan.md names none)"}`);
  const open = section(join(ROOT, "docs", "handover.md"), "## Open questions");
  console.log(`\nOpen questions:\n${open ?? "(none listed in docs/handover.md)"}`);
  const p = new Project(ROOT);
  const facts = p.ids("facts");
  // Each fact once, by the furthest it has come: verified, or the verifier's doubt, or its own status.
  const by = new Map<string, string[]>();
  for (const id of facts) {
    const f = p.read<Fact>("facts", id)!;
    const v = p.verdictOf(id)?.verdict;
    const s = v === "supported" ? "verified" : v ? `compared, verifier says ${v}` : p.notJudgedHere(id) ? "judged by the verifier, not judged here (library missing)" : f.status === "compared" ? "compared, not yet verified" : String(f.status);
    by.set(s, [...(by.get(s) ?? []), id]);
  }
  const checked = facts.filter((id) => p.isChecked(id)).length;
  console.log(`\nFacts: ${facts.length}, verified: ${by.get("verified")?.length ?? 0}, checked by the owner: ${checked}`);
  for (const [s, ids] of by) if (s !== "verified") console.log(`  ${s}: ${ids.length}${ids.length <= 12 ? ` (${ids.join(", ")})` : ""}`);
  const events = p.ids("events");
  if (events.length) {
    const judged = events.filter((id) => eventVerdictOf(p, id)?.verdict === "supported").length;
    const told = events.filter((id) => (p.read<Event>("events", id)!.facts ?? []).some((f) => p.isVerified(f))).length;
    const unseen = events.filter((id) => eventNotJudgedHere(p, id)).length;
    console.log(`\nEvents: ${events.length}, told by a verified fact: ${told}, place and time verified: ${judged}${unseen ? `, not judged here (library missing): ${unseen}` : ""}; entities: ${p.ids("entities").length}`);
  }
  try {
    const without = factsWithoutEvent(p);
    if (without.length) {
      const u = readUnlinked(ROOT);
      const backfill = without.filter((f) => (u.backfill ?? []).includes(f));
      const outside = without.filter((f) => Object.hasOwn(u.outside ?? {}, f));
      const fresh = without.filter((f) => !backfill.includes(f) && !outside.includes(f));
      console.log(`Facts without an event: ${without.length} (to backfill: ${backfill.length}; fit none, with a reason: ${outside.length}; new: ${fresh.length}${fresh.length ? `: ${fresh.join(", ")}` : ""})`);
    }
  } catch {
    console.log("Facts without an event: content/unlinked.json cannot be read. Run: npm run check");
  }
  const scripts = p.ids("scripts");
  if (scripts.length) {
    console.log(`\nScripts:`);
    for (const id of scripts) {
      const r = p.read<Review>("reviews", id);
      const state = reviewState(p, id);
      const n = (v: string) => r!.sentences.filter((x) => x.verdict === v).length;
      console.log(`  ${id}: ${state === "none" ? "not reviewed by the fact-checker" : state === "lapsed" ? "review has lapsed" : state === "unseen" ? "reviewed, not judged here (library missing)" : `reviewed, ${n("supported")} sentences supported, ${n("partly")} partly, ${n("unsupported")} unsupported`}`);
    }
  }
  const episodes = p.ids("episodes");
  if (episodes.length) {
    let plan: SeriesPlan | undefined;
    try {
      plan = readSeriesPlan(p);
    } catch {
      console.log(`\nThe series plan (${SERIES_PLAN}) cannot be read. Run: npm run check`);
    }
    const comments = openSeriesComments(plan);
    const sheetOf = (id: string): BeatSheet | undefined => {
      try {
        return readBeatSheet(p, id);
      } catch {
        return undefined;
      }
    };
    // What waits for the owner's yes, from the files alone (docs/workflow.md): the story, the storyboard, the release.
    const waiting: string[] = [];
    for (const id of episodes) {
      const e = p.read<Episode>("episodes", id)!;
      const n = `Episode ${e.number} (${e.title})`;
      const sheet = sheetOf(id);
      const state = storyState(sheet, e.script);
      if (state === "waiting" || state === "changed") waiting.push(`${n}: the story, ${e.script ? `script ${e.script} with ` : ""}beat sheet version ${sheet!.version}`);
      const brief = typeof e.brief === "string" ? p.read<{ version?: number; approved?: { version: number } | null }>("briefs", e.brief) : undefined;
      if (brief && brief.approved?.version !== brief.version) waiting.push(`${n}: the storyboard, version ${brief.version ?? "?"} (Episode pages, Storyboard tab)`);
      const { next, needs } = episodeNeeds(p, e);
      if ((next === "locked" || next === "published") && !needs.length) waiting.push(`${n}: ${next === "locked" ? "the release check, then locked" : "the release"}`);
    }
    console.log(`\nWaiting for your yes (docs/workflow.md):\n${waiting.length ? waiting.map((w) => `  ${w}`).join("\n") : "  nothing"}`);
    console.log(`\nEpisodes:`);
    for (const id of episodes.sort((a, b) => (p.read<Episode>("episodes", a)!.number ?? 0) - (p.read<Episode>("episodes", b)!.number ?? 0))) {
      const e = p.read<Episode>("episodes", id)!;
      const { next, needs } = episodeNeeds(p, e);
      const what = !next ? "" : needs.length ? `; for ${next} it needs ${needs.join("; ")}` : next === "review" ? "; ready for review" : `; ready for ${next}, which the owner approves`;
      console.log(`  ${String(e.number).padStart(2)} ${id} (${e.title}): ${e.status}${what}`);
      const open = comments.get(id) ?? 0;
      console.log(`       series plan: ${plan?.episodes?.[id]?.blocks?.length ? "yes" : "none"}${open ? `; ${open} series comment${open === 1 ? "" : "s"} of the owner open` : ""}`);
      const sheet = sheetOf(id);
      const state = storyState(sheet, e.script);
      if (sheet) console.log(`       story: beat sheet version ${sheet.version}, ${state === "approved" ? "approved" : state === "changed" ? `changed since you said yes to version ${sheet.approved!.version}` : state === "planned" ? "no script yet" : `its script ${e.script} waits for the owner's yes`}`);
      for (const st of staleness(p, e)) console.log(`       stale: ${staleText(st)}`);
    }
  }
  const missing = p.ids("sources").filter((id) => p.passageText(id) === undefined);
  if (missing.length) console.log(`Sources without their text: ${missing.join(", ")}`);
  const errors = checkProject(ROOT).filter((i) => i.level === "error").length;
  if (errors) console.log(`\n${errors} errors in content. Run: npm run check`);
  // Contradictions wait for the owner as GitHub issues. Without git or gh, say nothing rather than fail.
  if (existsSync(join(ROOT, ".git"))) {
    const r = spawnSync("gh", ["issue", "list", "--label", "contradiction", "--state", "open", "--json", "number,title", "--jq", '.[] | "  #\\(.number) \\(.title)"'], { cwd: ROOT, encoding: "utf8", timeout: 8000 });
    if (r.status === 0) console.log(`\nContradictions waiting for the owner:\n${r.stdout.trim() || "  none"}`);
  }
  return 0;
}

/**
 * `packet FACT…|--unverified`: what the fact-verifier gets, as JSON. Each fact's claim and hook, and the full text of
 * its passages, but not the words the researcher quoted, so the verifier must find the support itself.
 */
function packet(args: string[]): number {
  const p = new Project(ROOT);
  const unverified = args.includes("--unverified");
  const named = args.filter((a) => !a.startsWith("--"));
  for (const id of named) if (!p.read<Fact>("facts", id) && !p.read<Event>("events", id)) return fail(`There is no fact or event called "${id}".`);
  const wanted = unverified ? p.ids("facts").filter((id) => p.read<Fact>("facts", id)!.status === "compared" && !p.verdictOf(id)) : named.filter((id) => p.read<Fact>("facts", id));
  const ids = wanted.filter((id) => !p.factUnseen(id));
  // An event's place and time are judged when every fact it names has its passages here.
  const eventIds = unverified ? p.ids("events").filter((id) => !eventVerdictOf(p, id) && eventHash(p, p.read<Event>("events", id)!)) : named.filter((id) => !p.read<Fact>("facts", id));
  const left = wanted.length - ids.length;
  if (left) {
    const missing = `The private library is missing (HANNIBAL_LIBRARY): ${left} of ${wanted.length} facts rest on the owner's books and cannot be packed here.`;
    if (!unverified || !(ids.length || eventIds.length)) return fail(missing);
    console.error(missing);
  }
  const passages: Record<string, { document: string; passage: string; language: string; access: "free" | "private"; text: string }> = {};
  const addPassage = (s: string) => {
    const src = p.read<Source>("sources", s)!;
    const meta = JSON.parse(readFileSync(join(p.documentDir(src.document)!, "meta.json"), "utf8")) as { language?: string };
    // "private": a book under copyright. The verifier may name its page, never quote it, because verdicts are in git.
    passages[s] ??= { document: src.document, passage: src.passage, language: meta.language ?? "?", access: p.documentPlace(src.document) === "free" ? "free" : "private", text: p.passageText(s)! };
  };
  const facts = [];
  for (const id of ids) {
    const f = p.read<Fact>("facts", id)!;
    const hash = p.verdictHash(f, id);
    if (!hash || f.status !== "compared") return fail(`${id} is not compared, so there is nothing to verify yet.`);
    const sources = [...new Set((f.sources ?? []).map((s) => s.source))];
    for (const s of sources) addPassage(s);
    facts.push({ fact: id, hash, claim: f.claim, hook: f.hook ?? null, kind: f.kind, passages: sources });
  }
  // For an event: what happened, where and when, as stated, reckoned or guessed, and the passages behind each. Not the facts' claims.
  const events = [];
  for (const id of eventIds) {
    const e = p.read<Event>("events", id)!;
    const hash = eventHash(p, e);
    if (!hash) return fail(`${id}: a fact it names is missing, or one of their passages has no text: there is nothing to judge against.`);
    const sourcesOf = (fids: string[] | undefined) => [...new Set((fids ?? []).flatMap((fid) => (p.read<Fact>("facts", fid)?.sources ?? []).map((s) => s.source)))];
    const named = (eid: string) => {
      const en = p.read<Entity>("entities", eid);
      return en ? { name: en.name, called: en.names ?? {} } : { name: eid, called: {} };
    };
    for (const s of eventSources(p, e)) addPassage(s);
    events.push({
      event: id,
      hash,
      title: e.title,
      who: (e.who ?? []).map((w) => named(w).name),
      where: e.where ? { place: named(e.where.place), sure: e.where.sure, from_passages: sourcesOf(e.where.from) } : null,
      when: e.when ? { clock: e.when.clock ?? null, date: e.when.date ? { ...e.when.date, era: "BC" } : null, part: e.when.part ?? null, from_passages: sourcesOf(e.when.from) } : null,
      // Who stood at the place. Left out while nobody has judged it, so the verifier says nothing about it.
      ...(e.there ? { there: e.there.map((x) => ({ who: named(x.who).name, from_passages: sourcesOf(x.from) })) } : {}),
      told_by_passages: sourcesOf(e.facts),
      passages: eventSources(p, e),
    });
  }
  console.log(JSON.stringify({ facts, events, passages }, null, 1));
  return 0;
}

/**
 * `verdict FILE`: records the fact-verifier's report, a JSON list of { fact, hash, verdict, reason }.
 * A verdict whose hash no longer matches the fact is refused: the verifier judged something else.
 */
function verdict(file: string | undefined): number {
  if (!file || !existsSync(file)) return fail("Usage: verdict FILE (the fact-verifier's JSON report)");
  const p = new Project(ROOT);
  const list = JSON.parse(readFileSync(file, "utf8")) as { fact?: string; event?: string; hash: string; verdict: string; reason: string }[];
  let code = 0;
  mkdirSync(join(ROOT, "content", "verdicts"), { recursive: true });
  for (const v of list) {
    if (v.event !== undefined) {
      const e = p.read<Event>("events", v.event);
      if (!e || eventHash(p, e) !== v.hash) {
        console.error(`${v.event}: refused, the event or its facts have changed since the verifier saw it, or it does not exist`);
        code = 1;
      } else if (!["supported", "partly", "unsupported"].includes(v.verdict) || !v.reason?.trim()) {
        console.error(`${v.event}: refused, a verdict needs "verdict" (supported, partly, unsupported) and a "reason"`);
        code = 1;
      } else if (eventCopiedFromPrivate(p, e, v.reason).length) {
        console.error(`${v.event}: refused, the reason quotes the owner's book, whose words stay out of git. Run the verifier again; it must name the page and paraphrase`);
        code = 1;
      } else {
        mkdirSync(join(ROOT, "content", "verdicts", "events"), { recursive: true });
        const out = { event: v.event, hash: v.hash, verdict: v.verdict, reason: v.reason.trim(), by: "fact-verifier", date: new Date().toISOString().slice(0, 10) };
        writeFileSync(join(ROOT, "content", "verdicts", "events", `${v.event}.json`), `${JSON.stringify(out, null, 2)}\n`);
        console.log(`${v.event}: ${v.verdict}`);
      }
      continue;
    }
    if (typeof v.fact !== "string") {
      console.error('refused: each verdict names a "fact" or an "event"');
      code = 1;
      continue;
    }
    const f = p.read<Fact>("facts", v.fact);
    if (!f || p.verdictHash(f, v.fact) !== v.hash) {
      console.error(`${v.fact}: refused, the fact has changed since the verifier saw it, or does not exist`);
      code = 1;
      continue;
    }
    if (!["supported", "partly", "unsupported"].includes(v.verdict) || !v.reason?.trim()) {
      console.error(`${v.fact}: refused, a verdict needs "verdict" (supported, partly, unsupported) and a "reason"`);
      code = 1;
      continue;
    }
    const copied = copiedFromPrivate(p, f, v.reason);
    if (copied.length) {
      console.error(`${v.fact}: refused, the reason quotes the owner's book, whose words stay out of git (${copied.join("; ")}). Run the verifier again; it must name the page and paraphrase`);
      code = 1;
      continue;
    }
    // A fact the verifier ever doubted stays questionable after a later "supported" (decided 6 December 2026).
    const before = p.read<{ verdict?: string; doubted?: boolean }>("verdicts", v.fact);
    const doubted = !!before && (before.doubted === true || (before.verdict !== undefined && before.verdict !== "supported"));
    const out = { fact: v.fact, hash: v.hash, verdict: v.verdict, reason: v.reason.trim(), by: "fact-verifier", date: new Date().toISOString().slice(0, 10), ...(doubted ? { doubted: true } : {}) };
    writeFileSync(join(ROOT, "content", "verdicts", `${v.fact}.json`), `${JSON.stringify(out, null, 2)}\n`);
    console.log(`${v.fact}: ${v.verdict}`);
  }
  return code;
}

/**
 * `script-packet SCRIPT|FILE`: what the fact-checker gets for one script, as JSON. Each beat's sentences and the full text of
 * the passages its facts rest on, but not the facts' claims, not the quoted words and not the script's name or title:
 * the checker must find the support in the passages, and cannot tell a test copy from the real script.
 */
function scriptPacket(arg: string | undefined): number {
  if (!arg) return fail("Usage: script-packet SCRIPT (an id in content/scripts) or FILE (a script file elsewhere)");
  const p = new Project(ROOT);
  const s = arg.endsWith(".json") && existsSync(arg) ? (JSON.parse(readFileSync(arg, "utf8")) as Script) : p.read<Script>("scripts", arg);
  if (!s) return fail(`There is no script called "${arg}".`);
  const unseen = new Set(s.beats.flatMap((b) => p.unseen(beatSources(p, b)))).size;
  if (unseen) return fail(`The private library is missing (HANNIBAL_LIBRARY): ${unseen} passages of this script are in the owner's books, so it cannot be packed here.`);
  const hash = scriptHash(p, s);
  if (!hash) return fail("A fact this script names is missing, or one of its passages has no text: there is nothing to check against.");
  const passages: Record<string, { document: string; passage: string; language: string; text: string }> = {};
  const beats = s.beats.map((b) => {
    const ids = beatSources(p, b);
    for (const id of ids) {
      const src = p.read<Source>("sources", id)!;
      const meta = JSON.parse(readFileSync(join(p.documentDir(src.document)!, "meta.json"), "utf8")) as { language?: string };
      passages[id] ??= { document: src.document, passage: src.passage, language: meta.language ?? "?", text: p.passageText(id)! };
    }
    return { beat: b.id, rests_on: b.without_fact ? `nothing: it is a ${b.without_fact}` : "facts", sentences: sentences(b.text).map((text, i) => ({ n: i + 1, text })), passages: ids };
  });
  console.log(JSON.stringify({ hash, language: s.language ?? "de", beats, passages }, null, 1));
  return 0;
}

/**
 * `review FILE`: records the fact-checker's report on a script, { hash, sentences: [{ beat, n, verdict, reason }] }.
 * The script is found by its hash; a report for a script that has changed, or one that skips a sentence, is refused.
 */
function review(file: string | undefined): number {
  if (!file || !existsSync(file)) return fail("Usage: review FILE (the fact-checker's JSON report)");
  const p = new Project(ROOT);
  const r = JSON.parse(readFileSync(file, "utf8")) as { hash: string; sentences: { beat: string; n: number; verdict: string; reason: string }[] };
  const id = p.ids("scripts").find((id) => scriptHash(p, p.read<Script>("scripts", id)!) === r.hash);
  if (!id) return fail("Refused: no script in content/scripts has this hash. The script changed since the checker read it, or the report is for a copy.");
  const s = p.read<Script>("scripts", id)!;
  const out: Review["sentences"] = [];
  for (const b of s.beats) {
    for (const [i, text] of sentences(b.text).entries()) {
      const v = (r.sentences ?? []).find((x) => x.beat === b.id && Number(x.n) === i + 1);
      if (!v) return fail(`Refused: the report does not judge ${b.id} #${i + 1} ("${text}").`);
      if (!(VERDICTS as readonly string[]).includes(v.verdict) || !v.reason?.trim()) return fail(`Refused: ${b.id} #${i + 1} needs "verdict" (${VERDICTS.join(", ")}) and a "reason".`);
      out.push({ beat: b.id, n: i + 1, text, verdict: v.verdict as Review["sentences"][number]["verdict"], reason: v.reason.trim() });
    }
  }
  mkdirSync(join(ROOT, "content", "reviews"), { recursive: true });
  const rec: Review = { script: id, hash: r.hash, by: "fact-checker", date: new Date().toISOString().slice(0, 10), sentences: out };
  writeFileSync(join(ROOT, "content", "reviews", `${id}.json`), `${JSON.stringify(rec, null, 2)}\n`);
  for (const x of out) console.log(`${x.beat} #${x.n}: ${x.verdict}${x.verdict === "supported" ? "" : `: ${x.reason}`}`);
  return 0;
}

async function sign(id: string | undefined): Promise<number> {
  if (!id) return fail("Name the fact: npm run sign -- FACT");
  if (!process.stdin.isTTY || !process.stdout.isTTY) return fail("sign needs the owner's own terminal, and refuses to run without one.");
  const p = new Project(ROOT);
  const f = p.read<Fact>("facts", id);
  if (!f) return fail(`There is no fact called "${id}".`);
  const hash = p.factHash(f, id);
  if (!hash) return fail("A check without a source text is refused. Bring the text into the library first.");
  console.log(`\nCLAIM   ${f.claim}\nSTATUS  ${f.status}\n`);
  for (const s of f.sources ?? []) {
    const src = p.read<Source>("sources", s.source)!;
    const words = [s.words, ...(p.privateWords(id, s.source) ?? [])].filter(Boolean);
    console.log(`── ${src.document} ${src.passage}${words.map((w) => `\nWORDS   "${w}"`).join("")}\n${p.passageText(s.source)!.trim()}\n`);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Have you compared this claim with these passages yourself? Type the fact's name to sign: `);
  rl.close();
  if (answer.trim() !== id) return fail("Not signed.");
  const file = join(ROOT, "content", "checks", `${id}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ fact: id, hash, date: new Date().toISOString().slice(0, 10) }, null, 2)}\n`);
  console.log(`Signed: content/checks/${id}.json. It lapses when the claim, its words or its passage change.`);
  return 0;
}

/**
 * `queue [N]`: what the Read routine reads next, in the owner's order (content/queue.json), and how much of each book
 * has been read (content/reading/). Blocked passages say why: missing from the library, or the book's gate not approved.
 */
function queue(args: string[]): number {
  const p = new Project(ROOT);
  const q = readQueue(ROOT);
  if (!q) return fail("There is no content/queue.json yet.");
  const n = Number(args.find((a) => /^\d+$/.test(a)) ?? 30);
  const next = nextToRead(p, q, n);
  const ready = next.filter((x) => !x.blocked);
  console.log(`Next to read (${ready.length}):`);
  for (const x of ready) console.log(`  ${x.tier.padEnd(10)} ${x.document} ${x.passage}${x.entry?.video ? `  (${x.entry.video})` : ""}`);
  const blocked = next.filter((x) => x.blocked);
  if (blocked.length) {
    console.log(`\nWanted but blocked (${blocked.length}):`);
    for (const x of blocked) console.log(`  ${x.tier.padEnd(10)} ${x.document} ${x.passage}: ${x.blocked}`);
  }
  console.log(`\nRead so far:`);
  for (const c of coverage(p, q)) console.log(`  ${c.document}: ${c.read}${c.total === undefined ? " passages (the library is not here)" : ` of ${c.total} passages`}`);
  return 0;
}

async function previewWith(args: string[]): Promise<number> {
  try {
    const { light, rest } = lightArg(args);
    needsThree(sceneSite(ROOT, ""));
    return await preview(ROOT, rest.find((a) => !a.startsWith("--")) ?? "rhone-am-fluss", { open: !rest.includes("--no-open") && process.env.npm_config_open !== "", light });
  } catch (e) {
    return fail((e as Error).message);
  }
}

function fail(text: string): number {
  console.error(text);
  return 1;
}

/**
 * `compare FACT…`: the assistant states that it compared each fact with its passages. Refused unless every passage
 * is in the library and every quoted word stands in it. Writes status "compared" and the hash.
 */
function compare(ids: string[]): number {
  if (!ids.length) return fail("Name the facts: compare FACT…");
  const p = new Project(ROOT);
  let code = 0;
  for (const id of ids) {
    const f = p.read<Fact>("facts", id);
    if (!f) {
      console.error(`${id}: there is no such fact`);
      code = 1;
      continue;
    }
    const draft: Fact = { ...f, status: "compared" };
    const hash = p.factHash(draft, id);
    const problems = checkFact(p, id, { ...draft, compared: hash ? { hash } : undefined }).filter((i) => i.level === "error");
    if (!hash || problems.length) {
      console.error(`${id}: not compared\n${problems.map((i) => `  ${i.text}`).join("\n") || "  a source text is missing"}`);
      code = 1;
      continue;
    }
    const { compared: _, ...rest } = f;
    const out = { ...rest, status: "compared", compared: { hash } };
    writeFileSync(join(ROOT, "content", "facts", `${id}.json`), `${JSON.stringify(out, null, 2)}\n`);
    console.log(`${id}: compared`);
  }
  return code;
}

/** `sources`: a source entry for every passage in the free library that has none yet. */
function sources(): number {
  const free = join(ROOT, "library", "free");
  if (!existsSync(free)) return 0;
  const p = new Project(ROOT);
  let made = 0;
  for (const doc of readdirSync(free, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
    for (const f of readdirSync(join(free, doc)).filter((f) => f.endsWith(".txt"))) {
      const passage = f.slice(0, -4);
      const id = `${doc}-${passage.replace(/\./g, "-")}`;
      if (p.read("sources", id)) continue;
      mkdirSync(join(ROOT, "content", "sources"), { recursive: true });
      writeFileSync(join(ROOT, "content", "sources", `${id}.json`), `${JSON.stringify({ document: doc, passage }, null, 2)}\n`);
      made++;
    }
  }
  console.log(`${made} source entries made`);
  return 0;
}

/**
 * `library add DOC INFO.json [--replace]`: registers one of the owner's books in HANNIBAL_LIBRARY (story #22).
 * Loaded only when used, so that commands without the PDF package (CI's size rule) never need it.
 */
async function libraryAdd(args: string[]): Promise<number> {
  const [doc, infoPath] = args.filter((a) => !a.startsWith("--"));
  if (!doc || !infoPath) return fail("Usage: library add DOC INFO.json [--replace]");
  const lib = privateLibrary();
  if (!lib) return fail("HANNIBAL_LIBRARY is not set. Books are registered only in the private library, never in the repository.");
  const { register, printedPage } = await import("../library/register.ts");
  try {
    const meta = await register(lib, doc, JSON.parse(readFileSync(infoPath, "utf8")), args.includes("--replace"));
    console.log(`${doc}: ${meta.author}, ${meta.title} (${meta.year}), ${meta.files.length} files`);
    // The repository learns the book's name, never its words, so a check without the library can tell it exists.
    const list = join(ROOT, "library", "private.json");
    const known = existsSync(list) ? (JSON.parse(readFileSync(list, "utf8")) as { documents: Record<string, unknown> }) : { documents: {} };
    known.documents[doc] = { author: meta.author, title: meta.title, year: meta.year };
    known.documents = Object.fromEntries(Object.entries(known.documents).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(list, `${JSON.stringify(known, null, 2)}\n`);
    console.log(`  named in library/private.json (commit it with the facts that cite the book)`);
    for (const f of meta.files) {
      const pages = f.pdf_pages ? `${f.pdf_pages} pages, ${f.pages_without_text!.length} without text` : f.format;
      const printed = f.printed?.length ? `, printed ${printedPage(f, f.printed[0].pdf[0])}-${printedPage(f, f.printed.at(-1)!.pdf[1])}` : "";
      console.log(`  ${f.path}: ${f.text}, ${pages}${printed}${f.note ? ` (${f.note})` : ""}`);
    }
    for (const d of meta.duplicates) console.log(`  same pages: ${d.file} ${d.pdf.join("-")} = ${d.same_as.file} ${d.same_as.pdf.join("-")}`);
    return 0;
  } catch (e) {
    return fail((e as Error).message);
  }
}

/**
 * `library pages DOC [--ocr]`: a registered book's text as one passage per printed page (stories #24, #25), or, for an
 * e-book registered with chapter marks, one passage per chapter and section (#63).
 */
async function libraryPages(args: string[]): Promise<number> {
  const [doc] = args.filter((a) => !a.startsWith("--"));
  if (!doc) return fail("Usage: library pages DOC [--ocr]");
  const ocr = args.includes("--ocr");
  const lib = privateLibrary();
  if (!lib) return fail("HANNIBAL_LIBRARY is not set.");
  const { writePages } = await import("../library/pages.ts");
  const { chapterFile, writeChapters } = await import("../library/chapters.ts");
  const metaPath = join(lib, doc, "meta.json");
  if (existsSync(metaPath) && chapterFile(JSON.parse(readFileSync(metaPath, "utf8")))) {
    // An e-book without printed pages: passages by chapter and section (#63).
    try {
      const r = await writeChapters(lib, doc);
      console.log(`${doc}: ${r.passages.length} passages by chapter and section (${r.passages[0].name} … ${r.passages.at(-1)!.name}), ${Object.keys(r.titles).length} chapters, from ${r.file}`);
      console.log(`  note numbers marked: ${r.notes_marked}; figure captions moved to passages.json: ${r.figures.length}; part title pages left out: ${r.skipped_pages.join(", ") || "none"}`);
      if (r.unplaced_lines) console.log(`  ${r.unplaced_lines} lines stand before chapter 1 was found: look at the chapter range`);
      console.log(`  below the quality line, worst first: ${r.low.slice(0, 20).join(", ") || "none"}`);
      return 0;
    } catch (e) {
      return fail((e as Error).message);
    }
  }
  try {
    const started = Date.now();
    const progress = (done: number, of: number): void => {
      if (done % 10 === 0 || done === of) console.log(`  recognised ${done} of ${of} pages (${Math.round((Date.now() - started) / 1000)} s)`);
    };
    const r = await writePages(lib, doc, { ocr, progress });
    if (!r.pages.length) {
      const why = ocr ? "Text recognition found no text either." : "Add --ocr to read them with text recognition.";
      console.log(`${doc}: no passages. None of its ${r.without_text.length} pages has a text layer. ${why}`);
      return 0;
    }
    console.log(`${doc}: ${r.pages.length} passages, printed pages ${r.pages[0].printed}-${r.pages.at(-1)!.printed}, from ${r.file}`);
    console.log(`  without text (maps, plates, blanks): ${r.without_text.join(", ") || "none"}`);
    const list = (xs: number[]): string => `${xs.slice(0, 20).join(", ") || "none"}${xs.length > 20 ? ` … (${xs.length} in all)` : ""}`;
    console.log(`  below the quality line, worst first: ${list(r.low)}`);
    console.log(`  plan, map or table lines kept apart in fig/: ${list(r.figures)}`);
    if (r.engine) {
      const read = r.pages.filter((p) => p.read === "recognition").length;
      console.log(`  read by text recognition: ${read} pages (${r.engine}); below the confidence line, worst first: ${list(r.low_confidence)}`);
    }
    return 0;
  } catch (e) {
    return fail((e as Error).message);
  }
}

/** `library rebuild [DOC…] [--offline]`: passages of free documents, again from their recorded downloads. */
async function library(args: string[]): Promise<number> {
  const [sub, ...more] = args;
  if (sub === "add") return libraryAdd(more);
  if (sub === "pages") return libraryPages(more);
  if (sub !== "rebuild") return fail("Usage: library rebuild [DOC…] [--offline] | library add DOC INFO.json [--replace] | library pages DOC [--ocr]");
  const offline = more.includes("--offline");
  const free = join(ROOT, "library", "free");
  const docs = more.filter((a) => !a.startsWith("--"));
  const all = existsSync(free) ? readdirSync(free, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];
  let code = 0;
  for (const doc of docs.length ? docs : all) {
    try {
      console.log(await rebuild(ROOT, doc, { offline }));
    } catch (e) {
      console.error((e as Error).message);
      code = 1;
    }
  }
  return code;
}

/**
 * `seen EPISODE [outline|script]`: records that the episode's outline (or script) has been looked at against the facts
 * on its events now (#123). Run it in the pull request that handles the new facts, never to silence the check.
 */
function seen(args: string[]): number {
  const [id, part = "outline"] = args;
  if (!id || !["outline", "script"].includes(part)) return fail("Usage: seen EPISODE [outline|script]");
  const file = join(ROOT, "content", "episodes", `${id}.json`);
  if (!existsSync(file)) return fail(`There is no episode called "${id}".`);
  const e = JSON.parse(readFileSync(file, "utf8")) as Episode;
  if (part === "script" && typeof e.script !== "string") return fail(`${id} has no script yet.`);
  if (e.status === "locked" || e.status === "published") return fail(`${id} is ${e.status}: a change to it is the owner's, through its correction warnings.`);
  const facts = episodeEventFacts(new Project(ROOT), Array.isArray(e.events) ? e.events : []);
  const before = new Set(e.seen?.[part as "outline"] ?? []);
  e.seen = { ...(e.seen ?? {}), [part]: facts };
  writeFileSync(file, `${JSON.stringify(e, null, 2)}\n`);
  const added = facts.filter((f) => !before.has(f));
  console.log(`${id}: its ${part} has seen ${facts.length} fact${facts.length === 1 ? "" : "s"} on its events${added.length ? `, ${added.length} of them new (${added.join(", ")})` : ", none new"}.`);
  return 0;
}

/** `proposals [--json]`: tonight's work for the Propose run (#124): each episode new facts have not reached, and events no episode tells. */
function showProposals(args: string[]): number {
  const plan = proposals(new Project(ROOT));
  console.log(args.includes("--json") ? JSON.stringify(plan, null, 2) : planText(plan).join("\n"));
  return 0;
}

/** `names-issue`: reads a pull request (GitHub's JSON) on stdin; exit code 1 if it names no issue. CI runs it. */
function namesIssue(): number {
  const wrong = missingIssue(JSON.parse(readFileSync(0, "utf8")) as PullRequest);
  console.log(wrong ?? "The pull request names its issue, or comes from a routine.");
  return wrong ? 1 : 0;
}

/**
 * `size`: reads a pull request's changed files (GitHub's list, as JSON) on stdin, prints `small` or `big`, then why.
 * CI runs it from the base branch, so a pull request cannot change the rule that judges it.
 */
function size(args: string[]): number {
  const files = JSON.parse(readFileSync(0, "utf8") || "[]") as ChangedFile[];
  const at = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const sha = { base: at("--base"), head: at("--head") };
  // With both commits, an outline-only episode change can be small (#124); git reads the files, never the working tree.
  const read: ReadFile | undefined =
    sha.base && sha.head && Object.values(sha).every((x) => /^[0-9a-f]{7,40}$/.test(x!))
      ? (path, side) => {
          const r = spawnSync("git", ["show", `${sha[side]}:${path}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 });
          return r.status === 0 ? r.stdout : undefined;
        }
      : undefined;
  const s = classify(files.flat(), read);
  console.log(s.size);
  for (const r of s.reasons) console.log(`- ${r}`);
  return 0;
}

/** `check`: the whole project and then every series with a folder of its own, or only the files named, each by its series' settings. */
function check(files: string[]): number {
  const names = ROOT === REPO ? seriesIn(REPO) : [];
  const inside = (f: string, n: string) => f.startsWith(`series/${n}/`);
  const own = files.filter((f) => !names.some((n) => inside(f, n)));
  let code = !files.length || own.length ? report(checkProject(ROOT, own.length ? own : undefined)) : 0;
  for (const n of names) {
    const theirs = files.filter((f) => inside(f, n)).map((f) => f.slice(`series/${n}/`.length));
    if (files.length && !theirs.length) continue;
    console.log(`\nSeries ${n}:`);
    code = Math.max(code, spawnSync(process.execPath, [process.argv[1]!, "check", ...theirs], { env: { ...process.env, HANNIBAL_ROOT: join(REPO, "series", n) }, stdio: "inherit" }).status ?? 1);
  }
  return code;
}

const [cmd, ...rest] = process.argv.slice(2);
const code =
  cmd === "check" ? check(rest)
  : cmd === "status" ? status()
  : cmd === "queue" ? queue(rest)
  : cmd === "sign" ? await sign(rest[0])
  : cmd === "release" ? await releaseCommand(ROOT, rest)
  : cmd === "place" ? placeCommand(ROOT, rest)
  : cmd === "library" ? await library(rest)
  : cmd === "compare" ? compare(rest)
  : cmd === "sources" ? sources()
  : cmd === "packet" ? packet(rest)
  : cmd === "verdict" ? verdict(rest[0])
  : cmd === "script-packet" ? scriptPacket(rest[0])
  : cmd === "review" ? review(rest[0])
  : cmd === "find" ? find(ROOT, rest)
  : cmd === "timeline" ? timeline(ROOT, rest)
  : cmd === "uses" ? uses(ROOT, rest)
  : cmd === "seen" ? seen(rest)
  : cmd === "proposals" ? showProposals(rest)
  : cmd === "size" ? size(rest)
  : cmd === "names-issue" ? namesIssue()
  : cmd === "pages" ? writePages(ROOT, rest)
  : cmd === "sound" ? soundCommand(ROOT, rest)
  : cmd === "sounds" ? await soundsCommand(ROOT, rest)
  : cmd === "package" ? await packageCommand(ROOT, rest)
  : cmd === "elements" ? (rest[0] === "canvas" ? await drawCanvases(ROOT, rest.slice(1)) : elementsCommand(rest))
  : cmd === "storyboard" ? (rest[0] === "series" ? seriesCommand(ROOT, rest.slice(1), pagesSeries(ROOT).page ?? PAGE_URL) : await storyboardCommand(ROOT, rest, pagesSeries(ROOT).page ?? PAGE_URL))
  : cmd === "map" ? await map(ROOT, rest)
  : cmd === "scene" ? await scene(ROOT, rest)
  : cmd === "voice" ? await voice(ROOT, rest)
  : cmd === "film" ? await (await import("../film/film.ts")).film(ROOT, rest)
  : cmd === "master" ? await (await import("../film/master.ts")).master(ROOT, rest)
  : cmd === "preview" ? await previewWith(rest)
  : cmd === "studio" ? await studioCommand(ROOT, rest)
  : fail("Commands: check [FILE…], status, queue [N], compare FACT…, sources, packet FACT…|EVENT…|--unverified, verdict FILE, find [--place P] [--who E] [--topic T] [--campaign C] [--day 1-9] [--from 218-09] [--to 218-12] [--json], timeline [same], uses FACT…, seen EPISODE [outline|script], script-packet SCRIPT|FILE, review FILE, sign FACT, release ELEMENT|sound:ID [NOTE], sounds [--json]|record ID…|fetch [ID…]|freesound ID PAGE, library rebuild [DOC…]|add DOC INFO.json|pages DOC [--ocr], map fetch|build|route|stills, scene times|stills SCENE [--light day|evening|golden], preview [SCENE], film SCRIPT [--from S] [--to S] [--size WxH] [--workers N] | film cards EPISODE [CARD…], master EPISODE [--upload] [--no-picture] [--card], voice list|beats SCRIPT [--voice V] [--final]|samples SCRIPT BEAT…, studio [list|inspect|op|history|undo|redo|discard|check|still|clip], pages OUT [--no-sound], sound plan|wav|pick|lessons, package EPISODE OUT [--no-thumbnails], storyboard round STORE.json|note BRIEF|lessons BRIEF|series STORE.json, elements [--json] | canvas [ID…], place BRIEF, proposals [--json], size [--base SHA --head SHA] < FILES.json, names-issue < PULL.json");
process.exit(code);
