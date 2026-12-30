# Renderer: evidence

Tests run on 27 December 2026 in the cloud container, without a graphics card. The measurements are older; each says when and where.

**The scenes named `rhone-uebergang…` on this page are deleted** (30 December 2026, the film is told in two new ones). To make a picture again, take them from git at `af27255f`.

| What must hold | Shown by | Result |
|---|---|---|
| The same second gives the same bytes, twice and in two runs | `tests/blocks.test.ts` in headless Chrome | ✔ |
| A picture does not depend on the one before it | 24 pictures of the four scenes forwards and backwards; a 4 s film with one worker and with three (27 Dec, by hand, no card) | ✔ all the same |
| Units never jump, spin or pass through each other | `tests/blocks.test.ts` | ✔ |
| What cannot be drawn is refused with the reason | The same tests | ✔ |
| A second is the same in every look of the troops, whatever was drawn before it; every block does the same in all three | `tests/troops.test.ts`, 28 Dec | ✔ |
| Blocks look as they did before the two new looks came | Three pictures of `rhone-uebergang` (60, 300, 330 s, 1920 × 1080) against the code before, 28 Dec, by hand | ✔ no pixel differs |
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

### What costs the time

The trial without a card, 1920 × 1080, drawn 1.25 times larger, one part switched off at a time, in ms:

| Second of `rhone-uebergang-nah` | Whole picture | No trees | No shadows | No ground | Units alone |
|---|---|---|---|---|---|
| 6 | 1,480 | 1,182 | 971 | 448 | 148 |
| 252 | 1,695 | 1,270 | 1,076 | 574 | 151 |
| 450 | 1,130 | 942 | 741 | 335 | 153 |

**The ground costs, the blocks are cheap.** The camera rests in 57 % of `rhone-uebergang-nah`, 79 % of `rhone-uebergang` and 59 % of `rhone-uebergang-karte`, so keeping the ground meanwhile ([#432](https://github.com/ChrisKre/hannibal-studio/issues/432)) could save much. That is reckoned, not measured.

### The campaign map and the adventure scenes

The owner's PC, 26 December, test pages of two workshops, 2560 × 1440, drawn 1.25 times larger, in ms. The goal is 95 % of the pictures within 16.7 ms.

| Picture | One every | Slowest 5 % | 4K film picture | Same bytes, 3 times |
|---|---|---|---|---|
| Campaign map, wide | 7.0 | 7.1 | 43 | **no** |
| Zoom to Saguntum | 6.9 | 7.1 | 37 | yes |
| Saguntum under siege, close | 13.0 | 16.3 | 32 | yes |
| Rhône crossing | 21.0 | 39.8 | 60 | yes |
| Council: face and tablet | 59.8 | 82.7 | 269 | yes |
| Elephants | 35 to 44 | 51 to 77 | 55 to 71 | yes |

The card is not what holds the adventure scenes up, by a profile in the cloud: the test code builds every elephant anew and draws every pen stroke of the face for each picture. The finished campaign map carries more than the test page did, so its number is too good.

### Why not Rust

Measured on 25 December, on the painted look that is gone: one map tile took 690 to 720 ms in TypeScript, 287 to 442 in tuned WebAssembly, 227 to 247 in native Rust and 45 as a shader. Drawing a picture is the browser's and the card's work, where Rust gains nothing. Building the campaign stage took 309 s, nearly all of it reading height files; four threads in TypeScript cure that ([#437](https://github.com/ChrisKre/hannibal-studio/issues/437)). All numbers of that day: [the page as it was](https://github.com/ChrisKre/hannibal-studio/blob/ddc3a3e/docs/design/editor-performance.md).

## Make it again

```
node --test tests/blocks.test.ts                                    # half a minute, needs Chrome
npm run scene -- stills rhone-am-fluss                          # needs the built stage
npm run film -- rhone-uebergang-c --from 118 --to 120 --size 3840x2160 # needs the built stages
```

Make it again when `src/web/blocks.ts`, `src/scene/blocks.ts`, `src/scene/block-ground.ts` or `finish` in `data/block-style.json` changes. The trial: `scratch/block-trial/` and its [private page](https://claude.ai/artifact/NBR2vQjkKMiFdEC9EbzGsD).

## Three looks for troops

**Time for a picture** (28 December, cloud container with 4 cores, no graphics card, 3840 × 2160, one worker, the mean of three pictures of a battle with 18 units, with the figures of the trial): blocks 8.3 s, living mass 9.4 s, men 9.7 s. The dust and trodden ground are in all three. Not measured with a card.

**Flicker while the camera moves in** (28 December, the invented battle, six pictures 0.05 seconds apart from second 18, on standing men; the camera's own movement is taken out first). The number is the share of pixels whose brightness jumps by more than 15 of 255 from picture to picture:

| Picture | Before | Now | Drawn as finely as 5120 × 2880, made smaller |
|---|---|---|---|
| Men, 1280 × 720 | 16.0 % | 3.2 % | 2.5 % |
| Living mass, 1280 × 720 | 14.7 % | 1.9 % | 1.5 % |
| Men, 3840 × 2160 (three pictures) | 6.3 % | 2.1 % | not measured |

A picture of the men then takes longer without a graphics card: at 4K 11.8 instead of 8.6 seconds, at 720p about two and a half times as long. Three block pictures of the same battle are byte for byte what they were.

**The picture** [troop-looks.jpg](troop-looks.jpg) shows seconds 13.5 and 23.5 of an invented battle that is not in the repo.
