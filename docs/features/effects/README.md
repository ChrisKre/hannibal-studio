# Effects

**What happens over the ground: fire, smoke, strikes, arrows, glowing rivers, night.**

| | |
|---|---|
| **State** | Thirteen effects are built and a scene file can call them |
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
| White water, **a trial** ([#976](https://github.com/ChrisKre/hannibal-studio/issues/976), not judged by the owner) | nothing to write: every `boat` under way in a scene with `views: "trial"` | A foam trail straight behind the stern, about one and a half boat lengths, wider and fainter with the distance, and a little at the bow; none round a boat that stands. [Before and after](evidence/boat-foam.jpg), [3 seconds](evidence/boat-foam.mp4) |
| Strike | `flashes` | A burst of light and a ring that widens |
| Javelins and arrows | `volleys` | They leave the men who throw, fly in an arc and stay stuck in shields and ground; with `pins` they nail shields together, which the men throw away ([format](../encounters/formats.md#javelins-and-arrows)) |
| Making camp | `halts` | Close up, on a wide battlefield and on the campaign map: men leave their ranks, dig, fetch wood, raise tents, rest by fires and fall in again; ditch and palisade stay ([format](../encounters/formats.md#an-army-makes-camp)) |
| Fight | `fights` | Two units close up and push; the losing one is driven back and loosens |
| Movement | `arrows` | An arched arrow that grows |
| A planned way | `plans` | A strip of scorched parchment with dashes grows to an arrowhead; a trial ([picture](../map-and-terrain/evidence/hanno-way.jpg)) |
| Highlight | `highlights` | A warm glow runs along a line, such as a river |
| Fog | `fog` | Dark banks close over the land one side knows nothing of, drift, and tear open again |
| Weather | `weather` | Rain, a storm with lightning, snow that falls and lies, or mist. The light and the ground change with it ([below](#weather)) |
| Page | `pages` | The land turns into scorched parchment, for what is planned, feared, remembered or only told ([below](#a-page)) |
| Land cut open | `cuts` | The map slides apart along a line, and in the gap the slope is seen from the side with the same men on it ([below](#the-land-cut-open)) |
| Page over the whole picture | `leaves` | The map turns into a page of the scorched chronicle and back ([film and packaging](../film-and-packaging/formats.md#pages-inside-a-scene-leaves-773)) |
| Spotlight | `spotlights`, campaign map only | One realm's land stays lit, the rest goes dark |
| Night, danger, relief | `moods` | Moonlight, in which fires light what stands round them; the edges darken; a warm light |

![Camps whole and burning](../renderer/evidence/camps.jpg)

Strike, movement, highlight and fog stand in the [shared collection](../shared-studio/README.md#the-collection-of-effects), one folder each; a new effect goes there too.

How fast flames and smoke go stands once, under `fire` in `data/block-style.json`.

**In the scene format, but not drawn in blocks:** falls beside a mountain path (`falls`, they need a `route`), a snow line on the heights (`snow`; snow over the whole picture is `weather`), realms that gain ground (`grows`). A scene that uses one does not open, and the studio says why.

## Weather

![Rain, a storm at night, snow and mist over the same camps](evidence/weather.jpg)

Each entry of `weather` is one kind over the whole picture, with its strength and how long it comes and goes ([fields](../scenes/formats.md#scenes-contentscenesidjson)). Rain at noon and rain at night are two different pictures, because the light of the hour stays below it.

| Kind | What changes |
|---|---|
| `clouds` | A dull sky without sun: soft shadows, grey light, nothing falls |
| `rain` | The sky closes, the shadows go soft; drops, rings where they strike; wet, darker ground with puddles |
| `storm` | Rain, and lightning: at most one stroke in five seconds, with one weaker echo |
| `snow` | Flakes; with `lies` the ground and the trees whiten, in drifts first. Troops stay in their colours |
| `mist` | Pale banks that lie low, thin out with height and drift |

**Mist is weather, fog is not knowing.** `fog` covers what one side does not know and hides armies and names; `mist` claims that it was misty. What is invented: the shape of every cloud, bank and puddle, and the wind.

Code: `src/kits/weather/` says what there is at a second, `src/web/block-weather.ts` draws what is in the air, `block-light.ts` the light, `block-land.ts` the ground.

## A page

![A plan, a memory, a doubtful landing and the missing men, each on its page](evidence/page.jpg)

A page shows what is not really happening. When to use it: [style guide](../../style.md#what-is-not-really-happening). The fields: [scene format](../scenes/formats.md#scenes-contentscenesidjson).

- **Who stands on it is seen nowhere else,** and only while it is open: no shadow, no trail, no felled trees. With `takes` he stood there as if he were real, until the page takes him. That is for a story that turns out to be doubtful.
- **What is real stays real,** also when it stands on the page: a commander, his men, a banner. Names and signs stay readable.
- **It lies on the ground.** When the camera moves or comes nearer, its edge and its strokes go with the land.
- **Along a line it opens from the first place on,** as slowly as `opens` says: the way behind an army, with those who did not come along.
- **Rain and snow** do not fall on it.

**Not possible yet:** a commander with his banner on a page, and a fight worked out block by block on it. The studio refuses both and says why.

What is invented: the shape of the edge, stains and strokes. Code: `src/kits/pages/` says what is open at a second, `src/web/block-page.ts` draws it.

## The land cut open

![The hill near Bibracte, cut open along the attack](evidence/cut.jpg)

From above a slope hardly shows, and slopes decide battles. A line runs over the field from west to east, the southern half of the map slides away, and in the gap stands the measured ground in profile ([#942](https://github.com/ChrisKre/hannibal-studio/issues/942)). The fields: [scene format](../scenes/formats.md#scenes-contentscenesidjson).

- **Nothing is staged for it.** Men, javelins, trees, light and weather in the gap are those of the map at the same second, seen by a second, level camera. A place stands exactly under itself. The map's own camera does not change, and may move meanwhile.
- **Heights are drawn too high,** as everywhere on close ground, and the picture says how many times while the land is open.
- **Use it for a fight up or down a slope that runs from west to east or back.** An attack from north to south goes into the picture and shows no slope.
- **Names and signs on the map** slide with their half. Words in the gap are `names` of the cut. A name does not follow its troops: end it with `to` before they walk on.
- **It costs time:** a picture with the gap open takes about twice as long to draw.

**Not possible yet:** a line in another direction, a page on the land at the same time, a campaign map. The studio refuses the last two and says why.

What is invented: the layers in the earth. Where the line runs is a choice; how sure the place of the battle is, the scene has to say. Code: `src/kits/cuts/` says how far it is open at a second, `src/web/block-cut.ts` lays the picture apart, `side` in `src/web/blocks.ts` draws the view from the side.

## Camps

Rome's `camp` is a square with ditch and streets, everyone else's an uneven palisade. A `fire` or `blaze` inside a camp sets its tents alight, as strongly as it is shown itself; no word in the scene file is needed. Code: `src/kits/camp/` and `src/kits/fire/`.

## Effects make claims

Arrows say there were archers; a rout says one side fled. An effect therefore names its facts, or says that it is assumed. The preview's evidence lens shows which is which. What is invented in every picture (woods, wind, the plan of a camp) is listed in [map](../map-and-terrain/formats.md#what-no-fact-backs).

## Other features

- **Needs:** the [renderer](../renderer/README.md), the words of a [scene file](../scenes/formats.md#scenes-contentscenesidjson).
- **Used by:** the scenes, and [sieges](../sieges/README.md) later.
- **Its sound** is a cue of its own: [voice and sound](../voice-and-sound/README.md).
