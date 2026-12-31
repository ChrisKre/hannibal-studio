# Workflow: from a book to a film

The one page that says how an episode is made, who does what, and **where the owner says yes**. Written on 17 December 2026, when the owner said he had lost track of the approvals and of the files in `content/` ([decisions](decisions.md)). The details stay in the pages this one links; where they disagree with this page, this page is newer.

`npm run status` prints the same thing for today: what waits for your yes, and where each episode stands.

## On one drawing

Orange is you. Everything else runs without you.

```mermaid
flowchart TD
  subgraph night["Every night, on"]
    read["Read, 03:31<br/>books become facts"] --> propose["Propose, 05:07<br/>new facts reach the outlines"]
    read --> verify["Verify, 05:41<br/>a second agent judges the facts"]
  end
  subgraph saturday["Every Saturday, on"]
    showrunner["Showrunner, 06:17<br/>the series plan"] --> dramaturg["Dramaturg, 07:23<br/>one beat sheet"]
  end
  script["In a thread, when you ask:<br/>script, its fact check, its recording"]
  board["In a thread:<br/>storyboard"]
  scene["In a thread:<br/>scene, voice, sound, music, draft film"]
  render["In a thread:<br/>final render, titles, sources page"]
  propose --> showrunner
  dramaturg --> script --> y1(["YES 1: Story<br/>after listening"])
  y1 --> board --> y2(["YES 2: Storyboard"])
  y2 --> scene --> y3(["YES 3: Film"])
  y3 --> y4(["YES 4: Release<br/>you sign the facts"])
  y4 --> render --> upload(["You upload"])
  showrunner -.-> plan(["You approve<br/>the series plan"])
  verify -. "sources disagree" .-> decide(["You decide<br/>a contradiction"])
  classDef you fill:#f2a93b,stroke:#8a5a10,color:#1d1405
  class y1,y2,y3,y4,upload,decide,plan you
```

## The routines

A routine is an agent that starts by itself. Times are Berlin time. The full instructions of each are behind its name.

