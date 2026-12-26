# Design topic: the campaign map in the Gilded look

**Status: decided (owner, 8 December 2026); the look and the shapes are built ([#211](https://github.com/ChrisKre/hannibal-studio/issues/211), [#212](https://github.com/ChrisKre/hannibal-studio/issues/212)), motion in scenes and the catalogue entries are built too ([#213](https://github.com/ChrisKre/hannibal-studio/issues/213), [#214](https://github.com/ChrisKre/hannibal-studio/issues/214); [content](../content.md#scenes-contentscenesidjson)).** The owner picked the look and the five proposals below on the [design canvas](https://claude.ai/artifact/Bqs5N9oJqMNuS8pUB9gbay) in the Map thread. Building it: [#211](https://github.com/ChrisKre/hannibal-studio/issues/211) (look), [#212](https://github.com/ChrisKre/hannibal-studio/issues/212) (realm shapes and edges), [#213](https://github.com/ChrisKre/hannibal-studio/issues/213) (motion in scenes), [#214](https://github.com/ChrisKre/hannibal-studio/issues/214) (catalogue entries). Realms over time stay open in [realms-over-time](realms-over-time.md) ([#199](https://github.com/ChrisKre/hannibal-studio/issues/199)).

**Replaced for new pictures on 26 December 2026** by [the campaign map in the block style](campaign-map-blocks.md): colour that fades inwards from a border of small blocks. The shapes, the border lines and how sure each stretch is carry over. The code still draws the Gilded look until the new renderer exists.

**Since 26 December 2026** the film's look is the [block style](../style.md#the-block-style) (decided, not built). Whether these plates and gold edges stay on the dark 3D ground is **open**; the recommendation is to keep them after one test picture. Until then this page holds.

![The campaign map in the Gilded look, 218 BC; three test realms are invented](campaign-map/hero.jpg)

The test realms on the stills (Regnum Aquilae in Gaul, Foedus Montanum in the Alps, Regnum Solis in Numidia) are **invented** to try colours and edges. They are not history and never go into `data/map/realms/`.

As built (#211, #212), the campaign stage with the realms of 218 BC (`npm run map -- stills campaign --look painted --realms 218`), no test realms:

![The campaign map as built, 218 BC](campaign-map/built.jpg)

## How we got here

1. The owner disliked the campaign map with realms (8 Dec): muddy brown, pinkish colour blends, no edges. He sent three political atlas maps as reference (solid realm colours, dark borders, clear blue sea, crisp relief).
2. Mock-up A (clear day, solid colours, stronger relief) was better, but he wanted the trees kept and other realm colours and effects.
3. Six experiments (ribbon, gilded, ember, watercolour, engraved, spotlight): he liked **Ribbon** and **Gilded**, then four mixes; he picked the **original Gilded** and all five proposals.

## The look

- **Ground**: the painted look, antique evening light, relief about twice today's (2.6), grey rock with pale peaks, the woods as they are, the sea teal (#183f4a to #3f7a7c near the shore).
- **Realm plates**: the side's colour on the ground's own light and shade, at about 70 %, lifted by a soft drop shadow; a darker band just inside the edge; a thin gold rim along the coast.
- **Colours**: each realm takes its empire's colour, the same as its counters (decided 8 Dec 2026: Rome #8f2a22, Carthage dark green #1f4a2c; Tyrian purple #4b1f5c is no longer used); spare colours for later realms in [style](../style.md#realms-on-the-campaign-map).

## The five proposals

| # | What | On the canvas |
|---|---|---|
| 1 | **Shapes first**: edges follow coasts, rivers and ridges (the Ebro and Segre, the Pyrenees ridge, the Tagus, the Apennine ridge); colonies and Massalia are round town lands, not boxes | ![before](campaign-map/before.jpg) |
| 2 | **The edge shows how sure we are**, per stretch of border: solid gold where a fact fixes it, dashed for our reading (the colour fades over 6 to 12 km), dotted and widely faded where sources disagree | ![edges](campaign-map/spain.jpg) |
| 3 | **Allies look different**: hatched in a lighter shade of the patron's colour, no plate, a paler and thinner gold edge (Hiero's Syracuse, Massalia) | ![allies](campaign-map/sicily.jpg) |
| 4 | **Motion**: when a realm gains ground the gold edge draws itself along the new border, then the band grows inward. A spotlight greys and darkens the rest of the world and lifts the named realm's plates | ![growth](campaign-map/growstrip.jpg) ![spotlight](campaign-map/spot.jpg) |
| 5 | **Gold names set into the plates**: Cinzel 700, wide spacing, gold from pale to bronze, a dark edge above left and a light one below right; Latin realm names. Places keep their cream labels | ![names](campaign-map/italy.jpg) |

## What goes where

| Piece | Home |
|---|---|
| Ground, sea, relief, light for the campaign map | `stages.campaign` in `src/web/theme.ts`, picked by `themeFor(theme, stage)`; dry south, crisp relief and coast line in `src/web/painted.ts` (#211, built) |
| Plates, band, gold edge, hatch | The `realms` layer in `src/web/painted.ts`, styled by `theme.realms` (#211, built) |
| Realm names in gold | The `realms` layer too (they belong to the plates and the year), text in `names` of the realm file (#211, built) |
| Shapes and the edge kind of each stretch of border | Shared border lines in `data/map/borders.json`, one realm file per campaign in `data/map/realms/` (`hannibal.json`), placed by `src/map/realms.ts`, which knows no campaign (#212, built); what no fact backs in [map](../map.md#what-no-fact-backs) |
| Growth and spotlight | Scene format and effects (#213), driven by events with days (realms routine [#202](https://github.com/ChrisKre/hannibal-studio/issues/202)) |
| `realm.plate`, `realm.ally`, `realm.name`, `realm.spotlight` | Element catalogue `src/scene/elements.ts` (#214), so cast lists can name them |
| Not elements: edge kinds, the rim, colours, the year a scene shows | Data and theme |

## The mock-up code

Throwaway, outside git, in the project files under `map-styling/`: `look-v5/mock-hooks.patch` (a `g2()` drawing in `painted.ts`, gold labels and frame loops in `still.ts`, a `MOCK` URL parameter), `look-v5/canvas.mjs` (the hand-drawn shapes and settings), `look-v3/v2.mjs` (the theme values). It redraws every mask in every frame (about 20 s a frame at 1080p) and was the reference for #211, not code to merge. The build paints each area's mask, plate and shadow once per stage and year and only places them in a frame.

## Open

- A third state for a people going over (an ally becoming ruled, or switching sides) while the narration says it.
- Whether the spotlight is too dark for long holds; its strength is a scene setting.
- Green plates sit close to the meadows: at most one green realm per map.
- The gold names claim nothing beyond the realm's facts; the plate's lift and shadow are decoration.
