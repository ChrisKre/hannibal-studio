# Map styles for the data series

**Decided on 30 December 2026** ([decisions](../decisions.md#the-look)): the video idea comes first, then its map. All six looks below stay as a palette, and a video may get a new one. They are prototypes outside the engine. All show the same place and the same data, so that only the look differs. The block style of Hannibal is not touched.

## The test

- **Place and data:** Germany, people and mean age per square kilometre, from the census of 15 May 2022: 82,706,456 people in 210,556 inhabited cells. [Destatis, grid data](https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_publikationen.html), licence [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0): free, also for a channel that earns money, with the source named. Outline: Natural Earth, public domain.
- **What it shows:** the cities are young, and the land of the former GDR outside its cities stands out as old. This is read off the pictures; it is not a checked fact yet, and no reason for it is claimed.
- **Code:** [scratch/map-styles](../../scratch/map-styles/README.md). Pictures in 4K and both clips: the project's files, folder `map-styles`.

## The six

| Style | Good for | Weak at | Shows people and age together |
|---|---|---|---|
| **Papierschnitt** (cut paper) | One value with clear steps. Read at a glance, warm, looks made by hand. Building it up sheet by sheet tells the story | Hides small detail; needs smoothed values | No, age only |
| **Lichtlinien** (lines of light) | Two values at once: height and colour. Strong when the camera moves | Exact reading; what lies behind a peak | Yes |
| **Zweifarbdruck** (two-colour print) | Two values that overlap, thumbnails, a bold graphic look | Fine shades of the second ink | Yes |
| **Stickerei** (embroidery) | A friendly, homely tone; could be stitched on screen | Small screens: the stitches blur | Yes |
| **Farbiger Sand** (coloured sand) | "One grain is 100 people": counting becomes visible | Colours get lost in the shade of the heaps | Yes |
| **Zahlenkarte** (map of numbers) | Precise: the map is its own table | Quiet in motion; numbers hidden by larger ones are left out | Yes |

![Cut paper](map-styles/papierschnitt.jpg)
![Lines of light](map-styles/lichtlinien.jpg)
![Two-colour print](map-styles/zweifarbdruck.jpg)
![Embroidery](map-styles/stickerei.jpg)
![Coloured sand](map-styles/farbiger-sand.jpg)
![Map of numbers](map-styles/zahlenkarte.jpg)

## Choosing one for a video

The table above says what each is good for. Cut paper and lines of light exist as clips of 13 and 11 seconds; they were the recommendation for a fixed look, which the owner did not want.

## What we learned

- **Invented test data misleads.** The code was built on made-up numbers; nearly every setting had to change with the real ones, which are far more uneven.
- **40 % of the square kilometres have no inhabitant.** Without a separate outline Germany falls apart into islands. The drawn colour there comes from the neighbours.
- **Smoothing is a choice the viewer must be told about.** Cut paper, print and lines use smoothed values; the source line says so.
- **The scales for people are not even.** From empty land to Berlin the numbers differ by a factor of thousands, so height (lines), dots (print) and stitches are compressed: twice as high does not mean twice as many. Before a film the legend must say so.
- **One age scale is not enough:** cut paper steps from 42 to 49.5, the others run from 40 to 52. Compare looks between the pictures, not colours.
- **Check the licence of outlines too.** Natural Earth is free for every use.
- **Speed:** plain canvas drawing, no graphics card: under 10 seconds for a 4K picture; a clip of about 12 seconds took one to one and a half minutes on four cores.
