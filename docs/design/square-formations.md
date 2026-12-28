# Design topic: units of blocks

**Status: decided by the owner on 26 December 2026, partly built** ([what is, what is not](../features/renderer/README.md)) ([decisions](../decisions.md)). How the pieces look, their sizes and colours: [style guide](../style.md#the-pieces). This page has the rules behind them, how a unit is edited and what it changes in making a scene. Open: [how it is built](#what-it-changes-in-making-a-scene). Discussion: [#442](https://github.com/ChrisKre/hannibal-studio/issues/442). The versions that were not picked are in git's history of this page.

![All kinds of troops and Hannibal with his guard](../style/troops.jpg)

## The rules

Approved on 26 December:

- **Block = troops, round piece = one person, portrait = a main character.** A round piece carries a sign (messenger, scout, standard bearer, guide) or a letter for a named person.
- **Hannibal's guard: eight small gold-rimmed blocks.** They ride before and behind him, stand in a ring when he halts, and open it for a messenger. Four on the campaign map. No fact describes his guard, so it is a guess and must be marked as one.
- **Hiding:** the blocks go dark and flat, and trees or rocks cover them. A dashed line shows the viewer where they are; it is a sign for the viewer, not a thing on the ground.
- **Ground:** a block stands on the real height and tilts with it, sinks when it swims, leaves a trodden trail, and shares the one sun. A narrow path makes two files.
- **Campaign map:** a unit stays closed and small. One unit stands for the whole army on wide maps; the kinds of troops appear when the camera is near.
- **In a battle scene a block is not a fixed number of men**, and a fallen block is not a counted loss; only the ratio between the armies is right. **On the campaign map 1 block stands for 1,000 men** (owner, 27 December, [#502](https://github.com/ChrisKre/hannibal-studio/issues/502)). Where no source tells losses, blocks are pushed and do not fall. Who gives way and who breaks is a claim and needs a fact.

How units march, hide, cross a river and fight can be seen moving on the canvas ["Blocks in the field"](https://claude.ai/artifact/5gr17yPhRRx2dFSqT6wPvS) (private to the owner). Only the movement counts there: its colours are brighter than the decided ones, and its campaign map is replaced by [campaign map](../features/campaign-map/README.md).

## The kinds of troops

| Kind | Blocks | Moves | Rests on |
|---|---|---|---|
| Foot | 25, closed, the cross | Slowly, in line, pushes | [punic-line-at-cannae](../../content/facts/punic-line-at-cannae.json) |
| Light troops | 12 small, loose, a dart | Out in front, throw, fall back | [cannae-cavalry-fight-on-foot](../../content/facts/cannae-cavalry-fight-on-foot.json) |
| Balearic slingers | As light troops, a stone | Low, fast stones | [africa-spain-troop-exchange](../../content/facts/africa-spain-troop-exchange.json) |
| Heavy horse | 12 long blocks, the slash | Fast, in a mass, around the flank | [hasdrubal-turns-on-the-rear](../../content/facts/hasdrubal-turns-on-the-rear.json) |
| Numidian horse | 12 small long blocks, loose | Circle, throw, turn away, never close up | [numidians-keep-allied-horse-busy](../../content/facts/numidians-keep-allied-horse-busy.json) |
| Elephants | 4 large blocks with tusks | Heavily, push others aside | [livy-column-order](../../content/facts/livy-column-order.json) |
| Baggage | Small crates in a long line | Cannot fight | [column-attacked](../../content/facts/column-attacked.json) |
| Legion | 9 groups of 4 with gaps, like a chessboard | In groups; gaps close in the fight | Cannae was deeper than usual: [maniples-deeper-than-usual](../../content/facts/maniples-deeper-than-usual.json) |
| Gauls | As foot, uneven rows and heights | Less in step | The unevenness is a drawing choice |

No archers: no source in the library names them ([#421](https://github.com/ChrisKre/hannibal-studio/issues/421)). Roman horse and Roman light troops use the same shapes in red. These numbers of blocks hold for close views and mean nothing by themselves.

## How editing would work

**One unit stays one thing**, as today's counter is. The squares are never placed by hand: each one's place follows from the unit's settings and the second. That also keeps the rule that a frame follows from the scene file and its second alone.

| The owner wants to | He does |
|---|---|
| Move a unit, or change when it arrives | Drags the unit, or its bar on the timeline, as today |
| Turn it, make the line wider or deeper | Pulls a handle on the unit; the squares rearrange |
| Change the way of a march | Drags points of the path; the column follows the ground by itself |
| Decide what it does | Picks a verb for a time: march, form line, charge, hold, give way, break, regroup |
| Say how a fight goes | Sets who gives way, when, and how hard it is. The squares do the rest |
| Change the kind of troops | Picks another kind; shape, spacing and way of moving change with it |
| Move the commander | Drags his square; another face is a setting |
| Move a single square | Not possible, on purpose |

**What exists:** dragging, retiming, the lock, undo and hand-in work for counters today, with the bugs listed in [editor usability](https://github.com/ChrisKre/hannibal-studio/blob/ddc3a3e/docs/design/editor-usability.md). **What is new:** the unit's shape and verbs as scene elements, and a 3D ground in film and editor instead of Canvas 2D ([#439](https://github.com/ChrisKre/hannibal-studio/issues/439)). The 3D ground is the large part.

None of the editing has been tried. It is reasoned from how the prototype stores a unit: side, kind, place, facing, and three times (form line, clash, break).

## What it changes in making a scene

Asked by the owner on 26 December. A proposal, not built. Read from today's code and scene files; the times are from the prototype.

**The making gets hardly harder, the drawing gets much harder.** One unit is one object, like a counter today, and its blocks are worked out by a formula.

| Step | Today | With blocks |
|---|---|---|
| Facts, beat sheet, script, voice, sound | | Unchanged |
| Storyboard | Names an element, a side and a place | The same, plus the kind of troops and what the ground does (hides, narrows, carries). Its stills are drawn in the new look |
| Scene file | Groups, places, times and intentions (march, cross, attack, retreat, hold, camp) | Keeps its form. A unit also gets its front width, its facing and the kind of troops. New intentions: form line, give way, break, hide, circle, throw |
| Elements | `counter.foot`, `.horse`, `.column`, `.hero`, `fight` | Block units per kind, the round piece, the portrait, the guard. `counter.column` falls away: a marching unit becomes a column by itself. `fight` moves blocks instead of cracking a counter |
| Checks | A counter's point stands on land, a ship on water, nothing moves too fast | The whole area of a unit is checked, also on slopes and the width of a path; hiding needs a wood or a gully |
| The owner's editing | Drag, retime, replace | The same, plus a handle to turn and one to widen. Single blocks cannot be moved |
| Drawing | Canvas 2D, flat | A 3D ground with shadows and trees, in the editor and in the film |

**The large part is the renderer.** Today's drawing cannot do real shadows, or trees that cover a unit. Recommended: one WebGL renderer for editor and film (option E of [editor-performance](https://github.com/ChrisKre/hannibal-studio/pull/440), trial [#438](https://github.com/ChrisKre/hannibal-studio/issues/438)), because two would mean building this look twice. That page recommended repairing Canvas 2D first; with the old look replaced, only the repairs that are not about drawing it still pay.

**What it could cost to draw**, reckoned from the prototype (5.1 s a frame and browser at 1920 × 1080, four at once, no graphics card, nothing tuned): a film of 20 minutes at 30 frames a second is 36,000 frames, so about 13 hours at 1080p, and about four times that at 4K if time grows with the pixels. Today's look at 4K takes about 12 hours in the cloud by the same reckoning (3.65 s a frame, three at once). A graphics card should make it much faster, but that is **not measured**. In the editor it has never been tried.

**The risk is the ground.** Close scenes need finer heights ([#410](https://github.com/ChrisKre/hannibal-studio/issues/410), [#408](https://github.com/ChrisKre/hannibal-studio/issues/408)) and trees placed for each stage.

**Order proposed:**

1. Trial: the close Rhône crossing (`rhone-uebergang-nah`), drawn by the new renderer from its real scene file, and timed on the owner's PC in the editor and as film. Drawn on 26 December: [the renderer's trial](../features/renderer/evidence/README.md).
2. The renderer for editor and film.
3. Block units, round pieces and the portrait in the element catalogue, with the new intentions and checks.
4. The handles in the editor.
5. The other Rhône scenes and the campaign map.

## Measured

- 5.1 s a frame and browser at 1920 × 1080 (drawn 1.2 times larger), four browsers at once on 4 cores without a graphics card. The trees and the shadows cost most; neither was optimised. With only the trees near the picture drawn, 2.5 s at 1120 × 630 (drawn 1.25 times larger), four browsers at once.
- 1120 × 630 (drawn 1.25 times larger), four browsers at once: 0.7 to 1 s a frame on open ground and the campaign map, 1.5 s in the mountains, 2.6 to 3.6 s among many trees.
- Not measured: the owner's PC, 4K, whether two runs give the same bytes, the pace rule for the march and the charge.

## Weak points

- Units in the shade of a cliff are hard to read, also with the little light of their own they got in the second round.
- On a very wide map (640 km across) the kinds of troops can hardly be told apart; the side can.
- In a dense fight the marks break up, and the two sides are then told apart by colour alone.
- Straight, even ranks can look stiff when a unit turns.
