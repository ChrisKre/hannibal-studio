# City workshop (trial, not decided)

The code behind the workshop page of 29 December 2026: cities on the campaign map that belong to the raised land. **Nothing here is part of the studio**; the owner has not picked a way yet.

- `city-trial.ts`: the ways to build a city. `city-deeds.ts`: appearing, night lights, siege, change of hands. `city-still.ts`: the page that draws them.
- `hooks.patch`: what `src/web/blocks.ts` and `src/web/block-view.ts` need for it, made on 25634af.
- `draw.ts`: draws the pictures.

To draw again, in a throwaway worktree at 25634af with the campaign map built: `git apply scratch/city-workshop/hooks.patch`, copy the three `city-*.ts` files to `src/web/`, then `node scratch/city-workshop/draw.ts JOBS.json OUT`. The files name cities of the series, so the test on shared code fails while they stand in `src/web/`.
