# Step 0 — Understand

Written 5 Dec 2026, for the owner. No product code has been written. Nothing below is approved yet.

Historical statements marked *(from memory)* are my recollection of the sources. They are leads for step 1, not facts.

---

## 1. What actually survived

The brief speaks of ten surviving files. On disk:

| Promised | Found |
|---|---|
| `provenance.json` | **Lost.** `data/provenance.json.txt` is a byte-for-byte copy of `travel.rs` (both 29,791 bytes, `cmp` identical). The map's data origins, hashes and open licence questions are gone |
| `handover.md` | **Missing** |
| `README.md` (credits and the "before anything is published" checklist that `scenes.md` and `plan.md` point to) | **Missing** |
| `mockups/` (the approved pictures: moods, tiles, crowd, ground) | **Only the recipes.** `analysis/mockups/` holds `cannae.py`, `moods.py`, `cannae-units.json` and a README. No image exists. `moods.py` needs two input films that no longer exist, so it cannot be re-run. `cannae.py` can be re-run and would redraw the ground and troop mock-ups |
| `model.spec.ts`, `over-the-alps.json` (script and scene), `cannae.json`, `hannibal.json`, `style.ts`, `moods.ts`, `film.ts`, `travel.rs` | Present |
| Also present, not listed | `events/cannae.json`, `events/hannibal-at-rome.json` |

So the "approved look" exists only as code (`style.ts`, `moods.ts`) plus recipes. I cannot show you a picture of it until something renders again.

---

## 2. Contradictions

### Between the brief and the docs

1. **Language.** Every doc, the script and the 150 words-a-minute rule assume English narration. Your audience note is a German-speaking audience, 35+, who want tactical analysis *in their mother tongue*. These cannot both hold.
2. **Subject.** The audience note sells regional history (Holy Roman Empire, Prussia, the Wars of Liberation). The project and `decisions.md` ("not other wars at first") are about the Second Punic War. Not a blocker. It does mean the map must not be hard-wired to the Mediterranean.
3. **Render machine.** `plan.md` assumes "the development machine, without a graphics card", and `moods.ts` and `architecture.md` are designed around that. This machine has an **NVIDIA RTX 3080, 24 logical cores, Windows 11, Node 22.20, ffmpeg 8.1.2, no Rust toolchain**. The old build also assumed Linux (`./studio`, `make`, `python3`, `poppler-utils`, `tesseract`).
4. **"Downloads are impossible here."** `evidence.md`, `routes.md` and `terrain.md` all rest on this. Here the network works: I just looked up your two example videos (HistoryMarche, *"Rome's Strategic Masterstroke … 212 BC (Part 23)"* and *"Battle of Muret (1213)"*). Public-domain texts and open elevation data can be fetched, if you allow it.
5. **Step 1 and the pass.** Step 1 allows "only Polybius 3.50–56 and a map of the western Alps". Polybius does not identify the pass in a form we can put on a map, so *where* the ambush and summit appear on the map is a reconstruction. The promise ("every sentence traced, or openly marked as a guess") also applies to the picture (`storytelling.md`: pictures claim things too). That needs a decision (Q4 below).
6. **Who may set `checked`.** `evidence.md` says only a person may. The brief adds that hooks can be bypassed through the shell, so the check command must also enforce it. But no local check can tell your keystrokes from mine in the same shell. Some mechanism has to make the difference (Q6).
7. **`compared`.** `evidence.md` defines it as "an assistant compared it and names the passage". The brief adds a hash of claim and passage, and that it lapses when either changes. This is an addition, not a conflict. I will adopt it, and the binding doc needs one paragraph added.
8. **"Strong starting point: `mockups/`"** points to pictures that do not exist (see §1).

### Inside the old content (all *from memory* until step 1 compares them)

