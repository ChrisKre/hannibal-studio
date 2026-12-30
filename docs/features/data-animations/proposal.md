# Data animations: what is open

**Open: nothing here is decided, and nothing is built in the engine.** Ways to show facts, comparisons and statistics on a map, for the new series of map explainers. Twelve were tried as short clips in a plain look on 30 December 2026. The owner picks which go on; the code is a prototype in [scratch/data-clips](../../../scratch/data-clips/README.md).

![One frame of each clip](evidence/round-1.jpg)

## The clips and a recommendation

| # | Way to show it | Good for | Test data | Recommendation |
|---|---|---|---|---|
| 1 | Countries turn into bars and back | A ranking at one moment | CO₂ by country, 2025 | Keep, a basic tool |
| 2 | Countries turn into circles, fly into a scatter plot and back | Two things that go together | Income and CO₂ per person, 2022 | **Take first** |
| 3 | Countries change their size, from land to people | Whom a map hides | Population, 2025 | **Take first** |
| 4 | Countries fly into one bar until it is half full, a second bar answers | A share, a comparison | CO₂ and people, 2025 | Keep, a basic tool |
| 5 | The years run, the map takes on colour, two lines draw themselves | Change over time | CO₂ per person, 1950 to 2025 | Keep, a basic tool |
| 6 | One point wanders over the globe | A slow shift of weight | Centre of all CO₂, 1900 to 2025 | Leave: needs too much explaining |
| 7 | Lines run out from one place and the picture widens with them | Flows, reach | Direct flights from Frankfurt, 2014 | **Take first**, with newer data |
| 8 | Countries fall to their value on a scale | A distribution, an average that misleads | CO₂ per person, 2025 | Keep, a basic tool |
| 9 | A small pair of lines on every country | Two things that part | Economy and CO₂, 1990 to 2022 | Leave: the lines are too small for a phone; show three countries large instead |
| 10 | Points on the map gather into blocks that can be counted | Categories | Words for tea in 230 languages | **Take first** |
| 11 | A ranking that keeps changing, beside a map that fills | A race | Solar power's share, 2010 to 2025 | Leave: the eye cannot follow bars and map at once |
| 12 | One place opens into its whole history, day by day | Depth at one place | Hot days in Jena, 1950 to 2025 | **Take first** |

Not tried: two maps of one place compared (the most useful next, it fits most of the ten best ideas), a grid of people that grows as towers, a line that cuts through the land and becomes a profile, uncertainty that is drawn (blur, a range that breathes).

## What the clips taught

- **The turn from map to chart is the strongest moment**, because the viewer sees where each value comes from. It needs an outline of one country as one piece: islands first fold into the largest part.
- **The way back matters:** five clips end on the map they began with, so the next sentence can start there.
- **Country maps lie by size.** An equal-area map (Equal Earth) is used throughout, and circles carry people by their area.
- **One movement at a time.** Clips 9 and 11 fail where two things move at once.
- **"Goes together" has to stand in the picture** when a scatter plot shows it; clip 2 says so in a line of its own.
- **Gaps are grey and named.** Clip 11 leaves out countries without a figure for 2025, Jordan and DR Congo among them, which had a large share in 2024.

## What the figures rest on

`prep.ts` prints every number and keeps the hash of each file. The sums of the CO₂ and people clips were also worked out a second time with separate code by the same author, which is no independent check. **No figure here is a verified fact; none may go into a film without the usual way.**

| Source | Licence | State | Watch out |
|---|---|---|---|
| Our World in Data, CO₂ data (Global Carbon Budget 2026, Maddison Project 2023 for the economy) | CC BY 4.0; the makers' own terms may add to it | The GitHub file is archived, last updated 10 November 2026; OWID names a new address | Without land use, without ships and planes between countries (3.2 % of 2025). Emissions count where they arise, not where goods are used |
| Our World in Data, energy data (Ember, Energy Institute) | CC BY 4.0, as above | To 2025 | 2025 has figures for fewer countries |
| OpenFlights routes | Open Database License | **June 2014, not updated since** | Only for the test; a film needs newer data |
| World Atlas of Language Structures, 138A | CC BY 4.0 | | A selection of languages, not of speakers |
| NOAA GHCN-Daily, station Jena | [CC0](https://registry.opendata.aws/noaa-ghcn/); NOAA asks to be named, and changed data must not be called original | Daily | One station, not corrected for moves |
| Natural Earth through `world-atlas` | Public domain | | Its borders are one view of disputed ones |

- **Clip 6 is a model:** it puts each country's CO₂ at the country's middle.
- **Clip 9:** 41 of 163 countries have a larger economy and less CO₂ than in 1990. In several of them the CO₂ fell when industry collapsed after 1990, not through climate policy. Of the 38 with trade data, 26 also emit less when imported goods are counted.

## To decide

1. Which of the twelve go on, in the map styles the owner picks.
2. Whether the turn from map to chart becomes the series' own mark.
