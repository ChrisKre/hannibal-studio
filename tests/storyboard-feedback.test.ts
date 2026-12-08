/**
 * The owner's storyboard feedback (#158): rounds become issues by lane, a version's answers are checked, the board knows
 * each card's seconds and earlier still, and the message names what changed. Invented episodes and comments only, in
 * temporary folders.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { type Brief, beatHash, replyProblems } from "../src/scene/brief.ts";
import { BOXES, type Comment, note, pageNotes, rounds, type StoreDocs } from "../src/scene/feedback.ts";
import { boardsOf, pagesData, stillPath } from "../src/app/pages.ts";
import { Project } from "../src/check/content.ts";

const URL = "https://example.invalid/page";
const c = (id: string, at: string, more: Partial<Comment>): Comment => ({ id, on: "board:b1", text: "", at, brief: "s", version: 1, ...more });

test("Feedback: one round becomes a Scene story, a Map story and a bug, must-change first; keeps open no work", () => {
  const docs: StoreDocs = {
    episode: "ep",
    notes: {
      comments: [
        c("a", "2026-12-08T08:00:00Z", { boxes: ["pace"], choice: { pace: "too slow" }, must: false, t: [3, 5.5], element: "the boats" }),
        c("b", "2026-12-08T08:01:00Z", { boxes: ["logic", "wrong-ground"], must: true, text: "Die Boote fahren flussaufwärts." }),
        c("k", "2026-12-08T08:02:00Z", { on: "board:b2", boxes: ["keep"] }),
        c("r", "2026-12-08T08:03:00Z", { boxes: ["render-bug"], must: true, text: "Flackern" }),
        c("f", "2026-12-08T08:04:00Z", { text: "Nur Text, kein Kästchen." }),
        c("late", "2026-12-08T09:30:00Z", { boxes: ["camera"] }),
        { id: "s1", on: "beat:b1", text: "a script comment", at: "2026-12-08T08:00:00Z" },
      ],
      requests: [{ to: "storyboard-round", brief: "s", version: 1, at: "2026-12-08T09:00:00Z" }],
    },
  };
  const [r, more] = rounds(docs, URL);
  assert.equal(more, undefined);
  const byTitle = Object.fromEntries(r!.issues.map((i) => [i.title.replace("Storyboard s v1: ", ""), i]));
  assert.deepEqual(Object.keys(byTitle), ["the owner's feedback", "the ground the owner asks for", "render errors"]);
  const scene = byTitle["the owner's feedback"]!;
  assert.deepEqual(scene.labels, ["story", "lane:scene"]);
  assert.deepEqual(scene.comments, ["b", "a", "f", "k"], "must-change first, then by time; keeps listed last; the script comment and the late one are not in this round");
  assert.match(scene.body, /\*\*Must change\*\*, beat `b1`, v1: Logical issue[^\n]*Wrong on the map/);
  assert.match(scene.body, /Pace \(too slow\)/);
  assert.match(scene.body, /element "the boats", 3–5.5 s/);
  assert.match(scene.body, /### Keep[^]*comment `k`/);
  assert.match(scene.body, new RegExp(`${URL}#ep/storyboard`));
  assert.deepEqual(byTitle["the ground the owner asks for"]!.comments, ["b"]);
  assert.deepEqual(byTitle["render errors"]!.labels, ["bug", "lane:scene"]);
  assert.deepEqual(r!.kept, ["k"]);
  // Once the run wrote back what it filed, the round is done; a second round takes only the later comment.
  docs.issues = { requests: { "2026-12-08T09:00:00Z": { issue: 1 } }, comments: Object.fromEntries(["a", "b", "k", "r", "f"].map((id) => [id, { issue: 1 }])) };
  docs.notes.requests!.push({ to: "storyboard-round", brief: "s", version: 1, at: "2026-12-08T10:00:00Z" });
  const [next] = rounds(docs, URL);
  assert.deepEqual(next!.issues.flatMap((i) => i.comments), ["late"]);
});

test("Feedback: every box has a group, a label and what it leads to; the page data carries the list", () => {
  assert.equal(new Set(BOXES.map((b) => b.id)).size, BOXES.length);
  for (const b of BOXES) assert.ok(b.group && b.label && b.does, b.id);
  const root = mkdtempSync(join(tmpdir(), "fb-pages-"));
  try {
    assert.deepEqual(pagesData(new Project(root), "2026-12-08T00:00:00Z").feedback.map((b) => b.id), BOXES.map((b) => b.id));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

function brief(more: Partial<Brief> = {}): Brief {
  const card = (id: string, changed_in?: number) => ({ id, made_from: "x", stage: "x", camera: { start: "", end: "", why: "" }, happens: "", layers: [], units: [], time: { light: "evening", hour: "", sure: "assumed" as const }, effects: [], words: [], sources: [], ...(changed_in ? { changed_in } : {}) });
  return { format: 1, script: "s", episode: "ep", version: 3, fidelity: "animatic", changes: [], approved: null, header: { stages: [], theme: "", light: "", counters: "", standards: "", effects: "", needs: [], open: [] }, beats: [card("b1", 3), card("b2")], ...more };
}

test("Feedback: a version must say why it declines a comment, and changed_in must be one of its versions", () => {
  assert.deepEqual(replyProblems(brief()), []);
  const bad = brief({ changes: [{ version: 3, what: "x", answers: [], replies: [{ comment: "a", state: "declined" }, { comment: "b", state: "maybe" as never }] }] });
  bad.beats[1]!.changed_in = 4;
  assert.deepEqual(replyProblems(bad), [
    "v3: comment a is declined without saying why",
    'v3: comment b has the state "maybe" (answered, declined or open)',
    "beat b2: changed_in 4 is not a version of this brief",
  ]);
});

test("Feedback: the message counts answers, names declines and changed cards, and links the tab", () => {
  const b = brief({ changes: [{ version: 3, what: "Boote fahren jetzt quer.", answers: [], replies: [{ comment: "a", state: "answered" }, { comment: "b", state: "declined", why: "no fact for it" }, { comment: "c", state: "open" }] }] });
  const text = note(b, "Episode 1, Eins", URL);
  assert.match(text, /^Episode 1, Eins: storyboard s version 3 \(animatic\) is up\./);
  assert.match(text, /answers 1 of 3 comments, declines 1, leaves 1 open/);
  assert.match(text, /declined b: no fact for it/);
  assert.match(text, /Changed cards: b1\./);
  assert.match(text, new RegExp(`Open it: ${URL}#ep/storyboard$`));
});

test("Feedback: the board gives each card its seconds in the scene and, when it changed, the earlier version's still", () => {
  const root = mkdtempSync(join(tmpdir(), "fb-board-"));
  try {
    const beats = [{ id: "b1", text: "Eins zwei drei vier.", see: "x" }, { id: "b2", text: "Fünf sechs.", see: "y" }];
    for (const d of ["scripts", "briefs", "scenes"]) mkdirSync(join(root, "content", d), { recursive: true });
    writeFileSync(join(root, "content", "scripts", "s.json"), JSON.stringify({ title: "t", beats }));
    writeFileSync(join(root, "content", "scenes", "sc.json"), JSON.stringify({ script: "s", timing: { words_per_minute: 120, pause: 1, tail: 0, how: "" } }));
    const b = brief({ scene: "sc" });
    b.beats[0]!.made_from = beatHash(beats[0]!);
    writeFileSync(join(root, "content", "briefs", "s.json"), JSON.stringify(b));
    const [v] = boardsOf(root, "ep");
    assert.deepEqual(v!.beats.map((x) => [x.span, x.prev_still_file]), [[[0, 3], stillPath("ep", 2, "b1")], [[3, 5], null]]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Feedback: comments, ticks and requests saved one per document under notes/ join the page's old document", () => {
  const items = [
    { page: "ep", kind: "comment" as const, item: c("n1", "2026-12-08T20:00:00Z", { boxes: ["logic"], must: true }) as unknown as Record<string, unknown> },
    { page: "ep", kind: "comment" as const, item: c("old", "2026-12-07T08:00:00Z", {}) as unknown as Record<string, unknown> },
    { page: "other", kind: "comment" as const, item: c("x", "2026-12-08T20:00:00Z", {}) as unknown as Record<string, unknown> },
    { page: "ep", kind: "tick" as const, on: "beat:b1", item: { ok: false, at: "2026-12-08T20:01:00Z" } },
    { page: "ep", kind: "request" as const, item: { to: "storyboard-round", brief: "s", version: 1, at: "2026-12-08T20:02:00Z" } },
  ];
  const old = { comments: [c("old", "2026-12-07T08:00:00Z", {})], requests: [], ticks: { "beat:b1": { ok: true, at: "2026-12-07T08:00:00Z" } } };
  const n = pageNotes("ep", old, items);
  assert.deepEqual(n.comments!.map((x) => x.id), ["old", "n1"], "no duplicate, other pages left out, in time order");
  assert.equal(n.ticks!["beat:b1"]!.ok, false, "the later tick wins");
  const [r] = rounds({ episode: "ep", notes: old, items }, URL);
  assert.deepEqual(r!.issues.flatMap((i) => i.comments), ["n1", "old"], "a round sent from notes/ takes the comments saved there, must-change first");
});
