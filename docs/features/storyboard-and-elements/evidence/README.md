# Storyboard and elements: evidence

Tests run on 27 December 2026 from commit `5ec5c2d`, in the cloud container. No storyboard picture was drawn again.

![A legion as the catalogue shows it, close up](../../../style/blocks/legion-close.jpg)

| What must hold | Shown by | Result |
|---|---|---|
| The catalogue is well formed, and unknown elements or wrong sides are refused | `tests/elements.test.ts` | ✔ |
| Each broken rule of a cast list is named | The same tests | ✔ |
| A cast that changed after it was approved is reported | The same tests | ✔ |
| A place in words is found, and a thing standing wrong is named | The same tests, on invented ground | ✔ |
| A release lapses with any change of the picture | The same tests | ✔ |
| Only the owner can release | The same tests: the guard refuses assistants | ✔ |
| A version must answer each comment, and say why it declines one | `tests/storyboard-feedback.test.ts` | ✔ |
| The storyboard shows the look the film will have | Version 10 of the Rhône half | ✘ Its pictures are from the old look. Version 11 is in [the steps](../../renderer/proposal.md#the-steps-up-to-the-first-film) |
| The elements are released | `content/releases/` does not exist yet | ✘ 0 of 26 |

19 of 19 tests passed.

## Make it again

```
node --test tests/elements.test.ts tests/storyboard-feedback.test.ts    # seconds
npm run elements                                                        # the catalogue as a table
npm run elements -- canvas counter.foot                                 # needs the built stage rhone and Chrome
```

Make it again when `src/scene/elements.ts`, `brief.ts`, `placement.ts`, `canvas.ts` or `release.ts` changes.