9. **Wrong passage numbers.** These need checking. My recollection: the 102,000 (90,000 foot, about 12,000 horse) is **Polybius 3.35**, not 3.33. The army at the Rhône (38,000 foot, over 8,000 horse) is **3.60**, not 3.42. Livy discusses which pass at **21.38**, not 21.31. The 37 elephants may not be from Polybius at all (I associate the number with Appian and Eutropius). The old test hard-codes `elephants-at-the-rhone → polybius-3-42`, so that test case must change with the facts.
10. **The 56,000 missing men** (flaw 5). 102,000 → 59,000 at the Pyrenees (3.35) → 46,000 at the Rhône (3.60) *(from memory)*. The 11,000 left with Hanno plus about 11,000 sent home explain about 22,000. Polybius ties the rest to fighting north of the Ebro, and the 59,000 → 46,000 drop to nothing specific. Livy adds deserters (Carpetani). The honest line is a hook in itself: *"Polybius accounts for fewer than half of them."*
11. **Date on the pass** (flaw 6). The army file says 18 Oct. Polybius 3.54 dates the summit by the setting of the Pleiades, which most readers put at late October or early November *(from memory)*. The New Carthage departure of "15 May" is invented: Polybius says "early summer". Every exact day in `hannibal.json` is an estimate that looks like a record.
12. **"Polybius never names the pass"** (flaw 7). Strabo 4.6.12 reports Polybius listing four passes, one "through the Taurini, which Hannibal crossed" *(from memory)*. Whether that clause is Polybius's or Strabo's, and how the text reads, is argued. So the sentence becomes a disputed fact, not a plain one.
13. **"The way down costs almost as many men as the way up."** I know of no passage that says this. Likely unsupported. *Corrected in step 1.2: Polybius 3.54.4 says exactly this. My flag was wrong.*
14. **Beats without a visible event** (flaw 8 and the beat rule). `late` ("the camera lifts its eyes"), `stones` ("Closer still"), `rome` ("the whole western sea") and `which` (partly) show only camera moves. `ambush` shows "valley walls close in" while the voice tells of an attack and falling animals, which is the banner-in-a-valley flaw again.
15. **The card falls during "Many he leaves in Spain"** while the picture shows no departure. `storytelling.md` forbids exactly this ("a falling number looks like deaths").
16. **Cannae troop numbers** (`legions` 70,000; the cavalry sums) are from memory, and the scene calls itself "staged". Fine for now, but the scene's own `note` says "follows the usual reading of Polybius" with no passage.
17. **Terrain** (flaw 9). `accuracy.md` "passes within 25 m" shows 0 m error because passes were fitted to those heights. The heights themselves are "general knowledge, recalled". The only honest test was the held-out towns (67 m median in the western Alps). Measured 30 m data makes the whole calculated-terrain machinery unnecessary for the Alps.

---

## 3. Your [FILL IN]s: my recommendations

| Item | Recommendation | Why |
|---|---|---|
| **Audience and length** | German narration for German-speaking viewers, 35+. Alps video **8–10 min** (about 1,000–1,300 spoken German words). Facts stay in English with Greek/English passage references. Only scripts are German | Matches your USP. 8+ min allows mid-roll ads. Shorter than HistoryMarche's long episodes, because every sentence must be compared and checked by you |
| **A paragraph in your voice** | Don't write it. **Speak it**: tell the ambush story into your phone for 60 s in German, from memory, unscripted, then type it out or send me the audio file. That is your voice. Until then, react to the two style samples below | A written "voice paragraph" comes out as written German, not spoken German |
| **Verdict on the earlier Alps drafts** | No rendered draft survives, so the verdict can only be on the script. Proposed verdict: **keep the arc** (open question → numbers → which pass → ambush → summit → descent → arrival → still open). **Keep the dramatic tone. Distrust every fact.** Rewrite the four camera-only beats. 105 s is a trailer, not the video | It is the best surviving thing. Its flaws are factual, not structural |
| **Review time per week** | **3 hours, in one fixed slot**: about 2 h comparing facts against passages, 1 h on pictures and wording. I size each batch to fit and say when something waits for you | The old build failed because the evidence never arrived. Your time is the bottleneck, so the plan must be measured in it |
| **Render machine** | **This PC.** Films are drawn by Chrome's software rasteriser (GPU off), with a pinned Playwright Chromium and a pinned ffmpeg. The GPU is used only if a later 3D test needs it | Byte-identical films need the same rasteriser. GPU output changes with driver updates. Canvas 2D at 1080p was fine without a GPU before (about 1.5 min per minute as a draft on 6 cores). We have 24 |
| **Source texts** | **Polybius**: W. R. Paton's Loeb translation (1922–27). Paton died 1921, so public domain in the EU and US. Transcription on LacusCurtius, scans on archive.org. Greek: Büttner-Wobst (Teubner). **Strabo 4.6.12**: H. L. Jones, Loeb (1923; Jones d. 1954, so free in the EU only since 2025: corrected on 5 Dec 2026, "1932" was wrong). **Livy 21**: B. O. Foster, Loeb vol. V (1929; Foster d. 1938). All *(licence facts from memory, to be verified and recorded per file)*. These go in `library/free`, in git, with URL, edition, translator, licence and sha256. Modern scholarship (Lancel, Hoyos, Mahaney, Prevas …) stays private, outside git | Free, citable, and the very passages step 1 needs |
| **Elevation data** | **Copernicus GLO-30 DEM** (ESA/EU, free incl. commercial use, with a fixed attribution line). Western Alps, about 12 one-degree tiles from the public AWS bucket, no account. Raw tiles stay outside git. Only derived relief and a provenance record go in. Fallback: SRTM 1″ (NASA, public domain) | Measured, not calculated. A licence you can put in a YouTube description. `terrain.md` was already ready for it |

