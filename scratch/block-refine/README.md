# Trial: refined blocks

Workshop on the look of the blocks ([#773](https://github.com/ChrisKre/hannibal-studio/issues/773)), 30 December 2026. Nothing here is decided, and no scene or film uses it.

| File | Is |
|---|---|
| `src/web/block-pieces.ts` | The shapes, the material and the signs in relief. A piece fills the same box as today's block, so whatever moves a block moves it too |
| `src/web/blocks.ts` | A switch, `BlockRenderer.make`: null (always, unless a page sets it) draws blocks as before; close ground only |
| `layouts.ts` | Invented orders of battle: `battle`, `kinds`, `close`, `one`; `size: "bold"` cuts a unit into fewer, larger blocks |
| `page.ts`, `shots.ts`, `shots.json` | Draws them with the studio's own renderer: `Q=stage=rhone-crossing node scratch/block-refine/shots.ts OUT scratch/block-refine/shots.json [ONLY]` |

Looks, by the number at the end of a shot's name: 0 today; 1 today's blocks polished; 2 fewer, larger pieces with a silhouette for each kind of troops; 3 one sign over the whole unit, which breaks with it.

It needs the stage in `data/cache/map/` and the packages of `npm ci`.

**Known weak points.** In look 3 a block finds its place in the sign by guessing units of five files. In the battle of look 2 the block sizes and numbers were changed in a copy of the data, not here. Not tried: rain, snow, steep ground, the campaign map, a marching column, drawing time of a whole film.
