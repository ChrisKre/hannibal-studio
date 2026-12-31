# Lab

Prototypes of the innovation lab ([ideas](../../docs/lab/ideas.md)). Throw-away code: no command of the studio uses it. The data is not in git.

| Folder | Idea | Makes |
|---|---|---|
| `sight/` | 1, what the general could see | `ground.py` cuts Lake Trasimene out of the Copernicus tiles, `sight.py` reckons sight lines and prints the shares, `clip.py` draws the 20 seconds |
| `days/` | 2, a map measured in days | `prep.py` reckons the days from Rome in summer and winter and prints them by city, `page.html` bends the map |
| `days/hannibal.*` | 2, for Hannibal episode 3 | The same from New Carthage, by ship and over land, without folds |
| `sound/` | 3, the war as music | `prep.ts` reads the events, `score.py` makes the sound, `page.html` the picture |
| `troops/` | 18, troops man by man | `sim.ts` is the fight (five layers), `scene.ts` its invented order, `today.ts` the same order through the studio's code, `bake.ts` writes and measures both, `check.ts` tries other dials; `column.ts` does the same for a column over the Col Clapier on the heights `ground.ts` cuts out; `view.ts` draws, `site.ts` lays out a folder to film |
| `arms/` | 20, horse, arrows, spears, elephants | `world.ts` works out the bodies (feet and dials from `troops/`), `scenes.ts` holds the invented orders, `check.ts` measures them (`node arms/check.ts 7,8,99` for three versions), `draw.ts` draws, `films.ts` says what each clip shows, `site.ts` lays out a folder to film |
| `forms/` | 32, formations for each army | `sheet.ts` says which army stood how and which passage says so, `scenes.ts` holds the invented orders, `check.ts` measures them, `films.ts` says what each clip shows; the bodies are those of `arms/` (`node arms/site.ts DIR FILM forms` lays out a folder to film) |
| `west/`, `witness/`, `shadow/`, `rewind/` | [Round 3](../../docs/lab/round-3.md) | `west/` makes the relief and the data of the western Mediterranean and counts who tells which event; the other three make the clips |
| `entrance/` | 31, the long shadow | `stage.ts` cuts the plain west of the Ticino out of the Copernicus tiles, `page.ts` is the scene in the studio's own renderer, `figure.ts` the shape that throws the shadow, `sound.py` the noises, `film.ts` the runner (a browser of its own for each worker: pages of one browser wait for one another) |
| `eclipse/`, `king/`, `live/` | [Round 4](../../docs/lab/round-4.md) | `eclipse/` throws the reckoned shadow of the Moon on the globe; `king/` bakes a relief, looks for the ways and draws 27 years of a king; `live/` is a page with the army in the Alps at this minute, and `night.html` there Caesar's night at the Rubicon. `eclipse/near.py` marches rays over measured heights and lights ground and air with the Sun that is left. `clip3.py` is the newest trial, `towns.py` the Sun over twenty towns for its page. How to run them stands on that page |
| `field/` | 41 to 43, [the battle map](../../docs/lab/battle-map.md) | `stage.ts` builds five battlefields, `scenes.ts` holds the invented orders, `page.ts` draws the cut, the sundial and the trumpet in the studio's own renderer, `sound.py` reckons how far the call carries, `call.py` makes it heard, `film.ts` films. How to run them stands on that page |
| `gaps/` | 11, 44, 45, [what the videos still miss](../../docs/lab/gaps.md) | `coin.py` lights and turns a photo of a coin, `screening.html` is the test page; how the clips were made stands on that page |
| `dive/` | [Four dives into the map](../../docs/lab/dive.md) (issue 978) | `make-river.mjs` finds the same places on the river of both maps, `path.ts` is the way of the camera, `plates.ts` draws each map alone in the studio's own renderer, `mix.ts` joins them, `grow.ts` opens the close one on its spot (D), `film.ts` runs both. How to run them stands on that page |
| `whole/` | 46, [a whole episode from its pieces](../../docs/lab/whole-episode.md) | `pages.ts` puts trial book pages into a **copy** of the repository, `cut.ts` films an episode with fewer pictures a second, `rough.ts` makes a cut from storyboard pictures and voice, `score.ts` writes which piece is on when |
| `card.py` | | Cards of parchment for clips drawn in Python |
| `blockstyle/` | 38 to 40, the [block workshop](../../docs/lab/block-workshop.md) | Three trials of a block made of people; its own [README](blockstyle/README.md) says how to run them |
| `film.mjs`, `say.ts` | | Films a page that has `draw(second)`; speaks lines with the studio's own voice |

Python needs `numpy scipy pillow tifffile imagecodecs`; `film.mjs` needs Playwright (`NODE_PATH=$(npm root -g)`).

```
# 1: two tiles, N43 E011 and E012, from https://copernicus-dem-30m.s3.amazonaws.com, saved as N43_00_E011_00.tif and N43_00_E012_00.tif in TILES
python sight/ground.py TILES tras.npz && python sight/sight.py tras.npz && python sight/clip.py tras.npz sight.mp4
# 2: itinere_roads.geojson from https://zenodo.org/records/17122148; tiles 6/28-40/20-27 of https://s3.amazonaws.com/elevation-tiles-prod/terrarium, saved as X-Y.png in TER
python days/prep.py itinere_roads.geojson TER DAYS && cp days/page.html DAYS && node film.mjs DAYS days.mp4 20
# 2 for Hannibal: only the height tiles
python days/hannibal.py TER HAN && cp days/hannibal.html HAN/page.html && node film.mjs HAN hannibal.mp4 21
# 3: ground-plain.jpg comes out of the step before
node sound/prep.ts SOUND/events.json && python sound/score.py SOUND/events.json SOUND 3 && cp sound/page.html DAYS/ground-plain.jpg SOUND && node film.mjs SOUND war.mp4 61
# 18: tiles 12/2123-2128/1468-1472 of https://s3.amazonaws.com/elevation-tiles-prod/terrarium, saved as X-Y.png in TER; `npm ci` first. fight.json holds the camera
node troops/bake.ts FIGHT && node troops/check.ts && node troops/site.ts FIGHT troops/fight.json && node film.mjs FIGHT fight.mp4 48
node troops/ground.ts TER COLUMN && LAND=COLUMN node troops/column.ts COLUMN && node troops/site.ts COLUMN COLUMN/../column.json && node film.mjs COLUMN column.mp4 58
# 19: FILM is horse (27 seconds), close (8), missiles (34), spear (20) or elephants (24)
node arms/check.ts && node arms/site.ts DIR FILM && node film.mjs DIR FILM.mp4 27
# 31: needs the parchment ribbon of pull request 843 (work on its branch until it is merged) and `npm ci`. The tiles N45_00_E008 (DEM and its WBM mask) from https://copernicus-dem-30m.s3.amazonaws.com
cp entrance/scipio-africanus-near.jpg ../../data/portraits/ && cp entrance/scipio-africanus-near.jpg ../../data/portraits/scipio-africanus-far.jpg   # do not commit these two: his face is not decided
node entrance/stage.ts DEM.tif WBM.tif && node entrance/film.ts entrance.mp4 0 49 4 ss=1      # 'only=card&ss=1' draws it without the shadow
node say.ts voice.wav 49 "1.0|Vor der Schwadron ..." && python entrance/sound.py voice.wav mix.wav      # the sentences of `sohn-ritt` and `sohn-name` at 1, 7, 11.5, 20.5, 29, 35 and 41 seconds
```

Voice and noises are laid under the clips with ffmpeg. The finished clips lie in the lab project's files, `lab/2026-12-30/`.
