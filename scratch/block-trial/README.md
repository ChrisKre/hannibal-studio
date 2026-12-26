# Block trial (throw-away)

One 3D renderer for editor and film, tried on the close Rhône crossing. Results: [docs/design/block-renderer-trial.md](../../docs/design/block-renderer-trial.md).

```
npm run map -- build rhone-crossing                                # the stage, once
cd scratch/block-trial && npm install && cd ../..                  # three 0.170.0 and playwright-core
node --max-old-space-size=12000 scratch/block-trial/bake.ts        # heights in 16 bits, river, trees
node scratch/block-trial/film.ts --size 1920x1080                  # time and compare film pictures; --card uses the graphics card
node scratch/block-trial/film.ts --clip out.mp4 --from 251 --to 257
node scratch/block-trial/pack.ts OUT                               # the page to edit and measure in
```

`look.ts` draws, `scene.ts` turns a moment of the scene into blocks and boats, `app.ts` is the page.