**Two style samples (German).** Their content is unchecked and only here to show tone. Do not reuse.

> *Dramatisch:* Der Pfad wird schmal. Links Fels, rechts der Abgrund. Und dann – Steine. Von oben. Die Allobroger haben gewartet. Pferde scheuen, Lasttiere stürzen in die Tiefe, und mit ihnen das, was die Armee zum Überleben braucht.

> *Erklärend:* Warum greifen die Allobroger gerade hier an? Weil ein Heer im Engpass wehrlos ist. Es kann sich nicht entfalten, nicht wenden, nicht fliehen. Wer oben steht, braucht keine Schwerter. Steine genügen.

Tell me which is closer, or what both get wrong.

---

## 4. Questions that block me

| # | Question | My recommendation |
|---|---|---|
| Q1 | Narration language: German? | Yes. Scripts in German, facts in English |
| Q2 | May I download the public-domain texts (Paton, Jones, Foster, Greek Polybius) myself, recording URL and hash? Nobody marks anything `checked` but you | Yes. Step 1 cannot start otherwise |
| Q3 | May I download GLO-30 tiles for the western Alps (about 300 MB, kept outside git)? | Yes |
| Q4 | Where does the half minute put the ambush and the summit on the map? | **(a)** The route of one theory (Col Clapier, as before), drawn dashed, with "one possible route" on screen, and the ambush placed only "on the ascent", not at a named gorge. *(b)* A generic valley with no claimed location. *(c)* All four routes faintly, the action on none. I recommend (a): it is honest and readable without sound |
| Q5 | Who speaks, and when? | For step 1 nobody: the test is "watch without sound", so captions and picture must carry it. Your voice from step 2, if your phone sample works |
| Q6 | How is `checked` protected from me? | `checked` lives in `content/checks/`, one file per fact, holding the claim+passage hash. It is written only by `npm run sign <fact>`, which refuses to run without an interactive terminal (my shell has none) and shows you the claim beside the passage. A hook blocks my edits there. `check` and the pre-commit hook reject any check whose hash no longer matches. Limit: a determined agent could fake a terminal. The watertight version is commits under `content/checks/` signed with your key, which I never hold. Start with the first, move to the second before publishing |
| Q7 | Git: `git init` here, with a private GitHub remote? | Yes. The rules about what stays out of git are meaningless without git |
| Q8 | Your 3 h/week (or the real number) | — |

---

## 5. Proposed stack

**One language: TypeScript on Node 22.** No Rust, no Python in the product.

