# Design topic: a painted campaign-map look, and effects a scene can call

**Status: the look is decided, the effects are open.** The owner settled the look on 7 December 2026: see [decisions](../decisions.md) and the [style guide](../style.md), which replace what this page says about colours, counters and standards. Still open, and tracked by the discussion issue [#145](https://github.com/ChrisKre/hannibal-studio/issues/145): what a picture may show beyond its fact, whether tags show in the film, woods, and which effects a video needs first. The standards' rank 3, portraits and walled towns have their own page, [standards-and-cities](standards-and-cities.md).

**Since 26 December 2026** the painted look is replaced by the [block style](../style.md#the-block-style) (decided, not built). The code draws the painted look until then. The effects and the open question of what a picture may show beyond its fact ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)) carry over to the new look.

**The painted look is built** ([#69](https://github.com/ChrisKre/hannibal-studio/issues/69), [map](../map.md#the-painted-look)), and so are arrows, fights, volleys, smoke, falls and highlights ([content](../content.md#scenes-contentscenesidjson)). Agents add findings here; they do not build on the open questions or decide them. This page records what the mock-ups of 6 and 7 December showed.

## The idea

The owner was not satisfied with the fresco look and gave reference stills of the look the channel should have: a painted campaign map with olive meadows, khaki and grey rock, dark woods in clumps, bevelled blue rivers, square unit counters, commander standards, white Roman capitals and a date scroll. In their words, over the session:

1. Depth matters, and so does the order of things: the path belongs to the ground, under the woods.
2. **Every element must be animatable**, so each is its own layer.
3. **Scenes are designed from the script.** Woods may come from the knowledge base or be made up.
4. No houses, no camp fires with smoke. Troop counters, the standard and the scroll at the top left are good.
5. Fights need more life: arrows flying, counters that rumble. All effects shown in takes 4 and 5 were liked.
6. Portraits are wanted for later; whether and how is not decided.
7. The owner and an agent should both be able to make good videos easily.

## Where the mock-ups are

Outside git, on purpose. Pictures and films: the look sheet, <https://claude.ai/artifact/PVMXACd6zaAZXyzgezqkTz> (private to the owner). Throwaway code in the project's shared files under `map-styling/code`: `painted-scene.ts` (the look), `fx.ts` and `fx5.ts` (effects, Cannae). They draw the real Alps stage with the studio's own scene model (`momentOf`), so camera, route, marks, falls, moods, snow and words come from `content/scenes/alpen-30s-a.json`.

## The look, as layers

Drawn bottom to top. Each layer is drawn on its own and can be faded, moved or timed.

| # | Layer | How it is drawn | Comes from | Standing |
|---|---|---|---|---|
| 1 | Ground | Colour by height (olive meadow to khaki and grey rock), mottling, rock on steep ground, broad light from heights smoothed over about 250 m, valley shadow, rock strokes down the fall line | Stage heights | Measured |
| 2 | Rivers | Four passes: pale bank, dark edge, blue body, light glint; width by catchment | Stage rivers | Derived, as today |
| 3 | Path | A brown stain multiplied into the ground plus a light dashed line, up to the point the scene has reached | Route file | "One possible route", as today |
| 4 | Woods | Crowns in clumps, lit by the slope they stand on, soft shadow | Noise below a tree line | **Invented** |
| 5 | Snow | White above a height line with a ragged edge; the line can move | Heights and a scene claim | Needs a fact, as today |
| 6 | Light | Blue-violet night grade; danger and relief moods | Scene file | Moods exist |
| 7 | Paper | Grain and darker corners over everything below | Fixed | Look only |
| 8 | Troops | Square counters; embers where a beat names fires | Scene file | See below |
| 9 | Standards | Pole, cloth with a palm, nameplate; the cloth can wave | Mock-up only | Not in the scene format |
| 10 | Words | Date scroll top left, caption cards, labels, large translucent region names | Scene file | Scroll and region names are new |

Two ground sheets are painted per stage: a wide one at 20 m a pixel and a near one at 6 m a pixel around the route, which fades in as the camera comes closer than about 40 m per layout unit.

Findings:

- Close views look cloudy when the broad light is weighted as in wide views. The near sheet uses much less of it.
- Fights read well with the camera at about 5 to 6.5 m per layout unit and counters of 20 to 27 units. Closer than that, the trees dwarf the troops.
- Gentle country (Cannae, 0 to 200 m) needs its light exaggerated about nine times more than the Alps, and still looks plain. A field texture would help and would be invented.
- The map rule "the map names nothing and paints no weather" still holds: woods, snow, fog and names are scene layers, not ground.

## Counters

| Piece | Look | Note |
|---|---|---|
| Infantry | Square, crossed diagonals | Colour by side |
| Cavalry | Square, one diagonal | |
| Archers | Square, bow with arrow | No fact names archers in the Alps |
| Men as dots | Small discs with a dark rim | Streams, routs, stragglers |
| Pack animal | Brown oval with a load | Supply train |
| Standard | Pole, cloth, nameplate | One per commander |
| Portrait medallion | Gold ring, empty silhouette | Placeholder; portraits undecided |

Colours tried: Carthaginians Tyrian purple, the marching column a lighter purple, Africans dark purple, Allobroges blue, Romans red.

## Effects

Each is a pure function of its second and a few numbers (where, when, how many, how strong), so it fits the rule that a frame follows from the scene file and its second alone.

| Group | Effect | What the viewer sees |
|---|---|---|
| Fight | Arrow volley | Arcs with ground shadows; arrows stay stuck; dust at each landing |
| Fight | Hit and wear | A counter that is hit shakes; scratches and chipped corners build up |
| Fight | Melee | Overlapping counters push back and forth; sparks, dust, pulsing crossed swords |
| Fight | Break | A counter cracks, splits, greys out and leaves debris |
| Fight | Rockfall | Rocks bounce down the slope; dust at each bounce; scree scars |
| Fight | Fall | A counter tips, shrinks and fades over the edge (exists in the scene model) |
| Fight | Charge | Speed lines, dust trail, impact ring, camera shake |
| Fight | Rout | A counter dissolves into fleeing dots |
| Fight | Wheel and envelop | Blocks turn in on a flank; horse rides round the rear |
| Movement | Bottleneck | A stream of dots slows and squeezes at a narrow place |
| Movement | Thinning column | Stragglers drop out and turn grey |
| Movement | Supply train | Pack animals in a dust haze |
| Movement | Drop in | Counters appear line by line with a small bounce |
| Map | Night sweep | Night runs across the map, then lifts |
| Map | Valley fog | Fog fills the ground below a height line and thins |
| Map | Camp | Tents pop up and glow at night |
| Map | Snow line | The line sinks down the heights; flakes drift at three depths |
| Map | Territory | A colour spreads like ink, faster along valleys than over ridges, with a light frontier |
| Map | Ink reveal | The route is inked with a wet head; a label writes itself out of a blur |
| Map | Region name | A wash blooms and a large translucent name fades in |
| Map | Tilted flight | The painted map over the real heights in 2.5D; counters on poles |
| Story | Date scroll | Year and day top left; turns over when the day changes |
| Story | Source card | A card with the passage and the fact slides in |
| Story | Two sources | A pin and a card per writer, and a sign that they differ |
| Story | Quotation | The source's own words write themselves |
| Story | Running counter | A number and a bar run down with what the map shows |
| Story | Height profile | An inset of the route's heights with a moving marker |
| Story | Evidence tag | Green: rests on a compared fact. Red: shown without a source |
| Camera | Shake | A short jolt on an impact |
| Camera | Push in to a portrait | The lead counter opens into a medallion |
| Camera | Split screen | Two places in one picture behind a slanted edge |
| Camera | Burn cut | The old picture burns away to the next scene |

Not built: cavalry as a spreading fan, formations that change shape, a zoom from a globe (no world map data), a lake glint, a folding map.

## Effects make claims

Arrows say there were archers; a rout says one side fled. The mock-ups therefore tagged every clip.

| Shown | Standing | Basis |
|---|---|---|
| Rockfall | Backed | `rocks-rolled`, compared |
| Charge from the slope, rout | Backed | `hannibal-charges-down`, `allobroges-routed`, compared |
| Camp on the summit | Backed | `nine-days-up`; tents and fog are picture, not source |
| Snow lying / snow falling | Backed; falling is Livy only | `snow-lying-on-summit`, `livy-snowfall-on-summit` |
| View of Italy at two places | Backed, writers differ | `view-of-italy`, `livy-view-on-the-march` |
| Arrow volleys | Guess | No fact names archers |
| Melee details | Guess | `column-attacked` says they attacked, not how |
| Army numbers running down | Unverified | Not in the fact base |
| Territories and frontiers | Invented | Test content |
| Woods | Invented | Noise |

How far a picture may go beyond its fact is the same question as marked interpretation in [fact-sources-and-enrichment](fact-sources-and-enrichment.md).

## Cannae, as a second scene

Built in one sitting to see how cheaply a new place comes. Heights from open terrain tiles (AWS Open Data, zoom 12), not yet in `data/provenance.json`. The river was estimated as the cheapest low way from the west edge to the sea; it passes about 550 m from the hill of Cannae, as today's Ofanto does. The ancient course and the battlefield's place are disputed. The deployment and the moves followed the common reading of Polybius and are **not in the fact base**; the whole clip was marked TEST, in the sense of [evidence](../evidence.md#test-content). The cloud cannot reach the OpenStreetMap API, so rivers for a new stage need a recorded download or a derivation from heights.

## A proposed path

1. **Record** (this page and #66).
2. **Decide the look** at a gate: painted replaces fresco, or both stay selectable. Until then fresco is the default.
3. **Move the look** into `src/web/` as a look module beside the fresco one, with a test that the same scene and second give the same picture, and re-render the half minute in it.
4. **Add effects as a video needs them**, each a named kind in the scene file with a few numbers and its facts. No effect without a beat that calls for it.
5. **Add stages** (Cannae) through `npm run map`, with recorded inputs.

What would make scenes easy for the owner and for an agent alike, in the order it would be built:

- **An effect vocabulary** in the scene file: kind, when, where, a few numbers, facts.
- **Recipes** for whole situations (ambush, river crossing, pitched battle, camp, march over a pass) that expand into groups, effects and camera keys.
- **An effect gallery** in the preview, generated from the code, that plays each effect alone.
- **A generated catalogue** agents read (name, what it shows, its numbers, when to use it, what evidence it needs).
- **Checks**: an effect without a fact warns; counters too small for the camera distance warn.
- **A style guide**: colours per side, counter sizes per camera distance, fonts, card shapes, how long an effect may last.

This overlaps with [agent-scene-authoring](agent-scene-authoring.md), which asks which commands and skills an agent gets for scenes.

## Open questions

| Question | Who decides |
|---|---|
| May fighting detail no source gives be shown as marked interpretation? | Owner, with #46 and [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) |
| Are evidence tags visible in the film, or only in the preview and the description? (The time plate is hidden in the film.) | Owner, #145 |
| Woods: invented and marked, or researched per stage? | Owner, #145 |
| Which effects does the Rhône and Alps episode need first, and how long may each last? | Owner, from the script, #145 |
| Sound, pacing (effects per beat), vertical cuts and thumbnails | Not looked at yet |

Answered on 7 December 2026 ([decisions](../decisions.md)): the painted look is built beside fresco and compared on the real film; portraits go inside the rank 1 standard (their source is open, [#143](https://github.com/ChrisKre/hannibal-studio/issues/143)).

## How to work on it

Add findings here: what a look or an effect needed when it was built for real, what the silent test showed viewers do and do not read, which corrections the owner made. When a question is answered, the owner decides, a row goes into [decisions.md](../decisions.md), and the question leaves the table.
