# Effects: evidence

Tests run on 27 December 2026 in the cloud container; those of the weather and the page on 30 December.

![A Roman camp whole and burning, and the Gauls' camp on fire in the Rhône scene](../../renderer/evidence/camps.jpg)

*Drawn on 27 December for pull request 533, before the low sun.*

![Rain, storm, snow and mist over the same land](weather.jpg)

*Rain, storm, snow and mist, drawn on 30 December.*

![Four pages on the map](page.jpg)

*A fear (a landing in Africa), a memory (the starved column), a doubtful landing at Saguntum, and the men left behind on the way. Invented test scenes, drawn on 30 December.*

| What must hold | Shown by | Result |
|---|---|---|
| Each side has its own camp, and a fire in it burns its tents and nothing else | `tests/blocks.test.ts` | ✔ |
| Smoke starts from nothing, rises without a jump and thins away | The same tests | ✔ |
| Nothing is left over from the picture before | The same tests | ✔ |
| A spotlight falls and lifts over its seconds | `tests/realm-motion.test.ts` | ✔ |
| A scene with an effect that blocks cannot draw is refused with the reason | `tests/blocks.test.ts` | ✔ |
| Weather comes slowly, stays, and is gone at its end; snow alone lies; only a storm has lightning, at most two flashes in any second | `tests/weather.test.ts` | ✔ |
| Who is on a page is seen nowhere else; pages follow each other; a page leaves nothing in the next picture | `tests/page.test.ts`, `tests/blocks.test.ts` | ✔ |
| A page moves with the land when the camera comes nearer | Looked at in a test clip | ✔ |
| A viewer understands each effect | | Not tested |

## Make it again

```
node --test tests/blocks.test.ts tests/realm-motion.test.ts tests/weather.test.ts tests/page.test.ts    # half a minute, needs Chrome
```

Make it again when `src/kits/` or `fire` or `air` in `data/block-style.json` changes.
