# Campaign map: evidence

Made on 27 December 2026 from commit `592aabe`, in the cloud container.

**The scenes named `rhone-uebergang…` on this page are deleted** (30 December 2026, the film is told in two new ones). To make a picture again, take them from git at `af27255f`.

| What must hold | Shown by | Result |
|---|---|---|
| The realm file names lines, sides, kinds and edges that exist, and facts that hold | `tests/realms.test.ts` | ✔ |
| Which areas hold follows the year | The same tests | ✔ |
| One empire has one colour | `tests/block-style.test.ts` | ✔ |
| Cities keep their share of the picture and carry the colour of who holds them that year | `tests/blocks.test.ts` | ✔ |
| A scene hides, shows, names, lights and enlarges a city and cannot say who holds it | `tests/cities.test.ts` (28 Dec) | ✔ |
| Walls and houses keep off the water; a city grows, burns, is ringed and changes hands from the scene and the events | `tests/cities.test.ts` (29 Dec) | ✔ |
| A siege names who besieges, never the holder | `tests/world.test.ts` (29 Dec) | ✔ |
| One block is 1,000 men and 0.5 % of the picture; a number without a fact is refused | `tests/counts.test.ts` | ✔ |
| Spotlight and a change of year run over their seconds | `tests/realm-motion.test.ts` | ✔ |
| A realm that gains ground (`grows`) is drawn | The code refuses it: "blocks draw no grows yet" | ✘ not built |

40 of 40 tests passed in 17 seconds.

