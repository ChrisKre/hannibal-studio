# Handover

Rewritten at the end of every session. Last: 5 Dec 2026 (second session).

## Where things stand

Steps 1.1, 1.2, 1.2b and **1.3 are done and approved** by the owner (5 Dec). Tone: **dramatic, with a few explaining lines** ([decisions](decisions.md)). The owner took **draft A as written** and kept B and C. **Step 1.4 (fact checker) is done and approved** (6 Dec), with the owner's two rewordings of script A (5 Dec; reviewed again: 10 supported, 1 partly). Next: 1.5 (map). See [plan.md](plan.md).

**Exists:**
- The harness: `npm run check | status | compare | packet | verdict | script-packet | review | sources | library | sign`, `npm test` (17 tests), Claude Code hooks, git pre-commit, GitHub Actions (check, tests, auto-merge for `routine` pull requests without `contradiction`). Labels `routine` and `contradiction` exist.
- **The `fact-checker` agent** (`.claude/agents/fact-checker.md`). It reads only `npm run -s script-packet -- SCRIPT|FILE`: each beat's sentences plus the full passages behind its facts, with no script name, claims, quoted words or `see`. `npm run review -- FILE` records its report in `content/reviews/` (guarded like verdicts; the script is found by hash; every sentence must be judged). `status` lists each script's review.
- Seven free documents in `library/free/` with 39 source entries: Polybius 3.50–56 (Paton, Shuckburgh, Greek), Strabo 4.6 (Jones, Greek), Livy 21.31–38 (Foster, Latin).
- **33 facts**, all `compared` and verified. None `checked` yet.
  - Rival pairs: `view-of-italy` vs `livy-view-on-the-march`; `baggage-in-front` vs `livy-column-order`.
  - Open questions: `pleiades-calendar-open`, `taurini-clause-open`.
- **The script**: `content/scripts/alpen-30s-a.json` (approved), and the unused drafts B and C. **Reviewed**: 9 sentences supported, 2 partly, 0 unsupported. `npm run check` gives 0 errors and those 2 warnings.
- The `research` skill, the `fact-verifier` agent (`.claude/agents/`), the routines described in [routines.md](routines.md).

