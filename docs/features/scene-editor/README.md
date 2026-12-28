# Scene editor

**The page where you watch a scene the agent made, correct it, and hand your corrections in.**

![The editor today: the picture, the timeline below, what is selected at the right](evidence/today.jpg)

| | |
|---|---|
| **State** | Built, and it opens all four Rhône scenes. It is hard to use, and so far no real scene has been corrected with it from start to finish. A new arrangement is chosen as a clickable wireframe, **not built** |
| **Still open** | [proposal.md](proposal.md): what comes next, in which order, and the questions left |
| **Decided in** | [decisions](../../decisions.md#the-scene-editor) |

## What it is for

The agent makes the whole scene. You correct it, and you may add single things. Whole scenes are not built by hand here, and facts and scripts are not edited here.

## What you can do today

Start it with `npm run studio` and pick a scene.

| You | How |
|---|---|
| Watch the scene as the viewer will see it | Space, the slider, or a click on a sentence. It opens where the scene is first on screen |
| Look around freely | Drag the map or turn the wheel. An orange frame says that this is not the film. C or Play goes back |
| See what a thing is, what backs it, and who may change it | Click it in the picture or in the list |
| Move something | Drag it. A group moves as a whole; with Alt only at this second |
| Make it earlier or later | Drag its mark on the timeline, or −0,5 / +0,5 / jetzt at the right |
| Swap an element for another | "Ersetzen" at the right |
| Set the camera, or where a group stands, at this second | "◆ Kamera hier", "◆ Schlüssel hier" |
| Take a step back | Ctrl+Z, and Ctrl+Shift+Z forwards again. It asks before it takes back something the agent did |
| Save a picture | "Standbild speichern" |
| Throw everything away, or hand it in | "Verwerfen" puts every file back. "Behalten" makes a pull request |

Keys: space plays, Shift + space plays in the free view, the arrows go 0.1 s (with Shift 1 s), C changes the camera, Esc selects nothing.

**What it cannot do yet:** touch a unit that is in a fight, add or delete a thing, change a text, unlock something, take a note for the agent, turn a unit or make it wider, draw a path. The list shows technical names, and choosing something in it does not take you there.

## Rules

- **The picture is the film's picture.** Editor, stills and film are drawn by the same code from the same scene file.
- **What you change is locked,** and the agent leaves it alone.
- **Nothing says something new by accident.** When you change a thing by hand that nothing backs, it asks for a reason; when a fact backs it, it asks whether that still holds.
- **Every change is checked at once.** With an error, for example a ship on land, you cannot hand in.
- **Nothing reaches `main` without a pull request.**
- **Your corrections are kept as rules** for the next version of the scene.
- **Times hang on the sentences.** When the voice is longer or shorter, everything moves along.

## How it is made

| What | Code | Exactly |
|---|---|---|
| The page and its timeline | `src/web/editor.ts`, `timeline.ts`, `free-view.ts` | |
| The server behind it | `src/studio/serve.ts` | |
| Every change as a named step; undo, redo, discard | `src/studio/ops.ts`, `journal.ts` | [Operations](formats.md#operations-and-the-journal-srcstudio) |
| The same steps for the agent | `npm run studio -- …`, `src/studio/mcp.ts` | [Operations](formats.md#operations-and-the-journal-srcstudio), [commands](../../commands.md) |
| Several answers of the agent to compare | `src/studio/takes.ts` | [Takes](formats.md#takes-contenttakesidjson) |
| What a session changed, and refusing it | `npm run studio -- changes`, `reject` | [Session](formats.md#what-changed-in-a-session-259) |
| Handing in, and learning from it | `src/studio/keep.ts`, `corrections.ts` | [Corrections](formats.md#the-owners-corrections-teach-the-agent-contentcorrectionsbriefjson-260) |
| What a thing is, and what backs it | `src/studio/inspect.ts`, `evidence.ts` | |
| German words for checks and refusals | `src/studio/german.ts` | |

## Other features

- **Needs:** the [scenes](../scenes/README.md), the [renderer](../renderer/README.md), the [catalogue of elements](../storyboard-and-elements/README.md), [voice and sound](../voice-and-sound/README.md).
- **Used by:** the next version of a [storyboard](../storyboard-and-elements/README.md), which reads your corrections.
- **Goes with:** [encounters](../encounters/README.md), which says how troops move and clash. How that is set by hand belongs here.
