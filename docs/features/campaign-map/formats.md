# Campaign map: exact formats

The signs of [the toolkit](README.md#the-toolkit) in a scene file, and how their look is switched. Everything else in a scene file: [scenes](../scenes/formats.md#scenes-contentscenesidjson).

## Signs: the list `signs`

`src/kits/signs/index.ts` reads and checks it, `src/kits/signs/draw.ts` draws it.

```json
"signs": [
  { "id": "irrtum", "sign": "thought", "from": "rom +7", "to": "rom.end",
    "on": { "group": "scipio" }, "beside": "right",
    "words": "Hannibal? Der ist noch weit.", "source": "Scipio",
    "facts": ["scipio-thinks-hannibal-far"] }
]
```

| Field | Meaning |
|---|---|
| `id` | Letters, digits and dashes, once in the scene. Never changes: notes and corrections hold on to it |
| `sign` | One of the twelve below |
| `from`, `to` | Times of the script, as everywhere in a scene |
| `words` | What stands there, in German |
| `on` | What it hangs on: a place, as for a text, or `{ "group": ID }`. With a group it goes along: beside its commander's banner while that is in the picture, else beside its men as they are drawn |
| `screen` | Instead of `on`: a spot in the picture, `[0, 0]` top left to `[1, 1]` bottom right |
| `way` | Only `letter` and `plan`, instead of `on` and `screen`: two or more places, first to last. A curve runs through all of them |
| `between` | Only `race`, instead of `on`: two groups, first the one behind, then the one ahead |
| `beside` | On which side of its place: `left`, `right`, `above`, `below`. Without it the first side with room when it comes; it never changes sides after that |
| `of` | Whose it is (`carthage`, `rome`, `gauls`, `neutral`), for the side's colour on a card and a style that gives each side its own. Without it, the side of its group |
| `facts`, `assume`, `without_fact` | What it rests on |

| `sign` | Its own fields | Hangs on |
|---|---|---|
| `region`: the name of a land | – | A place |
| `word`: a small label | `note`: what the word means | A place or a group |
| `intro`: a card for a new person | `words` is the name; `lines`: one to three `{ "words", "facts" }`, which come one after another | A group, a place or a spot |
| `number`: one large number | `number`; `words` says what it counts | The middle, or a spot |
| `source`: who says so | `words` in our own words, `source`: the passage | A place or a spot |
| `speech`: what someone said | `source` | Whoever says it |
| `thought`: what someone believed | `source` | Whoever thinks it |
| `question`: the question now | – | The middle, or a spot |
| `letter`: news on its way | `way` | Goes along its way for 70 % of its time, then rests at the end; the label goes with it |
| `plan`: a way somebody means to go | `way` | Grows along its way for 60 % of its time; the label stands at the goal |
| `race`: how far one is ahead of another | `between`, `number`; `words` says what it counts ("Tage Vorsprung") | The line stretches in 0.9 seconds, beside the commanders' banners where there are any; the label stands at its middle |
| `inset`: the whole map in small | `words`: what the picture shows ("Die Mündung der Rhône") | A `screen` spot in a corner. A frame marks what the picture shows and follows the camera; the map is drawn from the stage's own ground in the ink of the style |

![A small map in the corner, a trial](evidence/small-map.jpg)

**Refused:** a sign that cannot be read, that hangs on nothing or on two things, or on a group or place that is not there; a way with fewer than two points. **`npm run check`, an error:** a sign without facts that does not say why (only a question and a small map need none); a number, source, speech, thought, letter, plan or race without a fact; a way without `assume`, which says what of it no source gives; a line of a card without one; a number none of its facts gives. **A warning:** two signs begin in one sentence; a sign stays more than a second and a half after its sentence; a fourth sign at once; quotation marks, which are for direct speech. When a sentence begins is reckoned from its words, or read from the beat's own pace.

## The look: `signs` in `data/block-style.json`

`style` names the look films use by default. **A film that wants another names it in its scenes: `"sign_style": "stone"`**, in each scene of the script (`npm run check` warns when they differ). Such a film keeps its look when the default changes. The button "Im ganzen Film so" on the studio page writes it into all of them at once; an agent does it with the operation `set`, target `""`, and only on the owner's word.

| Style | Looks like |
|---|---|
| `studio` | Dark plates with a bronze line, cream bubbles |
| `stone` | Carved tuff with red letters, after the coffin of Scipio Barbatus |
| `ribbon` (the default) | A parchment ribbon that runs out of the speaker, headings in dark ink; a thought is a dark veil |
| `book` | A painted book: parchment, red titles, a gold first letter |
| `stone-and-book` | A mix: facts on stone, words and sources in the book |
| `bronze`, `papyrus`, `wax`, `floor` | The other materials of the workshop, each with the model it follows in its `what` |
| `lava`, `codex`, `night` | The dark stone, the rich book and the dark book |
| `sides` | A mix: Rome stone, Carthage bronze, everything else papyrus |

The letter, the dots, the dashes, the line of a race and the inks of the small map stand under `ways` and are the same in every style.

**To try one on without changing the film:** the picker on the studio page ([how](README.md#signs-made-of-words)), `signs=NAME` in the address of any page that draws a scene, or `npm run scene -- stills SCENE S --signs NAME`.

| Part of a style | Holds |
|---|---|
| `lettering` | `title`, `text`, `small`: font (in `src/web/fonts`), weight, size as a share of what the sign asks for, spacing in shares of the size, capitals |
| `surfaces` | `panel` (labels, cards), `paper` (what a source says), `bubble` (said or thought), `bare` (words without a plate). Each: `paint` and `fill`, `edge` (`kind`: `none`, `top`, `full`; colour, width, radius), `shadow`, `pad` (room for the words: across and down, or left, top, right, bottom), the colours of the three letterings |
| `pointer` | `line`, `tail` or `dots`, for a label, for speech and for a thought |
| `shade` | How dark the map goes behind a card for a person, a number and the question |
| `enter` | `pop`, `fade`, `drop` (falls into place), `unroll`, `gleam` (light runs over it), `hinge` (opens like a cover) or `tiles` (laid field by field), and for how long |
| `name`, `what` | Its name in the picker (German), and what it is |

A style made of a material adds:

| Part | Holds |
|---|---|
| `told` | `ribbon`: the signs are no plates but come, move in the wind and go by a way of their own (`src/kits/signs/told.ts`). Then `lettering`, the colours of `bubble` and `shade` still count, `enter`, `pointer`, `pad` and `painter` do not; the small map keeps its page |
| `painter` | Who paints the whole sign: `stone`, `book`, `bronze`, `papyrus`, `wax`, `floor` or `codex` (`PAINTERS` in `src/kits/signs/sheets.ts`). `paint`, `fill`, `edge` and `shadow` then count only for the name of a land |
| `material` | The painter's colours: `grain` (`GRAINS` in the same file), `base`, `lit` and `cut` edges, and what else it asks for |
| `finish` | How letters lie on it: `carved` (into light stone), `cut` (into something dark), `scratched`, `gold` (titles in gold leaf), `stones` (large titles laid in small stones) |
| `sides` | Other colours for the sides, where the usual ones are too dark on this surface |
| `points`, `initial` | Points between the words of a short title; a large first letter on cards for a person and the question |
| `plates` | The signs that get a plate where the studio's style writes on the map: `number`, `question` |
| `room` | Extra room on large cards and round speech (left, top, right, bottom); the share of the room a label keeps |
| `land`, `number`, `talk` | Colour and spacing of a land's name; the size of a number; how far a bubble stands from its speaker, and how far aside |

**A mix** names other styles, by side or by kind of sign: `{ "name": "…", "what": "…", "by": { "rome": "NAME", "none": "NAME" } }` or `"by_sign": { "speech": "NAME", "none": "NAME" }`. `none` is for everything else and must be there. A mix may name another mix.

What colours and letters cannot do is a new function: in `PAINTS` or `EDGES` of `src/kits/signs/look.ts`, or a painter for the whole sign in `src/kits/signs/sheets.ts`. It follows from the box, the pointer and a seed alone, and is painted once and then only moved. The colours of the sides are never part of a style. A new typeface goes into `src/web/fonts/` with its licence and into `signs.fonts`.

## Where an army stands

One rule for scenes, trials and the map over time (`src/scene/placing.ts`, used by `src/scene/host.ts`; decided in [decisions](../../decisions.md)). The army's spot is where the scene or the event puts it, and the banner stays there. All lengths go with the picture's width.

1. **A man cannot stand** nearer to the water than 0.6 % of the picture's width (6.4 km at most), in the bed of a river as the picture draws it or 0.4 % beside it, higher than 1,500 m in a halt, on a city's model, or among the men of another army that he does not fight.
2. **The whole army moves** to the nearest place where every man can stand, at most as far as its camp is wide. A column's camp and a loose one take the shape of the land; it never crosses water.
   **It lies on one bank:** no river may run between the army's spot and any of its men. This holds on pictures under 460 km wide, for every river that is drawn there; on wider ones a river is a thread and a camp covers whole valleys. On the march the army crosses rivers. A scene in which half an army is over says `stands`, `in` `river`, with why.
3. **On tight land** the men stand closer (88 %, then 76 % of the usual distance), then one man stands for 2, 4 or 8 times as many soldiers. On the map over time that measure is the same for all armies in the picture.
4. **Else there is no room.** The check, stills and films refuse the scene and say so; the panel of the map over time says it too.

![Cannae on the map over time, before and after this rule: 25 of Varro's 86 men were missing and Hannibal's stood beyond Capua; now all stand near Cannae, one man for 2,000](evidence/where-armies-stand.jpg)

On the map over time an army also stays inside the picture where there is room.

`settled` in `host.ts` answers for one army without drawing, in 1 to 50 ms, in the browser too. What a scene allows on purpose: `afloat` and `stands` ([scenes](../scenes/formats.md#scenes-contentscenesidjson)). `afloat` carries an army of men only while its middle is out on the water: over a river, in a bay or in a halt on land its men keep to the shore.
