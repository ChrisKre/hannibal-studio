# Shared studio: what is open

The setup is decided, the steps are the proposal the owner said yes to on 29 December ([#627](https://github.com/ChrisKre/hannibal-studio/issues/627)). Steps 1 to 3 must not change a Hannibal picture.

| Step | What is done afterwards | State |
|---|---|---|
| **1. Settings instead of names** | No shared code names a side, person or city | Done, but for what waits for a later step (below) |
| **2. One folder per effect** | Two series add effects without touching the same file | Done ([README](README.md#the-collection-of-effects)); troops stay with the renderer until another war needs them (step 5) |
| **3. The folders** | Each new series has a folder of its own, with the same guards | Done ([README](README.md#the-folder-of-a-series)); Hannibal stays in the repository's own folders ([decision](../../decisions/2026-12.md#30-december-2026-0716-hannibals-folders-stay-where-they-are)) |
| **4. The trial** | A one-minute map explainer, in a Claude project of its own | Built: how Stuttgart grew (`series/stuttgart/`, the owner's pick of 30 December): script, map, scene, voice, preview film. Waits for the owner's view of the film |
| **5. The next campaign** | Pieces, front lines and dates of another war | When the owner asks for it |

## Left of step 1, and when it is done

Each of these needs a second series, or a move that a later step makes anyway. The last names stand in 6 files, 8 lines.

- **With step 5:** the pieces of the troops and the element catalogue still know Gauls and Rome. They leave when another war brings its own.
- **With step 4:** years count before Christ only, in the events and on the map over time. The first explainer has years after Christ, but needed neither events nor that map, so nothing was built for it.
- **With step 5:** the campaign map colours the land of two sides. The settings say which two; a third needs a change in the drawing.

## Open for later

- What counts as a source in an explainer: a data set with its date and licence, checked how? Tried in `series/stuttgart/`: what was measured is written down as a passage in the free library (which files, which rectangle, the figures), and facts rest on that passage like on any other. The checker sees the figures, not the measuring; `npm run map -- growth` measures again.
- A one-minute script has no beat sheet and no episode of its own. Does an explainer need them?
- Reference pictures for every series, drawn again with each shared change, on small invented ground.
