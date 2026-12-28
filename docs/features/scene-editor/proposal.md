# Scene editor: what comes next

The arrangement and the order of building are decided (28 December 2026). How each part works in detail is a proposal until it is built and you have used it. Epic: [#246](https://github.com/ChrisKre/hannibal-studio/issues/246), discussion: [#403](https://github.com/ChrisKre/hannibal-studio/issues/403).

**Try it:** the [clickable wireframe](https://claude.ai/artifact/JEJbdB28G9xnMCvEFtdNbX) (private page). It shows real pictures of the Rhône scene; it saves nothing and is not the studio.

## The new arrangement

![Wireframe: one unit selected, its settings at the right, what each unit does as bars below](evidence/wireframe-scene.jpg)

- **Tools at the left, few and named:** select, add, note.
- **The settings of the selected thing always at the right.** Decided; settings beside the thing were the other option.
- **The timeline shows sentences and deeds.** On top the spoken sentences, below them what each unit does: hold, march, fight, give way, flee. A strip above shows the whole scene, the timeline only the part you work on.
- **Names instead of ids:** "Gallier, vorn Mitte".
- **With nothing selected,** the panel names the three things you need most.

## The order of building

Decided on 28 December. The film in production says when a step is needed.

| Step | You can then … | Issues |
|---|---|---|
| **1. Find your way, and tell the agent** | see what is what, play one sentence again, click units in a fight, leave a note at a spot and answer what the agent did | [#389](https://github.com/ChrisKre/hannibal-studio/issues/389), [#390](https://github.com/ChrisKre/hannibal-studio/issues/390), [#391](https://github.com/ChrisKre/hannibal-studio/issues/391), [#394](https://github.com/ChrisKre/hannibal-studio/issues/394), [#398](https://github.com/ChrisKre/hannibal-studio/issues/398), [#399](https://github.com/ChrisKre/hannibal-studio/issues/399), [#400](https://github.com/ChrisKre/hannibal-studio/issues/400) |
| **2. Move units and draw their paths** | turn a unit, widen it, choose what it does, draw its way and say how it takes a curve | [#456](https://github.com/ChrisKre/hannibal-studio/issues/456), [#457](https://github.com/ChrisKre/hannibal-studio/issues/457) |
| **3. Encounters** | end a path on the enemy, get a fight, and pick among its versions | [#539](https://github.com/ChrisKre/hannibal-studio/issues/539) |

Without a place in the order: change words, delete, unlock ([#392](https://github.com/ChrisKre/hannibal-studio/issues/392)); light and mood ([#393](https://github.com/ChrisKre/hannibal-studio/issues/393)); add signs and troops ([#395](https://github.com/ChrisKre/hannibal-studio/issues/395), [#396](https://github.com/ChrisKre/hannibal-studio/issues/396)); the camera's path ([#397](https://github.com/ChrisKre/hannibal-studio/issues/397)); the whole film ([#401](https://github.com/ChrisKre/hannibal-studio/issues/401)); sound on the timeline ([#402](https://github.com/ChrisKre/hannibal-studio/issues/402)). *Recommended:* #392 with step 1, because it is small and missing everywhere.

**A step is done** when you have corrected one real scene with it, without help, and said what stopped you. A test in Chrome walks the same way.

## How a unit is handled

- **A click anywhere on it selects the whole unit.** Single blocks cannot be moved.
- **One handle turns it, two at its ends make the front wider.** The blocks rearrange while you pull.
- **What it does is a row of bars** on the timeline. A bar is moved, stretched, replaced or deleted.
- **Its kind of troops can be changed:** shape, spacing and way of moving change with it.
- **For a fight you set who gives way and when.** That names a fact or a reason; the blocks do the rest.
- **A commander is moved by his portrait square.**
- **The ground is checked under the whole unit:** water, steep rock, another unit.
- **A hidden unit has a dashed outline,** only in the editor.
- **What a unit is, and how its blocks are counted:** [encounters](../encounters/formats.md#what-a-unit-is).
- **A number of blocks is not a number of men,** and the panel says so.

## Paths

![Wireframe: a path with a curve, and the menu that says how the troops take it](evidence/wireframe-curve.jpg)

You pull the yellow arrow of a unit, or of several units together, across the ground. The end of its bar says when it arrives. Water is refused, unless there are boats.

**How the troops take a curve depends on the manoeuvre, so you choose it from a menu** (decided). It holds for the whole path, and each section between two points can have its own:

| Choice | What you see | Found in the real drawing code (a trial) |
|---|---|---|
| Automatisch | The studio picks | |
| Hintereinander | The outer unit leads, the others swing in behind; at the end they form the line again | With several units the last arrives about 15 seconds after the first. Before a fight that time must be there |
| Als Reihe schwenken | The whole line wheels round its inner end | The bend needs a radius of half the line plus 2.5 block lengths; if it is tighter, the editor warns |
| Front behalten | Nobody turns, the line shifts sideways | On a long way it looks like sliding, so it is for short ways |
| Jede für sich | Each unit turns alone | Needs gaps of half a unit, or the corners overlap |
| Kehrt | Turns round on the spot | In the wireframe only named, not shown |

**Open:** the wireframe also asks how tight the curves are (eng, mittel, weit). *Recommended:* leave it out at first, because the drawn path already says it and the two could contradict each other.

## Encounters

A path that ends on an enemy becomes an encounter ("Begegnung"). The march runs into the fight without a halt. The panel shows who takes part, from which side, how it ends and which fact backs that; "Andere Fassung" plays the same event in another way, and three versions can be watched side by side. The same version always gives the same film.

How troops clash, and what the agent writes for it, is worked out in [encounters](../encounters/proposal.md) and waits for its own answers.

## You and the agent

Both work on the same file with the same steps, so whatever the menu offers the agent can write too.

1. **You leave a note at a spot** ("die Flucht beginnt zu früh").
2. **The agent changes it, or offers takes.** What you touched stays locked.
3. **You see the change marked** and keep or refuse it.
4. **You hand in** with one sentence of why, which the agent reads before its next version.

## Questions still open

1. **May the question "what backs this?" wait until you hand in?** Today it interrupts you before the change. *Recommended:* yes; the wireframe collects such questions under "Offen", and handing in waits for the answers.
2. **Do notes go to the agent at once, or together when you press send?** *Recommended:* together, as on the Episode pages, so that it answers the whole picture and not half a thought.

## Later, when a film needs it

- **The evidence lens in the editor:** the picture coloured by how sure each thing is. It exists in the preview page.
- **A request box:** "Numidians two seconds later" becomes steps you see before they apply.
- **A curve editor** for how a movement speeds up and slows down.
- **An editor for adventure scenes** ([proposal](../adventure-scenes/proposal.md)).

**Not planned:** a globe, an After Effects plugin, a second project format, editing facts or scripts in the editor.
