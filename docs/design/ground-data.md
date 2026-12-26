# Design topic: finer heights for the ground

**Status: open.** What the measured ground of the [block style](../style.md) needs, found in the workshop of December 2026 ([#407](https://github.com/ChrisKre/hannibal-studio/issues/407)). The looks compared there are settled and gone from this page: a dark 3D ground from high above, no tilted camera ([decisions](../decisions.md)).

## What limits the ground today

- **Heights are stored in one byte.** `src/map/build.ts:311` keeps the square root of the height in 255 steps. By calculation one step is about 25 m at 2,500 m on the Alps stage, 27 m on the campaign stage and 3 to 7 m on the crossing stage. The painter takes slopes and shadows from these steps (`terrain` in `src/web/painted.ts`), so high, gentle ground shows terraces. Bug [#408](https://github.com/ChrisKre/hannibal-studio/issues/408). Any mesh needs finer steps too.
- **30 m heights are soft close up.** In a picture 2.6 km wide the gullies disappear; with 1 to 5 m heights they return.

![The same slope from 30 m heights and from 1 to 5 m heights](ground-data/heights.jpg)

- **GLO-30 also contains trees and houses.** On the ambush view it lies 15 m or more above the national terrain models for one cell in twenty (median difference 0.6 m). The national models show the bare ground.

**Exaggeration.** On the campaign map heights must be raised, or 4,000 m vanish in a picture 640 km wide. The Rhône trial raises them 3 times, the hill of Saguntum 1.8 times. On a plain relief adds almost nothing, even raised 2.6 times (tried at Cannae): there depth comes from tree shadows, banks and the troops.

## Better data exists for almost every theatre

All of these allow use in videos that earn money, with a credit. Licences were read from the providers' pages where linked, otherwise from [Mapterhorn](https://source.coop/mapterhorn/mapterhorn)'s attribution list.

| Theatre | Finest free heights found | Licence |
|---|---|---|
| Rhône, French Alps | RGE ALTI 1 m; [LiDAR HD 0.5 m](https://www.data.gouv.fr/datasets/mnt-lidar-hd) | Licence Ouverte 2.0 |
| Italian side of the western Alps, upper Po, Ticinus | Piedmont 5 m, Lombardy 5 m, Aosta 2 m | CC BY 4.0 |
| Trebia, Trasimene, Cannae, Metaurus, Capua | [TINITALY 1.1](https://tinitaly.pi.ingv.it/Download_Area1_1.html), 10 m; finer regional data not looked into | CC BY 4.0, with a citation |
| Sicily | 2 m | CC BY 4.0 |
| Spain (New Carthage, Saguntum, Ebro) | MDT 2 m and 5 m | CC BY 4.0 |
| Zama, Carthage | **Nothing finer than GLO-30 found.** The 30 m TanDEM-X model names scientific use in its licence title, so it is out until someone reads the terms | As today |

- **Fetching.** Mapterhorn collects these models as tiles on a public Amazon bucket, reachable from the cloud. Its files change over time, so a build must record each tile's hash, or use the national originals.
- **Finer data also shows more of today:** dams, road cuttings, quarries and moved rivers. Each close stage needs a look for them, and a line in [What no fact backs](../map.md#what-no-fact-backs).
- **Land cover.** [ESA WorldCover](https://zenodo.org/records/7254221) (10 m, CC BY 4.0) shows today's fields and towns, not 218 BC. A map of [potential natural vegetation](https://zenodo.org/records/3526620) (250 m) could make the invented woods more plausible, but its licence is CC BY-SA, which asks for the same licence on adaptations. It is not recommended without a clear answer on that.

## Stories

[#408](https://github.com/ChrisKre/hannibal-studio/issues/408) (terraces on high ground), [#410](https://github.com/ChrisKre/hannibal-studio/issues/410) (finer heights for close stages). Related: a stage for any place ([#311](https://github.com/ChrisKre/hannibal-studio/issues/311)), close battle stages ([#263](https://github.com/ChrisKre/hannibal-studio/issues/263)), the Cannae stage ([#75](https://github.com/ChrisKre/hannibal-studio/issues/75)).

## Question for the owner

**Should the credits name every national height source** in the video description, with one short line in the picture? Recommended: yes. Blocks #410.
