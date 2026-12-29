# Series story: evidence

Counted on 27 December 2026 from commit `26f8296`, with the private library visible.

| What must hold | Shown by | Result |
|---|---|---|
| Every sentence of the new Rhône script rests on its passages | The fact-checker's review of `rhone-uebergang-b`: 186 supported, 0 partly, 0 unsupported | ✔ |
| The same for the script the scenes still play | `rhone-uebergang`: 118 supported, 0 partly, 0 unsupported | ✔ |
| The fact-checker finds errors | Tested on 5 December with three planted ones ([tests/planted](../../../../tests/planted/README.md)): all three flagged, one of them only as "partly" | ✔ then, not repeated |
| The script follows an approved beat sheet | Episode 4, version 2, approved on 26 December | ✔ for episode 4 |
| The plan names only what exists | `npm run check`: 0 errors | ✔ today |
| New facts are not lost | `npm run status` names them: two on the outline of episode 4 | works, waits |
| The rules hold in code | 33 tests in `outline`, `episodes`, `series`, `beatsheet`, `proposals` | ✔ today |

**What this does not show:** whether the story is exciting. The owner called the new script "ok, not perfect yet" on 22 December; it has been refined since. The Alps half has a beat sheet and no script.

**A number that says little:** the status lists 117 facts the script of episode 4 has "not seen". The script records nothing as seen, so every fact counts.

## Make it again

```
HANNIBAL_LIBRARY=… npm run status
node --test tests/outline.test.ts tests/episodes.test.ts tests/series.test.ts tests/beatsheet.test.ts tests/proposals.test.ts   # 5 seconds
```

Make it again when a script is reviewed, a beat sheet is approved, or the fact-checker's instructions change.
