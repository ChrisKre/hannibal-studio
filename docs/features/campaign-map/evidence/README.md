# Campaign map: evidence

Made on 27 December 2026 from commit `592aabe`, in the cloud container.

| What must hold | Shown by | Result |
|---|---|---|
| The realm file names lines, sides, kinds and edges that exist, and facts that hold | `tests/realms.test.ts` | ✔ |
| Which areas hold follows the year | The same tests | ✔ |
| One empire has one colour | `tests/block-style.test.ts` | ✔ |
| Cities keep their share of the picture and carry the colour of who holds them that year | `tests/blocks.test.ts` | ✔ |
| One block is 1,000 men and 0.5 % of the picture; a number without a fact is refused | `tests/counts.test.ts` | ✔ |
| Spotlight and a change of year run over their seconds | `tests/realm-motion.test.ts` | ✔ |
| A realm that gains ground (`grows`) is drawn | The code refuses it: "blocks draw no grows yet" | ✘ not built |

40 of 40 tests passed in 17 seconds.

**The pictures are older than this page.** The one from the studio is from 27 December, 1 o'clock at night, before the counted armies. Movement, life, light and the eight cities were drawn on 26 December with the kit in `scratch/blocks/campaign/`; they show what is decided, not what the studio draws. Clips: project files, `map-depth/campaign/` and `map-depth/cities/`; the private canvas is ["Campaign map in blocks"](https://claude.ai/artifact/8SZNAjYRCdiTvXPLcHMBtu).

**Measured on 26 December with the kit:** 2 to 3 seconds a picture at 1280 × 720 without a graphics card, three running at once.

**Not tested:** reading it on a phone, and whether a viewer takes border blocks for troops. In the pictures they are much smaller, dark and still, and carry no mark.

## Make it again

```
node --test tests/realms.test.ts tests/realm-motion.test.ts tests/counts.test.ts tests/block-style.test.ts tests/blocks.test.ts    # 17 seconds
npm run map -- build campaign                       # about 7 minutes, needs the height tiles
npm run map -- stills campaign --realms 218
```

Make it again when `src/scene/block-map.ts`, `src/scene/counts.ts`, `src/web/block-cities.ts`, `src/map/realms.ts` or the files in `data/map/realms/` change.
