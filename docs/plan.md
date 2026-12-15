# Plan

The only page that says what is built, what comes next and what is undecided. [vision.md](vision.md) says what the project is for, and [decisions.md](decisions.md) what was settled and why. The old plan is in [history/plan.md](history/plan.md): it describes what was built once, not what exists.

**Current step:** 1, one true half minute. 1.1 (texts), 1.2 (facts) and 1.2b (verification and routines) done and approved. 1.3 (script) approved: draft A. 1.4 (fact checker), 1.5 (map) and 1.6 (scene and preview) done and approved; gates G1 to G4 closed by the owner (6 Dec). Next 1.7 (film). Gate G6 (book ingest trusted) closed by the owner on 6 Dec: Research may use the owner's books.

Milestones are videos; each lane works its own track of stories inside them on GitHub ([milestones](https://github.com/ChrisKre/hannibal-studio/milestones)). Lanes run in parallel; since 15 Dec **Studio app is active**, building the studio in several parallel threads, **and Export and Scene for the finished film** ([finished-film](design/finished-film.md)), and the limit of three is lifted (all other lanes paused, nightly routines running; [decisions](decisions.md)) ([lanes](lanes.md), [decisions](decisions.md)). A lane stops at each **gate** until the owner approves; other lanes go on.

| Gate | Lane that waits | Waits for |
|---|---|---|
| G1 Verifier trusted (step 1.2b) | Script | The owner's approval of 1.2b |
| G2 Script approved (1.3) | Script fact checker, Scene | The German beats, read aloud |
| G3 Map look approved (1.5) | Scene (final look) | Stills of the stage |
| G4 Scene approved (1.6) | Export | The preview of the half minute |
| G5 Film identical (1.7) | Silent test | Two renders with the same bytes (measured) |
| G6 Book ingest trusted (one per book) | Research on that book | About 10 pages compared with their images. *The Punic Wars* approved; *Roman Warfare*, the thesis and both Hoyos books wait (#84–#87) |
| G7 Alps facts ready | The Alps script | Every fact the outline needs verified, contradictions decided |

A lane does not wait for a gate before its own work: it builds against the formats with invented test content ([evidence](evidence.md#test-content)). Only the hand-over waits.

## Built

As of 5 Dec 2026:

- **Harness:** `AGENTS.md`, with `CLAUDE.md` importing it. `npm run check | status | compare | packet | verdict | sources | library | sign` and `npm test` (16 tests, on invented texts in temporary folders). Claude Code hooks (`.claude/settings.json`): status at session start, a guard before edits and shell commands, a check after edits. A git pre-commit hook (`.githooks/`) runs the full check and the tests. GitHub Actions runs both on every push and pull request.
- **Library:** seven free documents in `library/free/` (Polybius 3.50–56 in Paton, Shuckburgh and Greek; Strabo 4.6 in Jones and Greek; Livy 21.31–38 in Foster and Latin), rebuilt from pinned, hashed downloads. 39 source entries.
- **Facts:** 33 in `content/facts/`, all `compared` and `verified`, none `checked` yet. Two rival pairs, two open questions.
- **Agents and skills:** the `research` skill; the `fact-verifier` agent, which sees only `npm run packet`.
- **Routines:** two cloud scheduled tasks on the GitHub repository, described in [routines.md](routines.md): Verify daily at 06:00 and Grow on Mondays at 03:00 (Berlin). Their pull requests are labelled `routine` and merge themselves when the check passes and no `contradiction` is raised.
- **Formats** in [content.md](content.md): documents, sources, facts, checks, verdicts, scripts.
- **Workflow** (6 Dec): lanes and shared-file owners in [lanes.md](lanes.md); GitHub issue templates (story, bug, contradiction, chore), labels, one milestone per step, a pull request template. The size rule labels pull requests `small` (merge themselves) or `owner-review`; the guard refuses pushes to `main` and merges; `npm run check` also checks links in the docs and the command table.

- **Script:** `content/scripts/alpen-30s-a.json`, approved by the owner (step 1.3). Drafts B and C stay beside it, unused.
- **Fact checker:** the `fact-checker` agent, which sees only `npm run script-packet`; its report goes in through `npm run review` to `content/reviews/`. Planted test copies in `tests/planted/`.

- **Map (step 1.5, approved):** `npm run map -- fetch | build | stills` ([map.md](map.md)). Eight GLO-30 files (heights and water masks for 6–8 E, 44–46 N), the licence and the product handbook, recorded with hashes in `data/provenance.json`. A GeoTIFF reader on `node:zlib` (no packages). The Alps stage (`data/map/alps.json`): 90 × 50.6 km, transverse Mercator, relief at 20 m, rivers from the heights, the saddle at Col Clapier found in the heights. Builds in about 40 s; two builds and two renders are identical. 27 tests.

- **Scene and preview (step 1.6, approved 6 Dec, gate G4):** `npm run map -- route` finds the route as a least-cost path over the measured heights (Bramans to the derived saddle at Col Clapier), labelled as one theory. `content/scenes/alpen-30s-a.json` takes its times from the beats of script A; the danger, relief and night moods; `npm run scene -- times | stills`. `npm run preview` serves a read-only page: the stage with pan and zoom, a time slider, play, the beats, stills of any second. 37 tests.

There is no film renderer yet.

## Steps

### 1. One true half minute (milestone "1 Half minute")

From the ambush to the top of the pass, using only Polybius 3.50–56 and a map of the western Alps. About 30 seconds, so about 65 German words in 4 to 6 beats.

| Task | Result |
|---|---|
| 1.1 Texts ✔ | Polybius 3.50–56 in three witnesses: Paton (cited), Shuckburgh (second English), Büttner-Wobst's Greek (arbiter). Rivals: Strabo 4.6 (Jones, Meineke's Greek) and Livy 21.31–38 (Foster, Latin). Rebuilt with `npm run library -- rebuild` from pinned, hashed downloads |
| 1.2 Facts ✔ | 33 facts from Polybius 3.50–54, with rivals from Livy and Strabo, all `compared`; `research` skill written. Each claim the half minute needs, `compared`, with its words, rivals and open questions. Fix the old flaws on the way: the date on the pass (compute the setting of the Pleiades for 218 BC rather than borrow a date), "never names the pass" (Strabo 4.6.12), and "along the Isère" (not in the Greek) |
| 1.2b Verification and routines ✔ | `verified` status; the fact-verifier run by hand on all 33 facts with 4 planted errors (all caught; 5 partly-supported facts fixed, 33/33 verified); GitHub Actions with auto-merge for routine pull requests; `contradiction` issues; Verify and Grow switched on 5 Dec. See [decisions](decisions.md) |
| 1.3 Script ✔ | German beats, each with something visible. Read aloud. **Owner approves**. Draft A (`content/scripts/alpen-30s-a.json`), 5 beats, 68 words, about 31–35 s; B and C kept unused |
| 1.4 Fact checker ✔ | `.claude/agents/fact-checker.md`. It sees only the script and the passages. It must find no unsupported sentence in the real script, and catch three errors planted in a copy. Result: real script 0 unsupported (9 supported, 2 partly); planted copy: all three flagged, the night attack and men-for-animals as unsupported, the snow-storm only as partly. After the owner's rewording: 10 supported, 1 partly (the snow) |
| 1.5 Map ✔ | GLO-30 tiles for the stage, recorded in `data/provenance.json`, turned into relief and painted in the fresco style (`style.ts`). Rivers derived from the measured heights. **Owner sees stills**. Four stills in `renders/map/alps` (overview with notes, stage, ascent, pass); the owner took every recommendation ([decisions](decisions.md)) |
| 1.6 Scene and preview ✔ | One scene file with times from beats, the route dashed as one theory, the danger mood. A read-only preview page: play button, time slider, beat list. No editing yet. Approved by the owner (gate G4, 6 Dec) |
| 1.7 Film | Frames from Chrome (GPU off) as Blobs, ffmpeg with fixed threads, 720 units on the short side. Two renders give the same bytes |
| 1.8 Silent test | Someone watches without sound and says what happened |

**Done when:** every sentence is `compared`; the fact checker finds no unsupported sentence and catches three planted errors; two renders are identical; a person who watches without sound can say what happened.

### 2. The whole Alps video (milestone "2 Alps video")

About 20 minutes, from the Rhône to the Po (episodes 4 and 5 of the series outline in one, decided 7 Dec; [decisions](decisions.md)). The owner's own books come in through the **Library** lane (Word, PDF, scans and photos, in the private library on the owner's PC), so that Research has enough to write the facts this video needs. Adds what it needs and nothing else: a campaign map, the port of `travel.rs`, the army card, the other moods, the test viewer, the description with sources and credits, and a German narration voice made by the studio (text-to-speech), with beat lengths taken from the generated audio.

It also adds the studio app's editor, built from the owner's corrections to the step 1 preview: a scene list, an inspector for labels, popups, captions and camera, then the timeline; and the hand-off to DaVinci (clips, subtitles, a timeline file). Before the editor is built, the open questions in [agent-scene-authoring](design/agent-scene-authoring.md) are settled with the owner, because what the editor is for depends on how much of a scene an agent makes.

The Alps video is the first **episode** with a status (`outline`, `draft`, `review`, `locked`, `published`), its own private page, and a **visual brief** (storyboard) the owner approves before the scene; the narration is made by the Export lane. The way from script to release, step by step, is in [episode-pages-and-pipeline](design/episode-pages-and-pipeline.md#part-3-from-script-to-published-video) (decided 7 Dec, stories [#112](https://github.com/ChrisKre/hannibal-studio/issues/112)–[#116](https://github.com/ChrisKre/hannibal-studio/issues/116)).

Later videos aim at 20 to 40 minutes, planned from the owner's review time per minute measured on this one ([decisions](decisions.md)).

**Done when:** every fact it uses is verified, every contradiction is resolved, the owner's random sample of about 10 facts has passed, the owner has approved every questionable fact it uses, all data licences are cleared, the description lists sources and credits, and five people who do not know the project have watched it. Their reactions decide what is built next.

### 3. Cannae

Troops as tiles, scenery, the battle. Its choreography (`history/content/scenes/cannae.json`) is unverified.

**Done when:** it needed clearly fewer corrections than the Alps.

## Rules that decide later work

- **Rust** comes in only on a measurement: routing every march takes over 30 s, building the terrain over 5 min, or the simulation returns.
- **The editor** comes in step 2 and is shaped by the owner's corrections to the step 1 preview, not designed ahead of them.
- **Skills** (`research`, `script`, `scene`, `film-review`) are written only after their work has been done once by hand. The first three after step 1, `film-review` after the first draft film.

## Left out until a video needs it

The staff and command styles. Calculated terrain and erosion. E-book ingest. Imports of places and roads. Scenery, troop tiles and crowds. 3D, simulation, shorts, transparent films. An MCP server. The owner's sample command (`npm run sample`), needed before step 2 is done.

## Waiting for the owner

| Question | Assumed for now | Needed by |
|---|---|---|
| `poebene` #2 is only partly supported ("bei Livius erst am nächsten Morgen"): reword, or keep as a warning | Kept as a warning | Step 1.8 |
| Length of the half minute: 39.1 s at 130 words a minute (plan: about 30 s) | Accepted for step 1 | Step 1.8 |
| Which German voice the studio speaks with (text-to-speech engine, voice, licence) | Chosen in step 2, shown to the owner as samples | Step 2 |
| Signed commits for `content/checks/` | Terminal-only `sign` | Before publishing |
| Scenes made by an agent: what the editor is for, which commands and skills the agent gets ([agent-scene-authoring](design/agent-scene-authoring.md)) | Open; findings collected from step 1.6 | Before the editor in step 2 |
| GitHub Pro, so `main` can be protected and reviews required | Free plan; agents are told never to push to `main` or merge | Before a routine merges code |
