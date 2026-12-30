# Plan

The only page that says what is built, what comes next and what is undecided. [vision.md](vision.md) says what the project is for, and [decisions.md](decisions.md) what was settled and why. The old plan is in [history/plan.md](history/plan.md): it describes what was built once, not what exists.

**Current step:** 2, the whole Alps video, on its pilot: the Rhône half of episode 4. Its script, `rhone-uebergang-d`, is good (owner, 30 Dec) and its two scenes play it ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)). Tempo and basic fights come first ([#503](https://github.com/ChrisKre/hannibal-studio/issues/503)); then comes the first finished film ([#336](https://github.com/ChrisKre/hannibal-studio/issues/336)). The script of the Alps half, `alpenuebergang-a`, is good too (owner, 30 Dec); it has no scenes yet. Caesar and the map explainers have [start pages](../AGENTS.md) of their own.

Milestones are videos; each holds the stories its film needs ([milestones](https://github.com/ChrisKre/hannibal-studio/milestones)). Lanes are labels and none is switched on or off ([lanes](lanes.md), owner, 27 Dec). Work stops at each **gate** until the owner approves; other work goes on.

| Gate | State | Holds up |
|---|---|---|
| G1 Verifier trusted (1.2b), G2 Script (1.3), G3 Map look (1.5), G4 Scene (1.6) | Closed by the owner, 6 Dec | — |
| G5 Film identical (1.7) | Built and measured in the cloud: the same bytes with 1, 2 and 3 workers (PR 342). [#15](https://github.com/ChrisKre/hannibal-studio/issues/15) was closed on 22 Dec; a run on the owner's PC was not tried | Silent test (on the Rhône half) |
| G6 Book ingest trusted (one per book) | *The Punic Wars* (6 Dec) and *Hannibal's Dynasty* (7 Dec) approved; *Roman Warfare*, the Smith thesis and *Mastering the West* wait ([#84](https://github.com/ChrisKre/hannibal-studio/issues/84), [#85](https://github.com/ChrisKre/hannibal-studio/issues/85), [#87](https://github.com/ChrisKre/hannibal-studio/issues/87)) | Research on those books |
| G7 Alps facts ready | Open ([#30](https://github.com/ChrisKre/hannibal-studio/issues/30)) | The script of the Alps half |

An episode also has the owner's **four yeses** (Story, Storyboard, Film, Release): [workflow](workflow.md).

Nobody waits for a gate before their own work: they build against the formats with invented test content ([evidence](evidence.md#test-content)). Only the hand-over waits.

## Built

What exists, without counts: `npm run status` prints today's, and [commands.md](commands.md) lists every command.

- **Harness:** the evidence check, the guards and hooks, the size rule, small pull requests that merge themselves, GitHub Actions on every pull request.
- **Library and facts:** free texts in translation and in Greek or Latin, the owner's books in the private library, facts with verdicts, events, a query index, the reading queue. No fact is signed by the owner yet.
- **Series:** for Hannibal a series plan, a beat sheet and a script for each of the 30 episodes; only the story of episode 4 has a recorded yes. All are drafts.
- **Map, scenes, look:** the stages `alps`, `rhone`, `rhone-crossing` and `campaign`, and two scenes for the Rhône half, in the block style ([what is built, what is not](features/renderer/README.md)). No element is released by the owner.
- **Studio app:** the preview with the evidence lens, the scene editor, the agent's tools, takes and corrections, the private Episode pages.
- **Film:** `npm run film` with intro, title, chapter cards and end screen; the studio's German voice, sounds, music, a measured mix; titles, thumbnails and a sources page.
- **Not built:** the release command ([#327](https://github.com/ChrisKre/hannibal-studio/issues/327)); a finished film from end to end ([#336](https://github.com/ChrisKre/hannibal-studio/issues/336)); test content ([#19](https://github.com/ChrisKre/hannibal-studio/issues/19)); what blocks cannot draw yet ([renderer](features/renderer/README.md#known-weak-points)).
- **Routines:** which run and which do not stands in the [workflow](workflow.md#the-routines).

## Steps

### 1. One true half minute (milestone "1 Half minute") ✔

Closed by the owner on 26 Dec 2026, without the silent test, which moved to step 2.

From the ambush to the top of the pass, using only Polybius 3.50–56 and a map of the western Alps. About 30 seconds, so about 65 German words in 4 to 6 beats.

| Task | Result |
|---|---|
| 1.1 Texts ✔ | Polybius 3.50–56 in three witnesses: Paton (cited), Shuckburgh (second English), Büttner-Wobst's Greek (arbiter). Rivals: Strabo 4.6 (Jones, Meineke's Greek) and Livy 21.31–38 (Foster, Latin). Rebuilt with `npm run library -- rebuild` from pinned, hashed downloads |
| 1.2 Facts ✔ | 33 facts from Polybius 3.50–54, with rivals from Livy and Strabo, all `compared`; `research` skill written. Each claim the half minute needs, `compared`, with its words, rivals and open questions. Fix the old flaws on the way: the date on the pass (compute the setting of the Pleiades for 218 BC rather than borrow a date), "never names the pass" (Strabo 4.6.12), and "along the Isère" (not in the Greek) |
| 1.2b Verification and routines ✔ | `verified` status; the fact-verifier run by hand on all 33 facts with 4 planted errors (all caught; 5 partly-supported facts fixed, 33/33 verified); GitHub Actions with auto-merge for routine pull requests; `contradiction` issues; Verify and Grow switched on 5 Dec. See [decisions](decisions.md) |
| 1.3 Script ✔ | German beats, each with something visible. Read aloud. **Owner approves**. Draft A (`content/scripts/alpen-30s-a.json`), 5 beats, 68 words, about 31–35 s; B and C unused, removed on 26 Dec |
| 1.4 Fact checker ✔ | `.claude/agents/fact-checker.md`. It sees only the script and the passages. It must find no unsupported sentence in the real script, and catch three errors planted in a copy. Result: real script 0 unsupported (9 supported, 2 partly); planted copy: all three flagged, the night attack and men-for-animals as unsupported, the snow-storm only as partly. After the owner's rewording: 10 supported, 1 partly (the snow) |
| 1.5 Map ✔ | GLO-30 tiles for the stage, recorded in `data/provenance.json`, turned into relief and painted in the fresco style (`style.ts`). Rivers derived from the measured heights. **Owner sees stills**. Four stills in `renders/map/alps` (overview with notes, stage, ascent, pass); the owner took every recommendation ([decisions](decisions.md)) |
| 1.6 Scene and preview ✔ | One scene file with times from beats, the route dashed as one theory, the danger mood. A read-only preview page: play button, time slider, beat list. No editing yet. Approved by the owner (gate G4, 6 Dec). The scene was removed on 26 Dec with the old look |
| 1.7 Film ✔ | Frames from Chrome (GPU off) as Blobs, ffmpeg with fixed threads, 720 units on the short side. Two renders give the same bytes. Built 15 Dec (`npm run film`), measured in the cloud, not on the owner's PC |
| 1.8 Silent test, moved | Someone watches without sound and says what happened. Done on the Rhône half, once its scenes play the refined script ([#17](https://github.com/ChrisKre/hannibal-studio/issues/17)) |

**Done when:** every sentence is `compared`; the fact checker finds no unsupported sentence and catches three planted errors; two renders are identical. (The fifth criterion, the silent test, moved to step 2.)

### 2. The whole Alps video (milestone "2 Alps video")

About 20 minutes, from the Rhône to the Po (episodes 4 and 5 of the series outline in one, decided 7 Dec; [decisions](decisions.md)). The owner's own books come in through the **Library** lane (Word, PDF, scans and photos, in the private library on the owner's PC), so that Research has enough to write the facts this video needs. Adds what it needs and nothing else: a campaign map, the port of `travel.rs`, the army card, the other moods, the test viewer, the description with sources and credits, and a German narration voice made by the studio (text-to-speech), with beat lengths taken from the generated audio.

It also adds the studio app's editor, built from the owner's corrections to the step 1 preview: a scene list, an inspector for labels, popups, captions and camera, then the timeline; since 15 Dec the studio delivers the finished film itself, and DaVinci is optional ([decisions](decisions.md)). What the editor is for is settled: the agent makes the whole scene first (15 Dec); the owner corrects it and may add single things (25 Dec). The editor is built (15 and 22 Dec); its speed, use and next steps are the subject of the December workshops, and the [block style](features/encounters/README.md) asks for a 3D ground in editor and film.

The Alps video is the first **episode** with a status (`outline`, `draft`, `review`, `locked`, `published`), its own private page, and a **visual brief** (storyboard) the owner approves before the scene; the narration is made by the Export lane. The way from script to release, step by step, is in [workflow](workflow.md#the-steps) (stories [#112](https://github.com/ChrisKre/hannibal-studio/issues/112)–[#116](https://github.com/ChrisKre/hannibal-studio/issues/116)).

Later videos aim at 20 to 40 minutes, planned from the owner's review time per minute measured on this one ([decisions](decisions.md)).

**Done when:** every fact it uses is verified, every contradiction is resolved, the owner's random sample of about 10 facts has passed, the owner has approved every questionable fact it uses, all data licences are cleared, the description lists sources and credits, someone who watched the Rhône half without sound could say what happened, and five people who do not know the project have watched the video. Their reactions decide what is built next.

### 3. Cannae

Troops as units of blocks ([block style](features/encounters/README.md)), scenery, the battle. Its choreography is written new, from facts.

**Done when:** it needed clearly fewer corrections than the Alps.

## Rules that decide later work

- **Rust** comes in only on a measurement: routing every march takes over 30 s, building the terrain over 5 min, or the simulation returns.
- **The editor:** the agent makes the scene, the owner corrects it and may add single things (25 Dec). New editor features come from use in a film in production.
- **A story without a current film** gets the milestone of its film and waits for the owner's word.
- **Skills** (`research`, `script`, `scene`, `film-review`) are written only after their work has been done once by hand. The first three after step 1, `film-review` after the first draft film.

## Left out until a video needs it

The staff and command styles. Calculated terrain and erosion. E-book files (`.epub`). Imports of roads. Crowds. A tilted camera, simulation, shorts, transparent films. The owner's sample command (`npm run sample`), needed before step 2 is done.

## Waiting for the owner

| Question | Assumed for now | Needed by |
|---|---|---|
| `poebene` #2 is only partly supported ("bei Livius erst am nächsten Morgen"): reword, or keep as a warning | Kept as a warning | Only if the half minute is ever published, which nothing plans |
| Length of the half minute: 39.1 s at 130 words a minute (plan: about 30 s) | Accepted for step 1 | Only if the half minute is ever published, which nothing plans |
| When the Product owner run starts again | It stays off | The owner says |
| Signed commits for `content/checks/` | Terminal-only `sign` | Before publishing |
