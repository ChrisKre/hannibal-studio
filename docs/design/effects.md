# Effects: what a scene can call

What happens over the ground in the [block style](../style.md): what is built, what is wished for, and what is still open. Fights, wounds and flight belong to [battles and units](battle-and-units.md), the look of fire and smoke to the [style guide](../style.md#ink-plus-depth), the words of a scene file to the [content formats](../content.md#scenes-contentscenesidjson).

An effect follows from its second and a few numbers (where, when, how strong) alone, so the same second always gives the same picture.

## Built

| Effect | In a scene file | What the viewer sees |
|---|---|---|
| Fire | group, element `fire` | Soft flames and the light they throw on the ground |
| Fire with smoke | group, element `blaze` | The same, with smoke that rises and drifts east |
| Burning camp | a `fire` or `blaze` that stands in a `camp` | The camp's tents burn and char |
| Smoke signal | `smoke` | A column that keeps its height on the picture and thins at the end |
| Strike | `flashes` | A burst of light and a ring that widens |
| Fight | `fights` | Two units close up and push; the losing one is driven back and loosens |
| Movement | `arrows` | An arched arrow that grows |
| Highlight | `highlights` | A warm glow runs along a line, such as a river |
| Spotlight | `spotlights`, campaign map only | One realm's land stays lit, the rest goes dark |
| Night, danger, relief | `moods` | Moonlight; the edges darken; a warm light |

![Camps whole and burning](../block-drawing/camps.jpg)

How fast flames and smoke go stands once, under `fire` in `data/block-style.json`.

**In the scene format, but not drawn in blocks:** arrow volleys (`volleys`), falls beside a mountain path (`falls`, they need a `route`), snow (`snow`), realms that gain ground (`grows`). A scene that uses one does not open, and the studio says why.

## Wished for, not built

The owner liked these in the mock-up films of 6 and 7 December 2026, on the older flat map. Each would have to be drawn anew in blocks, and only when a video needs it.

| Group | Effects |
|---|---|
| March | A stream that slows at a narrow place; stragglers that drop out; a supply train in dust |
| Mountains | Rocks that roll down the slope; fog in the valleys; a snow line that sinks |
| Map | Night that runs across the map; a colour that spreads like ink over land that changes hands; a region's name that fades in |
| Story | A card with the passage; two cards where the sources differ; a quotation that writes itself; a number that runs down; the route's heights as a small profile |
| Camera | A jolt on an impact; a push in to a portrait; two places in one picture; a cut that burns away |

## Effects make claims

Arrows say there were archers; a rout says one side fled. An effect therefore names its facts, or says that it is assumed. The preview's evidence lens shows which is which. What is invented in every picture (woods, wind, the plan of a camp) is listed in [map](../map.md#what-no-fact-backs).

## Open

All for the owner, in [#145](https://github.com/ChrisKre/hannibal-studio/issues/145):

1. May a picture show fighting detail that no source gives, marked as interpretation? The same question for words: [the open question on interpretation](../features/facts-and-library/proposal.md).
2. Do evidence marks show in the film, or only in the preview and the description?
3. Are woods invented and marked, as today, or researched for each stage?
4. Which of the wishes does the Rhône and Alps episode need first?
