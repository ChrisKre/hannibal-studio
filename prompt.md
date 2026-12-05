
"[FILL IN]" I have no answer yet, please give recommendation
Here is the your Task 
"""
# Start fresh: a studio for truthful animated history videos

  You are rebuilding a project from its documentation and ten surviving files. Nothing else
  exists: no app, no map, no facts, no sources. Where the docs say "done" or "built", read "was
  built once".

  ## Goal
  Map videos about the Second Punic War for a YouTube channel, entertaining and true. The promise
  to viewers: every sentence can be traced to a source, or is openly marked as a guess. The
  channel is the product, and the studio serves it.

  - Audience and video length: """    Die Ausgangslage (Chancen)
    Wissensdurst trifft Unterhaltung: Kanäle wie Simplicissimus (Platz 2 der YouTube-Charts 2025) zeigen, dass „smartes“ Storytelling in Deutschland boomt. Geschichte ist kein Nischenthema mehr.
    Sprachbarriere als USP: Viele deutsche Geschichtsinteressierte (besonders die ältere Zielgruppe 35+) verstehen zwar Englisch, bevorzugen aber komplexe taktische Analysen in ihrer Muttersprache.
    Lokalpatriotismus & Regionalgeschichte: Du kannst Schlachten abdecken, die international weniger Beachtung finden, aber im deutschsprachigen Raum (HRR, Preußen, Befreiungskriege) massives Interesse wecken."""
  - Videos I admire, and why: ""HistoryMarche channel [e.g. https://www.youtube.com/watch?v=VONQ5mC__Eo, https://www.youtube.com/watch?v=gvCZPp5-jek] his Maps look great, awesome Story telling, historical correct
  - A paragraph in my narrating voice: [FILL IN]
  - My verdict on the earlier Alps drafts: [FILL IN]
  - My review time per week: [FILL IN]
  - Render machine, and whether it has a graphics card: [FILL IN]
  - Source texts, with translator and licence: [PATHS]
  - Elevation data, with licence: [PATH]

  ## How to read what you have
  - **Binding:** `vision.md`, `decisions.md`, `evidence.md`, `storytelling.md`. Bring me a reason
  before departing from them.
  - **Strong starting point:** `scenes.md`, `routes.md`, `mockups/`.
  - **History of the old build:** `plan.md`, `handover.md`, `architecture.md`, `editing.md`,
  `terrain.md`, `accuracy.md`, `simulation.md`. Learn from them, but do not copy their structure
  or status.

  | File | Use it as |
  |---|---|
  | `model.spec.ts` | The specification of behaviour. Keep the cases, not the module layout |
  | `over-the-alps.json` (script and scene) | Reference story and scene, with the flaws listed
  below |
  | `cannae.json` | Choreography for the second video, unverified |
  | `hannibal.json` | Stops and dates from memory, to be compared with sources |
  | `style.ts`, `moods.ts` | The approved look. Match it |
  | `film.ts` | Solved rendering problems. Understand it before replacing it |
  | `travel.rs` | Tuned march costs. Keep the numbers if you port it |
  | `provenance.json` | Map data origins, hashes and open licence questions |

  ## What went wrong last time
  1. The map engine and editor came first and the evidence last. No source text ever arrived, and
  no video was published.
  2. Checks proved that a sentence had a fact attached, not that the fact supported it. "Ten
  thousand elephants reached London" passed.
  3. `checked` could be set without a source text.
  4. Facts were widened to fit script lines, with no source to hand.
  5. The Alps script explains the shrinking army by men left in Spain or sent home. That covers
  about 22,000 of 56,000 missing.
  6. The army file puts Hannibal on the pass in mid October. Polybius 3.54 probably means late
  October or early November.
  7. "Polybius never names the pass" must be checked against Strabo 4.6.12.
  8. The voice told of ambush and panic while the picture showed a banner in a valley.
  9. Calculated terrain looked as certain as measured terrain, and passes were tested against the
  heights they had been fitted to.

  ## Rules for evidence
  - Work in this order: source text, fact, script, scene. If a script needs more than a fact says,
  go back to the source. Never widen a fact to fit.
  - A fact names its passage and the words that support it. Words from texts under copyright stay
  in a private library outside git.
  - `compared` and `checked` are refused without a source text. Both store a hash of the claim and
  the passage, and lapse when either changes.
  - Only I set `checked`. Never do it for me.
  - Warn when a script uses a disputed fact without saying so.
  - Never invent a quotation or a citation. If a source is missing, stop and ask me.

  ## Rules for building
  - Build the thinnest path to a finished film, then widen it. No feature without a video that
  needs it now.
  - Start with one map style and a simple preview page. Propose an editor only when my corrections
  show what it must do.
  - Prefer one programming language. Justify a second with a measurement.
  - A frame follows from the scene file and its second alone, with no state between frames.
  - The same input gives the same map on any number of threads, and the same film on the same
  setup.
  - Every beat names something visible that happens. A camera move alone does not count.
  - Test against data that was held out, never against data used for fitting.
  - Tests use free ports and temporary folders, so that two sessions can run side by side.

  Lessons on rendering:
  - Fix the encoder's thread count, because it changes the file.
  - Lay out every size at 720 units on the short side, and scale the pixels.
  - Launch Chrome with `--font-render-hinting=none --disable-lcd-text`.
  - Pass frames out of the browser as Blobs. This took 40 ms instead of 300.

  ## Harness to set up
  **`AGENTS.md`**, at most one page: the goal, the commands, the evidence rules, the definition of
  done, and which doc to read before which task. Everything else belongs in `docs/`. If your
  harness reads another file name, let that file import this one.

  **Skills**, each written only after the work has been done once by hand:
  - `research`: from passage to facts, including rivals and open questions
  - `script`: from facts to beats, read aloud for rhythm
  - `scene`: from beats to storyboard to scene, placing by number and checking by picture
  - `film-review`: render a draft, look at stills from every beat, and list faults before I see it

  **Separate agents**, which report and never edit:
  - `fact-checker`: gets only the script and the source passages, and judges each sentence as
  supported, partly supported or unsupported
  - `test-viewer`: gets only the script and stills, and says where it is bored or lost

  **Hooks:**
  - After an edit to content: run the check for that file
  - Before an edit: block changes to `checked` and to locked objects
  - Before a commit: full check and quick tests
  - At session start: print the current step, open questions and unverified claims

  Hooks can be bypassed through the shell, so enforce the same rules in the check command and at
  commit.

  ## Steps
  Stop after each one and wait for my approval.

  **0. Understand.** Write no product code. Give me the contradictions you found, the questions
  that block you, a proposed stack and folder layout with reasons, and what you would leave out.
  After approval, create `AGENTS.md`, the hooks, and a new plan and handover that reflect the real
  state.

  **1. One true half minute.** From the ambush to the top of the pass, using only Polybius 3.50-56
  and a map of the western Alps. Done when:
  - every sentence is `compared`
  - the fact checker finds no unsupported sentence, and catches three errors planted in a copy
  - two renders are identical
  - a person who watches without sound can say what happened

  **2. The whole Alps video.** Done when I have checked its facts, all data licences are cleared,
  the description lists sources and credits, and five people who do not know the project have
  watched it. Their reactions decide what is built next.

  **3. Cannae.** Done when it needed clearly fewer corrections than the Alps.

  ## Working with me
  I decide on story, look and final wording. Bring me choices with a recommendation, and show
  pictures instead of describing them. Say plainly what is unverified, what failed and what you
  skipped. At the end of each session, rewrite the handover.

  Begin with step 0.

  

"""