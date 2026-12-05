# Plan

The only page that says what is built, what comes next and what is undecided. [vision.md](vision.md) says what the project is for, and [decisions.md](decisions.md) what was settled and why. The old plan is in [history/plan.md](history/plan.md): it describes what was built once, not what exists.

**Current step:** 1, one true half minute. 1.1 (texts) and 1.2 (facts) done; next 1.3 (script).

Work stops after each step until the owner approves.

## Built

Only the harness, on 5 Dec 2026:

- `AGENTS.md`, with `CLAUDE.md` importing it.
- `npm run check`, `npm run status`, `npm run sign` and `npm test` (11 tests, on invented texts in temporary folders).
- Claude Code hooks (`.claude/settings.json`): status at session start, a guard before edits and shell commands, a check after edits. A git pre-commit hook (`.githooks/`) runs the full check and the tests.
- The formats in [content.md](content.md): documents, sources, facts, checks, scripts.

There is no map, no renderer, no text, no fact and no script.

## Steps

### 1. One true half minute

From the ambush to the top of the pass, using only Polybius 3.50–56 and a map of the western Alps. About 30 seconds, so about 65 German words in 4 to 6 beats.

| Task | Result |
|---|---|
| 1.1 Texts ✔ | Polybius 3.50–56 in three witnesses: Paton (cited), Shuckburgh (second English), Büttner-Wobst's Greek (arbiter). Rivals: Strabo 4.6 (Jones, Meineke's Greek) and Livy 21.31–38 (Foster, Latin). Rebuilt with `npm run library -- rebuild` from pinned, hashed downloads |
| 1.2 Facts ✔ | 33 facts from Polybius 3.50–54, with rivals from Livy and Strabo, all `compared`; `research` skill written. Each claim the half minute needs, `compared`, with its words, rivals and open questions. Fix the old flaws on the way: the date on the pass (compute the setting of the Pleiades for 218 BC rather than borrow a date), "never names the pass" (Strabo 4.6.12), and "along the Isère" (not in the Greek) |
| 1.2b Verification and routines (verifier ✔, 33/33 verified; routines written, not switched on) | `verified` status, the fact-verifier agent run once by hand with planted errors, GitHub Actions with auto-merge for routine pull requests, `contradiction` issues, then the scheduled routines. See [decisions](decisions.md) |
| 1.3 Script | German beats, each with something visible. Read aloud. **Owner approves** |
| 1.4 Fact checker | `.claude/agents/fact-checker.md`. It sees only the script and the passages. It must find no unsupported sentence in the real script, and catch three errors planted in a copy |
| 1.5 Map | GLO-30 tiles for the stage, recorded in `data/provenance.json`, turned into relief and painted in the fresco style (`style.ts`). Rivers derived from the measured heights. **Owner sees stills** |
| 1.6 Scene and preview | One scene file with times from beats, the route dashed as one theory, the danger mood. A preview page with a time slider |
| 1.7 Film | Frames from Chrome (GPU off) as Blobs, ffmpeg with fixed threads, 720 units on the short side. Two renders give the same bytes |
| 1.8 Silent test | Someone watches without sound and says what happened |

**Done when:** every sentence is `compared`; the fact checker finds no unsupported sentence and catches three planted errors; two renders are identical; a person who watches without sound can say what happened.

### 2. The whole Alps video

8 to 10 minutes, from New Carthage to the Po. Adds what it needs and nothing else: a campaign map, the port of `travel.rs`, the army card, the other moods, the test viewer, the description with sources and credits, and a German narration voice made by the studio (text-to-speech), with beat lengths taken from the generated audio.

**Done when:** every fact it uses is verified, every contradiction is resolved, the owner's random sample of about 10 facts has passed, all data licences are cleared, the description lists sources and credits, and five people who do not know the project have watched it. Their reactions decide what is built next.

### 3. Cannae

Troops as tiles, scenery, the battle. Its choreography (`history/content/scenes/cannae.json`) is unverified.

**Done when:** it needed clearly fewer corrections than the Alps.

## Rules that decide later work

- **Rust** comes in only on a measurement: routing every march takes over 30 s, building the terrain over 5 min, or the simulation returns.
- **An editor** is proposed only when the owner's corrections show what it must do.
- **Skills** (`research`, `script`, `scene`, `film-review`) are written only after their work has been done once by hand. The first three after step 1, `film-review` after the first draft film.

## Left out until a video needs it

The editor and time bar. The staff and command styles. Calculated terrain and erosion. PDF, scan and e-book ingest. Imports of places and roads. Scenery, troop tiles and crowds. 3D, simulation, shorts, transparent films, rough cuts. An MCP server. Scheduled agents.

## Waiting for the owner

| Question | Assumed for now | Needed by |
|---|---|---|
| Which German voice the studio speaks with (text-to-speech engine, voice, licence) | Chosen in step 2, shown to the owner as samples | Step 2 |
| The tone of the narration | The two style samples in [step-0-report.md](step-0-report.md) | 1.3 |
| Signed commits for `content/checks/` | Terminal-only `sign` | Before publishing |
