# Terrain accuracy

Written by `hannibal verify --write`. Do not edit.

Map checksum: `ae55e7d23caa42eeb1f2152d60774863d05f1101a3ba82bc2fb286fe1757c1da`

| Check | Result | Detail |
|---|---|---|
| Island areas within 2% | pass | 3 islands |
| Map distances within 1% of true distances | pass | worst of 435 pairs is +0.30% (Fes to Strait of Gibraltar) |
| Known land and sea points | pass | 30 points |
| Modern reservoirs removed | pass | 6 named reservoirs are land; 248 unlisted lakes dropped in all |
| Rivers rejoined where reservoirs were removed | pass | 92 reservoirs had cut a river |
| Approved lakes drawn | pass | 41 lakes |
| Typical error at hidden towns | pass | Whole map: 22 m, was 32 m; Western Alps: 67 m, was 139 m |
| Passes and peaks within 25 m of their known heights | pass | 21 points |
| Elevation grid is correctly placed | pass | median error at 17 towns is 45 m |

## Island areas

| Island | Published km² | Map km² | Error |
|---|--:|--:|--:|
| Sicily | 25460 | 25543 | +0.33% |
| Sardinia | 23813 | 23860 | +0.20% |
| Corsica | 8680 | 8754 | +0.85% |

## Towns kept out of the calculation

One town in eight never influences the terrain. These are the errors there, in metres, which is the fairest measure of the land between measured points.

| Area | Towns | 9 km grid: median | 90% | This map: median | 90% |
|---|--:|--:|--:|--:|--:|
| Whole map | 4539 | 32 | 218 | 22 | 172 |
| Western Alps | 138 | 139 | 630 | 67 | 395 |

## Heights at known points

Finer measured tiles in use: 0. Passes and peaks are fitted to these heights. The towns in this list are not, so they are a further check.

Source of the known heights: General knowledge, recalled without access to a survey or gazetteer. Check before citing. (verified: false)

| Point | Kind | Known m | Map m | Error m |
|---|---|--:|--:|--:|
| Col de Montgenèvre | pass | 1854 | 1854 | +0 |
| Col du Mont Cenis | pass | 2083 | 2083 | +0 |
| Col Clapier | pass | 2491 | 2491 | +0 |
| Col de la Traversette | pass | 2947 | 2947 | +0 |
| Little St Bernard | pass | 2188 | 2188 | +0 |
| Great St Bernard | pass | 2469 | 2469 | +0 |
| Col de Larche | pass | 1991 | 1991 | -0 |
| Col Agnel | pass | 2744 | 2744 | +0 |
| Col du Perthus | pass | 290 | 290 | -0 |
| Passo della Cisa | pass | 1041 | 1041 | +0 |
| Mont Blanc | peak | 4808 | 4807 | -1 |
| Monte Viso | peak | 3841 | 3835 | -6 |
| Gran Sasso | peak | 2912 | 2906 | -6 |
| Etna | peak | 3350 | 3347 | -3 |
| Monte Cinto | peak | 2706 | 2699 | -7 |
| Canigou | peak | 2784 | 2778 | -6 |
| Mulhacén | peak | 3479 | 3468 | -11 |
| Aneto | peak | 3404 | 3401 | -3 |
| Mont Ventoux | peak | 1909 | 1906 | -3 |
| Vesuvius | peak | 1281 | 1280 | -1 |
| Punta La Marmora | peak | 1834 | 1833 | -1 |
| Rome | town | 30 | 50 | +20 |
| Turin | town | 239 | 204 | -35 |
| Susa | town | 503 | 378 | -125 |
| Grenoble | town | 212 | 144 | -68 |
| Briançon | town | 1326 | 1233 | -93 |
| Embrun | town | 870 | 661 | -209 |
| Gap | town | 735 | 668 | -67 |
| Lyon | town | 173 | 235 | +62 |
| Valence | town | 124 | 112 | -12 |
| Avignon | town | 23 | 38 | +15 |
| Piacenza | town | 61 | 47 | -14 |
| Arezzo | town | 296 | 251 | -45 |
| L'Aquila | town | 714 | 600 | -114 |
| Foggia | town | 76 | 75 | -1 |
| Toledo | town | 529 | 544 | +15 |
| Zaragoza | town | 205 | 217 | +12 |
| Constantine | town | 640 | 574 | -66 |
