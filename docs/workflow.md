# Workflow: from a book to a film

The one page that says how an episode is made, who does what, and **where the owner says yes**. Written on 17 December 2026, when the owner said he had lost track of the approvals and of the files in `content/` ([decisions](decisions.md)). The details stay in the pages this one links; where they disagree with this page, this page is newer.

`npm run status` prints the same thing for today: what waits for your yes, and where each episode stands.

## The owner's four yeses per episode

Everything else is checked by agents and by code. A yes is always given the same way: **you merge one pull request labelled `owner-review` whose title starts with "Yes:"**. A comment on the Episode pages is never a yes; it is feedback, and the next version answers it.

| # | Your yes | What you look at | Where | What it unlocks |
|---|---|---|---|---|
| 1 | **Story** | The beat sheet: the episode's shape, its clock, what the viewer knows before the characters, and per part the chain of "but" and "therefore" with the hook it ends on. No sentences yet. Written in German | Episode pages (tab planned, [#358](https://github.com/ChrisKre/hannibal-studio/issues/358)); until then the pull request | The script is written |
| 2 | **Storyboard** | The visual brief: one card per beat with its still, cast and words on screen | Episode pages, Storyboard tab | The scene is built |
| 3 | **Film** | The draft film with voice, sound and music, marked DRAFT; the scene in the preview or the editor | The film file; `npm run studio` | The episode goes from `draft` to `review`. Nothing new is built; corrections go round again |
| 4 | **Release** | The questionable facts and a sample of about ten, which you sign; then the upload | `npm run sign` in your own terminal; the pull request that sets `locked`, later `published` | The final render, the release |

What changed on 17 December: the episode's question, its series plan and its beat sheet used to be three things to approve. They are now **one yes, the Story**: the beat sheet shows the question and the series blocks it uses. The script itself needs no yes of its own before the release check: it must follow the approved beat sheet, the fact-checker judges every sentence, and the drama check judges the telling.

### Yeses you give once, not per episode

| What | Where | State |
|---|---|---|
| A book may be read (its gate) | `content/queue.json`, a gate issue per book | Given for the books in the queue |
| The voice | Samples page | Picked |
| The look of an element, and a sound | `npm run release -- ELEMENT` or `sound:ID`, in your own terminal | Per element and sound; lapses when it changes |
| The series brief and the series outline | [series-brief](series-brief.md), [series-outline](design/series-outline.md) | Stand until you change them |

### Choices, not approvals

Picking one of several offers is a choice: a music take, a title, a thumbnail, a look. Choices are made on the Episode pages or in the thread, recorded in the episode file, and never hold work up: a first pick is assumed until you change it.

### What reaches you without your asking

- **Contradictions**: sources disagree on something a video needs. A GitHub issue labelled `contradiction`.
- **The nightly owner pull request** of the Propose run, when new facts touch an episode that is firm.
- **The weekly Product owner report**: what to tick is in the report itself.

## The steps

| # | Step | Who | Writes | Checked by | Your yes |
|---|---|---|---|---|---|
| 1 | Read the books | Library lane; the nightly Read run | Passages in the private library; `content/sources/`, `content/reading/` | Code: hashes, page numbers | Once per book |
| 2 | Facts | Researcher (`research` skill) | `content/facts/`, `content/events/`, `content/entities/` | `fact-verifier` agent, into `content/verdicts/` | Release only |
| 3 | Series outline and plan | Showrunner; the nightly Propose run | `content/episodes/` (span, question, parts), `content/series/plan.json` | Code | Shown with the Story |
| 4 | **Beat sheet** | Dramaturg ([role](design/roles/dramaturg.md)) | `content/beatsheets/EPISODE.json` | Code: every link names facts | **1 Story** |
| 5 | Script | Screenwriter ([role](design/roles/script.md)) | `content/scripts/` | `fact-checker` agent, into `content/reviews/`; the drama check ([draft](design/roles/drama-check.md)) | — |
| 6 | Storyboard | Scene designer, asking the map designer | `content/briefs/` | Code: every element names its facts | **2 Storyboard** |
| 7 | Scene, voice, sound, music | Scene designer; Export | `content/scenes/`, `content/voice/`, `content/music/`, `content/takes/` | Code: ground, pace, loudness | — |
| 8 | Draft film | Export | `renders/` (not in git) | A first-time viewer; `film-review` | **3 Film** |
| 9 | Release check | The owner | `content/checks/`; the episode goes to `locked` | — | **4 Release** |
| 10 | Final render, packaging, upload | Export; the owner | The upload file, the sources page; the episode goes to `published` | Code: identical renders | With 4 |

Steps 6 to 8 may start while the script is a draft. When the beat sheet changes after your yes, `npm run status` says so, and the script waits for the new version's yes.

## Who is who

| Role | Looks at | Never does |
|---|---|---|
| Researcher | Passages | Writes for viewers |
| Showrunner | All thirty episodes: arcs, introductions, recaps, cliffhangers | Plans the inside of an episode |
| **Dramaturg** | One episode: how it is told | Writes a spoken sentence, adds a fact |
| Screenwriter | One episode: the German sentences | Changes the order or the turns of the beat sheet without saying so |
| Fact-verifier, fact-checker, drama check | Only the packet they are given | Edits anything |
| Map designer, scene designer, Export | The ground, the pictures, the film | Decides what is true |

## The files

A map of `content/` by step, with who writes each folder: [content/README.md](../content/README.md). The exact formats: [content](content.md).