**Routines (cloud scheduled tasks, Opus, no connectors):** Verify daily 06:00 Berlin (https://claude.ai/code/routines/trig_013VJdBtxPSvNdaUq3MDka52), Grow Mondays 03:00 Berlin (https://claude.ai/code/routines/trig_01KN4QGgLaP7najBYyXQeLcK). No routine pull request existed yet at the start of this session. Their prompts repeat docs/routines.md; change both together.

**Does not exist:** the owner's sample command, map, scene, renderer. Pictures (`see`) are not checked by anyone yet: that comes with the scene.

**Git:** `main` on private GitHub, pushed up to 2a5507b. This session's changes are **not committed**: the owner has not asked.

## Step 1.4: the fact checker's first runs

Two fresh general-purpose agents were given the fact-checker's instructions word for word (the agent type was not loaded in this session), each with one packet: one for script A, one for a copy with three planted errors (`tests/planted/`). Neither knew which it had.

- **Real script A: 0 unsupported**, 9 supported, 2 `partly`:
  - `angriff` #1 "Am Morgen greifen sie doch an.": 3.51 puts only the noticing at daylight; the attack comes "afterwards", time not given.
  - `berg` #1 "Die meisten Tiere tötet nicht der Feind, sagt Polybius.": the Greek is a comparison ("not so much by the men as by the places"), about losses in general, chiefly animals. "Die meisten" and "nicht" are stronger.
- **Planted copy: all 3 flagged.** The night attack and "Männer" for animals were `unsupported`. The snow-storm was only `partly` (snow yes, storm no): a warning, not an error. There were no false alarms.
- **Proposed rewording for the owner** (not applied, because the owner approved A's wording; changing it lapses the review, so the checker must read it again):
  - `angriff` #1: "Dann greifen sie doch an."
  - `berg`: "Vor allem Pferde und Lasttiere gehen verloren. Weniger durch den Feind, sagt Polybius – mehr durch den Berg."
- A weakness to watch: weather that is harsher than the source got `partly`, not `unsupported`. The instructions already call weather "strict"; whether to make "harsher weather" unsupported is for the owner. Change it only with new planted errors, since these ones are now spent.

## The three drafts (step 1.3)

| | Content | Words | Hedda TTS | @130 wpm |
|---|---|---|---|---|
| **A, "der Berg"** (recommended) | Allobroges block the ascent, Hannibal takes their posts at night, they attack anyway, animals fall; "the mountain kills more than the enemy"; a second attack, summit on day 9, snow lying; the view of the Po plain, "so Polybius, bei Livius erst am nächsten Morgen" | 68 | 35.4 s | 31.4 s |
| **B, "Olivenzweige"** | Locals come with olive branches, Hannibal distrusts them but takes hostages and guides; two days later the same people roll rocks in a gorge; night at the white rock; summit on day 9, snow | 65 | 33.9 s | 30.0 s |
| **C, "erklärend"** | Why so many horses and pack-animals lost? Attack, narrow path, wounded horses push pack-animals over; Polybius's answer: the mountain; summit on day 9, strays find their way back along the track | 64 | 32.0 s | 29.5 s |

Timed by speaking each beat with Windows' German voice (Microsoft Hedda, rate 0) and measuring the WAV; that includes the voice's own pauses, so it overstates a little. Not timed by a human voice.

**Wording I expected the 1.4 checker to question** (it flagged the first two, see above) (none of it is beyond a fact, but each compresses one):
- A and C: "Die meisten Tiere tötet nicht der Feind … sondern der Berg". Polybius 3.51.3: great loss, chiefly horses and pack-mules, "not so much at the hands of the barbarians as owing to the ground". "Die meisten" reads that as a majority.
- A: "Am Morgen greifen sie doch an" leaves out that they first held back (3.51.1–2); "doch" carries it.
- A: "bei Livius erst am nächsten Morgen": Livy's promontory scene is on the march after leaving the summit at dawn (21.35).
- B: "lässt sich von ihnen führen", followed by "dieselben Leute greifen an", lets a viewer infer the guides led them into the trap. Polybius says only that the same people followed and attacked (3.52.8).
- B leaves out the elephants on purpose: they kept off the *later* raids (3.53.8), not the gorge attack.

## What the facts changed (unchanged from the last session)

- **No storm on the summit**: snow lying (Polybius), a fall of snow (Livy). "Snow-storm" is only Foster's English.
- **The white rock** (λευκόπετρον, 3.53.5); Paton hides it as "bare rocks".
- **View of Italy**: Polybius on the summit, Livy on a promontory next morning. **Column order** differs too.
- **The Allobroges first held back at daylight**, attacked only afterwards. In 3.53.5 it is the **animals** that get out of the ravine overnight.
- "Along the Isère" is not in the Greek. The pass is unknown: show Col Clapier dashed and labelled; place the ambush only "on the ascent".

## Machine

Windows 11, NVIDIA RTX 3080, 24 logical cores, Node 22.20, ffmpeg 8.1.2, Python 3.14. No Rust. Windows speech voices: Microsoft Hedda (de-DE), Zira (en-US). Downloads are cached in `data/cache/downloads`.

## Known traps

- `content/checks/`, `content/verdicts/` and `content/reviews/` are guarded. The guards block edits and shell commands that even mention those paths, including a Node one-liner that edits docs and happens to name one. Use the Edit tool for such docs.
- Use `npm run -s` when writing a packet to a file; without `-s`, npm's banner breaks the JSON.
- The `fact-checker` and `fact-verifier` agent types may not be loaded in a session that started before the file existed. Then give a general-purpose agent the file's instructions verbatim, and the packet path only.
- Verifiers miscopy hashes now and then; `npm run verdict` refuses those. Re-run that fact.
- Do not trust `history/content/`: it was all written from memory.
- Never write code through escaped strings in a shell heredoc: backslashes get lost. Use the Write tool.
- Changing a fact's quotes or hook lapses `compared` and its verdict. Run `npm run compare -- FACT`, then verify again.
- Facts written by a Node script bypass the editing hooks. Always run `npm run check` afterwards; the pre-commit hook does too.
- Hedda's WAVs are 22,050 Hz mono, not 16 kHz: measure duration with ffprobe, not by assuming a rate.

## Open questions

- Snow on the pass: `passhoehe` #3 is only partly supported (Polybius 3.54.1: snow "around the heights"); on the peaks only, or reword (owner).
- Which text-to-speech voice (step 2): engine, voice, and a licence that allows monetised videos.
- The owner's sample: about 10 facts per video. Proposed for now: the facts script A uses (11 facts).

## Next

1. The owner approves 1.4 and decides on the two rewordings. If reworded: edit `alpen-30s-a.json`, then `npm run -s script-packet -- alpen-30s-a` to a file, a fresh `fact-checker` agent with only that path, `npm run review -- REPORT`.
2. Step 1.5: the map. GLO-30 tiles for the stage, recorded in `data/provenance.json`, relief painted in the fresco style (`docs/history/code/style.ts.txt`). The owner sees stills.
3. Read the first routine pull requests when they appear.
