---
name: scene-build
description: Build a whole scene, for any series of this studio, from its storyboard (the brief), through the studio tools, and make it ready before the owner sees it, with groups, places, intentions, keys, camera, words, light, checked for ground, pace and colour. Also the later pass over a scene the owner adjusted, which keeps his locked hand. Use when a brief is approved and its scene is due, or the owner asks for a draft scene, or a scene needs another pass.
---

# Scene build: from the brief to a scene the owner only adjusts

Decided 15 Dec 2026 ([decisions](../../../docs/decisions.md)): the agent makes everything first, and the owner adjusts afterwards. Story [#300](https://github.com/ChrisKre/hannibal-studio/issues/300). This is Part 2 of the scene designer's role ([roles/scene.md](../../../docs/design/roles/scene.md)). Binding: [AGENTS.md](../../../AGENTS.md), [evidence](../../../docs/evidence.md), [storytelling](../../../docs/storytelling.md), [style](../../../docs/style.md). Formats: [scenes](../../../docs/features/scenes/formats.md#scenes-contentscenesidjson), [operations](../../../docs/features/scene-editor/formats.md#operations-and-the-journal-srcstudio).

## The rule of the hand

Change scenes **only through the studio tools**: `npm run studio -- op BATCH.json` or the `apply` tool of the MCP server (`node src/studio/mcp.ts`). Never write a scene's JSON by hand. Each batch is journaled as yours, and the owner reads it in `history`. Never pass `--who owner`. What the owner moved, retimed, keyed or added is locked, and your operations on it are refused.

## Which look

The look is the one your series' start page names ([AGENTS.md](../../../AGENTS.md)). This skill builds only what the studio's tools draw, and that is the [block style](../../../docs/style.md#the-block-style) (decided 26 Dec 2026). The tools below draw it ([what is built](../../../docs/features/renderer/README.md)); a still says so when a scene shows something blocks cannot draw yet. Build with what the catalogue has, one group per body the sources name. Not yet in the tools, so do not write them into a scene: the kind of troops, front width, form line, give way, break, hide, circle, throw. When a beat needs one, note it in the brief's `needs`.

## 1. Read

- The brief (`content/briefs/SCRIPT.json`): its header, and each beat's card (stage, camera, `happens`, `cast`, `time`, `effects`, `words`, `sources`). Check whether it is approved (`approved`). If it is not, build only as a draft, and say so.
- The script's beats and times: `npm run scene -- times SCENE` for a sibling scene, or `npm run studio -- inspect SCENE`.
- Where the cast stands: `npm run place -- BRIEF` turns each placement in words into stage metres on the built stage. Never invent a coordinate. A place you need goes into the scene's `places` with its `why`.
- Where every army stops on the wide maps: `content/stops/SCRIPT.json` ([format](../../../docs/features/scenes/formats.md#stops)), with `npm run scene -- stops SCRIPT` for the table and the maps. The scene draws the armies there, and each group says in `for` whose it is. A board from before the rule has none until one of its wide cards changes; then write it first.
- The facts behind each beat: `npm run uses -- FACT`, `npm run find`.

## 2. First pass: batch by batch

1. **The skeleton**, as one `new` operation: `format`, `title`, `script`, `stage`, `timing` (the same as the script's other scenes, so they share a clock), `places` (from the placements, each with `why`), a camera key per card (its `camera.start`; the move comes in step 3), and `groups` (one per cast entry: `element`, `side`, `for`, `count`, `basis`, `facts`, and `keys: []`), `texts: []`. Mark it `"status": "draft"` while its brief is not approved. If the scene exists, skip this step and change it with operations.
2. **What happens**: one batch per beat of `intents` (`add` to `intents`: march, cross, attack, retreat, hold, camp, each with `facts` or `assume`). Write what the card says happens. Use hand keys only where an intention cannot say it (a fade, a facing, a single mark).
   Where an army comes near a river, name the river in the scene's `rivers` and write in the group's `banks` on which bank it stands and when it crosses, by its facts or as a guess ([format](../../../docs/features/scenes/formats.md)). The check refuses a scene that says nothing. Then read `npm run scene -- banks SCENE` against the script, sentence by sentence: a wrong entry is not noticed by the check.
3. **The camera**: `key` on `camera` per card, from its start to its end, with `seconds` and an `ease`. Every move follows something that happens. **On the campaign map the camera stands still** ([rule](../../../docs/features/campaign-map/README.md#the-camera-stands-still)): two or three fixed views an episode, changed by a cut, and one dive before a close stage, whatever the card says.
4. **Words, light and effects**: `add` to `texts` from the card's `words` (never what the voice is saying at that moment). Add `time` keys from the card's `time` (`facts` or `assume`). Add effects only from the catalogue. On the campaign map, `add` to `signs` the tools the card names ([format](../../../docs/features/campaign-map/formats.md)): at most one a sentence, gone with it, words that add to the voice, a number only from its fact; look at a still of each, because a sign must not cover the banner it speaks about.
5. **Between stages**: `cut-to-stage` where the brief tells a beat on another stage.
6. **Sound**: the elements already bring their default cues (boats row while they move, a fight clashes); `npm run sound -- cues SCENE` lists them. `add` to `sounds` only what the picture does not bring and the card's `sound` asks for (a river under the crossing, a shout the voice names), each pinned to a beat (`at`, `until`, `gain`). Keep it sparse. A gesture sound (the horn) needs a `why`. A default that is wrong is replaced or silenced by a cue with its `auto:` id.

Give every batch a `note` saying which beat it is for, and use `--dry` first when you are unsure.

## 3. Check until it is ready

After every batch, read what it reports (pace, and who stands where nobody can stand), then fix it with the next batch, or `undo` and try again.

- `npm run studio -- still SCENE S…` at each card's `still`. Compare it with the card. A difference from the approved brief goes back to the owner as a new brief version, never silently into the scene.
- `npm run studio -- clip SCENE FROM TO` around every fast move and every fight. Look at its frames.
- `npm run studio -- ready SCENE` is the gate. **Ask the owner only when it says "ready for the owner"**: the check, pace, ground (every man, block and boat) and one empire in one colour all hold. Ground needs no built stage. Write `afloat`, `stands` or `how` only where the story has it so, never to silence the check.

## 4. Hand over

Open a pull request with the scene, its batches (`npm run studio -- history SCENE`), the stills beside their cards, what is `assume`d or invented, and the `ready` output. The owner adjusts in the editor; his changes are locked.

## 5. The next pass

When the brief or the facts change after the owner adjusted the scene, apply your batches with `--skip-locked` (`skip_locked` in MCP). Operations on what he locked are left out and listed, and the rest applies. Never unlock anything, and never work around a lock by removing and adding.

Read his adjustments first (`npm run studio -- history SCENE --who owner`, and `inspect` shows `[locked]`). Each one is a lesson: write it into the brief's round as feedback, so the next scene starts closer.

## Never

- Change the script, the facts or the ground.
- Show weather, night, a date, a fight or a death toll without a fact or an `assume`.
- Read a count of marks or blocks as a number of men.
- Hand over a scene `ready` does not pass.
