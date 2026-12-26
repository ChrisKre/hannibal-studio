# Trial: one 3D renderer for the block style

**Status: trial, 26 December 2026. The numbers from the owner's PC are still missing, so nothing is decided.** Asked for by the owner ("Yes start the trial"). It answers the first step of [square-formations](square-formations.md#what-it-changes-in-making-a-scene) and part of [#438](https://github.com/ChrisKre/hannibal-studio/issues/438). Throw-away code: `scratch/block-trial/`.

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

## Measured without a graphics card (cloud, 4 cores)

| What | Time for a picture | 20 minutes of film (36,000 pictures) |
|---|---|---|
| 1920 × 1080, drawn 1.25 times larger, three browsers at once, encoded | 0.64 to 0.92 s | 6 to 9 hours |
| 1920 × 1080, drawn 1.5 times larger, one browser | about 3 s | 30 hours |
| 3840 × 2160, one browser | 5.2 s | 52 hours; several browsers at once not measured at this size |

Today's look takes about 12 hours for 20 minutes at 4K by the reckoning in [square-formations](square-formations.md#what-it-changes-in-making-a-scene). Memory: 1.4 GB for one browser at 4K. Reading a picture out takes 2 to 9 ms. Most of the time goes into the pixels of the ground and into the trees.

**Editing without a graphics card is too slow** (0.6 to 0.9 s a picture even at 640 × 360). The editor needs the card.

## Not measured

- The owner's PC, in the editor and as film pictures. The page writes the numbers down when it is run.
- Whether pictures drawn by a graphics card are the same bytes twice, and the same on another computer. Films are drawn without the card today ([decisions](../decisions.md)); using it would be the owner's decision.
- The preview server and the operations journal: dragging changes the scene in the page's memory only.

## Not in the trial

Fights, arrows, the portrait of Hannibal and his guard (the scene has none), sound, the evidence lens, handles to turn or widen a unit, stages other than this one. The groves near the banks are invented, like the film's woods today. The river's flow direction is set by hand for this reach.
