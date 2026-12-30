# Data animations: what is open

**Open: nothing here is decided, and nothing is built in the engine.** Ways to show facts, comparisons and statistics on a map, for the new series of map explainers. Twelve were tried as short clips in a plain look on 30 December 2026. The owner picks which go on; the code is a prototype in [scratch/data-clips](../../../scratch/data-clips/README.md).

![One frame of each clip](evidence/round-1.jpg)

## The twelve clips and a recommendation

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

## Episode 1, the place names: six movements

The owner chose the first episode on 30 December 2026: German places in -ow and -itz, and where they stop. Six movements were tried on the real places, each once alone and all six in one run of 71 seconds without a voice. Code: `names.ts` in [scratch/data-clips](../../../scratch/data-clips/README.md). They use the same frame as the map looks (Germany on the right, 1.16 pixels a kilometre, EPSG:3035), so a movement can be put into a look.

![One frame of each movement](evidence/place-names.jpg)

| # | Movement | What it does in the film | Recommendation |
|---|---|---|---|
| 1 | A written name lights up its ending and shrinks into its point | The question; ties word and map together | **Take** |
| 2 | All places are dust, then the endings light up in groups | The surprise | **Take** |
| 3 | The line where the endings stop draws itself, then two rivers | The border, and the way to "why" | **Take** |
| 4 | The points fall down and pile up from west to east | Proof in numbers | Leave out: it says again what 3 shows. Good if the film needs a pause for the numbers |
| 5 | The odd ones in the west show themselves by name | Honesty, and a smile | **Take** |
| 6 | A flight down to one town until every name can be read | The viewer looks for his own town | **Take**, as the end |

