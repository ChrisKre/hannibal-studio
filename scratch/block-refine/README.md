# Trial: refined blocks (handed over, unfinished)

Begun on 30 December 2026 as workshop 1 on the block style and stopped the same evening: the owner gave the workshop to the Arts_Effects project. The owner has seen none of these pictures and nothing here is decided. Nothing in a scene or a film uses it.

![Today, wood, enamel; stone, shield, cubes](pictures/six-versions-close.jpg)
![Today's blocks in an invented battle, 2.6 km wide](pictures/today-battle.jpg)

First picture, row by row: today and wood; bronze and enamel, stone; shields by people, small cubes.

| File | Is |
|---|---|
| `src/web/block-pieces.ts` | The shapes and materials: one shape for each kind of troops, a sign in relief, a pale sloping front, an underside |
| `src/web/blocks.ts` | A switch, `BlockRenderer.make`: null (always, unless a page sets it) draws blocks as before; close ground only |
| `layouts.ts` | Invented orders of battle: `battle`, `kinds`, `close`, `one`; `size: "bold"` or `"bigger"` cuts a unit into fewer, larger blocks |
| `page.ts`, `shots.ts`, `shots.json` | Draws them with the studio's own renderer: `node scratch/block-refine/shots.ts OUT scratch/block-refine/shots.json [ONLY]` |

It needs the stage `trebia` in `data/cache/map/` (three files: `relief.bin`, `rivers.json`, `stage.json`) and the packages of `npm ci`.

## Found out

- **Size, reckoned from the numbers:** in a picture 4 km and 1920 pixels wide a block of foot is about 14 pixels, a unit of 5 by 5 about 81. Signs, wear and relief are then hardly to be seen. Three by three larger blocks on the same ground would be about 25 pixels each; a third larger still, about 32. Only laid out in `layouts.ts`, not drawn yet.
- Today no block shows which way it looks; only the front row's sign hints at it. The pale slope at the front does, close up. Not tried at 4 km.
- Bevelled edges and raised signs catch the low sun; today's flat tops look like plastic in it.
- The shields tell the peoples apart without colour. Their shapes are a guess: no fact was looked up.

## Faults

- `front: "wedge"` fails in `loft` (a ring without that point); the last two entries of `shots.json` stop there, so the larger blocks were never drawn.
- `cubes` does not show its 10 by 10 grid: it looks like wood. Cause not found.
- `stone` has a star of creases on its lid. Bronze shows scratches of the paint it should not have.
- Not looked at: the `kinds` and `battle` layouts in the new materials, evening, night, rain, slopes, the campaign map, a graphics card, how long it takes.
- `npm test` was not run.
