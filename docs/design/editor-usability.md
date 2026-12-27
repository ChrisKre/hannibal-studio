# Design topic: what the scene editor is for, and how it becomes easy to use

**Status: open.** One thing is decided: the owner corrects the agent's scenes and may add single things himself (25 December 2026, [decisions](../decisions.md)). Everything else here is a proposal from Workshop 2 of the owner's five workshops of December 2026. Discussion: [#403](https://github.com/ChrisKre/hannibal-studio/issues/403). It builds on [scene-editor](scene-editor.md) (what was built) and [studio-vision](studio-vision.md) (where it goes). Speed and architecture belong to Workshop 1 ([#439](https://github.com/ChrisKre/hannibal-studio/issues/439), [pull request 440](https://github.com/ChrisKre/hannibal-studio/pull/440)), the look of the elements to Workshop 3.

**Brought in line on 26 December** with the owner's decision for the block style ([decisions](../decisions.md), [square-formations](square-formations.md)): the wireframes show units of blocks, and what the owner does with a unit is added as U15 to U17. Handling units is [#456](https://github.com/ChrisKre/hannibal-studio/issues/456) and [#457](https://github.com/ChrisKre/hannibal-studio/issues/457). The findings below were made on 25 December in the editor as it is, which still draws the painted look.

**Since 26 December 2026** the film's look is the [block style](../style.md#the-block-style) (built for the Rhône scenes). The bugs and slices that are not about drawing stand; those that polish the drawing of counters should wait for the renderer.

## The problem

The owner finds the editor hard to understand and buggy, and does not know what is possible in it. No session of the editor has ever reached the repository: there is no `edit/…` branch or pull request on GitHub, and `content/corrections/` holds one entry, a music pick, and none by hand. The editor's stories were all closed on 15 December. They were tested piece by piece on invented scenes; there is no record of a person correcting a real scene with it from start to finish.

## How this was looked at

The editor ran on a copy of the repository in headless Chrome in the cloud, on two real scenes (`rhone-uebergang` and `rhone-uebergang-muendung`), driven by a script that clicked, scrolled and typed. Every row marked "tried" was seen that way. **Not done:** watching the owner use it, the campaign scene (its stage was not built), Windows, and the owner's PC. How often he does what is therefore reasoned from his written feedback, not counted.

## What the editor did on 25 December

The five bugs in this table (#384 to #388) were repaired on 26 December; the picture and the rows show the state before. A scene now also opens where it is first on screen, the first part of #389.

![The editor as it opens today: the whole stage, nothing on it, 21 groups in a list](editor/today-open.jpg)

| Finding | Evidence |
|---|---|
| **It opens on an empty map.** The camera is free, on the whole stage, at second 0. This scene is first on screen at 16 s | Tried; `src/web/editor.ts:184`, `:785` |
| **Play does not follow the film's camera** unless the owner finds the button "Kamera: frei" and never touches the map again. **One plain click is enough** to free the camera | Tried; `:714`, `:758`, `:668`. Bug [#384](https://github.com/ChrisKre/hannibal-studio/issues/384) |
| **Most of what plays is not in the film.** Each Rhône scene runs 554 s and is on screen for 102 to 225 s of it. In between, the scene camera shows nothing useful (1 km wide at 7 s) | Tried; `on_screen` in the scene files. [#389](https://github.com/ChrisKre/hannibal-studio/issues/389) |
| **The first turn of the wheel jumps** on wide stages: 371 km to 154 km, and no way back out | Tried; `:765`. Bug [#385](https://github.com/ChrisKre/hannibal-studio/issues/385) |
| **The timeline cannot be overlooked.** "ganz" shows about a thirteenth of the scene; 53 rows sit in a window for 8; the camera is far down; the names slide out of sight | Tried; `src/web/timeline.ts:98`, `:24`. Bug [#386](https://github.com/ChrisKre/hannibal-studio/issues/386) |
| **Nothing can be added, deleted, unlocked or reworded.** Text and light show no input field at all | Tried. The operations for all of it exist and worked when called directly |
| **Failures are silent**, messages vanish at the next redraw, and checks and refusals speak English on a German page | Tried; `:613`, `:500`. Bug [#387](https://github.com/ChrisKre/hannibal-studio/issues/387) |
| **The agent's work is invisible while the page is open**, and Ctrl+Z takes back the agent's changes too | Tried; `src/studio/journal.ts:229`. Bug [#388](https://github.com/ChrisKre/hannibal-studio/issues/388) |
| **"Kamera hier" writes at once**, wherever the owner stands. Pressed right after opening, it wrote a locked key 96 km wide at 0.1 s | Tried. It writes to the scene file at once, so it shows up as an uncommitted change until the session is kept or discarded |
| **Selecting in the list may change nothing in the picture**, and the panel with the properties is out of sight when the list is scrolled | Tried with `rom-heer`: selected at 0 s, visible from about 505 s |
| **There is no help.** Four shortcuts exist (space, arrows, Ctrl+Z, Esc). Only undo is named, in a tooltip | `src/web/editor.ts` |

The good news is under the surface: the operations, the journal, the evidence rule and the lock work. **What is missing is the page, not the engine.**

## What the owner does in the editor

In the proposed order of frequency. The order rests on what he asked for in storyboard versions 2 to 10 and film cuts 1 and 3 (`changes` in `content/briefs/rhone-uebergang.json`, [#272](https://github.com/ChrisKre/hannibal-studio/issues/272)): things in the wrong place, too fast, too far away, the wrong element. U15 to U17 came with the block style; nobody has asked for them in a review yet, so they stand at the end without a place in the order.

| # | As the owner, I … | Today | Needs |
|---|---|---|---|
| U1 | watch a scene as the viewer will see it, and stop where something is wrong | No | #384, #389 |
| U2 | watch one sentence again and again while I judge it | By hand | #391 |
| U3 | move a troop, ship or label to where it belongs | Yes, if I find it | #390, #394 |
| U4 | make something come earlier, later or slower | Yes, on a crowded timeline | #386, #391 |
| U5 | bring the camera closer or somewhere else for a moment | Yes, risky | #384, #397 |
| U6 | say in words what is wrong and let the agent fix it | Only on the Episode pages | #398 |
| U7 | see what the agent changed, and keep or refuse each thing | Only by command | #388, #399 |
| U8 | reword a sign, delete a thing, give a thing back to the agent | No | #392 |
| U9 | swap an element for another, or a unit's kind of troops | Elements yes, units no | #457 |
| U10 | add a label, sign or arrow the agent forgot | No | #395 |
| U11 | add a unit, a single person, a boat or a camp the agent forgot | No | #396 |
| U12 | change light, mood or size | No | #393 |
| U13 | throw the session away, or hand it in | Yes | #400 |
| U14 | judge the scene inside the whole film, with sound | No | #401, #402 |
| U15 | turn a unit, or make its front wider | No | #456 |
| U16 | choose what a unit does, and when: march, form line, hold, give way, break | No | #457 |
| U17 | find a unit that is hidden at this second | No | #456 |

**Not in the editor** (from the decision): an empty scene built by hand, drawing routes, copying and grouping. The agent does these on request.

## The camera

| Option | How it works | For | Against |
|---|---|---|---|
| A. Locked | The map moves only after switching to the free view | No accident possible | Two steps to look around; feels stuck |
| **B. Visible excursion (recommended)** | The scene camera is normal. Dragging empty map or the wheel starts a free view, with an orange frame and a sign on the picture. One key goes back; Play goes back by itself | Free to look around, impossible to miss, Play is always the film | Needs care that the frame is not taken for part of the picture |
| C. Two pictures | Film camera and free view side by side | Both seen at once | Halves the picture and doubles the drawing work, which is already the bottleneck |

The rules of B:

1. A scene opens in the scene camera, at its first second on screen.
2. **A click never changes the camera.** Only a drag on empty map or the wheel does, and it pauses a running film.
3. **Play always shows the scene camera.** Shift + Play keeps the free view, for watching troops from above.
4. In the free view, the scene camera's frame is drawn on the map.
5. "Use this view as camera" is offered only in the free view, and says from when to when it holds before it writes.

The words are "Filmkamera" and "Freie Ansicht" on the page; in the code they stay scene camera and free camera.

## A unit of blocks

In the block style a unit is one thing, however many blocks it has. So it is handled like one ([square-formations](square-formations.md)):

- **A click anywhere on it selects the whole unit.** Single blocks cannot be selected or moved.
- **Dragging moves it, one handle turns it, two at its ends make the front wider.** The blocks rearrange while the owner pulls. The panel shows the same values as fields.
- **What it does is a row of bars on the timeline**: march, form line, charge, hold, give way, break, regroup, hide. A bar is moved, stretched, replaced or deleted. Who gives way or breaks needs a fact or a why.
- **A hidden unit is a dashed outline in the editor**, never in the film. Its row on the timeline is dashed for as long as it hides.
- **The number of blocks is never a number of men.** The palette says so where the owner adds a unit.

## The most needed controls

Ranked by how much of the list above each one unlocks.

| Rank | Control | Why here |
|---|---|---|
| 1 | Play that shows the film, and "this sentence again" | Every session begins with watching |
| 2 | A sign of which camera is active, with one key back | The cause of most confusion |
| 3 | Properties of the selected thing, always in sight | Where every correction ends |
| 4 | Undo, and what will be handed in | Courage to try |
| 5 | A timeline that fits: sentences, camera, light, then troops in groups | Timing is the second most frequent complaint |
| 6 | Delete, reword, unlock | Basic, and missing |
| 7 | "Ask the agent" at a spot | Often faster than dragging |
| 8 | A unit's handles and its action bars | New with the block style; needs the new renderer first |
| 9 | The palette for adding | Decided, but rarer than correcting |
| 10 | Light, mood, size | Rare per scene |
| 11 | Sound on the timeline | After the picture is right |

## Wireframes

Sketches, not a design: positions and words count, colours and icons do not. Times, widths, names and the place of Hanno's men in them are examples. The ground under them is a picture of the [renderer trial](block-renderer-trial/crossing.jpg); handles, outlines and panels are drawn on top, nothing of it is built.

![Wireframe: the editor while correcting](editor/wireframe-overview.jpg)

1 tools with their keys · 2 which camera is active · 3 the handle that turns the unit · 4 the handles that make its front wider · 5 a hidden unit, dashed in the editor only · 6 properties in tabs, always in sight · 7 what the unit does, as bars · 8 how long Hanno's foot hides. Hatched on the timeline: another scene is on screen

![Wireframe: adding a unit of light troops](editor/wireframe-add.jpg)

1 the add tool · 2 the palette, only what the catalogue has: blocks are troops, round pieces one person, a portrait a main character · 3 the pointer says whether the ground is right under the whole unit · 4 the reason is asked before anything is added

![Wireframe: the free view](editor/wireframe-camera.jpg)

1 the orange frame: this is not the film · 2 the way back · 3 what the film camera sees · 4 taking the view over, with its time

## Finding out what is possible

- **"?" opens one page** with the tools, the mouse and every shortcut, made from the table the keys are bound with, so it cannot go out of date ([#390](https://github.com/ChrisKre/hannibal-studio/issues/390)).
- **Tools are visible** in a rail, each with its name and key.
- **The empty state helps**: with nothing selected, the panel names the three most useful things to do.
- **Hovering says what a thing is** before the owner clicks.
- **One language**: German on the page, including checks and refusals.

Proposed keys, all to be tried: space play, Shift+space play in the free view, S this sentence again, C film camera, V select, E add, H move the map, K camera, N note, Entf delete, arrows 0.1 s, Shift+arrows 1 s, Strg+Z back, ? help, Esc cancel.

## Agent and owner together

| Step | Agent | Owner | Gap today |
|---|---|---|---|
| 1. Build | Builds the scene from the approved storyboard with the studio tools (command line or MCP) until `ready` passes | — | None found here |
| 2. Watch | — | Watches in the editor, corrects by hand or leaves a note | Watching fails (#384, #389); no notes in the editor (#398) |
| 3. Answer | Reads the notes, changes things or offers takes; what the owner touched stays locked | Sees the change appear, keeps or refuses it | The page does not notice (#388) and cannot refuse (#399) |
| 4. Hand in | — | Finishes the session with one sentence of why | The reason is never passed on (#400) |
| 5. Learn | Reads the corrections as rules before the next version (`npm run storyboard -- lessons`) | — | Works; it has had no correction by hand to read yet |

Two rules proposed for step 3: undo in the editor takes back the owner's own steps, never the agent's without asking; and only one of them works on a thing at a time, which the lock already ensures.

## Roadmap

Each slice is usable alone. The order follows the use cases; the bugs come first because they spoil every slice. The units have no number, because their time depends on the renderer and not on this page.

| Slice | The owner can then … | Issues |
|---|---|---|
| 0. Repair | trust Play, the wheel, the timeline, undo and messages | #384, #385, #386, #387, #388, and from Workshop 1 [#428](https://github.com/ChrisKre/hannibal-studio/issues/428), [#429](https://github.com/ChrisKre/hannibal-studio/issues/429) |
| 1. Understand | open a scene and know what he sees and what he can do | #389, #390, #391, #394 |
| 2. Correct everything | finish any correction without asking: words, delete, unlock, light, mood | #392, #393 |
| 3. Add | place what the agent forgot: first signs and arrows, then units, single persons, boats and camps | #395, #396 (after #456) |
| Units | turn a unit, widen its front, choose what it does | #456, #457 |
| 4. Camera | see and shape the camera's path | #397 |
| 5. With the agent | note, answer, keep or refuse, and give a reason | #398, #399, #400 |
| 6. Film | see the scene in the whole film and correct its sound | #401, #402 |

Effects (fire, smoke, fight, volley) join the palette when their looks are settled ([#222](https://github.com/ChrisKre/hannibal-studio/issues/222), [#223](https://github.com/ChrisKre/hannibal-studio/issues/223), [#70](https://github.com/ChrisKre/hannibal-studio/issues/70)); they need no slice of their own. Light that follows the hour is [#146](https://github.com/ChrisKre/hannibal-studio/issues/146).

**What waits for the new renderer** (the order is Workshop 1's proposal, [#439](https://github.com/ChrisKre/hannibal-studio/issues/439)):

- **Nothing to wait for:** slices 0, 1, 2, 4 and 5, and signs and arrows (#395). They are about the page, not about how the picture is drawn. That includes the layout (#391), which waited until 26 December.
- **After the renderer draws the editor** ([#435](https://github.com/ChrisKre/hannibal-studio/issues/435)): the unit handles (#456), then the action bars (#457). Both also need new fields and intentions in the scene file, from the Scene lane ([#303](https://github.com/ChrisKre/hannibal-studio/issues/303), [#304](https://github.com/ChrisKre/hannibal-studio/issues/304)).
- **After the unit handles:** adding units, round pieces and boats (#396). Adding them in the old look would mean building the palette twice.
- **After the film is made by the new renderer** ([#455](https://github.com/ChrisKre/hannibal-studio/issues/455)): the film view (#401).

**When a slice is done:** the owner corrects one real scene with it, without help, and says what stopped him. A Chrome test walks the same path. That test was missing last time.

## One epic instead of five

| Issue | Today | Proposal |
|---|---|---|
| [#246](https://github.com/ChrisKre/hannibal-studio/issues/246) the scene editor | Epic; its 14 editor stories are closed, three map stories open | **The one editor epic.** Its list becomes the slices above; #261 to #263 go to the Map lane's own list |
| [#296](https://github.com/ChrisKre/hannibal-studio/issues/296) agent first, owner adjusts | Epic; the shared studio parts are built, battle, recipe, review and map stories open | Keep, but only for what the scenes can show: #303 to #306, #308 to #311. Rename it to the battle and campaign kit |
| [#241](https://github.com/ChrisKre/hannibal-studio/issues/241) discussion of the editor | Its three questions are answered (8, 15 and 25 December) | Close; this page's discussion takes over |
| [#34](https://github.com/ChrisKre/hannibal-studio/issues/34) scene list, inspector, timeline | Built as #247 to #258; "change labels" is not | Close; the rest is #392 |
| [#1](https://github.com/ChrisKre/hannibal-studio/issues/1) scenes made by an agent | "What is the editor for" is answered | Close; what is still open there (how the agent's taste is judged and tested) stays in [agent-scene-authoring](agent-scene-authoring.md) and #309 |

Nothing has been closed or renamed. That waits for question 2.

## Questions for the owner

Answered: *what is the editor for?* Correcting, and adding single things (25 December).

1. **May slice 0, the repairs, start now?** Answered on 26 December: yes. All seven are done (#384 to #388 from this page, #428 and #429 from Workshop 1); the owner has not tried them yet.
2. **May the five overlapping issues become one epic as in the table?** Recommended: yes.
3. **Is camera option B right:** look around freely with a clear orange frame, and Play always returns to the film? Recommended: yes.
4. **Does the order of the use cases match what he really does?** The order is reasoned from his feedback, not measured. If something further down matters more to him, its slice moves up.
5. **What did he last try in the editor that did not work?** One or two examples would test this page better than any script.
6. **Do notes in the editor go to the agent at once, or as a round when he presses send?** Recommended: as a round, like on the Episode pages, so the agent answers the whole picture and not half a thought.
