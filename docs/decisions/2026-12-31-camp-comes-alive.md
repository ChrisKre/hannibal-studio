# 31 December 2026: a camp comes alive on the map itself

The owner had the idea on 30 December: armies that have reached a stop "might want to start building their camp, build defensive structure and so on (Only where it makes sense though)". Goal: "Let the army troops look alive and not animated". A trial close up followed ([#898](https://github.com/ChrisKre/hannibal-studio/issues/898), [#917](https://github.com/ChrisKre/hannibal-studio/pull/917)), and on 31 December a close view of Hannibal's camp by the Rhône for the film. He liked that the camp is alive, but: "I don't necessarily want it to be as a close up scene. I rather want the studio to have the tools to draw the camps in the maps (battle scenes, campaign maps, battle scenes from more far away) I want the troops to be able to march across the map and then build or live inside the camp." And: "those camps animations are reproducable and adjustable depending what the scene means."

| Decision | Why |
|---|---|
| **Camps come alive on the map the scene has anyway,** at every distance: a fight close up, a wide battlefield, the campaign map. No extra close-up scene | The owner's word |
| **An army marches in, builds or lives in its camp, and marches on,** with the list [`halts`](../features/encounters/formats.md#an-army-makes-camp) | Troops that only stand look like pieces on a board |
| **Each scene sets what its camp means:** built now or standing already, by day or through the night, with or without a palisade, how large | "adjustable depending what the scene means" |
| **Only where it makes sense.** The [list of stops](../features/scenes/formats.md#stops) says which stop is a camp; a palisade only where a source names one; everything else marked as a guess | The promise of the channel |

The same day he saw the clip: "I have the feeling the camp is too big. It doesn't match the proportions of the whole map." So a camp on the campaign map is drawn at 0.6 of the size of the marching men, about a tenth of the picture's width for Hannibal's army; a large city takes 8 %. A scene can say another size (`scale`).

The close view `rhone-lager` is not in the film. Its fact `rhone-camp-has-a-palisade` stays.
