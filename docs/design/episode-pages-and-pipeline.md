# Design topic: episode pages, the visual brief, and the way from script to video

**Status: decided on 7 December 2026** ([decisions](../decisions.md), [#110](https://github.com/ChrisKre/hannibal-studio/issues/110)): the owner agreed to the proposal and followed every recommendation in "Open questions" below. **Built:** episode files and their status ([#112](https://github.com/ChrisKre/hannibal-studio/issues/112), [content](../content.md#episodes-contentepisodesidjson)). The episode pages and series overview ([#114](https://github.com/ChrisKre/hannibal-studio/issues/114), [content](../content.md#episode-pages)) and their comments becoming issues ([#115](https://github.com/ChrisKre/hannibal-studio/issues/115), [routines](../routines.md#read-daily)). The visual brief ([#113](https://github.com/ChrisKre/hannibal-studio/issues/113), [content](../content.md#storyboard-feedback)) and the narration's voice and beat lengths ([#116](https://github.com/ChrisKre/hannibal-studio/issues/116), [content](../content.md#narration-contentvoice-and-contentpronunciationjson)) are built too; the scenes do not take their times from the voice yet. The steps and the owner's yeses in Part 3 are replaced by [workflow](../workflow.md) (17 Dec), and the final cut in DaVinci by [finished-film](finished-film.md) (15 Dec). The proposal below stays as the reasoning; where it says "proposed" or "recommendation", read "decided".

## The idea

Raised by the owner on 7 December 2026, in his words: *"How is the script being tracked? Each episode/video/script needs its own page … which contains open questions and links. How do I interact with it? It needs a status such as 'draft' so we can create the video already while the script is not finished."* He agreed to a page per episode, and added: *"Based on that script also a visual description needs to be created for the map designer or videographer … What comes after the script is created?"*

Three parts, then:

1. **An episode page** for each video: its status, its script beat by beat, its open questions and links, and a place for the owner to comment.
2. **A visual brief** made from the script: what the viewer sees in each beat, written for whoever builds the scene.
3. **The way from script to published video**: each step, who does it, and where the owner says yes.

## What exists today

| Piece | Today | Where this idea touches it |
|---|---|---|
| Script | `content/scripts/ID.json`: German beats, each with `see` (one line of what is visible) and its facts ([content](../content.md#scripts-contentscriptsidjson)). **No status field.** Approved by the owner in a gate issue (G2) | The page shows it; a status is added on an episode file, not on the script |
| Script check | The `fact-checker` agent judges each sentence; its report lapses when the script changes ([content](../content.md#reviews-contentreviewsscriptjson)) | Shown on the page per beat |
| Episode, thread, series | Planned on top of events ([fact-context](fact-context.md#the-whole-series-added-7-december), decided 7 Dec on [#100](https://github.com/ChrisKre/hannibal-studio/issues/100)), not built; first series outline is [#107](https://github.com/ChrisKre/hannibal-studio/issues/107) | The episode file this page is built from |
| Events | Built ([#105](https://github.com/ChrisKre/hannibal-studio/issues/105)): who, where, when, how sure, with `npm run find`, `timeline`, `uses` | Time of day, weather and places in the visual brief come from here |
| Storyboard | [storytelling](../storytelling.md#script-first): "The owner approves the script, then the storyboard, then the scene." Never written down as a file | **The visual brief is that storyboard** |
| Scene | `content/scenes/ID.json`, `npm run preview`, stills; approved at gate G4 | Built from the brief |
| Look | Painted look and effects catalogue, open in [#66](https://github.com/ChrisKre/hannibal-studio/issues/66) ([effects](effects.md)); the owner's picks of 7 December, replaced by the [block style](../style.md): mild evening light as default with a light ladder, Cinzel lettering, painted wood counters, ranked standards with the portrait inside, papyrus-like plates, no meander, walled cities | The brief picks from this vocabulary; it does not invent new looks |
| Draft content | Decided 6 Dec: scripts and scenes may be built before facts are approved and with invented test content, marked TEST and DRAFT, never published ([evidence](../evidence.md#test-content), story [#19](https://github.com/ChrisKre/hannibal-studio/issues/19)) | The `draft` status relies on these marks |
| Release rule | Decided 6 Dec: before release the owner approves every questionable fact the video uses, plus a random sample of about 10 | The step from `review` to `locked` |
| Owner pages | "Book gate checks" (artifact `3f6175d8-…`): a private page that saves the owner's ticks and notes; the daily Read run turns new notes into issues ([routines](../routines.md#read-daily), step 7) | The episode page works the same way |
| Voice | Decided 5 Dec: German text-to-speech made by the studio, chosen in step 2; beat lengths then come from the audio ([plan](../plan.md)) | A step of its own in the pipeline |
| Final cut | Decided 15 Dec: the studio makes the finished film (voice, sound, music, mix, intro, end, subtitles); DaVinci is optional ([finished-film](finished-film.md), [decisions](../decisions.md)). Before: clips, subtitles and a timeline file went to DaVinci (6 Dec) | The last steps |

## Part 1: the episode page

### Where the truth lives

The truth stays in git, as decided on 7 Dec. An **episode file** (`content/episodes/ID.json`, its format to be settled with #107) holds the episode's status, its span on the timeline, its question, its threads, and which script, brief and scene belong to it. The page is **rebuilt from the files** after every merged change. Nothing on the page is the truth by itself; what the owner writes there comes back into git through a pull request.

### Statuses

| Status | Means | What may happen now | Who moves it there |
|---|---|---|---|
| `outline` | The episode has a span, a question and its events; no script yet | Research fills gaps; Script writes beats | Script lane, from the series outline |
| `draft` | A script exists. Facts may be unverified, beats may be missing | **The video can be built already**: brief, scene, test voice, draft films. Every frame carries DRAFT, and TEST where content is invented | Script lane |
| `review` | The script is complete. The fact-checker has judged every sentence; no `unsupported` sentence is left | The owner reads it aloud and goes through the questionable facts | The owner's yes to the Film (since 26 Dec) |
| `locked` | The owner approved the script, every questionable fact and the sample. The script's words do not change any more | Final voice, final render, the DaVinci hand-off. A change reopens `review` | **The owner only**, through a pull request he approves |
| `published` | The video is online | Facts it used are listed; if one changes later, the page says which published episode needs a correction note | **The owner only**, through a pull request with the release date and link |

The step from `draft` to `review` was to be automatic once the checks allow it; since 26 Dec it comes with the owner's yes to the Film ([decisions](../decisions.md)). `npm run status` says "ready for review" when the checks allow it.

### What the page shows

**At the top:** the episode number and title, the status (with what it still needs to move on), the length so far, and counts: beats, facts used, facts not yet verified, questionable facts to approve, open questions.

**In the middle, the script beat by beat:**

| Per beat | Shows |
|---|---|
| The German text | As in the script, with each sentence's verdict from the fact-checker (supported, partly, unsupported, not yet judged) |
| What it rests on | The events and facts it names, each with its status. Warnings inline: disputed (and whether the beat says so), a guess, read by text recognition, one modern book alone, an interpretation |
| What is seen | The beat's visual brief in short (Part 2), and a still once the scene exists |
| Behind the time | Whether the brief or the scene are older than the beat's current text |

**In a side panel:** the open questions of the episode; the threads it carries, with the setups it plants and the callbacks it makes to earlier episodes; the links to its pull requests, issues, script, brief, scene, renders and the description.

### How the owner works with it

- **Comment** on a beat, a fact or the whole episode, and **tick** what he approves (a questionable fact, the brief of a beat). The page saves it, like the book gate page.
- **Ask for a status change** with a button. Moving to `locked` or `published` opens a pull request that he approves on GitHub; the button alone changes nothing.
- **A nightly run** turns his new comments into issues (or into a fix in the script's own pull request when the comment is a wording change), and says on the page which issue each comment became. It never ticks, approves or changes a status itself.

### The series overview

One more page lists every episode in order: number, title, span on the timeline, status, length, facts still to approve, open questions, and open setups that no later episode pays off yet. It is how the owner sees the whole campaign at a glance, and where he reorders or renames episodes (again as comments that come back through a pull request).

## Part 2: the visual brief

**Yes, it is needed.** The script's one line of `see` per beat is enough for half a minute, not for twenty. The brief is the **storyboard** that [storytelling](../storytelling.md#script-first) already asks for: the owner approves the script, then the storyboard, then the scene.

**Who writes it:** the **Scene lane** (the motion designer's craft), drafted by the assistant from the script, the events and the look. It asks the **Map lane** for anything the ground lacks (a new stage such as Cannae, a walled city, coastlines). The owner approves it beat by beat, on the episode page.

**What it holds, per beat:**

| Field | What it says | Where it comes from |
|---|---|---|
| Stage and extent | Which map (campaign map, the Alps stage, Cannae) and the area shown, from wide to close | The events' places |
| Camera | Start and end framing and why the camera moves (follow, reveal, compare); a move alone is never the beat | The beat's `see` |
| What happens | The visible event in one sentence: who moves where, what changes | The beat's `see` and its events |
| Layers | Which of the scene's layers are on: ground, rivers, route, woods, snow, light, plates, units, people, words | Look and style guide (#66, #68) |
| Units and people | Which armies and groups as units of blocks, their kind of troops and side colour; who is a portrait and who a round piece ([block style](../style.md#the-block-style), 26 Dec); counts as signs, never as numbers of men | Events' people; entities |
| Time and weather | Time of day on the light ladder, night, snow, season, and how sure: stated by a source, reckoned, or only a mood that claims nothing | Events' `when`; facts for weather ([storytelling](../storytelling.md#honest-pictures)) |
| Effects | From the catalogue only (arrows, melee, falls, fog, ink spread, source cards, …), each naming the facts it shows | [effects](effects.md) |
| Words on screen | Labels, dates, counters, captions, source cards; never what the voice says at that moment | [storytelling](../storytelling.md#voice-and-words-on-screen) |
| Source tag | For each element: rests on a verified fact, on an unverified one (DRAFT), a guess or a reconstruction (said on screen), or is invented for the test (TEST) | Facts and their status |
| Sound cue | Optional: a pause, silence, a sound the edit needs | For the DaVinci cut |
| Sketch | Later: a still from the rough scene, or a rough frame | The scene |

Like the script's review, each beat's brief records which version of the beat it was made from, so the page can say when it is out of date.

## Part 3: from script to published video

| # | Step | Who | Gives | The owner | Can start at |
|---|---|---|---|---|---|
| 0 | **Episode outline**: span, question, events, threads | Script lane, from the series outline (#107) | Episode file, status `outline` | Approves the series list and each episode's question | — |
| 0.5 | **Series plan** for the episode: blocks and minutes, recap, introductions, threads, cliffhanger ([series-structure](series-structure.md), added 8 Dec) | Showrunner (Script lane, weekly run or by hand) | `content/series/plan.json` | Comments on the Series tab; approves the plan with the question | Episode firm |
| 0.7 | **Beat sheet**: how the episode is told, link by link on its facts, before any sentence ([dramaturg](roles/dramaturg.md), added 17 Dec) | Dramaturg (Script lane) | `content/beatsheets/EPISODE.json` | **Approves the story**: one yes for the question, the series plan and the beat sheet | Series plan |
| 1 | **Script**: German beats with facts, written from the approved beat sheet | Script lane (`script` skill) | Script, status `draft` | Comments on the page | Beat sheet approved |
| 2 | **Script check**: every sentence against its passages | `fact-checker` agent | Review (status `review` comes later, with the yes to the Film) | — | `draft` |
| 3 | **Visual brief** (storyboard) | Scene lane, asking Map | Brief per beat | **Approves the storyboard** | `draft` |
| 4 | **Map work** the brief needs: stages, cities, coastlines | Map lane | Stages and stills | Sees stills when the look is new | `draft` |
| 5 | **Scene file**: camera, counters, effects, words, timing | Scene lane (`scene` skill) | Scene; checks that every element names its facts | **Approves in the preview** (as gate G4) | Brief approved |
| 6 | **Narration**: text-to-speech of each beat, then beat lengths from the audio | Export lane; Script lane for pronunciation of names | Audio per beat; the scene's times follow it | Approves the voice once for the channel (step 2) | `draft` (test voice) |
| 7 | **Draft film** with DRAFT and TEST marks | Export lane | Film, subtitles | Watches | Scene approved |
| 8 | **Silent test and review**: someone who does not know the project says what happened; the assistant's `film-review` | A test viewer; `film-review` skill | Notes, issues | Reads the notes | Draft film |
| 9 | **Release check**: every questionable fact and a sample of about 10 | **The owner** | Signatures (`npm run sign`); status `locked` | **Signs, approves `locked`** | `review` |
| 10 | **Final render**: identical renders, clean of DRAFT, with voice, sound, music, intro and end, German subtitles (SRT), chapters, the description with sources and credits; ProRes layers for DaVinci as an option ([finished-film](finished-film.md), 15 Dec) | Export lane | The upload file | Listens, picks music takes | `locked` |
| 11 | **Final cut**: no longer a step (15 Dec). The studio's master is the video; a cut by hand in DaVinci stays possible | — | — | — | — |
| 12 | **Release**: upload, the link written back | The owner; a pull request records it | Status `published` | Uploads, approves | Final cut |

Steps 3 to 8 run while the script is still a draft: that is what `draft` is for. When the script changes, only the beats that changed need a new brief, scene part and audio; the page shows which.

**The owner's yes, in short** (since 17 Dec, [workflow](../workflow.md), which is the current page): the story (0.7), the storyboard (3), the film (5 to 7), the release (9 and 12); the voice once. The rest is checked by agents and the checks.

## Questions, as decided (the recommendation was taken each time)

| Question | Options | Recommendation |
|---|---|---|
| 1. Where does the page live? | A private Artifact page like the book gate page · the studio app (`npm run preview`, editor in step 2) · GitHub issues only | **An Artifact page now**, because it works from the phone and already saves comments; move it into the studio app once the editor exists |
| 2. Where does the status live? | On a new episode file · on the script | **On the episode file**: an episode has one status, even with several script drafts (A, B, C) |
| 3. Who turns comments into issues? | The daily Read run (already does it for gate notes) · a new nightly Episode run · a thread the owner starts | **Add it to the Read run's gate-notes step**: one place that reads the owner's pages, no new schedule |
| 4. Does `review` need the owner, or only the checks? | Automatic when the fact-checker finds nothing unsupported · the owner moves it | **Automatic** (*changed 26 Dec: with the yes to the Film*); the owner's work starts at `review` and ends at `locked` |
| 5. Does the owner approve the storyboard beat by beat, or once per episode? | Per beat · per episode · only where the look is new | **Per episode, with ticks per beat for what he wants changed**: fits 8 hours a week |
| 6. Who owns the narration? | Export (lanes say it renders and hands to DaVinci) · a new Voice lane · Script | **Export**, with names' pronunciation kept by Script; no new lane for one step |
| 7. Where does the brief live? | Inside the scene file · a file of its own (`content/briefs/ID.json`) · inside the script | **A file of its own**: it is approved before the scene exists, and an agent writes the scene from it |
| 8. Should the half-minute and the Alps video get an episode page now? | Now, with the Alps outline (#28) · after #107 | **With the Alps outline**: the first real page tells us what the format needs |

## What it touches if decided

- New files: `content/episodes/`, `content/briefs/`; their checks (a brief element without facts, a brief older than its beat).
- [content](../content.md) formats; [lanes](../lanes.md) (Scene owns the brief, Export the narration); [routines](../routines.md) (comments from episode pages); [storytelling](../storytelling.md) (the storyboard is the brief).
- [plan](../plan.md): step 2 needs the episode page for the Alps video, the brief, and the voice.
- The size rule: `content/episodes/` and `content/briefs/` would be big like scripts and scenes, so the owner sees them.
- [agent-scene-authoring](agent-scene-authoring.md): the brief is the first thing the agent writes before a scene, and the owner approves it.

## Findings

None yet.
