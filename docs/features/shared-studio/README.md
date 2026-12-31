# Shared studio

**One engine, one editor and one collection of effects for several video series.** Hannibal is the first series; other campaigns and quite different map videos follow.

| | |
|---|---|
| **State** | Built, and tried by a second series, the one-minute explainer `series/stuttgart/`: one collection of effects, settings for each series, and a folder of its own for each new one |
| **Still open** | [proposal.md](proposal.md): the steps to the first second series |
| **Decided in** | [decisions](../../decisions.md#the-studios-code) ([#627](https://github.com/ChrisKre/hannibal-studio/issues/627)) |

## The rule

Three layers, and each may use only what is below it:

1. **A series** is content and settings: facts or data sets, scripts, scenes, maps, sides, colours, people. It never uses another series.
2. **The shared collection** holds effects, pieces and looks. Every series may use them.
3. **The engine and the editor** know no country, no person and no city.

**An effect starts in the series that needs it.** When the owner accepts it in a film, or a second series asks for it, a small pull request moves it into the shared collection, with settings in place of names. What nobody else needs stays where it is.

## The collection of effects

An effect is a folder in `src/kits/`. The engine knows none by name: the scene format, the checks, the evidence lens, the canvases and the editor's lists, timeline and names all walk one list.

| File | What it holds |
|---|---|
| `NAME/index.ts` | What an entry in a scene file says, when it is refused, what shows at a given second, its place in the catalogue, its German name, its canvas |
| `NAME/draw.ts` | Its picture, when it is drawn over the map: arrows, flashes |
| `NAME/ground.ts` | What it puts on the ground, when it stands there: smoke. The renderer lights it and hides it behind hills |
| `kit.ts` | The contract each folder keeps, field by field |
| `index.ts`, and `draw.ts` or `ground.ts` | The list: one line each for every effect, in the order they are drawn |

**To add one:** make the folder, add its line to both lists, and an example entry to `tests/kits.test.ts`. So two series that add effects at the same time meet in those lines only. Troops belong to the renderer.

In it so far: `growth` (`growth`: [built-up land that rises year by year](#a-city-that-grows)), `rampart` (`ramparts`: [a bank troops can man](../encounters/formats.md#a-rampart-in-a-scene)), `strike` (scene list `flashes`), `arrow` (`arrows`), `plan` (`plans`: a way somebody means to go, a trial), `highlight` (`highlights`), `smoke` (`smoke`), `fog` (`fog`), `weather` (`weather`; it lies over the whole picture, so the renderer draws it with the light), `pages` (`pages`: [land that turns into parchment](../effects/README.md#a-page); the renderer draws it too), `cuts` (`cuts`: [the land cut open](../effects/README.md#the-land-cut-open), seen from the side; the renderer draws it too), `volley` (`volleys`: [javelins and arrows](../encounters/formats.md#javelins-and-arrows), and shields they pin together), `halt` (`halts`: [an army makes camp](../encounters/formats.md#an-army-makes-camp), a trial).

**What a scene places as a group** (scene list `groups`) but is no troops has a contract of its own, `GroupKit` in `kit.ts`: its entries in the catalogue, its German names, how far trees keep clear, whether it can burn, and what it puts on the ground. To add one, make the folder and add it to `GROUP_KITS` in `index.ts`. In it so far: `paddock` (a fenced meadow with horses), `camp`, `fire` (`fire`, `blaze` with smoke), `trek` (`trek`: [a people on the move](#a-people-on-the-move) with ox wagons; `people`: the same without wagons) and `wagon-ring` (its wagons as a rampart). A fire inside a camp or a city sets that alight.

**The signs** (scene list `signs`, folder `src/kits/signs/`) are in the collection, but they are one system and not single effects: they share a style, a shade and the room round their places, and the check looks at all of them together. So the engine calls them by name. `index.ts` says what a sign is and when it is refused, `elements.ts` holds the catalogue and the German names, `draw.ts` draws, `look.ts` reads the style, `sheets.ts` paints stone, book and the other materials.

**The cities** (scene list `cities`, folder `src/kits/cities/`) are called by name too, because a city stands in the land: the ground opens for its hill. `index.ts` works out the hill, the walls and the houses, `draw.ts` draws them. Which cities there are and what each looks like is the series' own, in `data/city-plans.json`.

**The commanders' banners** (`leader` of an army, folder `src/kits/banner/`) are called by name, because a banner goes with its army: `index.ts` says how large it is, how far its cloth lags and where its foot stands, `cloth.ts` how the cloth lies in the wind of `src/kits/wind.ts`, `draw.ts` draws it. Who has one stands in `data/block-style.json`, or in the `leaders` of the series' own settings.

**The trail** (folder `src/kits/trail/`) has no list in a scene file: it comes with every army that marches. `index.ts` works out how bare the ground is from the ways walked, `ground.ts` colours the map's ground with it. **The wake** behind ships (`src/kits/wake/`) comes by itself in the same way: `index.ts` lays the dashes, `draw.ts` draws them.

## A people on the move

![A people with its wagons turns back](evidence/trek-turns.jpg)

- **`trek` and `people`** are placed as groups, one mark for each train (`size`: how long it is). The head goes where the keys lead it, wagons and people follow on the way it came: give the head an arc, and they turn one after another. Beside water they close up. They work on close ground and on the campaign map, in every look of the troops.
- **`wagon-ring`** is a group of one mark; `facing` says where its closed front looks, and it is open behind. With `"gathers": { "from", "to" }` its wagons drive together. A battle that names it in [`walls`](../scenes/formats.md#battles-block-by-block) is fought across it, until the wagons are stormed; then those before the attackers tip over, and the people draw back to the open side. Nobody among them is shown falling.
- **Invented:** how many wagons and people there are, their order, look and clothes, the shape and size of the ring. How the pictures were made: [evidence](evidence/README.md).

![The ring of wagons is fought for at night](evidence/wagon-ring.jpg)

## A city that grows

The effect `growth` raises one block for so many hectares of buildings, each in its year. `npm run map -- growth STAGE` works the blocks out:

- **From 1975 on** from satellite pictures (GHS-BUILT-S of the European Commission, free with its name). It reads only the stage's window of the world file from the web, and prints the sum in a box, so a fact can rest on it.
- **Before 1975** from what the choices file says: how much land each district had settled by which year, and when it joined the city. Inside a district the land nearest the old core is taken as the oldest. That is a guess, and the film says so.

The choices stand in `data/map/STAGE.growth.json`, the blocks in `data/growth.json`. In a scene: `"growth": [{ "from", "to", "data": "STAGE", "on": PLACE, "years": [{ "at", "seconds", "year" }], "lit": [{ "at", "after": 1975 }], "facts", "assume" }]`. The year runs forwards or backwards. What belongs to the city in that year is red, the rest pale, and `lit` lets what was built after a year stand out. First used by `series/stuttgart/`.

## The folder of a series

**Hannibal lives in the repository's own folders** (`content/`, `data/`, `library/`). Every other series lives in `series/NAME/`, with the same folders inside. It exists as soon as `series/NAME/data/series.json` does.

**Every series has a start page,** `series/NAME/README.md`, Hannibal too: its story blueprint, look, units, files, and what does not belong there. It links to the rules and does not repeat them. `npm run check` refuses a series without one, one that lacks a heading, and one that [AGENTS.md](../../../AGENTS.md) does not lead to.

**Mixed-up series are caught** by `npm run check`:

- "Story" on the start page links to exactly one blueprint, a `storytelling.md` that says "N to M words a sentence". `npm run status` prints it.
- A script whose sentences are on average nearer to another blueprint gives a warning. Scripts under 60 sentences are left out.
- A page of one series that leads into another's folder gives a warning; the start page there and the blueprints may be linked.
- A group in a scene of a side the series does not have (`sides` below) is refused.

| What | Where it comes from |
|---|---|
| Facts, scripts, scenes, maps, built stages | Only from the series' own folder |
| `data/series.json`, `data/city-plans.json`, `data/growth.json` | The series' own file; without one, Hannibal's |
| Code, effects, `data/block-style.json`, portraits | Shared |

**To work in it,** add `--series NAME` to any command: `npm run studio -- --series NAME`. Without it a command means Hannibal. `npm run check` checks every series, each by its own settings.

The same rules hold in every folder: the owner's checks, releases, verdicts and reviews are closed to agents, locked objects stay locked, and the size of a pull request is judged alike.

**Sides of its own:** a side the block style does not know takes the colours its `colours` name, else those of `others_look_like`. One of the two must name a side with colours, or a scene can show no troops and no camps.

## Settings of a series

`data/series.json` names what is Hannibal's own. The code asks for it through `src/scene/settings.ts`, in Node and in the browser.

| Field | What it says |
|---|---|
| `id`, `title` | The series, and its name on the title card and the studio's page |
| `pages`, `nightly` | The address of the series' [episode pages](../episode-pages/README.md#a-page-for-each-series), and `true` when a routine picks up their comments at night. Hannibal's are in the code |
| `sides` | Whose things can be, in the order pictures and lists show them. `neutral` belongs to the engine and is nobody's. For each side: `foot`, its foot soldiers as blocks (a piece of `data/block-style.json`); `men`, how they look close up (`spearman`, `legionary`, `swordsman`); `camp` (`palisade`, `square`); `sign`, on its commanders' poles (`crescent`, `eagle`, `boar`); `colours`, for a side the block style does not know: `{ "of": SIDE, "stripe"?: SIDE, "light"?: N }`, the colours of one side there, another's top colour as a stripe on every block, shield and cloth, and how much lighter its men are drawn |
| `troops` | **How the series draws its troops:** `men` (small men) or `blocks`. Every scene and storyboard without a `troops` line of its own has this look; without the setting it is `blocks`. A scene changes it only to try something out, and `npm run check` names a scene that differs. Hannibal and Caesar have `men` |
| `leaders` | Who can lead an army on the campaign map: `{ ID: { "name", "side", "letter" } }`. With it the series has these leaders and no others. `python3 scratch/blocks/portrait.py --series NAME` paints their cloths |
| `others_look_like` | The side whose colours a side without its own takes |
| `realms` | The two sides whose land the campaign map colours; empty for none |
| `may_own` | Which sides an element may belong to, where not every side may have it |
| `campaign` | The realm file a scene means when it names none |
| `cards` | The [cards](../film-and-packaging/formats.md#cards-npm-run-film----cards-episode-card-333) of an episode: what the book tells of (`motif`: `thorn` for revenge, burnt pages that still glow, wound with thorns; `laurel` for ambition, pages soaked in red with flaked gold along the edge, wound with a gold laurel branch, and purple where the other book is black), whose shield and spears they carry (`side`), the `stage` of the map behind them and its `year` BC for an episode without a `span`, the view every title begins with (`wide`) and the land of an episode that names none (`near`), each `{ "look": [x, y], "width_km" }`. Without it the series has no cards |
| `map_over_time` | The [map over time](../campaign-map/README.md#the-map-over-time): its `stage`, the `year` its picture begins with, the closer view of its button (`near`: `label`, `x`, `y` in stage metres, `mpu` metres a unit), and what the exported page says about itself to search (`about`). Without it the series has no such page |
| `german` | What the editor and the map over time say instead of ids: sides, people, whose a unit is, troops, places |
| `cities` | The cities with a model, their rank (1: always named on the map over time), how far their walls reach, and `after`, the event that founded one within the story: before it no map shows the city |

The colours themselves, portraits and the shapes of the cloths stand in `data/block-style.json`.

**New names stay out.** `tests/series-names.test.ts` counts the lines of shared code that name a side, a person or a city of the series. Its list may only get shorter: whoever moves a name lowers the number, and whoever adds one fails the test.

## Several Claude projects, one repository

Each series has a Claude project of its own, linked to this repository. How they keep out of each other's way and talk to each other: [lanes](../../lanes.md#several-projects).

## Other features

- **Used by:** the [renderer](../renderer/README.md), the [scenes](../scenes/README.md), the [elements](../storyboard-and-elements/README.md), the [scene editor](../scene-editor/README.md).