- **Points light up in no order.** A wave from east to west would look like people moving, which the data does not say.
- **The line is a calculation, not a historical border.** West of it, fewer than 3 % of the places round a spot end in -ow or -itz (near places count more, 15 km). With 2 % or 5 % it moves by less than 10 km at the four parallels checked (51 to 54 degrees north); at 50.2 degrees the 5 % line runs about 85 km further east. East of it 14.5 % of the places end so, west of it 0.2 %. It is only worked out from 50 to 54.3 degrees north.
- **Not said by the data:** that these endings are Slavic, and that Elbe and Saale explain the line. Both need sources (researched under [#685](https://github.com/ChrisKre/hannibal-studio/issues/685)).
- **The count by ending is blind:** Merkenfritz and "Lauf an der Pegnitz" count too. Names doubled on the map are drawn at the larger place (Görlitz, Chemnitz, Zeitz).
- **Counted three times alike:** 89,330 places, 3,071 in -ow or -itz, 95.3 % of them east of 11 degrees, against 48.2 % of all, in the ideas thread, in its separate check and here. The figures of the line and of Lüchow (26 of 187 within 15 km) were counted only here.

### In the look "road signs at night"

The owner chose [that look](../../design/episode-1-look.md) the same day. The five recommended movements were drawn in it, one minute in one run (`names-night.ts`). Still open: which of them the film uses.

![One frame of each movement in the look](evidence/place-names-night.jpg)

- **The colour change explains itself.** All signs start yellow, as in the street; then the endings turn round (writing becomes ground), and only then do those in -itz turn orange. Yellow and orange stay apart under simulated red, green and blue colour blindness (OKLab difference of 13 or more; 8 is the floor used).
- **The line is a dashed road marking** and the title says "Hier wird es selten", not "Hier hört es auf": the endings go on beyond it, and it must not look like a wall. Its figures wait for a second count and stay out of the script until then.
- **To dim signs, draw them fainter.** A dark cover over the land left bright slivers along the coast.
- **Eight signs at the scale of the country need places set by hand:** Zeitz, Colditz and Chemnitz cover each other otherwise.

### A whole scene on the spoken text

The owner approved the [storyboard](../../../series/explainer/place-names/storyboard.md) on 30 December 2026 and asked for its scene 2 in motion first. It runs 2:17 minutes, with the studio's voice and no music. Code: `voice.ts` and `scene2.ts` in [scratch/data-clips](../../../scratch/data-clips/README.md). The owner approved it in motion the same day and asked for scene 8 next.

![Frames of the scene](evidence/place-names-scene-2.jpg)

- **Movements hang on words, not on seconds.** The voice is made sentence by sentence, and a movement starts when its word is spoken (placed by its position in the sentence, a good guess). A new reading moves the pictures with it.
- **The voice is faster than planned.** The beat sheet counts 130 words a minute; the studio's voice speaks this scene at about 207. With pauses as in this scene, the whole script would run about 20 minutes, not 24, at the lower end of the 20 to 40 the owner wants. Reckoned from one scene.
- **Silence is a tool.** Three seconds before "fünfundneunzig von hundert" let the scales tip before the number is said.
- **Picture and words must not contradict each other.** The narrator says "Diese Kante haben wir nicht eingezeichnet", so the drawn line has to fade while he says it, and the edge stands by its lights alone.
- **Start close, then pull back.** The lights go on round Chemnitz, where names can be read; the size of it shows when the view opens.
- **One grain for one of a hundred places** makes a share something that can be poured.
- **The inner German border** is put together from today's borders of the states (Natural Earth): close, not exact, and the picture says so.

### A drawn scene: nine cases, one sign

Scene 8, "Die Werkstatt der Namen", 2:27 minutes: nothing in it comes from a dataset but the map at its end. Code: `scene8.ts` in [scratch/data-clips](../../../scratch/data-clips/README.md). The owner approved it in motion on 30 December 2026 and asked for all the other scenes. Since then it names Klee's lexicon.

![Frames of the scene](evidence/place-names-scene-8.jpg)

- **One stage, many tricks.** Post, road and night stay; only what is done to the sign changes: rattled through, rusted, repainted, struck off, turned, unscrewed, pasted over, peeled. So nine cases read as one run, and each new one costs one drawing.
- **A passing car is the cut.** Its light sweeps over the picture and leaves the next sign behind it. It suits the look and saves an empty picture between two cases.
- **The colours carry the story without words**: yellow is the old name, white the ordered one, dark the one that is gone. A sign painted from yellow to white says who gave the name.
- **What only looks real is named in the picture.** Rust, moss, sword and houses are invented, and a line under the picture says so. A name rests on one trace: a question mark stands beside it.
- **A slower voice:** speed 0.7 instead of 0.8 gives about 167 words a minute instead of 207 while it speaks, and 127 with the pauses. At that pace the whole script would run about 25 minutes, reckoned from this scene.
- **A date splits a sentence.** "1. April" was read as the end of one. `voice.ts` now writes such dates out.

### The whole film as a rough cut

All twelve scenes of the [storyboard](../../../series/explainer/place-names/storyboard.md), drawn outside the engine on the spoken text, 24 minutes, no music and no sounds. Code: `parts.ts` and `scene1.ts` to `scene12.ts` in [scratch/data-clips](../../../scratch/data-clips/README.md). The owner's first word (30 December 2026, on the scenes, before the whole cut was shown): it may be boring, "more like a presentation than an intriguing video"; footage could carry the feeling that facts cannot. Whether and how footage comes in is open and is tried on one scene first.

![One frame from every scene](evidence/place-names-rough-cut.jpg)

- **Few parts carry the film.** Sign, post, road, paper, figure, map with lamps, flight down to the villages, rows of small signs, stamp, brush, switch: with these in one file a new scene is about 80 lines. If the engine is to draw such films, these are what it needs first.
- **Paper needs a rule.** Only words from a source are readable on a drawn letter; every other line is a grey bar. Otherwise the picture invents a quotation.
- **A number needs a body.** 146 against 4,700 is seen at once as two fields of small signs, and "95 of 100" as a row that fills up.
- **Lamps that stand for a number are not places.** East Prussia and Silesia show as many lamps as names were lost, strewn evenly, and the picture says so.
- **Real names on drawn maps can mislead.** Where a drawing strikes out names, the line under it says that the choice is invented.
- **It stands still too often.** In 38 places the picture does not move for five seconds or more, together 4 of 24 minutes, and at each of the eleven scene joins nobody speaks for about five seconds. Measured with ffmpeg's `freezedetect` (noise 0.0008, 5 frames a second). Measure this before the owner sees a cut.

**Stand-ins in this cut:** the borders of 1937 (map by NordNordWest, CC BY-SA 3.0; whether we want its licence is open), the 146 renamed places as rows and not at their spots (the list is missing), the fence of Rüterberg as an oval, the -au names not counted. The edge and the endings of scene 6 are counted once only.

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
| Overture Maps, divisions, release 2026-12-16 (OpenStreetMap contributors) | ODbL | 16 December 2026 | What volunteers entered; Berlin's districts are not in it |
| Natural Earth through `world-atlas` | Public domain | | Its borders are one view of disputed ones |

- **Clip 6 is a model:** it puts each country's CO₂ at the country's middle.
- **Clip 9:** 41 of 163 countries have a larger economy and less CO₂ than in 1990. In several of them the CO₂ fell when industry collapsed after 1990, not through climate policy. Of the 38 with trade data, 26 also emit less when imported goods are counted.

## To decide

1. Which of the six movements the place names film uses.
2. Whether the turn from map to chart becomes the series' own mark.
