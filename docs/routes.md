> **Describes the old build.** Nothing here exists now. It is a strong starting point, and becomes true again only as each part is rebuilt and this page is rewritten. Current state: [plan.md](plan.md).

# Routes and evidence

How close the marches on the map are to history, and how that will improve.

## No route can be guaranteed

For most of Hannibal's marches we know some places and dates from ancient writers, and not the road between them. For the Alps, even the pass has been argued about for centuries. So the aim is:

1. every **point** rests on a named source, or says that it does not
2. every **line** between points is one that an army could have walked
3. the viewer can **see** which parts are known and which are reconstructed

## How marches are made

**1. Points.** Each stop of an army says how well its place is known, and names its sources. Each route lists the places it must pass, in `via`.

**2. Lines.** The line between those places is found by the map (`crates/terrain/src/travel.rs`). It looks for the easiest march for men with animals and baggage:

- gentle ground is cheap, steep ground very dear, and water impossible
- in the mountains it keeps to valleys that are known to be real, because a river, a town or a known pass lies there
- crossing a river on the plain costs something
- on open ground it goes from settlement to settlement, and wanders a little where there is nothing, because a ruled line would look like knowledge
- ships keep the coast in sight, but stay clear of it

**3. Grades.** Every stop and every route has one, from `attested` to `disputed`, and the map draws each differently. [evidence.md](evidence.md#grades-for-stops-and-routes) explains them.

**4. Judgement.** `./studio check` measures every march and warns if it crosses water, is too steep, too fast, dead straight, or does not meet its stops. The editor shows the same warnings under the stop. The project's own content must pass without a warning.

## Where we stand

None of the 65 legs of 8 armies has any of these faults.

That means the marches are **possible**. It does not mean they are right:

- **No writer gives the road**, so no route is graded `attested`. Only stops are.
- **Everything was written from memory**, also which writer names which place. The sources are listed, but their texts are still missing.
- **Some dates between the famous ones are estimates** that give a believable pace.
- **The ground is partly calculated.** Main valleys, rivers and passes are real. A measured 30 m terrain would improve the lines in the mountains.
- **Coasts and rivers are modern.** The coast near the Ebro, the Po and Utica looked different.

## The Alps

Four theories are in the project, each with its reasons for and against: the Col Clapier, Montgenèvre, the Col de la Traversette and the Little St Bernard. The Col Clapier is the main line because one had to be chosen for the videos, not because the question is settled. To choose another, open the army, and change *Came by* at "Top of the pass" and "The Taurini".

The march on Rome in 211 BC also has two versions, from Polybius and from Livy.

## Changing a route

- **In the editor:** open the route and drag its points. The way between them is found again at once. Double-click adds a point, Delete removes one.
- **On the command line:** edit `via` in the file, then run `./studio route NAME`. `./studio way 45.19,5.72 45.14,7.05` tries out a way without saving it.
- **By hand:** a route without `via` keeps the `path` it is given, point by point.

## Datasets that could help

None of these can be downloaded where this project is being built, which reaches only software package registries. They are listed from general knowledge. **Check the current content and licence of each before use**, above all for videos that earn money.

| Dataset | What it offers | Watch out for |
|---|---|---|
| Pleiades | Positions of ancient places, with references | Best first choice for checking places |
| Itiner-e | Very detailed network of Roman roads | Shows the Empire. Most of these roads were built after Hannibal |
| DARMC and the Barrington Atlas roads | Roman roads and places, less detailed | The same, and the licence may not allow every use |
| ORBIS (Stanford) | Travel times by season, for land and sea | Models the Empire around AD 200 |
| Ancient World Mapping Center | Ancient coastlines, rivers and lakes | Could replace parts of the modern coast |
| Copernicus GLO-30 | Measured 30 m terrain | `fetch-elevation` is ready for it |

**Later roads are hints, not proof.** In 218 BC the Via Flaminia from Rome to Ariminum was new and the Via Appia existed. The Via Aemilia and the Via Domitia did not. But later engineers often followed older tracks, and valleys and passes do not move, so a Roman road is still a strong hint of where people walked before.

Files in GeoJSON, or tables with latitude and longitude, can be brought in:

```
./studio import pleiades-places.csv --as places --credit "Pleiades, CC BY"
./studio import roads.geojson --as roads --credit "WHO, LICENCE"
./studio route --all
```

Imported places get the status `imported`, and never replace an entry that already exists. Imported roads are not drawn as marches. They make the ground beneath them easier, so the path finder tends to follow them where they fit. This was tested with made-up files only.
