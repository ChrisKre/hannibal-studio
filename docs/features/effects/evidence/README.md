# Effects: evidence

Tests run on 27 December 2026 in the cloud container.

![A Roman camp whole and burning, and the Gauls' camp on fire in the Rhône scene](../../renderer/evidence/camps.jpg)

*Drawn on 27 December for pull request 533.*

| What must hold | Shown by | Result |
|---|---|---|
| Each side has its own camp, and a fire in it burns its tents and nothing else | `tests/blocks.test.ts` | ✔ |
| Smoke starts from nothing, rises without a jump and thins away | The same tests | ✔ |
| Nothing is left over from the picture before | The same tests | ✔ |
| A spotlight falls and lifts over its seconds | `tests/realm-motion.test.ts` | ✔ |
| A scene with an effect that blocks cannot draw is refused with the reason | `tests/blocks.test.ts` | ✔ |
| A viewer understands each effect | | Not tested |

## Make it again

```
node --test tests/blocks.test.ts tests/realm-motion.test.ts    # half a minute, needs Chrome
```

Make it again when `src/web/effects.ts`, `src/scene/block-camps.ts` or `fire` in `data/block-style.json` changes.
