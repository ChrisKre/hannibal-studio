# Design topic: quality and consistency of the repository

**Status: open.** Workshop 5 of the five workshops the owner ordered on 25 December 2026; mirrored in the discussion [#383](https://github.com/ChrisKre/hannibal-studio/issues/383). The findings are facts about the repository; the changes to rules are proposals until the owner decides ([questions](#questions-for-the-owner)). Measured on `main` at `a06a322`, in a cloud session, on 25 December, with and without the owner's library. Brought up to date on 26 December for the new look ([below](#the-block-style-26-december)).

## The problem

Every agent starts from `AGENTS.md`, the plan and the handover, and is told they are binding or true. By Christmas the plan said there was no film renderer (there is one since 15 Dec), the handover described 6 December, and several rules had been overtaken by the owner's own decisions. An agent that believes them builds the wrong thing or stops for no reason. The owner, too, reads a status with numbers that look worse than they are.

## In short

1. **The content is in better shape than it looks.** With the library, 459 of 460 facts are verified and the reviews of both Rhône scripts are current. The "97 facts not verified" and "lapsed reviews" appear only where the owner's books are missing.
2. **Plan and handover went stale by rule, not by neglect:** only a pull request that ends a plan step may rewrite them, and no step has ended since 6 December.
3. **`main` can be protected now.** The repository is public, so GitHub's protection is free. Until it is on, the rule rests on a hook that misses a plain `git push`.
4. **Some files that carry the owner's yes can merge themselves:** storyboards, releases, the reading queue.
5. **Step 1 lacks one thing**, the silent test. Recommended: run it on the Rhône half and close the milestone.

## The block style, 26 December

The day after this report the owner decided a new look: dark 3D ground from high above, troops as units of blocks ([decisions](../decisions.md), [square-formations](square-formations.md)). It is decided, not built. What that changes here:

- **The findings stand.** Checks, guards, evidence and issues do not depend on the look. The 15 issues closed on 25 December stay closed: none was closed because the painted look had solved it, and the recipes (#74) live on in [#304](https://github.com/ChrisKre/hannibal-studio/issues/304) and [#306](https://github.com/ChrisKre/hannibal-studio/issues/306).
- **Order changes.** Scenes of the Rhône half refined now would be drawn in a look that is being replaced. The script does not depend on the look. Questions 3, 4, 7 and 9 have new recommendations.
- **The rule on identical pictures** is no longer only about a fast preview: today's drawing cannot show the new look, so the film needs a new renderer too. In the [trial](block-renderer-trial.md) the same second gave the same bytes twice on one machine without a graphics card. With one it is not measured.
- **The ground check** ([#382](https://github.com/ChrisKre/hannibal-studio/issues/382)) looks at one point per counter. A block unit covers an area, so its whole area must be checked.
- **Old pictures look current.** Storyboard, element pictures, thumbnail and cards show the painted look. Another pull request marks the pages; until then nobody should read them as the look to build.

## Findings

### What the checks say

| Check | Without the library (GitHub, a fresh clone) | With the library |
|---|---|---|
| `npm run check` | 0 errors, **144** warnings | 0 errors, **37** warnings |
| Facts verified | 362 of 460 | 459 of 460; 1 `partly` (`ebro-mouth-sea-battle`) |
| Events with place and time verified | 97 of 144 | 144 of 144 |
| Review of `rhone-uebergang` | "lapsed" | 118 supported |
| Review of `rhone-uebergang-b` | "lapsed" | 128 supported, 2 partly |
| `npm run status` takes | under 2 s | 19 s (a network folder) |

`npm test`: 295 pass, 0 fail, 0 skipped. The cause of the false numbers: a verdict counts only while its hash matches, and the hash covers the passage's text, which is not there (`verdictOf` in `src/check/content.ts`). `npm run packet -- --unverified` even ends with an error that names the wrong reason. Story [#377](https://github.com/ChrisKre/hannibal-studio/issues/377).

Of the 37 real warnings: 15 events no episode tells, 5 moves too fast to follow in the old half-minute scene, 5 scenes whose ground is not checked because no stage is built here, 4 verifier or checker doubts, 3 elements not released, 2 outlines or scripts behind the facts, and 3 single ones (canvases drawn with older code, episode 4 may move to `review`, episode 4 runs 22.75 minutes).

### Step 1: what is missing

| Part | State |
|---|---|
| 1.7a identical renders, gate G5 ([#15](https://github.com/ChrisKre/hannibal-studio/issues/15)) | Built (PR 342); same bytes with 1, 2 and 3 workers in the cloud. The issue was closed on 22 Dec without a note. Its criterion "runs on the owner's PC" was not tried |
| 1.7b DaVinci hand-off (#16) | Overtaken on 15 Dec: DaVinci is optional. Closed today |
| 1.8 silent test ([#17](https://github.com/ChrisKre/hannibal-studio/issues/17)) | Not done |

| Option | For | Against |
|---|---|---|
| **A. Move the silent test to the Rhône half and close the milestone** (recommended) | The test is run on a film that will be published, in the look it will have. It waits for the block style's renderer | The half minute never gets its test |
| B. Render the half minute on the PC and test it | Step 1 ends as written | The scene breaks the later pace rule in five moves and would have to be reworked for a film nobody will publish |

### Guards and merging

- **`main` is unprotected** (GitHub: "Branch not protected"). The plan said this needs GitHub Pro; that was true while the repository was private. [#378](https://github.com/ChrisKre/hannibal-studio/issues/378).
- **The guard reads text** (`src/check/guard.ts`). I gave it 21 commands. Let through: `git push`, `git push origin`, `git push origin HEAD`, `git -C . push origin main`, `git push --all origin`, `git commit -n`, `npm run -s sign`, `npm run -s release`, a `sed` on a scene file, `cd content && echo … > checks/…`, `git config core.hooksPath /dev/null`. `sign` still needs the owner's terminal, so a signature cannot be faked this way. [#379](https://github.com/ChrisKre/hannibal-studio/issues/379).
- **Locked objects are protected only while Claude edits with its editing tools.** The comments in the code say the check and the pre-commit hook repeat the rule; they do not compare with the version before.
- **The pre-commit hook is not switched on by a clone**, and no document says how.
- **The size rule** calls a change to `content/briefs/`, `content/releases/`, `content/queue.json` and `content/series/plan.json` small, so it could merge itself. No case is known where that happened wrongly. [#380](https://github.com/ChrisKre/hannibal-studio/issues/380).

### Tests and checks that do not test

- **Ground** (ships on water, troops on land) is not checked on GitHub, because stages are not in git. [#382](https://github.com/ChrisKre/hannibal-studio/issues/382).
- **Chrome and ffmpeg tests are skipped, not failed,** where the program is missing: 10 tests.
- **One flaky test** failed `main` on 22 Dec: Chrome was still writing into its temporary folder while the test deleted it. Fixed in this workshop's pull request; I could not make it fail on demand, so the fix is reasoned, not proven (`main` now has its own fix, from PR 425). `src/film/film.ts` and `src/map/stills.ts` delete such folders in the same way and could fail the same way.
- **The links check** ignores anchors and `docs/history/`. By hand: one dead anchor (fixed), 18 dead links in the history (8 fixed; 10 point to pictures and a README of the old build that no longer exist).

### Commands, code and files

- **Every command in the table exists.** I ran 31 forms of 20 commands: 24 worked, 6 stopped because no stage or library is here (or, for `ready`, because the scene is not ready), and `pages` needed over a minute and then worked. `place` and `map -- upriver` stop with a bare Node error instead of naming the missing stage.
- **Little unused code:** `pdfInfo` (`src/library/pdf.ts`) is used nowhere; `realmProblems`, `staleBeats` and `levelFor` are used only by tests. For `realmProblems` that means the realm rule it checks does not run in `npm run check`. Left as they are.
- **`prompt.md`** in the root is the note the rebuild started from. Nothing links to it.
- **Branches:** eleven besides `main`. Eight hold only work whose pull request is merged. **One holds a lost fix:** a Library commit pushed 22 seconds after its pull request had merged itself never reached `main` ([#405](https://github.com/ChrisKre/hannibal-studio/issues/405)). `routine/read-2026-12-14` (30 facts on Cannae) and `routine/read-2026-12-21` (30 facts on Livy 22.8–17) hold runs that later runs replaced; I did not compare them fact by fact. None deleted.
- **The Propose run's stored instructions** (off) still tell it to propose script sentences, which the owner stopped on 17 Dec. They must be changed before it is switched on. `routines.md` is right.

### Rules against practice

The proposed wording goes into [decisions](../decisions.md) only with the owner's word ([#381](https://github.com/ChrisKre/hannibal-studio/issues/381)).

| Rule | Where | What happens | Proposed |
|---|---|---|---|
| At most three lanes are active | `AGENTS.md`, `lanes.md`, `routines.md` | Lifted by the owner on 15 Dec | The plan names the active lanes. *Already changed in `AGENTS.md` and `lanes.md`, since it is decided* |
| Work starts only from a story labelled `ready` | `AGENTS.md`, `lanes.md` | 37 of 103 finished stories never had the label; 7 of those were gates. Mostly the owner said go in a thread | "`ready`, or the owner's word in the thread; the thread then sets the label" |
| Plan "Built" and the handover are written only by a pull request that ends a step | `AGENTS.md`, `lanes.md` | No step has ended since 6 Dec, so both froze | "The weekly Product owner run rewrites both in a pull request of its own" |
| The editor is shaped by corrections, not designed ahead | `plan.md` | The editor was designed as a whole (8 and 15 Dec) and built before the first finished film | "The agent makes the scene, the owner corrects it and may add single things (25 Dec). New editor features come from use in a film in production" |
| No feature without a video that needs it now | `AGENTS.md` | The battle kit and the studio vision have stories for films a year away | Keep it, and hold it: stories without a current film get the milestone of their film and no `ready` |
| Rust only on a measurement (routes over 30 s, terrain over 5 min) | `plan.md`, `decisions.md` | Kept: there is no Rust | Add a case for the editor if Workshop 1 finds one |
| "Same file, same picture" on the same setup | `vision.md`, `AGENTS.md` | Kept for films. The GPU preview the owner wants would not be identical | Decided after the trial's numbers from the owner's PC ([#438](https://github.com/ChrisKre/hannibal-studio/issues/438), [#439](https://github.com/ChrisKre/hannibal-studio/issues/439)) |
| A milestone closes when the owner approves the video | `lanes.md` | The half minute was left open while the next film was made | Close it with the answer on step 1 |
| `review` is reached by itself when no sentence is unsupported | `decisions.md` (7 Dec) | Episode 4 stays at `draft`; the check only asks someone to move it | "`npm run status` says *ready for review*; the status changes with the owner's yes to the Film" |
| Old commands and fields | `evidence.md` (`./studio …`, "No real texts are in the project yet", `where`, `number_from`) | None of it exists | Rewrite those sections |
| The Roman fresco look | `vision.md` | The painted look from 7 Dec, the [block style](square-formations.md) since 26 Dec | Say so. *In the pull request that brings the documents to the block style* |
| A film needs released elements; the owner signs before release | `content.md`, `evidence.md` | 0 of 25 elements and 0 of 30 sounds released, 0 facts signed | Keep. It bites only at the first release, see below |

### Evidence debt

The debt is smaller than "0 of 460 checked" sounds: the owner signs only what a film uses and what is questionable, never all 460.

| # | Do this | Who | Why in this order |
|---|---|---|---|
| 1 | Narrow `ebro-mouth-sea-battle` (only Livy has the surprise), verify again | Research | The one fact below verified |
| 2 | Research [#361](https://github.com/ChrisKre/hannibal-studio/issues/361) and [#285](https://github.com/ChrisKre/hannibal-studio/issues/285) | Research | The refined script needs them |
| 3 | Refine the Rhône half ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)) and point episode 4 at it | Script, Scene | Of the 115 facts the old script "has not seen", the new one already uses 39. 77 belong to the Alps half and the marches, which have no script yet, so the warning stays until that script is written; its story was approved on 26 Dec ([#360](https://github.com/ChrisKre/hannibal-studio/issues/360)) |
| 4 | Place the 15 events no episode tells | Propose, when it runs again | No film waits for them |
| 5 | Sign: **18 questionable facts** in the new Rhône script, and a sample of about 10 | **The owner**, at the Release yes | Before the script is final, a signature could lapse with the next change |

In the whole base, 262 facts are questionable by today's rule (a rival, one modern book alone, ever doubted, read by text recognition). Interpretations are not detected.

### Issues

At the start 93 were open. Closed today, each with a reason and a link: **done** #29, #113, #271, #272; **replaced** #16, #35 (by [#327](https://github.com/ChrisKre/hannibal-studio/issues/327)), #73 (by `npm run elements`), #74 (by [#304](https://github.com/ChrisKre/hannibal-studio/issues/304) and [#306](https://github.com/ChrisKre/hannibal-studio/issues/306)), #284 (by #360 and #375); **merged** #141 into [#55](https://github.com/ChrisKre/hannibal-studio/issues/55), and #275, #277, #278, #279, #280 into [#283](https://github.com/ChrisKre/hannibal-studio/issues/283), which lists what of them is not covered yet. Labels or milestones added: #77, #156, #164, #165, #209.

Left for the other workshops: #1, #34, #241, #246, #296 (Workshop 2); #71, #72, #183, #187 and #222 look largely built or folded in and touch elements (Workshop 3).

### Open discussions and design pages

| Topic | State | Proposed |
|---|---|---|
| [#226](https://github.com/ChrisKre/hannibal-studio/issues/226) series as one story | Decided on 8 Dec, the Showrunner runs | Close; mark the page decided |
| [#199](https://github.com/ChrisKre/hannibal-studio/issues/199) realms over time | The look is decided and built; the yearly map is story [#202](https://github.com/ChrisKre/hannibal-studio/issues/202) | Close into #202 |
| [#178](https://github.com/ChrisKre/hannibal-studio/issues/178) cast lists | Largely built | Decide the rest with Workshop 3 |
| [#104](https://github.com/ChrisKre/hannibal-studio/issues/104) graph database | Decided 7 Dec: only at tens of thousands of facts | Close; the decision keeps it |
| [#96](https://github.com/ChrisKre/hannibal-studio/issues/96) Product owner run | Two reports, nothing ticked in either | Decide with question 5 |
| [#46](https://github.com/ChrisKre/hannibal-studio/issues/46) canon of sources, [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) what a picture may show | Truly open; both matter before the first release | Answer before the Rhône half's Film yes |
| [#143](https://github.com/ChrisKre/hannibal-studio/issues/143), [#144](https://github.com/ChrisKre/hannibal-studio/issues/144), [#167](https://github.com/ChrisKre/hannibal-studio/issues/167), [#243](https://github.com/ChrisKre/hannibal-studio/issues/243), [#244](https://github.com/ChrisKre/hannibal-studio/issues/244) | Open; elements, the map and the campaign map | Look at again with the block style |

Five pages said "not built" about things that are built; their status lines are corrected. Not touched: the pages on the editor (Workshop 2).

## Options for keeping it consistent

| Option | For | Against |
|---|---|---|
| **A. The Product owner run rewrites plan and handover weekly**, in its own pull request (recommended) | It already compares docs with merged work; one writer stays | It must be switched on again; about 10 minutes of the owner's time a week |
| B. Every pull request updates them | Always fresh | Parallel threads collide, the reason for today's rule |
| C. Generate "Built" from the code | Never wrong | Counts only; it cannot say what a thing is for |

## Recommendation

Protect `main` first: five minutes, and it makes the largest gap harmless. Then the honest status (#377) and the size rule (#380), before the nightly runs start again. Close step 1 with option A, and let the weekly run keep plan and handover (option A above).

## Questions for the owner

In the order of what they hold up. *Recommended answers in italics.*

1. **The locked camera key in `rhone-uebergang.json` on your PC, not committed:** keep it, or throw it away? Not looked at yet: this session could not see the PC. It blocks a clean checkout there.
2. **Does the repository stay public?** Everyone can read the scripts before a film is out. *Yes, and protect `main`* ([#378](https://github.com/ChrisKre/hannibal-studio/issues/378)). Private again needs GitHub Pro for the same protection.
3. **Step 1: the silent test on the Rhône half, and milestone 1 closed?** *Yes, once it can be drawn in the block style. Milestone 1 can close now.*
4. **Which lanes work after the workshops?** *Script and Research for episode 4; Map, Scene and Studio app for the block style's renderer and units; Export when a film can be drawn.*
5. **When do Read, Verify, Propose and Product owner start again?** *Product owner now, with plan and handover as its new task. Verify and Read after #377 and #378, reading for the Alps before Cannae. Propose last, with corrected instructions.*
6. **The rule table above: change the rules as proposed?** *Yes, all rows* ([#381](https://github.com/ChrisKre/hannibal-studio/issues/381)).
7. **When are script and scenes of the Rhône half refined** ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375))? *The script now, since it does not depend on the look. The scenes after the block style's renderer, so that they are not made twice. This would split the one pass the owner chose on 22 Dec.*
8. **Close the discussions #104, #199 and #226 as proposed?** *Yes.*
9. **The half-minute scene breaks the pace rule in five moves.** *Leave it as a test scene in the old look and mark it a draft, so it stops warning about a film. Do not carry it over to the block style.*
10. **Test content** ([#19](https://github.com/ChrisKre/hannibal-studio/issues/19), with #20 and #33) has been `ready` since 6 Dec and nobody needed it. *Take `ready` away until a film does.*
11. **Eleven old branches and `prompt.md`:** *delete the branches once the two Read runs are compared and [#405](https://github.com/ChrisKre/hannibal-studio/issues/405) is settled; move `prompt.md` to `docs/history/`.*

## Not done

- Nothing was measured on the owner's PC. The film was not rendered there.
- The scheduled tasks were read, not changed. No code of the checks was changed; the gaps are stories.
- The private pages (Episode pages, gate checks) were not compared with the repository.
- Facts were not judged again; the numbers are the recorded verdicts.
