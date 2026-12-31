# Trials of the block workshop

Throw-away code behind [what a block could be](../../../docs/lab/block-workshop.md). The pictures come from the studio's own renderer; no command of the studio uses this folder.

| File | Does |
|---|---|
| `film.ts` | The runner: films a page or takes stills, with a browser of its own for each worker |
| `stage.ts` | Builds the grounds `alps` and `cannae` into `data/cache/map` (not in git) |
| `way.ts`, `way.json` | The way over the Col Clapier |
| `kit.ts` | The block with its thousand cells, its sign, its glow; the single cubes |
| `stagepage.ts` | Opens an empty scene of the studio; camera, words, fades |
| `crumble.ts` | The block that crumbles, 36 s. Seconds 0 to 9 lie on another ground and are filmed with `part=a` |
| `towers.ts` | The land raises its blocks, 34 s |
| `crowd.ts`, `press.ts` | The crush at Cannae, and its picture, 40 s |
| `sound.py` | The noises under the voice |

```
# Needs `npm ci`, CHROME, and the built grounds `campaign` and `rhone-crossing` (npm run map). Height tiles: https://copernicus-dem-30m.s3.amazonaws.com
node stage.ts alps && node stage.ts cannae DEM.tif MASK.tif
node film.ts towers DIR --at 5,12,20,32                       # stills
FPS=4 node film.ts towers small.mp4 0 34 4 "h=360"            # a quick look at the motion
node film.ts towers towers.mp4 0 34 4 "ss=1.25&sh=3584"       # about a second a picture without a graphics card
node film.ts crumble a.mp4 0 9 4 "part=a&ss=1.25&sh=3584" && node film.ts crumble b.mp4 9 36 4 "ss=1.25&sh=3584"   # then join the two
node ../say.ts voice.wav 34 "4.2|..." && python sound.py towers voice.wav mix.wav
```