**The pictures are older than this page.** The two from the studio are from 28 December (`npm run scene -- stills rhone-uebergang-karte 54 75`). Movement, life, light and the eight cities were drawn on 26 December with the kit in `scratch/blocks/campaign/`; they show what is decided, not what the studio draws. Clips: project files, `map-depth/campaign/` and `map-depth/cities/`; the private canvas is ["Campaign map in blocks"](https://claude.ai/artifact/8SZNAjYRCdiTvXPLcHMBtu).

**The cities on their hills** (`eight-cities.jpg`, `cities-in-the-land.jpg`: above before, below after; `city-animations.jpg`) are drawn by the studio's renderer on 29 December, [made again like this](../../../../scratch/city-pictures/README.md). While the camera comes nearer in steps of 1.5 %, no wall of a city moves more than 1.8 pixels in a picture 1,920 wide, between 350 and 2,400 km (`zoom.ts` there).

**Measured on 26 December with the kit:** 2 to 3 seconds a picture at 1280 × 720 without a graphics card, three running at once.

**Not tested:** reading it on a phone, and whether a viewer takes border blocks for troops. In the pictures they are much smaller, dark and still, and carry no mark.

## Who holds a city, tested over the series

Tested on 27 December over all 30 episodes and five cities, 150 cases ([test](../../../../scratch/cities/truth.ts)): how should the map know who holds a city?

| Way | Result |
|---|---|
| By year | ✘ Wrong in 10 of 150. Capua would be Hannibal's in episodes 9 and 10, before the battle of Cannae, and it goes over only after it |
| By episode number | ✘ Breaks because the series goes back in time: episode 15 starts six years before the end of episode 14 |
| By the events of the story | Chosen; not built. 4 of 14 holders have no fact yet: Capua and Tarentum before they change sides, Syracuse in 214 BC, Rome's return to Saguntum |
| What the code does now, sides written in by hand | ✘ Right in 218 BC only. Capua stays Roman through its whole time with Hannibal, New Carthage stays Carthaginian after Scipio takes it, Saguntum after Rome gets it back in 212 BC |

The pictures of Capua, the general places, the borders and the five steps of a city come from a throw-away copy of the studio, looked at from one distance and never in a moving film.

## Make it again

```
node --test tests/realms.test.ts tests/realm-motion.test.ts tests/cities.test.ts tests/counts.test.ts tests/block-style.test.ts tests/blocks.test.ts    # 17 seconds
npm run map -- build campaign                       # about 7 minutes, needs the height tiles
npm run map -- stills campaign --realms 218
```

Make it again when `src/scene/block-map.ts`, `src/scene/counts.ts`, `src/kits/cities/draw.ts`, `src/map/realms.ts` or the files in `data/map/realms/` change.

`small-map.jpg` (30 December, a trial: no film has it): `npm run scene -- stills rhone-uebergang-karte 149 --size 1920x1080`, made smaller, with `{ "id": "klein", "sign": "inset", "from": "rom-sucht +1", "to": "rom-sucht.end", "screen": [0.87, 0.22], "words": "Die Mündung der Rhône" }` among the `signs`. What the small map is made of: `node --test tests/signs.test.ts`.

`fog.jpg` (30 December, a trial: no film has it): seconds 135 and 139.2 of `rhone-uebergang-karte` with `"fog": [{ "side": "rome", "points": [[-110000, 262000], [-100000, 400000], [-30000, 520000], [90000, 540000], [150000, 440000], [110000, 330000], [60000, 285000]], "from": "rom", "to": "rom.end", "closes": 2, "seconds": 4, "opens": [20000, 290000], "assume": "trial" }]`. That it covers its outline and opens from there: `node --test tests/fog.test.ts`.

`wake.jpg` (29 December): `npm run scene -- stills rhone-uebergang-karte 564 --size 1920x1080`, cropped. That the dashes lie still: `node --test tests/wake.test.ts`.

`trail.jpg` (29 December): `npm run scene -- stills rhone-uebergang-karte 122 --size 1920x1080`, cropped. Where it lies and that the same second gives the same ground: `node --test tests/trail.test.ts`.

`column.jpg` (29 December, 1 figure = 500 men): `npm run scene -- stills rhone-uebergang-karte 121`, cropped. How the column goes: `node --test tests/host.test.ts`.

`army-and-commander.jpg` (29 December, 1 figure = 250 men): `npm run scene -- stills rhone-uebergang-karte 92 104`, and second 105 with `"orders": [{ "at": "auf-dem-fluss", "order": "closed" }]` on the group `heer` of a copy; the last two pictures are a throw-away scene with made-up armies, seen from about 600 km. The banners are the ones before 30 December. That nobody jumps or stands in the sea: `node --test tests/host.test.ts` (4 seconds). On the real map the fastest men of the loose army go for a moment at about nine times its pace in shares of the picture (second 129, while the camera comes nearer at the Rhône); 6 of 408 men do.

`toolkit.jpg` (29 December): nine sketches from the workshop page, drawn over stills of the campaign stage. The page's code is in the project files, `campaign-map-toolkit/workshop-29-dec/`; the studio does not use it. The three ways over the Alps in it are invented lines, not researched routes.

`still-camera.jpg` (29 December): `npm run scene -- stills rhone-uebergang-karte 64 104 38 129`, two and two.

`signs.jpg` (29 December): `npm run scene -- stills rhone-uebergang-karte 29.5 33 61.9 140.5 144 186 192 624.5 642.8 --size 1280x720`, three and three. The rules behind them: `node --test tests/signs.test.ts` (1 second).

`ribbon.jpg` (30 December): signs of the scene `rhone-feldzug`, left `--signs book`, right the default.

`ribbon-pole.jpg` (30 December): two thoughts of the scene `rhone-feldzug`, shown as speech in a copy made for this picture only.

`signs-on-men.jpg` (30 December): signs of the scene `rhone-feldzug` at 95, 179, 249, 282 and 427 s, left on the place of their group, right on its men as drawn ([#905](https://github.com/ChrisKre/hannibal-studio/issues/905)). At 427 s the sign also stands on the other side.

`strip.jpg` (30 December): a date and a caption put into a copy of the scene `rhone-feldzug` for this picture only, left with `"sign_style": "studio"`, right the default.

`sign-styles.jpg` (29 December): the same scene at 140.7, 66.6, 29.5 and 194.6 s, cut out of the stills; from left to right `--signs stone`, `--signs book`, `--signs stone-and-book`.

`more-sign-styles.jpg` (29 December): the same scene and seconds, one row a look: `bronze`, `papyrus`, `wax`, `floor`, `sides`, `lava`, `codex`, `night`.

`where-armies-stand.jpg` (29 December): `npm run studio`, then `/?map=cannae-battle` in a window of 1720 by 1000, once before and once after the placing rule ([#631](https://github.com/ChrisKre/hannibal-studio/issues/631)). The rule itself: `node --test tests/placing.test.ts` (3 seconds).

`banner.jpg` (30 December, [#773](https://github.com/ChrisKre/hannibal-studio/issues/773)): the side-flown standard. The last picture is `npm run scene -- stills rhone-feldzug 250`; the first three are throw-away scenes with made-up armies on the campaign stage, by day, at night and with Caesar's sides (`HANNIBAL_ROOT` on a folder with that series' `data/series.json`). How far the cloth lags and that it keeps its length: `node --test tests/host.test.ts`.

`banners-one-pole.jpg` (30 December, [#773](https://github.com/ChrisKre/hannibal-studio/issues/773)): a throw-away scene with five made-up armies near Placentia, 620 km wide. That nobody's flag jumps when another walks past: `node --test tests/banner-gather.test.ts`.

`rhone-three-fixes.jpg` (30 December, [#773](https://github.com/ChrisKre/hannibal-studio/issues/773)): before and after, from `npm run scene -- stills rhone-am-fluss 556` and `npm run scene -- stills rhone-feldzug 73 162`: no trodden ground on the water, the letter's label beside Hannibal's banner, the Rhône without gaps.
