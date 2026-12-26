# Design topic: the studio, thought big

**Status: open.** Nothing here is decided. This is the Studio app lane's answer to the owner's question of 15 December 2026: "It should be like After Effects and GeoLayers 3. It should let an agent create amazing battle-map videos easily and let a human and an agent work together. What would you do? Think big, assume implementation is 10x cheaper." It widens [scene-editor](scene-editor.md) (stories #247-#263) and does not replace it. Each part becomes a decision in [decisions.md](../decisions.md) only when the owner says so.

## The idea in one sentence

**One timeline that the agent writes in intentions and the owner polishes in keyframes, over maps of any place and time, where every visible thing knows the source it stands on.**

After Effects is a tool for a person with a mouse. GeoLayers adds real geography. Neither knows what is *true*, and neither lets an agent work in it as a peer. The studio can do all three, because a scene is already text, the renderer is ours, and every element already names its facts.

## What After Effects and GeoLayers get right, and what we take

| They have | We take it as |
|---|---|
| Layers, compositions, precomps | Tracks per object; **shots** as precomps; **recipes** (a river crossing, an ambush) as reusable precomps with slots |
| Keyframes, graph editor, easing | Keys pinned to beats (already in scene files as `keys`), eases, later a curve editor |
| Expressions (code that drives a property) | **Intents**: "the column marches to the ford by beat X" compiles to motion with the old march numbers (`travel.rs.txt`) |
| Effects stack | The element catalogue's effects and moods, each with a meaning and a fact |
| Real map data, routes, terrain, camera over the earth | Stages built on demand for any place, nested stages with one continuous zoom, rivers and coasts of the year shown |
| Render queue | Identical renders, layers for DaVinci, a timeline file |

What they lack and we add: **evidence on every element, an agent as co-editor, takes to compare, and checks that catch a boat on land before anyone watches.**

## Eight big pieces

### 1. One truth, one set of operations

Everything stays a file in git (scene, brief, script). On top of it sits one **operation layer**: small, named changes like `move`, `retime`, `replace`, `key`, `fight`, `cut-to-stage`. The editor's mouse makes operations. The agent makes the same operations through studio tools (an MCP server: inspect, apply, still, check, render clip). Every operation is journaled with who made it (owner or agent), so undo, discard, history and "who changed this" come free. The owner and the agent never edit different things.

### 2. Two levels of control: intention and keyframe

The agent writes **what happens**: "Hanno's men cross 25 km upstream on the third night, come down behind the Gauls by dawn, fall on their camp when the boats push off". The compiler turns this into paths, speeds, timing and fights. The owner can grab any of it and **override with keys** where it does not look right. Overrides are locked, and the intention keeps everything else. This is After Effects' expressions with keyframes on top, except the expressions read like the script. An agent cannot animate well by hand; it can say what happens very well.

### 3. A battle choreography kit

Battle maps are the channel's heart (owner, 7 Dec: battles and strategies). Counters become **formations**: a unit with a front, depth and wings that bends, thins, wheels and breaks (its look is decided since 26 December: the [block style](../style.md#the-block-style)). On top of that, **manoeuvres** as recipes, each with slots for facts: advance, wheel, flank, envelopment (Cannae), ambush (Trebia, Trasimene), feigned retreat, river crossing, rout, pursuit, siege. Next to it an **order-of-battle panel** built from the facts: who, how many (as a range when the sources disagree), where, commanded by whom. The agent builds Cannae by naming the manoeuvres. The owner tunes the shape of the crescent.

### 4. The evidence lens

A switch colours the whole picture by how sure it is: from a fact, reckoned, guessed, invented for the picture. Click anything and see its passages. **Rival theories become alternative takes.** The route over Col Clapier or Col du Traversette, or the Gauls' camp here or there, can be toggled in the editor and in the film ("some think…"). Drag a fact from the fact drawer onto the timeline to make a beat or an element from it. A hand edit that would claim something no source says asks for a fact or a reason (story #254). The promise of the channel becomes visible in the tool.

**Built (#307):** the lens in the preview (`Beleg-Linse`: the picture greys, each thing is outlined in green for fact, blue for reckoned, amber for assumed, red for invented; a click shows its facts with their passages and supporting words marked, or its `assume`, `why` or note) and on the Episode pages (a switch over the storyboard stills colours each placed cast entry; a tap shows its facts or why). The sorting is `src/scene/lens.ts`, plain data, so the editor takes it as it is. The film never draws it (a test holds frame and render to that). Rival takes in the lens are #308.

### 5. Maps of any place, time and scale

Not a globe, but the effect of one (owner, 8 Dec):
- **A stage for any box on demand**: "Cannae, 15 km, 20 m cells" builds relief, rivers and the painted look in minutes, from the same pipeline as the Rhône.
- **A stack of stages** (campaign, region, battlefield) with **one continuous zoom** through them (story #262). Campaign maps for the west and the east (#261), later Spain, Africa and Sicily as the episodes reach them.
- **Geography of the year**: the coast, river mouths and realms as they were, each as a fact or a marked theory (realms already change by year).
- **Places from the gazetteer**: type "Cannae", get the site with its identification and certainty.

### 6. Working together: pins, takes, accept per object

- **Pins**: the owner taps a point in a frame at a second ("these ships float on land") on the desktop or the phone. The pin sits in the scene, and the agent takes it up at once (the quick loop of 8 Dec).
- **Takes**: the agent answers with one or more takes (branches of the scene). The owner watches them side by side or as A/B on the same second, and accepts **per object**, not per file (story #259).
- **Ask box**: "Numidians two seconds later and wider on the left" becomes operations the owner sees before they apply.
- **Corrections teach**: every accepted correction is stored with its reason, becomes a default of the recipe or a rule of the scene skill, and gets tested on held-out scenes (story #260).

### 7. Eyes for the agent

An agent sees stills, not motion. So the studio measures what a viewer would feel: pace (already `pace-check`), ground (already `ground-check`), camera speed and jerk, label read time, overlap and clutter, how long each claim is on screen, colour rule per empire. It also makes **contact sheets and motion strips** (one row of frames per second, trails of moving bodies), and short low-resolution clips that a `film-review` agent watches. The agent fixes what is measured before the owner sees a frame.

### 8. Voice first, then out to DaVinci

The narration track sits on top of the timeline with words and waveform. Change a sentence, the voice is redone, the beats get longer or shorter, and every key pinned to them moves along. Out of the studio come identical 4K renders in layers (ground, bodies, signs, words), subtitles, and a timeline file for DaVinci, where the final cut stays (decided 6 Dec).

Widened on 15 Dec in [finished-film](finished-film.md) (open, #322): the studio would deliver the finished, mixed episode itself, with DaVinci optional.

## What a session would look like

1. The script of Cannae is checked. The agent writes the visual brief and builds the scene in intentions: stages Apulia and the Aufidus, order of battle from the facts, manoeuvre "envelopment", the crescent, Hasdrubal's cavalry around the back.
2. It measures and fixes itself until the checks are green, and hands the owner a draft film with an evidence lens pass.
3. The owner watches on the phone and drops six pins. The agent answers with two takes for the crescent. The owner picks take B for the centre and take A for the wings, then drags the Roman front 300 m by hand. That part is now locked.
4. Keep: a pull request with the operations, who made them, the checks and the stills. The corrections go into the recipe "envelopment" for the next battle.

## What it costs to do this right, even at 10x

- **The truth model must hold.** Intentions, overrides, takes and pins all live in the scene files, and the frame still follows from the file and the second alone (building rules). That is the hardest design work, and it comes first.
- **No feature without a video.** The order follows the episodes: the Rhône half now, then the Alps, then the battles (Trebia, Trasimene, Cannae), which need formations and manoeuvres.
- **The owner's eight hours a week.** The studio exists to spend them on taste and truth, not on dragging counters, so every piece is measured by how many of his minutes it saves.

## Proposed order

| Phase | What | Proves itself on |
|---|---|---|
| A | Operation layer + studio tools for the agent; the editor shell (stories #247-#254) built on it | Correcting the Rhône half |
| B | Intentions and the compiler; the timeline with overrides (#255-#258) | Re-making the Rhône half in intentions, identical to now |
| C | Pins, takes, accept per object, corrections that teach (#259, #260) | The owner's next feedback round |
| D | Stages on demand, stage stack and zoom, campaign map of the east (#261-#263) | The Alps half |
| E | Formations, manoeuvres, order-of-battle panel, evidence lens with rival takes | Trebia, then Cannae as the benchmark film |
| F | Voice track, layered renders, DaVinci timeline | The first full episode |

## Open questions for the owner

1. ~~Intentions as the main way?~~ **Decided 15 Dec**: yes, and the agent may also place elements and animate directly; the agent makes everything first, the owner adjusts ([decisions](../decisions.md)).
2. ~~Rival theories in the film?~~ **Decided 15 Dec**: yes, when they make the story more interesting.
3. ~~Cannae as the benchmark?~~ **Decided 15 Dec**: yes, and campaign-map sequences get the same recipe kit, not only battles.
4. ~~Where pins and takes are reviewed first?~~ **Decided 15 Dec**: on the Episode pages (phone and desktop), then in the editor.

## How to work on it

Stories for the decided pieces: epic [#296](https://github.com/ChrisKre/hannibal-studio/issues/296) (#297-#311).

Add findings here. When the owner decides a piece, the decision goes into [decisions.md](../decisions.md), and its stories go under the epic [#246](https://github.com/ChrisKre/hannibal-studio/issues/246) or a new epic, with `ready` only from him.
