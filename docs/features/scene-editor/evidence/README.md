# Scene editor: evidence

The tests exist for each part. **What is missing is the proof that counts: the owner has not corrected a real scene with it.** An agent has, [on a copy](#one-real-scene-corrected-by-an-agent). No session has reached the repository, and `content/corrections/` holds no correction made by hand.

**The scenes named `rhone-uebergang…` on this page are deleted** (30 December 2026, the film is told in two new ones). To make a picture again, take them from git at `af27255f`.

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
| A way that ends on a foe becomes an attack that touches within half a second of what was said when it goes straight, within 1.5 when it takes a bend; three versions are compared and one is taken; one undo each | `tests/editor-fights.test.ts`, the last one in Chrome, on an invented scene | ✔ |
| Who marches past his foe comes back | `tests/editor-fights.test.ts` | ✔ |
| The same on the real landing at the Rhône, 1600 × 900: its attack taken out, then made again by hand with three units | Tried by a script on 29 December. The three versions were there after about 23 seconds | ✔ without page errors |
| A fight worked out beside the page, or on from an earlier one, is the same fight | `tests/editor-units.test.ts` | ✔ |
| The handles on a real fight: `am-ufer` in `rhone-uebergang`, 1920 × 950 | Tried by a script on 28 December: turn, widen, a way through the river refused, a way for one unit and for three with a bend, taken back | ✔ without page errors |
| An army on the campaign map is clicked on a man, moved, its way bent, its march retimed on the timeline, sent off with a reason, the march deleted; order and commander change | `tests/editor-army.test.ts`, the last one in Chrome, on an invented scene | ✔ |
| The same on the real map: `rhone-uebergang-karte`, 1600 × 900 | Tried by a script on 28 December: Hannibal's march to the Rhône moved, bent, sent on, taken back | ✔ without page errors |
| Words of a text and of a sign change, a statement is asked for what backs it, a comma is not; a group goes with what hangs on it and one undo brings all of it back; a click locks and unlocks | `tests/editor-things.test.ts`, the last one in Chrome, on an invented scene | ✔ |
| The same on the two real Rhône scenes, 1600 × 900: a sign and a caption reworded, the sign moved and given back, Scipio's army deleted with his thought and brought back, a battle deleted | Tried by a script on 29 December | ✔ without page errors |
| Everything on those scenes that can be deleted leaves a scene that can be read | Tried by a script on 29 December, on all three Rhône scenes | ✔ |
| After a pull the next click counts; writing is clicked anywhere on it; Enter keeps a note; an attack that now touches later is named at once and put right by one click | `tests/editor-units.test.ts`, `editor-things.test.ts`, `editor.test.ts`, `editor-fights.test.ts`, in Chrome, on invented scenes | ✔ |
| The camera arrives at the picture at the second it was set in | `tests/intents.test.ts` | ✔ |
| An army is pulled where it has no room: that is known before anything is written, and it says where the men stand instead | `tests/editor-army.test.ts`, in Chrome, on an invented scene; tried by hand on `rhone-uebergang-karte` on 29 December (Hannibal into the Alps: the men camp 116 km beside) | ✔ |
| The fixed views of the campaign map stand side by side; one is taken at the start of a part, one is replaced everywhere by the free view, one undo takes that back | `tests/editor-views.test.ts`, the last one in Chrome, on an invented scene; tried on `rhone-uebergang-karte` on 29 December ([picture](views.jpg)) | ✔ |
| A sign and a day are added: shown before they are saved, refused without what backs them, for the sentence or the part, locked, one undo step; every kind passes the checks of the signs | `tests/editor-add.test.ts`, the last one in Chrome, on an invented scene; tried on `rhone-uebergang-karte` on 29 December ([picture](add.jpg)): a word at Hannibal, 90,000 men, a way over the Alps, a question, a day | ✔ |
| The help page lists every key that is bound, and no key twice | `tests/editor.test.ts` | ✔ |
| The same on a real scene: `rhone-uebergang`, 645 seconds, 44 sentences, at 2560 × 1330 and 1920 × 950 | Tried by a script on 28 December: click a unit in the fight, note, list, help, before and after | ✔ without page errors |
| It is clear to the owner | Needs a try by the owner | open ([#391](https://github.com/ChrisKre/hannibal-studio/issues/391)) |
| It is quick enough on the owner's PC | The trial page of 26 December: [renderer](../../renderer/evidence/README.md#speed) | ✔ for the drawing. The editor itself is not measured there |

## One real scene, corrected by an agent

29 December 2026, a copy of `rhone-uebergang` and of `rhone-uebergang-karte`, 1920 × 950, in the cloud without a graphics card, with mouse and keyboard only: the flight of the Gauls earlier with a reason, three units moved together, the touch retimed, a caption reworded, the camera set, a note, the hand-in on a branch of the copy. Everything could be done. These things got in the way:

| What stopped it | Now |
|---|---|
| After a bar was pulled, clicks on other bars did nothing | repaired |
| Writing could be clicked only near its middle | anywhere on it |
| "◆ Kamera hier" jumped back to the old picture: the move only began there | the camera arrives there |
| Three units moved, and an error stood unseen under "Offen", with ids and seconds | said at once, with names and times, and one button puts it right |
| After "abgeben" nothing seemed to happen for over 4 seconds | "Wird abgegeben …" |
| The hint said "ziehen verschiebt es" while the fight decided | says what is true, also for several units |
| "Fliehen" and "Fassung" were missing while a unit pushes or gives way, and the buttons stood below the edge | there, and on top |
| The timeline did not go to the chosen unit | it does |
| No time was shown while a bar was pulled, and the list of steps said only "Neue Zeit" | the time stands at the pointer; the step says who does what from when |
| Enter did not keep a note; the search in "Liste" had to be clicked first | both work |
| The words question showed neither the new words nor what the facts say | shows both |
| On the campaign map a click on a city takes nothing | open |
| All fights of a scene count as one thing when a change is refused | open |

What this does not show: whether it is clear to the owner, and how fast it is on the owner's PC.

Without a graphics card the editor is too slow to work with; the page says so. There the Rhône scene opens after about 14 seconds.

**Waiting after a change to a fight.** Working out the big fight on the Rhône again, measured on 28 December in the cloud, without the drawing. The film is the same to the last bit in all five trials.

| Change | At first | Now |
|---|---|---|
| Nothing kept yet (opening the scene) | 10.9 s | 9.1 s |
| The flight begins 2 seconds later | 8.8 s | 3.2 s |
| A unit gets a wider front | 11.4 s | 6.0 s |
| Three units are sent on a new way | 20.2 s | 13.8 s |
| That way changed, and the two sides miss each other | 31.4 s | 20.4 s |

Drawing without a graphics card adds several seconds. The page stays usable meanwhile, but the next change waits. Not measured on the owner's PC.

## The pictures

`today.jpg` and `before-after.jpg`: the studio in Chrome in the cloud, 28 December 2026, scene `rhone-uebergang`, a copy made for the trial; the note and the agent's change in them are pretended. `path.jpg`: the same scene, a trial, nothing of it is in the film. `fight.jpg` and `versions.jpg`: the same scene on 29 December, a trial too. `army.jpg` and `words.jpg`: the scene `rhone-uebergang-karte`, a trial too.

**Tried in the wireframe,** by a script in Chrome and by the owner in the browser: selecting, bars, notes, a path, its manoeuvre per section, the encounter, comparing three versions, undo. **What the owner said on 28 December:** "That's the right direction!"; path movement "works good"; the change into the fight must be smoother and the curves were clunky, which led to the menu.

**Not shown by it:** how it feels in the real editor, and how the troops really move in the four kinds of curve. That is tried in [encounters](../../encounters/proposal.md).

## Make it again

```
node --test tests/editor.test.ts tests/editor-units.test.ts tests/editor-fights.test.ts tests/editor-army.test.ts tests/editor-things.test.ts tests/studio.test.ts tests/studio-ops.test.ts tests/studio-takes.test.ts tests/studio-tools.test.ts tests/studio-corrections.test.ts    # needs Chrome
npm run studio                                  # the page itself; needs the built stages
```

Look again when `src/web/editor*.ts`, `src/web/timeline.ts` or `src/studio/` changes.
