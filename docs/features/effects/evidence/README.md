# Effects: evidence

Tests run on 27 December 2026 in the cloud container; those of the weather and the page on 30 December, those of the land cut open on 31 December.

![A Roman camp whole and burning, and the Gauls' camp on fire in the Rhône scene](../../renderer/evidence/camps.jpg)

*Drawn on 27 December for pull request 533, before the low sun.*

![Rain, storm, snow and mist over the same land](weather.jpg)

*Rain, storm, snow and mist, drawn on 30 December.*

![Four pages on the map](page.jpg)

*A fear (a landing in Africa), a memory (the starved column), a doubtful landing at Saguntum, and the men left behind on the way. Invented test scenes, drawn on 30 December.*

![The hill near Bibracte cut open](cut.jpg)

*The presumed field near Bibracte (stage `battlefield` of the Caesar series), drawn on 31 December with the real ground and an invented order of troops: how many units there are and where they stand is a trial, not the scene of the film.*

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
| The land opens and closes; before and after nothing of it is seen; the same second gives the same picture; every place stands under itself, also while the camera moves | `tests/cut.test.ts`, `tests/blocks.test.ts` | ✔ |
| At night, in rain and on a tall picture it holds too | Looked at in stills | ✔ |
| A viewer understands each effect | | Not tested |

## Make it again

```
node --test tests/blocks.test.ts tests/realm-motion.test.ts tests/weather.test.ts tests/page.test.ts tests/cut.test.ts    # half a minute, needs Chrome
```

Make it again when `src/kits/` or `fire` or `air` in `data/block-style.json` changes.
