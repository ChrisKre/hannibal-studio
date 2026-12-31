# Film and packaging: evidence

Checked on 27 December 2026 from commit `f55e8af`, in the cloud container (4 cores, 16 GB, no graphics card). **No film was rendered for this page.** The times below are the ones measured on 26 December, copied here.

| What must hold | Shown by | Result |
|---|---|---|
| The same file with one worker and with three | `tests/film.test.ts` renders a small film twice and compares the bytes | ✔ today; in blocks at full size on 26 December, two seconds only |
| No picture lost or doubled where the parts are joined | The same test counts every picture, also at the cut | ✔ today |
| Every card's words stay clear of YouTube's boxes | The same test, as reckoned from the layout | ✔ today; not tried in YouTube Studio |
| Every sentence of the Rhône half has its sources | `npm run package` on episode 4: 44 beats, 249 quotations from free texts, no draft banner | ✔ for the first script, `rhone-uebergang` (deleted 29 Dec 2026) |
| Words of the owner's books stay out | `tests/packaging.test.ts` with an invented book; today's page was compared with the real books, and none of its sentences had to be left out | ✔ today |
| One command gives film, sound, subtitles, chapters and description on one clock | `tests/master.test.ts`: a whole review cut of an invented episode; the real Rhône half without its picture ([below](#the-rhône-half-through-the-one-command)) | ✔ 30 Dec 2026; the real picture not drawn |
| No upload file while something is missing | The same test: refused with the list, nothing drawn | ✔ 30 Dec 2026 |
| 20 minutes in 4K overnight | See below | **✘** |

**What this does not show:** a finished film. The only longer one is a minute of the Rhône half in 4K with sound, from 15 and 16 December, in the old look. The thumbnails and the cards were not drawn today. The public page was not opened, because this container may not reach it.

## The pages of the book, looked at

31 December 2026, cloud container, no graphics card. All eleven pages were drawn on parchment and six on black, over a trial scene on the Hannibal map; the words are for trying only and stand in no episode. The four ways were looked at as pictures halfway through. The two motifs were drawn on title, chapter card, black page and, for the laurel, the end screen. Not looked at: upright format, and a whole page in 4K.

![Pages inside a scene](pages.jpg)

![Left the thorns, right the laurel](motifs.jpg)

## The Rhône half through the one command

`npm run master -- ueber-die-alpen --no-picture` on 30 December 2026, cloud container, about two minutes. The voice was made anew there with `npm run voice`. The picture was not drawn: the campaign map's heights are too large a download for the container.

| | Result |
|---|---|
| Length | 11:25, with intro, 6 chapter cards and end screen |
| Sound with the cards in it | −14.06 LUFS, nothing left to fix |
| Chapters | 7, the shortest 47 s |
| Subtitles | 178, none over another, no line over 42 characters |
| Missing before the upload | 8 kinds of things, among them two draft scenes, the owner's signatures, the final voice |

**Found on the way.** A chapter card with the next part's music was silent twice, because that track begins softly: now the last part's music plays on. The mix took the longest pauses in a beat for the ends of its sentences, but the voice sometimes pauses longer at a comma: one subtitle stood for 0.12 s. Now a pause must also lie where the sentence's letters put it.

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

## The cards as pages of the scorched chronicle

![Left the old cards, right the new ones: title, chapter, end screen; below, Caesar's title and a black page](cards.jpg)

Drawn by the studio at 1280 × 720 on 30 December 2026 ([#773](https://github.com/ChrisKre/hannibal-studio/issues/773)): on the left the cards as they were, on the right the same second of the same episode now. The bottom row is Caesar's first title and, as a trial, one of its chapters on the black page; no episode asks for a black page yet. How the cards move was looked at in single pictures only.

## Make it again

```
node --test tests/film.test.ts tests/packaging.test.ts                   # 2 minutes, 15 tests
node --test tests/master.test.ts                                         # 1 minute, 7 tests
npm run voice -- beats rhone-uebergang-d --speed 0.62 && npm run master -- ueber-die-alpen --no-picture   # 15 minutes, nearly all of it the voice
HANNIBAL_LIBRARY=… npm run package -- ueber-die-alpen OUT --no-thumbnails   # seconds
npm run film -- rhone-uebergang-d --from 118 --to 120 --size 1920x1080        # 2 minutes, needs the built stages
node scratch/card-probe/probe.ts --frames 60 --runs 21 --passes 1           # 10 minutes with a graphics card
```

Make it again when `src/film/`, `src/scene/cards.ts`, `src/app/packaging.ts` or the drawing of blocks changes.
