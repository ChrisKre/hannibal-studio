# A whole episode from its pieces

**Open.** Nothing here is decided, and no page may build on it. The owner asked on 31 December 2026: "pages for plans, frames, the scenes you create. How do we fit them all together to make a whole episode?" For the Hannibal and the Caesar series; the map explainers are left out at his word.

**The answer in short:** the beat already holds everything together. What is missing is a cut of the whole episode **before** its scenes are built.

## The trial

![Four moments of the trial cut](evidence/whole-episode.jpg)

Hannibal episode 4 from start to end, 21:52, made of what exists:

| Part | Made of | Length |
|---|---|---|
| Rhône | The two moving scenes, title, six chapter cards, six [book pages](../style.md) placed for the trial, voice, music | 11:13 |
| Alps | The 37 storyboard pictures, one per beat, with the voice and one piece of music | 10:19 |
| End card | From the Rhône film | 0:20 |

The book pages stand in no scene file of the series, only in the trial copy. The film was drawn small (1280 × 720, 8 pictures a second).

**What holds:** `npm run master` put scenes, cards, voice, music, subtitles, chapters and the description on one clock at the first try, at −14.06 LUFS. A rough cut from storyboard pictures needs no scene.

## What broke

1. **No passage between two scenes.** Eight stretches of film change between the wide and the close map. Four changes lie under a card; three are hard cuts (3:17, 4:26, 5:05).
2. **Cards crowd.** The title ends at 0:46, a sign on the map says it again, and the first chapter card comes at 0:49. A book page right after a chapter card makes nine seconds of paper (2:39). All six chapter cards show the same map.
3. **The picture stands.** The first five Alps pictures (1:46) look nearly alike, and so do five of the first trap (1:15). The close river is seen from nearly the same spot in the first 38 seconds and again from 3:17, with boats on the water while the voice says that they are being built.
4. **Pages have no sound.**
5. **One episode, two scripts.** The master takes one script. The halves were joined by hand, and the seven parts of the Alps got no chapter card. The two committed voices have different speeds (0.62 and 0.8).
6. **No film until every second has a scene.** The master refuses holes. The Caesar series meets the same wall.
7. **A page is placed by hand** in the scene file; the scene editor has no button for it.
8. **Not ready for upload:** the Rhône half names nine kinds of open things, among them draft scenes, disputed facts, facts to be signed and the final voice.

## Proposal: which piece when

| Piece | For | How much (a guess) |
|---|---|---|
| Wide map | Who goes where, days, distances | The rest of the time |
| Close map | A place where something is decided | 2 to 4 places, at least two views each |
| Page on the running map | A plan, a fear, a memory, a doubtful story | Whenever it is not happening now |
| Full book page | The film speaks to the viewer: who, how many, who tells us, how it ended | About one every 90 seconds, at a turn, never within 20 seconds of another card |
| Chapter card | A new place or question | 5 to 7 |
| Drawn scene | A moment between people that no map shows | At most one; no scene type yet |
| Lab idea | What the episode is remembered for | One |

## Proposal: the way to a finished episode

1. Script and voice, with [silences](gaps.md#let-the-picture-speak-first).
2. The storyboard says for each beat which map, whether it is real, planned, feared or remembered, and which page or card.
3. **Rough cut of the whole episode**: storyboard pictures, draft voice, cards, music. The brief's `fidelity` already knows this level (`animatic`); no brief has used it. The owner watches it once before anything is built.
4. The look stands still for this film; new ideas go to the next one.
5. Scenes replace pictures one by one in the same cut. One thread per episode looks after it.
6. Final voice, sound, signed facts, drawing in 4K.

**Unproven:** that a rough cut shows what bores; all numbers in the table; whether voice and music fit, since an agent cannot hear them.

## If it is built

In this order, each small: the master fills a beat without a scene with its storyboard picture; it takes the scripts of an episode in a row; it warns when two cards stand closer than 20 seconds; a passage between the wide and the close map; a sound for pages.

The code of the trial is in [`scratch/lab/whole/`](../../scratch/lab/README.md).
