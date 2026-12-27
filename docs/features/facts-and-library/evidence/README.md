# Facts and library: evidence

Counted on 27 December 2026 from commit `26f8296`, with the private library visible.

| What must hold | Shown by | Result |
|---|---|---|
| Every fact has a passage and is compared with it | `npm run check`: 492 of 492 | ✔ |
| Another agent has judged it | `npm run status`: 489 supported, 1 only partly (`ebro-mouth-sea-battle`), 2 not judged yet | nearly |
| Disagreement is kept, not smoothed over | 99 facts name a rival; one was ruled on by the owner | ✔ |
| Every fact reaches an event | 13 old ones still wait for one, 3 fit none and say why | nearly |
| The verifier finds errors | Tested on 5 December with four planted ones: all four found | ✔ then, not repeated |
| The rules hold in code | 55 tests in `evidence`, `context`, `library`, `register`, `reading`, `chapters` | ✔ today |

**What this does not show: how often the verifier is wrong.** The owner has not checked a sample yet: no fact is signed. Two hints: 134 facts were doubted by it at least once and then reworded, and in the hand run of 6 December four of fourteen verdicts changed when a fresh verifier read the same text, all because of the hook, the line that says why a viewer would care.

## What has been read

| Text | Passages read by the Read run |
|---|---|
| *The Punic Wars* | 38 of 395 |
| Livy (Spillan) | 24 of 271 |
| Polybius (Shuckburgh) | 14 of 236 |
| *Hannibal's Dynasty* | 0 of 98 |

This counts only the run's own log. More passages were read by hand before it existed.

## How good the scanned text is

Measured on 6 December on *The Fall of Carthage*, a scanned book with the same printed pages as *The Punic Wars*, word by word: the middle page differs in 1.5 % of its words, nine pages in ten in less than 5 %. Where only one of the two is a real word, recognition is wrong about three times as often as the text layer. Weak spots: small note numbers, "e" read as "c", and plans read as text. 33 pages were marked for a look.

## Make it again

```
HANNIBAL_LIBRARY=… npm run status
HANNIBAL_LIBRARY=… npm run queue
node --test tests/evidence.test.ts tests/context.test.ts tests/library.test.ts tests/register.test.ts tests/reading.test.ts tests/chapters.test.ts   # 10 seconds
```

Without the library the status shows too few verified facts: it cannot see the books. Make this page again when the verifier's instructions change, a book is added, or the first facts are signed.
