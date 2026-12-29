# Campaign map: exact formats

The signs of [the toolkit](README.md#the-toolkit) in a scene file, and how their look is switched. Everything else in a scene file: [scenes](../scenes/formats.md#scenes-contentscenesidjson).

## Signs: the list `signs`

`src/scene/signs.ts` reads and checks it, `src/web/signs.ts` draws it.

```json
"signs": [
  { "id": "irrtum", "sign": "thought", "from": "rom +7", "to": "rom.end",
    "on": { "group": "scipio" }, "beside": "right",
    "words": "Hannibal ist noch weit weg.", "source": "Polybios 3,41",
    "facts": ["scipio-thinks-hannibal-far"] }
]
```

| Field | Meaning |
|---|---|
| `id` | Letters, digits and dashes, once in the scene. Never changes: notes and corrections hold on to it |
| `sign` | One of the eight below |
| `from`, `to` | Times of the script, as everywhere in a scene |
| `words` | What stands there, in German |
| `on` | What it hangs on: a place, as for a text, or `{ "group": ID }`. With a group it goes along; if a commander leads the group, it stands beside his banner |
| `screen` | Instead of `on`: a spot in the picture, `[0, 0]` top left to `[1, 1]` bottom right |
| `beside` | On which side of its place: `left`, `right`, `above`, `below`. Without it the first side with room when it comes; it never changes sides after that |
| `of` | Whose it is (`carthage`, `rome`, `gauls`, `neutral`), for a style that gives each side its own. Without it, the side of its group |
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

**Refused:** a sign that cannot be read, that hangs on nothing or on two things, or on a group or place that is not there. **`npm run check`, an error:** a sign without facts that does not say why (only a question needs none); a number, source, speech or thought without a fact; a line of a card without one; a number none of its facts gives. **A warning:** two signs begin in one sentence; a sign stays more than a second and a half after its sentence; a fourth sign at once; quotation marks, which are for direct speech. When a sentence begins is reckoned from its words, or read from the beat's own pace.

## The look: `signs` in `data/block-style.json`

`style` names the look in use. **Another name there changes every sign in every scene, and no scene file.** `src/web/sign-look.ts` reads it.

| Part of a style | Holds |
|---|---|
| `lettering` | `title`, `text`, `small`: font (in `src/web/fonts`), weight, size as a share of what the sign asks for, spacing in shares of the size, capitals |
| `surfaces` | `panel` (labels, cards), `paper` (what a source says), `bubble` (said or thought), `bare` (words without a plate). Each: `paint` and `fill`, `edge` (`kind`: `none`, `top`, `full`; colour, width, radius), `shadow`, `pad` (room for the words, across and down), the colours of the three letterings |
| `pointer` | `line`, `tail` or `dots`, for a label, for speech and for a thought |
| `shade` | How dark the map goes behind a card for a person, a number and the question |
| `enter` | `pop` or `fade`, and for how long |

A style may also give each side its own: `{ "what": "…", "by": { "rome": "NAME", "carthage": "NAME", "none": "NAME" } }`; `none` is for everything else and must be there.

What colours and letters cannot do (stone, papyrus, a torn edge) is a new function in `PAINTS` or `EDGES` of `src/web/sign-look.ts`. It follows from the box, the unit and a seed alone. The colours of the sides are never part of a style.
