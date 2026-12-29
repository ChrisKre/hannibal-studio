# Shared studio: what is open

The setup is decided, the steps are the proposal the owner said yes to on 29 December ([#627](https://github.com/ChrisKre/hannibal-studio/issues/627)). Steps 1 to 3 must not change a Hannibal picture.

| Step | What is done afterwards | State |
|---|---|---|
| **1. Settings instead of names** | No shared code names a side, person or city | Done, but for what waits for a later step (below) |
| **2. One folder per effect** | Two series add effects without touching the same file | Begun: the contract and three effects ([README](README.md#the-collection-of-effects)) |
| **3. The folders** | `engine`, `kits` and `series/NAME`, moved in one pull request when no other is open. The guards of `content/checks/`, the size rule and the hooks go by folder names: they move, with their tests, in the same pull request | Open |
| **4. The trial** | A one-minute map explainer, in a Claude project of its own | Open; its topic is the owner's choice |
| **5. The next campaign** | Pieces, front lines and dates of another war | When the owner asks for it |

## Left of step 1, and when it is done

Each of these needs a second series, or a move that a later step makes anyway. The last names stand in 7 files, 17 lines.

- **Step 2 goes on with** smoke, volleys, fire, camps, banners and the map signs. The signs wait until the pull requests that change them are merged. Adding, moving and folding an entry by hand in the editor still goes by lists of names (`src/studio/ops.ts`, `src/studio/names.ts`, `src/web/editor.ts`, `src/web/timeline.ts`); they follow the collection next.
- **With step 2:** the pieces, the element catalogue and the city models (`src/web/block-cities.ts`) still know Gauls, Rome and eight cities. They leave with the folders of the effects.
- **With step 3:** the settings are read from this repository's `data/`, not from the folder named by `HANNIBAL_ROOT`. Each series gets its own once it has a folder.
- **With step 4:** years count before Christ only, in the events and on the map over time. The first explainer has years after Christ and shows what is needed.
- **With step 5:** the campaign map colours the land of two sides. The settings say which two; a third needs a change in the drawing.

## Open for later

- What counts as a source in an explainer: a data set with its date and licence, checked how?
- Reference pictures for every series, drawn again with each shared change, on small invented ground.
