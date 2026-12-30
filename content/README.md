# What is in `content/`

One line per folder, in the order an episode is made ([workflow](../docs/workflow.md)). The formats are in [docs/content.md](../docs/content.md) and the feature folders it names. "You" is the owner.

## The folders you may want to open

| Folder | What it is | One file per | Written by | Your part |
|---|---|---|---|---|
| `episodes/` | An episode: number, title, question, parts with minutes, status | Episode | Showrunner, screenwriter | Status `locked` and `published` are yours |
| `series/plan.json` | The series as one story: arcs, who is introduced where, recaps, cliffhangers | The series | Showrunner | You comment on the Series tab |
| `beatsheets/` | How one episode is told: shape, clock, the chain of "but" and "therefore" per part, on facts. No sentences | Episode | Dramaturg | **Yes 1: Story**, with the script |
| `scripts/` | The spoken German sentences, beat by beat, each on its facts | Script | Screenwriter | **Yes 1: Story**, after you have heard it; the release check locks it |
| `briefs/` | The storyboard: per beat what is seen, the cast, the words on screen | Script | Scene designer | **Yes 2: Storyboard** |
| `scenes/` | The scene as it plays: camera, units, keys, timing | Scene | Scene designer, the editor | **Yes 3: Film** |
| `production.json` | Which episode is in production; it and the next three are firm | — | You | Yours |
| `queue.json` | Which books are read next, in your order | — | You | Yours |

## The knowledge base (agents write, agents check)

| Folder | What it is | Written by |
|---|---|---|
| `sources/` | One entry per passage of a text in the library | `npm run sources` |
| `reading/` | How much of each book has been read | The Read run |
| `facts/` | One claim each, with its passage and the words that support it | Researcher |
| `events/` | What happened, where and when, with the facts that tell it | Researcher |
| `entities/` | People, peoples and places, with their names in each source | Researcher |
| `unlinked.json` | Facts that fit no event, with the reason | Researcher |
| `verdicts/` | The fact-verifier's judgement on each fact and event | `npm run verdict` only |
| `checks/` | Your signatures on facts | `npm run sign`, **you only** |

## What belongs to a script once it exists

| Folder | What it is | Written by |
|---|---|---|
| `stops/` | On trial: where every army stops on the campaign map, and what the film before hands over ([format](../docs/features/scenes/formats.md#stops)) | Scene designer |
| `reviews/` | The fact-checker's judgement on each sentence | `npm run review` only |
| `listening.json` | Per episode, the page where you hear its script | Whoever publishes that page |
| `voice/` | The length of each spoken beat; `voice.json` is the chosen voice | `npm run voice` |
| `pronunciation.json` | How names are said | Screenwriter |
| `music/` | Music per part, with its takes | `npm run sound` |
| `corrections/` | Your corrections in the editor, kept as rules for the scene designer | The editor |
| `takes/` | The agent's alternative takes of a scene, compared and kept object by object | Scene designer |

## The catalogues (shared by all episodes)

| Folder | What it is | Your part |
|---|---|---|
| `elements/` | The canvases of every thing a scene may show | You release a look: `npm run release -- ELEMENT` |
| `sounds/` | Every sound and music track with its source and licence | You release a sound: `npm run release -- sound:ID` |
| `releases/` | Your releases of elements and sounds | **You only** |

`takes/` and `releases/` appear when first used.

Not in `content/`: the books themselves (your private library, never in git), the map (`data/`), films and stills (`renders/`, not in git).
