# The older drawing kit of the block style

**Do not draw storyboards or new pictures with it.** They come from the film's own code ([how](../../docs/features/storyboard-and-elements/README.md#how-a-cards-picture-is-drawn)). The kit draws only blocks, no small men, and has no weather and none of the studio's banners and speech ribbons. It is kept for what the studio cannot draw yet: a walled city and its siege close up (`saguntum/siege`), and for `portrait.py`, which makes the commanders' portraits.

It is prototype code from before the studio could draw the [block style](../../docs/style.md): no command of the studio uses it, and it goes away when the renderer can draw the rest.

**Rules for every thread**

1. Colours, light, camera, sizes and marks come from [`data/block-style.json`](../../data/block-style.json). Do not copy them into a file. A new number is a change there, and a changed look is the owner's decision first.
2. Do not start a new map, ground or set of troops, and do not copy code from `map-depth/` or `adventure-style/` in the project files: those are the rounds before. What is missing is added to the studio.
3. A place, road, town or army on a picture still needs its fact or is named as invented in the text beside it. Which roads and towns of 218 BC may be shown is in [map](../../docs/features/map-and-terrain/README.md).

| Page | Draws | Example |
|---|---|---|
| `campaign/map` | The campaign map with realms, cities, towns, two paved roads, one track, ships, columns, spotlight, fog, a burning city (`burn`) (`campaign/scenes.js` has ready pictures and clips) | `"still('s2')"`, `"frame('march', 6)"` |
| `campaign/zoom` | From the campaign map down to Saguntum | `"frame('z', 5)"` |
| `saguntum/siege` | The walled city, its defenders, the siege pieces | `"frame('storm', 6)"` |
| `camp` | Camps close up, whole or burning (`burn: 1`): Rome's square, the palisade of everyone else; troops beside them through `troops` | `"camp([{side:'C', x:0, y:0}], {x:0, y:0, width:300})"` |
| `gaul/board` | The first storyboard pictures of the Caesar episodes "Die Auswanderer" (`gaul/shots.js`) and "Der Freund des römischen Volkes" (`gaul/shots-ariovist.js`), one entry per beat. Sketches for the board only: the measured grounds come from `gaul/prep.py`, the map for the film is made in the studio | `"still('wende-wahl')"` |
| `troops` | Every kind of troops and people on open ground | `"troops([{id:'block.foot', side:'C', x:0, y:0}], {x:0, y:0, width:400})"` |

The close Rhône crossing has its measured ground and real scene file in [`scratch/block-trial`](../block-trial/README.md); it takes its numbers from the same file. Sides in the kit: `C` Carthage, `R` Rome, `G` Gauls, `S` Saguntum.

```
cd scratch/block-trial && npm install && cd ../..          # three 0.170.0, once
export NODE_PATH=$(npm root -g)                            # where playwright is installed
node scratch/blocks/shot.mjs campaign/map out.jpg "still('s2')"
```

The grounds of `gaul/board` are in a folder of their own: `BLOCKS_DIR=/mnt/project-files/blocks/gaul` (Copernicus DEM and water mask, AWS Terrain Tiles, Natural Earth).

Heights and realm areas are too large for git: `/mnt/project-files/blocks/` (another folder: `BLOCKS_DIR`). `heights.py`, `campaign/data.mjs` and `campaign/realm.py` made them from the studio's stages.

**The light** is the low sun of the studio, from the same numbers. The kit has no shade of clouds, no weather and no fires that light the land: a sketch is plainer than the film, and what depends on the light is judged on a still from the studio.

**The finish, "ink plus depth"** ([style guide](../../docs/style.md#ink-plus-depth)), is in `engine.js` and takes its numbers from `finish` in the numbers file:

| Function | Does |
|---|---|
| `grain` | Rock and grass catch the light. It turns the light only; the measured ground stays as it is |
| `leaves`, `stones` | Tufts on trees, courses on walls |
| `puffs` | Soft fire and smoke. Shape and place follow from the list for that second alone |
| `HOLLOW` | Darker hollows and corners, reckoned at half size, smoothed over 4 x 4 pixels |
| `POST` | Ink, hollows, colour mood. The ink reaches whole pixels: an uneven reach drew dots on slopes |

A picture of 1920 x 1080 takes 2.7 s (siege) and 3.4 s (mountains) in the cloud without a graphics card, against 1.5 s and 1.9 s in the first finish. Two browsers gave the same bytes for nine pictures.

**Portraits of main characters** are in the repo, `data/portraits/`. `python3 scratch/blocks/portrait.py PERSON` cuts two from the character sheet, one for close ground and one for the campaign map, and makes the cloth of the person's banner ([who leads an army](../../docs/features/campaign-map/README.md#the-army-and-its-commander)); the crops, the side and the frame stand in `data/block-style.json` under `portraits`. A new person is a new entry there and one run. Hannibal's face is one the picture tool drew: nobody knows what he looked like.

**What the pictures invent:** villages, fields, ships, trees, the exact line of the track along the coast, the outline of Saguntum's wall and houses, the shapes of the cities, and every place of a unit.
