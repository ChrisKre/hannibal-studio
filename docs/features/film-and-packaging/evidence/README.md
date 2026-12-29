# Film and packaging: evidence

Checked on 27 December 2026 from commit `f55e8af`, in the cloud container (4 cores, 16 GB, no graphics card). **No film was rendered for this page.** The times below are the ones measured on 26 December, copied here.

| What must hold | Shown by | Result |
|---|---|---|
| The same file with one worker and with three | `tests/film.test.ts` renders a small film twice and compares the bytes | ✔ today; in blocks at full size on 26 December, two seconds only |
| No picture lost or doubled where the parts are joined | The same test counts every picture, also at the cut | ✔ today |
| Every card's words stay clear of YouTube's boxes | The same test, as reckoned from the layout | ✔ today; not tried in YouTube Studio |
| Every sentence of the Rhône half has its sources | `npm run package` on episode 4: 44 beats, 249 quotations from free texts, no draft banner | ✔ for the first script, `rhone-uebergang` (deleted 29 Dec 2026) |
| Words of the owner's books stay out | `tests/packaging.test.ts` with an invented book; today's page was compared with the real books, and none of its sentences had to be left out | ✔ today |
| 20 minutes in 4K overnight | See below | **✘** |

**What this does not show:** a finished film. The only longer one is a minute of the Rhône half in 4K with sound, from 15 and 16 December, in the old look. The thumbnails and the cards were not drawn today. The public page was not opened, because this container may not reach it.

## What a 4K minute costs

**In blocks with the first finish**, measured 26 Dec 2026 on seconds 118 to 120 of the Rhône film (campaign map, cut, river mouth), cloud container with 4 cores and 16 GB, no graphics card. Short samples: the numbers are rough.

| | 1920 × 1080 | 3840 × 2160 |
|---|---|---|
| Sample | 60 frames, 1 worker and 3 | 6 frames, 2 workers |
| A frame per worker | 2.2 s alone, 2.5 s beside two others | about 7 s |
| 20 minutes, reckoned | about 8 to 9 hours with 3 workers | about 36 hours with 2 workers |
| Memory | not measured | 4.2 GB for both browsers |

One worker and three gave the same file. **So a 20-minute film at 4K does not fit into one night on this machine without a card.**

**With ink plus depth** (27 Dec, the same container, 12 frames from second 118, one worker, 4K): 12.3 s a frame against 7.2 s before, 1.7 times as long. Reckoned, 20 minutes take about 60 hours.

**On the owner's PC with the graphics card** (26 Dec, first finish, seconds 118 to 120, 4 workers): 60 frames in 31.5 s, 13 s of it setup, 0.33 s a frame per worker. Reckoned, 20 minutes take about 3 hours. A second run on 27 December, after a restart, gave the same file (`3990bcef…6762`) in the same time.

**With ink plus depth** (28 December, four short films of 60 frames at 4K): 0.28 to 0.29 s a frame per worker at the fight (seconds 300 to 302), 0.83 to 0.93 s on the campaign map and the river (134 to 136, two workers at once). Reckoned, 20 minutes take roughly 3 to 4 hours.

## Does the graphics card give the same film?

**Nearly.** Measured on 28 December on the owner's PC (RTX 3080, driver 610.88, Chrome 159, Direct3D 11) at 4K. The owner's two runs gave the same file for seconds 134 to 136 and another file for 300 to 302. `scratch/card-probe/probe.ts` then drew the same 60 frames in one new Chrome after another and compared every pixel with the first run:

| The drawing | Pictures that differ | Pixels in the worst one | Largest step of 255 |
|---|---|---|---|
| As it was | 1 of 300 | 1,482,375 (18 %) | 9 |
| Grain from whole pixels | 13 of 1,800 | 27,001 (0.3 %) | 2 |
| Last passes read whole pixels (now) | 2 of 1,800 | 1 | 1 |

The pixel that is left lies on bare ground; probably the ground's own drawing, not tested. Drawn through OpenGL instead, 600 pictures were all the same, too few to say that it is steadier. **So a card film's checksum may change although nobody can see a difference.** Compare two card films with a tolerance of one step instead. Without the card, the same probe finds no difference.

## Make it again

```
node --test tests/film.test.ts tests/packaging.test.ts                   # 1 minute, 14 tests
HANNIBAL_LIBRARY=… npm run package -- ueber-die-alpen OUT --no-thumbnails   # seconds
npm run film -- rhone-uebergang-b --from 118 --to 120 --size 1920x1080        # 2 minutes, needs the built stages
node scratch/card-probe/probe.ts --frames 60 --runs 21 --passes 1           # 10 minutes with a graphics card
```

Make it again when `src/film/`, `src/scene/cards.ts`, `src/app/packaging.ts` or the drawing of blocks changes.
