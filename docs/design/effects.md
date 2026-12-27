# Design topic: effects a scene can call

**Status: open.** What an effect may show beyond its fact, whether tags show in the film and which effects a video needs first are tracked by [#145](https://github.com/ChrisKre/hannibal-studio/issues/145). The owner liked every effect listed here in the mock-up films of 6 and 7 December 2026. They were drawn on the older, flat map; in the [block style](../style.md) each has to be drawn again, and wherever the list says counter, read unit of blocks. Built for the flat map: arrows, fights, volleys, smoke, falls and highlights ([content](../content.md#scenes-contentscenesidjson)).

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

How far a picture may go beyond its fact is the same question as marked interpretation in [the open question on interpretation](../features/facts-and-library/proposal.md).

## Open questions

| Question | Who decides |
|---|---|
| May fighting detail no source gives be shown as marked interpretation? | Owner, with #46 and [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) |
| Are evidence tags visible in the film, or only in the preview and the description? (The time plate is hidden in the film.) | Owner, #145 |
| Woods: invented and marked, or researched per stage? | Owner, #145 |
| Which effects does the Rhône and Alps episode need first, and how long may each last? | Owner, from the script, #145 |
| Sound, pacing (effects per beat), vertical cuts and thumbnails | Not looked at yet |
