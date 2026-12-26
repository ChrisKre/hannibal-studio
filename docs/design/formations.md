# Design topic: troops as small formations that live in the map

**Status: answered on 26 December 2026.** The owner chose units of blocks, not figures of men ([square-formations](square-formations.md)). This page stays as the record of the round before; do not build from it. Map lane with the Scene lane. Discussion: [#442](https://github.com/ChrisKre/hannibal-studio/issues/442). It follows [a map with depth](map-depth.md); the story that would build it is [#303](https://github.com/ChrisKre/hannibal-studio/issues/303).

## The owner's direction

25 December, on the new map looks: he likes them but sees a style mismatch with the counters. Of three treatments he prefers the **small formations**. His conditions: they must be embedded in the terrain ("some troops hide behind stones in the mountains, or hide between trees in a forest"), and the fights should be "more sophisticated than the cracks of the counter symbol we have today". He asked to explore further, not to build.

This would replace two decisions in [decisions](../decisions.md): counters as painted wood blocks, and the contact fight in which the loser cracks and fades. He decided on 26 December: both are replaced, by units of blocks instead of small men ([block style](../style.md#the-block-style)).

## What was compared first

![Today's counter, the counter lit by the map, painted on the ground, small formations; at 640 km, 6.4 km and tilted at 6 km](formations/counters.jpg)

| Treatment | Finding |
|---|---|
| 0 Today's counter | A flat sign without the map's sun or shadow |
| 1 The same counter, lit, with a cast shadow | Fits, works at every zoom |
| 2 Painted on the ground | Unreadable on slopes |
| **3 Small formation with a pennant (the owner's pick)** | Closest to the trees in style; on the 640 km map the men are too small to read and only the pennant carries the sign |

## The prototype

![Gauls hidden between trees and behind boulders; they rise and stones roll; they wade the river; two lines fighting](formations/embedded.jpg)

Two clips, 14 and 15 seconds, are in the project files under `map-depth/formations/` (`ambush.mp4`, `fight.mp4`), with the throw-away code. All positions, boulders, trees and losses are invented for the test. The ambush is on the real ground of the Alps stage, the fight on the plain. These first ambush pictures use the tilted camera, which the owner has since dropped.

### From high above

![The ambush straight from above (left) and with trees, men and mountains standing up a little (right)](formations/from-above.jpg)

After the owner's decision for a high, top-down view the same ambush was drawn again. Hiding, rising, rolling stones and wading all still work, because men, trees and stones are drawn upright on a map seen from above. Left is look A, right look B with less lift than before (0.45 instead of 0.75). Clip of the right one: `ambush-from-above.mp4`. Recommended: the right one, because the woods read as woods and slopes stay visible.

What the men do with the map:

| Ground | Behaviour in the prototype |
|---|---|
| Boulders | Men crouch behind them and stay hidden until they rise |
| Woods | Men stand between trunks, are covered by the trees in front, and step round trees when they run |
| Path | The column follows it in pairs and turns to face an attack |
| River | Men sink to the waist, lose their shadow and leave foam |
| Slope | Everyone stands on the measured ground; stones roll down it |
| Light | Men and stones are lit from the map's side and cast shadows its way |

What a fight can show without cracks: spears levelled before contact, each man thrusting in his own slow rhythm, men falling and staying where they fell, the next man stepping up, a line that bends, horse coming into the rear, one body breaking and running while its pennant falls.

## Persons and trees (second round, open)

![Hannibal and Scipio as mounted figures with a guard, a standard and a name](formations/heroes.jpg)

A main person is a rider about three times as large as his men, with a cloak in his empire's colour, a crest, a standard and his name on a sheet. He is seen at once among his men, and the figure can point, ride and halt. This is an alternative to the standard with a helmet proposed in [elements on screen](elements-on-screen.md) ([#417](https://github.com/ChrisKre/hannibal-studio/issues/417)). On wide maps he would shrink to standard and name, not drawn yet. **Face, beard, armour, clothes, horse and the sign on the standard are invented.** One detail has a source: he lost the sight of an eye in 217 (`hannibal-loses-an-eye`), which could show from then on.

![Today's prototype trees and three others on the same place](formations/trees.jpg)

The owner does not like the first trees ("Now"). Three others were drawn: dense small crowns (closest to his reference pictures, recommended), round leafy trees, ragged firs. Men still hide in all three; in the round trees they are hardest to see.

## The style has to change (third round, open)

The owner, 25 December, after the heroes: formations stay and a hero like this is needed, but "the troops are 2D but the terrain 3D. It doesn't match." He wants a "cartoon almost anime style like look", with "2.5D elements to include depth". He asked to discuss what is possible.

**Why it clashed:** the ground is shaded softly like a photograph, the men are flat stickers with an outline, and they were drawn from the side on a map seen from above. **What fixes it:** one drawing rule for everything on screen (flat colour, one hard shadow, one hard light, an ink edge), figures drawn from higher up, and the measured heights still shaping light and overlap.

![Three directions, close up and in the mountains](formations/styles.jpg)

| Direction | Good | Weak |
|---|---|---|
| **1 Clean cartoon (recommended)** | Men and ground match best; readable when small | Can look like a children's game if the heads stay large |
| 2 Painted anime | Closest to an anime film's backgrounds | Figures stand out less; the yellow light is strong |
| 3 Ink comic | Serious, historical, close to the present palette | Least anime; hatching may flicker when the camera moves (not tested) |

**Next rounds:** direction 1 was matched to the adventure moments and rejected; then men in dark 3D were rejected too. The current idea is [formations of small squares](square-formations.md). The way there: [one style for the map and the moments](adventure-moments.md).

**What it would replace:** palette A and the evening look (decided 6 and 7 December), and the drawing of the Gilded realms, which would have to be redone in the new rule. The empires' colours can stay; in these mock-ups they are brighter than the decided ones.

**Not tried:** movement in this style, the campaign map, night and the light ladder, wide views, faces for a serious story, 4K. The mountains are a first try: rock and snow follow height and slope by invented limits.

## Findings

- **A frame still follows from its second.** Nothing is simulated: every man's place is a formula of the scene, his number and the second. The same frame drawn in two separate runs had the same hash (one frame, one computer).
- **Cost:** 1.0 s a frame for the fight (203 marks) and 0.85 s for the ambush (98), at 1280 × 720 drawn 1.5 times larger, two browsers per clip and four in parallel on 4 cores without a GPU. A full 80,000-man battle needs groups of figures, not men.
- **It needs WebGL and height.** Trees can only cover men if trees, men and ground share one depth. Today's layers are painted one over the other, so this waits for the renderer decision ([editor performance, #439](https://github.com/ChrisKre/hannibal-studio/issues/439)).
- **Men are far larger than life**, about 20 to 25 m tall, like the trees. Real size would be invisible.
- **Men face left or right only.** Lines that meet from north and south look wrong. Four or eight directions are needed.
- **Close up only.** Figures read well in pictures up to about 1 km wide, and at 6 km as texture under a pennant.

## What the sources allow

- Rolling stones: `rocks-rolled` (Polybius 3.53, compared). Hidden troops: `ambush-in-the-hollows` (against Minucius, in hollows on a bare hill) and `trasimene-ambush` (mist and higher ground).
- **No fact says that Gauls hid behind boulders or in woods in the Alps.** Polybius has them moving along the slopes. The clip shows the technique, not that event. In a film each hiding place needs a fact or a mark as assumed, listed in [what no fact backs](../map.md#what-no-fact-backs).
- **Figures invite counting.** Today one counter is one body and never a number. The same rule has to hold for a formation, or the viewer reads "24 men" as a strength.
- A body's losses and the moment it breaks are claims too. Where no source tells them, the fight should stay undecided on screen.

## Proposal

1. **Three sizes of one element.** Close (to about 3 km): figures that use the ground. Middle (to about 30 km): a block of few, larger figures under a pennant. Wide: the pennant alone on a small base. The pennant carries side and sign at every size, so the viewer never loses the body. The limits are guesses to test.
2. **Ground behaviour is automatic**, read from the stage: path, woods, water, slope. Hiding is a choice in the scene, with its fact.
3. **A small set of verbs** instead of free animation: march, form up, hide, rise, charge, fight, step up, bend, break, flee.
4. **One light and shadow rule** for everything that stands on the map: men, camps, boats, standards.

## Questions for the owner

1. **Is this the right style of figure?** Small painted men with an ink edge, or less cartoon-like. Blocks the element.
2. **On wide maps: pennant alone** (recommended), or men there too?
3. **Fallen men stay on the field** (recommended, no blood), or fade?
4. **A formation is one body, never a number of men.** Recommended: yes, with strength told by voice or caption.

## Not done

No change of size while zooming, no elephants, boats, camps or standards of persons, no night or snow, no names, no 4K film, no test on the owner's PC. Dead bodies, flight and horses are rough. The clips move some marks faster than the pace rule of the [style guide](../style.md) allows (32 units a second); that was not measured.
