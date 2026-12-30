# Routines

Scheduled cloud agents that keep the knowledge base sound and growing, and (once switched on) build ready stories. Decided on 5 Dec 2026 ([decisions](decisions.md)). Each run starts from `main`, works on a branch `routine/NAME-DATE`, and opens a pull request labelled `routine`. GitHub Actions runs `npm test` and `npm run check`, and sizes it with the size rule ([lanes](lanes.md#workflow)). It merges itself if both pass, it is `small` (at most 30 facts, no binding docs, no withdrawn fact) and it has no `contradiction` label. A bigger one waits for the owner.

## Every run

**A scheduled task holds only one short text, the same for each.** It names its routine and sends it here; what the run does is changed on this page, in a pull request that waits for the owner. The text, with NAME as in the headings below:

> You are running the NAME routine of the Hannibal studio (repository ChrisKre/hannibal-studio). Nobody is watching this run; the owner sees only its pull requests and issues. Start from an up-to-date `main`. Read AGENTS.md, then in docs/routines.md the sections "Every run", "What reaches the owner" and the one named after your routine. They are your whole instructions. The owner moved or confirmed this run on 30 December 2026: it may write the files its section names, also where the project it runs in otherwise leaves the series alone. If one of these sections is missing, change nothing and say so in your final message.

What holds for each of them:

1. **Set up.** Node 22.18 or later, else stop and say so. `npm ci`. The run does not have the library's place: set `HANNIBAL_LIBRARY=/mnt/project-files/library` if that folder exists. Read and Verify run in the Hannibal project, where Hannibal's books lie, and stop if it cannot be read. Propose, Showrunner and Dramaturg run in the project Quality_Manager, without the books.
2. **One at a time.** Leave out a series whose pull request from this routine's earlier run is still open. If none is left, stop.
3. **Read what the routine names,** and for each series first its start page ([AGENTS.md](../AGENTS.md)) with the blueprint it names; what stands there wins over this page. Otherwise this page and the pages it links win over anything a run remembers.
4. **Independent judges.** Facts are judged by a fresh `fact-verifier` agent that gets only the path of the packet, written outside the repository. If that type is missing, a general agent gets the body of `.claude/agents/fact-verifier.md`, word for word. Tell it to paraphrase passages marked `private`, never to quote them. If a verdict is refused because a hash was copied wrongly, ask again for that fact alone.
5. **The owner's books.** Their words go only into `HANNIBAL_LIBRARY/words/FACT.json`, never into git, an issue or a pull request.
6. **Before the pull request**, `npm run check` and `npm test` pass, for Read and Verify with the library set. These two paste the check's output, because GitHub cannot read the books. Commit (never `--no-verify`), push, label `routine`. If nothing changed, no pull request.
7. **Never:** push to `main`, merge, run `sign` or `release`, write `content/checks/` or `content/releases/`, write `content/verdicts/` except through `npm run verdict`, set `checked`, change a locked object, invent a quotation or a citation. Each routine writes only what its section names.
8. **The final message** has five lines or fewer: what was done, the links, what failed or was skipped.

## Which series a run covers

**All of them** (owner, 30 Dec 2026), as far as their files and books reach. A run goes through the series one after the other: Hannibal, then each folder in `series/`. For those it adds `--series NAME` to every command, and `content/` below means that series' own folder. A series without the files a routine works on is passed over without a word.

| Routine | Hannibal | Caesar | Map explainers, Stuttgart |
|---|---|---|---|
| Read | Yes | Comments on its episode guide only: its books lie in its own project | No reading queue |
| Propose | Yes | Yes; every change waits for the owner | No episodes |
| Verify | Yes | Facts from free texts; the check calls the others "not judged here" | The same |
| Showrunner | Yes | Yes | No series plan |
| Dramaturg | Yes | Yes, where an episode has facts | Beat sheets are made by hand there |

- **One pull request per series**, its branch with the series' name: `routine/read-hannibal-DATE`, `routine/propose-caesar-DATE`. Series are never mixed.
- **Firm episodes** are counted from `content/production.json`. A series without that file counts from its first episode that is not `published`.
- **To read another series' books at night,** its project gets the same short text for Read and Verify. There its own library is the readable one, and the run covers that series alone. None is switched on; the owner says when.

## The chain

Which routine runs when, whether it is on, what it hands on and what the owner does with it: [workflow](workflow.md#the-routines), on one drawing.

**The Product owner run is off** until the owner says otherwise. Read, Propose and Verify run again since 28 Dec ([#552](https://github.com/ChrisKre/hannibal-studio/issues/552)).

## What reaches the owner

Only **contradictions**, as GitHub issues labelled `contradiction`, one per question:

- two sources disagree on something a planned video needs, and no rival fact can simply hold both; or
- the researcher and the verifier still disagree about a fact after one round of fixing.

Search the open issues first, so that none is raised twice. The issue quotes both passages with their references (the owner's books paraphrased), says which facts and scripts it touches, and gives a recommendation. A pull request that raises one gets the `contradiction` label too, so it waits. Everything else is fixed by the routine, or written as a rival or an open question.

Each video also gets a **random sample of about 10 of its facts** for the owner to sign (`checked`), and before release the owner signs every questionable fact it uses ([decisions](decisions.md)). If the owner disagrees with a verified fact, that is a verifier error: it is recorded in the issue tracker, and the verifier's instructions are corrected.

## Verify: daily

Since 7 Dec 2026 a scheduled task of the project, daily at 05:41 Berlin, so that it can read the owner's books. It writes facts and what they rest on, verdicts through the command, and issues; never scripts, scenes or the queue. Branch `routine/verify-SERIES-DATE`.

1. `npm run -s packet -- --unverified`. If it is empty, skip to 4.
2. Give the packet to a fresh `fact-verifier` agent ([every run](#every-run), 4). Record its report with `npm run verdict -- FILE`.
3. For each `partly` or `unsupported` verdict: read the passages again with the `research` skill. Narrow the claim, quote the missing words, research again, or withdraw the fact (and anything resting on it). Never widen it. Then `npm run compare` and verify again, once, with a new agent. If the two still disagree, raise a contradiction.
4. Look for facts that contradict each other without naming each other (`disputed_by`): different numbers, days, places or order of events for the same thing. Link real rivals; raise a contradiction where a video needs a choice.
5. Open the pull request with a summary: verdicts, fixes, rivals, contradictions raised.

## Read: daily

Decided on 6 Dec 2026 ([decisions](decisions.md), [facts and library](features/facts-and-library/README.md)); **switched on 7 Dec 2026, daily at 03:31 Berlin**, as a scheduled task of the project, which can read the library (tested on #88). Verify (05:41) judges its facts again the same morning. Branch `routine/read-SERIES-DATE`; it never writes scripts, scenes or the queue.

1. Read [AGENTS.md](../AGENTS.md). **Stop** if the library's manifest does not match.
2. `npm run queue`: read the passages it lists, in its order. For a **blocked free passage** (an ancient text the library lacks), bring it in first with the `research` skill: three witnesses, and licences that hold in the US and the EU; that counts towards the run. If no clean text exists, note it and go on. A blocked book (gate not approved) is skipped.
3. For each page: read its endnotes first. What only retells an ancient passage already in the library is recorded as covered, not written again; a missing ancient passage goes into the queue. A page's source entry is `content/sources/DOC-pNNN.json`. Write the historian's own views as his reading, naming the ancient passage where the note gives it. Look for an existing fact before writing one: the same claim from another source is added to it, a different one becomes a rival. **Every new fact gets an event** ([#122](https://github.com/ChrisKre/hannibal-studio/issues/122)): add it to the `facts` of the event it tells (`npm run find` finds it), or write a new event, or, if it fits none (before or after the war, about the sources themselves), give the reason in `content/unlinked.json` under `outside` and in the digest. The check warns about any fact left without one.
4. **Hooks say only what the passages say.** At most about 30 facts.
5. `npm run compare`, then Verify on them, as above. The run **stops** if more than one in five **claims** (not hooks) is `partly` or `unsupported` after the fix.
6. Write each passage read into `content/reading/DOC.json` (date, hash, facts, covered, a note with its endnotes), and the supporting words of book facts into `HANNIBAL_LIBRARY/words/` ([content](features/facts-and-library/formats.md#reading-log-contentreadingdocjson)). `npm run check` and `npm test` with the library; paste the check's output into the pull request, whose body is the daily digest: pages read, facts added (each with its event, or why it has none), the episodes whose outline or script the new facts have not reached (the check's `has not seen` warnings), rivals, withdrawn, rejections by book, coverage, what is next.
7. **Gate notes** (decided by the owner on 7 Dec 2026). The owner checks books on the private page "Book gate checks" (artifact `3f6175d8-60f6-4879-88ca-9b868d2c393e`), which saves his ticks, notes and verdicts in its store, one document per book under `checks/` (`punic-wars-g6` → #26, `hannibals-dynasty` → #86, `mastering-the-west` → #87). Read them with the artifact tools (`db_list` on `checks`). What is new since the last run (later `at` than in `HANNIBAL_LIBRARY/gate/processed.json`): each page note becomes one issue (`bug`, `lane:library`, the gate's milestone) titled "Gate note: BOOK, PASSAGES (PDF n)", quoting his note and linking the gate issue, never the book's words; a new verdict is a comment on the gate issue, with the tally. Then update `processed.json`. The run never ticks a page, closes a gate or labels a book readable: the owner does. This step runs even when the run stops early. If the artifact tools are missing from the run, say so in the pull request and go on. **Episode pages** ([#115](https://github.com/ChrisKre/hannibal-studio/issues/115), built 7 Dec 2026): the private page "Episode pages" (artifact `c5a7f26f-dcba-427b-a8e6-c68cf2228cfa`, [content](features/episode-pages/formats.md#episode-pages)) keeps the owner's words one document per episode under `episodes/` (`episodes/ID`, `episodes/series` for the overview and `episodes/elements` for the Visual elements page): `comments` (`id`, `on`: `episode`, `part:ID`, `beat:ID`, `fact:ID` or `series`, `text`, `at`), `ticks` (by the same `on`, `{ ok, at }`) and `requests` (`{ to: "locked" | "published", at }`). Read them with `db_list` on `episodes`, **and** on `notes`: since 8 Dec 2026 the page saves each comment, tick and request as its own document `notes/PAGE~KEY` (`{ page, kind, on?, item }`, [content](features/episode-pages/formats.md#storyboard-feedback)); a page's notes are its `episodes/PAGE` document plus the `notes/` items whose `page` is PAGE. What it has not handled yet is what `issues/ID` does not list:
   - Each new **comment** becomes one issue: a `story` or `bug` by what it asks, the lane by what it is about (wording: Script; a fact: Research; the look: Scene or Map; the page: Studio app), the episode's milestone, titled "Episode N, PART: …", quoting his comment and linking the page (`URL#ID`). A pure wording change on a script that has an open pull request may go into that pull request instead, as a commit that names the comment.
   - **Storyboard comments** (`on: "board:BEAT"`, decided 8 Dec 2026, [#158](https://github.com/ChrisKre/hannibal-studio/issues/158)) are not filed one by one: they wait for the owner's round (`requests` entry `{ to: "storyboard-round", … }`). Write the episode's two documents to a file as `{ "episode": ID, "notes": …, "issues": … }`, run `npm run storyboard -- round FILE`, and open each issue it drafts with its title, labels and body, in the episode's milestone. Write back every comment it lists (`comments.ID.issue`, the first issue that carries it) and the round (`requests.AT.issue`, the Scene story). A comment that is only "keep" is listed in the Scene story and needs no work.
   - **Element comments** (`episodes/elements`, `on: "element:ID"` or `"elements"`, the Visual elements page, [#183](https://github.com/ChrisKre/hannibal-studio/issues/183)): each new one becomes a `story` in `lane:scene` titled "Element ID: …", quoting it and linking `URL#elements/ID`, with the element's status and version; a comment on the whole page is one story too. Ticks "Looks right" on `element:ID` are listed in the digest; they approve nothing until the release exists (#184).
   - **Series plan comments** (`notes/` items with page `series` and `on` starting `series:`, the Series tab and each episode's Series plan tab, [#233](https://github.com/ChrisKre/hannibal-studio/issues/233)): not filed one by one. Write `{ "notes": <episodes/series>, "issues": <issues/series>, "items": <every document of notes/> }` to a file, run `npm run storyboard -- series FILE DATE`, and open the one issue it drafts (`story`, `lane:script`, titled for the showrunner, the earliest open milestone of the episodes it names) when it is not `null`. Write back each comment it lists under `issues/series` `comments` and each tick under `ticks` (`{ "ON": { "issue": N, "at": "<the tick's at>" } }`). The showrunner's next run answers each comment in the plan's `replies`; the page shows the answer.
   - **Cast ticks** (`cast:BEAT` on an episode, #185): list them in the digest and in one Scene story per episode ("Cast approved: BEATS"), so the designer writes `cast_approved` into the brief.
   - **All of the owner's feedback, everywhere** (decided by the owner 8 Dec 2026): every comment in every document under `episodes/`, whatever its `on`, is handled; one with no rule above becomes an issue by the general rule (lane by what it is about). Nothing the owner writes on a page is skipped or left for a later run; what the run cannot file, it names in the digest. The threads may pick feedback up sooner when the owner tells them in the project; they write back `issues/ID` the same way, so the run does not file it twice.
   - Each new **request** opens an issue labelled `needs-owner` asking for the status, listing what `npm run status` says the episode still needs; the owner's approval of a pull request is what moves it.
   - **Ticks** are the owner's notes, not signatures: list the new ones in the digest (a ticked questionable fact still needs `npm run sign`).
   - Then write back which issue each became, with `db_write` on `issues/ID`: `{ "comments": { "COMMENT_ID": { "issue": N, "at": "…" } }, "requests": { "REQUEST_AT": { "issue": N } } }` (and `ticks` for `issues/series`), merged with what is there. The page shows it beside the comment. Never write `episodes/…`: those are the owner's.
   - The run never ticks, approves or changes an episode's status.
   - **Rebuild the page** from an up-to-date `main`: `npm run pages -- DIR` (outside the repository), then publish `index.html` and `data/pages.json` to the same artifact with `publish_files` (`list_files` first). **Other series:** the page's address is `pages` in its `data/series.json`. Its comments become issues in the same way; the page is not rebuilt at night, because its pictures are not in git. Any thread that merges a change to episodes, scripts, reviews, facts or events may rebuild it too.

## Propose: daily, after Read

Decided by the owner on 7 Dec 2026 ([decisions](decisions.md), [#121](https://github.com/ChrisKre/hannibal-studio/issues/121)); built in [#124](https://github.com/ChrisKre/hannibal-studio/issues/124). A run of its own, right after Read, so that Read stays one job and the proposals see the night's facts. **Switched on 7 Dec 2026 (owner), daily at 05:07 Berlin** (after Read at 03:31, before Verify at 05:41), as a scheduled task. It needs no library: a passage from a book it knows by the fact's claim alone; it writes no script beats (owner, 17 Dec 2026).

New facts never rewrite the story silently: this run turns every episode that new facts have not reached into a proposal, and the size rule decides what merges itself.

1. Read [AGENTS.md](../AGENTS.md), [storytelling](storytelling.md), the [series story](features/series-story/README.md) and the [series brief](series-brief.md). **Stop** if a Propose pull request (`routine/propose-*`) of the series is still open, or another open pull request changes the same episode files. If tonight's Read pull request is not merged yet, say so and work from `main`: its facts come the next night, nothing is lost.
2. `npm run proposals`. If it lists nothing, stop without a pull request.
3. For each episode it lists, by kind:
   - **outline**: read each new fact and its passage (`npm run find`, `npm run uses`). Update `events` (add an event that the episode now tells, or that `proposals` lists as told by no episode, where the episode's span holds it) and `gaps` (take off or narrow a gap the facts now fill; add one the facts open). Nothing else in the file: a split, a merge, a new question, title, order or part is written in the pull request as a suggestion for the owner, not into the file. Then `npm run seen -- ID outline`.
   - **script** (`draft` or `review`): write no beat. How an episode is told is decided in its beat sheet, which the owner has said yes to or will ([workflow](workflow.md)); a sentence added at night would go round his yes. Say in the pull request which new facts touch which block of the sheet (or, without a sheet, which part), what each would change (a stronger link, a new turn, a claim that no longer holds), and leave the script's `seen` as it is: the Dramaturg run takes it from there. A script sentence that a new fact contradicts is named first, as a `lane:script` issue.
   - **correction** (`locked`, `published`): change nothing. Open one issue per episode labelled `needs-owner` with the correction warnings, unless one is open.
   - Check each change against the [series brief](series-brief.md) and the channel's focus on battles and strategy; say in the pull request where one pulls against it.
4. **At most two pull requests a night for a series**, from `main`: `routine/propose-SERIES-DATE` with the changes that may merge themselves (outline-only, loose episodes), and `routine/propose-owner-SERIES-DATE` with everything that waits for the owner (firm episodes). Never mix them, so the first is not held up by the second. Each lists every episode it touches and what changed, with the facts behind it.
5. Open the pull requests. CI sizes them: the outline-only one merges itself when the check passes ([lanes](lanes.md#workflow)); the other is `owner-review`.

Hard rules, besides AGENTS.md: never change a question, title, number, thread, part, status, or a `locked` or `published` episode; never change `content/production.json`; never run `seen` without the change that handles the facts; never write a fact, event or verdict (that is Read's and Verify's work: a missing fact becomes a gap); never write `content/scripts/`, `content/beatsheets/`, `content/scenes/` or `content/checks/`.

## Build: twice a week (defined, not switched on)

Turns one story or bug the owner has named into one pull request. **Not scheduled yet.** It is switched on only after the owner has approved step 1.2b, step 1.3 is open, and one run started by hand from a thread on a real story has been compared with what the owner would have done. Planned schedule: Tuesday and Thursday 02:00 Berlin, clear of Read (daily 03:31) and Verify (daily 05:41).

1. Read [AGENTS.md](../AGENTS.md), [lanes.md](lanes.md) and [plan.md](plan.md); run `npm run status`. 
2. **Stop** without a pull request if three pull requests from Build (`build/*` branches) are still open. Say why in the final message.
3. Pick work, oldest first: a `bug`, else a `story`, that the owner has said to build (his words stand in the issue), at most one open Build pull request per lane. Skip anything labelled `blocked`, `in-progress`, `needs-owner` or `hold`, and skip what a cloud run cannot do: the Research and Script lanes (Read, Verify and the owner's threads do those), anything that needs `HANNIBAL_LIBRARY`, renders that must run on the owner's PC, and anything that would write `content/scripts/`, `content/scenes/` or `content/checks/`. If nothing is left, stop.
4. Label the issue `in-progress`. Branch `build/ISSUE-SLUG` from `main`.
5. Read what the lane's row in the "Read before" table of AGENTS.md lists. Implement the story's acceptance criteria and nothing more. Tests go in `tests/`, on held-out data, in temporary folders. A bug fix starts with a test that fails.
6. If the story needs more than its criteria say, needs a fact that does not exist, or needs an owner's choice: stop. Comment on the issue with what is missing, label it `blocked` (and `needs-owner` if it needs the owner), remove `in-progress`, and open a research story or a `decision` issue instead. Never widen a fact or a story to fit.
7. `npm run check` and `npm test` must pass. Commit (never `--no-verify`), push the branch, and open a pull request with the template filled in, `Closes #ISSUE`, the lane label and the milestone. CI sizes it; a big one waits for the owner.
8. Final message: the issue, the pull request, and anything unverified, skipped or failed, in five lines or fewer.

Hard rules, besides AGENTS.md: one issue per run; never push to `main`; never merge; never start the next plan step; never write German script text; never touch `content/checks/`, `content/verdicts/`, `content/scripts/`, `content/scenes/`.

## Showrunner: weekly

Decided by the owner on 8 Dec 2026 ([decisions](decisions.md), [#226](https://github.com/ChrisKre/hannibal-studio/issues/226)): a weekly routine **after one run by hand** (hand run 1, 8 Dec: episodes 1 to 7, in `content/series/plan.json`). Switched on 22 Dec 2026: Saturdays 06:17 Berlin, after the week's Read, Propose and Verify runs. It needs no library (it reads facts' claims and hooks, not book passages). Role: [showrunner](design/roles/showrunner.md); format: [content](features/series-story/formats.md#series-plan-contentseriesplanjson).

1. Read [AGENTS.md](../AGENTS.md), the [series brief](series-brief.md), [storytelling](storytelling.md), the [series story](features/series-story/README.md), the role, and `content/series/plan.json`. The series brief is Hannibal's alone.
2. **The owner's comments first**: open `lane:script` issues for the showrunner, and comments under `series:` in the Episode pages store. If the tools for reading that store are missing, say so and use the issues alone. Answer every one in `replies` (`answered` with this run's id in `changed_in`, or `declined` with why) and make the change it asks, within the rules.
3. **What changed this week**: the facts and events merged since the last run (`git log` on `content/facts/`, `content/events/`, `content/episodes/`), the Propose pull requests, new scripts and reviews. For each episode they touch, update its blocks; look across episodes for new callbacks, setups, arcs and transitions the new facts open, and add them to `ideas` (or straight into an episode's blocks where it is not firm).
4. **Firm episodes** (`content/production.json` and the next three): each must have a plan. Write the missing ones. A plan that asks for a part the outline lacks marks it `new_part`; it does not change the episode file.
5. **Continuity review** of every script changed this week: the recap says no more than the earlier scripts and facts; a person is introduced once and before being named bare; each setup is paid off later or listed. Findings go into one `lane:script` issue.
6. **Research needs**: update `research`; open a `lane:research` story in the episode's milestone for each new one (unless one is open).
7. Every block names facts that exist, or a `gap`. If nothing changed and there are no comments, stop. Branch `routine/showrunner-SERIES-DATE`, a pull request labelled `routine` and `owner-review`, whose body lists: the owner's comments and the reply to each, what changed per episode, new ideas, research stories opened.

Hard rules, besides AGENTS.md: write only `content/series/plan.json` (and issues); never write facts, events, verdicts, reviews, beats, briefs, scenes or episode files; never change a title, question, number or status; a cliffhanger or callback names only what its facts say.

## Dramaturg: weekly

Decided by the owner on 17 Dec 2026 ([decisions](decisions.md)). Switched on 22 Dec 2026: Saturdays 07:23 Berlin, after the Showrunner. It runs without the library: where an order or a cause rests on a book passage it cannot read, the pull request names the fact, and the sheet claims no more than the fact says. Role: [dramaturg](../.claude/skills/dramaturg/SKILL.md); format: [content](features/series-story/formats.md#beat-sheets-contentbeatsheetsepisodejson).

1. Read [AGENTS.md](../AGENTS.md), [workflow](workflow.md), the [series brief](series-brief.md), [storytelling](storytelling.md) and the role.
2. The series brief is Hannibal's alone; Caesar has his [five rules](../series/caesar/README.md#story).
3. For each series pick **one** piece of work, in this order:
   - the owner's open comments on a beat sheet: a new version that answers them;
   - an approved sheet that new facts touch (the Propose pull requests of the week name them): a new version, only if a fact makes a link stronger, wrong or newly possible, and never for an episode that is `locked` or `published`;
   - the first episode by number, from the one in production (`content/production.json`) to **two after it**, that has a series plan and no sheet for all of its parts. Pass over an episode whose parts have no verified facts yet: name it in the final message.
   If there is nothing, stop without a pull request.
4. Write the sheet, in German, as the role says. A fact it needs and does not find becomes a `lane:research` story, and the sheet does without it.
5. Branch `routine/story-SERIES-EPISODE-vN`; a pull request titled "Beat sheet of episode N, version V", labelled `routine`, whose body holds **the whole sheet as readable text** (shape, stakes, clock, each block's chain and hook), what changed since the last version, and what does not fit the parts' minutes. Never write `approved` and never merge: the sheet merges itself, and the owner's yes comes with the script ([workflow](workflow.md#the-owners-four-yeses-per-episode)). A sheet he has said yes to waits for him.

Hard rules, besides AGENTS.md: write only `content/beatsheets/` and issues; one sheet per series and run.

## Writer: when a beat sheet has no script (defined, not switched on)

Proposed to the owner on 17 Dec 2026, not switched on: the script written by hand from the first sheet (episode 4, Rhône half, [#359](https://github.com/ChrisKre/hannibal-studio/issues/359)) is "ok, not perfect yet" (owner, 22 Dec), so it waits until that script is refined. Until then scripts are written in a thread. Planned as a step after the Dramaturg run: a sheet without a script written from it. Role: [screenwriter](../.claude/skills/screenwriter/SKILL.md).

1. **Stop** if a Writer pull request is still open, or no sheet lacks its script.
2. Write the script from the sheet; a fresh `fact-checker` agent, then the [drama check](design/roles/drama-check.md) by a fresh reader. One revision on their findings, then the `fact-checker` again. An unsupported sentence comes out.
3. A pull request labelled `routine` and `owner-review`: the text as it is spoken, words per part against the minutes, both reports, what was changed because of them.

## Product owner: weekly

Approved by the owner on 7 Dec 2026 in the project thread; it combines the Groom and Audit ideas of the workflow plan. **Switched on 7 Dec 2026, Sundays at 19:47 Berlin; off since 20 Dec**, as a scheduled task of the project, so it can see the library's reading logs. Refined over time in [#96](https://github.com/ChrisKre/hannibal-studio/issues/96) and its open [design page](design/product-owner-routine.md).

It recommends; it does not act. It **creates, closes, relabels or moves nothing** on GitHub and changes no decision until the owner has ticked it. Its pull requests carry the label `owner-review`, so they never merge themselves.

1. Read [AGENTS.md](../AGENTS.md), [vision](vision.md), [decisions](decisions.md), [plan](plan.md), [lanes](lanes.md), [handover](handover.md) and this page; run `npm run status` and `npm run queue`. Read the last report in `docs/product/`.
2. **Apply what the owner ticked** in the last merged report and has not been done yet: create, close, label or move the issues he ticked, exactly as drafted. Nothing he did not tick.
3. **Docs against what was merged.** List the pull requests merged and the issues closed since the last report. For each, check that the docs say it: plan.md (Built, Current step, gates), handover.md, routines.md against the project's scheduled tasks, lanes.md, the command table in [commands.md](commands.md), `docs/design/` pages marked open whose issue was decided, and decisions taken in a thread or an issue but missing from decisions.md or its log. List each gap with the file, the line and the fix.
4. **Issues.** Stale (no activity for 14 days), duplicates, closed by a merged pull request but still open, missing a lane label or a milestone, pull requests that link no issue, `in-progress` without an open pull request, gates waiting for the owner, `discussion` issues waiting on him, and open `contradiction` issues. One line each, with the recommended action.
5. **New issues.** What the plan, the merged work or the routines' pull requests show is missing: a story, a bug, a chore. Each as a draft (title, lane, milestone, acceptance criteria), not created.
6. **Success per milestone.** For the milestone in production and the next one: are its "Done when" criteria in plan.md measurable, and where does each stand? Propose criteria that are missing or vague (what is measured, how, the threshold). The owner approves; a pull request he asks for writes them into plan.md.
7. **Next week's sprint.** The stories to propose to the owner, in order, within his **8 hours a week** of review: estimate his minutes for each gate, `owner-review` pull request and contradiction, and say what is left out to fit.
8. **Health.** The Read and Verify pull requests of the week: runs that failed or stopped, open `routine` pull requests, verdict rates, facts added, the queue's coverage.
9. Write it all to `docs/product/YYYY-MM-DD.md`, actions as checkboxes the owner ticks. Change no other file. `npm run check` and `npm test` must pass. Branch `routine/product-YYYY-MM-DD`, open a pull request labelled `routine` and `owner-review`, whose body is the report's summary: the five things he should decide first, then the rest.
10. **Rewrite the plan's "Built" and "Current step" and the handover** (owner, 26 Dec 2026, [decisions](decisions.md)) from what step 3 found and today's `npm run status`, checked against the code, in a second pull request: branch `routine/handover-YYYY-MM-DD`, labelled `routine` and `owner-review`, those two files only. It says what is built and where things stand; it changes no step, rule or decision. If the last one is still open, leave it and say so.

Stop without a pull request if the last report's pull request is still open; say so in the final message.

## Not routines

The owner's sample and `checked`, storyboards, scenes and films. Routines never touch `content/checks/` or `content/scenes/`, and `content/scripts/` only once the Writer is switched on.
