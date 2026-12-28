# Renderer: evidence

Tests run on 27 December 2026 in the cloud container, without a graphics card. The measurements are older; each says when and where.

| What must hold | Shown by | Result |
|---|---|---|
| The same second gives the same bytes, twice and in two runs | `tests/blocks.test.ts` in headless Chrome | ✔ |
| A picture does not depend on the one before it | 24 pictures of the four scenes forwards and backwards; a 4 s film with one worker and with three (27 Dec, by hand, no card) | ✔ all the same |
| Units never jump, spin or pass through each other | `tests/blocks.test.ts` | ✔ |
| What cannot be drawn is refused with the reason | The same tests | ✔ |
| A unit is taken where it is drawn | The same tests, editor in Chrome | ✔ |
| The same film twice on the owner's PC with the card | [1,800 pictures compared](../../film-and-packaging/evidence/README.md#does-the-graphics-card-give-the-same-film), 28 Dec | **Nearly:** 2 differ, each by one pixel and one step |
| Two different computers give the same bytes | | Not tested |

![The close Rhône crossing in the trial, with the first finish](trial-crossing.jpg)

## Speed

**The owner's PC** (26 December; GeForce RTX 3080, 2560 × 1440 at 144 Hz), the trial with the first finish at 1920 × 1080:

| What | Work per picture, middle value |
|---|---|
| Playing, scrubbing, moving the map, dragging a unit | 2 to 3 ms |
| 60 more units (1,500 blocks) | 4 ms |
| Zooming from close to the whole stage | 17 ms; single pictures up to 433 ms on the first pass. The cause was found and repaired in the trial, not measured again there |
| A film picture at 3840 × 2160, drawing and reading out | 29 ms |

It ran at the screen's limit of 144 pictures a second. The studio itself draws more trees than the trial did and is not measured there.

**The cloud** (4 cores, no card):

| What | Time per picture |
|---|---|
| 1920 × 1080 in the studio | about 1 to 3 s |
| 3840 × 2160, first finish | 7.2 s |
| 3840 × 2160, ink plus depth (27 Dec) | 12.3 s, 1.7 times as long |

What that means for a whole film: [what a 4K minute costs](../../film-and-packaging/evidence/README.md#what-a-4k-minute-costs). Editing without a card is too slow.

## Make it again

```
node --test tests/blocks.test.ts                                    # half a minute, needs Chrome
npm run scene -- stills rhone-uebergang-nah                          # needs the built stage
npm run film -- rhone-uebergang --from 118 --to 120 --size 3840x2160 # needs the built stages
```

Make it again when `src/web/blocks.ts`, `src/scene/blocks.ts`, `src/scene/block-ground.ts` or `finish` in `data/block-style.json` changes. The trial: `scratch/block-trial/` and its [private page](https://claude.ai/artifact/NBR2vQjkKMiFdEC9EbzGsD).
