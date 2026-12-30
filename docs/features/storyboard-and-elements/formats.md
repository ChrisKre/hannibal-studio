# Storyboard and elements: the exact formats

What the files hold and what `npm run check` enforces. In plain words: the [front page](README.md).

## Briefs: `content/briefs/ID.json`

The visual brief, the storyboard of one script ([#113](https://github.com/ChrisKre/hannibal-studio/issues/113), [the storyboard](README.md)); first written for the Rhône pilot (its last one, version 11, is in git at `af27255f`). Types in `src/scene/brief.ts`.

| Field | Says |
|---|---|
| `script`, `episode`, `scene` | What it boards, which episode page shows it, and the scene its stills are drawn from |
| `version`, `fidelity`, `changes`, `approved` | Raised by every pull request that changes it; `board`, `animatic` or `film`; what each version changed, which issues it answers (`answers`) and, in `replies`, each of the owner's storyboard comments by its page id with `state` `answered`, `declined` (with `why`, required) or `open`; set only in a pull request the owner approves |
| `ideas` | An answer to every idea of the series plan that names this episode and is `open` ([the step](README.md#the-first-step-the-open-ideas)): `id`, `state` `used` (with `beats`, the cards that show it) or `declined` (with `why`). `npm run check` refuses a version without the owner's yes that leaves one out, answers one twice or names an idea or card that does not exist |
| `header` | `stages`, `theme`, `light`, `counters` (from the block style on: the units, their kinds and sides), `standards` (from the block style on: who is a portrait, who a round piece), `effects`, `needs` (what the ground lacks), `open` (looks still open in style.md) |
| `beats[]` | Per beat: `made_from` (`beatHash` of the beat's text, `see`, facts and `without_fact`: the card says when the script moved on), `stage`, `still` (the scene's second drawn for the card), `camera` (`start`, `end`, `why`), `happens`, `layers`, `cast` (below; the old free-text `units` of versions 1 and 2 still reads), `cast_approved`, `time` (`light`, `hour`, `sure`: `fact` with `facts` or `assumed` with `why`), `effects`, `words` (on screen), `sound`, and `sources`: each element with its tag, `fact`, `reckoned` (worked out from facts, said on screen), `assumed` or `invented` (for the picture only), and its facts or why; `changed_in` (the version whose drawing last changed the card) and `kept` (the owner said keep it: later versions leave it alone unless its beat changes) |

The episode page shows it as the **Storyboard** tab: the header, then a card per beat with its still, a tick and comments (`on: "board:BEAT"`, and `"board"` for the whole board). `npm run pages -- OUT` copies each card's still from `renders/scenes/SCENE/` to `OUT/stills/EPISODE/vVERSION/BEAT.png` when it has been drawn. A card without a finished scene takes a picture [drawn from a sketch](README.md#how-a-cards-picture-is-drawn), `renders/boards/BRIEF/vVERSION/BEAT.jpg` or `.png` (a second one is `BEAT-2`). Publish with `publish_files` in patch mode so the earlier versions' stills stay, because a card with `changed_in` equal to the version shows the previous version's still beside its own. `npm run check` refuses a decline without `why` and a `changed_in` that is not a version (`replyProblems`). Not built yet: the rest of the brief's check and the size rule's treatment of `content/briefs/` as big (#113).

### Where the armies stop

A new or changed storyboard with cards on a wide map comes with `content/stops/SCRIPT.json`, and `npm run check` refuses it without ([format](../scenes/formats.md#stops)). `npm run scene -- stops SCRIPT` draws the maps the owner sees with the board.

### Cast lists

A card's `cast` lists everything on screen in its beat, one entry per thing (#185). The owner approves the cast as text before any still is drawn.

| Field | Meaning |
|---|---|
| `id` | The thing's name in the beat; the same thing keeps its id across beats (`heer`, `boote`) |
| `element`, `side` | An element of the catalogue and whose it is; `side` may be left out only where the element has one side or any |
| `count` | How many are drawn, 1 by default. A counter (`count_means: one-body`) is always 1: two bodies are two entries. For props a count is never a number |
| `for` | The body it stands for: an entity (`content/entities/`) or a name the sources give |
| `params` | The element's parameters, within their ranges (`size`, `facing`, `seconds`) |
| `do` | Verbs of its element (`appear`, `move`, `cross`, `rout`…); an empty list: it stands there. At least one entry of a beat must do something |
| `where` | Where, in words, for the owner: a named place, a bank, a relation to another entry |
| `place` | The same place in words the code reads (#187, `src/scene/placement.ts`): `at` an anchor (a place of the scene or the stage, or `river:KM`, KM up the stage's main river from the sea), `side` (`east-bank`, `west-bank`, `on-water`, or `at-sea`: the nearest open sea, joined to the stage's edge so a lagoon does not count, with `inland_m` of sea all round, 1000 when left out), `up_km` (up the river, negative down), `inland_m` (from the water's edge on a bank, 300 when left out), `line` (`n`, `along`: `river` or `across`, `spacing_m`), `shift` (`m`: metres east and north, only with `why`). `npm run place -- BRIEF` resolves every placement on the built stage, step by step, and names what stands wrong: a boat, ship, raft or swimming horse on land, a counter, camp, fire or elephant in the water (unless it crosses); a point outside the card's picture (the scene's camera at the card's `still`); two entries closer than a counter's footprint (14 layout units) at that camera (smoke, flashes, fire and camps may sit on what they mark). On the Storyboard tab, "Show where each thing is placed" draws each entry's points over the still, its id at the first, its words and problems on hover, and the problems along the bottom. The designer never writes a coordinate |
| `facts`, or `tag` + `why` | What it rests on: facts, or `reckoned`, `assumed` or `invented` with the reason |

`cast_approved` is `{ hash, at }`: the designer writes it from the owner's tick "Cast is right" on the card (`on: "cast:BEAT"` in the page's store), with `castHash` of the cast then. `npm run check` (`castProblems`) refuses elements, sides, verbs and params the catalogue does not have, a counter counted as more than one body, an entry with neither facts nor a tag and a reason, an unknown fact and a beat where nothing does anything; it warns at more than eight counters in a beat (the counter rule, a proposal), at parked elements and at a cast changed since it was approved.

## Sketches: `content/sketches/ID.json`

The pictures of a storyboard whose scenes are not built yet, in every series (`src/scene/sketches.ts`). **A sketch is an ordinary [scene file](../scenes/formats.md#scenes-contentscenesidjson),** drawn by the film's own renderer. A storyboard has one per map or view, as many as it needs; `script` says whose they are. They are committed with the brief, so that the board can be drawn again when the look changes.

| What | Rule |
|---|---|
| **Which pictures** | One for each beat that an entry of `camera` names in `at`, at 70 % of the beat. Or, in place of that, `pictures`: a list of times as a scene writes them, `["BEAT", "BEAT +4", "BEAT.end -1"]`; the bare name is again 70 % of the beat |
| **Two pictures of a beat** | The second, also from another sketch (sketches go by name), becomes `BEAT-2`; a third is refused |
| **Drawing** | `npm run storyboard -- draw SCRIPT [BEAT…]`, for a series of its own with `--series NAME`: 1280 x 720, into `renders/boards/SCRIPT/vVERSION/BEAT.jpg`. The version is the brief's, or `--version N`. At the end it names the beats no sketch shows |
| **Troops** | The look of [the series](../shared-studio/README.md#settings-of-a-series). `--troops blocks` or `men` tries the other one and leaves the files alone |
| **Not refused** | Troops that stand where nobody can stand: a sketch places them roughly. The command prints it as a note, and the scene built later has to repair it. `npm run check` looks only at whether each army is near its [stop](../scenes/formats.md#stops) on a wide map; give each army's group its `for` |
| **Not possible yet** | A walled town close up, with its walls, houses, rams, sheds and siege tower. Those pictures alone still come from `scratch/blocks/saguntum`, with the studio's small men, and go into the same folder by hand |

## Elements

`src/scene/elements.ts` is the catalogue of everything a scene or a cast list may show (#182): per element its `family` (counter, prop, sign, line, effect, word, light), what it is and stands for, what a count of it means, its sides, params and verbs, its layer and scale, the drawing function in `src/web/frame.ts`, a `status` (`proposal`, `draft`, `parked`; approval is the owner's release, below), a `version` and where its look is decided. `npm run elements` prints it; `--json` for tools.

**The block style's pieces** stand beside it in `src/scene/block-elements.ts`, with test pictures from the prototype (`docs/style/blocks/`) and what each rests on. A piece with `built_as` is drawn today as that catalogue element, which is what a scene names. The others are planned: no renderer draws them, and no scene and no cast list can name them.

**In use** means: the studio draws it today and a scene may name it ([#500](https://github.com/ChrisKre/hannibal-studio/issues/500)). The Episode pages' **Visual elements** shows those; the planned pieces, and the elements the renderer does not draw at the moment (`NO_CANVAS` in `src/scene/canvas.ts`), stand apart at its end.

**Canvases** (#183): `npm run elements -- canvas [ID…]` draws each element alone with the film's own renderer (`src/scene/canvas.ts`): an ordinary scene made in a temporary folder on open ground east of the Rhône crossing (stage `rhone`, which must be built), cut three times, `far` (40 km wide), `middle` (12 km) and `close` (3 km), with the element on every side it may have, the ends of its `size` and its four facings in rows below, each cell named. Flashes, smoke and arrows are struck or grown just before the picture; `light` shows day, evening and golden, `night` evening then night. The pictures go to `renders/elements/ID/ZOOM.png` (not in git) with their hashes; `npm run pages` puts them as WebP at `stills/canvas/ID/vVERSION/ZOOM.webp` beside the page (ffmpeg needed), and the Episode pages show them on the **Visual elements** page (`#elements`, `#elements/ID`): the overview (status, version, where used, comments), then a card per element with its canvas, a tick "Looks right" and comments (`on: "element:ID"` in the store's `episodes/elements`; read by hand until the Read run reads them). The realm elements (`realm.plate`, `realm.ally`, `realm.name`, `realm.spotlight`, #214) are drawn on the `campaign` stage instead, at the 218 BC snapshot, cut at the whole western Mediterranean, Italy and a close place of their own; the spotlight's cuts lift Carthage, Rome and Roman Italy (a realm element is skipped while that stage is not built). `day-scroll`, `volley` and `realm.name` have none: nothing draws them at the moment. Props now take the colour of their side (`neutral` is plain wood, a proposal). Each run records the pictures' sha256 in `content/elements/canvases.json` (in git), with a hash of the drawing code they were drawn with (`DRAWING_CODE` in `src/scene/release.ts`). The canvases are the same bytes on the same setup, so a redraw without a change of code gives the same hashes. Not built yet: each verb as a short loop, the history of versions side by side.

**Release** (#184): the owner approves an element's look with `npm run release -- ELEMENT [NOTE]` in his own terminal (it refuses to run without one, and the guard refuses it and `content/releases/` to assistants). It shows the element's pictures and their hashes, asks for the element's name, and writes `content/releases/ELEMENT.json` (`element`, `version`, `hash` of its pictures, `at`, `note`). An element is **released** while its release names the catalogue's version and the pictures in `canvases.json`; a changed picture or a new version makes it **lapsed**, and it goes back to the owner. A tick "Looks right" on the page is a note, not a release. `npm run check` warns at a lapsed release, at canvases drawn with older drawing code or another version, and at a scene that is not a `draft` (a film) using an element not released; the last becomes an error when the first film of the Alps video is cut. The Elements page shows each element's release state and the command.
