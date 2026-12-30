# 30 December 2026: every storyboard says where its armies stop

The owner found armies that "just stand in the mountains", and asked: "We have to be precise where we deploy each troop on the map at all times [...] How are we able to control this precision?" And: "This is especially important when we jump from one episode to the other. The successor episode needs to pick up the same position from the armies" ([#894](https://github.com/ChrisKre/hannibal-studio/issues/894)). A list of 306 stops showed 32 cards and scenes to look at, and four of six handovers between films broken. After a trial on the handover from the Rhône film to the Alps half ([#901](https://github.com/ChrisKre/hannibal-studio/pull/901)) he chose: "Yes, for new and changed storyboards".

| Decision | Why |
|---|---|
| **Each stop on a wide map says where it is, on what ground, what the men do, and what it rests on** ([format](../features/scenes/formats.md#stops)) | A place told only in words cannot be checked before it is drawn |
| **No army moves in silence,** neither from card to card nor from one film to the next | The next film opens where the last one left it, or names the march, the voyage or the jump in time |
| **The owner sees a map of all stops with the storyboard,** guesses marked | The check knows whether a place is sensible, not whether it is the true one |
| **It holds for every series, for new and changed storyboards** | Finished work is not reopened for it: storyboards from before the rule wait until someone changes them |

How we handle it, open to change: the old storyboards stand in `data/stops-before.json` of their series with a hash of what they said of their wide cards; the check asks for stops once that differs. Close maps are not covered: there the check of [who stands where](../features/scenes/formats.md#scenes-contentscenesidjson) looks at the scene.
