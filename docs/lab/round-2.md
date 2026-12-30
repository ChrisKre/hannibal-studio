# Round 2 of the lab: rain, a star, one light for each man

**Open.** Shown to the owner on 30 December 2026, not answered yet. Nothing here is decided, and no page may build on it. The list of all ideas is [ideas](ideas.md); these three move there with the owner's answers, once the open pull request that changes it (#833) is in.

| Idea | Serves | Effort (guess) | Recommended |
|---|---|---|---|
| [The rain before the battle](#the-rain-before-the-battle) | Episode `trebia`, beats `plan-nacht` and `morgen-lockt` | M | Build it |
| [The star that dates the pass](#the-star-that-dates-the-pass) | `alpenuebergang-a`, beat `gipfel-schnee` | S to M | Explore further |
| [One light for each man](#one-light-for-each-man) | Episode `cannae`, between `ende-kreis` and `preis-rom` | S | Build it with the Cannae film |

## The rain before the battle

![The valley of the Trebia fills with rain](evidence/rain.jpg)

- **In one sentence:** the rain of the night runs down the measured valleys of the Trebia, and reaches the ford when the Romans wade in.
- **What holds:** Polybius 3.72: rain of the previous night, from the high ground above the camp, water up to the breast (fact `trebia-mid-winter`, which does not yet name the high ground).
- **What the test showed:** the land above the ford is 921 km² in our reckoning; the river authority gives [930 km² for the mountain part](https://www.adbpo.it/PAI/3%20-%20Linee%20generali%20di%20assetto%20idraulico%20e%20idrogeologico/3.4%20-%20Elaborato%20Emilia-Romagna/Trebbia.pdf). Half of the water needs up to 8.9 hours to the ford; 12.8 hours if it runs 30 % slower, 6.4 if 40 % faster. Rain in the night fits a flood in the morning in all three.
- **Unproven:** speed of the water (0.12 m/s on slopes, 0.5 to 2.6 in streams), rain from 20 to 4 o'clock and the same everywhere, the ford near Rivergaro, today's ground at 60 m. The depth on the man is a drawing: its peak is set to the breast because Polybius says so.
- **New?** [River Runner](https://flowingdata.com/2021/05/25/map-shows-you-where-a-raindrop-ends-up/) follows single drops on a web page. I found no history film that does this; that is a search, not proof.
- **Licence:** Copernicus GLO-30, free with its credit.

## The star that dates the pass

![Two dates: behind the mountain, and at a flat horizon](evidence/stars.jpg)

- **In one sentence:** the sky of 218 BC over the measured skyline of the Col Clapier; morning after morning the Pleiades stand lower, until the mountain hides them.
- **What holds:** Polybius 3.54 and Livy 21.35 date the summit by the setting of the Pleiades (`pleiades-setting`); Lazenby and Hoyos read early November.
- **What the test showed:** with the sun 10° below the horizon the stars set over flat land around 9 November (7 to 11 November for 8° to 12°), which fits the historians. Behind the real mountains it is 15 October at the Col Clapier, 14 October at Mont Cenis, 30 October at Montgenèvre, 8 November at the Traversette. Dates are Julian.
- **Unproven, and important:** Polybius probably meant the season, not what the men saw. This proves neither a route nor a date, and no sentence of ours changes. At the Col Clapier a few hundred metres move the date between 8 and 27 October. One point for each pass was reckoned. The moon is left out; camp fires, snow and fine rock are invented.
- **Next step:** read what scholars wrote on the Pleiades here. A short search found nobody who used the real skyline.
- **Against a rule:** it looks up from the ground, not down from high above.
- **Licence:** the stars are the [HYG database](https://github.com/astronexus/HYG-Database), CC BY-SA 4.0. For a film another catalogue without share-alike should replace it.

## One light for each man

![Lights go out from the edge](evidence/men.jpg)

- **In one sentence:** 48,200 lights, one for each of Livy's dead on the Roman side, go out from the edge inwards, first at the real pace.
- **What holds:** the number (`cannae-dead-livy`; Polybius has about 70,000), the circle that shrinks from outside (`romans-circle-shrinks`), hours of killing as Goldsworthy's view (`goldsworthy-hours-of-killing`).
- **Unproven:** six hours, one man to a square metre. Not all of them fell in the circle. It is a symbol, and a film must say so.
- **New?** Partly. [The Fallen of World War II](https://openculture.com/2015/06/the-staggering-human-cost-of-world-war-ii-visualized-in-a-creative-new-animated-documentary.html) made the dead countable, and a film on the true size of Cannae exists. I found none at the real pace.
- **Licence:** all made by our code.

## How to make the clips again

Python needs `numpy scipy pillow tifffile imagecodecs numba`. TILES holds Copernicus tiles saved as `N44_E009.tif` and so on; HYG is `hygdata_v41.csv`. The voice comes from `scratch/lab/say.ts`, the noises from `noise.py`. No one has listened to the sound yet: an agent cannot hear it.

```
cd scratch/lab
python rain/flow.py TILES flow.npz && python noise.py rain VOICE.wav rain.wav && python rain/clip.py flow.npz rain.wav rain.mp4
python stars/when.py TILES HYG && python stars/ground.py TILES land.npz && python noise.py stars VOICE.wav stars.wav && python stars/clip.py land.npz HYG stars.wav stars.mp4
python noise.py men VOICE.wav men.wav && python men/clip.py men.wav men.mp4
```

The tiles: rain N44 and N45 with E008 to E010; stars N44 E006 and E007, N45 E005 to E007. The finished clips lie in the lab project's files, `lab/2026-12-30/round-2/`.
