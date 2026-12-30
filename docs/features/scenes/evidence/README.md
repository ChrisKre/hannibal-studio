# Scenes: evidence

Tests run on 28 December 2026 from commit `8091a43`, in the cloud container. No picture and no film was drawn for this page.

| What must hold | Shown by | Result |
|---|---|---|
| A moment follows from the scene and its second alone, in any order | `tests/scene.test.ts`, `tests/intents.test.ts` | ✔ |
| Keys stretch with their beat when the real voice is longer | `tests/scene.test.ts` | ✔ |
| A march arrives on time at one speed; a crossing is afloat; an attack makes the fight | `tests/intents.test.ts` | ✔ |
| What the owner set by hand overrides the worked-out movement, only where it is set | The same tests | ✔ |
| A march of 50 km a day or more is named | The same tests | ✔ |
| A boat on land and troops in the sea are named with their seconds | `tests/ground-check.test.ts` | ✔ |
| A mark that races, and a fight seen from nearer than 4 km, are named | `tests/pace.test.ts` | ✔ |
| A battle gives the same blocks whatever was asked before; nobody stands inside another | `tests/battle.test.ts` | ✔ |
| A column goes the way its front went, and is struck on its flank | The same tests | ✔ |
| A scene the agent made pleases the owner | Nothing yet: all four scenes are drafts | ✘ open |
| On trial (30 December): a stop without place, ground, work or proof, on other ground, in water, on the wrong bank, or moved in silence is refused | `tests/stops.test.ts`; [the map of the trial](stops.jpg) | ✔ |

39 of 39 tests passed in 4 seconds; the 10 of the trial came later.

**Not tested:** movement as a viewer sees it. The checks measure speed and ground, not whether a scene is good to watch.

## Make it again

```
node --test tests/scene.test.ts tests/intents.test.ts tests/pace.test.ts tests/ground-check.test.ts tests/battle.test.ts    # 4 seconds
npm run scene -- times rhone-feldzug
npm run scene -- pace rhone-feldzug
npm run scene -- ground rhone-feldzug      # needs the built stage
node --test tests/stops.test.ts
npm run scene -- stops alpenuebergang-a    # the maps of the trial, into renders/stops
```

Make it again when `src/scene/model.ts`, `intents.ts`, `battle.ts`, `pace-check.ts`, `ground-check.ts` or `data/battle-tempo.json` changes.
