# Shared studio: what is open

The setup is decided, the steps are the proposal the owner said yes to on 29 December ([#627](https://github.com/ChrisKre/hannibal-studio/issues/627)). Steps 1 to 3 must not change a Hannibal picture.

| Step | What is done afterwards | State |
|---|---|---|
| **1. Settings instead of names** | No shared code names a side, person or city | Begun: 21 files and 68 lines are left (`LEFT` in `tests/series-names.test.ts`) |
| **2. One folder per effect** | Two series add effects without touching the same file | Open |
| **3. The folders** | `engine`, `kits` and `series/NAME`, moved in one pull request when no other is open. The guards of `content/checks/`, the size rule and the hooks go by folder names: they move, with their tests, in the same pull request | Open |
| **4. The trial** | A one-minute map explainer, in a Claude project of its own | Open; its topic is the owner's choice |
| **5. The next campaign** | Pieces, front lines and dates of another war | When the owner asks for it |

## Left in step 1

- **The old kinds of groups** (`allobroges`, `romans`, …) in `src/scene/model.ts`. No scene file uses them any more.
- **Years** count before Christ only, in the events and on the map over time.
- **Realms** have a ground colour for Carthage and Rome only.
- **Camps, men and banners** ask whether a side is Rome. They should ask for a kind of camp, of men and of cloth that the settings give a side.
- **German names** of sides and people in `src/studio/names.ts`.
- **The settings are read from this repository's `data/`**, not from the folder named by `HANNIBAL_ROOT`. A second series needs that changed.

## Open for later

- What counts as a source in an explainer: a data set with its date and licence, checked how?
- Reference pictures for every series, drawn again with each shared change, on small invented ground.
