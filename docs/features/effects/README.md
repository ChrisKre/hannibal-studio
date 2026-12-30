# Effects

**What happens over the ground: fire, smoke, strikes, arrows, glowing rivers, night.**

| | |
|---|---|
| **State** | Eleven effects are built and a scene file can call them |
| **Still open** | [proposal.md](proposal.md): what a picture may show beyond its fact, and a list of wishes |
| **Decided in** | [style guide](../../style.md#ink-plus-depth) (how fire, smoke and camps look) |

An effect follows from its second and a few numbers (where, when, how strong) alone, so the same second always gives the same picture. Fights, wounds and flight belong to [encounters](../encounters/README.md).

## Built

| Effect | In a scene file | What the viewer sees |
|---|---|---|
| Fire | group, element `fire` | Soft flames and the light they throw on the ground |
| Fire with smoke | group, element `blaze` | The same, with smoke that rises and drifts east |
| Burning camp | a `fire` or `blaze` that stands in a `camp` | The camp's tents burn and char |
| Smoke signal | `smoke` | A column that keeps its height on the picture and thins at the end |
| Strike | `flashes` | A burst of light and a ring that widens |
| Javelins and arrows | `volleys` | They leave the men who throw, fly in an arc and stay stuck in shields and ground; with `pins` they nail shields together, which the men throw away ([format](../encounters/formats.md#javelins-and-arrows)) |
| Fight | `fights` | Two units close up and push; the losing one is driven back and loosens |
| Movement | `arrows` | An arched arrow that grows |
| Highlight | `highlights` | A warm glow runs along a line, such as a river |
| Fog | `fog` | Dark banks close over the land one side knows nothing of, drift, and tear open again |
| Spotlight | `spotlights`, campaign map only | One realm's land stays lit, the rest goes dark |
| Night, danger, relief | `moods` | Moonlight; the edges darken; a warm light |

![Camps whole and burning](../renderer/evidence/camps.jpg)

Strike, movement, highlight and fog stand in the [shared collection](../shared-studio/README.md#the-collection-of-effects), one folder each; a new effect goes there too.

How fast flames and smoke go stands once, under `fire` in `data/block-style.json`.

**In the scene format, but not drawn in blocks:** falls beside a mountain path (`falls`, they need a `route`), snow (`snow`), realms that gain ground (`grows`). A scene that uses one does not open, and the studio says why.

**Camps.** Rome's `camp` is a square with ditch and streets, everyone else's an uneven palisade. A `fire` or `blaze` inside a camp sets its tents alight, as strongly as it is shown itself; no word in the scene file is needed. Code: `src/kits/camp/` and `src/kits/fire/`.

## Effects make claims

Arrows say there were archers; a rout says one side fled. An effect therefore names its facts, or says that it is assumed. The preview's evidence lens shows which is which. What is invented in every picture (woods, wind, the plan of a camp) is listed in [map](../map-and-terrain/formats.md#what-no-fact-backs).

## Other features

- **Needs:** the [renderer](../renderer/README.md), the words of a [scene file](../scenes/formats.md#scenes-contentscenesidjson).
- **Used by:** the scenes, and [sieges](../sieges/README.md) later.
- **Its sound** is a cue of its own: [voice and sound](../voice-and-sound/README.md).