| Routine | When | State | Reads | Leaves behind | What you do |
|---|---|---|---|---|---|
| [Read](routines.md#read-daily) | Daily 03:31 | On since 28 Dec | The books in your order (`content/queue.json`); your comments on the Episode pages | Facts and events; one issue per comment | Nothing; it merges itself |
| [Propose](routines.md#propose-daily-after-read) | Daily 05:07 | On since 28 Dec | New facts, the outlines | Outlines with the new facts | Approve only what touches the episode in production or the next three |
| [Verify](routines.md#verify-daily) | Daily 05:41 | On since 28 Dec | Facts nobody has judged, with their passages | Verdicts, repaired facts | Decide a contradiction, if it finds one |
| [Showrunner](routines.md#showrunner-weekly) | Saturday 06:17 | On | The week's facts, your comments on the series plan | The series plan (`content/series/plan.json`) | Approve its pull request |
| [Dramaturg](routines.md#dramaturg-weekly) | Saturday 07:23 | On | The series plan, facts, your comments | One beat sheet (`content/beatsheets/`) | Nothing; it merges itself. Your yes comes with the script |
| [Product owner](routines.md#product-owner-weekly) | Sunday 19:47 | **Off** since 20 Dec | The week's work, the docs | A report (`docs/product/`) | Tick what shall be done |
| [Writer](routines.md#writer-when-a-beat-sheet-has-no-script-defined-not-switched-on), [Build](routines.md#build-twice-a-week-defined-not-switched-on) | Never yet | Written down, never switched on | | | |

## The owner's four yeses per episode

For making an episode, these four are all. Everything else is checked by agents and by code. A yes is always given the same way: **you merge one pull request labelled `owner-review` whose title starts with "Yes:"**. A comment on the Episode pages is never a yes; it is feedback, and the next version answers it.

| # | Your yes | What you look at | Where | What it unlocks |
|---|---|---|---|---|
| 1 | **Story** | The script, which you hear in the studio's voice, together with the beat sheet it was written from. The fact check is done before you hear it | The recording in the thread; the pull request | The storyboard is drawn |
| 2 | **Storyboard** | The visual brief: one card per beat with its still, cast and words on screen; and the [map of where every army stops](features/scenes/formats.md#stops), guesses marked | Episode pages, Storyboard tab | The scene is built |
| 3 | **Film** | The draft film with voice, sound and music, marked DRAFT; the scene in the preview or the editor | The film file; `npm run studio` | The episode goes from `draft` to `review`. Nothing new is built; corrections go round again |
| 4 | **Release** | The questionable facts and a sample of about ten, which you sign; then the upload | `npm run sign` in your own terminal; the pull request that sets `locked`, later `published` | The final render, the release |

**One yes for the story** (owner, 30 December 2026, [decisions](decisions.md#from-a-book-to-a-film)). A beat sheet alone does not wait for you and merges itself. The screenwriter writes from it, and you hear the result. If you do not like the plan, say so then: the dramaturg makes a new version and the script follows. A story you said yes to waits for you again when its beat sheet changes or another script takes the place of the one you heard. Corrections inside that script follow [their own rule](#when-a-new-book-changes-a-finished-script).

**A new style starts with one script.** When the blueprint of a series, its narrator or its way of telling changes, one episode is written in it and you hear it. No second script is written in the new style before you have said yes to the first.

### Yeses you give once, not per episode

| What | Where | State |
|---|---|---|
| A book may be read (its gate) | `content/queue.json`, a gate issue per book | Given for the books in the queue |
| The voice | Samples page | Picked |
| The look of an element, and a sound | `npm run release -- ELEMENT` or `sound:ID`, in your own terminal | Per element and sound; lapses when it changes |
| The series brief and the outline of the 30 episodes | [series-brief](series-brief.md), the overview of the Episode pages ([series story](features/series-story/README.md)) | Stand until you change them |

### Choices, not approvals

Picking one of several offers is a choice: a music take, a title, a thumbnail, a look. Choices are made on the Episode pages or in the thread, recorded in the episode file, and never hold work up: a first pick is assumed until you change it.

### What reaches you without your asking

- **Contradictions**: sources disagree on something a video needs. A GitHub issue labelled `contradiction`.
- **The nightly owner pull request** of the Propose run, when new facts touch an episode that is firm.
- **The weekly Product owner report**: what to tick is in the report itself.
- **Pull requests about the studio itself**, labelled `owner-review`: changed rules, checks, code or pages, or more than 400 changed lines ([the size rule](lanes.md#workflow)). They are no step of an episode, and most of what waits for you on GitHub is of this kind.

## The steps

| # | Step | Who | Writes | Checked by | Your yes |
|---|---|---|---|---|---|
| 1 | Read the books | Library lane; the nightly Read run | Passages in the private library; `content/sources/`, `content/reading/` | Code: hashes, page numbers | Once per book |
| 2 | Facts | Researcher (`research` skill) | `content/facts/`, `content/events/`, `content/entities/` | `fact-verifier` agent, into `content/verdicts/` | Release only |
| 3 | Series outline and plan | Showrunner; the nightly Propose run | `content/episodes/` (span, question, parts), `content/series/plan.json` | Code | Shown with the Story |
| 4 | **Beat sheet** | Dramaturg ([skill](../.claude/skills/dramaturg/SKILL.md)) | `content/beatsheets/EPISODE.json` | Code: every link names facts | — |
| 5 | Script | Screenwriter ([skill](../.claude/skills/screenwriter/SKILL.md)) | `content/scripts/` | `fact-checker` agent, into `content/reviews/`; the drama check ([draft](design/roles/drama-check.md)) | **1 Story**, with 4 |
| 6 | Storyboard | Scene designer, asking the map designer | `content/briefs/` | Code: every element names its facts, [every open idea is answered](features/storyboard-and-elements/README.md#the-first-step-the-open-ideas) | **2 Storyboard** |
| 7 | Scene, voice, sound, music | Scene designer; Export | `content/scenes/`, `content/voice/`, `content/music/`, `content/takes/` | Code: ground, pace, loudness | — |
| 8 | Draft film | Export | `renders/` (not in git) | A first-time viewer | **3 Film** |
| 9 | Release check | The owner | `content/checks/`; the episode goes to `locked` | — | **4 Release** |
| 10 | Final render, packaging, upload | Export; the owner | The upload file, the sources page; the episode goes to `published` | Code: identical renders | With 4 |

Steps 6 to 8 may start while the script is a draft; every picture then carries DRAFT. What the statuses `outline`, `draft`, `review`, `locked` and `published` mean: [content](features/series-story/formats.md#episodes-contentepisodesidjson).

### When a new book changes a finished script

Decided by the owner on 30 Dec 2026. No nightly run rewrites a script. When a book has been read, the thread that read it makes **one list per episode**, each entry with the sentence as it is, the sentence as it would be, and the source. The list has two parts:

- **Corrections**: the sentence is wrong, or tells as plain fact what the book disputes. The thread that writes the scripts makes them at once; the fact check runs again, and the owner is shown the old and the new sentence side by side.
- **Story changes**: a new scene, or another reason for a battle. They wait for the owner's yes.

An episode whose film is being made changes only for a real mistake.

## Who is who

| Role | Looks at | Never does |
|---|---|---|
| Researcher | Passages | Writes for viewers |
| Showrunner | All thirty episodes: arcs, introductions, recaps, cliffhangers | Plans the inside of an episode |
| **Dramaturg** | One episode: how it is told | Writes a spoken sentence, adds a fact |
| Screenwriter | One episode: the German sentences | Changes the order or the turns of the beat sheet without saying so |
| Fact-verifier, fact-checker, drama check | Only the packet they are given | Edits anything |
| Map designer, scene designer, Export | The ground, the pictures, the film | Decides what is true |

## What starts each role

Decided on 7 December: a role's work is read from the files, not from an extra status. No command lists it yet, so today each step starts in a thread or on a Saturday. The dramaturg and the screenwriter are skills; the other crafts are drafts in [roles](design/roles/), each a skill after its step has been done by hand and corrected.

| Role | Starts when | Hands over |
|---|---|---|
| Showrunner | It is Saturday; an episode comes near and has no series plan; you left comments on it | The plan to the dramaturg, gaps to Research |
| Dramaturg | An episode has its plan and no beat sheet; or you want its story told otherwise | The beat sheet, to the screenwriter |
| Researcher | A part names something missing, or a sentence is not fully supported | Verified facts to the screenwriter |
| Screenwriter | You ask for the script of an episode that has a beat sheet; or the script has open comments | The script and its recording, to you; gaps to Research |
| Scene designer | A script you said yes to has no storyboard, or an older one; or the storyboard has open comments | The storyboard, to you; what the ground lacks (`needs`), to the map designer |
| Map designer | A storyboard's `needs` | The ground to the scene designer |
| Scene designer | You approved the storyboard | The scene and the draft film |
| Export | The draft film is approved | The final film and its packaging |

## The files

A map of `content/` by step, with who writes each folder: [content/README.md](../content/README.md). The exact formats: [content](content.md).
