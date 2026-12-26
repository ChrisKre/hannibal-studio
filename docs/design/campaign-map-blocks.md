# Design topic: the campaign map in the block style

**Status: open.** Drawn on 26 December 2026 for the owner's points: cities and troops on the campaign map are too big; realms and borders need an update; how is troop movement marked; roads, villages and ports should show; the map should be exciting and guide the eye by visual storytelling. The [block style](square-formations.md) is decided; nothing on this page is. Discussion: [#464](https://github.com/ChrisKre/hannibal-studio/issues/464). Building the map is [#463](https://github.com/ChrisKre/hannibal-studio/issues/463).

Pictures and clips: the private canvas "Campaign map in blocks", <https://claude.ai/artifact/8SZNAjYRCdiTvXPLcHMBtu>. The clips and the throw-away code are outside git, in the project files under `map-depth/campaign/`. City models come from [sieges and cities](sieges-and-cities.md), the rules for units from [the third round](square-formations.md#third-round-the-blocks-in-the-field), the older toolkit from [campaign-map storytelling](campaign-map-storytelling.md).

## Size

![Before and proposal](campaign-map-blocks/size.jpg)

Share of the picture's width:

| | Rome, Carthage | A unit | For | Against |
|---|---|---|---|---|
| Before | 8.3 % | 4.5 % | | Hides the land |
| A | 5.2 % | 3 % | Easy to read on a phone | Still heavy |
| **B (recommended)** | **3.4 %** | **2 %** | A city still has a shape, with room for roads and villages | A phone shows the city as a small ring |
| C | 2 % | 1.3 % | Most natural | Cities become dots |

- One order of size: capital, large city, army, town, village, tree. Each is clearly smaller than the one before.
- The wide map uses a simplified city model (fewer houses, thicker walls, no battlements). With the full model the ink lines close up at this size.
- Sizes are shares of the picture, so a city keeps its size while the camera moves in. Closer in, the full model, towns, villages, roads and ships appear.
- A city grows for a moment when the narrator speaks about it (about twice as large) and shrinks back. This is how a small city can still be a main character.

## Realms and borders

![Five ways to colour the realms](campaign-map-blocks/realms.jpg)

Top row: 1, 2, 3. Bottom row: 4, 5, and 5 seen closer. All use the decided colour of each empire.

| | What it is | Verdict |
|---|---|---|
| 1 Full colour, gold edge | The [Gilded look](campaign-map-gilded.md) of 8 December in the new light | Strong, but hides the land |
| 2 Colour from the border | Strongest at the edge, light inside, a thin dark line | Calm and clear |
| 3 Light tint, large blocks | The border is a row of blocks | Belongs to the style, but heavy |
| 4 Glowing border | For night and threat | A mood, not the normal look |
| **5 Colour and small blocks (recommended)** | 2 and 3 together | The land stays visible, and the border speaks the language of the units |

The border says how sure we are, with the `edge` values the realm file already has: a closed row is firm, a row with gaps is a reading, wide gaps are disputed. An ally keeps its stripes in the colour of the empire it follows. When land is taken, a bright front of blocks runs over the ground and leaves the colour behind.

One risk: border blocks could be taken for troops. In the pictures they are much smaller, dark and still, and carry no mark. This has not been tested with viewers.

## Troop movement

![The column, stations with numbers, arrows, chevrons](campaign-map-blocks/movement.jpg)

1. **The army is the arrow (recommended).** The unit stretches into a column that follows the road, Hannibal in front. Behind it a trodden trail stays; ahead a dashed line shows the plan. The column gets shorter as the army shrinks.
2. **Stations with numbers (recommended for a look back).** The unit stands at each station, smaller each time, with the number beside it as text. A block is never a number of men, so only the text counts.
3. **Large arrows** for plans and overviews of several armies.
4. **Small chevrons** for supplies and messengers; too weak for an army.

At sea the same rule holds: a few ships, a dashed wake behind them.

## Life on the map

![Gaul, Italy, New Carthage, Italy at night](campaign-map-blocks/life.jpg)

Everything small has a job in the story, or it stays off the map:

| Thing | What it does in the story |
|---|---|
| Road | Armies follow it; leaving it means danger |
| Port | Fleets start and land there; a blocked port goes grey |
| Village, field | Food for the army; bare or burnt after it has passed |
| Mine | Money for the war |
| Forest, river, snow | Hides, stops, kills |
| Town lights at night | Life; one that goes dark has fallen |

## The story lights the map

![Spotlight, fog, scars, letter](campaign-map-blocks/story.jpg)

- **Spotlight:** the land the narrator speaks about stays lit, the rest goes dark. No circle and no arrow needed.
- **Fog of not knowing:** the map shows what Rome knows; Hannibal is somewhere in the dark. It lifts when Scipio finds the empty camp.
- **Scars stay:** each battle leaves crossed swords and burnt ground, and the map fills up over the series.
- **Letters and envoys:** a round piece with a letter shows how slowly news travelled.
- Further ideas, only partly drawn: snow line and light for the season, a stone on the trail for each day, fields that turn brown behind the army, stripes that grow on a city about to change sides, the same map as Rome and as Hannibal see it, storms that close the sea.

## What rests on a fact and what does not

| Shown | Backed by |
|---|---|
| 90,000, 50,000, 38,000 and 20,000 foot | `army-at-the-ebro`, `army-over-the-pyrenees`, `army-at-the-rhone`, `livy-army-reaches-italy` (the lowest number Livy reports); horse left out |
| Scipio's fleet, the empty camp | `scipio-lands-at-massalia`, `scipio-three-days-late` |
| Shapes of the realms | Readings, as in [the list for the map](../map.md#what-no-fact-backs) |

**Roads, towns, ports and the mine** were checked for 218 BC on 26 December 2026 ([#466](https://github.com/ChrisKre/hannibal-studio/issues/466)): [which may be shown, which are open, which are dropped](../map.md#roads-ports-and-towns-of-218-bc). The clips and pictures here are older than that check: their Via Aurelia, the Appia beyond Capua, the inland road from Gades, and Vienna, Nemausus, Tolosa and Aleria have no fact. Villages, fields, ships, camps, the letter and the smoke are invented.

## Open for the owner

1. **Size:** A, **B** or C?
2. **Realms:** 1 to 5; recommended **5**. This would replace the Gilded look.
3. **Movement:** **1 with 2 for a look back**, and arrows only for plans?
4. **Life:** all of it, or fewer things? Recommended: all, but villages and ships only when the camera is closer.
5. **Storytelling:** spotlight, fog and scars first?

## Measured and not tested

- One picture took about 2 to 3 seconds at 1280 × 720 in a browser without a graphics card, with three running at once. Not measured on the owner's PC. The wide map is already the heaviest picture of the trial; the drawing holds up to 26,000 trees of each of two kinds, about 520 villages, 36 towns and 60 ships as repeated shapes, plus one painted layer for roads and trails.
- Not tested: reading it on a phone, border blocks beside troops in one real scene, a real scene file.
- The clips were drawn at 12 pictures a second, half of the film's smoothness.
