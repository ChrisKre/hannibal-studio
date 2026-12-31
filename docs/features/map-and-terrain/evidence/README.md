# Map and terrain: evidence

Tests run on 27 December 2026 in the cloud container. No stage was built again for this page.

| What must hold | Shown by | Result |
|---|---|---|
| The projection is right | `tests/map.test.ts`: against the meridian arc, and true shapes | ✔ |
| Water runs downhill, pits fill, areas add up | The same tests, on invented ground | ✔ |
| The same heights give the same relief, rivers and record | The same tests | ✔ |
| Two runs of a stage's pictures give the same bytes | The same tests, in Chrome | ✔ |
| A name is certain only where a fact identifies the place | The same tests | ✔ |
| Our reader of height files gives the same bytes as a known package | Compared by hand on three real files (`geotiff` 3.0.5) | ✔ |
| The heights are right | | **Not compared with reference heights here** |
| The route over Col Clapier follows a real path | | **Not compared with any mapped path** |

## The land of a closer campaign view

A trial of 31 December 2026 ([#976](https://github.com/ChrisKre/hannibal-studio/issues/976)), off unless a scene names `land`; the owner has not judged it. Before and after on the trial scene of #975 with [these entries](closer-view-land.json): [24 km](closer-view-24km.jpg), [50 km](closer-view-50km.jpg), [4.5 km](closer-view-4km.jpg), and [both drawings of one place at 72 km](closer-view-colours.jpg). Second pass of the same day: [the light at 300, 50, 24 and 5 km](closer-view-light.jpg), before and after with the brightness measured; [the way down from 24 to 5 km](closer-view-way-down.jpg) with the same woods and a camp of one size; [the fight with the camp on fire](closer-view-fight.jpg); [7 seconds from 50 to 20 km](closer-view-zoom.mp4). [The ground where troops clear the trees](closer-view-stain.jpg), before and after at 24, 15.5, 10.4, 6.9, 5.1 and 4.5 km: it is no longer dark there. For the river scene in eleven steps: [the night at 24 and 50 km](river-night.jpg) with grass and Hannibal's blocks measured, of 100; [the arrow of the plan](river-arrow.jpg) from the northern horsemen, beside a banner of twice the size that only this still has; [the smoke at first light](river-smoke.jpg) at 24 km, as wide as on a phone; [the camp on fire](river-camp-fire.jpg) at 5 km, before, 1 and 10 seconds into the fire. [The corners of the 5 km view](river-corners.jpg) by day, before and after. [Hanno's way before the attack](hanno-way.jpg), as an arrow at 24 km and as a page at 50 km, with [the entries](hanno-way.json); the exact line is a guess. Tests: `tests/country.test.ts`, `tests/kits.test.ts`.

**Known limits:** heights are stored in one byte, about 0.6 m off on average on the crossing and 9 m at most ([#408](https://github.com/ChrisKre/hannibal-studio/issues/408)).

## Make it again

```
node --test tests/map.test.ts tests/rivers.test.ts      # seconds, one test needs Chrome
npm run map -- fetch && npm run map -- build rhone      # about 90 seconds after the download
```

Make it again when `src/map/` or a stage file in `data/map/` changes.