| Need | Choice | Reason |
|---|---|---|
| Content | Small JSON files, as before. Schema checked by one module | Readable by you, me and git. Decided already |
| Model (dates, facts, scripts, beats, `momentOf`) | Plain TS, no browser APIs, shared by CLI, checks and page | "A frame follows from the scene file and its second alone" lives here |
| Terrain | Read GLO-30 GeoTIFF with `geotiff` (JS), compute hillshade and height into relief tiles once, single-threaded, `Math` only through one wrapper | Measured data needs no erosion simulation, so most of the Rust is gone. Determinism comes from no shared floating-point sums and no threads |
| March costs (`travel.rs`) | **Not in step 1.** Port to TS in step 2 *with the numbers unchanged* (`exp(3.5·(|s+0.03|−0.03))`, the ×(1+(|s|−0.14)·30) penalty above 14 %, 500 m grid, 13 km spur cut, …) and the same test cases | A second language needs a measurement. If the TS port is too slow on a real route, that is the measurement |
| Drawing | Canvas 2D in Chromium. `style.ts` (fresco only) and `moods.ts` taken over nearly as they are, `film.ts`'s sheet-and-fade approach likewise | Approved look, solved problems |
| Films | Playwright launches pinned Chromium (`--font-render-hinting=none --disable-lcd-text`, GPU off). Frames leave as Blobs. ffmpeg libx264 with a fixed thread count. Layout 720 units on the short side | The four rendering lessons |
| Preview | One static page with a time slider and beat list, served by a tiny Node server on a free port. No editor | "Simple preview page" |
| Tests | `node --test` for the model, Playwright for pixels and films. Free ports, `fs.mkdtemp` folders | Two sessions side by side |
| Harness | Claude Code: `CLAUDE.md` containing only `@AGENTS.md`. Hooks in `.claude/settings.json`. Agents in `.claude/agents/`, skills in `.claude/skills/` (written after the work) | Your harness reads `CLAUDE.md` |

## 6. Proposed folder layout

```
AGENTS.md                 one page: goal, commands, evidence rules, done, which doc when
CLAUDE.md                 @AGENTS.md
docs/
  vision.md decisions.md evidence.md storytelling.md     binding, carried over
  scenes.md routes.md style.md                           rewritten as they become true
  plan.md handover.md                                    new, the real state
  history/                                               the old docs, read-only
library/free/<doc>/       public-domain texts + meta.json (url, edition, translator, licence, sha256)
                          private texts: %HANNIBAL_LIBRARY% outside the repo
content/
  sources/                passages: doc, reference, sha256 of the passage text
  facts/                  claim, passage, supporting words, status, rivals
  checks/                 owner's sign-offs only (hash of claim + passage)
  scripts/                German beats → facts
  scenes/                 picture, times from beats
  armies/                 later
data/
  provenance.json         rebuilt: every input, URL, licence, sha256
  relief/                 derived tiles (in git if small, else cache)
src/
  model/                  pure TS
  check/                  `studio check`, also run by hooks and pre-commit
  render/                 browser side: map, moods, film frame
  cli/                    studio: check, claims, facts, script, snap, film, sign
tests/
.claude/  settings.json (hooks) · agents/fact-checker.md · agents/test-viewer.md · skills/ (later)
renders/                  git-ignored
```

## 7. What I would leave out

Until a video needs it: the editor, time bar, undo and history, and the `--edit` server. The whole-Mediterranean campaign map and the `staff` and `command` styles. Erosion and calculated terrain. Path finding (step 2). PDF/OCR/epub ingest (plain text and HTML first). Imports of Pleiades and roads. Spreadsheet paste. Army cards with interpolation (step 2). Scenery (trees, houses), troop tiles and crowds, Cannae and the farm (step 3). The storm, relief and unknown moods (step 1 likely needs only **danger**, and maybe snow if 3.54/3.55 supports it). 3D, simulation, shorts, transparent films, rough cuts, an MCP server, scheduled agents.

---

## 8. After your approval

I will create `AGENTS.md`, `CLAUDE.md`, the hooks (with the same rules in `studio check` and pre-commit), a new `docs/plan.md` and `docs/handover.md` reflecting the real state (nothing built, no texts, no map), move the old docs to `docs/history/`, and `git init`. Then I stop again before step 1.
