# How blocks could move

A trial for the owner's workshop of 30 December 2026. Throw-away code: no command of the studio uses it, no scene shows it, and the fights are invented. The owner said yes to the movement ([decision](../../../docs/decisions/2026-12-30-blocks-have-weight.md)); it lives in `src/scene/block-moves.ts` now.

| File | Does |
|---|---|
| `sim.ts` | Finds every block's way: strides, jolts that run from block to block, shoves, tilting, falling, flight, pressure. Who meets, shoves, breaks and falls when comes from the order |
| `orders.ts` | The invented orders: the test fight, a march, six kinds of troops, an encirclement; `large` turns 25 blocks a unit into nine |
| `today.ts` | The test fight and the march through `src/scene/battle.ts`, for comparison |
| `bake.ts`, `measure.py` | Works the trials out into files, with overlaps counted; measures them in pixels of a film 4 km wide |
| `studio.ts` | Invented scenes for the studio's own film command: what became of the trial ([blocks with weight](../../../docs/features/encounters/formats.md#blocks-with-weight)) |
| `page.js`, `film.mjs` | Draws them with the kit, films them |

```
cd scratch/block-trial && npm install && cd ../..          # three 0.170.0, once
export NODE_PATH=$(npm root -g) BLOCKS_DIR=/tmp/moves
node scratch/blocks/moves/bake.ts $BLOCKS_DIR && node scratch/blocks/moves/today.ts $BLOCKS_DIR
python3 -I scratch/blocks/moves/measure.py $BLOCKS_DIR
node scratch/blocks/moves/film.mjs fight fight.mp4          # also march, kinds, ring, size; FILM DIR --at 3,9.5 for single pictures
```

Each baked file also holds `pressure`: for every picture, how hard each block is pressed, 0 to 1, in the order of the blocks.
