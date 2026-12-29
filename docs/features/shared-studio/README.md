# Shared studio

**One engine, one editor and one collection of effects for several video series.** Hannibal is the first series; other campaigns and quite different map videos follow.

| | |
|---|---|
| **State** | Begun. The sides, cities and names of the series stand in a settings file; the folders are still Hannibal's |
| **Still open** | [proposal.md](proposal.md): the steps to the first second series |
| **Decided in** | [decisions](../../decisions.md#the-studios-code) ([#627](https://github.com/ChrisKre/hannibal-studio/issues/627)) |

## The rule

Three layers, and each may use only what is below it:

1. **A series** is content and settings: facts or data sets, scripts, scenes, maps, sides, colours, people. It never uses another series.
2. **The shared collection** holds effects, pieces and looks. Every series may use them.
3. **The engine and the editor** know no country, no person and no city.

**An effect starts in the series that needs it.** When the owner accepts it in a film, or a second series asks for it, a small pull request moves it into the shared collection, with settings in place of names. What nobody else needs stays where it is.

## Settings of a series

`data/series.json` names what is Hannibal's own. The code asks for it through `src/scene/settings.ts`, in Node and in the browser.

| Field | What it says |
|---|---|
| `id`, `title` | The series, and its name on the intro, the end screen and the studio's page |
| `sides` | Whose things can be, in the order pictures and lists show them. `neutral` belongs to the engine and is nobody's. For each side: `foot`, its foot soldiers as blocks (a piece of `data/block-style.json`); `men`, how they look close up (`spearman`, `legionary`, `swordsman`); `camp` (`palisade`, `square`); `sign`, on its commanders' poles (`crescent`, `eagle`) |
| `others_look_like` | The side whose colours a side without its own takes |
| `realms` | The two sides whose land the campaign map colours |
| `may_own` | Which sides an element may belong to, where not every side may have it |
| `campaign` | The realm file a scene means when it names none |
| `german` | What the editor and the map over time say instead of ids: sides, people, whose a unit is, troops, places |
| `cities` | The cities with a model, their rank (1: always named on the map over time) and how far their walls reach |

Colours, portraits and banners still stand in `data/block-style.json`.

**New names stay out.** `tests/series-names.test.ts` counts the lines of shared code that name a side, a person or a city of the series. Its list may only get shorter: whoever moves a name lowers the number, and whoever adds one fails the test.

## Several Claude projects, one repository

Each series has a Claude project of its own, linked to this repository. How they keep out of each other's way and talk to each other: [lanes](../../lanes.md#several-projects).

## Other features

- **Used by:** the [renderer](../renderer/README.md), the [scenes](../scenes/README.md), the [elements](../storyboard-and-elements/README.md), the [scene editor](../scene-editor/README.md).
