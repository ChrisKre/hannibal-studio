# Scene editor: evidence

The tests exist for each part. **What is missing is the proof that counts: no real scene has been corrected with it from start to finish.** No session has reached the repository, and `content/corrections/` holds no correction made by hand.

| What must hold | Shown by | Result |
|---|---|---|
| A still from the editor is the film's still, byte for byte | `tests/studio.test.ts` | ✔ |
| Undo, redo and discard put the files back; a killed editor offers its session again | `tests/studio.test.ts`, `tests/studio-ops.test.ts` | ✔ |
| Handing in makes one commit on a branch of its own and leaves the checkout alone | `tests/studio.test.ts` | ✔ |
| The agent cannot change or unlock what the owner locked | `tests/studio-ops.test.ts`, `studio-takes.test.ts`, `studio-tools.test.ts` | ✔ |
| A click never frees the camera, Play shows the film, the agent's changes appear with a name | `tests/studio.test.ts`, in Chrome | ✔ |
| Corrections reach the next version as rules | `tests/studio-corrections.test.ts` | ✔ |
| One whole correction works: a unit in a fight found and clicked, a sentence replayed, a note sent and answered, before and after compared, the change refused, handed in with a reason | `tests/editor.test.ts`, in Chrome, on an invented scene | ✔ |
| A unit is pulled, turned and widened, a way moved and drawn, a bar pulled, the bends chosen, a flight set with its reason; each is one step, and one undo takes it back | `tests/editor-units.test.ts`, the last one in Chrome, on an invented scene | ✔ |
| Each deed names the line of the file it follows from; units in one another and a flight without a reason are named, in German | `tests/editor-units.test.ts` | ✔ |
| A fight worked out beside the page is the same fight | `tests/editor-units.test.ts` | ✔ |
| The handles on a real fight: `am-ufer` in `rhone-uebergang`, 1920 × 950 | Tried by a script on 28 December: turn, widen, a way through the river refused, a way for one unit and for three with a bend, taken back | ✔ without page errors |
| The help page lists every key that is bound, and no key twice | `tests/editor.test.ts` | ✔ |
| The same on a real scene: `rhone-uebergang`, 645 seconds, 44 sentences, at 2560 × 1330 and 1920 × 950 | Tried by a script on 28 December: click a unit in the fight, note, list, help, before and after | ✔ without page errors |
| It is clear to the owner | Needs a try by the owner | open ([#391](https://github.com/ChrisKre/hannibal-studio/issues/391)) |
| It is quick enough on the owner's PC | The trial page of 26 December: [renderer](../../renderer/evidence/README.md#speed) | ✔ for the drawing. The editor itself is not measured there |

Without a graphics card the editor is too slow to work with; the page says so. There the Rhône scene opens after about 21 seconds, 14 of them for working out its fights; after a change to its big fight the new picture comes after 15 to 60 seconds: longest when the change makes the two sides miss each other, because their meeting is then reckoned again and again. The page stays usable meanwhile, but the next change waits. **Too slow for trying things out**, also on a quicker computer; not measured on the owner's PC.

## The pictures

`today.jpg` and `before-after.jpg`: the studio in Chrome in the cloud, 28 December 2026, scene `rhone-uebergang`, a copy made for the trial; the note and the agent's change in them are pretended. `path.jpg`: the same scene, a trial, nothing of it is in the film.

**Tried in the wireframe,** by a script in Chrome and by the owner in the browser: selecting, bars, notes, a path, its manoeuvre per section, the encounter, comparing three versions, undo. **What the owner said on 28 December:** "That's the right direction!"; path movement "works good"; the change into the fight must be smoother and the curves were clunky, which led to the menu.

**Not shown by it:** how it feels in the real editor, and how the troops really move in the four kinds of curve. That is tried in [encounters](../../encounters/proposal.md).

## Make it again

```
node --test tests/editor.test.ts tests/editor-units.test.ts tests/studio.test.ts tests/studio-ops.test.ts tests/studio-takes.test.ts tests/studio-tools.test.ts tests/studio-corrections.test.ts    # needs Chrome
npm run studio                                  # the page itself; needs the built stages
```

Look again when `src/web/editor*.ts`, `src/web/timeline.ts` or `src/studio/` changes.
