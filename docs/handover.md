# Handover

Rewritten at the end of every session. Last: 5 Dec 2026.

## Where things stand

Steps 1.1 (texts) and 1.2 (facts) are done. **1.2b (verification and routines) is done, waiting for the owner's approval**: 33/33 facts verified, and both routines are switched on. Next: 1.3 (the German script for the half minute). See [plan.md](plan.md).

**Exists:**
- The harness: `npm run check | status | compare | packet | verdict | sources | library | sign`, `npm test` (16 tests), Claude Code hooks, git pre-commit, GitHub Actions (check, tests, auto-merge for `routine` pull requests without `contradiction`). Labels `routine` and `contradiction` exist.
- Seven free documents in `library/free/` with 39 source entries: Polybius 3.50–56 (Paton, Shuckburgh, Greek), Strabo 4.6 (Jones, Greek), Livy 21.31–38 (Foster, Latin).
- **33 facts**, all `compared`; `verified` status shown by `npm run status`. None `checked` yet.
  - Rival pairs: `view-of-italy` vs `livy-view-on-the-march`; `baggage-in-front` vs `livy-column-order`.
  - Open questions: `pleiades-calendar-open`, `taurini-clause-open`.
- The `research` skill, the `fact-verifier` agent (`.claude/agents/`), the routines described in [routines.md](routines.md).

**Routines (cloud scheduled tasks, Opus, no connectors):** Verify daily 06:00 Berlin (https://claude.ai/code/routines/trig_013VJdBtxPSvNdaUq3MDka52), Grow Mondays 03:00 Berlin (https://claude.ai/code/routines/trig_01KN4QGgLaP7najBYyXQeLcK). Their prompts repeat docs/routines.md; change both together. Debug a run with RemoteTrigger list_runs and get_run_log.

**Does not exist:** the owner's sample command, script, scene, map, renderer, script fact-checker.

**Git:** `main` on private GitHub. Committed and pushed up to 1.2b (64d9e29).

## The verifier's first runs

- Run 1: 33 real facts, anonymised, plus 4 planted errors. **All 4 planted errors judged unsupported.** 28 real facts supported, 5 partly, all fair: a merged order of events (`column-attacked`) and four hooks that said more than their passages. One miscopied hash was refused by `npm run verdict`, as designed.
- Fixed: claims narrowed, hooks softened, missing quotes added; re-compared. Run 2 (fresh verifier): 5 of 6 supported; `livy-pass-disagreement`'s hook still overstated (*volgo* is common belief, not "most writers"). Narrowed again; run 3: supported. **All 33 facts are now verified.**
- The verifier also noticed that in 3.53.5 it is the animals (ταῦτα) that get out of the ravine over the night. The claim's "they" is vague; a script must not say Hannibal's men struggled all night.

## What the facts changed

- **The "storm" on the summit is in neither writer.** Polybius has snow already lying on the summit, and a fresh fall on the way down (3.54.8). Livy has a fall of snow (*nivis casus*), which Foster's English inflates to a "snow-storm". A storm mood there needs `without_fact` or to say "Livius", and should show snow, not a tempest.
- **The white rock** (λευκόπετρον, 3.53.5) is a landmark Polybius names; Paton hides it as "bare rocks".
- **Polybius and Livy put the view of Italy in different places**: Polybius on the summit, at a gathering; Livy on a promontory the next morning. A script using it must say whose version.
- **The column order differs**: Polybius has pack-train and cavalry in front, the infantry behind; Livy has elephants and cavalry in front.
- **The Allobroges first held back at daylight**, and attacked only afterwards (3.51.1–2).
- Polybius 3.54.4: the descent cost nearly as many as the ascent. "Along the Isère" is not in the Greek. Strabo reports Polybius naming a pass through the Taurini.

## Machine

Windows 11, NVIDIA RTX 3080, 24 logical cores, Node 22.20, ffmpeg 8.1.2, Python 3.14. No Rust. Downloads are cached in `data/cache/downloads`.

## Known traps

- `content/checks/` and `content/verdicts/` are guarded. The guards block edits and shell commands that even mention those paths.
- The `fact-verifier` agent type may not be loaded in a session that started before the file existed. Then give a general-purpose agent the file's instructions verbatim, and the packet path only.
- Verifiers miscopy hashes now and then; `npm run verdict` refuses those. Re-run that fact.
- Do not trust `history/content/`: it was all written from memory.
- Never write code through escaped strings in a shell heredoc: backslashes get lost. Use the Write tool.
- Changing a fact's quotes or hook lapses `compared` and its verdict (as intended). Run `npm run compare -- FACT`, then verify again.
- Facts written by a Node script bypass the editing hooks. Always run `npm run check` afterwards; the pre-commit hook does too.

## Open questions

- Which text-to-speech voice (step 2): engine, voice, and a licence that allows monetised videos.
- The owner's sample: about 10 facts per video. Proposed for now: the facts the 1.3 script uses.

## Next

1. Read the first routine pull requests: are the summaries readable, are the fixes sound?
2. Step 1.3: a German script of about 65 words in 4 to 6 beats, from the ambush to the summit, resting only on verified facts, each beat with something visible. The owner approves it. Then 1.4.
