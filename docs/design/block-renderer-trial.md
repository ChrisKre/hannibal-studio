# Trial: one 3D renderer for the block style

**Status: trial, 26 December 2026, measured in the cloud and on the owner's PC. The recommendation and the owner's choice are in the editor performance page, [PR 440](https://github.com/ChrisKre/hannibal-studio/pull/440).** Asked for by the owner ("Yes start the trial"). It answers the first step of [square-formations](square-formations.md#what-it-changes-in-making-a-scene) and part of [#438](https://github.com/ChrisKre/hannibal-studio/issues/438). Throw-away code: `scratch/block-trial/`.

**What was tried.** The scene file `content/scenes/rhone-uebergang-nah.json`, unchanged, is read by the studio's own `resolve()` and `momentOf()` and drawn by WebGL2 (three.js 0.170) on the real ground of the stage `rhone-crossing`. One drawing code serves the editor and the film.

![The cold open: boats, swimming horses and the Volcae on the far bank](block-renderer-trial/crossing.jpg)

![Elephants on the earth-covered rafts](block-renderer-trial/elephants.jpg)

**Try it:** the private page [Block style trial](https://claude.ai/artifact/NBR2vQjkKMiFdEC9EbzGsD) plays the scene, moves and zooms the map, drags units and measures the computer it is opened on.

## What works

- **The scene file needs no change.** Groups, places, times, camera keys, captions and the light track are drawn as they are. A foot counter becomes a unit of 25 blocks, a boat carries blocks, a horse is a half-sunk block on a rope, an elephant is one large block with tusks on its raft.
- **A unit stays one thing in the editor.** Dragging moves all its blocks; trees make room when it is put down.
- **The ground is measured.** Heights come from the tiles in 16 bits, not from the stage's one byte ([#408](https://github.com/ChrisKre/hannibal-studio/issues/408)), raised three times because the plain is flat.
- **The decided colours hold** (Carthage `#1f4a2c`, Gauls `#2a5876`), by evening, day and night.
- **The same second gives the same picture**, byte for byte, in two separate browsers on one machine without a graphics card (2 of 2 pictures at 4K; 2 of 2 at 1080p before the last speed-up). Two different machines were not compared.

## Measured on the owner's PC (26 December 2026)

GeForce RTX 3080, 24 processor threads, screen 2560 × 1440 at 144 Hz, in the browser of the Claude desktop app. The page opened in 3.4 s.

Editing, at 1920 × 1080. "Work" is the time until the card has finished a picture, middle value; "slow" is the 95th percentile, so three of 60 pictures were as slow or slower, and the slowest one was not written down. "Between pictures" is a second pass over the same movement; 6.9 ms is the limit of a 144 Hz screen.

| What | Work | Slow, first pass | Between pictures | Slow, second pass |
|---|---|---|---|---|
| Playing the crossing | 3.1 ms | 13.2 ms | 6.9 ms | 7 ms |
| Scrubbing | 2.3 ms | 2.8 ms | 6.9 ms | 7.1 ms |
| Moving the map | 2.3 ms | 77 ms | 6.9 ms | 7 ms |
| Zooming from close to the whole stage | 17.4 ms | 433 ms | 7 ms | 14 ms |
| Changing the light | 2 ms | 3 ms | 6.9 ms | 7 ms |
| Dragging a unit | 2.4 ms | 2.9 ms | 6.9 ms | 7.8 ms |
| 60 more units (1,500 blocks) | 4 ms | 4.6 ms | 6.9 ms | 7.1 ms |

Film pictures, eight seconds each, middle value:

| Size | Drawing | Reading out | Together | Same bytes twice |
|---|---|---|---|---|
| 1920 × 1080, drawn 1.5 times larger | 4.5 ms | 4.1 ms | 9 ms | 4 of 4 |
| 3840 × 2160 | 7.5 ms | 21 ms | 29 ms | 4 of 4 |
| 3840 × 2160, drawn 1.5 times larger | 7.3 ms | 19.4 ms | 27 ms | 4 of 4 |

By reckoning, the 36,000 pictures of 20 minutes at 4K need about 17 minutes for drawing and reading out. Handing them to the encoder and encoding are not in that number and were not measured; they will probably take longer than the drawing.

**Why the first zoom was slow.** A fault in the trial's code, now fixed there. The ground is cut into about 500 squares that share one list of 700,000 points. three.js measured the whole list once for every square, the first time that square came into view. Counted in the cloud with drawing switched off, the 60 steps of the first zoom took 5,481 ms of work, and 137 ms once each square's size was given beforehand. The trees are not the cause: they are sent to the card again in the same amount on the second pass. The fix was not measured on the owner's PC, and the private page still has the old code.

**What the numbers do not say:**

- 4K drawn 1.5 times larger was as fast as 4K at normal size in the middle, but slower at its slowest (34 against 23 ms). The larger drawing did happen, because the pictures differ. With eight pictures, and most of the time not spent on pixels, the two cannot be told apart. The split between drawing and reading out is less certain than the sum.
- The same bytes were compared within one opened page only, not after a restart, a driver update or on another computer.
- Editing was measured at 1920 × 1080, without the extra sharpness and with the smaller shadow picture (2048) that the editor uses, not at 2560 × 1440.
- A film would be drawn by a Chrome without a window. Whether it uses the card as well as this browser did is open.

## Measured without a graphics card (cloud, 4 cores)

| What | Time for a picture | 20 minutes of film (36,000 pictures) |
|---|---|---|
| 1920 × 1080, drawn 1.25 times larger, three browsers at once, encoded | 0.64 to 0.92 s | 6 to 9 hours |
| 1920 × 1080, drawn 1.5 times larger, one browser | about 3 s | 30 hours |
| 3840 × 2160, one browser | 5.2 s | 52 hours; several browsers at once not measured at this size |

Today's look takes about 12 hours for 20 minutes at 4K by the reckoning in [square-formations](square-formations.md#what-it-changes-in-making-a-scene). Memory: 1.4 GB for one browser at 4K. Reading a picture out takes 2 to 9 ms. Most of the time goes into the pixels of the ground and into the trees.

**Editing without a graphics card is too slow** (0.6 to 0.9 s a picture even at 640 × 360). The editor needs the card.

## Not measured

- Whether pictures drawn by a graphics card are the same bytes after a restart and on another computer. Films are drawn without the card today ([decisions](../decisions.md)); using it would be the owner's decision.
- The preview server and the operations journal: dragging changes the scene in the page's memory only.

## Not in the trial

Fights, arrows, the portrait of Hannibal and his guard (the scene has none), sound, the evidence lens, handles to turn or widen a unit, stages other than this one. The groves near the banks are invented, like the film's woods today. The river's flow direction is set by hand for this reach.
