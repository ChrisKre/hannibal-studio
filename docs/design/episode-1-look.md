# The look of the first episode: place names

**Decided on 30 December 2026: road signs at night** ([decisions](../decisions.md#the-look)). Four looks for the episode on places ending in -ow and -itz ([ideas, number 30](../../series/explainer/knowledge/ideas.md)), each drawn twice from the real data: the whole country, and about 110 km across round Lüchow in the Wendland, where both kinds of names meet. Prototypes outside the engine.

**Data:** the 89,330 German places of [Overture Maps, release 2026-12-16](https://docs.overturemaps.org/guides/divisions), ODbL, © OpenStreetMap contributors; outline and rivers from Natural Earth. 3,071 end in -ow or -itz, 95.3 % of them east of 11° east, against 48.2 % of all places: the same as the count in the list of ideas. That the endings are Slavic is not said in any picture; its sources are still being looked for.

| Look | Good for | Weak at |
|---|---|---|
| **Ortsschild bei Nacht** (new): each place is a small yellow place sign that throws the light back | Says the topic without a word. A point *is* a sign, so the flight from the country to a town needs no change of picture. Every name can be read | The second group of endings stays in the background. Yellow is one colour, so -ow and -itz look alike |
| **Wortkarte** (new): the country written in its endings | Shows four endings at once, and that -ow is northern and -itz southern | Words need room: the crowding of words does not show how many places there are, and small ones become dots |
| **Zweifarbdruck**: one ink for each family of endings | East against south-west in one glance; thumbnails | Restless close up. Smoothed: shares, not single places |
| **Papierschnitt**: a sheet for each share of such names | The edge where the names stop is clearest here | Shows one family only. Smoothed; single exceptions in the west nearly vanish |

![Road signs at night](episode-1-look/ortsschild.jpg)
![Map of words](episode-1-look/wortkarte.jpg)
![Two-colour print](episode-1-look/zweifarbdruck.jpg)
![Cut paper](episode-1-look/papierschnitt.jpg)

## The chosen look

**Ortsschild bei Nacht for the whole film.** A trial clip of 15 seconds exists: a light sweeps the dark country, the signs answer, then the view goes down to the Wendland.

| Part | How |
|---|---|
| Ground | `#07090d`, land `#11161e`, its edge `#2c3746`, rivers `#24435e` |
| All places | Faint dots, blue-grey |
| -ow and -itz | Yellow signs `#ffce00` with a soft glow; the name in black once it can be read |
| -itz, where it is told apart | Orange `#ff7a1a`. Tried beside white and green: white is mixed up with the western points, green looks like a third thing |
| -ingen and -heim | Pale dots `#cfe3ff` |
| Lettering | Barlow Semi Condensed; the title is a place sign itself |

![-ow in yellow, -itz in orange](episode-1-look/zwei-farben.jpg)

## What we learned

- **The topic can be the map's material.** The two looks made for this episode fit it better than the two taken over.
- **-ow and -itz are not spread alike:** 91 % of the places in -ow lie north of 52° north, 69 % of those in -itz south of it. Counted once, not yet checked by a second way.
- **Choose the names once, for the closest view, over the whole country.** Then signs grow together in a flight and none jumps or overlaps.
- **All 89,330 points are no problem as plain dots.** Sand or stitches for each would be.
- **The large pictures and the clip** are in the project's files, folder `episode-1/looks`. Code: [scratch/map-styles](../../scratch/map-styles/README.md), files `ep1-…`.
